-- Client module: optional designer who introduced the client to the company.
-- Deleting the designer keeps the client and only clears the link (SET NULL), like offers.created_by in V3.
ALTER TABLE clients ADD COLUMN IF NOT EXISTS designer_id INTEGER;
ALTER TABLE clients
    ADD CONSTRAINT clients_designer_id_fkey
        FOREIGN KEY (designer_id) REFERENCES designers (designer_id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_clients_designer_id ON clients (designer_id);
