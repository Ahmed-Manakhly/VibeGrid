#!/usr/bin/env bash
# ==============================================================================
# VibeGrid — Local / Dev Post-Deploy Cache Warmer
# Warms Next.js SSR pages, DB queries, and local health endpoints on port 3000
# Strictly unauthenticated / public routes only (no protected routes)
# ==============================================================================

set -eo pipefail

BASE_URL="${1:-http://localhost:3000}"
BASE_URL="${BASE_URL%/}"

echo "============================================================"
echo "🔥 VibeGrid Local/Dev Cache Warmer: ${BASE_URL}"
echo "============================================================"

USER_AGENT_DEV="Mozilla/5.0 (compatible; VibeGridDev/1.0; LocalWarmup)"

TOTAL=0
PASSED=0
FAILED=0

warm() {
  local url="$1"
  local label="$2"

  local start_ms
  start_ms=$(date +%s%N)
  
  local http_code
  http_code=$(curl -s -o /dev/null -w "%{http_code}" -H "User-Agent: ${USER_AGENT_DEV}" "${url}" || echo "000")
  
  local end_ms
  end_ms=$(date +%s%N)
  local duration_ms=$(( (end_ms - start_ms) / 1000000 ))

  TOTAL=$((TOTAL + 1))
  if [[ "$http_code" =~ ^(200|301|302|304)$ ]]; then
    PASSED=$((PASSED + 1))
    printf "  ✅ [%-3s] %-45s (%4sms)\n" "${http_code}" "${label}" "${duration_ms}"
  else
    FAILED=$((FAILED + 1))
    printf "  ❌ [%-3s] %-45s (%4sms) — %s\n" "${http_code}" "${label}" "${duration_ms}" "${url}"
  fi
}

echo ""
echo "--- 1. Public SSR Landing & Auth Routes (Pure Public Only) ---"
warm "${BASE_URL}/" "Home Feed (/)"
warm "${BASE_URL}/explore" "Explore Tech Discussions (/explore)"
warm "${BASE_URL}/communities" "Builder Communities (/communities)"
warm "${BASE_URL}/login" "Login Gateway (/login)"
warm "${BASE_URL}/register" "Registration Portal (/register)"
warm "${BASE_URL}/forgot-password" "Password Reset Recovery (/forgot-password)"
warm "${BASE_URL}/robots.txt" "Robots Policy (/robots.txt)"
warm "${BASE_URL}/manifest.json" "PWA Web App Manifest (/manifest.json)"
warm "${BASE_URL}/api/health" "BFF Health Endpoint (/api/health)"

echo ""
echo "--- 2. Testing Case Normalization Redirects ---"
warm "${BASE_URL}/ROBOTS.TXT" "Uppercase /ROBOTS.TXT"
warm "${BASE_URL}/Sitemap.xml" "Mixed-case /Sitemap.xml"

echo ""
echo "============================================================"
echo "🏁 Done: ${PASSED} / ${TOTAL} endpoints warmed successfully!"
if [[ ${FAILED} -gt 0 ]]; then
  echo "⚠️  Failed: ${FAILED} endpoints (check local container logs)"
fi
echo "============================================================"
