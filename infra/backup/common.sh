# Shared by backup.sh and restore.sh (sourced, not run).
: "${PGHOST:?}" "${PGUSER:?}" "${PGPASSWORD:?}" "${PGDATABASE:?}"
: "${S3_ENDPOINT:?}" "${S3_BUCKET:?}" "${S3_ACCESS_KEY:?}" "${S3_SECRET_KEY:?}" "${BACKUP_PASSPHRASE:?}"
PREFIX="${BACKUP_PREFIX:-backups/}"

# Destination of the backups: another provider when configured, all or nothing.
if [ -n "${BACKUP_S3_ENDPOINT:-}" ]; then
  : "${BACKUP_S3_BUCKET:?}" "${BACKUP_S3_ACCESS_KEY:?}" "${BACKUP_S3_SECRET_KEY:?}"
  DST_ENDPOINT="$BACKUP_S3_ENDPOINT" DST_BUCKET="$BACKUP_S3_BUCKET" DST_KEY="$BACKUP_S3_ACCESS_KEY"
  DST_SECRET="$BACKUP_S3_SECRET_KEY" DST_REGION="${BACKUP_S3_REGION:-us-east-1}"
else
  DST_ENDPOINT="$S3_ENDPOINT" DST_BUCKET="$S3_BUCKET" DST_KEY="$S3_ACCESS_KEY"
  DST_SECRET="$S3_SECRET_KEY" DST_REGION="${S3_REGION:-us-east-1}"
fi

# Non-AWS S3 implementations reject the newer default checksum headers.
export AWS_REQUEST_CHECKSUM_CALCULATION=when_required AWS_RESPONSE_CHECKSUM_VALIDATION=when_required
src() { AWS_ACCESS_KEY_ID="$S3_ACCESS_KEY" AWS_SECRET_ACCESS_KEY="$S3_SECRET_KEY" AWS_DEFAULT_REGION="${S3_REGION:-us-east-1}" aws --endpoint-url "$S3_ENDPOINT" "$@"; }
dst() { AWS_ACCESS_KEY_ID="$DST_KEY" AWS_SECRET_ACCESS_KEY="$DST_SECRET" AWS_DEFAULT_REGION="$DST_REGION" aws --endpoint-url "$DST_ENDPOINT" "$@"; }

encrypt() { openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass env:BACKUP_PASSPHRASE; }
decrypt() { openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:BACKUP_PASSPHRASE; }

list_backups() { # list_backups <regex>
  dst s3api list-objects-v2 --bucket "$DST_BUCKET" --prefix "$PREFIX" --query 'Contents[].Key' --output text | tr '\t' '\n' | { grep -E "$1" || true; }
}

# Exact number of rows of every table: "Table 12", sorted.
count_rows() { # count_rows <database>
  psql -d "$1" -v ON_ERROR_STOP=1 -At -F ' ' -c "SELECT table_name, (xpath('/row/n/text()', query_to_xml(format('SELECT count(*) AS n FROM %I.%I', table_schema, table_name), false, true, '')))[1]::text FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name COLLATE \"C\""
}
