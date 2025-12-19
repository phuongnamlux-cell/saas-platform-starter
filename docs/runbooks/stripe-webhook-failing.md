# Runbook: Stripe Webhook Failing

## Overview
This runbook covers scenarios where Stripe webhooks are failing to be processed, affecting billing and subscription management.

## Symptoms
- Stripe Dashboard shows webhook failures
- Subscriptions not updating after payment
- Checkout completions not reflected in app
- Email notifications not sent for billing events
- Sentry alerts for Stripe webhook errors

## Severity
**High** - Billing functionality impacted, but existing subscriptions continue to work

## Impact Assessment
- **New subscriptions**: Won't be activated until webhook succeeds
- **Subscription changes**: Plan upgrades/downgrades delayed
- **Payment failures**: May not be detected promptly
- **Revenue tracking**: May be inaccurate

## Immediate Actions

### 1. Check Stripe Dashboard
1. Go to [Stripe Dashboard > Developers > Webhooks](https://dashboard.stripe.com/webhooks)
2. Check the webhook endpoint status
3. View recent failed deliveries and error messages

### 2. Verify Endpoint Configuration
```bash
# Ensure webhook endpoint is accessible
curl -X POST https://your-api.com/api/v1/billing/webhook \
  -H "Content-Type: application/json" \
  -d '{"test": true}'
# Should return 400 (invalid signature) not 404 or 502
```

### 3. Check Webhook Secret
```bash
# Verify STRIPE_WEBHOOK_SECRET is set correctly
echo $STRIPE_WEBHOOK_SECRET

# Compare with Stripe Dashboard webhook signing secret
# Dashboard > Developers > Webhooks > [Your endpoint] > Signing secret
```

### 4. Check API Logs
```bash
# Look for webhook-related errors
docker logs saas-api --tail 200 | grep -i "webhook\|stripe"

# Check for signature verification failures
docker logs saas-api --tail 200 | grep -i "signature"
```

### 5. Common Causes & Fixes

#### Signature Verification Failed
```bash
# Verify webhook secret matches
# Common issues:
# - Extra whitespace in environment variable
# - Using test secret in production
# - Webhook endpoint URL mismatch
```

#### Endpoint Not Reachable
```bash
# Check if API is running
curl https://your-api.com/api/v1/health

# Check DNS resolution
dig your-api.com

# Verify firewall allows Stripe IPs
# Stripe webhook IPs: https://stripe.com/docs/ips
```

#### Request Timeout
- Ensure webhook handler completes within 30 seconds
- Move heavy processing to background jobs

#### Server Error (5xx)
```bash
# Check application logs for exceptions
docker logs saas-api --tail 200

# Common issues:
# - Database connection failures
# - Invalid payload handling
# - Missing subscription/customer records
```

### 6. Manual Retry from Stripe
1. Go to Stripe Dashboard > Webhooks > [Your endpoint]
2. Find the failed event
3. Click "Resend" to retry

### 7. Process Missed Events
For events that can't be retried:
```bash
# Use Stripe CLI to list recent events
stripe events list --limit 10

# Manually process important events
# Look for checkout.session.completed, customer.subscription.* events
```

## Stripe CLI Debugging
```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login to Stripe
stripe login

# Forward webhooks to local environment
stripe listen --forward-to localhost:4000/api/v1/billing/webhook

# Trigger test events
stripe trigger checkout.session.completed
```

## Preventive Measures

1. **Webhook Monitoring**: Set up alerts for webhook failures
   - Stripe Dashboard > Developers > Webhooks > Settings
   - Enable email notifications for failures

2. **Idempotency**: Ensure webhook handlers are idempotent
   ```typescript
   // Check if event already processed
   const existing = await prisma.stripeEvent.findUnique({
     where: { stripeEventId: event.id }
   });
   if (existing) return; // Already processed
   ```

3. **Retry Logic**: Stripe retries failed webhooks automatically
   - Up to 3 days of retries
   - Exponential backoff

4. **Logging**: Log all webhook events for debugging
   ```typescript
   logger.info({ eventType: event.type, eventId: event.id }, 'Processing webhook');
   ```

5. **Health Checks**: Include webhook endpoint in monitoring

## Event Priority
When processing backlog, prioritize:
1. `checkout.session.completed` - New subscriptions
2. `customer.subscription.deleted` - Cancellations
3. `invoice.payment_failed` - Failed payments
4. `customer.subscription.updated` - Plan changes

## Escalation
- If webhook failures continue > 30 minutes, escalate
- Check Stripe Status page: https://status.stripe.com
- Contact Stripe support for persistent issues

## Related
- [Billing Service](../apps/api/src/billing/)
- [Stripe Documentation](https://stripe.com/docs/webhooks)
