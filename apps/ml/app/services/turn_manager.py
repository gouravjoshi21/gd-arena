import os
import time
import wave
import json
import re
import tempfile
import asyncio
import logging
import numpy as np
import torch
import torchaudio
from typing import Optional, Dict, Tuple, List, Callable, Any
from silero_vad import load_silero_vad, get_speech_timestamps

from app.config.settings import settings
from app.services.moderation.abusive_language import get_abusive_detector
from app.services.priority_queue import get_job_manager
from app.services.voice_features import get_voice_features

logger = logging.getLogger(__name__)

# Regex pattern for sentence endings
SENTENCE_END_PATTERN = re.compile(r"[.!?]\s*$")


def clean_overlap(previous_text: str, current_text: str) -> str:
    """
    Prevents duplicate words between consecutive overlapping audio windows.
    Matches the longest overlapping suffix of previous_text with prefix of current_text,
    supporting overlaps from 1 word up to full sentence matches.
    """
    if not previous_text or not previous_text.strip():
        return current_text.strip()
    if not current_text or not current_text.strip():
        return ""

    prev_words = previous_text.strip().split()
    curr_words = current_text.strip().split()

    norm_prev = [w.lower().strip(".,!?;:\"'()[]{}") for w in prev_words]
    norm_curr = [w.lower().strip(".,!?;:\"'()[]{}") for w in curr_words]

    # Check for longest matching word overlap
    max_k = min(len(norm_prev), len(norm_curr), 12)
    for k in range(max_k, 0, -1):
        if norm_prev[-k:] == norm_curr[:k]:
            cleaned_words = curr_words[k:]
            return " ".join(cleaned_words).strip()

    return current_text.strip()


class DualPathParticipantSession:
    """
    Manages dual-path processing state for a single participant in a room:
    1. High-Priority Moderation: continuous small rolling speech window (~1.5s).
    2. Turn-based Transcription: audio accumulated until speaking turn finishes.
    """

    def __init__(
        self,
        room_id: str,
        participant_id: str,
        storage_dir: str,
        on_event: Optional[Callable[[dict], Any]] = None
    ):
        self.room_id = room_id
        self.participant_id = participant_id
        self.storage_dir = storage_dir
        self.on_event = on_event

        self.input_sample_rate = 48000
        self.vad_sample_rate = 16000
        self.sample_width = 2
        self.channels = 1

        self.turn_id = 1
        self.is_speaking = False
        self.speech_start_time = None
        self.last_speech_time = None
        self.silence_started_at = None

        # Buffers for speech audio (16 kHz float32 tensor)
        self.turn_speech_buffer = torch.tensor([], dtype=torch.float32)
        self.vad_rolling_buffer = torch.tensor([], dtype=torch.float32)
        self.last_moderation_sample_idx = 0
        self.last_transcription_sample_idx = 0

        # Accumulated transcript states
        self.accumulated_turn_transcript = ""
        self.all_turn_segments: List[dict] = []
        self.detected_language = "en"

        # Moderation tracking
        self.detector = get_abusive_detector()
        self.job_manager = get_job_manager()

        # Cumulative metrics across turns
        self.total_duration_sec = 0.0
        self.cumulative_features = {}
        self.full_session_transcript = ""

        # Voice feature accumulation (speech tensors & segments towards 15s threshold without double-counting)
        self.unprocessed_voice_tensors: List[torch.Tensor] = []
        self.unprocessed_voice_segments: List[dict] = []
        self.voice_features: dict = {}

    def add_audio_chunk(self, audio_bytes: bytes, vad_model) -> Tuple[bool, Optional[float]]:
        """
        Receives 48 kHz PCM chunk.
        Uses VAD to identify speech and silence.
        Appends only speech to speech buffers.
        Returns: (is_speech, silence_duration)
        """
        now = time.time()
        # Convert PCM 16-bit to float32
        audio_np = np.frombuffer(audio_bytes, dtype=np.int16).astype(np.float32) / 32768.0
        audio_tensor = torch.from_numpy(audio_np)

        # Resample to 16 kHz for VAD and Whisper
        audio_16k = torchaudio.functional.resample(
            audio_tensor.unsqueeze(0),
            self.input_sample_rate,
            self.vad_sample_rate
        ).squeeze(0)

        # Maintain rolling VAD buffer (up to ~0.5s = 8000 samples)
        self.vad_rolling_buffer = torch.cat([self.vad_rolling_buffer, audio_16k])
        if self.vad_rolling_buffer.numel() > 8000:
            self.vad_rolling_buffer = self.vad_rolling_buffer[-8000:]

        # VAD Detection
        is_speech = False
        if self.vad_rolling_buffer.numel() >= 512:
            try:
                timestamps = get_speech_timestamps(
                    self.vad_rolling_buffer,
                    vad_model,
                    sampling_rate=self.vad_sample_rate,
                    min_speech_duration_ms=60
                )
                is_speech = len(timestamps) > 0
            except Exception:
                pass

        # Energy fallback for active speech / synthesized audio
        if not is_speech and audio_16k.numel() > 0:
            rms = torch.sqrt(torch.mean(audio_16k ** 2)).item()
            if rms > 0.015:
                is_speech = True

        silence_duration = 0.0
        if is_speech:
            self.is_speaking = True
            if self.speech_start_time is None:
                self.speech_start_time = now
            self.last_speech_time = now
            self.silence_started_at = None

            # Append speech audio ONLY (do not append silence to speech buffer)
            self.turn_speech_buffer = torch.cat([self.turn_speech_buffer, audio_16k])

        else:
            if self.is_speaking:
                if self.silence_started_at is None:
                    self.silence_started_at = now
                silence_duration = now - self.silence_started_at

        return is_speech, silence_duration

    def get_moderation_window(self) -> Optional[torch.Tensor]:
        """
        Extracts recent rolling speech window (e.g. 1.5s) for high-priority moderation check.
        Returns audio tensor if enough new speech is ready.
        """
        mod_window_samples = int(settings.MODERATION_WINDOW_SECONDS * self.vad_sample_rate)
        available_samples = self.turn_speech_buffer.numel() - self.last_moderation_sample_idx

        if available_samples >= mod_window_samples:
            start_idx = max(0, self.turn_speech_buffer.numel() - mod_window_samples)
            window_audio = self.turn_speech_buffer[start_idx:]
            self.last_moderation_sample_idx = self.turn_speech_buffer.numel()
            return window_audio

        return None

    def get_transcription_window(self) -> Optional[Tuple[torch.Tensor, float, float]]:
        """
        Extracts speech audio for normal transcription path when enough speech is accumulated (≥ 3.0s).
        Returns: (audio_tensor, start_sec, end_sec)
        """
        min_samples = int(settings.SENTENCE_MIN_DURATION_S * self.vad_sample_rate)
        available_samples = self.turn_speech_buffer.numel() - self.last_transcription_sample_idx

        if available_samples >= min_samples:
            # Take from last processed index to current end
            start_idx = self.last_transcription_sample_idx
            end_idx = self.turn_speech_buffer.numel()
            window_audio = self.turn_speech_buffer[start_idx:end_idx]

            start_sec = round(start_idx / self.vad_sample_rate, 2)
            end_sec = round(end_idx / self.vad_sample_rate, 2)
            self.last_transcription_sample_idx = end_idx

            return window_audio, start_sec, end_sec

    def is_sentence_complete(self, text: str, duration_sec: float) -> bool:
        """
        Checks whether the transcript forms a complete sentence or meaningful segment.
        """
        if not text or not text.strip():
            return False

        stripped = text.strip()
        # Check explicit punctuation termination (. ! ?)
        if SENTENCE_END_PATTERN.search(stripped):
            return True

        # Check max sentence duration (e.g. 7.0s)
        if duration_sec >= settings.SENTENCE_MAX_DURATION_S:
            return True

        return False

    def save_tensor_to_wav(self, audio_tensor: torch.Tensor, file_path: str):
        """Saves a 16 kHz float32 tensor to 16-bit PCM WAV."""
        os.makedirs(os.path.dirname(file_path), exist_ok=True)
        audio_np = audio_tensor.numpy()
        audio_int16 = (np.clip(audio_np, -1.0, 1.0) * 32767).astype(np.int16)

        with wave.open(file_path, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(self.vad_sample_rate)
            wf.writeframes(audio_int16.tobytes())


class StreamingTurnManager:
    """
    Coordinates multi-participant streaming audio, isolating state per (room_id, participant_id).
    Manages high-priority moderation and normal sentence transcription workflows.
    """

    def __init__(self, storage_dir: str):
        self.storage_dir = storage_dir
        os.makedirs(self.storage_dir, exist_ok=True)
        self.sessions: Dict[Tuple[str, str], DualPathParticipantSession] = {}
        self.room_start_times: Dict[str, float] = {}
        self.vad_model = load_silero_vad()
        self.job_manager = get_job_manager()
        self.detector = get_abusive_detector()

    def get_room_start_time(self, room_id: str) -> float:
        if room_id not in self.room_start_times:
            self.room_start_times[room_id] = time.time()
        return self.room_start_times[room_id]

    def _get_room_dir(self, room_id: str) -> str:
        room_dir = os.path.join(self.storage_dir, room_id)
        os.makedirs(room_dir, exist_ok=True)
        return room_dir



    def _save_voice_features(self, room_id: str, participant_id: str, voice_features: dict, turn_id: int = 1):
        room_dir = self._get_room_dir(room_id)
        p_dir = os.path.join(room_dir, participant_id)
        os.makedirs(p_dir, exist_ok=True)

        primary_path = os.path.join(p_dir, "voice_features.json")
        history = []
        if os.path.exists(primary_path):
            try:
                with open(primary_path, "r", encoding="utf-8") as f:
                    existing = json.load(f)
                    if isinstance(existing, dict) and "turn_history" in existing:
                        history = existing["turn_history"]
            except Exception:
                history = []

        turn_entry = {
            "turn_id": turn_id,
            "timestamp": round(time.time(), 2),
            **voice_features
        }
        history.append(turn_entry)

        payload = {
            "participant_id": participant_id,
            "voice_features": voice_features,
            "turns_count": len(history),
            "turn_history": history,
            **voice_features
        }
        paths = [
            primary_path,
            os.path.join(room_dir, f"{participant_id}_voice_features.json"),
            os.path.join(self.storage_dir, f"{room_id}_{participant_id}_voice_features.json")
        ]
        for p in paths:
            try:
                with open(p, "w", encoding="utf-8") as f:
                    json.dump(payload, f, indent=2, ensure_ascii=False)
            except Exception as e:
                logger.error(f"Error saving voice features to {p}: {e}")

    def get_or_create_session(
        self,
        room_id: str,
        participant_id: str,
        on_event: Optional[Callable[[dict], Any]] = None
    ) -> DualPathParticipantSession:
        key = (room_id, participant_id)
        if key not in self.sessions:
            self.sessions[key] = DualPathParticipantSession(
                room_id=room_id,
                participant_id=participant_id,
                storage_dir=self.storage_dir,
                on_event=on_event
            )
        return self.sessions[key]

    async def process_audio_chunk(
        self,
        room_id: str,
        participant_id: str,
        audio_bytes: bytes,
        ai_service,
        on_event: Callable[[dict], Any]
    ):
        """
        Processes an incoming 48 kHz PCM chunk.
        Dispatches continuous high-priority moderation jobs.
        Does NOT send normal transcript text to the frontend during the GD.
        """
        self.get_room_start_time(room_id)
        session = self.get_or_create_session(room_id, participant_id, on_event)
        now = time.time()

        is_speech, silence_duration = session.add_audio_chunk(audio_bytes, self.vad_model)

        # ----------------------------------------------------
        # 1. High-Priority Moderation Path (Independent of sentence completion)
        # ----------------------------------------------------
        mod_audio = session.get_moderation_window()
        if mod_audio is not None and mod_audio.numel() > 0:
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
                mod_wav_path = tf.name
            session.save_tensor_to_wav(mod_audio, mod_wav_path)

            async def moderation_callback(mod_result, latency_ms):
                if os.path.exists(mod_wav_path):
                    try:
                        os.remove(mod_wav_path)
                    except Exception:
                        pass

                if mod_result and mod_result.get("flagged") and not mod_result.get("is_duplicate"):
                    alert_event = {
                        "type": "moderation_alert",
                        "room_id": room_id,
                        "participant_id": participant_id,
                        "timestamp": round(now, 2),
                        "moderation": {
                            "flagged": True,
                            "flagged_text": mod_result.get("flagged_text", ""),
                            "score": round(mod_result.get("score", 0.0), 2),
                            "rule": mod_result.get("rule", "pattern_match"),
                            "confidence": mod_result.get("confidence", 1.0),
                            "uncertainty": mod_result.get("uncertainty", 0.0),
                        },
                        "latency_ms": latency_ms
                    }
                    if on_event:
                        await on_event(alert_event)

            def run_moderation_sync(wav_path=None):
                target_wav = wav_path or mod_wav_path
                try:
                    res = ai_service.process_audio(target_wav)
                    text = res.get("transcript", "")
                    lang = res.get("detected_language", "en")
                    return self.detector.check_and_deduplicate(
                        room_id=room_id,
                        participant_id=participant_id,
                        text=text,
                        asr_confidence=0.90,
                        detected_language=lang,
                        detection_timestamp=now
                    )
                except Exception as e:
                    return None

            await self.job_manager.submit_moderation_job(
                job_id=f"mod_{room_id}_{participant_id}_{int(now*1000)}",
                audio_timestamp=now,
                fn=run_moderation_sync,
                wav_path=mod_wav_path,
                callback=moderation_callback
            )

        # ----------------------------------------------------
        # 2. Turn Finalization (Silence timeout reached)
        # ----------------------------------------------------
        if silence_duration >= settings.VAD_SILENCE_TIMEOUT_S and session.is_speaking:
            await self.finalize_turn(room_id, participant_id, on_event, ai_service=ai_service)

    async def finalize_turn(
        self,
        room_id: str,
        participant_id: str,
        on_event: Optional[Callable[[dict], Any]] = None,
        ai_service: Optional[Any] = None
    ) -> Optional[dict]:
        """
        Finalizes an active speaking turn:
        - Transcribes speech audio and sends transcript_update to frontend via WebSocket.
        - Computes voice features when >= 3s accumulated speech and saves to disk.
        - Does NOT store transcripts to disk (frontend handles storage).
        """
        session = self.get_or_create_session(room_id, participant_id)
        if not session.is_speaking and session.turn_speech_buffer.numel() == 0:
            return None

        if session.turn_speech_buffer.numel() == 0:
            session.is_speaking = False
            session.speech_start_time = None
            session.silence_started_at = None
            return None

        turn_duration = round(session.turn_speech_buffer.numel() / session.vad_sample_rate, 2)
        room_dir = self._get_room_dir(room_id)
        temp_turn_wav_path = os.path.join(
            room_dir,
            f"temp_{room_id}_{participant_id}_turn_{session.turn_id}.wav"
        )
        session.save_tensor_to_wav(session.turn_speech_buffer, temp_turn_wav_path)

        room_start = self.get_room_start_time(room_id)
        t_speech_start = session.speech_start_time or (time.time() - turn_duration)
        room_offset = max(0.0, round(t_speech_start - room_start, 2))

        processing_succeeded = False
        try:
            if ai_service is None:
                from app.services.ai import get_ai_service
                ai_service = get_ai_service()

            res = ai_service.process_audio(temp_turn_wav_path) or {}
            raw_text = res.get("transcript", "").strip()
            session.detected_language = res.get("detected_language", session.detected_language)
            raw_segments = res.get("segments", [])

            # Extract segments with room-relative timestamps
            turn_segments = []
            if raw_segments:
                for seg in raw_segments:
                    txt = seg.get("text", "").strip()
                    if txt:
                        s_start = round(room_offset + seg.get("start", 0.0), 2)
                        s_end = round(room_offset + seg.get("end", turn_duration), 2)
                        turn_segments.append({
                            "participant_id": participant_id,
                            "start_time": s_start,
                            "end_time": max(s_end, s_start),
                            "text": txt
                        })

            if not turn_segments and raw_text:
                turn_segments.append({
                    "participant_id": participant_id,
                    "start_time": room_offset,
                    "end_time": round(room_offset + turn_duration, 2),
                    "text": raw_text
                })

            # --- Send transcript back to frontend via WebSocket ---
            if on_event and raw_text:
                transcript_event = {
                    "type": "transcript_update",
                    "room_id": room_id,
                    "participant_id": participant_id,
                    "turn_id": session.turn_id,
                    "is_final": True,
                    "text": raw_text,
                    "segments": turn_segments,
                    "detected_language": session.detected_language,
                    "start_time": room_offset,
                    "end_time": round(room_offset + turn_duration, 2),
                    "duration": turn_duration
                }
                await on_event(transcript_event)

            # --- Voice feature processing: accumulate and compute on every turn ---
            session.unprocessed_voice_tensors.append(session.turn_speech_buffer.clone())
            session.unprocessed_voice_segments.extend(
                raw_segments or [{"text": raw_text, "start": 0.0, "end": turn_duration}]
            )

            accum_samples = sum(t.numel() for t in session.unprocessed_voice_tensors)
            accum_sec = accum_samples / session.vad_sample_rate

            # Compute voice features on every turn (>= 1.0s speech)
            if accum_sec >= 1.0:
                combined_tensor = torch.cat(session.unprocessed_voice_tensors)
                temp_feat_wav = os.path.join(
                    room_dir,
                    f"temp_feat_{participant_id}_{int(time.time()*1000)}.wav"
                )
                session.save_tensor_to_wav(combined_tensor, temp_feat_wav)
                try:
                    computed_feats = get_voice_features(temp_feat_wav, session.unprocessed_voice_segments)
                    session.voice_features = computed_feats
                    self._save_voice_features(room_id, participant_id, session.voice_features, turn_id=session.turn_id)
                finally:
                    if os.path.exists(temp_feat_wav):
                        try:
                            os.remove(temp_feat_wav)
                        except Exception:
                            pass

            # Update session metrics
            session.total_duration_sec += turn_duration
            if raw_text:
                if session.full_session_transcript:
                    session.full_session_transcript += f" {raw_text}"
                else:
                    session.full_session_transcript = raw_text

            processing_succeeded = True

        except Exception as e:
            logger.error(f"Turn processing error for {room_id} {participant_id}: {e}")
            processing_succeeded = False
        finally:
            if os.path.exists(temp_turn_wav_path):
                try:
                    os.remove(temp_turn_wav_path)
                except Exception as e:
                    logger.warning(f"Could not delete temporary WAV {temp_turn_wav_path}: {e}")

            # Reset turn buffer unconditionally so failed turns don't block subsequent audio
            session.turn_speech_buffer = torch.tensor([], dtype=torch.float32)
            session.last_moderation_sample_idx = 0
            session.last_transcription_sample_idx = 0
            session.accumulated_turn_transcript = ""
            session.all_turn_segments.clear()
            session.is_speaking = False
            session.speech_start_time = None
            session.silence_started_at = None
            session.turn_id += 1

        return None

    async def flush_room(
        self,
        room_id: str,
        on_event: Optional[Callable[[dict], Any]] = None,
        ai_service: Optional[Any] = None
    ):
        """Flushes all pending turns and jobs for a room."""
        for (r_id, p_id), session in list(self.sessions.items()):
            if r_id == room_id:
                await self.finalize_turn(r_id, p_id, on_event, ai_service=ai_service)
        await self.job_manager.flush_all(timeout=5.0)

    def get_room_final_results(self, room_id: str) -> dict:
        """
        Returns final voice features for all participants in a room when GD ends.
        Transcripts are NOT included (frontend stores them via real-time WebSocket events).
        """
        room_dir = self._get_room_dir(room_id)
        participants = []
        seen_pids = set()

        for (r_id, p_id), s in self.sessions.items():
            if r_id == room_id:
                seen_pids.add(p_id)
                vf = s.voice_features or {}
                if not vf:
                    vf_path = os.path.join(room_dir, f"{p_id}_voice_features.json")
                    if os.path.exists(vf_path):
                        try:
                            with open(vf_path, "r", encoding="utf-8") as f:
                                d = json.load(f)
                                vf = d.get("voice_features", d)
                        except Exception:
                            pass
                participants.append({
                    "participant_id": p_id,
                    "voice_features": vf
                })

        # Check disk for participants not in active memory
        if os.path.exists(room_dir):
            for fname in os.listdir(room_dir):
                if fname.endswith("_voice_features.json"):
                    pid = fname.replace("_voice_features.json", "")
                    if pid not in seen_pids:
                        seen_pids.add(pid)
                        try:
                            with open(os.path.join(room_dir, fname), "r", encoding="utf-8") as f:
                                d = json.load(f)
                                vf = d.get("voice_features", d)
                                participants.append({
                                    "participant_id": pid,
                                    "voice_features": vf
                                })
                        except Exception:
                            pass

        return {
            "room_id": room_id,
            "status": "completed",
            "participants": participants
        }


_turn_manager_instance = None

def get_turn_manager(storage_dir: Optional[str] = None) -> StreamingTurnManager:
    global _turn_manager_instance
    if _turn_manager_instance is None:
        if storage_dir is None:
            storage_dir = os.path.join(
                os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
                "storage",
                "gd_audio"
            )
        _turn_manager_instance = StreamingTurnManager(storage_dir)
    return _turn_manager_instance
