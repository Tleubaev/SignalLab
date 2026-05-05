# Signal Lab AI Layer

This file documents reusable AI context for Cursor so a new chat can continue work without manual onboarding.

## Rules (`.cursor/rules/`)

- `stack-constraints.mdc`  
  Locks core stack and disallows alternative state/ORM/backend libraries without explicit approval.
- `observability-conventions.mdc`  
  Defines log event naming, metric naming, and Sentry usage policy for backend endpoints.
- `prisma-patterns.mdc`  
  Enforces Prisma-only data access and schema migration workflow discipline.
- `frontend-patterns.mdc`  
  Defines frontend defaults: TanStack Query for server state, RHF for forms, shadcn/ui + Tailwind.
- `error-handling.mdc`  
  Defines backend/frontend error handling contract and API behavior consistency.
- `marketplace-skills-routing.mdc`  
  Provides activation routing for required marketplace skills and fallback behavior.

## Custom Skills (`.cursor/skills/`)

- `prd-orchestrator`  
  **When to use:** implementing a PRD or large feature spanning multiple files, phases, or sessions. Decomposes into atomic tasks, routes tasks to fast/default models, persists state in `prd-context.json`, and supports session resume.
- `observability-endpoint`  
  **When to use:** adding/changing backend endpoints that need structured logs, Prometheus metrics, and Sentry boundaries. Includes concrete code examples.
- `nest-endpoint-scaffold`  
  **When to use:** creating a new NestJS API endpoint with DTO/service/controller/module wiring.
- `prisma-change-playbook`  
  **When to use:** changing Prisma schema/models, migrations, or backend code tied to DB shape.

## Commands (`.cursor/commands/`)

- `/add-endpoint` — scaffold a NestJS endpoint with validation, Swagger, and observability. Includes runnable verification commands.
- `/check-obs` — review endpoint observability-readiness and report gaps by severity. Includes runnable curl commands for live verification.
- `/run-prd` — execute PRD implementation using the `prd-orchestrator` skill (PLAN → IMPLEMENT → VALIDATE → CLOSE). Supports resume via `prd-context.json`.
- `/health-check` — check Docker stack health per service with runnable curl commands and remediation steps.

## Hooks (`.cursor/hooks.json`)

- `postToolUse -> prisma-schema-reminder.mjs`  
  **Problem solved:** schema edits often miss migration/client regeneration.  
  **Behavior:** when a Prisma schema change is detected, injects reminder with migration/generate commands.
- `postToolUse -> backend-observability-reminder.mjs`  
  **Problem solved:** endpoint changes often forget logs/metrics/Sentry/docs alignment.  
  **Behavior:** when backend endpoint files are edited, injects observability checklist context.

## Marketplace Skills

Expected marketplace skills for Signal Lab:

1. `next-best-practices`
2. `shadcn-ui`
3. `tailwind-design-system`
4. `nestjs-best-practices`
5. `prisma-orm`
6. `docker-expert`
7. `postgresql-table-design`

Why this set:

- Covers all core layers (Next.js UI, NestJS API, Prisma/Postgres data layer, Docker infra).
- Reduces drift from project stack decisions already fixed in rules.
- Provides deeper framework-specific guidance than generic coding prompts.

What custom skills add beyond marketplace:

- Project-specific observability naming conventions and Sentry policy.
- Signal Lab endpoint scaffolding flow tied to existing module structure.
- Prisma change workflow aligned with this repository layout (`prisma/` at root and backend app pathing).

## Orchestrator Skill — How It Works

The `prd-orchestrator` skill implements the multi-agent context-economy pattern from PRD 004:

**State persistence** — `prd-context.json` is written to the project root during PLAN phase and updated after each task. A new chat can resume exactly where the previous session left off by reading this file.

**Model routing strategy:**
- `fast` model: atomic changes (DTO field, import wiring, config value, single-section README update) — minimal context needed, no orchestration required.
- `default` model: architecture decisions, multi-file refactors, integration work, final validation — full context is justified.

**Context economy rules:**
- Completed tasks are summarised in ≤ 1 sentence — no re-reading finished code.
- Only the relevant file excerpt (~50 lines) is passed to the model, not the whole file.
- Tasks that grow beyond 2 000 tokens are split into sub-tasks before execution.

**Resume flow:** at the start of a new chat, check for `prd-context.json` → read `phase` and first `pending` task → continue without re-reading the PRD.

## How to Ensure Marketplace Skills Are Installed

In Cursor: **Settings -> Rules, Commands -> Project Rules -> Add Rule -> Remote Rule (Github)**, then add repositories that provide the skills above.  
After install, verify they appear in Skills list for this workspace.
