# /check-obs

Review a backend endpoint and report observability readiness.

Arguments:

- Target route, module, or file(s): `$ARGUMENTS`

## Checklist

1. **Logs** — structured JSON, stable event names (`<domain>.<action>.started/succeeded/failed`), no secrets.
2. **Metrics** — naming convention (`*_total`, `*_duration_seconds`, `*_errors_total`), useful labels.
3. **Error handling** — expected 4xx vs unexpected 5xx clearly separated.
4. **Sentry** — captures only unexpected errors (5xx/unhandled), with meaningful tags.
5. **Swagger** — API contract aligned with implementation.

## Runnable Verification Commands

```bash
# Check live metrics for a specific scenario type
curl -s http://localhost:3001/metrics \
  | grep scenario_runs_total

# Check metric labels and values
curl -s http://localhost:3001/metrics \
  | grep -E 'scenario_run_duration|http_requests_total'

# Run a scenario and watch backend logs
curl -X POST http://localhost:3001/api/scenarios/run \
  -H "Content-Type: application/json" \
  -d '{"type":"system_error","name":"obs-check"}' \
  && docker compose logs --tail=20 backend

# Query Loki for structured logs
curl -s -G http://localhost:3101/loki/api/v1/query \
  --data-urlencode 'query={app="signal-lab"}' \
  --data-urlencode 'limit=10' \
  | jq '.data.result[].values[][1]' | head -5

# Verify Swagger includes the route
curl -s http://localhost:3001/api/docs-json | jq '.paths | keys[]' | grep scenarios
```

## Output Format

- Findings ordered by severity (ERROR → WARN → INFO)
- Concrete file-level fixes with line references
- Residual risks and missing test coverage
