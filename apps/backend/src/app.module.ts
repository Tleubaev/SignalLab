import { Module } from '@nestjs/common';
import { LoggerModule } from './common/logger/logger.module';
import { HealthModule } from './health/health.module';
import { MetricsModule } from './metrics/metrics.module';
import { PrismaModule } from './prisma/prisma.module';
import { ScenariosModule } from './scenarios/scenarios.module';

@Module({
  imports: [PrismaModule, HealthModule, ScenariosModule, MetricsModule, LoggerModule],
})
export class AppModule {}
