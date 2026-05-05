ALTER TABLE core_cases
  ADD COLUMN quote_status VARCHAR(40) NULL;

ALTER TABLE core_cases
  ADD COLUMN quote_round_no INT NULL;

CREATE INDEX idx_core_cases_quote_status ON core_cases (quote_status, quote_round_no);
