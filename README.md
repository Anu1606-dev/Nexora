# Nexora

### Turning operational signals into actionable intelligence.

Nexora is an Operational Intelligence Platform designed to help
teams monitor services, identify incidents, investigate operational
evidence, and generate AI-assisted troubleshooting recommendations.

## Core Capabilities

- Service health and operational monitoring
- Incident detection and tracking
- Prometheus metrics and alerting
- AI-assisted incident investigation
- Retrieval-Augmented Generation (RAG) using troubleshooting runbooks
- Evidence-grounded recommendations
- Centralized incident operations dashboard

## Technology Stack

| Component | Technology |
|---|---|
| Incident Management API | Node.js, Express |
| AI Engine | Python, FastAPI |
| AI Analysis | Google Gemini API |
| Retrieval | FastEmbed |
| Monitoring | Prometheus |
| Visualization | Grafana |
| Containerization | Docker, Docker Compose |
| CI/CD | GitHub Actions |
| Security Scanning | Trivy |

## Project Structure

    Nexora/
    ├── app/
    │   ├── incident-api/
    │   └── dashboard/
    ├── ai-engine/
    │   ├── src/
    │   ├── knowledge-base/
    │   └── tests/
    ├── monitoring/
    │   ├── prometheus/
    │   └── grafana/
    ├── incident-scenarios/
    ├── scripts/
    ├── tests/
    ├── docs/
    │   ├── architecture/
    │   └── incident-reports/
    ├── .env.example
    ├── .gitignore
    └── README.md

## Development Approach

Nexora is being developed as a local-first portfolio project.
It uses controlled synthetic incidents and local infrastructure
to demonstrate monitoring, incident management, automation,
and AI-assisted troubleshooting.

## Project Status

Currently under development.

## Important Limitations

- AI recommendations are advisory, not autonomous remediation.
- Incident scenarios use synthetic data.
- No production AWS deployment is claimed.
- AI analysis will depend on API availability and configured quotas.
