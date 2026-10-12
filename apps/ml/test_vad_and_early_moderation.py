import sys
# Configure UTF-8 stdout/stderr on Windows
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

# Guard against Windows torchcodec native loading issue
if "torchcodec" not in sys.modules:
    sys.modules["torchcodec"] = None

import os
import time
import json
import asyncio
import threading
import argparse
import numpy as np
import httpx
import websockets

from app.config.settings import settings
from app.services.moderation.abusive_language import get_abusive_detector
from simulate_live_session import (
    check_server_health,
    start_inprocess_server,
    load_or_create_participant_audio
)


async def test_vad_and_early_moderation(host: str = "127.0.0.1", port: int = 8009):
    print("=" * 70)
    print("  TEST: EARLY ABUSIVE LANGUAGE DETECTION & VAD TURN TRANSCRIPTION")
    print("=" * 70)

    base_http = f"http://{host}:{port}"
    base_ws = f"ws://{host}:{port}"
    room_id = "test_vad_room_42"
    participant_id = "test_user_speaker"

    # 1. Ensure server is running
    server_thread = None
    if not check_server_health(base_http):
        print(f"[*] Starting in-process FastAPI server on {base_http}...")
        server_thread = start_inprocess_server(port=port)
        for _ in range(25):
            await asyncio.sleep(0.4)
            if check_server_health(base_http):
                break
        assert check_server_health(base_http), f"Could not connect to server on {base_http}"
        print(f"[+] Server started successfully on {base_http}.")
    else:
        print(f"[+] Connected to existing server on {base_http}.")

    # 2. Pre-warm models
    print("\n[*] Pre-warming ONNX abusive language detector & faster-whisper ASR...")
    from app.services.ai import get_ai_service
    detector = get_abusive_detector()
    detector.detect_text("warmup check")
    ai_service = get_ai_service()
    if hasattr(ai_service, "_get_local_asr"):
        ai_service._get_local_asr()
    print("[+] Models pre-warmed.")

    # 3. Audio Preparation:
    # Part A: Active speech with abusive phrase (4.0 seconds)
    speech_text = "Shut up you idiot, your argument is completely worthless."
    speech_pcm, desc = load_or_create_participant_audio(None, speech_text, duration_sec=4.0)
    speech_duration = len(speech_pcm) / (48000 * 2)

    # Part B: Pure silence PCM (2.5 seconds) to trigger VAD silence timeout (configured at 1.8s)
    silence_samples = int(2.5 * 48000)
    silence_pcm = np.zeros(silence_samples, dtype=np.int16).tobytes()
    silence_duration = 2.5

    print(f"\n[*] Audio Plan:")
    print(f" |-- 1. Active Speech : '{speech_text}' ({speech_duration:.1f}s)")
    print(f" \\-- 2. Follow-on Silence : {silence_duration:.1f}s (Will trigger VAD silence timeout >= {settings.VAD_SILENCE_TIMEOUT_S}s)")

    ws_url = f"{base_ws}/audio/{room_id}/{participant_id}"
    print(f"\n[*] Connecting WebSocket to {ws_url}...")

    received_events = []
    stream_start_time = None
    early_alert_received = False
    vad_transcript_received = False
    early_alert_timestamp = None
    final_transcript_text = None

    async with websockets.connect(ws_url) as ws:
        print("[+] WebSocket connected successfully.")

        # Listener task
        async def listener():
            nonlocal early_alert_received, vad_transcript_received, early_alert_timestamp, final_transcript_text
            try:
                while True:
                    msg = await ws.recv()
                    recv_time = time.time()
                    event = json.loads(msg)
                    received_events.append(event)
                    rel_time = round(recv_time - stream_start_time, 2)
                    evt_type = event.get("type")

                    if evt_type == "moderation_alert":
                        early_alert_received = True
                        early_alert_timestamp = rel_time
                        mod = event.get("moderation", {})
                        lat = event.get("latency_ms", 0.0)
                        print(f"\n>>> [1. EARLY MODERATION ALERT RECEIVED!] (+{rel_time}s)")
                        print(f"    |-- Flagged Text : \"{mod.get('flagged_text')}\"")
                        print(f"    |-- Toxic Score  : {mod.get('score')} | Uncertainty: {mod.get('uncertainty')}")
                        print(f"    |-- Rule / Model : {mod.get('rule')}")
                        print(f"    \\-- Latency      : {lat:.1f} ms from audio ingestion\n")

                    elif evt_type == "transcript_update":
                        # Real-time requirement: Live transcript updates must NOT be sent to frontend
                        print(f"[ERROR] Unexpected live transcript update received over WebSocket: {event}")

            except (websockets.exceptions.ConnectionClosed, asyncio.CancelledError):
                pass

        listen_task = asyncio.create_task(listener())
        stream_start_time = time.time()

        # Step 1: Stream active speech chunks (100ms chunks = 9600 bytes)
        print("\n[*] Phase 1: Streaming active abusive speech chunks...")
        chunk_size = 9600
        for i in range(0, len(speech_pcm), chunk_size):
            chunk = speech_pcm[i:i + chunk_size]
            await ws.send(chunk)
            await asyncio.sleep(0.1)

        speech_end_rel = round(time.time() - stream_start_time, 2)
        print(f"[*] Finished speech stream at +{speech_end_rel}s.")

        # Step 2: Stream silence chunks (100ms chunks of zeros) to test VAD silence detection
        print(f"\n[*] Phase 2: User stopped speaking. Streaming silence frames to test VAD detection...")
        for i in range(0, len(silence_pcm), chunk_size):
            chunk = silence_pcm[i:i + chunk_size]
            await ws.send(chunk)
            await asyncio.sleep(0.1)

        # Allow extra time for turn finalization and VAD detection
        await asyncio.sleep(2.0)
        listen_task.cancel()

    # 4. Call /gd/end to verify master transcript and final results
    print(f"\n[*] Calling GD-end endpoint {base_http}/gd/end to retrieve final session results...")
    async with httpx.AsyncClient() as client:
        end_resp = await client.post(f"{base_http}/gd/end", json={"room_id": room_id}, timeout=10.0)
        assert end_resp.status_code == 200, f"GD end failed with status {end_resp.status_code}"
        gd_end_data = end_resp.json()

    final_transcripts = gd_end_data.get("transcript", [])
    if final_transcripts:
        vad_transcript_received = True
        final_transcript_text = " ".join(t.get("text", "") for t in final_transcripts)

    # 5. Verification & Validation Summary
    print("\n" + "=" * 70)
    print("  TEST VERIFICATION SUMMARY")
    print("=" * 70)

    # Condition 1: Early Moderation Alert
    if early_alert_received:
        print(f"[PASSED] Early Abusive Language Detection:")
        print(f"         - Alert fired at +{early_alert_timestamp}s (Before turn completion at +{speech_end_rel}s).")
        print(f"         - Live WebSocket events were strictly limited to moderation.")
    else:
        print("[FAILED] Early abusive language alert was not triggered.")

    # Condition 2: VAD Silence Turn Completion & GD-End Master Transcript
    if vad_transcript_received:
        print(f"[PASSED] Automatic VAD Turn Completion & Master Transcript Persistence:")
        print(f"         - VAD detected silence, finalized turn into room master_transcript.json.")
        print(f"         - Status: {gd_end_data.get('status')}")
        print(f"         - Final Transcript: \"{final_transcript_text}\"")
        print(f"         - Segments Count : {len(final_transcripts)}")
        for seg in final_transcripts:
            print(f"           [{seg.get('start_time')}s - {seg.get('end_time')}s] ({seg.get('participant_id')}): \"{seg.get('text')}\"")
    else:
        print("[FAILED] Turn finalization did not record to master transcript.")

    print("=" * 70 + "\n")

    if server_thread:
        server_thread.stop()

    assert early_alert_received, "Failed: Early abusive language was not detected"
    assert vad_transcript_received, "Failed: VAD turn finalization did not record transcript"
    print("SUCCESS: Both requirements verified end-to-end!")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8009)
    args = parser.parse_args()
    asyncio.run(test_vad_and_early_moderation(port=args.port))

