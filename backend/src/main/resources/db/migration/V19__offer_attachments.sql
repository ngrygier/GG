-- Moduł ofert: załączniki do oferty - PDF i zdjęcia (#124). Treść pliku jest w bazie, więc backup obejmuje też pliki.
-- Numer V19: V14-V18 są w otwartych PR-ach (#130, #134, #135, #136, #137).

CREATE SEQUENCE offer_attachments_attachment_id_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE offer_attachments (
    attachment_id INTEGER NOT NULL DEFAULT nextval('offer_attachments_attachment_id_seq'),
    offer_id INTEGER NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(50) NOT NULL,
    file_size INTEGER NOT NULL,
    content BYTEA NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT offer_attachments_pkey PRIMARY KEY (attachment_id),
    -- Usunięcie oferty usuwa jej załączniki.
    CONSTRAINT offer_attachments_offer_id_fkey
        FOREIGN KEY (offer_id) REFERENCES offers (offer_id) ON DELETE CASCADE
);

CREATE INDEX idx_offer_attachments_offer_id ON offer_attachments (offer_id);
