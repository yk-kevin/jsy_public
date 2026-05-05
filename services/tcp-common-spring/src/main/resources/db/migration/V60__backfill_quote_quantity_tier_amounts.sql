-- Historical quote version details read quote_quantity_tiers. Backfill those
-- prices from the latest saved quote draft lines and generated quote documents.

UPDATE quote_quantity_tiers tier
SET unit_price = (
      SELECT line.unit_price
      FROM quote_document_draft_lines line
      JOIN quote_document_drafts draft
        ON draft.quote_draft_id = line.quote_draft_id
      WHERE draft.quote_version_id = tier.quote_version_id
        AND line.quantity = tier.quantity
        AND line.enabled = TRUE
      ORDER BY draft.quote_draft_id DESC
      LIMIT 1
    ),
    amount = (
      SELECT line.amount
      FROM quote_document_draft_lines line
      JOIN quote_document_drafts draft
        ON draft.quote_draft_id = line.quote_draft_id
      WHERE draft.quote_version_id = tier.quote_version_id
        AND line.quantity = tier.quantity
        AND line.enabled = TRUE
      ORDER BY draft.quote_draft_id DESC
      LIMIT 1
    )
WHERE (unit_price = 0 OR amount = 0)
  AND EXISTS (
    SELECT 1
    FROM quote_document_draft_lines line
    JOIN quote_document_drafts draft
      ON draft.quote_draft_id = line.quote_draft_id
    WHERE draft.quote_version_id = tier.quote_version_id
      AND line.quantity = tier.quantity
      AND line.enabled = TRUE
  );

UPDATE quote_quantity_tiers tier
SET unit_price = (
      SELECT doc.unit_price
      FROM quote_documents doc
      WHERE doc.quote_version_id = tier.quote_version_id
        AND doc.quantity = tier.quantity
      ORDER BY doc.quote_document_id DESC
      LIMIT 1
    ),
    amount = (
      SELECT doc.total_amount
      FROM quote_documents doc
      WHERE doc.quote_version_id = tier.quote_version_id
        AND doc.quantity = tier.quantity
      ORDER BY doc.quote_document_id DESC
      LIMIT 1
    )
WHERE (unit_price = 0 OR amount = 0)
  AND EXISTS (
    SELECT 1
    FROM quote_documents doc
    WHERE doc.quote_version_id = tier.quote_version_id
      AND doc.quantity = tier.quantity
  );
