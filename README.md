# Nexora

### Turning operational signals into actionable intelligence.

Nexora combines service monitoring, incident management, and retrieval-augmented AI investigation in an Operational Intelligence Platform.

## Live Demo

- Dashboard: https://nexora-28s.pages.dev/
- Incident API: https://nexora-incident-api.onrender.com/health
- AI Engine: https://nexora-ai-engine-oregon.onrender.com/health
- Source: https://github.com/Anu1606-dev/Nexora

## Project Screenshots

The following screenshots showcase the Nexora dashboard and application workflow.

<table>
  <tr>
    <td align="center"><strong>Screenshot 1</strong><br><img src="docs/screenshots/Screenshot%202026-12-08%20102051.png" width="100%" alt="Nexora screenshot 1"></td>
    <td align="center"><strong>Screenshot 2</strong><br><img src="docs/screenshots/Screenshot%202026-12-08%20102143.png" width="100%" alt="Nexora screenshot 2"></td>
  </tr>
  <tr>
    <td align="center"><strong>Screenshot 3</strong><br><img src="docs/screenshots/Screenshot%202026-12-08%20102242.png" width="100%" alt="Nexora screenshot 3"></td>
    <td align="center"><strong>Screenshot 4</strong><br><img src="docs/screenshots/Screenshot%202026-12-08%20102444.png" width="100%" alt="Nexora screenshot 4"></td>
  </tr>
  <tr>
    <td align="center"><strong>Screenshot 5</strong><br><img src="docs/screenshots/Screenshot%202026-12-08%20102509.png" width="100%" alt="Nexora screenshot 5"></td>
    <td align="center"><strong>Screenshot 6</strong><br><img src="docs/screenshots/Screenshot%202026-12-08%20102535.png" width="100%" alt="Nexora screenshot 6"></td>
  </tr>
  <tr>
    <td align="center"><strong>Screenshot 7</strong><br><img src="docs/screenshots/Screenshot%202026-12-08%20102706.png" width="100%" alt="Nexora screenshot 7"></td>
    <td></td>
  </tr>
</table>

## Features

- Simulated incident creation and tracking
- Prometheus metrics and alert rules
- Gemini-powered incident investigation
- FastEmbed runbook retrieval (RAG)
- Evidence-grounded findings and recommendations
- Docker Compose, GitHub Actions CI, and Trivy scanning

## Technology

React 19, Vite 7, Node.js, Express, Python, FastAPI, Google Gemini, FastEmbed, Prometheus, Grafana, Docker, GitHub Actions, Trivy, Cloudflare Pages, and Render.

## Architecture

See [Architecture Documentation](docs/architecture/architecture.md).

## Run Locally

Prerequisites: Docker Desktop, Node.js/npm, Python/pip.

1. Configure the root `.env` with `GEMINI_API_KEY`. Create it from `.env.example` only if `.env` does not already exist. Never overwrite an existing key.
2. From the repository root, run `docker compose up -d` for the Incident API and monitoring services.
3. From `ai-engine`, activate `.venv`, install `requirements.txt`, and run `uvicorn src.main:app --host 0.0.0.0 --port 8000`.
4. From `app/dashboard`, run `npm ci`, then `VITE_INCIDENT_API_URL=http://localhost:3002 VITE_AI_ENGINE_URL=http://localhost:8000 npm run dev`.

## Local URLs

- Dashboard: http://localhost:5173
- Incident API: http://localhost:3002
- AI Engine: http://localhost:8000
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3001

## Scope and Limitations

- Incidents are simulated; no production infrastructure is monitored.
- Incident records are stored in memory and lost when the API restarts.
- AI output is advisory; no automated remediation is performed.
- Prometheus and Grafana are configured for local monitoring.
- Free hosting services may sleep when inactive and have resource limits.
- No production AWS deployment is claimed.

## Further Documentation

- [Architecture](docs/architecture/architecture.md)
- [API Reference](docs/api-reference.md)
- [Deployment Guide](docs/deployment.md)
- [Sample Investigation](docs/sample-investigation.md)
- [Portfolio and Interview Notes](docs/portfolio-and-interview.md)
