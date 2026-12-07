# Nexora — Portfolio and Interview Preparation

## Project links

- Live dashboard: https://nexora-28s.pages.dev/
- GitHub repository: https://github.com/Anu1606-dev/Nexora
- Incident API: https://nexora-incident-api.onrender.com
- AI Engine: https://nexora-ai-engine-oregon.onrender.com

## Resume-ready project entry

**Nexora — Operational Intelligence Platform**

*React, Node.js, Express, Python, FastAPI, Google Gemini, FastEmbed, Docker, Prometheus, Grafana, GitHub Actions*

- Built and deployed an operational intelligence dashboard using React, a Node.js incident API, and a Python FastAPI investigation service.
- Implemented controlled incident simulations for service unavailability, elevated HTTP 500 errors, and high latency.
- Instrumented application and simulation traffic with Prometheus metrics and configured a local Grafana monitoring stack.
- Developed a retrieval-augmented investigation workflow using FastEmbed, cosine-similarity ranking, Markdown runbooks, and Google Gemini.
- Added structured AI responses that distinguish observed facts from potential root causes and recommended checks, with server-generated runbook references.

Use only the bullets that fit your resume. Be prepared to explain the implementation and trade-offs.

## 60-second project explanation

"Nexora is an Operational Intelligence Platform that combines incident simulation, observability, and AI-assisted investigation.

The dashboard is built with React. A Node.js and Express API manages incidents and generates controlled service-failure scenarios. It also exposes Prometheus metrics, which I monitor locally using Prometheus and Grafana.

The AI service is built with FastAPI. It retrieves relevant passages from Markdown runbooks using FastEmbed and cosine similarity, then sends the incident context and retrieved passages to Google Gemini. The response separates observed facts from possible root causes and recommended checks.

I deployed the dashboard on Cloudflare Pages and the two backend services on Render. The AI is advisory only and does not perform automatic remediation."

## Common interview questions

### 1. Why did you build Nexora?

To demonstrate how incident management, monitoring, cloud deployment, and grounded AI assistance can work together in one operational workflow.

### 2. What happens when an incident is simulated?

The Incident API validates the scenario, creates an incident record, marks the scenario active, and changes the behaviour of its corresponding demo endpoint. The dashboard retrieves the incident and can request an AI investigation.

### 3. Why separate the Incident API and AI Engine?

They have different responsibilities and technology stacks. The Incident API owns incident state and metrics, while the Python service handles retrieval and model interaction. They can be deployed independently.

### 4. What is RAG?

Retrieval-Augmented Generation retrieves relevant external information and supplies it to a language model at request time. Nexora retrieves relevant passages from its operational runbooks and includes them with the incident context sent to Gemini.

### 5. Why use embeddings?

Embeddings represent text as numerical vectors. Similarity comparisons help retrieve semantically related runbook passages, even when the wording differs.

### 6. What is cosine similarity?

It measures the cosine of the angle between two vectors. Nexora uses it to rank runbook passages against the incident query.

### 7. Why retrieve the top three passages?

Nexora uses the three highest-ranked passages as focused context for the investigation. This is the implemented setting, not a claim that three is optimal for every application.

### 8. How do you prevent fabricated runbook references?

The backend constructs reference objects from the retrieved passages. The model is not trusted to invent source filenames, section names, or excerpts.

### 9. Does Nexora automatically fix incidents?

No. It produces advisory analysis and recommended checks. A human must validate the evidence and decide what action to take.

### 10. What are the main limitations?

Incident records are in memory and disappear when the API restarts. Prometheus and Grafana are local rather than publicly hosted. Render free services may sleep and have resource limits. The project uses synthetic scenarios rather than live production telemetry.

### 11. How would you improve it?

A future iteration could add persistent incident storage, authentication and authorization, automated tests, alert delivery, richer telemetry, and a secured hosted monitoring stack. Any automated remediation would require explicit approvals, safeguards, and audit logs.

### 12. What was an important engineering decision?

Separating observed evidence from hypotheses makes AI output easier to review. Generating runbook references on the backend also makes the retrieved sources traceable.

## Interview reminders

- Explain what you personally implemented and can demonstrate.
- Distinguish synthetic scenarios from real production telemetry.
- Describe Grafana and Prometheus as local monitoring services.
- Do not claim production AWS deployment or automatic remediation.
- Explain the RAG flow clearly: incident context → embeddings → similarity ranking → retrieved passages → Gemini → structured response.
- Be ready to demonstrate the dashboard and explain the responsibilities of both backend services.
