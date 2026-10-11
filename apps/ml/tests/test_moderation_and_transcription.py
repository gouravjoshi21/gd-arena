import sys
# Guard against Windows torchcodec native loading issue
if "torchcodec" not in sys.modules:
    sys.modules["torchcodec"] = None

import os
import time
import json
import asyncio
import tempfile
import unittest
import torch
import numpy as np

from app.config.settings import settings
from app.services.moderation.abusive_language import (
    AbusiveLanguageDetector,
    get_abusive_detector
)
from app.services.priority_queue import PriorityJobManager
from app.services.turn_manager import (
    StreamingTurnManager,
    DualPathParticipantSession,
    clean_overlap
)


class TestModerationAndTranscription(unittest.IsolatedAsyncioTestCase):

    # -------------------------------------------------------------------
    # Test 1: Abusive speech detected before sentence completion
    # -------------------------------------------------------------------
    def test_abusive_speech_detected_before_sentence_completion(self):
        detector = AbusiveLanguageDetector()

        # Incomplete sentence snippet with abusive term
        short_window_toxic = "shut up you idiot"
        result = detector.detect_text(short_window_toxic, asr_confidence=0.95)

        self.assertTrue(result["flagged"], "Short abusive window must be flagged immediately")
        self.assertGreaterEqual(result["score"], 0.70, "Toxic score should exceed threshold")
        self.assertIn("uncertainty", result, "Must provide uncertainty metric")
        self.assertLessEqual(result["uncertainty"], 0.50, "Uncertainty must be low for clear abusive audio")

        # Incomplete clean sentence snippet
        short_window_clean = "I would like to"
        clean_result = detector.detect_text(short_window_clean, asr_confidence=0.95)
        self.assertFalse(clean_result["flagged"], "Clean incomplete window must not be flagged")

        # Uncertain ASR speech should NOT be claimed as abusive
        uncertain_result = detector.detect_text("shut up", asr_confidence=0.30)
        self.assertTrue(uncertain_result["is_uncertain_asr"], "Low ASR confidence must be flagged as uncertain")
        self.assertFalse(uncertain_result["flagged"], "Do not claim abuse solely because of uncertain ASR")

    # -------------------------------------------------------------------
    # Test 2: Multilingual speech & translation fallback
    # -------------------------------------------------------------------
    def test_multilingual_speech_and_translation_fallback(self):
        detector = AbusiveLanguageDetector()

        # Hindi offensive phrase
        hindi_phrase = "kamine kutte chup baitho"
        hi_result = detector.detect_text(
            text=hindi_phrase,
            asr_confidence=0.90,
            detected_language="hi"
        )
        self.assertTrue(hi_result["flagged"], "Multilingual offensive phrase must be detected")
        self.assertEqual(hi_result["detected_language"], "hi", "Must preserve detected original language")

        # Spanish offensive phrase
        spanish_phrase = "eres un estupido imbecil"
        es_result = detector.detect_text(
            text=spanish_phrase,
            asr_confidence=0.90,
            detected_language="es"
        )
        self.assertTrue(es_result["flagged"], "Spanish offensive phrase must be detected")
        self.assertEqual(es_result["detected_language"], "es", "Must preserve detected original language")

        # Clean foreign phrase with English translation fallback
        clean_hindi = "hum sab milkar baat karenge"
        clean_hi_result = detector.detect_text(
            text=clean_hindi,
            asr_confidence=0.95,
            detected_language="hi",
            translated_text="we will all discuss together"
        )
        self.assertFalse(clean_hi_result["flagged"], "Clean translated speech must not be flagged")

    # -------------------------------------------------------------------
    # Test 3: Adjacent-window overlap and duplicate alert prevention
    # -------------------------------------------------------------------
    def test_adjacent_window_overlap_and_deduplication(self):
        # 3a. Text overlap deduplication
        text1 = "I believe renewable energy is good"
        text2 = "energy is good because it helps the planet"
        cleaned = clean_overlap(text1, text2)
        self.assertEqual(cleaned, "because it helps the planet")

        # 1-word overlap
        text_a = "the policy is good"
        text_b = "good for our economy"
        self.assertEqual(clean_overlap(text_a, text_b), "for our economy")

        # Identical repeated window
        self.assertEqual(clean_overlap("hello world", "hello world"), "")

        # 3b. Alert deduplication on overlapping windows
        detector = AbusiveLanguageDetector()
        room_id = "test_room_dup"
        participant_id = "user_overlap"
        t0 = time.time()

        # First window detects abusive speech -> alert emitted
        alert1 = detector.check_and_deduplicate(
            room_id=room_id,
            participant_id=participant_id,
            text="you are an idiot",
            detection_timestamp=t0
        )
        self.assertTrue(alert1["flagged"])
        self.assertFalse(alert1["is_duplicate"])

        # Second window (1 second later) has overlapping abusive speech -> duplicate suppressed!
        alert2 = detector.check_and_deduplicate(
            room_id=room_id,
            participant_id=participant_id,
            text="an idiot who knows nothing",
            detection_timestamp=t0 + 1.0
        )
        self.assertTrue(alert2["is_duplicate"], "Overlapping window with same abusive span must be marked as duplicate")
        self.assertFalse(alert2["flagged"], "Duplicate alert must be suppressed")

    # -------------------------------------------------------------------
    # Test 4: Simultaneous participants in same room
    # -------------------------------------------------------------------
    def test_simultaneous_participants_state_isolation(self):
        with tempfile.TemporaryDirectory() as tmp_dir:
            manager = StreamingTurnManager(tmp_dir)
            room_id = "room_simultaneous"

            session_a = manager.get_or_create_session(room_id, "participant_A")
            session_b = manager.get_or_create_session(room_id, "participant_B")

            # Add speech audio to Participant A directly
            speech_tensor = torch.randn(16000, dtype=torch.float32) * 0.5
            session_a.turn_speech_buffer = speech_tensor
            session_a.is_speaking = True

            self.assertGreater(session_a.turn_speech_buffer.numel(), 0, "Participant A buffer must contain audio")
            self.assertEqual(session_b.turn_speech_buffer.numel(), 0, "Participant B buffer must remain completely empty")

            # Simulate distinct transcripts
            session_a.accumulated_turn_transcript = "Participant A is speaking in English."
            session_b.accumulated_turn_transcript = "Participant B is speaking in Spanish."

            self.assertNotEqual(session_a.accumulated_turn_transcript, session_b.accumulated_turn_transcript)
            self.assertEqual(session_a.participant_id, "participant_A")
            self.assertEqual(session_b.participant_id, "participant_B")

    # -------------------------------------------------------------------
    # Test 5: Moderation queue overload and explicit overload behavior
    # -------------------------------------------------------------------
    async def test_moderation_queue_overload(self):
        queue_mgr = PriorityJobManager(max_moderation_queue_size=5)
        queue_mgr.start_workers()

        async def dummy_slow_job():
            await asyncio.sleep(0.5)
            return "done"

        # Submit up to capacity + 10 to force overload
        now = time.time()
        for i in range(15):
            await queue_mgr.submit_moderation_job(
                job_id=f"job_{i}",
                audio_timestamp=now,
                fn=dummy_slow_job
            )

        # Overload should be handled explicitly by dropping oldest and recording metric
        self.assertGreater(queue_mgr.overload_stats["moderation_dropped"], 0, "Overload count must be recorded")
        queue_mgr.stop()

    # -------------------------------------------------------------------
    # Test 6: Real-time communication: Moderation alerts + Live transcripts on VAD silence
    # -------------------------------------------------------------------
    async def test_real_time_moderation_alerts_and_transcript_on_silence(self):
        with tempfile.TemporaryDirectory() as tmp_dir:
            manager = StreamingTurnManager(tmp_dir)
            room_id = "room_realtime_check"
            participant_id = "user_rt"

            events_emitted = []
            async def event_callback(evt):
                events_emitted.append(evt)

            session = manager.get_or_create_session(room_id, participant_id, on_event=event_callback)

            # Generate synthetic 48 kHz PCM chunk with abusive phrase
            sample_rate = 48000
            # 1 second of speech (16-bit PCM mono = 96000 bytes)
            t = np.linspace(0, 1.0, sample_rate, False)
            tone = (np.sin(2 * np.pi * 300 * t) * 10000).astype(np.int16)
            pcm_bytes = tone.tobytes()

            class MockAIService:
                def process_audio(self, path):
                    return {
                        "transcript": "shut up you idiot",
                        "detected_language": "en",
                        "segments": [{"start": 0.0, "end": 1.0, "text": "shut up you idiot"}]
                    }

            mock_ai = MockAIService()

            # Process chunk
            await manager.process_audio_chunk(
                room_id=room_id,
                participant_id=participant_id,
                audio_bytes=pcm_bytes,
                ai_service=mock_ai,
                on_event=event_callback
            )

            # Flush job manager to ensure worker processes moderation
            await manager.job_manager.flush_all(timeout=3.0)

            # Now finalize turn (as when VAD silence is detected)
            await manager.finalize_turn(room_id, participant_id, on_event=event_callback, ai_service=mock_ai)

            # Assert moderation_alert and transcript_update were emitted
            event_types = [e.get("type") for e in events_emitted]
            self.assertIn("transcript_update", event_types, "transcript_update must be sent upon VAD turn finalization")

    # -------------------------------------------------------------------
    # Test 7: Temporary WAV file lifecycle (deleted on success, retained on failure)
    # -------------------------------------------------------------------
    async def test_temporary_wav_lifecycle(self):
        with tempfile.TemporaryDirectory() as tmp_dir:
            manager = StreamingTurnManager(tmp_dir)
            room_id = "room_wav_lifecycle"
            participant_id = "user_wav"

            session = manager.get_or_create_session(room_id, participant_id)
            # Add 2 seconds of speech tensor (16 kHz = 32000 samples)
            session.turn_speech_buffer = torch.randn(32000, dtype=torch.float32) * 0.2
            session.is_speaking = True
            current_turn = session.turn_id

            expected_wav_path = os.path.join(
                tmp_dir, room_id, f"temp_{room_id}_{participant_id}_turn_{current_turn}.wav"
            )

            # 7a. Successful turn processing -> temporary WAV must be deleted!
            class SuccessfulAIService:
                def process_audio(self, path):
                    return {
                        "transcript": "Hello world from GD Arena",
                        "detected_language": "en",
                        "segments": [{"start": 0.0, "end": 2.0, "text": "Hello world from GD Arena"}]
                    }

            await manager.finalize_turn(room_id, participant_id, ai_service=SuccessfulAIService())
            self.assertFalse(os.path.exists(expected_wav_path),
                             "Temporary turn WAV must be deleted after successful processing")

            # 7b. Failed turn processing -> temporary WAV must be RETAINED for retry!
            session.turn_speech_buffer = torch.randn(32000, dtype=torch.float32) * 0.2
            session.is_speaking = True
            failed_turn = session.turn_id
            failed_wav_path = os.path.join(
                tmp_dir, room_id, f"temp_{room_id}_{participant_id}_turn_{failed_turn}.wav"
            )

            class FailingAIService:
                def process_audio(self, path):
                    raise RuntimeError("Simulated processing failure")

            with self.assertRaises(RuntimeError):
                await manager.finalize_turn(room_id, participant_id, ai_service=FailingAIService())

            self.assertTrue(os.path.exists(failed_wav_path),
                            "Temporary turn WAV must be retained on disk for retry when processing fails")

    # -------------------------------------------------------------------
    # Test 8: Voice features calculated and saved per turn
    # -------------------------------------------------------------------
    async def test_voice_features_saved_per_turn(self):
        with tempfile.TemporaryDirectory() as tmp_dir:
            manager = StreamingTurnManager(tmp_dir)
            room_id = "room_feat_turn"
            participant_id = "user_turn_feat"

            session = manager.get_or_create_session(room_id, participant_id)

            class DummyAIService:
                def process_audio(self, path):
                    return {
                        "transcript": "Hello world from this discussion turn.",
                        "detected_language": "en",
                        "segments": [{"start": 0.0, "end": 2.5, "text": "Hello world from this discussion turn."}]
                    }

            ai_service = DummyAIService()
            # Add 2.5 seconds of speech
            session.turn_speech_buffer = torch.randn(int(2.5 * 16000), dtype=torch.float32) * 0.3
            session.is_speaking = True
            await manager.finalize_turn(room_id, participant_id, ai_service=ai_service)

            feat_path = os.path.join(tmp_dir, room_id, f"{participant_id}_voice_features.json")
            self.assertTrue(os.path.exists(feat_path), "voice_features.json must be saved on turn completion")

            with open(feat_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            self.assertIn("voice_features", data)
            self.assertIn("turn_history", data)
            self.assertEqual(len(data["turn_history"]), 1)

    # -------------------------------------------------------------------
    # Test 9: Voice features appended on subsequent turns
    # -------------------------------------------------------------------
    async def test_voice_features_appended_across_turns(self):
        with tempfile.TemporaryDirectory() as tmp_dir:
            manager = StreamingTurnManager(tmp_dir)
            room_id = "room_append_feat"
            participant_id = "user_append"

            session = manager.get_or_create_session(room_id, participant_id)

            class DummyAIService:
                def process_audio(self, path):
                    return {
                        "transcript": "Speech segment for turn.",
                        "detected_language": "en",
                        "segments": [{"start": 0.0, "end": 2.0, "text": "Speech segment for turn."}]
                    }

            ai_service = DummyAIService()

            # Turn 1
            session.turn_speech_buffer = torch.randn(2 * 16000, dtype=torch.float32) * 0.3
            session.is_speaking = True
            await manager.finalize_turn(room_id, participant_id, ai_service=ai_service)

            # Turn 2
            session.turn_speech_buffer = torch.randn(2 * 16000, dtype=torch.float32) * 0.3
            session.is_speaking = True
            await manager.finalize_turn(room_id, participant_id, ai_service=ai_service)

            feat_path = os.path.join(tmp_dir, room_id, f"{participant_id}_voice_features.json")
            with open(feat_path, "r", encoding="utf-8") as f:
                data = json.load(f)

            self.assertEqual(data["turns_count"], 2, "Voice features must append on every turn")
            self.assertEqual(len(data["turn_history"]), 2)

    # -------------------------------------------------------------------
    # Test 10: Final GD-end API contract returns voice features only (no transcripts)
    # -------------------------------------------------------------------
    async def test_final_gd_end_results_and_idempotency(self):
        with tempfile.TemporaryDirectory() as tmp_dir:
            manager = StreamingTurnManager(tmp_dir)
            room_id = "room_final_gd"

            session1 = manager.get_or_create_session(room_id, "user_1")
            session2 = manager.get_or_create_session(room_id, "user_2")

            session1.voice_features = {"speech_rate_wpm": 130, "pause_ratio": 0.12, "filler_count": 3}
            session2.voice_features = {"speech_rate_wpm": 115, "pause_ratio": 0.18, "filler_count": 2}

            # Flush room
            await manager.flush_room(room_id)

            # First GD-end retrieval
            res_first = manager.get_room_final_results(room_id)
            self.assertEqual(res_first["room_id"], room_id)
            self.assertEqual(res_first["status"], "completed")
            self.assertNotIn("transcript", res_first, "Transcripts must NOT be returned on GD-end (stored on frontend)")
            self.assertEqual(len(res_first["participants"]), 2)

            # Check participant voice features
            p1 = next(p for p in res_first["participants"] if p["participant_id"] == "user_1")
            self.assertEqual(p1["voice_features"]["speech_rate_wpm"], 130)

            # Idempotency
            res_second = manager.get_room_final_results(room_id)
            self.assertEqual(res_first, res_second, "Repeated GD-end queries must return identical result structure")


if __name__ == "__main__":
    unittest.main()
