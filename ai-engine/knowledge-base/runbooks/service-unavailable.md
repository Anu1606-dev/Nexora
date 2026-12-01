# Runbook: Service Unavailable

## Scenario
A service endpoint returns HTTP 503 Service Unavailable.

## Symptoms
- Requests to the checkout endpoint return HTTP 503.
- The service-unavailable alert may be firing.
- Users may be unable to complete checkout operations.

## Evidence to collect
- HTTP response status and timestamp.
- Service health endpoint response.
- Application logs around the incident time.
- Recent deployment or configuration changes.
- Dependency health and connectivity information.

## Investigation steps
1. Confirm whether the failure is limited to checkout or affects other endpoints.
2. Check the service health endpoint.
3. Inspect application logs for startup failures, exceptions or dependency errors.
4. Check connectivity to required databases and upstream services.
5. Review recent deployments and configuration changes.
6. Check CPU, memory and container restart information.

## Possible causes
- Application process failure.
- Unavailable upstream dependency.
- Database connectivity failure.
- Incorrect routing or configuration.
- Resource exhaustion.

These are hypotheses until supported by evidence.

## Safe response
- Prefer read-only investigation first.
- Preserve relevant logs and timestamps.
- Escalate persistent failures to the service owner.
- Do not delete resources, reset databases or perform destructive recovery without approval.

## Escalation
Escalate when the service remains unavailable, dependencies cannot be restored safely, or customer-impacting failures continue.
