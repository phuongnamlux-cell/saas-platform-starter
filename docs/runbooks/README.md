# Runbooks

This directory contains operational runbooks for common incidents and issues.

## Available Runbooks

| Runbook | Severity | Description |
|---------|----------|-------------|
| [Database Down](./database-down.md) | Critical | PostgreSQL unavailable or unresponsive |
| [Redis Down](./redis-down.md) | High | Redis unavailable, affecting queues and caching |
| [Stripe Webhook Failing](./stripe-webhook-failing.md) | High | Stripe webhooks not processing |
| [Email Delivery Failing](./email-delivery-failing.md) | Medium | Email notifications not being delivered |

## Severity Levels

- **Critical**: Complete service outage, all users affected
- **High**: Major functionality impacted, significant user impact
- **Medium**: Partial functionality impacted, workarounds available
- **Low**: Minor issues, minimal user impact

## General Troubleshooting Steps

1. **Check health endpoints**
   ```bash
   curl http://localhost:4000/api/v1/health
   curl http://localhost:4000/api/v1/ready
   ```

2. **Check service logs**
   ```bash
   docker-compose logs --tail 100 api
   docker-compose logs --tail 100 worker
   docker-compose logs --tail 100 postgres
   docker-compose logs --tail 100 redis
   ```

3. **Check Sentry for errors**
   - Review error trends and new issues
   - Check for spike in error rate

4. **Verify environment**
   ```bash
   docker-compose ps
   docker stats
   ```

## Incident Response Process

1. **Acknowledge**: Confirm the incident is real
2. **Communicate**: Notify stakeholders if user-facing
3. **Investigate**: Follow relevant runbook
4. **Resolve**: Apply fix and verify
5. **Document**: Update runbook if needed

## Contact Information

- Infrastructure Team: infra@yourcompany.com
- On-call: [PagerDuty/Opsgenie link]
- Slack: #incidents

## Related Documentation

- [Architecture Overview](../architecture.md)
- [Local Development](../local-dev.md)
- [Deployment Guide](../deploy-vps.md)
