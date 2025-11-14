#!/bin/bash

# Script para testear localmente la actualización de cotización
# Uso: ./scripts/update_rate.sh

set -e

echo "🔍 Fetching USDT/BOB rate from Binance P2P..."

RESPONSE=$(curl -s -X POST 'https://p2p.binance.com/bapi/c2c/v2/friendly/c2c/adv/search' \
  -H 'Content-Type: application/json' \
  -d '{
    "asset": "USDT",
    "fiat": "BOB",
    "merchantCheck": false,
    "page": 1,
    "payTypes": ["BANK_TRANSFER"],
    "rows": 10,
    "tradeType": "BUY"
  }')

RATE=$(echo $RESPONSE | jq -r '.data[0].adv.price')

if ! [[ "$RATE" =~ ^[0-9]+\.?[0-9]*$ ]]; then
  echo "❌ Error: Invalid rate received: $RATE"
  exit 1
fi

echo "✅ Fetched rate: $RATE BOB/USDT"

# Si tienes las variables de entorno configuradas, actualiza Supabase
if [[ -n "$SUPABASE_URL" && -n "$SUPABASE_SERVICE_KEY" ]]; then
  echo "📤 Updating Supabase..."

  TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%S.000Z")

  curl -X POST "${SUPABASE_URL}/rest/v1/exchange_rates" \
    -H "apikey: ${SUPABASE_SERVICE_KEY}" \
    -H "Authorization: Bearer ${SUPABASE_SERVICE_KEY}" \
    -H "Content-Type: application/json" \
    -H "Prefer: resolution=merge-duplicates" \
    -d "{
      \"currency\": \"USDT\",
      \"rate_bob\": ${RATE},
      \"source\": \"binance_p2p\",
      \"updated_at\": \"${TIMESTAMP}\"
    }"

  echo ""
  echo "✅ Rate updated in Supabase"
else
  echo "⚠️  Supabase credentials not found. Set SUPABASE_URL and SUPABASE_SERVICE_KEY to update database."
fi