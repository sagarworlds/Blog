#!/usr/bin/env bash
set -euo pipefail

# Restores ModernBlogDb inside the running docker compose sqlserver container from a .bak file.
# Usage: ./scripts/restore-db.sh ./backups/ModernBlogDb_YYYYMMDD_HHMMSS.bak

BACKUP_PATH="${1:-}"
DB_NAME="${MSSQL_DATABASE:-ModernBlogDb}"

if [[ -z "${BACKUP_PATH}" || ! -f "${BACKUP_PATH}" ]]; then
  echo "Usage: $0 <path-to-backup.bak>" >&2
  exit 1
fi

if [[ -z "${MSSQL_SA_PASSWORD:-}" ]]; then
  echo "ERROR: MSSQL_SA_PASSWORD must be set in the environment." >&2
  exit 1
fi

BACKUP_FILE="$(basename "${BACKUP_PATH}")"
CONTAINER_PATH="/var/opt/mssql/backup/${BACKUP_FILE}"

echo "Copying ${BACKUP_PATH} into sqlserver container..."
docker compose exec -T sqlserver mkdir -p /var/opt/mssql/backup
docker compose cp "${BACKUP_PATH}" "sqlserver:${CONTAINER_PATH}"

echo "Restoring database [${DB_NAME}]..."
docker compose exec -T sqlserver /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "${MSSQL_SA_PASSWORD}" -C \
  -Q "ALTER DATABASE [${DB_NAME}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; RESTORE DATABASE [${DB_NAME}] FROM DISK = N'${CONTAINER_PATH}' WITH REPLACE, CHECKSUM; ALTER DATABASE [${DB_NAME}] SET MULTI_USER;"

docker compose exec -T sqlserver rm -f "${CONTAINER_PATH}"
echo "Restore completed for [${DB_NAME}]."
