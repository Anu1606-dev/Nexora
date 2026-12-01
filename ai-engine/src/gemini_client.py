from google import genai
from google.genai import types

from src.config import GEMINI_API_KEY, GEMINI_MODEL
from src.rag import RetrievedRunbook
from src.schemas import (
    GeminiAnalysisResponse,
    IncidentAnalysisRequest,
)


SYSTEM_INSTRUCTIONS = """
You are Nexora, an operational incident investigation assistant.

Analyze only the incident information and retrieved runbook evidence provided.

Rules:
1. Separate observed facts from possible root causes.
2. Never present a hypothesis as a confirmed fact.
3. Do not invent logs, metrics, events, or infrastructure details.
4. Use retrieved runbooks as troubleshooting guidance, not proof that a cause occurred.
5. Recommend investigation steps before remediation.
6. Never recommend destructive or irreversible actions.
7. If evidence is insufficient, explicitly say so.
8. Your output is advisory and requires human review.
9. Do not invent source filenames or citations.
"""


def analyze_incident(
    incident: IncidentAnalysisRequest,
    retrieved_runbooks: list[RetrievedRunbook],
) -> GeminiAnalysisResponse:

    if not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is not configured.")

    client = genai.Client(
        api_key=GEMINI_API_KEY,
        http_options=types.HttpOptions(
            api_version="v1beta",
            timeout=30000,
            retry_options=types.HttpRetryOptions(attempts=1),
        ),
    )

    runbook_context = "\n\n".join(
        (
            f"Source: {item.source}\n"
            f"Section: {item.section}\n"
            f"Retrieved passage:\n{item.text}"
        )
        for item in retrieved_runbooks
    )

    prompt = f"""
{SYSTEM_INSTRUCTIONS}

Analyze this synthetic operational incident.

Incident ID: {incident.incident_id}
Scenario: {incident.scenario}
Severity: {incident.severity}
Title: {incident.title}
Description: {incident.description}

Observed incident evidence:
{chr(10).join("- " + item for item in incident.evidence)}

Retrieved troubleshooting runbooks:
{runbook_context}

Use the runbooks to guide recommended checks.
Do not claim that a possible cause is confirmed unless incident evidence proves it.

Return a structured incident analysis.
"""

    interaction = client.interactions.create(
        model=GEMINI_MODEL,
        input=prompt,
        response_format={
            "type": "text",
            "mime_type": "application/json",
            "schema": GeminiAnalysisResponse.model_json_schema(),
        },
        timeout=30,
    )

    if not interaction.output_text:
        raise ValueError("Gemini returned an empty response.")

    return GeminiAnalysisResponse.model_validate_json(
        interaction.output_text
    )
