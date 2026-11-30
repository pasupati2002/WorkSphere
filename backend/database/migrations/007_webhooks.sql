CREATE TABLE IF NOT EXISTS organization_webhooks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    endpoint_url TEXT NOT NULL,
    encrypted_secret TEXT NOT NULL,
    secret_iv VARCHAR(32) NOT NULL,
    secret_auth_tag VARCHAR(32) NOT NULL,
    subscribed_events TEXT[] NOT NULL DEFAULT ARRAY['task.created', 'task.updated', 'task.deleted']::TEXT[],
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_webhooks_creator
        FOREIGN KEY (organization_id, created_by)
        REFERENCES users(organization_id, id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_webhook_name
        CHECK (length(trim(name)) BETWEEN 1 AND 120),
    CONSTRAINT chk_webhook_url
        CHECK (endpoint_url LIKE 'https://%'),
    CONSTRAINT chk_webhook_events
        CHECK (cardinality(subscribed_events) > 0)
);

CREATE INDEX IF NOT EXISTS idx_organization_webhooks_active
ON organization_webhooks (organization_id, is_active);

CREATE TABLE IF NOT EXISTS webhook_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    webhook_id UUID NOT NULL REFERENCES organization_webhooks(id) ON DELETE CASCADE,
    event_id UUID NOT NULL,
    event_type VARCHAR(80) NOT NULL,
    attempt_number INTEGER NOT NULL DEFAULT 1 CHECK (attempt_number > 0),
    response_status INTEGER,
    response_body TEXT,
    error_message TEXT,
    delivered_at TIMESTAMPTZ,
    next_attempt_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_webhook_delivery_attempt
        UNIQUE (webhook_id, event_id, attempt_number)
);

CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_pending
ON webhook_deliveries (next_attempt_at, created_at)
WHERE delivered_at IS NULL;