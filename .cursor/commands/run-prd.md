# /run-prd

Execute implementation for a PRD using the `prd-orchestrator` skill.

Arguments:

- PRD file path or inline description: `$ARGUMENTS`

## Execution Flow

This command uses the **prd-orchestrator** skill (`.cursor/skills/prd-orchestrator/SKILL.md`).

1. **PLAN** — parse requirements, decompose into atomic tasks, write `prd-context.json`.
2. **IMPLEMENT** — execute tasks with model routing (fast / default), update context after each task.
3. **VALIDATE** — verify acceptance criteria against the running stack.
4. **CLOSE** — summarise, update docs, mark context complete.

## Runnable Setup Commands

```bash
# Check for existing context before starting (resume if found)
cat prd-context.json 2>/dev/null || echo "No context — starting fresh"

# After implementation: run backend type-check
cd apps/backend && npx tsc --noEmit

# Verify API is healthy after changes
curl -s http://localhost:3001/api/health | jq .

# Run all scenario types to confirm no regressions
for type in success validation_error system_error slow_request; do
  echo "=== $type ===" && \
  curl -s -X POST http://localhost:3001/api/scenarios/run \
    -H "Content-Type: application/json" \
    -d "{\"type\":\"$type\"}" | jq '{status: .status // .signal}'
done
```

## Return

- Requirement-by-requirement PASS/FAIL status
- Unresolved blockers with suggested next steps
- Exact verification commands per acceptance criterion
- Updated `prd-context.json` reflecting final state
