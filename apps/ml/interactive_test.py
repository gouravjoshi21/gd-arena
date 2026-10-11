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
import wave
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


def print_header():
    print("\n" + "=" * 70)
    print("      GD ARENA - INTERACTIVE LIVE AUDIO & MODERATION TEST")
    print("=" * 70)


async def ensure_server(host: str, port: int):
    base_http = f"http://{host}:{port}"
    if not check_server_health(base_http):
        print(f"[*] Starting background ML server on {base_http}...")
        server_thread = start_inprocess_server(port=port)
        for _ in range(25):
            await asyncio.sleep(0.4)
            if check_server_health(base_http):
                break
        assert check_server_health(base_http), f"Could not start server on {base_http}"
        print(f"[+] Server started and ready on {base_http}.")
        return server_thread
    else:
        print(f"[+] Connected to existing server on {base_http}.")
        return None


async def run_live_microphone_stream(base_ws: str, room_id: str, participant_id: str):
    import sounddevice as sd

    url = f"{base_ws}/audio/{room_id}/{participant_id}"
    print(f"\n[*] Connecting to WebSocket: {url}...")

    sample_rate = 48000
    chunk_samples = 4800  # 100ms chunk (4800 samples)
    audio_queue = asyncio.Queue()
    stop_event = asyncio.Event()

    def mic_callback(indata, frames, time_info, status):
        if status:
            pass
        # indata is float32 mono (-1.0 to +1.0)
        pcm_16 = (np.clip(indata[:, 0], -1.0, 1.0) * 32767).astype(np.int16)
        audio_queue.put_nowait(pcm_16.tobytes())

    async with websockets.connect(url) as ws:
        print("[+] WebSocket connected.")
        print("\n" + "-" * 70)
        print("🎤 LIVE MICROPHONE ACTIVE! Speak into your microphone now.")
        print("   - Speak abusive words (e.g. 'shut up', 'idiot') -> Watch EARLY alert trigger.")
        print("   - Stop speaking & pause for ~1.8s               -> Watch VAD finalize turn & return transcript.")
        print("   - Press Ctrl+C in terminal when finished.")
        print("-" * 70 + "\n")

        # Listener task
        async def event_listener():
            try:
                while not stop_event.is_set():
                    msg = await ws.recv()
                    event = json.loads(msg)
                    evt_type = event.get("type")

                    if evt_type == "moderation_alert":
                        mod = event.get("moderation", {})
                        lat = event.get("latency_ms", 0.0)
                        print(f"\n⚡ [EVENT: EARLY MODERATION ALERT!]")
                        print(f"   |-- Flagged Text : \"{mod.get('flagged_text')}\"")
                        print(f"   |-- Toxic Score  : {mod.get('score')} (Uncertainty: {mod.get('uncertainty')})")
                        print(f"   |-- Rule / Model : {mod.get('rule')}")
                        print(f"   \\-- Latency      : {lat:.1f} ms\n")

                    elif evt_type == "transcript_update":
                        is_final = event.get("is_final")
                        status = "FINAL (VAD Silence Detected)" if is_final else "PARTIAL"
                        print(f"\n📝 [EVENT: TRANSCRIPT UPDATE - {status}]")
                        print(f"   |-- Transcribed Text : \"{event.get('text')}\"")
                        print(f"   |-- Language         : {event.get('detected_language')} -> {event.get('transcript_language')}")
                        print(f"   \\-- Turn ID          : {event.get('turn_id')}\n")

            except (websockets.exceptions.ConnectionClosed, asyncio.CancelledError):
                pass

        listen_task = asyncio.create_task(event_listener())

        # Sender task
        async def audio_sender():
            try:
                # Open 48 kHz mono microphone stream
                with sd.InputStream(
                    samplerate=sample_rate,
                    channels=1,
                    dtype="float32",
                    blocksize=chunk_samples,
                    callback=mic_callback
                ):
                    while not stop_event.is_set():
                        pcm_bytes = await audio_queue.get()
                        await ws.send(pcm_bytes)

            except asyncio.CancelledError:
                pass

        sender_task = asyncio.create_task(audio_sender())

        try:
            while True:
                await asyncio.sleep(0.5)
        except (KeyboardInterrupt, asyncio.CancelledError):
            print("\n[*] Stopping microphone stream...")
            stop_event.set()
            sender_task.cancel()
            try:
                await ws.send("finish")
                await asyncio.sleep(1.0)
            except Exception:
                pass
            listen_task.cancel()


async def run_audio_data_stream(base_ws: str, room_id: str, participant_id: str, pcm_bytes: bytes, description: str):
    url = f"{base_ws}/audio/{room_id}/{participant_id}"
    print(f"\n[*] Connecting to WebSocket: {url}...")
    print(f"[*] Playing: {description}")

    async with websockets.connect(url) as ws:
        print("[+] WebSocket connected.")
        stream_start_time = time.time()

        async def listener():
            try:
                while True:
                    msg = await ws.recv()
                    rel_time = round(time.time() - stream_start_time, 2)
                    event = json.loads(msg)
                    evt_type = event.get("type")

                    if evt_type == "moderation_alert":
                        mod = event.get("moderation", {})
                        lat = event.get("latency_ms", 0.0)
                        print(f"\n⚡ [EVENT: EARLY MODERATION ALERT] (+{rel_time}s)")
                        print(f"   |-- Flagged Text : \"{mod.get('flagged_text')}\"")
                        print(f"   |-- Toxic Score  : {mod.get('score')} (Uncertainty: {mod.get('uncertainty')})")
                        print(f"   \\-- Latency      : {lat:.1f} ms\n")

                    elif evt_type == "transcript_update" and event.get("is_final"):
                        print(f"\n📝 [EVENT: VAD TURN COMPLETED - FINAL TRANSCRIPT] (+{rel_time}s)")
                        print(f"   |-- Final Text   : \"{event.get('text')}\"")
                        print(f"   |-- Language     : {event.get('detected_language')} -> {event.get('transcript_language')}")
                        print(f"   \\-- Turn ID      : {event.get('turn_id')}\n")

            except (websockets.exceptions.ConnectionClosed, asyncio.CancelledError):
                pass

        listen_task = asyncio.create_task(listener())

        # Phase 1: Stream speech in 100ms chunks
        chunk_size = 9600
        print("\n[*] Phase 1: Streaming active speech...")
        for i in range(0, len(pcm_bytes), chunk_size):
            chunk = pcm_bytes[i:i + chunk_size]
            await ws.send(chunk)
            await asyncio.sleep(0.1)

        # Phase 2: Stream 2.5 seconds of silence to test VAD detection
        print("[*] Phase 2: Speech finished. Streaming silence frames to test VAD silence completion...")
        silence_chunk = np.zeros(4800, dtype=np.int16).tobytes()
        for _ in range(25):  # 2.5s of silence
            await ws.send(silence_chunk)
            await asyncio.sleep(0.1)

        await asyncio.sleep(2.0)
        listen_task.cancel()

    # Call /gd/end to display room master transcript and voice features
    base_http = base_ws.replace("ws://", "http://").replace("wss://", "https://")
    try:
        async with httpx.AsyncClient() as client:
            res = await client.post(f"{base_http}/gd/end", json={"room_id": room_id}, timeout=5.0)
            if res.status_code == 200:
                data = res.json()
                print("\n" + "=" * 65)
                print(f"  GD-END RESULTS (Room: {room_id})")
                print("=" * 65)
                print(f"Status             : {data.get('status')}")
                transcript = data.get("transcript", [])
                print(f"Master Transcript  : {len(transcript)} segment(s)")
                for seg in transcript:
                    print(f"  [{seg.get('start_time')}s - {seg.get('end_time')}s] ({seg.get('participant_id')}): \"{seg.get('text')}\"")
                for p in data.get("participants", []):
                    print(f"  - {p.get('participant_id')}: features={p.get('voice_features') or 'None (< 15s speech)'}")
                print("=" * 65 + "\n")
    except Exception as e:
        print(f"[!] GD-End query: {e}")


async def main_async():
    print_header()

    parser = argparse.ArgumentParser(description="GD Arena Interactive Audio & Moderation Test")
    parser.add_argument("--mic", action="store_true", help="Speak directly using your live microphone")
    parser.add_argument("--text", default=None, help="Custom text phrase to synthesize and stream")
    parser.add_argument("--audio", default=None, help="Path to custom .wav file to stream")
    parser.add_argument("--host", default="127.0.0.1", help="Host address (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8000, help="Port (default: 8000)")
    parser.add_argument("--room-id", default="interactive_room_1", help="Room ID")
    parser.add_argument("--participant-id", default="my_user_test", help="Participant ID")

    args = parser.parse_args()

    # Ensure backend server is up
    server_thread = await ensure_server(args.host, args.port)
    base_ws = f"ws://{args.host}:{args.port}"

    mode = None
    if args.mic:
        mode = "1"
    elif args.text:
        mode = "2"
    elif args.audio:
        mode = "3"

    if mode is None:
        print("\nChoose how you want to test:")
        print("  [1] Speak with your Live Microphone (Real-time voice)")
        print("  [2] Type a custom sentence / phrase to test")
        print("  [3] Stream an existing WAV audio file")
        print("  [4] Quick automated test (Shut up you idiot... -> VAD silence completion)")
        print()
        choice = input("Select an option [1-4] (default: 1): ").strip() or "1"
        mode = choice

    try:
        if mode == "1":
            await run_live_microphone_stream(base_ws, args.room_id, args.participant_id)

        elif mode == "2":
            text = args.text
            if not text:
                text = input("\nEnter the sentence you want to test: ").strip()
                if not text:
                    text = "Shut up you idiot, your argument is completely worthless."
            pcm, desc = load_or_create_participant_audio(None, text, duration_sec=4.0)
            await run_audio_data_stream(base_ws, args.room_id, args.participant_id, pcm, desc)

        elif mode == "3":
            wav_path = args.audio
            if not wav_path:
                wav_path = input("\nEnter the path to your .wav file: ").strip().strip('"\'')
            if not os.path.exists(wav_path):
                print(f"[!] File not found: {wav_path}")
                return
            with wave.open(wav_path, "rb") as wf:
                pcm = wf.readframes(wf.getnframes())
            await run_audio_data_stream(base_ws, args.room_id, args.participant_id, pcm, f"File: {wav_path}")

        elif mode == "4":
            text = "Shut up you idiot, your argument is completely worthless."
            pcm, desc = load_or_create_participant_audio(None, text, duration_sec=4.0)
            await run_audio_data_stream(base_ws, args.room_id, args.participant_id, pcm, desc)

        else:
            print("[!] Invalid option selected.")

    finally:
        if server_thread:
            server_thread.stop()


def main():
    try:
        asyncio.run(main_async())
    except KeyboardInterrupt:
        print("\n[*] Exiting interactive test.")


if __name__ == "__main__":
    main()

