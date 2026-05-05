---
name: nest-endpoint-scaffold
description: Scaffolds a NestJS endpoint with DTO, controller, service wiring, validation, Swagger decorators, and integration with existing module structure. Use when adding new backend API endpoints.
---

# Nest Endpoint Scaffold

## When to Use

- User asks to add a new backend route in `apps/backend`.
- A PRD requires a new API resource or action endpoint.

## Scaffold Steps

1. Locate target module or create a focused new module under `apps/backend/src`.
2. Add DTOs in `dto/` with `class-validator` and Swagger annotations.
3. Add service method with typed return contract.
4. Add controller method:
   - Explicit HTTP method and path.
   - Validation-compatible DTO usage.
   - Swagger operation + response annotations.
5. Ensure module exports/providers/controllers are wired.
6. Keep DB access in service layer (Prisma service), not in controller.
7. Validate that endpoint respects global prefix `/api` and exception filter behavior.

## Definition of Done

- [ ] Route is reachable under `/api/...`.
- [ ] DTO validation works and rejects invalid payloads.
- [ ] Swagger endpoint appears under `/api/docs`.
- [ ] Error responses preserve backend error contract.
