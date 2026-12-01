# Runbook: Elevated HTTP Error Rate

## Scenario
A service experiences an unusually high proportion of HTTP 5xx responses.

## Symptoms
- Requests return HTTP 500 or other HTTP 5xx responses.
- The high-error-rate alert may be firing.
- Successful request volume may decrease.

## Evidence to collect
- Request counts grouped by HTTP status code.
- Error rate and total request volume.
- Application logs and exception traces.
- Affected routes and request timestamps.
- Recent deployments and dependency changes.

## Investigation steps
1. Confirm the alert window and total request count.
2. Identify which routes produce the most 5xx responses.
3. Inspect application logs for recurring exceptions.
4. Compare failing requests with successful requests.
5. Check upstream dependency and database errors.
6. Review recent code, deployment and configuration changes.
7. Check resource utilization and application health.

## Possible causes
- Application exceptions.
- Invalid application configuration.
- Dependency failures.
- Database errors or connection exhaustion.
- A recent deployment introducing a regression.

These are hypotheses until supported by evidence.

## Safe response
- Preserve representative request IDs and error logs.
- Prefer read-only inspection before changing the service.
- Validate any proposed rollback or configuration change with the service owner.
- Do not suppress alerts simply to hide the error rate.

## Escalation
Escalate when the error rate remains elevated, affects critical routes, or cannot be explained by available evidence.
