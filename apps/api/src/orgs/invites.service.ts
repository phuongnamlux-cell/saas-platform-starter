import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaClient, MembershipRole } from '@prisma/client';
import { randomBytes } from 'crypto';

@Injectable()
export class InvitesService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create an invite
   */
  async create(orgId: string, email: string, role: 'admin' | 'member' = 'member') {
    const normalizedEmail = email.toLowerCase();

    // Check if user is already a member
    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      const existingMembership = await this.prisma.membership.findUnique({
        where: {
          orgId_userId: { orgId, userId: existingUser.id },
        },
      });

      if (existingMembership && existingMembership.status === 'ACTIVE') {
        throw new ConflictException('User is already a member of this organization');
      }
    }

    // Check for existing pending invite
    const existingInvite = await this.prisma.invite.findFirst({
      where: {
        orgId,
        email: normalizedEmail,
        acceptedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (existingInvite) {
      throw new ConflictException('An invite for this email is already pending');
    }

    // Generate token
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const org = await this.prisma.org.findUnique({
      where: { id: orgId },
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    const invite = await this.prisma.invite.create({
      data: {
        orgId,
        email: normalizedEmail,
        role: role === 'admin' ? MembershipRole.ADMIN : MembershipRole.MEMBER,
        token,
        expiresAt,
      },
    });

    // TODO: Queue invite email
    // await this.emailQueue.add('invite-member', { inviteId: invite.id, orgName: org.name });

    return {
      id: invite.id,
      email: invite.email,
      role: invite.role.toLowerCase(),
      orgId: invite.orgId,
      orgName: org.name,
      expiresAt: invite.expiresAt,
      createdAt: invite.createdAt,
    };
  }

  /**
   * List pending invites for an organization
   */
  async findByOrg(orgId: string) {
    const org = await this.prisma.org.findUnique({
      where: { id: orgId },
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    const invites = await this.prisma.invite.findMany({
      where: {
        orgId,
        acceptedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    return invites.map((invite) => ({
      id: invite.id,
      email: invite.email,
      role: invite.role.toLowerCase(),
      orgId: invite.orgId,
      orgName: org.name,
      expiresAt: invite.expiresAt,
      createdAt: invite.createdAt,
    }));
  }

  /**
   * Get invite by token
   */
  async findByToken(token: string) {
    const invite = await this.prisma.invite.findUnique({
      where: { token },
      include: { org: true },
    });

    if (!invite) {
      throw new NotFoundException('Invite not found');
    }

    if (invite.acceptedAt) {
      throw new BadRequestException('Invite has already been accepted');
    }

    if (invite.expiresAt < new Date()) {
      throw new BadRequestException('Invite has expired');
    }

    return {
      id: invite.id,
      email: invite.email,
      role: invite.role.toLowerCase(),
      orgId: invite.orgId,
      orgName: invite.org.name,
      expiresAt: invite.expiresAt,
      createdAt: invite.createdAt,
    };
  }

  /**
   * Accept an invite
   */
  async accept(token: string, userId: string) {
    const invite = await this.prisma.invite.findUnique({
      where: { token },
      include: { org: true },
    });

    if (!invite) {
      throw new NotFoundException('Invite not found');
    }

    if (invite.acceptedAt) {
      throw new BadRequestException('Invite has already been accepted');
    }

    if (invite.expiresAt < new Date()) {
      throw new BadRequestException('Invite has expired');
    }

    // Check if user is already a member
    const existingMembership = await this.prisma.membership.findUnique({
      where: {
        orgId_userId: { orgId: invite.orgId, userId },
      },
    });

    if (existingMembership && existingMembership.status === 'ACTIVE') {
      throw new ConflictException('You are already a member of this organization');
    }

    // Create or update membership and mark invite as accepted
    const [membership] = await this.prisma.$transaction([
      existingMembership
        ? this.prisma.membership.update({
            where: { id: existingMembership.id },
            data: {
              status: 'ACTIVE',
              role: invite.role,
            },
            include: {
              user: {
                select: { id: true, email: true, name: true },
              },
            },
          })
        : this.prisma.membership.create({
            data: {
              orgId: invite.orgId,
              userId,
              role: invite.role,
              status: 'ACTIVE',
            },
            include: {
              user: {
                select: { id: true, email: true, name: true },
              },
            },
          }),
      this.prisma.invite.update({
        where: { id: invite.id },
        data: { acceptedAt: new Date() },
      }),
    ]);

    return membership;
  }

  /**
   * Revoke an invite
   */
  async revoke(orgId: string, inviteId: string) {
    const invite = await this.prisma.invite.findFirst({
      where: {
        id: inviteId,
        orgId,
        acceptedAt: null,
      },
    });

    if (!invite) {
      throw new NotFoundException('Invite not found');
    }

    await this.prisma.invite.delete({
      where: { id: inviteId },
    });
  }
}
