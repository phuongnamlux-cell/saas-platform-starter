import { NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { OrgsService } from '../orgs.service.js';
import { PrismaClient, MembershipRole } from '@prisma/client';

describe('OrgsService', () => {
  let orgsService: OrgsService;
  let mockPrisma: jest.Mocked<PrismaClient>;

  const mockUser = {
    id: 'user-123',
    email: 'test@example.com',
  };

  const mockOrg = {
    id: 'org-123',
    name: 'Test Org',
    slug: 'test-org',
    ownerUserId: 'user-123',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    mockPrisma = {
      org: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      membership: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      $transaction: jest.fn(),
    } as unknown as jest.Mocked<PrismaClient>;

    orgsService = new OrgsService(mockPrisma);
  });

  describe('create', () => {
    it('should create an organization successfully', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(null);
      mockPrisma.org.create = jest.fn().mockResolvedValue(mockOrg);

      const result = await orgsService.create('user-123', { name: 'Test Org' });

      expect(result).toEqual(mockOrg);
      expect(mockPrisma.org.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            name: 'Test Org',
            ownerUserId: 'user-123',
          }),
        })
      );
    });

    it('should use provided slug', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(null);
      mockPrisma.org.create = jest.fn().mockResolvedValue({ ...mockOrg, slug: 'custom-slug' });

      await orgsService.create('user-123', { name: 'Test Org', slug: 'custom-slug' });

      expect(mockPrisma.org.findUnique).toHaveBeenCalledWith({
        where: { slug: 'custom-slug' },
      });
    });

    it('should generate slug from name if not provided', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(null);
      mockPrisma.org.create = jest.fn().mockResolvedValue(mockOrg);

      await orgsService.create('user-123', { name: 'My Awesome Company' });

      expect(mockPrisma.org.findUnique).toHaveBeenCalledWith({
        where: { slug: 'my-awesome-company' },
      });
    });

    it('should throw ConflictException if slug already exists', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(mockOrg);

      await expect(
        orgsService.create('user-123', { name: 'Test Org', slug: 'test-org' })
      ).rejects.toThrow(ConflictException);
    });

    it('should create owner membership automatically', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(null);
      mockPrisma.org.create = jest.fn().mockResolvedValue(mockOrg);

      await orgsService.create('user-123', { name: 'Test Org' });

      expect(mockPrisma.org.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            memberships: {
              create: {
                userId: 'user-123',
                role: MembershipRole.OWNER,
                status: 'ACTIVE',
              },
            },
          }),
        })
      );
    });
  });

  describe('findUserOrgs', () => {
    it('should return organizations for user', async () => {
      const memberships = [
        { id: 'mem-1', userId: 'user-123', org: mockOrg },
        { id: 'mem-2', userId: 'user-123', org: { ...mockOrg, id: 'org-456' } },
      ];
      mockPrisma.membership.findMany = jest.fn().mockResolvedValue(memberships);

      const result = await orgsService.findUserOrgs('user-123');

      expect(result).toHaveLength(2);
      expect(mockPrisma.membership.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-123', status: 'ACTIVE' },
        include: { org: true },
      });
    });

    it('should return empty array when user has no organizations', async () => {
      mockPrisma.membership.findMany = jest.fn().mockResolvedValue([]);

      const result = await orgsService.findUserOrgs('user-123');

      expect(result).toEqual([]);
    });
  });

  describe('findById', () => {
    it('should return organization by ID', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(mockOrg);

      const result = await orgsService.findById('org-123');

      expect(result).toEqual(mockOrg);
    });

    it('should throw NotFoundException if organization not found', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(null);

      await expect(orgsService.findById('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('findBySlug', () => {
    it('should return organization by slug', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(mockOrg);

      const result = await orgsService.findBySlug('test-org');

      expect(result).toEqual(mockOrg);
    });

    it('should throw NotFoundException if organization not found', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(null);

      await expect(orgsService.findBySlug('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update organization', async () => {
      const updatedOrg = { ...mockOrg, name: 'Updated Name' };
      mockPrisma.org.update = jest.fn().mockResolvedValue(updatedOrg);

      const result = await orgsService.update('org-123', { name: 'Updated Name' });

      expect(result.name).toBe('Updated Name');
      expect(mockPrisma.org.update).toHaveBeenCalledWith({
        where: { id: 'org-123' },
        data: { name: 'Updated Name' },
      });
    });
  });

  describe('delete', () => {
    it('should delete organization when owner', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(mockOrg);
      mockPrisma.org.delete = jest.fn().mockResolvedValue(mockOrg);

      await orgsService.delete('org-123', 'user-123');

      expect(mockPrisma.org.delete).toHaveBeenCalledWith({
        where: { id: 'org-123' },
      });
    });

    it('should throw ForbiddenException if not owner', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(mockOrg);

      await expect(orgsService.delete('org-123', 'different-user')).rejects.toThrow(
        ForbiddenException
      );
    });

    it('should throw NotFoundException if organization not found', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(null);

      await expect(orgsService.delete('non-existent', 'user-123')).rejects.toThrow(
        NotFoundException
      );
    });
  });

  describe('transferOwnership', () => {
    const mockMembership = {
      id: 'membership-456',
      orgId: 'org-123',
      userId: 'user-456',
      role: MembershipRole.ADMIN,
    };

    it('should transfer ownership successfully', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(mockOrg);
      mockPrisma.membership.findUnique = jest.fn().mockResolvedValue(mockMembership);
      mockPrisma.$transaction = jest.fn().mockResolvedValue([]);

      await orgsService.transferOwnership('org-123', 'user-123', 'user-456');

      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });

    it('should throw ForbiddenException if not current owner', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(mockOrg);

      await expect(
        orgsService.transferOwnership('org-123', 'not-owner', 'user-456')
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException if new owner is not a member', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(mockOrg);
      mockPrisma.membership.findUnique = jest.fn().mockResolvedValue(null);

      await expect(
        orgsService.transferOwnership('org-123', 'user-123', 'non-member')
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('slug generation', () => {
    it('should handle special characters', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(null);
      mockPrisma.org.create = jest.fn().mockResolvedValue(mockOrg);

      await orgsService.create('user-123', { name: 'Test & Company! #1' });

      expect(mockPrisma.org.findUnique).toHaveBeenCalledWith({
        where: { slug: 'test-company-1' },
      });
    });

    it('should trim leading/trailing hyphens', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(null);
      mockPrisma.org.create = jest.fn().mockResolvedValue(mockOrg);

      await orgsService.create('user-123', { name: '  Test Company  ' });

      expect(mockPrisma.org.findUnique).toHaveBeenCalledWith({
        where: { slug: expect.not.stringMatching(/^-|-$/g) },
      });
    });
  });
});
