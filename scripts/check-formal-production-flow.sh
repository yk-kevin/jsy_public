#!/usr/bin/env bash
set -euo pipefail

CASE_NO="${1:-}"
MYSQL_CONTAINER="${TCP_ERP_MYSQL_CONTAINER_NAME:-tcp-erp-mysql}"
MYSQL_DATABASE="${TCP_ERP_MYSQL_DATABASE:-tcp_erp}"
MYSQL_USER="${TCP_ERP_MYSQL_USER:-root}"
MYSQL_PASSWORD="${TCP_ERP_MYSQL_PASSWORD:-root}"

if ! docker ps --format '{{.Names}}' | grep -qx "$MYSQL_CONTAINER"; then
  echo "ERROR mysql container is not running: $MYSQL_CONTAINER" >&2
  exit 2
fi

case_filter() {
  if [[ -n "$CASE_NO" ]]; then
    printf " and c.case_no = '%s'" "${CASE_NO//\'/\'\'}"
  fi
}

mysql_query() {
  docker exec -e MYSQL_PWD="$MYSQL_PASSWORD" "$MYSQL_CONTAINER" mysql \
    -u"$MYSQL_USER" \
    --default-character-set=utf8mb4 \
    -N -B "$MYSQL_DATABASE" \
    -e "$1"
}

mysql_list() {
  local title="$1"
  local sql="$2"
  local severity="$3"
  local rows
  rows="$(mysql_query "$sql" || true)"
  if [[ -n "$rows" ]]; then
    echo
    echo "$severity $title"
    echo "$rows"
    if [[ "$severity" == "ERROR" ]]; then
      ERROR_COUNT=$((ERROR_COUNT + 1))
    else
      WARNING_COUNT=$((WARNING_COUNT + 1))
    fi
  fi
}

require_tables() {
  local missing=()
  local table
  for table in "$@"; do
    if [[ -z "$(mysql_query "select 1 from information_schema.tables where table_schema = database() and table_name = '$table' limit 1;")" ]]; then
      missing+=("$table")
    fi
  done
  if [[ "${#missing[@]}" -gt 0 ]]; then
    echo "ERROR local schema is not migrated for formal production flow." >&2
    printf 'Missing table: %s\n' "${missing[@]}" >&2
    exit 2
  fi
}

ERROR_COUNT=0
WARNING_COUNT=0
FILTER="$(case_filter)"

echo "Formal production flow regression"
if [[ -n "$CASE_NO" ]]; then
  echo "Case: $CASE_NO"
else
  echo "Case: all local cases"
fi

require_tables \
  core_cases \
  production_delivery_packages \
  production_sku_items \
  business_files \
  delivery_purchase_imports \
  delivery_purchase_order_confirmations \
  delivery_sales_imports

mysql_list "case in formal production phase has no current production delivery package" "
select c.case_no, c.status
from core_cases c
where c.status in (
  'WAITING_PLATE_RELEASE',
  'PLATE_RELEASED_BOM_LOCKED',
  'WAITING_PRODUCTION_ORDER',
  'PRODUCTION_INSTRUCTION_SENT',
  'PRODUCTION_IN_PROGRESS',
  'PRODUCTION_COMPLETED',
  'SHIPPED',
  'RECEIVED',
  'WAITING_PURCHASE_POSTING',
  'WAITING_FINAL_ESTIMATE',
  'FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK',
  'CUSTOMER_ORDER_NOT_RECEIVED',
  'SALES_DATA_NOT_IMPORTED',
  'POSTED',
  'COMPLETED'
)
  $FILTER
  and not exists (
    select 1
    from production_delivery_packages p
    where p.case_id = c.case_id and p.active_marker = 'CURRENT'
  );
" "ERROR"

mysql_list "current production delivery package is not unique per case" "
select c.case_no, count(p.production_delivery_package_id) as current_package_count
from core_cases c
join production_delivery_packages p on p.case_id = c.case_id and p.active_marker = 'CURRENT'
where 1 = 1
  $FILTER
group by c.case_no
having count(p.production_delivery_package_id) > 1;
" "ERROR"

mysql_list "package has no SKU initialized from latest approved proof" "
select c.case_no, p.production_delivery_package_id, p.source_proof_request_id
from production_delivery_packages p
join core_cases c on c.case_id = p.case_id
where p.active_marker = 'CURRENT'
  and p.source_proof_request_id is not null
  $FILTER
  and not exists (
    select 1
    from production_sku_items s
    where s.package_id = p.production_delivery_package_id
  );
" "ERROR"

mysql_list "factory notified package is missing required production files" "
select c.case_no, p.production_delivery_package_id
from production_delivery_packages p
join core_cases c on c.case_id = p.case_id
where p.package_status in ('FACTORY_NOTIFIED', 'PRODUCTION_IN_PROGRESS', 'PRODUCTION_COMPLETED', 'SHIPPED')
  $FILTER
  and (
    not exists (
      select 1 from business_files f
      where f.biz_type = 'production_delivery_package'
        and f.biz_id = cast(p.production_delivery_package_id as char)
        and f.file_type = 'specification'
    )
    or not exists (
      select 1 from business_files f
      where f.biz_type = 'production_delivery_package'
        and f.biz_id = cast(p.production_delivery_package_id as char)
        and f.file_type in ('factory_order', 'purchase_order')
    )
  );
" "ERROR"

mysql_list "purchase import is done before purchase order final confirmation" "
select c.case_no, i.import_status
from delivery_purchase_imports i
join core_cases c on c.case_id = i.case_id
where i.import_status = '取込済み'
  $FILTER
  and not exists (
    select 1
    from delivery_purchase_order_confirmations poc
    where poc.case_id = i.case_id and poc.status = 'CONFIRMED'
  );
" "ERROR"

mysql_list "sales import is done before backend generated export file exists" "
select c.case_no, s.import_status
from delivery_sales_imports s
join core_cases c on c.case_id = s.case_id
where s.import_status = '取込済み'
  $FILTER
  and not exists (
    select 1
    from business_files f
    where f.case_id = s.case_id
      and f.biz_type = 'sales_import'
      and f.file_type = 'sales_excel'
  );
" "ERROR"

echo
echo "Result: errors=$ERROR_COUNT warnings=$WARNING_COUNT"

if [[ "$ERROR_COUNT" -gt 0 ]]; then
  exit 1
fi
