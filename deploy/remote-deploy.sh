#!/usr/bin/env bash
set -euo pipefail

: "${IMAGE:?IMAGE env var is required}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_FILE="${SCRIPT_DIR}/compose.prod.yml"
ENV_FILE="${SCRIPT_DIR}/shared/.env"
STATE_DIR="${SCRIPT_DIR}/state"
STATE_FILE="${STATE_DIR}/current_image"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "Missing ${ENV_FILE}" >&2
  exit 1
fi

set -a
# shellcheck source=/dev/null
source "${ENV_FILE}"
set +a

: "${APP_PORT:?APP_PORT must be set in shared/.env}"

mkdir -p "${STATE_DIR}"

PREV_IMAGE=""
if [[ -f "${STATE_FILE}" ]]; then
  PREV_IMAGE="$(tr -d '[:space:]' < "${STATE_FILE}")"
fi

compose() {
  docker compose -f "${COMPOSE_FILE}" --env-file "${ENV_FILE}" "$@"
}

wait_healthy() {
  local attempts=30
  local url="http://127.0.0.1:${APP_PORT}/api/ready"
  for ((i = 1; i <= attempts; i++)); do
    if curl -fsS --max-time 3 "${url}" >/dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done
  return 1
}

rollback() {
  if [[ -n "${PREV_IMAGE}" && "${PREV_IMAGE}" != "${IMAGE}" ]]; then
    echo "Rolling back to ${PREV_IMAGE}" >&2
    IMAGE="${PREV_IMAGE}" compose up -d --wait || true
  fi
}

echo "Pulling ${IMAGE}"
IMAGE="${IMAGE}" compose pull

echo "Starting container with ${IMAGE}"
if ! IMAGE="${IMAGE}" compose up -d --wait; then
  echo "compose up failed; checking rollback" >&2
  rollback
  exit 1
fi

if ! wait_healthy; then
  echo "Readiness check failed on http://127.0.0.1:${APP_PORT}/api/ready" >&2
  rollback
  exit 1
fi

printf '%s\n' "${IMAGE}" > "${STATE_FILE}"

IMAGE_REPO="${IMAGE%:*}"
mapfile -t REPO_IMAGES < <(docker images --format '{{.Repository}}:{{.Tag}}' "${IMAGE_REPO}" | grep -v '<none>' || true)
for img in "${REPO_IMAGES[@]}"; do
  if [[ "${img}" != "${IMAGE}" && "${img}" != "${PREV_IMAGE}" ]]; then
    docker rmi "${img}" >/dev/null 2>&1 || true
  fi
done
docker image prune -f >/dev/null 2>&1 || true

echo "Deployed ${IMAGE} successfully"
curl -fsS "http://127.0.0.1:${APP_PORT}/api/ready"
echo
