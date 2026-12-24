#!/bin/sh
# Restores a backup made by backup.sh: the database, then the files.
#
#   restore.sh <object-key | latest> [--into-production]
#
# By default the dump is restored into a SCRATCH database (RESTORE_DATABASE, default
# "manga_restore"), created fresh, and the files are only decrypted and counted: use it to check
# a backup. `--into-production` restores over $PGDATABASE (drops and recreates its objects) and
# puts the files back in $S3_BUCKET: stop the web, worker and scraper first, see docs/runbook.md.
# On a new server, `--into-production` is the whole recovery.
#
# Environment: the same as backup.sh.
set -eu
set -o pipefail 2>/dev/null || true
. "$(dirname "$0")/common.sh"

target="${1:?usage: restore.sh <object-key|latest> [--into-production]}"
mode="${2:-scratch}"
started="$(date +%s)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

if [ "$target" = "latest" ]; then
  target="$(list_backups '\.dump\.enc$' | sort | tail -n 1)"
  [ -n "$target" ] || { echo "restore: no backup found" >&2; exit 1; }
fi
echo "restore: using $target"

if [ "$mode" = "--into-production" ]; then
  db="$PGDATABASE"
  echo "restore: RESTORING OVER $db"
else
  db="${RESTORE_DATABASE:-manga_restore}"
  psql -d postgres -q -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"$db\"" -c "CREATE DATABASE \"$db\""
fi

# A wrong passphrase makes openssl fail: the pipeline stops before touching anything else.
dst s3 cp "s3://${DST_BUCKET}/${target}" - --only-show-errors \
  | decrypt | pg_restore --no-owner --no-privileges --clean --if-exists --exit-on-error -d "$db"
echo "restore: database restored into $db"

files="${target%.dump.enc}.files.enc"
if [ -n "$(list_backups "$(basename "$files" | sed 's/\./\\./g')\$")" ]; then
  dst s3 cp "s3://${DST_BUCKET}/${files}" - --only-show-errors | decrypt | tar -C "$work" -xf -
  echo "restore: $(find "$work/files" -type f | wc -l) file(s) in the backup"
  if [ "$mode" = "--into-production" ]; then
    src s3 cp "$work/files" "s3://${S3_BUCKET}" --recursive --only-show-errors
    echo "restore: files put back in ${S3_BUCKET}"
  fi
  # Rows counted just before the dump, against what is really in the restored database.
  count_rows "$db" > "$work/restored.txt"
  if diff "$work/rows.txt" "$work/restored.txt" > "$work/diff.txt"; then
    echo "restore: CHECKED, $(wc -l < "$work/rows.txt") tables and $(awk '{n+=$2} END {print n}' "$work/rows.txt") rows identical"
  else
    echo "restore: DIFFERENT number of rows (< expected, > restored). Normal only for a table written during the backup:" >&2
    cat "$work/diff.txt" >&2
  fi
else
  echo "restore: no file archive with this backup (made before 24/12/2026)" >&2
  count_rows "$db"
fi
echo "restore: done in $(( $(date +%s) - started )) s"
