---
name: prd-orchestrator
description: Orchestrates multi-phase PRD execution with context economy, model routing, and session resume. Use when implementing a PRD or large feature that spans multiple files, phases, or sessions.
---

# PRD Orchestrator

## When to Use

- User provides a PRD (file path or inline text) and asks to implement it.
- A feature spans multiple modules, phases, or is too large for one session.
- Context economy matters: delegating atomic code tasks to fast models saves tokens.
- A previous session was interrupted and needs to be resumed.

---

## Execution Model

The orchestrator runs in **4 sequential phases**. State is persisted in `prd-context.json` so any new chat can resume without re-reading the PRD.

| Phase | Goal | Model |
|-------|------|-------|
| **PLAN** | Parse PRD → decompose into atomic tasks → write `prd-context.json` | default |
| **IMPLEMENT** | Execute tasks one-by-one, mark done/blocked, update context | fast (atomic) / default (integration) |
| **VALIDATE** | Verify each acceptance criterion against running code | default |
| **CLOSE** | Summarize, update docs, mark context complete | fast |

---

## Phase 1 — PLAN

### Steps

1. Read the PRD (path supplied by user or inline text in `$ARGUMENTS`).
2. Extract and list:
   - Functional requirements (`FR-01`, `FR-02`, …)
   - Acceptance criteria per FR
   - Affected file paths (frontend, backend, Prisma, Docker, docs)
   - Risks and hard dependencies between tasks
3. Decompose into **atomic tasks** — one task = one focused file-level change that fits in ≤ 2 000 tokens of context.
4. Assign model to each task:
   - `fast` — DTO update, import wiring, field addition, minor README edit, test stub
   - `default` — new module design, multi-file refactor, error handling strategy, architecture decision
5. Write `prd-context.json` to the project root:

```json
{
  "prd": "<path or short title>",
  "phase": "IMPLEMENT",
  "created_at": "<ISO 8601>",
  "requirements": [
    { "id": "FR-01", "description": "...", "criteria": ["..."] }
  ],
  "tasks": [
    {
      "id": "T-01",
      "fr": "FR-01",
      "description": "One-sentence task description",
      "files": ["apps/backend/src/scenarios/scenarios.service.ts"],
      "model": "fast",
      "status": "pending",
      "result": null
    }
  ],
  "blockers": [],
  "completed_at": null
}
```

### Output

```
Phase PLAN complete
Requirements: N (FR-01 … FR-N)
Tasks: N total — N_fast fast, N_default default
prd-context.json written to project root
Next: Phase IMPLEMENT (continue here or start a new chat — context is persisted)
```

---

## Phase 2 — IMPLEMENT

### Steps

For each task where `status == "pending"`:

1. Read `prd-context.json` → find next `pending` task.
2. Read only the files listed in `task.files` (not the whole repo).
3. Execute the change.
4. Mark task `done` with a one-sentence result note; write updated `prd-context.json`.
5. Repeat.

If a task is blocked (missing dependency, ambiguous spec): set `status: "blocked"`, add to `blockers`, continue with the next task.

### Model Routing

**Use fast model for:**
- Adding a single DTO field or validator
- Wiring a new provider/module import
- Writing a boilerplate test stub
- Updating a config value or env var reference
- Editing a single-section README block

**Use default model for:**
- Designing a new NestJS module (controller + service + DTO + wiring)
- Resolving cross-file API contract changes
- Error handling strategy that touches 3+ files
- Any task where `model: "default"` is set in context

### Context Economy Rules

- Summarise each completed task in ≤ 1 sentence — do **not** re-read completed code.
- Pass only the relevant excerpt (~50 lines) to the model, not the full file.
- If a task naturally grows beyond 2 000 tokens, split it into two sub-tasks (`T-03a`, `T-03b`) and update `prd-context.json`.

### Output

```
Phase IMPLEMENT complete
Done: N tasks
Blocked: M tasks — [T-XX: reason, …]
prd-context.json updated
Next: Phase VALIDATE
```

---

## Phase 3 — VALIDATE

For each acceptance criterion in `requirements[].criteria`:

1. State the criterion.
2. Run the exact verification command (curl, `docker compose exec`, prisma query).
3. Record PASS / FAIL with evidence (HTTP status, JSON snippet, log line).

Return a structured checklist:

```
Validation Report
─────────────────────────────────────
FR-01 / Criterion 1: PASS — curl → 200, body contains "status":"completed"
FR-01 / Criterion 2: PASS — scenario_runs_total metric visible in /metrics
FR-02 / Criterion 1: FAIL — 500 returned, expected 400; see blocker B-01
─────────────────────────────────────
PASS: N  |  FAIL: M
```

---

## Phase 4 — CLOSE

1. Write a 5-bullet implementation summary.
2. List remaining blockers with suggested next steps.
3. Update README if any public behaviour changed.
4. Set `completed_at` in `prd-context.json` (or delete the file if fully resolved).

---

## Resume Protocol

When starting a new chat after interruption:

1. Check project root for `prd-context.json`.
2. Read `phase` and first task where `status == "pending"`.
3. Announce: `Resuming PRD "<title>" from phase IMPLEMENT, task T-0N (N tasks remaining).`
4. Continue from that task without re-reading the whole PRD.

---

## Definition of Done

- [ ] All FRs mapped to tasks in `prd-context.json`.
- [ ] All tasks are `done` or `blocked` (none `pending`).
- [ ] Validation report produced with PASS/FAIL per criterion.
- [ ] `prd-context.json` has `completed_at` set.
- [ ] README updated for any behaviour change.
