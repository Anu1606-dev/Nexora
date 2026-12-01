from google import genai
from google.genai import types

from src.config import GEMINI_API_KEY, GEMINI_MODEL
from src.schemas import (
    IncidentAnalysisRequest,
    IncidentAnalysisResponse,
)


SYSTEM_INSTRUCTIONS = """
You are Nexora, an operational incident investigation assistant.

Analyze only the incident information provided.

Rules:
1. Separate observed facts from possible root causes.
2. Never present a hypothesis as a confirmed fact.
3. Do not invent logs, metrics, events, or infrastructure details.
4. Recommend investigation steps before remediation.
5. Never recommend destructive or irreversible actions.
6. If evidence is insufficient, explicitly say so.
7. Your output is advisory and requires human review.
"""


def analyze_incident(
    incident: IncidentAnalysisRequest,
) -> IncidentAnalysisResponse:

    if not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is not configured.")

    client = genai.Client(
        api_key=GEMINI_API_KEY,
        http_options=types.HttpOptions(
            api_version="v1beta",
            timeout=30000,
            retry_options=types.HttpRetryOptions(
                attempts=1,
            ),
        ),
    )

    prompt = f"""
{SYSTEM_INSTRUCTIONS}

Analyze this synthetic operational incident:

Incident ID: {incident.incident_id}
Scenario: {incident.scenario}
Severity: {incident.severity}
Title: {incident.title}
Description: {incident.description}

Evidence:
{chr(10).join("- " + item for item in incident.evidence)}

Return a structured incident analysis.
"""

    interaction = client.interactions.create(
        model=GEMINI_MODEL,
        input=prompt,
        response_format={
            "type": "text",
            "mime_type": "application/json",
            "schema": IncidentAnalysisResponse.model_json_schema(),
        },
        timeout=30,
    )

    if not interaction.output_text:
        raise ValueError("Gemini returned an empty response.")

    return IncidentAnalysisResponse.model_validate_json(
        interaction.output_text
    )
