#!/usr/bin/env bash
# Checks a running stack: docker compose up --build, wait a minute, then run this.
set -euo pipefail

BASE="${API_BASE:-http://localhost:8000}"
USER_NAME="${DEMO_USER:-demo}"
PASSWORD="${DEMO_PASSWORD:-demo}"
failures=0

check() {
  local name="$1" expected="$2" actual="$3"
  if [[ "$actual" == "$expected" ]]; then
    echo "ok    $name"
  else
    echo "FAIL  $name: expected $expected, got $actual"
    failures=$((failures + 1))
  fi
}

status() { curl -s -o /dev/null -w '%{http_code}' "$@"; }

check "no token is refused" 401 "$(status "$BASE/api/assets")"
check "wrong password is refused" 401 "$(status -X POST "$BASE/api/auth/token" \
  -H 'Content-Type: application/json' -d '{"username":"demo","password":"wrong"}')"

TOKEN=$(curl -s -X POST "$BASE/api/auth/token" -H 'Content-Type: application/json' \
  -d "{\"username\":\"$USER_NAME\",\"password\":\"$PASSWORD\"}" |
  sed -n 's/.*"access_token":"\([^"]*\)".*/\1/p')
if [[ -z "$TOKEN" ]]; then
  echo "FAIL  login returned no token"
  exit 1
fi
echo "ok    login"

for path in /api/assets /api/alerts /api/energy-flow/live /api/system/health /api/digital-twin/forecasts; do
  check "GET $path" 200 "$(status -H "Authorization: Bearer $TOKEN" "$BASE$path")"
done

assets=$(curl -s -H "Authorization: Bearer $TOKEN" "$BASE/api/assets" | grep -o '"asset_id"' | wc -l | tr -d ' ')
check "five assets" 5 "$assets"

telemetry=$(status -H "Authorization: Bearer $TOKEN" "$BASE/api/assets/battery_bank_01/realtime")
check "battery telemetry arrives" 200 "$telemetry"

if [[ $failures -gt 0 ]]; then
  echo "$failures check(s) failed"
  exit 1
fi
echo "all checks passed"
