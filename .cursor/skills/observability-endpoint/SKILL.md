---
name: observability-endpoint
description: Adds structured logs, Prometheus metrics, and Sentry boundaries to NestJS endpoints. Use when creating or modifying backend routes and services to make them production-observable.
---

# Observability Endpoint

## When to Use

- New NestJS endpoint is added.
- Existing endpoint logic changes (new failure modes, latency profile, side effects).
- User asks to make an API "production-ready" or "observable".

## Workflow

### Step 1 — Identify Paths

Map the route's happy path and all failure modes:
- Expected client errors (4xx) — bad input, not found
- Unexpected server errors (5xx) — DB failure, external service down, unhandled exception

### Step 2 — Add Structured Logs

Emit three lifecycle events using `JsonLoggerService`:

```typescript
// In service method:
this.logger.info('<domain>.<action>.started', { entityId, requestId });

// On success:
this.logger.info('<domain>.<action>.succeeded', { entityId, duration });

// On expected 4xx (client error):
this.logger.warn('<domain>.<action>.failed', { reason: 'not_found', entityId });

// On unexpected 5xx:
this.logger.error('<domain>.<action>.error', { error: err.message, stack: err.stack });
```

Rules:
- Event names: `<domain>.<action>.<outcome>` — stable, searchable in Loki.
- Always include `entityId` or equivalent stable identifier.
- Never log raw passwords, tokens, or PII.

### Step 3 — Add Metrics

Use `MetricsService` with naming convention `<domain>_<action>_*`:

```typescript
// Counter — increment on each call
this.metrics.incScenarioRun(dto.type, 'completed');    // *_total

// Histogram — observe latency
this.metrics.observeScenarioDuration(dto.type, duration); // *_duration_seconds
```

Labels must be low-cardinality (avoid user IDs or request IDs as labels).

### Step 4 — Add Sentry Capture

Capture **only** unexpected errors (5xx / unhandled). Do **not** capture expected 4xx.

```typescript
// Correct: unexpected server failure
const err = new Error('Simulated system failure');
Sentry.withScope((scope) => {
  scope.setTag('service', 'backend');
  scope.setTag('module', '<module-name>');
  scope.setTag('endpoint', '/api/<path>');
  scope.setContext('<domain>', { id: entity.id, type: dto.type, duration });
  Sentry.captureException(err);
});

// Correct: expected validation failure — use breadcrumb only
Sentry.addBreadcrumb({
  category: '<domain>.validation_error',
  level: 'warning',
  message: errorMessage,
  data: { entityId },
});
// Then throw BadRequestException, NOT captureException
```

### Step 5 — Verify Alignment

- Error responses must follow the global exception filter format.
- Swagger `@ApiResponse` decorators reflect actual status codes returned.

## Output Checklist

- [ ] Three log events present: started, succeeded/failed, error.
- [ ] Log fields: stable event name, entity identifier, duration.
- [ ] No secrets or raw credentials in logs.
- [ ] Metrics follow `*_total` / `*_duration_seconds` naming.
- [ ] Metric labels are low-cardinality.
- [ ] Sentry captures only unexpected 5xx — 4xx uses breadcrumb only.
- [ ] Swagger `@ApiResponse` updated to match actual status codes.
