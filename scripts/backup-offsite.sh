#!/bin/sh
# The hosted service's nightly backup, off the server (W5-10). By cron, as root, in /srv/classroomstack
# (docs/admin-runbook.md, Backups):
#   BUCKET=canada-bucket:classroomstack-backups scripts/backup-offsite.sh
# 1. Tonight's backup, made inside the container: the database and the uploaded files.
# 2. Backups older than KEEP_DAYS (30) deleted there.
# 3. The container's backups copied to LOCAL_COPY (/srv/backups) in place of what was there, so what was
#    deleted inside is gone here too.
# 4. The bucket made the same as LOCAL_COPY: rclone sync deletes what's gone.
# So no backup stays anywhere longer than 30 days, as the privacy policy promises (O17). Any failed step
# stops it with an error, and cron emails root; it never syncs a copy that's missing tonight's backup.
set -eu
KEEP_DAYS="${KEEP_DAYS:-30}"
LOCAL_COPY="${LOCAL_COPY:-/srv/backups}"
: "${BUCKET:?Set BUCKET to the rclone remote and folder, such as canada-bucket:classroomstack-backups}"
if [ -n "${APP_DIR:-}" ]; then cd "$APP_DIR"; fi

docker compose exec -T classroomstack node server/src/admin.ts backup /data/backups
docker compose exec -T classroomstack node server/src/admin.ts prune-backups /data/backups "$KEEP_DAYS"

rm -rf "$LOCAL_COPY.new" "$LOCAL_COPY.old"
mkdir -p "$LOCAL_COPY.new"
docker compose cp classroomstack:/data/backups/. "$LOCAL_COPY.new/"
if ! ls "$LOCAL_COPY.new" | grep -q "^classroomstack-backup-$(date -u +%Y-%m-%d)T"; then
  echo "backup-offsite: tonight's backup isn't in the copy; the bucket is left as it was" >&2
  exit 1
fi
if [ -d "$LOCAL_COPY" ]; then mv "$LOCAL_COPY" "$LOCAL_COPY.old"; fi
mv "$LOCAL_COPY.new" "$LOCAL_COPY"
rm -rf "$LOCAL_COPY.old"

rclone sync "$LOCAL_COPY" "$BUCKET"
echo "backup-offsite: $(ls "$LOCAL_COPY" | wc -l | tr -d ' ') backups, here and in $BUCKET (each kept $KEEP_DAYS days)"
