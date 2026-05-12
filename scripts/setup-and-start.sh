#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

echo "== Checking Node / npm =="
if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "Node.js is not installed or not on your PATH."
  echo "Install the LTS version (includes npm): https://nodejs.org/en/download"
  echo "Then close this terminal, open a new one, and run this script again."
  echo ""
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "Node is here ($(command -v node)) but npm was not found."
  echo "Reinstall Node LTS from https://nodejs.org/en/download"
  exit 1
fi

echo "node: $(node -v)"
echo "npm:  $(npm -v)"
echo ""

echo "== Freeing port 3000 (if in use) =="
if lsof -ti :3000 >/dev/null 2>&1; then
  lsof -ti :3000 | xargs kill -9
  echo "Stopped process on port 3000."
else
  echo "Port 3000 is free."
fi
echo ""

echo "== npm install =="
npm install
echo ""

echo "== npm start (build + production server on :3000) =="
npm start
