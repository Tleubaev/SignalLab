import { RequestMethod, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as Sentry from '@sentry/node';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { JsonLoggerService } from './common/logger/json-logger.service';
import { MetricsService } from './metrics/metrics.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const metrics = app.get(MetricsService);
  const logger = app.get(JsonLoggerService);

  const sentryDsn = process.env.SENTRY_DSN;
  if (sentryDsn) {
    Sentry.init({
      dsn: sentryDsn,
      environment: process.env.SENTRY_ENVIRONMENT ?? 'local',
      tracesSampleRate: 1,
    });
  }

  app.use((req: Request, res: Response, next: NextFunction) => {
    res.on('finish', () => {
      const routePath =
        typeof req.route?.path === 'string'
          ? `${req.baseUrl ?? ''}${req.route.path}`
          : req.path;
      metrics.incHttpRequest(req.method, routePath, res.statusCode);
    });
    next();
  });

  app.enableCors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.setGlobalPrefix('api', {
    exclude: [{ path: 'metrics', method: RequestMethod.GET }],
  });

  const config = new DocumentBuilder()
    .setTitle('Signal Lab API')
    .setDescription('Signal Lab backend')
    .setVersion('0.1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, { useGlobalPrefix: true });

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port, '0.0.0.0');
  logger.info('server.started', {
    port,
    sentryEnabled: Boolean(sentryDsn),
  });
}

void bootstrap();
