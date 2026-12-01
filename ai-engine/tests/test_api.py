import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from src.main import app
from src.schemas import IncidentAnalysisResponse


client = TestClient(app)


class TestNexoraAIEngine(unittest.TestCase):

    def test_health_endpoint(self):
        response = client.get("/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "healthy")

    @patch("src.main.analyze_incident")
    def test_successful_analysis(self, mock_analysis):
        mock_analysis.return_value = IncidentAnalysisResponse(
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

    @patch("src.main.analyze_incident")
    def test_provider_unavailable(self, mock_analysis):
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

    def test_invalid_request(self):
        response = client.post(
            "/api/analyze",
            json={"incident_id": ""},
        )

        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
