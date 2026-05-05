import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import * as Sentry from '@sentry/node';
import type { Prisma } from '@prisma/client';
import { JsonLoggerService } from '../common/logger/json-logger.service';
import { MetricsService } from '../metrics/metrics.service';
import { PrismaService } from '../prisma/prisma.service';
import { RunScenarioDto } from './dto/run-scenario.dto';
import { type ScenarioType } from './types/scenario-type';

export type ScenarioResponse =
  | { id: string; status: string; duration: number }
  | { signal: number; message: string };

@Injectable()
export class ScenariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metrics: MetricsService,
    private readonly logger: JsonLoggerService,
  ) {}

  async run(dto: RunScenarioDto): Promise<ScenarioResponse> {
    const startedAt = Date.now();

    if (dto.type === 'validation_error') {
      return this.handleValidationError(dto, startedAt);
    }

    if (dto.type === 'system_error') {
      return this.handleSystemError(dto, startedAt);
    }

    if (dto.type === 'slow_request') {
      const delayMs = this.randomDelayMs();
      await this.sleep(delayMs);
      this.logger.warn('scenario.run.slow_request', {
        scenarioType: dto.type,
        delayMs,
      });
    }

    if (dto.type === 'teapot') {
      return this.handleTeapot(dto, startedAt);
    }

    const duration = Date.now() - startedAt;
    const run = await this.createRun({
      type: dto.type,
      status: 'completed',
      duration,
      name: dto.name,
    });

    this.metrics.incScenarioRun(dto.type, 'completed');
    this.metrics.observeScenarioDuration(dto.type, duration);
    this.logger.info('scenario.run.succeeded', {
      scenarioType: dto.type,
      scenarioId: run.id,
      duration,
    });

    return {
      id: run.id,
      status: 'completed',
      duration,
    };
  }

  async listRecent(limit: number): Promise<
    Array<{
      id: string;
      type: string;
      status: string;
      duration: number | null;
      timestamp: string;
      name?: string;
    }>
  > {
    const runs = await this.prisma.scenarioRun.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return runs.map((run) => {
      const metadata =
        run.metadata && typeof run.metadata === 'object' && !Array.isArray(run.metadata)
          ? (run.metadata as Record<string, unknown>)
          : undefined;
      const name = typeof metadata?.name === 'string' ? metadata.name : undefined;

      return {
        id: run.id,
        type: run.type,
        status: run.status,
        duration: run.duration,
        timestamp: run.createdAt.toISOString(),
        ...(name ? { name } : {}),
      };
    });
  }

  private async handleValidationError(
    dto: RunScenarioDto,
    startedAt: number,
  ): Promise<ScenarioResponse> {
    const duration = Date.now() - startedAt;
    const message = 'Validation failed for scenario payload';
    const run = await this.createRun({
      type: dto.type,
      status: 'validation_error',
      duration,
      error: message,
      name: dto.name,
    });

    this.metrics.incScenarioRun(dto.type, 'validation_error');
    this.metrics.observeScenarioDuration(dto.type, duration);
    this.logger.warn('scenario.run.validation_error', {
      scenarioType: dto.type,
      scenarioId: run.id,
      duration,
      error: message,
    });

    Sentry.addBreadcrumb({
      category: 'scenario.validation_error',
      level: 'warning',
      message,
      data: { scenarioType: dto.type, scenarioId: run.id },
    });

    throw new BadRequestException(message);
  }

  private async handleSystemError(
    dto: RunScenarioDto,
    startedAt: number,
  ): Promise<ScenarioResponse> {
    const duration = Date.now() - startedAt;
    const message = 'Simulated system failure for observability demo';
    const run = await this.createRun({
      type: dto.type,
      status: 'system_error',
      duration,
      error: message,
      name: dto.name,
    });

    this.metrics.incScenarioRun(dto.type, 'system_error');
    this.metrics.observeScenarioDuration(dto.type, duration);
    this.logger.error('scenario.run.system_error', {
      scenarioType: dto.type,
      scenarioId: run.id,
      duration,
      error: message,
    });

    const err = new Error(message);
    Sentry.withScope((scope: Sentry.Scope) => {
      scope.setTag('service', 'backend');
      scope.setTag('module', 'scenarios');
      scope.setTag('endpoint', '/api/scenarios/run');
      scope.setContext('scenario', {
        id: run.id,
        type: dto.type,
        duration,
      });
      Sentry.captureException(err);
    });

    throw err;
  }

  private async handleTeapot(
    dto: RunScenarioDto,
    startedAt: number,
  ): Promise<ScenarioResponse> {
    const duration = Date.now() - startedAt;
    const run = await this.createRun({
      type: dto.type,
      status: 'teapot',
      duration,
      error: "I'm a teapot",
      metadata: { easter: true, ...(dto.name ? { name: dto.name } : {}) },
    });

    this.metrics.incScenarioRun(dto.type, 'teapot');
    this.metrics.observeScenarioDuration(dto.type, duration);
    this.logger.warn('scenario.run.teapot', {
      scenarioType: dto.type,
      scenarioId: run.id,
      duration,
      error: "I'm a teapot",
    });

    return { signal: 42, message: "I'm a teapot" };
  }

  private async createRun(input: {
    type: ScenarioType;
    status: string;
    duration: number;
    error?: string;
    name?: string;
    metadata?: Record<string, unknown>;
  }) {
    const metadata: Prisma.InputJsonValue | undefined = input.metadata
      ? (input.metadata as Prisma.InputJsonValue)
      : input.name
        ? ({ name: input.name } as Prisma.InputJsonValue)
        : undefined;

    return this.prisma.scenarioRun.create({
      data: {
        type: input.type,
        status: input.status,
        duration: input.duration,
        error: input.error ?? null,
        ...(metadata !== undefined ? { metadata } : {}),
      },
    });
  }

  private randomDelayMs(): number {
    return Math.floor(Math.random() * 3001) + 2000;
  }

  private async sleep(ms: number): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }
}
