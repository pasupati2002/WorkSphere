CREATE UNIQUE INDEX IF NOT EXISTS idx_tasks_organization_id_id
ON tasks (organization_id, id);

CREATE TABLE IF NOT EXISTS task_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    task_id UUID NOT NULL,
    uploaded_by UUID NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    storage_key VARCHAR(255) NOT NULL UNIQUE,
    mime_type VARCHAR(127) NOT NULL,
    size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_task_attachments_task
        FOREIGN KEY (organization_id, task_id)
        REFERENCES tasks (organization_id, id)
        ON DELETE CASCADE,
    CONSTRAINT fk_task_attachments_uploader
        FOREIGN KEY (organization_id, uploaded_by)
        REFERENCES users (organization_id, id)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_task_attachments_task
ON task_attachments (organization_id, task_id, created_at DESC);