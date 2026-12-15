-- Client module: client status (active / inactive) and an index for the client_addresses -> clients foreign key.
-- IF NOT EXISTS: databases previously managed by ddl-auto=update already have these objects.
ALTER TABLE clients ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
CREATE INDEX IF NOT EXISTS idx_client_addresses_client_id ON client_addresses (client_id);
