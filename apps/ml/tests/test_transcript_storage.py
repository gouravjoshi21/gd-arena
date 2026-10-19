import os
import json
import tempfile
import unittest
import torch

from app.services.turn_manager import StreamingTurnManager


class TestTranscriptStorage(unittest.IsolatedAsyncioTestCase):

    async def test_unified_session_file_in_ml_storage_with_actual_ids(self):
        with tempfile.TemporaryDirectory() as tmp_dir:
            manager = StreamingTurnManager(tmp_dir)
            room_id = "DK53SCAV"
            topic = "Impact of Artificial Intelligence on Employment"
            manager.set_room_topic(room_id, topic)

            # Participant 1: actual ID "14", display name "Admin"
            p1_id = "14"
            p1_name = "Admin"
            session1 = manager.get_or_create_session(room_id, p1_id, speaker_name=p1_name)
            session1.turn_speech_buffer = torch.randn(32000, dtype=torch.float32) * 0.1
            session1.is_speaking = True

            class MockAIServiceP1:
                def process_audio(self, path):
                    return {
                        "transcript": "Good evening everyone, I would like to initiate today's discussion.",
                        "detected_language": "en",
                        "segments": [
                            {
                                "start": 0.0,
                                "end": 2.0,
                                "text": "Good evening everyone, I would like to initiate today's discussion."
                            }
                        ]
                    }

            events = []
            async def on_event(event):
                events.append(event)

            await manager.finalize_turn(room_id, p1_id, on_event=on_event, ai_service=MockAIServiceP1())

            # Verify WebSocket event was emitted
            self.assertEqual(len(events), 1)
            self.assertEqual(events[0]["type"], "transcript_update")
            self.assertEqual(events[0]["participant_id"], p1_id)
            self.assertIn("Good evening", events[0]["text"])

            # Verify unified session file in ML storage
            session_file = os.path.join(tmp_dir, f"{room_id}.json")
            self.assertTrue(os.path.exists(session_file), f"Expected {session_file} to exist in ML storage")

            # Verify NO room folder or nested folders were created
            room_dir = os.path.join(tmp_dir, room_id)
            self.assertFalse(os.path.exists(room_dir), "No room folder should remain on disk")

            with open(session_file, "r", encoding="utf-8") as f:
                data = json.load(f)

            self.assertEqual(data["room_id"], room_id)
            self.assertEqual(data["topic"], topic)
            self.assertEqual(data["status"], "in_progress")
            self.assertIn(p1_id, data["participants"])

            p1_data = data["participants"][p1_id]
            self.assertEqual(p1_data["participant_id"], p1_id)
            self.assertEqual(p1_data["speaker_name"], p1_name)
            self.assertEqual(p1_data["turns_count"], 1)
            self.assertIn("Good evening everyone", p1_data["full_transcript"])

            # Verify evaluation payload is ready for Evaluator.evaluate()
            self.assertIn("evaluation_payload", p1_data)
            eval_payload = p1_data["evaluation_payload"]
            self.assertIn("transcript", eval_payload)
            self.assertIn("speech_rate_wpm", eval_payload)
            self.assertIn("pause_ratio", eval_payload)
            self.assertIn("filler_count", eval_payload)
            self.assertIn("delivery_score", eval_payload)

            # Add Participant 2: actual ID "27", display name "Eva Kowalski"
            p2_id = "27"
            p2_name = "Eva Kowalski"
            session2 = manager.get_or_create_session(room_id, p2_id, speaker_name=p2_name)
            session2.turn_speech_buffer = torch.randn(32000, dtype=torch.float32) * 0.1
            session2.is_speaking = True

            class MockAIServiceP2:
                def process_audio(self, path):
                    return {
                        "transcript": "I completely agree with the points raised by the previous speaker.",
                        "detected_language": "en",
                        "segments": []
                    }

            await manager.finalize_turn(room_id, p2_id, on_event=on_event, ai_service=MockAIServiceP2())

            # Reload session file
            with open(session_file, "r", encoding="utf-8") as f:
                data_updated = json.load(f)

            self.assertIn(p2_id, data_updated["participants"])
            p2_data = data_updated["participants"][p2_id]
            self.assertEqual(p2_data["participant_id"], p2_id)
            self.assertEqual(p2_data["speaker_name"], p2_name)

            # Check discussion_flow maintains chronological debate
            flow = data_updated["discussion_flow"]
            self.assertEqual(len(flow), 2)
            self.assertEqual(flow[0]["participant_id"], p1_id)
            self.assertEqual(flow[0]["speaker_name"], p1_name)
            self.assertEqual(flow[1]["participant_id"], p2_id)
            self.assertEqual(flow[1]["speaker_name"], p2_name)

            # Check get_room_final_results marks status completed
            final_res = manager.get_room_final_results(room_id)
            self.assertEqual(final_res["status"], "completed")
            self.assertEqual(len(final_res["participants"]), 2)

            with open(session_file, "r", encoding="utf-8") as f:
                data_final = json.load(f)
            self.assertEqual(data_final["status"], "completed")


if __name__ == "__main__":
    unittest.main()
