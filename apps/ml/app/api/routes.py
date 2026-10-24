import asyncio
import os
import json
import logging
from typing import Optional
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, UploadFile, File
from fastapi.responses import FileResponse, HTMLResponse
from pydantic import BaseModel

from app.services.ai import get_ai_service
from app.api.controllers.transcription_controller import TranscriptionController
from app.api.controllers.evaluation_controller import EvaluationController
from app.services.turn_manager import get_turn_manager, clean_overlap
from app.services.priority_queue import get_job_manager

logger = logging.getLogger(__name__)

router = APIRouter()

# --------------------------------------------------
# Initialize controllers & managers
# --------------------------------------------------
transcription_controller = TranscriptionController(get_ai_service())
evaluation_controller = EvaluationController()

AUDIO_STORAGE_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
    "storage",
    "gd_audio"
)
os.makedirs(AUDIO_STORAGE_DIR, exist_ok=True)

turn_manager = get_turn_manager(AUDIO_STORAGE_DIR)
job_manager = get_job_manager()

# Tracks active rooms and finalized results for idempotency
finalized_room_results = {}
active_room_status = {}  # room_id -> is_active (bool)

# --------------------------------------------------
# REST APIs
# --------------------------------------------------
router.add_api_route(
    "/transcribe",
    transcription_controller.transcribe,
    methods=["POST"]
)

router.add_api_route(
    "/evaluate",
    evaluation_controller.evaluate,
    methods=["POST"]
)

router.add_api_route(
    "/evaluate/{room_id}",
    evaluation_controller.evaluate_by_room_id,
    methods=["GET", "POST"]
)


@router.post("/whisper")
async def whisper_transcribe_route(file: UploadFile = File(...)):
    """
    Dedicated lightweight Whisper endpoint for remote GPU inference.
    Executes ONLY Whisper transcription and alignment on GPU.
    Does NOT run voice features, moderation, or evaluation.
    """
    import tempfile
    import shutil
    ai_service = get_ai_service()

    filename = file.filename or "audio.wav"
    suffix = os.path.splitext(filename)[1] or ".wav"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        shutil.copyfileobj(file.file, tmp)
        tmp_path = tmp.name

    try:
        if hasattr(ai_service, "transcribe_only"):
            result = ai_service.transcribe_only(tmp_path)
        else:
            result = ai_service.process_audio(tmp_path)

        return {
            "success": True,
            "message": "Whisper transcription completed successfully.",
            "data": {
                "transcript": result.get("transcript", ""),
                "detected_language": result.get("detected_language", "en"),
                "translated_language": result.get("translated_language", "en"),
                "segments": result.get("segments", [])
            }
        }
    except Exception as e:
        logger.error(f"Whisper inference error on GPU: {e}")
        return {
            "success": False,
            "message": str(e),
            "data": None
        }
    finally:
        if os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except Exception:
                pass


@router.get("/ui")
async def get_test_ui():
    ui_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "test_ui.html")
    if os.path.exists(ui_path):
        return FileResponse(ui_path)
    return HTMLResponse("<h1>test_ui.html not found</h1>")






class GDEndRequest(BaseModel):
    room_id: Optional[str] = "default_room"
    topic: Optional[str] = None


@router.post("/gd/end")
@router.post("/gd/{room_id}/end")
async def end_gd(
    room_id: Optional[str] = None,
    payload: Optional[GDEndRequest] = None
):
    """
    Finalizes the GD session:
    - Stops accepting new incoming audio for this room.
    - Flushes pending speech buffers and awaits in-flight transcription & moderation jobs.
    - Finalizes each participant's English transcript alongside accumulated voice features.
    - Safe & idempotent: repeated requests return cached final results without duplicate processing.
    """
    target_room = room_id or (payload.room_id if payload else None) or "default_room"

    # 1. Idempotency Check: if already finalized, return cached result immediately
    if target_room in finalized_room_results:
        print(f"Returning cached GD-end results for room '{target_room}' (idempotent).")
        return finalized_room_results[target_room]

    print(f"\n[GD-End] Finalizing GD session for room: '{target_room}'")

    # 2. Stop accepting new audio for this room
    active_room_status[target_room] = False

    # Set topic if provided
    if payload and payload.topic:
        turn_manager.set_room_topic(target_room, payload.topic)

    # 3. Flush pending speech buffers and wait for queued jobs
    ai_service = get_ai_service()
    await turn_manager.flush_room(target_room, ai_service=ai_service)

    # 4. Collect final room results matching the confirmed contract
    result = turn_manager.get_room_final_results(target_room)

    # 5. Cache result for repeated request safety
    finalized_room_results[target_room] = result

    print("========================================")
    print("FINAL GD RESULTS (Voice Features Only)")
    print("Room ID           :", result.get("room_id"))
    print("Status            :", result.get("status"))
    print("Total Participants:", len(result.get("participants", [])))
    for p in result.get("participants", []):
        print(f" - {p.get('participant_id')}: features={p.get('voice_features')}")
    print("========================================\n")

    return result


@router.get("/gd/{room_id}/transcripts")
async def get_gd_transcripts(
    room_id: str,
    participant_id: Optional[str] = Query(None)
):
    """
    Fetches stored transcripts from ML Storage for a room or specific participant.
    """
    return turn_manager.get_room_transcripts(room_id, participant_id)


# --------------------------------------------------
# WebSocket - Streaming Audio
# --------------------------------------------------
async def _handle_audio_websocket(
    websocket: WebSocket,
    room_id: str,
    participant_id: str,
    speaker_name: Optional[str] = None,
    topic: Optional[str] = None
):
    print(f"\n[WebSocket] Connected: room '{room_id}', participant '{participant_id}' (speaker: '{speaker_name or participant_id}')")
    await websocket.accept()

    active_room_status[room_id] = True
    if topic:
        turn_manager.set_room_topic(room_id, topic)

    ai_service = get_ai_service()

    async def on_event(event_dict: dict):
        # Real-Time Events: moderation alerts + transcript updates (on VAD silence)
        if event_dict.get("type") in ["moderation_alert", "moderation_status", "transcript_update"]:
            try:
                await websocket.send_json(event_dict)
            except Exception as e:
                logger.debug(f"Could not send WebSocket event to {participant_id}: {e}")

    try:
        while True:
            # Check if room was stopped by /gd/end
            if not active_room_status.get(room_id, True):
                print(f"[WebSocket] Room '{room_id}' finalized by GD-end. Closing audio stream.")
                break

            message = await websocket.receive()
            msg_type = message.get("type")

            if msg_type == "websocket.disconnect":
                print(f"[WebSocket] Disconnected: {participant_id}")
                break

            # Handle binary audio chunks (48 kHz PCM 16-bit mono)
            if "bytes" in message and message["bytes"]:
                audio_bytes = message["bytes"]
                try:
                    await turn_manager.process_audio_chunk(
                        room_id=room_id,
                        participant_id=participant_id,
                        audio_bytes=audio_bytes,
                        ai_service=ai_service,
                        speaker_name=speaker_name,
                        on_event=on_event
                    )
                except Exception as e:
                    logger.error(f"[WebSocket] Audio chunk processing error for {participant_id}: {e}")

            # Handle control text messages (e.g. "stop", "finish")
            elif "text" in message and message["text"]:
                cmd = message["text"].strip().lower()
                if cmd in ["stop", "finish", "end"]:
                    print(f"[WebSocket] Stop command received from {participant_id}")
                    await turn_manager.finalize_turn(room_id, participant_id, on_event, ai_service=ai_service)
                    await asyncio.sleep(0.3)
                    break

    except WebSocketDisconnect:
        print(f"[WebSocket] Client disconnected: {participant_id}")
    except Exception as e:
        print(f"[WebSocket] Stream error for {participant_id}: {e}")
    finally:
        # Finalize active turn upon disconnect
        try:
            await turn_manager.finalize_turn(room_id, participant_id, on_event, ai_service=ai_service)
        except Exception as e:
            logger.debug(f"Error finalizing turn on disconnect: {e}")

        try:
            await websocket.close()
        except Exception:
            pass


@router.websocket("/audio/{room_id}/{participant_id}")
async def audio_websocket_room(
    websocket: WebSocket,
    room_id: str,
    participant_id: str,
    speaker_name: Optional[str] = Query(None),
    topic: Optional[str] = Query(None)
):
    await _handle_audio_websocket(
        websocket,
        room_id,
        participant_id,
        speaker_name=speaker_name,
        topic=topic
    )


@router.websocket("/audio/{participant_id}")
async def audio_websocket_participant_only(
    websocket: WebSocket,
    participant_id: str
):
    await _handle_audio_websocket(websocket, "default_room", participant_id)