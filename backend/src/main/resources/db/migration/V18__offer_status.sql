-- Moduł ofert: status NEW nazywa się teraz DRAFT (szkic), a baza pilnuje listy statusów (enum OfferStatus).
-- Numer V18: V14-V17 są w otwartych PR-ach (#130, #134, #135) i na branchu czatu projektów.

-- NEW i nierozpoznane wartości -> DRAFT; pozostałe statusy bez zmian.
UPDATE offers
SET status = CASE UPPER(TRIM(status))
                 WHEN 'SENT' THEN 'SENT'
                 WHEN 'ACCEPTED' THEN 'ACCEPTED'
                 WHEN 'REJECTED' THEN 'REJECTED'
                 ELSE 'DRAFT'
    END;

ALTER TABLE offers ADD CONSTRAINT offers_status_check
    CHECK (status IN ('DRAFT', 'SENT', 'ACCEPTED', 'REJECTED'));
