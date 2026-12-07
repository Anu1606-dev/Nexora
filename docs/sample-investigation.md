# Nexora — Sample AI Investigation

This is an illustrative investigation showing the expected structure of Nexora's AI-assisted analysis. It is not a verbatim response from a recorded production incident.

## Scenario

| Field | Value |
|---|---|
| Scenario | `high_error_rate` |
| Severity | High |
| Title | Elevated application error rate |
| Description | The demo error endpoint is returning HTTP 500. |

Supplied evidence:
- Scenario activated: `high_error_rate`.
- The demo error endpoint is returning HTTP 500.

These facts originate from Nexora's synthetic incident scenario.

## Illustrative investigation

### Summary

The simulated high-error-rate scenario is active. The demo error endpoint is returning HTTP 500 responses. Additional application-log and dependency checks are required before a root cause can be established.

### Observed facts

- The active simulation is `high_error_rate`.
- `GET /demo/error` is configured to return HTTP 500 during this scenario.
- The incident remains open until the simulation is stopped.

### Possible root causes

These are hypotheses, not confirmed findings:

- An application code path may be raising an exception.
- A downstream dependency may be returning an error.
- An application configuration or deployment change may have introduced a failure.

### Recommended checks

1. Inspect application logs around the affected requests.
2. Determine whether the errors affect only the demo endpoint or other routes too.
3. Check dependency health and recent configuration changes.
4. Compare request and error metrics before and after scenario activation.
5. Validate any proposed remediation in a controlled environment.

### Safety notes

- Do not assume a root cause from HTTP 500 responses alone.
- Preserve relevant logs and incident evidence.
- Do not restart or roll back a real service without an appropriate operational decision.
- Nexora's AI recommendations are advisory and are not automatically executed.

## How RAG contributes

1. Nexora combines the incident scenario, title, description, and evidence into a retrieval query.
2. FastEmbed generates embeddings using `BAAI/bge-small-en-v1.5`.
3. The retriever ranks runbook passages using cosine similarity.
4. The top three relevant passages are supplied as context to Gemini.
5. Nexora constructs runbook references on the server from retrieved passages.

The response separates observed facts, possible causes, recommended checks, safety notes, and references. Retrieved documentation supports the investigation but does not prove a root cause.
