# Runbook: Email Delivery Failing

## Overview
This runbook covers scenarios where emails (verification, password reset, invitations) are failing to be delivered.

## Symptoms
- Users not receiving verification emails
- Password reset emails not delivered
- Team invitations not received
- Email jobs stuck in failed queue
- BullMQ dashboard shows email queue errors

## Severity
**Medium** - Core functionality impacted but workarounds exist

## Impact Assessment
- **User registration**: New users can't verify emails
- **Password recovery**: Users locked out of accounts
- **Team invitations**: Can't add new team members
- **Notifications**: Users miss important updates

## Immediate Actions

### 1. Check Email Queue Status
```bash
# Via BullMQ Dashboard
# Visit: http://localhost:4000/admin/queues

# Or via Redis CLI
redis-cli -u $REDIS_URL LLEN bull:email:wait
redis-cli -u $REDIS_URL LLEN bull:email:failed
redis-cli -u $REDIS_URL LLEN bull:email:active
```

### 2. Check Worker Logs
```bash
# Check email processor logs
docker logs saas-worker --tail 200 | grep -i "email"

# Look for specific error messages
docker logs saas-worker --tail 200 | grep -i "smtp\|nodemailer\|error"
```

### 3. Verify SMTP Configuration
```bash
# Check environment variables
echo "Host: $SMTP_HOST"
echo "Port: $SMTP_PORT"
echo "User: $SMTP_USER"
echo "From: $EMAIL_FROM"

# Test SMTP connection manually
# Using telnet
telnet $SMTP_HOST $SMTP_PORT

# Using openssl for secure connections
openssl s_client -connect $SMTP_HOST:465
```

### 4. Common Causes & Fixes

#### SMTP Authentication Failed
```bash
# Verify credentials
# Check if password has special characters that need escaping
# Verify SMTP_USER and SMTP_PASS are correct
```

#### SMTP Connection Refused
```bash
# Check if SMTP port is accessible
nc -zv $SMTP_HOST $SMTP_PORT

# For cloud environments, ensure outbound SMTP is allowed
# Some cloud providers block port 25, use 587 or 465 instead
```

#### Rate Limited by Email Provider
- Check email provider dashboard for rate limits
- Implement backoff in email processor
- Consider dedicated IP or higher tier plan

#### Invalid From Address
- Verify EMAIL_FROM is a valid, verified sender
- Check SPF/DKIM records for domain

### 5. Test Email Delivery
```bash
# Using curl with a test SMTP service
curl --url "smtp://$SMTP_HOST:$SMTP_PORT" \
  --mail-from "$EMAIL_FROM" \
  --mail-rcpt "test@example.com" \
  --upload-file - <<EOF
From: $EMAIL_FROM
To: test@example.com
Subject: Test Email

This is a test email.
EOF
```

### 6. Retry Failed Jobs
```bash
# Via BullMQ Dashboard
# Click on failed jobs and use "Retry" button

# Or via Redis CLI (moves failed jobs back to waiting)
# WARNING: Use with caution in production
redis-cli -u $REDIS_URL LRANGE bull:email:failed 0 -1
```

### 7. Check Email Provider Status
- SendGrid: https://status.sendgrid.com
- Mailgun: https://status.mailgun.com
- Amazon SES: https://status.aws.amazon.com

## Email Provider Specific Issues

### SendGrid
```bash
# Check API key permissions
# Verify sender identity is verified
# Check suppression list for bounced addresses
```

### Amazon SES
```bash
# Verify sender email/domain in SES console
# Check if still in sandbox mode (can only send to verified emails)
# Review SES sending limits
```

### Local Development (MailHog)
```bash
# Check if MailHog is running
docker ps | grep mailhog

# Access MailHog UI
# http://localhost:8025

# Verify SMTP settings for local dev
# SMTP_HOST=localhost
# SMTP_PORT=1025
```

## Preventive Measures

1. **Email Monitoring**: Set up alerts for
   - High bounce rates
   - Failed job count in email queue
   - Delivery latency

2. **Retry Configuration**: Configure appropriate retries
   ```typescript
   {
     attempts: 3,
     backoff: {
       type: 'exponential',
       delay: 10000, // 10 seconds
     }
   }
   ```

3. **Email Verification**: Validate email addresses before sending
   - Check format
   - Check for disposable email domains
   - Consider email verification service

4. **Bounce Handling**: Process bounces and complaints
   - Remove invalid emails from database
   - Respect unsubscribe requests

5. **Multiple Providers**: Consider fallback email provider

## Workarounds

### Manual Email Verification
```sql
-- For urgent cases, manually verify user email
UPDATE users
SET email_verified_at = NOW()
WHERE email = 'user@example.com';
```

### Manual Password Reset
```bash
# Generate temporary password and send via alternative means
# Or admin can reset password directly
```

### Manual Invitation
```bash
# Share invitation link directly
# Format: https://app.example.com/invites/{token}/accept
```

## Escalation
- If email delivery fails for > 1 hour, contact email provider
- For widespread delivery issues, check provider status pages
- Consider switching to backup email provider

## Related
- [Worker Architecture](../architecture.md#worker)
- [Email Processor](../../apps/worker/src/processors/email.processor.ts)
