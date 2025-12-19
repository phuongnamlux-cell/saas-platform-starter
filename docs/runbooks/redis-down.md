# Runbook: Redis Down

## Overview
This runbook covers scenarios where Redis becomes unavailable, affecting job queues, caching, and rate limiting.

## Symptoms
- Background jobs not processing (emails, webhooks not sent)
- Rate limiting stops working
- Health check `/ready` shows Redis failure
- Error logs show "Redis connection refused" or "ECONNREFUSED"
- BullMQ dashboard shows queues as unavailable

## Severity
**High** - Background processing stopped, but API may still function for direct requests

## Impact Assessment
- **Email delivery**: Verification emails, password resets delayed
- **Webhook delivery**: External integrations delayed
- **Rate limiting**: May allow more requests than intended
- **Session data**: If using Redis for sessions, users may be logged out

## Immediate Actions

### 1. Verify Redis Status
```bash
# Check if Redis is running
docker ps | grep redis

# Test connection
redis-cli -u $REDIS_URL ping
# Expected response: PONG

# Check Redis info
redis-cli -u $REDIS_URL info
```

### 2. Check Redis Logs
```bash
# Docker logs
docker logs saas-redis --tail 100

# Or for system Redis
sudo journalctl -u redis --tail 100
```

### 3. Common Causes & Fixes

#### Memory Exhausted
```bash
# Check Redis memory usage
redis-cli -u $REDIS_URL info memory

# If maxmemory reached, you can:
# 1. Increase maxmemory in redis.conf
# 2. Evict keys (if policy allows)
# 3. Clear specific queue data
redis-cli -u $REDIS_URL FLUSHDB  # WARNING: Clears all data in current DB
```

#### Connection Refused
```bash
# Check if port is open
nc -zv localhost 6379

# Verify Redis is bound to correct interface
# Check redis.conf: bind 0.0.0.0 or bind 127.0.0.1
```

#### Too Many Connections
```bash
# Check connected clients
redis-cli -u $REDIS_URL info clients

# Increase max clients if needed
redis-cli -u $REDIS_URL CONFIG SET maxclients 10000
```

#### Persistence Issues
```bash
# Check RDB/AOF status
redis-cli -u $REDIS_URL info persistence

# If RDB fails, check disk space
df -h /data
```

### 4. Restart Services
```bash
# Restart Redis
docker-compose restart redis

# Wait for Redis to be healthy
sleep 5

# Restart worker to reconnect
docker-compose restart worker

# Restart API if using Redis for rate limiting
docker-compose restart api
```

### 5. Verify Recovery
```bash
# Test Redis connection
redis-cli -u $REDIS_URL ping

# Check health endpoint
curl http://localhost:4000/api/v1/ready

# Verify jobs are processing
# Check BullMQ dashboard at /admin/queues
```

### 6. Monitor Queue Backlog
```bash
# Check queue lengths after recovery
redis-cli -u $REDIS_URL LLEN bull:email:wait
redis-cli -u $REDIS_URL LLEN bull:webhook:wait

# Jobs should start processing automatically
# Monitor for any failed jobs that need retry
```

## Preventive Measures

1. **Memory Monitoring**: Alert when memory usage > 80%
   ```bash
   redis-cli -u $REDIS_URL info memory | grep used_memory_human
   ```

2. **Persistence Configuration**: Ensure proper backup strategy
   - Enable AOF for durability
   - Regular RDB snapshots

3. **Connection Pool Configuration**: Set appropriate limits
   ```typescript
   // In BullMQ connection options
   connection: {
     maxRetriesPerRequest: 3,
     retryDelayOnFailover: 100,
   }
   ```

4. **Redis Sentinel/Cluster**: For high availability in production

5. **Managed Redis**: Consider Upstash, Redis Cloud, or ElastiCache for production

## Graceful Degradation
If Redis is critical, consider fallback behavior:
- API can still serve read operations from database
- Queue operations can be logged for manual retry
- Rate limiting can fallback to in-memory (per-instance)

## Escalation
- If unable to resolve within 10 minutes, check cloud provider status
- Contact infrastructure team for persistent issues
- Monitor job backlog after recovery for any data loss

## Related
- [Local Development Setup](../local-dev.md)
- [Worker Architecture](../architecture.md#worker)
