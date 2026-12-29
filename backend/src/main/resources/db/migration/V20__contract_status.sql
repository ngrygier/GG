-- Moduł umów: statusy (enum ContractStatus) oraz umowa z oferty albo niezależna od niej (WF28, WF31).
-- Numer V20: V14-V19 są w otwartych PR-ach (#130, #134, #135, #136, #137, #139).

-- Umowa ma własnego klienta; dotychczasowe biorą go z projektu.
ALTER TABLE contracts ADD COLUMN client_id INTEGER;
UPDATE contracts c
SET client_id = p.client_id
FROM projects p
WHERE p.project_id = c.project_id;
ALTER TABLE contracts ALTER COLUMN client_id SET NOT NULL;
ALTER TABLE contracts ADD CONSTRAINT contracts_client_id_fkey FOREIGN KEY (client_id) REFERENCES clients (client_id);
CREATE INDEX idx_contracts_client_id ON contracts (client_id);

-- Oferta jest opcjonalna; z jednej oferty powstaje najwyżej jedna umowa.
ALTER TABLE contracts ADD COLUMN offer_id INTEGER;
ALTER TABLE contracts ADD CONSTRAINT contracts_offer_id_key UNIQUE (offer_id);
ALTER TABLE contracts ADD CONSTRAINT contracts_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES offers (offer_id);

-- Projekt można podpiąć później, a szkic nie ma jeszcze daty podpisania.
ALTER TABLE contracts ALTER COLUMN project_id DROP NOT NULL;
ALTER TABLE contracts ALTER COLUMN signed_date DROP NOT NULL;

-- Dotychczasowe umowy musiały mieć datę podpisania, więc nierozpoznane statusy -> SIGNED.
UPDATE contracts
SET status = CASE UPPER(TRIM(status))
                 WHEN 'DRAFT' THEN 'DRAFT'
                 WHEN 'NEW' THEN 'DRAFT'
                 WHEN 'SENT' THEN 'SENT'
                 ELSE 'SIGNED'
    END;

ALTER TABLE contracts ADD CONSTRAINT contracts_status_check CHECK (status IN ('DRAFT', 'SENT', 'SIGNED'));
ALTER TABLE contracts ADD CONSTRAINT contracts_signed_date_check
    CHECK (status <> 'SIGNED' OR signed_date IS NOT NULL);
