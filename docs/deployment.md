# Nexora Deployment Guide

## 1. Current deployment

| Component | Platform | Location |
|---|---|---|
| React dashboard | Cloudflare Pages | Cloudflare edge |
| Incident API | Render | Singapore |
| AI Engine | Render | Oregon |
| Prometheus | Docker Compose | Local |
| Grafana | Docker Compose | Local |

### Live URLs

- Dashboard: https://nexora-28s.pages.dev/
- Incident API: https://nexora-incident-api.onrender.com
- AI Engine: https://nexora-ai-engine-oregon.onrender.com

Prometheus and Grafana are currently local services, not public hosted services.

## 2. Cloudflare Pages configuration

Dashboard project root: `app/dashboard`

Build command: `npm run build`

Output directory: `dist`

Required environment variables:

| Variable | Value |
|---|---|
| `VITE_INCIDENT_API_URL` | `https://nexora-incident-api.onrender.com` |
| `VITE_AI_ENGINE_URL` | `https://nexora-ai-engine-oregon.onrender.com` |

Optional dashboard variables include `VITE_GRAFANA_URL` and `VITE_PROMETHEUS_URL`. The current public deployment does not expose local monitoring services.

Trigger a new deployment after changing build-time environment variables.

## 3. Incident API configuration

Configure these variables in the existing Render Incident API service:

- `PORT`: Hosting-platform port.
- `HOST`: Application bind address.
- `NODE_ENV`: Runtime environment.
- `CORS_ORIGINS`: `https://nexora-28s.pages.dev`

Preserve the working service's existing build and start commands.

## 4. AI Engine configuration

Configure these variables in the Render AI Engine service:

- `GEMINI_API_KEY`: Google Gemini API key.
- `GEMINI_MODEL`: `gemini-3.5-flash-lite`.
- `CORS_ORIGINS`: `https://nexora-28s.pages.dev`
- `PORT`: Hosting-platform port, if supplied.

The Gemini key belongs only in the server-side Render environment settings. Never put it in dashboard variables, Git, or public screenshots.

## 5. Deployment verification

Check the following endpoints:

- Incident API: `https://nexora-incident-api.onrender.com/health`
- AI Engine: `https://nexora-ai-engine-oregon.onrender.com/health`
- Dashboard: `https://nexora-28s.pages.dev/`

The AI health response should show `gemini_configured: true` and `rag_enabled: true`.

Then open the dashboard, start a simulated incident, verify that it appears, and request an AI investigation.

## 6. Repository and deployment notes

The two backend services are independently deployed.

The separate Oregon AI Engine was configured as a Render service. Do not assume that the existing `render.yaml` automatically reproduces this exact deployment topology; verify the service configuration in Render.

## 7. Cost and availability limitations

- Render free services may sleep after inactivity.
- Free-tier services have resource and usage limits.
- Incident records are stored in memory and disappear after an API restart.
- Prometheus and Grafana require the local Docker Compose environment.
- This project is a portfolio demonstration, not a production high-availability system.
- No production AWS deployment is claimed.

## 8. Security checklist

- Keep the Gemini API key server-side.
- Keep `.env` excluded from Git.
- Configure CORS for the correct dashboard origin.
- Never expose credentials in logs or screenshots.
- Validate AI recommendations before operational action.
