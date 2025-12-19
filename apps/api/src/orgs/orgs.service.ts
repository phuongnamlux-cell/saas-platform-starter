import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaClient, MembershipRole } from '@prisma/client';
import { CreateOrgDto, UpdateOrgDto } from './dto/index.js';

@Injectable()
export class OrgsService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create a new organization
   */
  async create(userId: string, dto: CreateOrgDto) {
    // Generate slug if not provided
    const slug = dto.slug || this.generateSlug(dto.name);

    // Check if slug already exists
    const existing = await this.prisma.org.findUnique({
      where: { slug },
    });

    if (existing) {
      throw new ConflictException('Organization slug already taken');
    }

    // Create org with owner membership
    const org = await this.prisma.org.create({
      data: {
        name: dto.name,
        slug,
        ownerUserId: userId,
        memberships: {
          create: {
            userId,
            role: MembershipRole.OWNER,
            status: 'ACTIVE',
          },
        },
      },
    });

    return org;
  }

  /**
   * Get organizations user is a member of
   */
  async findUserOrgs(userId: string) {
    const memberships = await this.prisma.membership.findMany({
      where: {
        userId,
        status: 'ACTIVE',
      },
      include: {
        org: true,
      },
    });

    return memberships.map((m) => m.org);
  }

  /**
   * Get organization by ID
   */
  async findById(orgId: string) {
    const org = await this.prisma.org.findUnique({
      where: { id: orgId },
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    return org;
  }

  /**
   * Get organization by slug
   */
  async findBySlug(slug: string) {
    const org = await this.prisma.org.findUnique({
      where: { slug },
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    return org;
  }

  /**
   * Update organization
   */
  async update(orgId: string, dto: UpdateOrgDto) {
    const org = await this.prisma.org.update({
      where: { id: orgId },
      data: dto,
    });

    return org;
  }

  /**
   * Delete organization (only owner can delete)
   */
  async delete(orgId: string, userId: string) {
    const org = await this.findById(orgId);

    if (org.ownerUserId !== userId) {
      throw new ForbiddenException('Only the owner can delete the organization');
    }

    // Delete org (cascades to memberships, invites, etc.)
    await this.prisma.org.delete({
      where: { id: orgId },
    });
  }

  /**
   * Transfer ownership
   */
  async transferOwnership(orgId: string, currentOwnerId: string, newOwnerId: string) {
    const org = await this.findById(orgId);

    if (org.ownerUserId !== currentOwnerId) {
      throw new ForbiddenException('Only the current owner can transfer ownership');
    }

    // Verify new owner is a member
    const newOwnerMembership = await this.prisma.membership.findUnique({
      where: {
        orgId_userId: { orgId, userId: newOwnerId },
      },
    });

    if (!newOwnerMembership) {
      throw new NotFoundException('New owner must be a member of the organization');
    }

    // Update in transaction
    await this.prisma.$transaction([
      // Update org owner
      this.prisma.org.update({
        where: { id: orgId },
        data: { ownerUserId: newOwnerId },
      }),
      // Update old owner to admin
      this.prisma.membership.update({
        where: {
          orgId_userId: { orgId, userId: currentOwnerId },
        },
        data: { role: MembershipRole.ADMIN },
      }),
      // Update new owner role
      this.prisma.membership.update({
        where: {
          orgId_userId: { orgId, userId: newOwnerId },
        },
        data: { role: MembershipRole.OWNER },
      }),
    ]);

    return this.findById(orgId);
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 50);
  }
}
