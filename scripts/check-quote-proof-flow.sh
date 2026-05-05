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

ERROR_COUNT=0
WARNING_COUNT=0
FILTER="$(case_filter)"

echo "Quote -> Proof flow regression"
if [[ -n "$CASE_NO" ]]; then
  echo "Case: $CASE_NO"
else
  echo "Case: all local cases"
fi

mysql_list "case reached quote/proof phase but has no quote version" "
select c.case_no, c.status
from core_cases c
where c.status not in ('INQUIRY_DRAFT', 'WAITING_SPEC_INPUT', 'WAITING_ESTIMATE')
  $FILTER
  and not exists (
    select 1 from quote_versions v where v.case_id = c.case_id
  );
" "ERROR"

mysql_list "sample feedback exists but proof request is missing" "
select c.case_no, count(f.feedback_id) as sample_feedback_count
from core_cases c
join quote_customer_feedback f on f.case_id = c.case_id and f.decision = 'sample'
where 1 = 1
  $FILTER
  and not exists (
    select 1 from production_proof_requests r where r.case_id = c.case_id
  )
group by c.case_no;
" "ERROR"

mysql_list "proof request has non-enum status" "
select c.case_no, r.management_no, r.status
from production_proof_requests r
join core_cases c on c.case_id = r.case_id
where r.status not in (
  'PROOF_REQUEST_CREATED',
  'PLATEMAKING_IN_PROGRESS',
  'PROOF_SAMPLE_IN_PROGRESS',
  'PROOF_SAMPLE_SHIPPED',
  'PROOF_SAMPLE_RECEIVING',
  'CUSTOMER_PROOF_CONFIRMING',
  'REPROOF_REQUIRED',
  'PROOF_APPROVED',
  'WAITING_PLATE_RELEASE'
)
  $FILTER;
" "ERROR"

mysql_list "case status does not match latest proof round" "
select c.case_no, c.status as case_status, latest.status as latest_proof_status,
       case when latest.status = 'PROOF_APPROVED' then 'WAITING_PLATE_RELEASE' else latest.status end as expected_case_status
from core_cases c
join (
  select r.*
  from production_proof_requests r
  join (
    select case_id, max(round_no) as round_no
    from production_proof_requests
    group by case_id
  ) mx on mx.case_id = r.case_id and mx.round_no = r.round_no
) latest on latest.case_id = c.case_id
where c.status <> case when latest.status = 'PROOF_APPROVED' then 'WAITING_PLATE_RELEASE' else latest.status end
  $FILTER;
" "ERROR"

mysql_list "proof is in factory phase but factory share record is missing" "
select c.case_no, r.management_no, coalesce(h.factory_share_status, 'NULL') as factory_share_status
from production_proof_requests r
join core_cases c on c.case_id = r.case_id
left join production_proof_handoffs h on h.proof_request_id = r.proof_request_id
where r.status = 'PROOF_SAMPLE_IN_PROGRESS'
  and coalesce(h.factory_share_status, '') <> '工場共有済み'
  $FILTER;
" "ERROR"

mysql_list "factory shipped to sales but sales stock movement is missing" "
select c.case_no, r.management_no, count(s.shipment_id) as sales_shipments
from production_proof_requests r
join core_cases c on c.case_id = r.case_id
join production_proof_sample_shipments s on s.proof_request_id = r.proof_request_id and s.destination_type = 'SALES'
where 1 = 1
  $FILTER
  and not exists (
    select 1
    from production_proof_sample_stock_movements m
    where m.proof_request_id = r.proof_request_id
  )
group by c.case_no, r.management_no;
" "WARNING"

mysql_list "remake feedback exists but next round did not copy remake items" "
select c.case_no, r.management_no, count(f.feedback_item_id) as remake_items
from production_proof_requests r
join core_cases c on c.case_id = r.case_id
join production_proof_sample_feedback_items f on f.proof_request_id = r.proof_request_id and f.decision = 'REMAKE'
where 1 = 1
  $FILTER
  and not exists (
    select 1
    from production_proof_sample_items next_item
    join production_proof_sample_items source_item on source_item.sample_item_id = next_item.source_sample_item_id
    where source_item.proof_request_id = r.proof_request_id
      and next_item.case_id = r.case_id
  )
group by c.case_no, r.management_no;
" "ERROR"

mysql_list "dropdown option contains suspicious mojibake text" "
select dropdown_option_id, category_key, option_code, option_label
from platform_dropdown_options
where concat_ws(' ', coalesce(main_menu_label,''), coalesce(sub_menu_label,''), coalesce(page_label,''), coalesce(field_label,''), coalesce(option_label,''), coalesce(remark,'')) collate utf8mb4_bin like '%�%'
   or concat_ws(' ', coalesce(main_menu_label,''), coalesce(sub_menu_label,''), coalesce(page_label,''), coalesce(field_label,''), coalesce(option_label,''), coalesce(remark,'')) collate utf8mb4_bin like '%??%'
   or concat_ws(' ', coalesce(main_menu_label,''), coalesce(sub_menu_label,''), coalesce(page_label,''), coalesce(field_label,''), coalesce(option_label,''), coalesce(remark,'')) collate utf8mb4_bin like '%æ%'
   or concat_ws(' ', coalesce(main_menu_label,''), coalesce(sub_menu_label,''), coalesce(page_label,''), coalesce(field_label,''), coalesce(option_label,''), coalesce(remark,'')) collate utf8mb4_bin like '%ã.%'
   or concat_ws(' ', coalesce(main_menu_label,''), coalesce(sub_menu_label,''), coalesce(page_label,''), coalesce(field_label,''), coalesce(option_label,''), coalesce(remark,'')) collate utf8mb4_bin like '%è%'
   or concat_ws(' ', coalesce(main_menu_label,''), coalesce(sub_menu_label,''), coalesce(page_label,''), coalesce(field_label,''), coalesce(option_label,''), coalesce(remark,'')) collate utf8mb4_bin like '%ç%'
   or concat_ws(' ', coalesce(main_menu_label,''), coalesce(sub_menu_label,''), coalesce(page_label,''), coalesce(field_label,''), coalesce(option_label,''), coalesce(remark,'')) collate utf8mb4_bin like '%å%';
" "ERROR"

echo
echo "Result: errors=$ERROR_COUNT warnings=$WARNING_COUNT"

if [[ "$ERROR_COUNT" -gt 0 ]]; then
  exit 1
fi
