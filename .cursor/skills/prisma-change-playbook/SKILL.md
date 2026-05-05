---
name: prisma-change-playbook
description: Guides safe Prisma schema updates with migration discipline, client generation, and backend contract alignment. Use when changing prisma/schema.prisma or related database behavior.
---

# Prisma Change Playbook

## When to Use

- `prisma/schema.prisma` changes.
- New model/field/index relation is requested.
- Backend endpoint needs persisted data updates.

## Change Procedure

1. Update `prisma/schema.prisma` with minimal, explicit model changes.
2. Create migration and verify SQL intent.
3. Regenerate Prisma Client for backend.
4. Update service/DTO code impacted by shape changes.
5. Update docs/README commands if workflow changed.

## Safety Rules

- Prefer Prisma API; avoid raw SQL unless explicitly requested.
- Keep nullable semantics explicit (`?` in Prisma + code handling).
- Avoid breaking changes without migration strategy and API update notes.

## Review Checklist

- [ ] Migration exists in `prisma/migrations/`.
- [ ] Prisma Client is regenerated.
- [ ] Backend compile/typecheck passes for changed fields.
- [ ] API payloads/DTOs remain consistent.
