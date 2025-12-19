# Runbook: Database Down

## Overview
This runbook covers scenarios where the PostgreSQL database becomes unavailable or unresponsive.

## Symptoms
- API returns 500 errors for all database-dependent endpoints
- Health check `/ready` returns failure
- Error logs show "Connection refused" or "Connection timeout"
- Sentry alerts for PrismaClientKnownRequestError

## Severity
**Critical** - Complete service outage affecting all users

## Immediate Actions

### 1. Verify Database Status
```bash
# Check if PostgreSQL is running
docker ps | grep postgres

# Or for managed database, check cloud console status

# Test connection directly
psql $DATABASE_URL -c "SELECT 1;"
```

### 2. Check Database Logs
```bash
# Docker logs
docker logs saas-postgres --tail 100

# Or for system PostgreSQL
sudo journalctl -u postgresql --tail 100
```

### 3. Common Causes & Fixes

#### Connection Pool Exhausted
```bash
# Check active connections
psql $DATABASE_URL -c "SELECT count(*) FROM pg_stat_activity;"

# Kill idle connections (use with caution)
psql $DATABASE_URL -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'idle' AND query_start < now() - interval '1 hour';"
```

#### Disk Full
```bash
# Check disk space
df -h /var/lib/postgresql/data

# If disk is full, clear old WAL files (with caution)
# Or expand disk in cloud console
```

#### Out of Memory
```bash
# Check memory usage
free -m

# Restart PostgreSQL with more memory
docker-compose restart postgres
```

#### Connection String Issues
```bash
# Verify DATABASE_URL is correct
echo $DATABASE_URL

# Test connection with explicit parameters
psql -h localhost -U saas -d saas -c "SELECT 1;"
```

### 4. Restart Services
```bash
# Restart PostgreSQL
docker-compose restart postgres

# Once DB is healthy, restart API
docker-compose restart api

# Restart worker
docker-compose restart worker
```

### 5. Verify Recovery
```bash
# Check health endpoints
curl http://localhost:4000/api/v1/ready

# Check application logs
docker logs saas-api --tail 50
```

## Preventive Measures

1. **Monitoring**: Set up alerts for
   - Connection count > 80% of max_connections
   - Disk usage > 80%
   - Memory usage > 90%

2. **Regular Backups**: Ensure backup script runs successfully
   ```bash
   ./infra/scripts/backup-postgres.sh
   ```

3. **Connection Pooling**: Use PgBouncer or similar for connection pooling

4. **High Availability**: For production, consider
   - Read replicas
   - Automatic failover (e.g., Patroni)
   - Managed database with HA (AWS RDS, Cloud SQL)

## Escalation
- If unable to resolve within 15 minutes, escalate to infrastructure team
- Contact database vendor support if using managed service
- Keep stakeholders informed of estimated downtime

## Related
- [Local Development Setup](../local-dev.md)
- [Deployment Guide](../deploy-vps.md)
