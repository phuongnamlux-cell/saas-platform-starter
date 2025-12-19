import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module.js';

describe('API (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      })
    );
    app.setGlobalPrefix('api/v1');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Health Endpoints', () => {
    it('/health (GET) - should return OK', () => {
      return request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200)
        .expect({ status: 'ok' });
    });

    it('/ready (GET) - should return readiness status', () => {
      return request(app.getHttpServer())
        .get('/api/v1/ready')
        .expect(200)
        .expect((res) => {
          expect(res.body.status).toBe('ok');
          expect(res.body.checks).toBeDefined();
        });
    });
  });

  describe('Auth Endpoints', () => {
    describe('POST /auth/register', () => {
      it('should reject invalid email', () => {
        return request(app.getHttpServer())
          .post('/api/v1/auth/register')
          .send({
            email: 'invalid-email',
            password: 'TestPass123',
          })
          .expect(400);
      });

      it('should reject weak password', () => {
        return request(app.getHttpServer())
          .post('/api/v1/auth/register')
          .send({
            email: 'test@example.com',
            password: 'weak',
          })
          .expect(400);
      });

      it('should reject missing required fields', () => {
        return request(app.getHttpServer())
          .post('/api/v1/auth/register')
          .send({
            email: 'test@example.com',
          })
          .expect(400);
      });
    });

    describe('POST /auth/login', () => {
      it('should reject invalid credentials format', () => {
        return request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({
            email: 'invalid-email',
            password: '',
          })
          .expect(400);
      });

      it('should reject non-existent user', () => {
        return request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({
            email: 'nonexistent@example.com',
            password: 'TestPass123',
          })
          .expect(401);
      });
    });

    describe('GET /auth/me', () => {
      it('should reject unauthenticated request', () => {
        return request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
      });

      it('should reject invalid token', () => {
        return request(app.getHttpServer())
          .get('/api/v1/auth/me')
          .set('Authorization', 'Bearer invalid-token')
          .expect(401);
      });
    });

    describe('POST /auth/refresh', () => {
      it('should reject invalid refresh token', () => {
        return request(app.getHttpServer())
          .post('/api/v1/auth/refresh')
          .send({ refreshToken: 'invalid-token' })
          .expect(401);
      });
    });
  });

  describe('Organization Endpoints', () => {
    describe('GET /orgs/me', () => {
      it('should reject unauthenticated request', () => {
        return request(app.getHttpServer()).get('/api/v1/orgs/me').expect(401);
      });
    });

    describe('POST /orgs', () => {
      it('should reject unauthenticated request', () => {
        return request(app.getHttpServer())
          .post('/api/v1/orgs')
          .send({ name: 'Test Org' })
          .expect(401);
      });
    });

    describe('GET /orgs/:orgId', () => {
      it('should reject unauthenticated request', () => {
        return request(app.getHttpServer()).get('/api/v1/orgs/some-org-id').expect(401);
      });
    });
  });

  describe('Billing Endpoints', () => {
    describe('GET /orgs/:orgId/billing/subscription', () => {
      it('should reject unauthenticated request', () => {
        return request(app.getHttpServer())
          .get('/api/v1/orgs/some-org-id/billing/subscription')
          .expect(401);
      });
    });

    describe('POST /orgs/:orgId/billing/checkout', () => {
      it('should reject unauthenticated request', () => {
        return request(app.getHttpServer())
          .post('/api/v1/orgs/some-org-id/billing/checkout')
          .send({ plan: 'pro', interval: 'month' })
          .expect(401);
      });
    });
  });

  describe('Audit Endpoints', () => {
    describe('GET /orgs/:orgId/audit', () => {
      it('should reject unauthenticated request', () => {
        return request(app.getHttpServer()).get('/api/v1/orgs/some-org-id/audit').expect(401);
      });
    });
  });
});
