#!/usr/bin/env bash
# ==============================================================================
# VibeGrid — Production Post-Deploy Cache Warming & Crawl Defense
# Warms Next.js SSR pages, DB queries, and dynamic sitemap to eliminate cold-starts
# Strictly unauthenticated / public routes only (no protected routes)
# ==============================================================================

set -eo pipefail

BASE_URL="${1:-https://www.vibegrid.manakhly.tech}"
BASE_URL="${BASE_URL%/}"

echo "============================================================"
echo "🚀 VibeGrid Production Cache Warmer: ${BASE_URL}"
echo "============================================================"

USER_AGENT_GOOGLE="Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
USER_AGENT_WHATSAPP="WhatsApp/2.21.12.21 A"

TOTAL=0
PASSED=0
FAILED=0

warm_url() {
  local url="$1"
  local label="$2"
  local ua="${3:-$USER_AGENT_GOOGLE}"

  local start_ms
  start_ms=$(date +%s%N)
  
  local http_code
  http_code=$(curl -s -o /dev/null -w "%{http_code}" -H "User-Agent: ${ua}" "${url}" || echo "000")
  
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
echo "--- 1. Core Public Landing & Auth Routes (Pure Public Only) ---"
warm_url "${BASE_URL}/" "Home Feed (/)"
warm_url "${BASE_URL}/explore" "Explore Tech Discussions (/explore)"
warm_url "${BASE_URL}/communities" "Builder Communities (/communities)"
warm_url "${BASE_URL}/login" "Login Gateway (/login)"
warm_url "${BASE_URL}/register" "Registration Portal (/register)"
warm_url "${BASE_URL}/forgot-password" "Password Reset Recovery (/forgot-password)"
warm_url "${BASE_URL}/robots.txt" "Robots Policy (/robots.txt)"
warm_url "${BASE_URL}/sitemap.xml" "Dynamic XML Sitemap (/sitemap.xml)"
warm_url "${BASE_URL}/manifest.json" "PWA Web App Manifest (/manifest.json)"
warm_url "${BASE_URL}/api/health" "BFF Health Endpoint (/api/health)"

echo ""
echo "--- 2. Testing Case Normalization Redirects ---"
warm_url "${BASE_URL}/ROBOTS.TXT" "Uppercase /ROBOTS.TXT"
warm_url "${BASE_URL}/Sitemap.xml" "Mixed-case /Sitemap.xml"

echo ""
echo "--- 3. Pre-Warming Dynamic Public Entities from Sitemap ---"
SITEMAP_CONTENT=$(curl -s "${BASE_URL}/sitemap.xml" || true)

if echo "${SITEMAP_CONTENT}" | grep -q "<loc>"; then
  DYNAMIC_URLS=$(echo "${SITEMAP_CONTENT}" | grep -oPm25 "(?<=<loc>)[^<]+" | head -n 25 || true)
  for url in ${DYNAMIC_URLS}; do
    # Skip any protected paths if they appear in sitemap
    if [[ "$url" =~ /(settings|profile|bookmarks|messages|notifications|create-post) ]]; then
      continue
    fi
    path="${url#$BASE_URL}"
    warm_url "${url}" "Sitemap Dynamic: ${path:0:40}" "${USER_AGENT_WHATSAPP}"
  done
else
  echo "  (Sitemap returned empty or non-XML; skipped dynamic extraction)"
fi

echo ""
echo "============================================================"
echo "🏁 Done: ${PASSED} / ${TOTAL} endpoints warmed successfully!"
if [[ ${FAILED} -gt 0 ]]; then
  echo "⚠️  Failed: ${FAILED} endpoints (check production logs)"
fi
echo "============================================================"
