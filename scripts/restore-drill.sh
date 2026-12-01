#!/bin/sh
# The monthly restore drill (W5-10): the newest backup in the bucket, put into a throwaway copy of the
# service (its own container and volume; the real one isn't touched), which must start and hold its
# accounts. In /srv/classroomstack, once a month; note the date in the runbook (docs/admin-runbook.md):
#   BUCKET=canada-bucket:classroomstack-backups scripts/restore-drill.sh
# IMAGE defaults to the one the running service uses.
set -eu
: "${BUCKET:?Set BUCKET to the rclone remote and folder, such as canada-bucket:classroomstack-backups}"
if [ -n "${APP_DIR:-}" ]; then cd "$APP_DIR"; fi
IMAGE="${IMAGE:-$(docker inspect --format '{{.Config.Image}}' "$(docker compose ps -q classroomstack)")}"
PORT="${DRILL_PORT:-18788}"
NAME=classroomstack-drill
WORK="$(mktemp -d)"
cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; docker volume rm "$NAME-data" >/dev/null 2>&1 || true; rm -rf "$WORK"; }
trap cleanup EXIT
cleanup; mkdir -p "$WORK"

NEWEST="$(rclone lsf --dirs-only "$BUCKET" | grep '^classroomstack-backup-' | sort | tail -n 1)"
if [ -z "$NEWEST" ]; then echo "restore-drill: no backups in $BUCKET" >&2; exit 1; fi
rclone copy "$BUCKET/$NEWEST" "$WORK/backup"

# put it in the way Restore says: the database, and the files folder
docker volume create "$NAME-data" >/dev/null
docker run --rm -v "$NAME-data:/data" -v "$WORK/backup:/backup:ro" --user root --entrypoint sh "$IMAGE" -c \
  'cp /backup/classroomstack.sqlite /data/ && { [ ! -d /backup/files ] || cp -r /backup/files /data/files; } && chown -R node:node /data'
docker run -d --name "$NAME" -p "127.0.0.1:$PORT:8787" -v "$NAME-data:/data" -e AUTH_MODE=multi -e "BASE_URL=http://127.0.0.1:$PORT" "$IMAGE" >/dev/null

i=0
until curl -fsS "http://127.0.0.1:$PORT/health" >/dev/null 2>&1; do
  i=$((i + 1))
  if [ "$i" -ge 60 ]; then echo "restore-drill: the restored copy didn't start" >&2; docker logs "$NAME" 2>&1 | tail -n 20 >&2; exit 1; fi
  sleep 1
done
STATS="$(docker exec "$NAME" node server/src/admin.ts stats)"
echo "$STATS"
if ! echo "$STATS" | grep -Eq '"accounts": [1-9]'; then echo "restore-drill: the restored copy has no accounts" >&2; exit 1; fi
echo "restore-drill: PASS ($NEWEST restored, started and holds its accounts). Note today's date in the runbook."
