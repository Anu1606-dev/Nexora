import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from src.main import app
from src.rag import RetrievedRunbook
from src.schemas import GeminiAnalysisResponse


client = TestClient(app)


class TestNexoraAIEngine(unittest.TestCase):

    def setUp(self):
        self.runbook = RetrievedRunbook(
            source="service-unavailable.md",
            section="Investigation Steps",
            text="Inspect checkout service health and dependency connectivity.",
            score=0.91,
        )

    def test_health_endpoint(self):
        response = client.get("/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "healthy")
        self.assertTrue(response.json()["rag_enabled"])

    @patch("src.main.get_runbook_retriever")
    @patch("src.main.analyze_incident")
    def test_successful_rag_analysis(
        self,
        mock_analysis,
        mock_retriever,
    ):
        mock_retriever.return_value.retrieve.return_value = [self.runbook]

        mock_analysis.return_value = GeminiAnalysisResponse(
            summary="Checkout service is unavailable.",
            observed_facts=["The checkout endpoint returned HTTP 503."],
            possible_root_causes=["A service dependency may be unavailable."],
            recommended_checks=["Inspect the checkout service logs."],
            safety_notes=["Verify findings before taking remediation action."],
            advisory_only=True,
        )

        response = client.post(
            "/api/analyze",
            json={
                "incident_id": "test-002",
                "scenario": "service_unavailable",
                "severity": "critical",
                "title": "Checkout service unavailable",
                "description": "The checkout endpoint returned HTTP 503.",
                "evidence": ["GET /demo/checkout returned HTTP 503"],
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["advisory_only"])
        self.assertIn("observed_facts", response.json())

        references = response.json()["runbook_references"]
        self.assertEqual(len(references), 1)
        self.assertEqual(
            references[0]["source"],
            "service-unavailable.md",
        )
        self.assertEqual(
            references[0]["section"],
            "Investigation Steps",
        )

        mock_retriever.return_value.retrieve.assert_called_once()
        mock_analysis.assert_called_once()

    @patch("src.main.get_runbook_retriever")
    @patch("src.main.analyze_incident")
    def test_provider_unavailable(
        self,
        mock_analysis,
        mock_retriever,
    ):
        mock_retriever.return_value.retrieve.return_value = [self.runbook]
        mock_analysis.side_effect = Exception(
            "Error code: 503 - provider temporarily unavailable"
        )

        response = client.post(
            "/api/analyze",
            json={
                "incident_id": "test-003",
                "scenario": "service_unavailable",
                "severity": "critical",
                "title": "Checkout service unavailable",
                "description": "The checkout endpoint returned HTTP 503.",
                "evidence": ["GET /demo/checkout returned HTTP 503"],
            },
        )

        self.assertEqual(response.status_code, 503)
        self.assertIn("temporarily unavailable", response.json()["detail"])

    @patch("src.main.get_runbook_retriever")
    def test_runbook_retrieval_failure(self, mock_retriever):
        mock_retriever.return_value.retrieve.side_effect = RuntimeError(
            "Embedding model unavailable"
        )

        response = client.post(
            "/api/analyze",
            json={
                "incident_id": "test-004",
                "scenario": "high_latency",
                "severity": "warning",
                "title": "Checkout response is slow",
                "description": "Checkout requests are taking too long.",
                "evidence": ["Observed response time: 2 seconds"],
            },
        )

        self.assertEqual(response.status_code, 503)
        self.assertIn("runbook retrieval", response.json()["detail"].lower())

    def test_invalid_request(self):
        response = client.post(
            "/api/analyze",
            json={"incident_id": ""},
        )

        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
