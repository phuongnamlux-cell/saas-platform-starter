#!/bin/bash

# PostgreSQL Backup Script
# Add to crontab: 0 2 * * * /path/to/backup-postgres.sh

set -euo pipefail

# Configuration
BACKUP_DIR="${BACKUP_DIR:-/backups/postgres}"
RETENTION_DAYS="${RETENTION_DAYS:-7}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/saas_backup_${TIMESTAMP}.sql.gz"

# Create backup directory if not exists
mkdir -p "${BACKUP_DIR}"

# Perform backup
echo "[$(date)] Starting PostgreSQL backup..."

if [ -n "${DATABASE_URL:-}" ]; then
    # Parse DATABASE_URL
    # Format: postgresql://user:password@host:port/database
    pg_dump "${DATABASE_URL}" | gzip > "${BACKUP_FILE}"
else
    # Use individual variables
    PGPASSWORD="${POSTGRES_PASSWORD}" pg_dump \
        -h "${POSTGRES_HOST:-localhost}" \
        -p "${POSTGRES_PORT:-5432}" \
        -U "${POSTGRES_USER:-saas}" \
        -d "${POSTGRES_DB:-saas}" \
        | gzip > "${BACKUP_FILE}"
fi

echo "[$(date)] Backup created: ${BACKUP_FILE}"

# Get file size
BACKUP_SIZE=$(ls -lh "${BACKUP_FILE}" | awk '{print $5}')
echo "[$(date)] Backup size: ${BACKUP_SIZE}"

# Remove old backups
echo "[$(date)] Removing backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -name "saas_backup_*.sql.gz" -mtime +${RETENTION_DAYS} -delete

# Count remaining backups
BACKUP_COUNT=$(ls -1 "${BACKUP_DIR}/saas_backup_"*.sql.gz 2>/dev/null | wc -l)
echo "[$(date)] Total backups: ${BACKUP_COUNT}"

echo "[$(date)] Backup completed successfully."
