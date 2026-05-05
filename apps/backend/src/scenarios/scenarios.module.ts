import { Module } from '@nestjs/common';
import { LoggerModule } from '../common/logger/logger.module';
import { MetricsModule } from '../metrics/metrics.module';
import { ScenariosController } from './scenarios.controller';
import { ScenariosService } from './scenarios.service';

@Module({
  imports: [MetricsModule, LoggerModule],
  controllers: [ScenariosController],
  providers: [ScenariosService],
})
export class ScenariosModule {}
