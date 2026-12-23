#!/usr/bin/env bash
set -euo pipefail

# Backs up ModernBlogDb from the running docker compose sqlserver container and prunes old backups.
# Usage: ./scripts/backup-db.sh [backup_dir] [retention_days]

BACKUP_DIR="${1:-./backups}"
RETENTION_DAYS="${2:-14}"
TIMESTAMP="$(date -u +%Y%m%d_%H%M%S)"
BACKUP_FILE="ModernBlogDb_${TIMESTAMP}.bak"
DB_NAME="${MSSQL_DATABASE:-ModernBlogDb}"

if [[ -z "${MSSQL_SA_PASSWORD:-}" ]]; then
  echo "ERROR: MSSQL_SA_PASSWORD must be set in the environment." >&2
  exit 1
fi

mkdir -p "${BACKUP_DIR}"

echo "Creating backup ${BACKUP_FILE}..."
docker compose exec -T sqlserver /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "${MSSQL_SA_PASSWORD}" -C \
  -Q "BACKUP DATABASE [${DB_NAME}] TO DISK = N'/var/opt/mssql/backup/${BACKUP_FILE}' WITH INIT, COMPRESSION, CHECKSUM;"

docker compose cp "sqlserver:/var/opt/mssql/backup/${BACKUP_FILE}" "${BACKUP_DIR}/${BACKUP_FILE}"
docker compose exec -T sqlserver rm -f "/var/opt/mssql/backup/${BACKUP_FILE}"

echo "Pruning backups older than ${RETENTION_DAYS} days in ${BACKUP_DIR}..."
find "${BACKUP_DIR}" -name "ModernBlogDb_*.bak" -type f -mtime "+${RETENTION_DAYS}" -delete

echo "Backup completed: ${BACKUP_DIR}/${BACKUP_FILE}"
