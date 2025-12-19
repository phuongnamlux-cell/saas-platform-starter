import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter.js';
import { ExpressAdapter } from '@bull-board/express';
import { Queue } from 'bullmq';
import helmet from 'helmet';
import * as basicAuth from 'express-basic-auth';
import { AppModule } from './app.module.js';
import { createLogger } from '@saas/logger';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor.js';
import { QUEUES } from '@saas/shared';

const logger = createLogger({ name: 'api' });

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  // Security
  app.use(helmet());
  app.enableCors({
    origin: process.env.WEB_URL || 'http://localhost:3000',
    credentials: true,
  });

  // Global interceptors
  app.useGlobalInterceptors(new LoggingInterceptor());

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    })
  );

  // API prefix
  app.setGlobalPrefix('api/v1');

  // Swagger
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('SaaS Platform API')
      .setDescription('API documentation for SaaS Platform')
      .setVersion('1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'Authorization',
          description: 'Enter JWT access token',
          in: 'header',
        },
        'bearer-auth'
      )
      .addCookieAuth(
        'refresh_token',
        {
          type: 'apiKey',
          in: 'cookie',
          name: 'refresh_token',
          description: 'HTTP-only cookie containing refresh token',
        },
        'cookie-auth'
      )
      .addTag('Auth', 'Authentication endpoints (register, login, refresh, logout)')
      .addTag('Orgs', 'Organization management')
      .addTag('Members', 'Organization members and invites')
      .addTag('Billing', 'Subscription and billing management')
      .addTag('Audit', 'Audit logs')
      .addTag('Health', 'Health check endpoints')
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document);
  }

  // Bull Board (Queue Admin UI)
  const configService = app.get(ConfigService);
  const redisHost = configService.get('REDIS_HOST', 'localhost');
  const redisPort = configService.get('REDIS_PORT', 6379);

  try {
    const queueConnection = { host: redisHost, port: redisPort };
    const queues = {
      email: new Queue(QUEUES.EMAIL, { connection: queueConnection }),
      webhookDelivery: new Queue(QUEUES.WEBHOOK_DELIVERY, { connection: queueConnection }),
      sync: new Queue(QUEUES.SYNC, { connection: queueConnection }),
      reports: new Queue(QUEUES.REPORTS, { connection: queueConnection }),
      usageAggregation: new Queue(QUEUES.USAGE_AGGREGATION, { connection: queueConnection }),
    };

    const serverAdapter = new ExpressAdapter();
    serverAdapter.setBasePath('/admin/queues');

    createBullBoard({
      queues: Object.values(queues).map((queue) => new BullMQAdapter(queue)),
      serverAdapter,
    });

    // Basic auth protection for admin routes
    const adminUser = configService.get('ADMIN_USER', 'admin');
    const adminPassword = configService.get('ADMIN_PASSWORD');

    if (adminPassword) {
      app.use(
        '/admin/queues',
        basicAuth({
          users: { [adminUser]: adminPassword },
          challenge: true,
          realm: 'Bull Board Admin',
        }),
        serverAdapter.getRouter()
      );
    } else if (process.env.NODE_ENV !== 'production') {
      // No auth in development
      app.use('/admin/queues', serverAdapter.getRouter());
      logger.warn('Bull Board running without authentication (development mode)');
    } else {
      logger.warn('Bull Board disabled: ADMIN_PASSWORD not set in production');
    }
  } catch (err) {
    logger.warn('Bull Board setup failed (Redis may not be available)', err);
  }

  const port = process.env.PORT || 4000;
  await app.listen(port);

  logger.info(`API server running on http://localhost:${port}`);
  logger.info(`Swagger docs: http://localhost:${port}/docs`);
  logger.info(`Bull Board: http://localhost:${port}/admin/queues`);
}

bootstrap().catch((err) => {
  logger.error('Failed to start API server', err);
  process.exit(1);
});
