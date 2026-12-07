# Nexora API Reference

This reference documents the implemented Incident API and AI Engine endpoints.

## Base URLs

| Environment | Incident API | AI Engine |
|---|---|---|
| Local | `http://localhost:3002` | `http://localhost:8000` |
| Deployed | `https://nexora-incident-api.onrender.com` | `https://nexora-ai-engine-oregon.onrender.com` |

## Incident API

Built with Node.js and Express.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Check service health |
| POST | `/simulation/start` | Start an incident simulation |
| POST | `/simulation/stop` | Stop the active simulation |
| GET | `/incidents` | List incidents |
| GET | `/incidents/:id` | Retrieve one incident |
| GET | `/demo/checkout` | Simulate checkout availability |
| GET | `/demo/error` | Simulate application errors |
| GET | `/demo/latency` | Simulate application latency |
| GET | `/metrics` | Expose Prometheus metrics |

### Start a simulation

`POST /simulation/start`

Request body:

    {"scenario": "high_error_rate"}

Supported scenarios:

| Scenario | Severity | Behaviour |
|---|---|---|
| `service_unavailable` | critical | Checkout returns HTTP 503 |
| `high_error_rate` | high | Error endpoint returns HTTP 500 |
| `high_latency` | warning | Latency endpoint waits approximately 2 seconds |

Success: `201 Created`.

Errors:
- `400`: Invalid scenario.
- `409`: Another simulation is already active.

### Stop a simulation

`POST /simulation/stop`

No request body is required. Stops the active scenario and resolves its incident.

Success: `200 OK`. Returns `409` when no simulation is active.

### Incident responses

`GET /incidents` returns a count and an array of incident records.

Incident records contain an ID, scenario, title, description, severity, status, start and resolution timestamps, and evidence.

`GET /incidents/:id` returns one incident or `404 Not Found`.

### Demo endpoints

- `/demo/checkout` normally returns an available status; the service-unavailable simulation returns 503.
- `/demo/error` normally succeeds; the high-error-rate simulation returns 500.
- `/demo/latency` normally waits approximately 50 ms; the high-latency simulation waits approximately 2,000 ms.

### Prometheus metrics

`GET /metrics` exposes metrics including:

- `nexora_http_requests_total`
- `nexora_http_request_duration_seconds`
- `nexora_simulation_requests_total`
- `nexora_simulation_request_duration_seconds`
- `nexora_simulation_scenario_active`

## AI Engine

Built with FastAPI, Pydantic, FastEmbed, and Google Gemini.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Check AI service health and configuration |
| POST | `/api/analyze` | Retrieve runbook context and analyse an incident |

### Analyse an incident

`POST /api/analyze`

Example request:

    {
      "incident_id": "example-incident-id",
      "scenario": "high_error_rate",
      "severity": "high",
      "title": "Elevated application error rate",
      "description": "The demo error endpoint is returning HTTP 500.",
      "evidence": ["Scenario activated: high_error_rate"]
    }

Required fields: `incident_id`, `scenario`, `severity`, `title`, and `description`.

Optional field: `evidence`, a list containing up to 20 strings.

The response contains:

- `summary`
- `observed_facts`
- `possible_root_causes`
- `recommended_checks`
- `safety_notes`
- `advisory_only`
- `runbook_references`

Each runbook reference contains a source, section, relevance score, and excerpt.

Possible errors:
- `422`: Request validation failed.
- `503`: Gemini configuration, retrieval, or temporary provider availability problem.
- `502`: AI provider or analysis failure.

## CORS and security

Both services use `CORS_ORIGINS` to configure allowed dashboard origins.

The deployed dashboard origin is `https://nexora-28s.pages.dev`.

CORS is not authentication. The current APIs do not implement user authentication or role-based access control.

The Gemini API key must remain server-side.
Incident records are held in memory and are lost when the Incident API restarts.
AI analysis is advisory; recommended actions are not automatically executed.
