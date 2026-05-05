# /health-check

Run a local stack health check for Signal Lab.

Arguments:

- Optional scope filter: `$ARGUMENTS` (e.g. `backend`, `obs`, `all`)

## Steps

1. Check Docker service status.
2. Verify backend health endpoint.
3. Verify frontend responds.
4. Check observability services (Prometheus, Grafana, Loki).
5. Report PASS/FAIL per service with root-cause and remediation.

## Runnable Commands

```bash
# 1. Docker service status
docker compose ps

# 2. Backend health
curl -s http://localhost:3001/api/health | jq .

# 3. Frontend
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000

# 4. Prometheus targets
curl -s http://localhost:9090/api/v1/targets \
  | jq '[.data.activeTargets[] | {job:.labels.job, health:.health, lastError:.lastError}]'

# 5. Loki ready
curl -s http://localhost:3101/ready

# 6. Grafana health
curl -s http://localhost:3100/api/health | jq .

# 7. Tail logs for a failed service (replace <service>)
docker compose logs --tail=50 backend
```

## Return Format

- PASS / FAIL per service
- Root cause for failures
- Minimal remediation commands (e.g. `docker compose restart backend`)
