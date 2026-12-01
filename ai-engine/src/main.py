import logging

from fastapi import FastAPI, HTTPException
from google.genai import errors

from src.config import GEMINI_API_KEY, GEMINI_MODEL
from src.schemas import (
    IncidentAnalysisRequest,
    IncidentAnalysisResponse,
)
from src.gemini_client import analyze_incident

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Nexora AI Engine",
    description="AI-assisted operational incident analysis.",
    version="0.1.0",
)


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "nexora-ai-engine",
        "gemini_configured": bool(GEMINI_API_KEY),
        "model": GEMINI_MODEL,
    }


@app.post("/api/analyze", response_model=IncidentAnalysisResponse)
def analyze(incident: IncidentAnalysisRequest):
    if not GEMINI_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="Gemini API key is not configured.",
        )

    try:
        return analyze_incident(incident)

    except errors.APIError as exc:
        logger.exception("Gemini API error")
        status_code = getattr(exc, "code", None)

        if status_code in (429, 503):
            raise HTTPException(
                status_code=503,
                detail="Gemini is temporarily unavailable or its quota has been reached. Please retry later.",
            ) from exc

        raise HTTPException(
            status_code=502,
            detail="Gemini API request failed.",
        ) from exc

    except (ValueError, RuntimeError) as exc:
        logger.exception("Incident analysis validation or configuration error")
        raise HTTPException(
            status_code=502,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        logger.exception("Unexpected Gemini analysis failure")

        # The Interactions API can raise errors outside errors.APIError.
        error_message = str(exc).lower()
        error_code = getattr(exc, "code", None)

        if (
            error_code in (429, 503)
            or "error code: 429" in error_message
            or "error code: 503" in error_message
            or "currently experiencing high demand" in error_message
        ):
            raise HTTPException(
                status_code=503,
                detail="Gemini is temporarily unavailable or its quota has been reached. Please retry later.",
            ) from exc

        raise HTTPException(
            status_code=502,
            detail="Incident analysis could not be completed.",
        ) from exc
