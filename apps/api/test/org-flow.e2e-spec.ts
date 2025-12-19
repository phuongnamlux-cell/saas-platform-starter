import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaClient } from '@prisma/client';

describe('Organization Flow (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  // Test user 1 (owner)
  const ownerEmail = `owner-${Date.now()}@example.com`;
  const ownerPassword = 'OwnerPass123';
  let ownerAccessToken: string;
  let orgId: string;
  let inviteToken: string;

  // Test user 2 (member)
  const memberEmail = `member-${Date.now()}@example.com`;
  const memberPassword = 'MemberPass123';
  let memberAccessToken: string;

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

    prisma = moduleFixture.get(PrismaClient);
    await app.init();

    // Register and login owner
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: ownerEmail, password: ownerPassword, name: 'Owner User' });

    const ownerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: ownerEmail, password: ownerPassword });
    ownerAccessToken = ownerLogin.body.accessToken;

    // Register and login member
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: memberEmail, password: memberPassword, name: 'Member User' });

    const memberLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: memberEmail, password: memberPassword });
    memberAccessToken = memberLogin.body.accessToken;
  });

  afterAll(async () => {
    // Cleanup
    try {
      if (orgId) {
        await prisma.org.delete({ where: { id: orgId } }).catch(() => {});
      }
      await prisma.user.deleteMany({
        where: { email: { in: [ownerEmail, memberEmail] } },
      });
    } catch {
      // Ignore cleanup errors
    }
    await app.close();
  });

  describe('Organization CRUD', () => {
    it('1. should create an organization', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/orgs')
        .set('Authorization', `Bearer ${ownerAccessToken}`)
        .send({ name: 'Test Organization' })
        .expect(201);

      expect(response.body.id).toBeDefined();
      expect(response.body.name).toBe('Test Organization');
      expect(response.body.slug).toBe('test-organization');

      orgId = response.body.id;
    });

    it('2. should list user organizations', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/orgs/me')
        .set('Authorization', `Bearer ${ownerAccessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body.some((org: { id: string }) => org.id === orgId)).toBe(true);
    });

    it('3. should get organization by ID', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/orgs/${orgId}`)
        .set('Authorization', `Bearer ${ownerAccessToken}`)
        .expect(200);

      expect(response.body.id).toBe(orgId);
      expect(response.body.name).toBe('Test Organization');
    });

    it('4. should update organization', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/orgs/${orgId}`)
        .set('Authorization', `Bearer ${ownerAccessToken}`)
        .send({ name: 'Updated Organization' })
        .expect(200);

      expect(response.body.name).toBe('Updated Organization');
    });

    it('5. should not allow non-member to access organization', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/orgs/${orgId}`)
        .set('Authorization', `Bearer ${memberAccessToken}`)
        .expect(403);
    });
  });

  describe('Member Management', () => {
    it('6. should list organization members', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/orgs/${orgId}/members`)
        .set('Authorization', `Bearer ${ownerAccessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(1); // Just the owner
      expect(response.body[0].role).toBe('owner');
    });

    it('7. should create an invite', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/v1/orgs/${orgId}/invites`)
        .set('Authorization', `Bearer ${ownerAccessToken}`)
        .send({ email: memberEmail, role: 'member' })
        .expect(201);

      expect(response.body.id).toBeDefined();
      expect(response.body.email).toBe(memberEmail);
      expect(response.body.token).toBeDefined();

      inviteToken = response.body.token;
    });

    it('8. should accept an invite', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/invites/${inviteToken}/accept`)
        .set('Authorization', `Bearer ${memberAccessToken}`)
        .expect(200);
    });

    it('9. member should now be able to access organization', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/orgs/${orgId}`)
        .set('Authorization', `Bearer ${memberAccessToken}`)
        .expect(200);

      expect(response.body.id).toBe(orgId);
    });

    it('10. should now have two members', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/orgs/${orgId}/members`)
        .set('Authorization', `Bearer ${ownerAccessToken}`)
        .expect(200);

      expect(response.body.length).toBe(2);
    });

    it('11. member should not be able to delete organization', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/orgs/${orgId}`)
        .set('Authorization', `Bearer ${memberAccessToken}`)
        .expect(403);
    });
  });

  describe('Organization Deletion', () => {
    it('12. owner should be able to delete organization', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/orgs/${orgId}`)
        .set('Authorization', `Bearer ${ownerAccessToken}`)
        .expect(204);

      orgId = ''; // Clear so cleanup doesn't fail
    });

    it('13. organization should no longer exist', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/orgs/${orgId}`)
        .set('Authorization', `Bearer ${ownerAccessToken}`)
        .expect(404);
    });
  });
});
