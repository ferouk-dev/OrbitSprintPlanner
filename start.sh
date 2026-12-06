#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

command -v java >/dev/null 2>&1 || { echo "Java 17+ is required."; exit 1; }
command -v mvn >/dev/null 2>&1 || { echo "Apache Maven is required."; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "Node.js/npm is required."; exit 1; }
command -v node >/dev/null 2>&1 || { echo "Node.js 18+ is required for the API readiness check."; exit 1; }

if [ ! -d frontend/node_modules ]; then
  (cd frontend && npm install)
fi

echo "Starting the Java API on port 8787..."
mvn -f backend/pom.xml spring-boot:run &
BACKEND_PID=$!

cleanup() {
  kill "$BACKEND_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "Waiting for the Java API and SQLite database to become ready..."
API_READY=0
for _ in $(seq 1 60); do
  if node --input-type=module -e "try { const r = await fetch('http://127.0.0.1:8787/api/health'); process.exit(r.ok ? 0 : 1) } catch { process.exit(1) }" >/dev/null 2>&1; then
    API_READY=1
    break
  fi
  sleep 2
done

if [ "$API_READY" -ne 1 ]; then
  echo "ERROR: The Java API did not become ready within 2 minutes."
  echo "Check the Maven/Spring Boot error shown above. The frontend was not started."
  exit 1
fi

echo "Java API is ready. Starting the React frontend..."
(cd frontend && npm run dev)
