#!/bin/bash
# Full recovery exercise on a workstation: nothing of the production is touched.
#   1. backs up a database and its files to a separate storage, as the server does every night
#   2. starts a BLANK PostgreSQL and a BLANK file storage, and restores everything into them
#   3. starts the application on them: the consultant (password + 2FA code) and a client sign in, and the
#      client downloads a deliverable identical to the original
#
# Needs: Docker, and the data left by `pnpm e2e` (fictitious). Usage, from the repository root:
#   TEST_S3_ENDPOINT=http://localhost:9100 bash infra/backup/drill.sh
set -euo pipefail
export MSYS_NO_PATHCONV=1
SOURCE_S3_PORT="$(echo "${TEST_S3_ENDPOINT:-http://localhost:9100}" | sed 's/.*://')"
PG_IMAGE=postgres:16-alpine S3_IMAGE=bitnamilegacy/minio:latest
KEY=drill PASS="drill-$(openssl rand -hex 12)"
export BACKUP_PASSPHRASE="$(openssl rand -hex 24)"
cleanup() { docker rm -f manga-drill-db manga-drill-files manga-drill-offsite >/dev/null 2>&1 || true; }
trap cleanup EXIT
cleanup

s3() { docker run -d --name "$1" -p "127.0.0.1:$2:9000" -e MINIO_ROOT_USER=$KEY -e MINIO_ROOT_PASSWORD="$PASS" -e MINIO_DEFAULT_BUCKETS="$3" $S3_IMAGE >/dev/null; }
docker build -q -f infra/docker/backup.Dockerfile -t manga-backup:drill . >/dev/null
s3 manga-drill-offsite 9121 offsite
s3 manga-drill-files 9122 manga-restored
docker run -d --name manga-drill-db -p 127.0.0.1:5441:5432 -e POSTGRES_USER=manga -e POSTGRES_PASSWORD="$PASS" -e POSTGRES_DB=manga $PG_IMAGE >/dev/null
for port in 9121 9122; do until curl -fsS "http://localhost:$port/minio/health/live" >/dev/null 2>&1; do sleep 1; done; done
until docker exec manga-drill-db pg_isready -h 127.0.0.1 -U manga -d manga >/dev/null 2>&1; do sleep 1; done
sleep 3 # MinIO creates its buckets just after it answers

H=host.docker.internal
OFFSITE=(-e BACKUP_S3_ENDPOINT=http://$H:9121 -e BACKUP_S3_BUCKET=offsite -e BACKUP_S3_ACCESS_KEY=$KEY -e BACKUP_S3_SECRET_KEY="$PASS")
run() { docker run --rm --entrypoint "$1" "${OFFSITE[@]}" "${@:3}" manga-backup:drill ${2}; }
OLD=(-e PGHOST=$H -e PGPORT=5434 -e PGUSER=manga -e PGPASSWORD=manga_dev_password -e PGDATABASE=manga_e2e
  -e S3_ENDPOINT=http://$H:$SOURCE_S3_PORT -e S3_BUCKET=manga-test -e S3_ACCESS_KEY=manga -e S3_SECRET_KEY=manga_dev_password)
NEW=(-e PGHOST=$H -e PGPORT=5441 -e PGUSER=manga -e PGPASSWORD="$PASS" -e PGDATABASE=manga
  -e S3_ENDPOINT=http://$H:9122 -e S3_BUCKET=manga-restored -e S3_ACCESS_KEY=$KEY -e S3_SECRET_KEY="$PASS")

echo "== 1. Backup to a separate storage (with one 40-day-old copy that must disappear)"
aged="backups/manga-$(date -u -d '40 days ago' +%Y%m%dT%H%M%SZ).dump.enc"
run sh "" "${NEW[@]}" -e BACKUP_PASSPHRASE -e AGED="$aged" -i <<'IN' 2>/dev/null
. /usr/local/bin/common.sh; echo old | dst s3 cp - "s3://$DST_BUCKET/$AGED" --only-show-errors
IN
run backup.sh "" "${OLD[@]}" -e BACKUP_PASSPHRASE
echo "== 2. What the storage provider sees"
run sh "" "${NEW[@]}" -e BACKUP_PASSPHRASE -i <<'IN'
. /usr/local/bin/common.sh
for key in $(list_backups 'enc$'); do printf '%s starts with: ' "$key"; dst s3 cp "s3://$DST_BUCKET/$key" - --only-show-errors 2>/dev/null | head -c 8; echo; done
IN
echo "== 3. A wrong passphrase restores nothing"
if run restore.sh "latest --into-production" "${NEW[@]}" -e BACKUP_PASSPHRASE=wrong >/dev/null 2>&1; then echo "UNEXPECTED: accepted"; exit 1; else echo "refused"; fi
echo "== 4. Restore into the blank database and the blank storage"
run restore.sh "latest --into-production" "${NEW[@]}" -e BACKUP_PASSPHRASE
echo "== 5. The application on the restored data"
cd packages/db # where tsx is installed
E2E_DATABASE_URL="postgresql://manga:$PASS@localhost:5441/manga" TEST_S3_ENDPOINT=http://localhost:9122 TEST_S3_BUCKET=manga-restored \
  TEST_S3_ACCESS_KEY=$KEY TEST_S3_SECRET_KEY="$PASS" npx --no-install tsx ../../apps/web/e2e/support/restore-check.ts
