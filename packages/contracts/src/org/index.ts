import { z } from 'zod';

// Create Org
export const createOrgSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z
    .string()
    .min(3)
    .max(50)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens')
    .optional(),
});

export type CreateOrgRequest = z.infer<typeof createOrgSchema>;

export const orgSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  ownerUserId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type OrgResponse = z.infer<typeof orgSchema>;
export { orgSchema as orgResponseSchema };

// Update Org
export const updateOrgSchema = z.object({
  name: z.string().min(1).max(100).optional(),
});

export type UpdateOrgRequest = z.infer<typeof updateOrgSchema>;

// Membership
export const membershipRoleSchema = z.enum(['owner', 'admin', 'member']);
export type MembershipRole = z.infer<typeof membershipRoleSchema>;

export const membershipSchema = z.object({
  id: z.string(),
  userId: z.string(),
  orgId: z.string(),
  role: membershipRoleSchema,
  user: z.object({
    id: z.string(),
    email: z.string(),
    name: z.string().nullable(),
  }),
  createdAt: z.string().datetime(),
});

export type MembershipResponse = z.infer<typeof membershipSchema>;
export { membershipSchema as membershipResponseSchema };

// Invite
export const inviteMemberSchema = z.object({
  email: z.string().email(),
  role: membershipRoleSchema.exclude(['owner']).default('member'),
});

export type InviteMemberRequest = z.infer<typeof inviteMemberSchema>;

export const inviteSchema = z.object({
  id: z.string(),
  email: z.string(),
  role: membershipRoleSchema,
  orgId: z.string(),
  orgName: z.string(),
  expiresAt: z.string().datetime(),
  createdAt: z.string().datetime(),
});

export type InviteResponse = z.infer<typeof inviteSchema>;
export { inviteSchema as inviteResponseSchema };

// Accept Invite
export const acceptInviteSchema = z.object({
  token: z.string(),
});

export type AcceptInviteRequest = z.infer<typeof acceptInviteSchema>;

// Update Member Role
export const updateMemberRoleSchema = z.object({
  role: membershipRoleSchema.exclude(['owner']),
});

export type UpdateMemberRoleRequest = z.infer<typeof updateMemberRoleSchema>;
