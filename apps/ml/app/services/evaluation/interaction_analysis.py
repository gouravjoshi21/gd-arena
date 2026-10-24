from typing import List, Dict, Any


def analyze_interaction(segments: List[Dict[str, Any]], min_overlap: float = 0.3) -> Dict[str, Any]:
    """
    Detect potential interruptions using timestamp overlap.

    The speaker who starts later during another speaker's
    segment is marked as the potential interrupter.
    Supports segments formatted with either 'speaker_id' or 'participant_id',
    and timestamps with 'start'/'end' or 'start_time'/'end_time'.
    """
    normalized_segments = []
    for s in segments:
        speaker = s.get("speaker_id") or s.get("participant_id") or "unknown"
        start = s.get("start") if s.get("start") is not None else s.get("start_time", 0.0)
        end = s.get("end") if s.get("end") is not None else s.get("end_time", 0.0)
        normalized_segments.append({
            "speaker_id": str(speaker),
            "start": float(start),
            "end": float(end),
            "text": s.get("text", "")
        })

    normalized_segments = sorted(normalized_segments, key=lambda x: x["start"])

    total_speaking_time = sum(
        max(0.0, s["end"] - s["start"]) for s in normalized_segments
    )

    interruption_events = []
    interruptions_by_speaker: Dict[str, int] = {}
    overlap_seconds = 0.0

    for i, current in enumerate(normalized_segments):
        for later in normalized_segments[i + 1:]:
            if later["start"] >= current["end"]:
                break

            if current["speaker_id"] == later["speaker_id"]:
                continue

            overlap_start = max(
                current["start"], later["start"]
            )
            overlap_end = min(
                current["end"], later["end"]
            )
            overlap = overlap_end - overlap_start

            if overlap < min_overlap:
                continue

            # The later-starting speaker is the potential interrupter.
            if later["start"] > current["start"]:
                interrupter = later["speaker_id"]
                interrupted = current["speaker_id"]
                event_time = later["start"]
            else:
                # Simultaneous starts do not establish who interrupted.
                continue

            interruption_events.append({
                "interrupter": interrupter,
                "interrupted_participant": interrupted,
                "timestamp": round(event_time, 2),
                "overlap_seconds": round(overlap, 2)
            })

            interruptions_by_speaker[interrupter] = (
                interruptions_by_speaker.get(interrupter, 0) + 1
            )

            overlap_seconds += overlap

    return {
        "total_speaking_time": round(total_speaking_time, 2),
        "number_of_turns": len(normalized_segments),
        "overlap_seconds": round(overlap_seconds, 2),
        "overlap_events": len(interruption_events),
        "interruption_events": interruption_events,
        "interruptions_by_speaker": interruptions_by_speaker
    }
