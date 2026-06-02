CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  external_ids JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  integrations JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS group_members (
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (group_id, user_id)
);

CREATE TABLE IF NOT EXISTS group_children (
  parent_group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  child_group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  PRIMARY KEY (parent_group_id, child_group_id),
  CHECK (parent_group_id != child_group_id)
);

CREATE TABLE IF NOT EXISTS sync_state (
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  integration TEXT NOT NULL,
  last_synced_members JSONB,
  last_synced_at TIMESTAMPTZ,
  status TEXT,
  error TEXT,
  PRIMARY KEY (group_id, integration)
);
