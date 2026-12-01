# Nexora AI Engine

The Nexora AI Engine is a Python FastAPI service that provides AI-assisted analysis of synthetic operational incidents.

## Capabilities

- Structured incident analysis using Google's Gemini API.
- Separation of observed facts and possible root causes.
- Investigation-first recommendations.
- Safety notes and human-review requirements.
- Input validation and provider-error handling.
- Configurable Gemini model through environment variables.

## Technology

- Python
- FastAPI
- Google GenAI SDK
- Pydantic
- Uvicorn

## Local Setup

From the repository root:

1. Change directory to `ai-engine`.
2. Create a virtual environment using `python -m venv .venv`.
3. Activate it using `source .venv/bin/activate`.
4. Install dependencies using `pip install -r requirements.txt`.

Configure `GEMINI_API_KEY` and `GEMINI_MODEL` in the root `.env` file. Never commit API keys or credentials.

## Start the Service

From the `ai-engine` directory, run:

`python -m uvicorn src.main:app --host 127.0.0.1 --port 8000`

Health endpoint: `http://localhost:8000/health`

Analysis endpoint: `POST http://localhost:8000/api/analyze`

Interactive API documentation: `http://localhost:8000/docs`

## Testing

From the `ai-engine` directory, run:

- `python -m unittest discover -s tests -v`
- `python -m compileall -q src tests`
- `pip check`

Automated tests cover health, successful analysis using a mocked response, provider unavailability, and invalid input.

Live Gemini inference was successfully verified with `gemini-3.5-flash-lite` on 1 December 2026.

## Safety and Limitations

- Incident data and evidence are synthetic.
- AI-generated root causes are hypotheses, not confirmed findings.
- Recommendations are advisory and require human review.
- Live inference depends on external API availability and quota.
- No autonomous or destructive remediation is performed.
- This project does not claim production deployment or production readiness.
