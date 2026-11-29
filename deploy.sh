#!/bin/bash

# VibeGrid UI Production Deploy Script (matching Millensys pattern)
set -e

if ! docker network ls | grep -q "vibegrid_net"; then
  echo "🌐 Creating docker network 'vibegrid_net'..."
  docker network create vibegrid_net
else
  echo "✅ Docker network 'vibegrid_net' already exists."
fi

echo "🚀 Starting VibeGrid BFF Production Deployment..."
MAX_RETRIES=3
RETRY_COUNT=0
SUCCESS=false

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
  if docker compose -f docker-compose.yml up -d --build; then
    SUCCESS=true
    break
  else
    echo "⚠️ Docker Compose failed. Retrying in 10 seconds... ($((RETRY_COUNT + 1))/$MAX_RETRIES)"
    RETRY_COUNT=$((RETRY_COUNT + 1))
    sleep 10
  fi
done

if [ "$SUCCESS" = false ]; then
  echo "❌ Docker Compose failed after $MAX_RETRIES attempts. Stopping deployment."
  exit 1
fi
echo "✅ VibeGrid BFF Production Deployment running! (container: vibegrid_bff)"

# Reload reverse proxy so Nginx refreshes the new container IP of vibegrid_bff
if docker ps --format '{{.Names}}' | grep -q "^vibegrid_reverse_proxy$"; then
  echo "🔄 Reloading vibegrid_reverse_proxy to refresh upstream IP..."
  docker exec vibegrid_reverse_proxy nginx -s reload || true
fi

# ─────────────────────────────────────────────────────────────────────
# Warm the frontend cache after every deployment
# Wait until Next.js BFF is actually ready before hitting it (Millensys Pattern)
# ─────────────────────────────────────────────────────────────────────
echo ""
echo "⏳ Waiting for Next.js BFF to be ready..."
HEALTH_URL="${NEXT_PUBLIC_APP_URL:-https://www.vibegrid.manakhly.tech}/api/health"
MAX_WAIT=60
WAITED=0
until curl -s -o /dev/null -w "%{http_code}" "$HEALTH_URL" | grep -q "200"; do
  if [ $WAITED -ge $MAX_WAIT ]; then
    echo "⚠️  Next.js BFF did not respond in ${MAX_WAIT}s — skipping cache warm"
    exit 0
  fi
  sleep 2
  WAITED=$((WAITED + 2))
done
echo "✅ Next.js BFF is ready (after ${WAITED}s)"

# Run the production cache warmer
bash ./scripts/warm-cache.sh "${NEXT_PUBLIC_APP_URL:-https://www.vibegrid.manakhly.tech}"
