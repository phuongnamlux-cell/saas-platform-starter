import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { createLogger } from '@saas/logger';

const logger = createLogger({ name: 'worker' });

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  logger.info('Worker started successfully');

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    logger.info('SIGTERM received, shutting down...');
    await app.close();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    logger.info('SIGINT received, shutting down...');
    await app.close();
    process.exit(0);
  });
}

bootstrap().catch((err) => {
  logger.error('Failed to start worker', err);
  process.exit(1);
});
