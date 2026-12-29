-- Moduł umów: załączniki do umowy w tej samej tabeli co załączniki do oferty (V19).
-- Załącznik należy do oferty albo do umowy.

ALTER TABLE offer_attachments ALTER COLUMN offer_id DROP NOT NULL;
ALTER TABLE offer_attachments ADD COLUMN contract_id INTEGER;
-- Usunięcie umowy usuwa jej załączniki.
ALTER TABLE offer_attachments ADD CONSTRAINT offer_attachments_contract_id_fkey
    FOREIGN KEY (contract_id) REFERENCES contracts (contract_id) ON DELETE CASCADE;
ALTER TABLE offer_attachments ADD CONSTRAINT offer_attachments_owner_check
    CHECK (num_nonnulls(offer_id, contract_id) = 1);
CREATE INDEX idx_offer_attachments_contract_id ON offer_attachments (contract_id);
