# Proof Factory Design Materials And Supplied Materials Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-04 user reported that proof sample style files are mostly PNG/JPG, factory users need to view/download customer sample and prepress design files per style, the factory page label should not say return to proof request for factory users, factories need a return-to-prepress action, and factories need a temporary supplied-material request list on the factory production/shipping page.

End Condition: The proof request and factory production pages support image previews/downloads for style materials, factory users can view design materials from the factory page with correct wording, factories can return a proof round to prepress with a reason, and factories can maintain a per-proof supplied-material request list.

## Owner Prompt Log

- 2026-05-04: User clarified PNG/JPG are the likely format for customer sample and prepress design files, so images should be previewable. During `PROOF_SAMPLE_IN_PROGRESS`, factory users need to view/download each style's customer sample material and prepress design material. On the factory production/shipping page, the navigation button must read as viewing proof design materials for factory users, not returning to proof request. Factory users can ask prepress to redo by returning the proof to prepress. The factory page should temporarily host a supplied-material list with object name, quantity, detail, and checkbox items, allowing rows to be added as needed.
- 2026-05-04: Implemented authenticated file download/preview, factory proof design-material section, role-specific factory button label, return-to-prepress API/UI, and proof-level supplied-material rows.
- 2026-05-04: User requested the factory production/shipping page's `打样设计资料` section can be collapsed and expanded.
- 2026-05-04: User requested `支給資材` rows also capture a planned date range from one date to another date.
- 2026-05-04: User requested the factory production/shipping page also allow viewing and downloading the proof request sheet itself.
- 2026-05-04: User requested both `打样请求书` and `打样设计资料` on the factory page default collapsed; factory users expand them only when needed.
- 2026-05-04: User requested second-round/reproof factory production/shipping pages bring the first-round `支給資材` items forward by default.

## Business Context

This belongs to the production domain, specifically the proof request / sample production loop:

```text
打样请求草稿
  -> 送制版
  -> 制版补充样式资料
  -> 共享工厂
  -> 工厂查看样式资料、制作样品、登记发货
  -> 如资料不对，工厂退回制版
```

## Business Rules

1. Style-level customer sample files and prepress design files are first-class factory-facing proof materials.
2. PNG/JPG/JPEG/WEBP/GIF image files must render inline preview cards and still provide a download/open link.
3. Factory users in `PROOF_SAMPLE_IN_PROGRESS` must be able to open the proof request detail as a read-only design-material view and download the style files.
4. On `/proofs/:proofNo/factory`, the button to `/proofs/:proofNo` is labeled `查看打样设计资料` for factory users. For non-factory users it can remain a proof request navigation action.
5. Factory users can return the current proof round to prepress with a reason. Returning to prepress moves:
   - proof status: `PLATEMAKING_IN_PROGRESS`
   - case status: `PLATEMAKING_IN_PROGRESS`
   - handoff prepress status: returned/rework requested
   - handoff factory share status: not shared, so the factory cannot continue editing until prepress shares again
6. A supplied-material request list is stored per proof request for now. The owner of this list may later move to operations, but this iteration places editing on the factory production/shipping page.
7. Each supplied-material row has:
   - material/object name
   - quantity
   - planned date range
   - detail
   - checkbox flag
   - sort order
8. The factory production/shipping page must expose the proof request sheet as read-only structured fields and provide a direct download of the sheet contents from that page.
9. When a reproof/second-round proof request is created, its supplied-material list is initialized by copying the previous proof round's supplied-material rows. The copy belongs to the new proof round, so later edits on the second round do not change first-round history.

## Scope In

- Factory page visual wording and navigation adjustment.
- Factory page design-material cards for every style, showing customer sample files and prepress design files with image preview and download/open links.
- Backend endpoint for returning a proof round to prepress.
- Backend persistence and endpoints for proof supplied-material rows.
- Backend copy/backfill of supplied-material rows when creating or already holding reproof rounds.
- Frontend supplied-material list editor on `/proofs/:proofNo/factory`.
- Frontend proof-request-sheet viewer/download on `/proofs/:proofNo/factory`.
- API client type/method updates.

## Scope Out

- Full procurement workflow, operations assignment, purchase status, approval, vendor selection, or inventory receiving.
- Version-freezing of proof request shared packages.
- Deleting uploaded files.
- Customer-facing delivery or signing workflows.

## Acceptance Criteria

- A PNG/JPG style attachment appears as an inline preview in proof detail and factory pages, with a link usable for download/open.
- A factory user entering `/proofs/:proofNo/factory` can see each style's customer sample materials and prepress design materials.
- On factory role, the navigation button reads `查看打样设计资料`.
- Factory can click `退回制版`, enter a reason, and the proof returns to `PLATEMAKING_IN_PROGRESS`; factory editing becomes disabled until shared again.
- Factory can add multiple supplied-material rows with object name, quantity, detail, and checkbox flag, save them, and reload to see them persisted.
- On `/proofs/:proofNo/factory`, `打样设计资料` can be collapsed to reduce page height and expanded again without leaving the page.
- Each supplied-material row can store a planned date range and reload with the same from/to dates.
- On `/proofs/:proofNo/factory`, the proof request sheet appears as read-only field/value content and can be downloaded from the same page.
- On `/proofs/:proofNo/factory`, both `打样请求书` and `打样设计资料` start collapsed and can be expanded independently.
- On a second-round/reproof factory page, `支給資材` initially shows the rows from the previous round, including material/object name, quantity, planned date range, detail, checkbox flag, and sort order; editing the second-round rows does not mutate the previous round.

## Open Questions

- Whether supplied-material ownership will ultimately belong to factory or operations is unresolved. This iteration intentionally stores the list on the proof factory page as a temporary structured object.
