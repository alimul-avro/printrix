#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

echo "============================================================"
echo "  PRINTRIX // PRECISION LAB — COMPARE. CREATE. PRINT."
echo "  Local SQLite Server + Private Cloudflared Tunnel"
echo "============================================================"

if [ ! -d "node_modules" ]; then
  echo "[1/3] Installing npm dependencies..."
  npm install
fi

if [ ! -f "data/printrix.db" ]; then
  echo "[2/3] Seeding SQLite database..."
  npm run seed
fi

if [ ! -f "client/dist/index.html" ]; then
  echo "[3/3] Building responsive PRINTRIX frontend..."
  npm run build:client
fi

echo "Starting PRINTRIX on http://127.0.0.1:4000 with cloudflared tunnel..."
npm run tunnel
