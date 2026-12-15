-- Accounts created by the owner get a temporary password that must be changed at the first login.
-- Existing accounts keep their passwords (FALSE). Username uniqueness is already enforced by users_username_key.
ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;
