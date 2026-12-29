#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PORT="${PORT:-3000}"
LOG_FILE="/tmp/tnpsc-server.log"

if [ ! -d "$ROOT_DIR/dist" ] || [ ! -f "$ROOT_DIR/dist/index.html" ]; then
  echo "Building frontend bundle..."
  npm run build
fi

# Start backend in background only if port is not already healthy
if ! curl -sf "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then
  echo "Starting TNPSC AE EEE backend on port ${PORT}..."
  nohup node --env-file-if-exists=.env server/index.js >"$LOG_FILE" 2>&1 &
  for i in $(seq 1 25); do
    if curl -sf "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then
      break
    fi
    sleep 1
  done
fi

HEALTH="$(curl -sf "http://127.0.0.1:${PORT}/api/health" || echo 'unavailable')"
HAS_GS="$(command -v gs >/dev/null 2>&1 && echo 'ok' || echo 'missing')"
HAS_CONVERT="$(command -v convert >/dev/null 2>&1 && echo 'ok' || echo 'missing')"
HAS_IDENTIFY="$(command -v identify >/dev/null 2>&1 && echo 'ok' || echo 'missing')"

echo ""
echo "=== TNPSC AE EEE Codespace Backend ==="
echo "Health:   ${HEALTH}"
echo "Tools:    gs=${HAS_GS}  convert=${HAS_CONVERT}  identify=${HAS_IDENTIFY}"
echo "Logs:     ${LOG_FILE}"

if [ -n "${CODESPACE_NAME:-}" ]; then
  DOMAIN="${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
  URL="https://${CODESPACE_NAME}-${PORT}.${DOMAIN}"
  echo "App URL:  ${URL}"
  echo "Vercel VITE_API_BASE=${URL}/api"
  echo "(To call from Vercel, set port ${PORT} Visibility to Public in the Ports tab.)"
else
  echo "Local URL: http://127.0.0.1:${PORT}"
fi
echo "======================================"
