# Signal Lab

Signal Lab — demo-приложение для генерации observability сигналов.

Stack:

- Frontend: Next.js (App Router), Tailwind CSS, shadcn/ui, TanStack Query, React Hook Form.
- Backend: NestJS (TypeScript strict), Prisma, Sentry, Prometheus metrics.
- Database: PostgreSQL 16.
- Observability: Prometheus + Grafana + Loki + Promtail.

## Предусловия

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (или Docker Engine + Compose v2) — Docker daemon должен быть запущен.
- [Node.js 20+](https://nodejs.org/) — только для локальной разработки вне Docker.

## Структура

```text
├── apps/frontend
├── apps/backend
├── prisma
├── observability
│   ├── prometheus
│   ├── loki
│   ├── promtail
│   └── grafana
├── docker-compose.yml
├── .env.example
├── README.md
└── AI_LAYER.md
```

## Быстрый запуск

```bash
cp .env.example .env
docker compose up -d --build
```

Сервисы:

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- Swagger: http://localhost:3001/api/docs
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3100
- Loki API: http://localhost:3101
- PostgreSQL: localhost:5432

Grafana credentials по умолчанию: `admin` / `admin` (настраивается через `.env`).

## Sentry (опционально)

Sentry активируется только при наличии реального DSN. Без него все остальные observability-каналы работают штатно.

1. Создайте проект на [sentry.io](https://sentry.io) (бесплатный tier достаточен).
2. Скопируйте DSN из **Settings → Projects → <project> → Client Keys**.
3. Добавьте в `.env`:

```bash
SENTRY_DSN=https://<public-key>@o<org-id>.ingest.sentry.io/<project-id>
SENTRY_ENVIRONMENT=local
```

4. Перезапустите backend:

```bash
docker compose restart backend
```

5. Проверьте что Sentry включён — backend-лог должен содержать `"sentryEnabled":true`.
6. Запустите `system_error` сценарий и проверьте событие в Sentry Dashboard.

> Если `SENTRY_DSN` не задан, в логе будет `"sentryEnabled":false` — штатное поведение для локальной разработки.

## Verification walkthrough (5 минут)

1. Откройте UI: http://localhost:3000
2. В блоке **Scenario Runner** выберите `success` и нажмите **Run Scenario**.
3. Выберите `system_error` и запустите снова.
4. Проверьте историю запусков в **Run History** (badges со статусами).
5. Откройте метрики: http://localhost:3001/metrics  
   Убедитесь, что есть `scenario_runs_total`.
6. Откройте Grafana: http://localhost:3100  
   Dashboard **Signal Lab Observability** должен иметь минимум 3 панели.
7. В Grafana -> Explore выберите Loki и выполните запрос:
   ```text
   {app="signal-lab"}
   ```
8. Если `SENTRY_DSN` задан — проверьте exception в Sentry Dashboard (сценарий `system_error`).

## API

### Health

```bash
curl http://localhost:3001/api/health
```

### Run scenario

```bash
curl -X POST http://localhost:3001/api/scenarios/run \
  -H "Content-Type: application/json" \
  -d '{"type":"success","name":"demo"}'
```

Поддерживаемые типы:

- `success`
- `validation_error`
- `system_error`
- `slow_request`
- `teapot` (easter egg, HTTP 418)

### Run history

```bash
curl "http://localhost:3001/api/scenarios/runs?limit=20"
```

### Metrics

```bash
curl http://localhost:3001/metrics
```

Обязательные метрики:

- `scenario_runs_total` (labels: `type`, `status`)
- `scenario_run_duration_seconds` (labels: `type`)
- `http_requests_total` (labels: `method`, `path`, `status_code`)

## Prisma и БД

Backend при старте выполняет:

- `prisma migrate deploy --schema=/workspace/prisma/schema.prisma`
- `prisma generate --schema=/workspace/prisma/schema.prisma`

Локально:

```bash
cd apps/backend
set DATABASE_URL=postgresql://signallab:signallab@localhost:5432/signallab
npx prisma migrate dev --schema=../../prisma/schema.prisma
```

## Остановка и логи

```bash
docker compose down
docker compose logs -f backend
docker compose logs -f promtail
docker compose logs -f grafana
```

Чтобы удалить volume-данные:

```bash
docker compose down -v
```

## Troubleshooting

### Backend не стартует / ошибка подключения к БД

Если при повторном `docker compose up` backend падает с ошибкой вида `database "signallab" does not exist` или Prisma migration fails — это означает, что существующий postgres-том был создан с другими параметрами. Решение:

```bash
docker compose down -v          # удаляет тома (данные БД будут стёрты)
docker compose up -d --build    # чистый старт
```

### Loki возвращает 503 при старте

Loki может быть недоступен в первые 10–15 секунд после запуска. Если `/ready` возвращает 503 — подождите и повторите:

```bash
curl http://localhost:3101/ready
```

### Grafana не отображает данные

Убедитесь, что `prometheus` и `loki` healthcheck прошли, и что запустили хотя бы один сценарий через UI или `curl` для генерации метрик.

## AI Layer (Cursor)

AI-артефакты для продолжения разработки новым чатом Cursor:

- `.cursor/rules/`
- `.cursor/skills/`
- `.cursor/commands/`
- `.cursor/hooks.json` и `.cursor/hooks/`
- `AI_LAYER.md`
