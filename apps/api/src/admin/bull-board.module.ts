import { Module, DynamicModule, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter.js';
import { ExpressAdapter } from '@bull-board/express';
import { Queue } from 'bullmq';
import { QUEUES } from '@saas/shared';
import * as basicAuth from 'express-basic-auth';

@Module({})
export class BullBoardModule implements NestModule {
  static forRoot(): DynamicModule {
    return {
      module: BullBoardModule,
      imports: [
        ConfigModule,
        BullModule.forRootAsync({
          imports: [ConfigModule],
          useFactory: (configService: ConfigService) => ({
            connection: {
              host: configService.get('REDIS_HOST', 'localhost'),
              port: configService.get('REDIS_PORT', 6379),
            },
          }),
          inject: [ConfigService],
        }),
        BullModule.registerQueue(
          { name: QUEUES.EMAIL },
          { name: QUEUES.WEBHOOK_DELIVERY },
          { name: QUEUES.SYNC },
          { name: QUEUES.REPORTS },
          { name: QUEUES.USAGE_AGGREGATION }
        ),
      ],
    };
  }

  configure(consumer: MiddlewareConsumer) {
    // Bull Board will be configured in main.ts for more control
  }
}

/**
 * Setup Bull Board with Express adapter
 * Call this in main.ts after app is created
 */
export function setupBullBoard(
  app: any,
  configService: ConfigService,
  queues: Record<string, Queue>
): ExpressAdapter {
  const serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath('/admin/queues');

  // Create Bull Board
  createBullBoard({
    queues: Object.values(queues).map((queue) => new BullMQAdapter(queue)),
    serverAdapter,
  });

  // Basic auth protection
  const adminUser = configService.get('ADMIN_USER', 'admin');
  const adminPassword = configService.get('ADMIN_PASSWORD');

  if (adminPassword) {
    // Apply basic auth middleware
    app.use(
      '/admin/queues',
      basicAuth({
        users: { [adminUser]: adminPassword },
        challenge: true,
        realm: 'Bull Board',
      }),
      serverAdapter.getRouter()
    );
  } else {
    // No auth in development (warn if in production)
    if (process.env.NODE_ENV === 'production') {
      console.warn('WARNING: Bull Board is accessible without authentication in production!');
    }
    app.use('/admin/queues', serverAdapter.getRouter());
  }

  return serverAdapter;
}
