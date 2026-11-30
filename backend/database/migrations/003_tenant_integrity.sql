-- WorkSphere migration 003: Multi-tenant relationship integrity
-- The migration runner manages the transaction.
-- Do not add BEGIN or COMMIT to this file.

-- Required composite unique constraints.
ALTER TABLE users
ADD CONSTRAINT users_organization_id_id_key
UNIQUE (organization_id, id);

ALTER TABLE projects
ADD CONSTRAINT projects_organization_id_id_key
UNIQUE (organization_id, id);

ALTER TABLE tasks
ADD CONSTRAINT tasks_organization_id_id_key
UNIQUE (organization_id, id);


-- Projects: creator must belong to the same organization.
ALTER TABLE projects
ADD CONSTRAINT projects_creator_same_organization_fkey
FOREIGN KEY (organization_id, created_by)
REFERENCES users (organization_id, id);


-- Tasks: project and assignee must belong to the same organization.
ALTER TABLE tasks
ADD CONSTRAINT tasks_project_same_organization_fkey
FOREIGN KEY (organization_id, project_id)
REFERENCES projects (organization_id, id)
ON DELETE CASCADE;

ALTER TABLE tasks
ADD CONSTRAINT tasks_assignee_same_organization_fkey
FOREIGN KEY (organization_id, assigned_to)
REFERENCES users (organization_id, id);


-- Comments: task and author must belong to the same organization.
ALTER TABLE task_comments
ADD CONSTRAINT task_comments_task_same_organization_fkey
FOREIGN KEY (organization_id, task_id)
REFERENCES tasks (organization_id, id)
ON DELETE CASCADE;

ALTER TABLE task_comments
ADD CONSTRAINT task_comments_user_same_organization_fkey
FOREIGN KEY (organization_id, user_id)
REFERENCES users (organization_id, id);


-- Activity: task and actor must belong to the same organization.
ALTER TABLE task_activity
ADD CONSTRAINT task_activity_task_same_organization_fkey
FOREIGN KEY (organization_id, task_id)
REFERENCES tasks (organization_id, id);

ALTER TABLE task_activity
ADD CONSTRAINT task_activity_actor_same_organization_fkey
FOREIGN KEY (organization_id, actor_id)
REFERENCES users (organization_id, id);


-- Authentication sessions: session user must belong to the same organization.
ALTER TABLE auth_sessions
ADD CONSTRAINT auth_sessions_user_same_organization_fkey
FOREIGN KEY (organization_id, user_id)
REFERENCES users (organization_id, id);
