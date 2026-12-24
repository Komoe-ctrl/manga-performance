#!/bin/sh
# Daily encrypted backup of the database AND of the files, 30-day retention (spec, section 12).
#
# Required environment: PGHOST PGUSER PGPASSWORD PGDATABASE
#   S3_ENDPOINT S3_BUCKET S3_ACCESS_KEY S3_SECRET_KEY BACKUP_PASSPHRASE
# Optional: S3_REGION (us-east-1), BACKUP_PREFIX (backups/), BACKUP_RETENTION_DAYS (30)
# Where the copies go. Empty = the application's own storage, which is NOT enough when that storage
# lives on the same server: BACKUP_S3_ENDPOINT BACKUP_S3_BUCKET BACKUP_S3_ACCESS_KEY
#   BACKUP_S3_SECRET_KEY BACKUP_S3_REGION
#
# Everything is encrypted before it leaves the machine (AES-256-CBC, PBKDF2): the storage
# provider never sees clear data. Keep BACKUP_PASSPHRASE somewhere else than the server.
#
# Each run writes two objects with the same date:
#   manga-<date>.dump.enc   the database
#   manga-<date>.files.enc  the files, and the number of rows of each table to check a restore
set -eu
set -o pipefail 2>/dev/null || true
. "$(dirname "$0")/common.sh"

RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
name="${PREFIX}manga-${stamp}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

upload() { # upload <key> : encrypts stdin
  encrypt | dst s3 cp - "s3://${DST_BUCKET}/$1" --only-show-errors
  size="$(dst s3api head-object --bucket "$DST_BUCKET" --key "$1" --query ContentLength --output text)"
  [ "${size:-0}" -ge 100 ] || { echo "backup: FAILED, $1 is empty ($size bytes)" >&2; exit 1; }
  echo "backup: uploaded $1 ($size bytes)"
}

[ -n "${BACKUP_S3_ENDPOINT:-}" ] || echo "backup: WARNING, no BACKUP_S3_ENDPOINT: the copies stay with the application's storage" >&2

mkdir -p "$work/files"
count_rows "$PGDATABASE" > "$work/rows.txt"
pg_dump --format=custom --no-owner --no-privileges | upload "${name}.dump.enc"

src s3 sync "s3://${S3_BUCKET}" "$work/files" --exclude "${PREFIX}*" --only-show-errors
echo "backup: $(find "$work/files" -type f | wc -l) file(s) to save"
tar -C "$work" -cf - rows.txt files | upload "${name}.files.enc"

# Retention: names carry their UTC date, so they compare as plain strings.
cutoff="$(date -u -d "@$(( $(date +%s) - RETENTION_DAYS * 86400 ))" +%Y%m%dT%H%M%SZ)"
list_backups 'manga-[0-9]{8}T[0-9]{6}Z\.(dump|files)\.enc$' | while read -r old; do
  date_of="${old##*manga-}"; date_of="${date_of%%.*}"
  if [ "$date_of" \< "$cutoff" ]; then
    echo "backup: deleting expired $old"
    dst s3 rm "s3://${DST_BUCKET}/${old}" --only-show-errors
  fi
done
echo "backup: done"
