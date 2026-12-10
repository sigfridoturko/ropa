#!/usr/bin/env bash
# Backup Ropa JSON DB + uploaded images.
# Usage: ./scripts/backup.sh [/path/to/projects/ropa]
set -euo pipefail
BASE="${1:-/home/ubuntu/projects/ropa}"
DATA="$BASE/data"
OUT="$DATA/backups"
TS="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$OUT"

[ -f "$DATA/ropa-db.json" ] && cp "$DATA/ropa-db.json" "$OUT/ropa-db-$TS.json"
[ -f "$DATA/ropa.sqlite" ] && cp "$DATA/ropa.sqlite" "$OUT/ropa-$TS.sqlite"

ls -1t "$OUT"/ropa-db-*.json 2>/dev/null | tail -n +31 | xargs -r rm -f
ls -1t "$OUT"/ropa-*.sqlite 2>/dev/null | tail -n +31 | xargs -r rm -f

if [ -d "$DATA/uploads" ]; then
  tar -czf "$OUT/uploads-$TS.tar.gz" -C "$DATA" uploads
  ls -1t "$OUT"/uploads-*.tar.gz 2>/dev/null | tail -n +8 | xargs -r rm -f
fi

echo "Backup OK -> $OUT"
