ALTER TABLE users
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE users
DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE users
ADD CONSTRAINT users_role_check
CHECK (role IN ('owner', 'admin', 'manager', 'member', 'auditor'));

CREATE INDEX IF NOT EXISTS idx_users_active_organization
ON users (organization_id, is_active);
