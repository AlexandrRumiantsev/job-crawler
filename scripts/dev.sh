#!/usr/bin/env bash
set -e

echo "=== job-crawler dev mode ==="

# 1. Start DB in Docker
echo "[1/3] Starting database..."
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d db
docker compose -f docker-compose.yml -f docker-compose.dev.yml ps

# Wait for DB to be ready
echo "Waiting for DB..."
until docker compose -f docker-compose.yml -f docker-compose.dev.yml exec db pg_isready -U job-crawler > /dev/null 2>&1; do
  sleep 1
done
echo "DB is ready."

# 2. Start Go API
echo ""
echo "[2/3] Starting Go API on :8081..."
cd go-service
DATABASE_URL="postgres://job-crawler:job-crawler@localhost:5432/job-crawler?sslmode=disable" API_PORT=8081 go run main.go &
GO_PID=$!
cd ..

# 3. Start Frontend
echo "[3/3] Starting frontend on :5173..."
cd frontend
npm install --silent 2>/dev/null
npm run dev &
FE_PID=$!
cd ..

echo ""
echo "=== Dev mode is running ==="
echo "  Frontend: http://localhost:5173"
echo "  Go API:   http://localhost:8081"
echo "  DB:       localhost:5432"
echo ""
echo "Press Ctrl+C to stop everything"

# Trap SIGINT to kill all children
cleanup() {
  echo ""
  echo "Stopping..."
  kill $GO_PID 2>/dev/null
  kill $FE_PID 2>/dev/null
  wait $GO_PID 2>/dev/null
  wait $FE_PID 2>/dev/null
  echo "Done."
}
trap cleanup INT TERM

wait
