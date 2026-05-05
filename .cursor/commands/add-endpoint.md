# /add-endpoint

Create a new NestJS endpoint in `apps/backend` using existing project conventions.

Arguments:

- Endpoint purpose and path: `$ARGUMENTS`

## Execution Requirements

1. Use module / controller / service / DTO structure.
2. Add `class-validator` + Swagger decorators to DTOs.
3. Keep DB work in service layer via `PrismaService`, never in controller.
4. Apply observability conventions (use `observability-endpoint` skill):
   - Structured logs: `<domain>.<action>.started`, `.succeeded`, `.failed`
   - Metrics: `*_total`, `*_duration_seconds`, `*_errors_total`
   - Sentry only for unexpected 5xx errors
5. Confirm route is reachable under `/api/...`.
6. Summarise touched files and verification steps.

## Runnable Verification Commands

```bash
# Type-check after adding the endpoint
cd apps/backend && npx tsc --noEmit

# Confirm the new route appears in Swagger
curl -s http://localhost:3001/api/docs-json | jq '.paths | keys[]'

# Smoke-test the new endpoint (replace <METHOD>, <path>, and <body>)
curl -s -X POST http://localhost:3001/api/<path> \
  -H "Content-Type: application/json" \
  -d '<body>' | jq .

# Check metrics for the new endpoint
curl -s http://localhost:3001/metrics | grep <domain>

# Check logs
docker compose logs --tail=30 backend | grep <domain>
```

## Definition of Done

- [ ] Route reachable under `/api/...` with correct HTTP verb.
- [ ] DTO validation rejects invalid payloads (400).
- [ ] Swagger endpoint visible at `/api/docs`.
- [ ] Structured logs emitted on success and failure.
- [ ] Sentry captures only unexpected errors.
- [ ] TypeScript compiles without errors.
