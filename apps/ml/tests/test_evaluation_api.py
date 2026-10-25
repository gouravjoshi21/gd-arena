import unittest
from fastapi.testclient import TestClient
from main import app
from app.services.evaluation.evaluator import Evaluator


class TestEvaluationAPI(unittest.TestCase):

    def test_evaluator_room_evaluation(self):
        evaluator = Evaluator()
        result = evaluator.evaluate_room("test_room_gd_01")
        self.assertEqual(result["room_id"], "test_room_gd_01")
        self.assertEqual(len(result["participants"]), 3)
        for p in result["participants"]:
            self.assertIn("overall_score", p)
            self.assertIn("content_score", p)
            self.assertIn("delivery_score", p)
            self.assertIn("grammar_score", p)
            self.assertIn("topic_relevance_score", p)
            self.assertTrue(0.0 <= p["overall_score"] <= 10.0)

    def test_evaluation_api_post_room_id(self):
        client = TestClient(app)
        response = client.post("/evaluate", json={"room_id": "test_room_gd_01"})
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["success"])
        self.assertEqual(len(data["data"]["participants"]), 3)

    def test_evaluation_api_get_room_id(self):
        client = TestClient(app)
        response = client.get("/evaluate/test_room_gd_01")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["success"])
        self.assertEqual(data["data"]["room_id"], "test_room_gd_01")

    def test_evaluation_api_room_not_found(self):
        client = TestClient(app)
        response = client.get("/evaluate/unknown_room_404")
        self.assertEqual(response.status_code, 404)


if __name__ == "__main__":
    unittest.main()
