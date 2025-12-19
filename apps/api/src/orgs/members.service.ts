import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaClient, MembershipRole } from '@prisma/client';

@Injectable()
export class MembersService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Get all members of an organization
   */
  async findByOrg(orgId: string) {
    const members = await this.prisma.membership.findMany({
      where: {
        orgId,
        status: 'ACTIVE',
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
      orderBy: [
        { role: 'asc' }, // owner first, then admin, then member
        { createdAt: 'asc' },
      ],
    });

    return members;
  }

  /**
   * Get a single membership
   */
  async findOne(orgId: string, userId: string) {
    const membership = await this.prisma.membership.findUnique({
      where: {
        orgId_userId: { orgId, userId },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
    });

    if (!membership) {
      throw new NotFoundException('Member not found');
    }

    return membership;
  }

  /**
   * Update member role
   */
  async updateRole(
    orgId: string,
    targetUserId: string,
    newRole: 'admin' | 'member',
    actorRole: string
  ) {
    const membership = await this.findOne(orgId, targetUserId);

    // Cannot change owner's role
    if (membership.role === MembershipRole.OWNER) {
      throw new ForbiddenException('Cannot change owner role. Transfer ownership instead.');
    }

    // Only owner or admin can change roles
    if (actorRole !== 'owner' && actorRole !== 'admin') {
      throw new ForbiddenException('Insufficient permissions to change member role');
    }

    // Admins cannot promote to admin
    if (actorRole === 'admin' && newRole === 'admin') {
      throw new ForbiddenException('Only owners can promote members to admin');
    }

    const updated = await this.prisma.membership.update({
      where: { id: membership.id },
      data: {
        role: newRole === 'admin' ? MembershipRole.ADMIN : MembershipRole.MEMBER,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
    });

    return updated;
  }

  /**
   * Remove member from organization
   */
  async remove(
    orgId: string,
    targetUserId: string,
    actorUserId: string,
    actorRole: string
  ) {
    const membership = await this.findOne(orgId, targetUserId);

    // Cannot remove owner
    if (membership.role === MembershipRole.OWNER) {
      throw new ForbiddenException('Cannot remove organization owner');
    }

    // Self-removal is always allowed
    if (targetUserId === actorUserId) {
      await this.prisma.membership.update({
        where: { id: membership.id },
        data: { status: 'REMOVED' },
      });
      return;
    }

    // Only owner or admin can remove others
    if (actorRole !== 'owner' && actorRole !== 'admin') {
      throw new ForbiddenException('Insufficient permissions to remove member');
    }

    // Admins cannot remove other admins
    if (actorRole === 'admin' && membership.role === MembershipRole.ADMIN) {
      throw new ForbiddenException('Admins cannot remove other admins');
    }

    await this.prisma.membership.update({
      where: { id: membership.id },
      data: { status: 'REMOVED' },
    });
  }

  /**
   * Check if user is member of org
   */
  async isMember(orgId: string, userId: string): Promise<boolean> {
    const membership = await this.prisma.membership.findUnique({
      where: {
        orgId_userId: { orgId, userId },
      },
    });

    return !!membership && membership.status === 'ACTIVE';
  }

  /**
   * Get user's role in org
   */
  async getUserRole(orgId: string, userId: string): Promise<string | null> {
    const membership = await this.prisma.membership.findUnique({
      where: {
        orgId_userId: { orgId, userId },
      },
    });

    if (!membership || membership.status !== 'ACTIVE') {
      return null;
    }

    return membership.role.toLowerCase();
  }
}
