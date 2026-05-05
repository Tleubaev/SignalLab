import { Injectable } from '@nestjs/common';
import { Counter, Histogram, Registry, collectDefaultMetrics } from 'prom-client';

@Injectable()
export class MetricsService {
  private readonly registry = new Registry();

  private readonly scenarioRunsTotal: Counter<'type' | 'status'>;
  private readonly scenarioRunDurationSeconds: Histogram<'type'>;
  private readonly httpRequestsTotal: Counter<'method' | 'path' | 'status_code'>;

  constructor() {
    collectDefaultMetrics({ register: this.registry });

    this.scenarioRunsTotal = new Counter({
      name: 'scenario_runs_total',
      help: 'Total number of scenario runs',
      labelNames: ['type', 'status'],
      registers: [this.registry],
    });

    this.scenarioRunDurationSeconds = new Histogram({
      name: 'scenario_run_duration_seconds',
      help: 'Scenario run duration in seconds',
      labelNames: ['type'],
      buckets: [0.05, 0.1, 0.25, 0.5, 1, 2, 3, 5, 8, 13],
      registers: [this.registry],
    });

    this.httpRequestsTotal = new Counter({
      name: 'http_requests_total',
      help: 'Total HTTP requests served by backend',
      labelNames: ['method', 'path', 'status_code'],
      registers: [this.registry],
    });
  }

  get contentType(): string {
    return this.registry.contentType;
  }

  async getMetrics(): Promise<string> {
    return this.registry.metrics();
  }

  incScenarioRun(type: string, status: string): void {
    this.scenarioRunsTotal.inc({ type, status });
  }

  observeScenarioDuration(type: string, durationMs: number): void {
    this.scenarioRunDurationSeconds.observe({ type }, durationMs / 1000);
  }

  incHttpRequest(method: string, path: string, statusCode: number): void {
    this.httpRequestsTotal.inc({
      method,
      path,
      status_code: String(statusCode),
    });
  }
}
