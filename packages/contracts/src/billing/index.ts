import { z } from 'zod';

// Plans
export const planSchema = z.enum(['free', 'basic', 'pro', 'enterprise']);
export type Plan = z.infer<typeof planSchema>;

export const planDetailsSchema = z.object({
  id: planSchema,
  name: z.string(),
  price: z.number(),
  interval: z.enum(['month', 'year']),
  features: z.array(z.string()),
  limits: z.object({
    members: z.number(),
    storage: z.number(), // GB
    apiCalls: z.number(), // per month
  }),
});

export type PlanDetails = z.infer<typeof planDetailsSchema>;

// Subscription
export const subscriptionStatusSchema = z.enum([
  'active',
  'canceled',
  'past_due',
  'trialing',
  'incomplete',
]);

export const subscriptionSchema = z.object({
  id: z.string(),
  orgId: z.string(),
  plan: planSchema,
  status: subscriptionStatusSchema,
  currentPeriodStart: z.string().datetime(),
  currentPeriodEnd: z.string().datetime(),
  cancelAtPeriodEnd: z.boolean(),
  createdAt: z.string().datetime(),
});

export type SubscriptionResponse = z.infer<typeof subscriptionSchema>;
export { subscriptionSchema as subscriptionResponseSchema };

// Create Checkout Session
export const createCheckoutSchema = z.object({
  plan: planSchema.exclude(['free']),
  interval: z.enum(['month', 'year']).default('month'),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
});

export type CreateCheckoutRequest = z.infer<typeof createCheckoutSchema>;

export const checkoutSessionSchema = z.object({
  url: z.string().url(),
  sessionId: z.string(),
});

export type CheckoutSessionResponse = z.infer<typeof checkoutSessionSchema>;
export { checkoutSessionSchema as checkoutSessionResponseSchema };

// Billing Portal
export const billingPortalSchema = z.object({
  returnUrl: z.string().url().optional(),
});

export type BillingPortalRequest = z.infer<typeof billingPortalSchema>;
export { billingPortalSchema as billingPortalRequestSchema };

export const billingPortalResponseSchema = z.object({
  url: z.string().url(),
});

export type BillingPortalResponse = z.infer<typeof billingPortalResponseSchema>;

// Invoice
export const invoiceSchema = z.object({
  id: z.string(),
  amount: z.number(),
  currency: z.string(),
  status: z.enum(['draft', 'open', 'paid', 'void', 'uncollectible']),
  invoiceUrl: z.string().url().nullable(),
  createdAt: z.string().datetime(),
});

export type InvoiceResponse = z.infer<typeof invoiceSchema>;
export { invoiceSchema as invoiceResponseSchema };

// Usage
export const usageMetricSchema = z.enum(['api_calls', 'storage', 'members']);

export const usageSchema = z.object({
  metric: usageMetricSchema,
  current: z.number(),
  limit: z.number(),
  percentage: z.number(),
});

export type UsageResponse = z.infer<typeof usageSchema>;
export { usageSchema as usageResponseSchema };
