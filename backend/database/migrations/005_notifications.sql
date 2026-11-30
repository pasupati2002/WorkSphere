-- Create persistent, tenant-scoped in-app notifications.

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_organization_id_id
ON users (organization_id, id);

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    recipient_id UUID NOT NULL,
    notification_type VARCHAR(80) NOT NULL,
    message TEXT NOT NULL,
    idempotency_key VARCHAR(200) NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_notifications_organization
        FOREIGN KEY (organization_id)
        REFERENCES organizations(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_notifications_recipient
        FOREIGN KEY (organization_id, recipient_id)
        REFERENCES users(organization_id, id)
        ON DELETE CASCADE,

    CONSTRAINT uq_notifications_idempotency
        UNIQUE (organization_id, idempotency_key),

    CONSTRAINT chk_notifications_message
        CHECK (length(trim(message)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_created
ON notifications (organization_id, recipient_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_unread
ON notifications (organization_id, recipient_id, created_at DESC)
WHERE read_at IS NULL;
