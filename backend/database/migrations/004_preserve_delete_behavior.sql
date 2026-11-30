-- WorkSphere migration 004: Preserve existing ON DELETE behavior.
-- The migration runner manages the transaction.
-- Do not add BEGIN or COMMIT to this file.

-- Projects: preserve the project and clear only its creator.
ALTER TABLE projects
DROP CONSTRAINT projects_creator_same_organization_fkey;

ALTER TABLE projects
ADD CONSTRAINT projects_creator_same_organization_fkey
FOREIGN KEY (organization_id, created_by)
REFERENCES users (organization_id, id)
ON DELETE SET NULL (created_by);


-- Tasks: preserve the task and clear only its assignee.
ALTER TABLE tasks
DROP CONSTRAINT tasks_assignee_same_organization_fkey;

ALTER TABLE tasks
ADD CONSTRAINT tasks_assignee_same_organization_fkey
FOREIGN KEY (organization_id, assigned_to)
REFERENCES users (organization_id, id)
ON DELETE SET NULL (assigned_to);


-- Activity: preserve history and clear only the deleted actor.
ALTER TABLE task_activity
DROP CONSTRAINT task_activity_actor_same_organization_fkey;

ALTER TABLE task_activity
ADD CONSTRAINT task_activity_actor_same_organization_fkey
FOREIGN KEY (organization_id, actor_id)
REFERENCES users (organization_id, id)
ON DELETE SET NULL (actor_id);


-- Activity: preserve history and clear only the deleted task reference.
ALTER TABLE task_activity
DROP CONSTRAINT task_activity_task_same_organization_fkey;

ALTER TABLE task_activity
ADD CONSTRAINT task_activity_task_same_organization_fkey
FOREIGN KEY (organization_id, task_id)
REFERENCES tasks (organization_id, id)
ON DELETE SET NULL (task_id);


-- Comments: deleting an author also deletes their comments.
ALTER TABLE task_comments
DROP CONSTRAINT task_comments_user_same_organization_fkey;

ALTER TABLE task_comments
ADD CONSTRAINT task_comments_user_same_organization_fkey
FOREIGN KEY (organization_id, user_id)
REFERENCES users (organization_id, id)
ON DELETE CASCADE;


-- Authentication sessions: deleting a user deletes their sessions.
ALTER TABLE auth_sessions
DROP CONSTRAINT auth_sessions_user_same_organization_fkey;

ALTER TABLE auth_sessions
ADD CONSTRAINT auth_sessions_user_same_organization_fkey
FOREIGN KEY (organization_id, user_id)
REFERENCES users (organization_id, id)
ON DELETE CASCADE;
