# Runbook: High Response Latency

## Scenario
A service responds significantly more slowly than its expected baseline.

## Symptoms
- Request duration increases.
- The p95 response latency may exceed the configured threshold.
- Users may experience slow or timed-out requests.

## Evidence to collect
- Request-duration histogram and p50, p95 and p99 latency.
- Affected routes and request timestamps.
- CPU, memory and network utilization.
- Application logs and timeout errors.
- Database and upstream dependency latency.

## Investigation steps
1. Confirm which endpoint or operation is slow.
2. Compare p50, p95 and p99 latency with the normal baseline.
3. Check whether latency affects all requests or only selected routes.
4. Inspect CPU, memory, network and container resource metrics.
5. Review database query duration and connection-pool usage.
6. Check upstream dependency response times.
7. Review recent deployments and configuration changes.

## Possible causes
- Slow database queries.
- Upstream dependency delays.
- CPU or memory pressure.
- Network congestion.
- Excessive synchronous work or inefficient application logic.

These are hypotheses until supported by evidence.

## Safe response
- Capture latency measurements before changing configuration.
- Prefer read-only investigation.
- Validate capacity or configuration changes with the service owner.
- Do not increase resource limits or terminate workloads without understanding the impact.

## Escalation
Escalate when latency remains above the service objective, causes repeated timeouts, or affects critical user operations.
