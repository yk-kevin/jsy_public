# Proof Receiving Effective Sample Defaults Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-04 user requested that the proof receiving/sorting page's `登记营业有效样品` section default-render all styles from system/factory data, default received effective quantity to factory shipment quantity, and default date to today while still allowing edits.

End Condition: The proof receiving page displays one editable effective-sample receiving row for every sample style, prefilled from factory shipments and today's date, and saving persists the rows as sales effective sample stock movements.

## Owner Prompt Log

- 2026-05-04: User requested `打样品接收/分拣` page `登记营业有效样品` defaults: all styles should be shown by system data from the factory page, sales received effective quantity should default to factory shipment quantity, date should default to today, and users can edit these values.
- 2026-05-04: User clarified `营业样品流水` only needs to record where sales distributed samples, namely internal departments and customers; the distribution module's date should also default to today.
- 2026-05-04: User clarified the customer in `样品分发 / 寄送` must be carried from the previous case/proof flow rather than typed, and quantity should support sending all remaining samples to the customer after internal distribution.

## Business Context

This belongs to the production domain proof flow:

```text
工厂生产・发货
  -> 工厂发给营业/客户
  -> 营业校正品受入
  -> 登记营业有效样品
  -> 样品分发 / 留样 / 寄送
  -> 客户反馈
```

## Business Rules

1. `登记营业有效样品` on `/proofs/:proofNo/receiving` is a multi-row input driven by current proof sample items.
2. Every sample style appears in the effective-sample receiving section, even if no factory-to-sales shipment exists yet.
3. The default effective received quantity for each row is the total quantity shipped from factory to sales for that style.
4. The default date for each row is today in local date format.
5. Users can edit sample style, reference shipment, quantity, date, operator, and remark before saving.
6. Saving writes one `SALES_EFFECTIVE_RECEIVE` stock movement per row with positive quantity. Rows with zero/empty quantity are skipped.
7. Existing stock movement history remains append-only; this iteration does not alter previous movements or introduce deletion/update of movement rows.
8. `营业样品流水` shows only sales distribution records to internal departments and customers.
9. The sales distribution form defaults date to today.
10. `营业留样` is not part of the current distribution entry surface.
11. When distribution type is `寄给客户`, the customer is populated from the proof/case customer and is not manually typed.
12. When distribution type is `寄给客户`, the user can choose to send all remaining available samples for the selected style; the quantity is then calculated from `营业可分配余量`.

## Scope In

- Frontend receiving page default rows for effective sample receiving.
- Batch save loop that creates sales effective sample stock movements per row.
- Frontend distribution form defaults and movement history filtering.
- Frontend customer-send auto customer and send-all-remaining quantity behavior.
- Documentation and verification.

## Scope Out

- Backend bulk endpoint.
- Updating or deleting existing sample stock movement rows.
- Automatic reconciliation of duplicate receiving entries.
- Customer-facing sample receipt confirmation.

## Acceptance Criteria

- Opening `/proofs/:proofNo/receiving` shows all sample styles in `登记营业有效样品`.
- Each row's default quantity equals that style's factory-to-sales shipment total.
- Each row's default date is today's date.
- Users can modify the quantity/date/remark/operator/reference shipment before saving.
- Saving creates effective-sample stock movements for rows with positive quantities and reloads the page data.
- `样品分发 / 寄送` defaults date to today.
- `营业样品流水` displays internal department and customer send records only.
- `寄给客户` uses the proof/case customer automatically.
- `寄给客户` can auto-fill quantity with the selected style's remaining available sample quantity.

## Open Questions

- Whether repeated saves should update existing receiving movements instead of appending new movements is unresolved; current behavior remains append-only.
