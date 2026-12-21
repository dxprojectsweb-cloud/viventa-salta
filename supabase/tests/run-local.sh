#!/usr/bin/env bash
# Prueba el esquema, las migraciones y las politicas RLS en una base local
# DESECHABLE (nunca en Supabase). Requiere PostgreSQL 15 o superior con psql.
#
#   PGHOST=localhost PGUSER=postgres ./supabase/tests/run-local.sh [nombre_bd]
#
# Se crea (y se borra al empezar) la base "altora_test" o la indicada.
set -euo pipefail

DB="${1:-altora_test}"
HERE="$(cd "$(dirname "$0")" && pwd)"
SQL="$HERE/.."
PSQL=(psql -v ON_ERROR_STOP=1 -q -X)

"${PSQL[@]}" -d postgres -c "drop database if exists \"$DB\"" -c "create database \"$DB\""

echo "== 1. Entorno Supabase simulado + schema.sql"
"${PSQL[@]}" -d "$DB" -f "$HERE/local-stubs.sql"
"${PSQL[@]}" -d "$DB" -f "$SQL/schema.sql"

# schema.sql ya incluye license_leads y no necesita restore_sale_listings en una
# base nueva, por eso solo se aplican las migraciones posteriores. pg_cron no
# existe en una base local: se omite solo la linea CREATE EXTENSION.
apply() { sed '/create extension if not exists pg_cron/d' "$1" | "${PSQL[@]}" -d "$DB"; }

echo "== 2. Migraciones (hasta antes del endurecimiento)"
apply "$SQL/migrations/20261208110000_demo_account_expiry.sql"
apply "$SQL/migrations/20261215003646_event_property_types.sql"

echo "== 3. Funciones SECURITY DEFINER ANTES del endurecimiento"
"${PSQL[@]}" -d "$DB" -f "$HERE/exposure-report.sql" -P pager=off -x -A

echo "== 4. Migraciones de endurecimiento e indice"
apply "$SQL/migrations/20261215130000_harden_security_definer_functions.sql"
apply "$SQL/migrations/20261215130100_inquiries_listing_index.sql"
echo "-- repetir las migraciones debe ser inocuo (idempotencia)"
apply "$SQL/migrations/20261215003646_event_property_types.sql"
apply "$SQL/migrations/20261215130000_harden_security_definer_functions.sql"
apply "$SQL/migrations/20261215130100_inquiries_listing_index.sql"

echo "== 5. Funciones SECURITY DEFINER DESPUES del endurecimiento"
"${PSQL[@]}" -d "$DB" -f "$HERE/exposure-report.sql" -P pager=off -x -A

echo "== 6. Pruebas de flujo y RLS"
# -o /dev/null oculta las tablas vacias de cada SELECT; los avisos "ok - ..." salen por stderr.
"${PSQL[@]}" -d "$DB" -o /dev/null -f "$HERE/rls_flows.test.sql" 2>&1 | sed -E 's/^psql:[^ ]+ NOTICE:  ?//'
status=${PIPESTATUS[0]}
[[ "$status" -eq 0 ]] || exit "$status"

# Opcional: probar tambien las PROPUESTAS (supabase/proposals). Aplican solo a esta base descartable.
if [[ "${WITH_PROPOSALS:-0}" == "1" ]]; then
  echo "== 7. Propuestas (H1, M1, limites) aplicadas SOLO en la base local"
  for f in p1_h1_protect_reviews p2_m1_server_created_at p3_abuse_limits_and_bounds; do
    "${PSQL[@]}" -d "$DB" -f "$SQL/proposals/$f.sql"
  done
  echo "-- repetir las propuestas debe ser inocuo (idempotencia)"
  for f in p1_h1_protect_reviews p2_m1_server_created_at p3_abuse_limits_and_bounds; do
    "${PSQL[@]}" -d "$DB" -f "$SQL/proposals/$f.sql"
  done
  echo "== 8. Regresion: las pruebas base con las propuestas ya aplicadas"
  regression="$("${PSQL[@]}" -d "$DB" -o /dev/null -f "$HERE/rls_flows.test.sql" 2>&1 | sed -E 's/^psql:[^ ]+ NOTICE:  ?//' || true)"
  echo "$regression" | grep -cE "^ok - " | sed 's/^/pruebas ok: /'
  if echo "$regression" | grep -qE "FALLO|ERROR"; then echo "$regression" | grep -E "FALLO|ERROR"; exit 1; fi
  echo "== 9. Pruebas de las propuestas"
  "${PSQL[@]}" -d "$DB" -o /dev/null -f "$HERE/proposals.test.sql" 2>&1 | sed -E 's/^psql:[^ ]+ NOTICE:  ?//'
fi
