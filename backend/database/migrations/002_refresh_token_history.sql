BEGIN;

CREATE TABLE IF NOT EXISTS auth_refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    session_id UUID NOT NULL
        REFERENCES auth_sessions(id) ON DELETE CASCADE,

    token_hash CHAR(64) NOT NULL UNIQUE,

    used_at TIMESTAMPTZ,

    expires_at TIMESTAMPTZ NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_auth_refresh_tokens_session
ON auth_refresh_tokens(session_id);

CREATE INDEX IF NOT EXISTS idx_auth_refresh_tokens_expiry
ON auth_refresh_tokens(expires_at);

COMMIT;
