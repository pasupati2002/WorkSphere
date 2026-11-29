# Contributing to WorkSphere

## 1. Branching Strategy

- `master`: stable release branch.
- `develop`: integration branch for completed features.
- Create feature branches from `develop`.
- Use descriptive branch names:
  - `feature/task-notifications`
  - `fix/tenant-isolation`
  - `test/webhook-api`
  - `docs/api-documentation`

## 2. Commit Message Convention

Use Conventional Commits:

`type: short description`

Allowed types:
- `feat`: new functionality
- `fix`: bug fix
- `test`: add or update tests
- `docs`: documentation changes
- `refactor`: code restructuring without behavior changes
- `chore`: maintenance and configuration
- `perf`: performance improvement
- `security`: security-related changes

Examples:
- `feat: add task assignment notifications`
- `fix: prevent cross-tenant task access`
- `test: add webhook API tests`
- `docs: update deployment instructions`

Write concise descriptions in the imperative mood.

## 3. Development and Review Process

1. Start from an up-to-date `develop` branch.
2. Create a feature or fix branch.
3. Make focused changes related to one task.
4. Run relevant tests, linting, and build checks.
5. Review the changes using `git diff` and `git status`.
6. Commit only the intended files.
7. Request review before merging into `develop`.
8. Merge approved changes and verify the integration.

For a team workflow, use pull requests and require at least one independent review before merging.

## 4. Testing Requirements

- Backend: run `npm test` and `npm run build` from `backend`.
- Frontend: run `npm test`, `npm run lint`, and `npm run build` from `frontend`.
- Python processor: run `pytest` from `python-processor`.
- Analytics service: run `pytest` from `analytics-service`.

Add or update tests when changing application behavior.

## 5. Security and Secrets

- Never commit `.env` files, credentials, API keys, private keys, or certificates.
- Use environment variables for secrets.
- Keep local uploads, dependencies, caches, and build outputs out of Git.
- Review staged files before every commit.

## 6. Pull Requests and Issues

When remote collaboration is configured:
- Link pull requests to their related issues.
- Describe the problem, implementation, and testing performed.
- Include screenshots for relevant UI changes.
- Document migrations and environment changes.
- Record known limitations.
- Do not merge unresolved failing checks or review comments.

## 7. Conflict Resolution

1. Fetch the latest changes.
2. Identify conflicting files.
3. Review both versions before editing.
4. Resolve conflicts without discarding unrelated work.
5. Run relevant tests.
6. Review the final diff before committing the resolution.

## 8. Definition of Done

A contribution is ready when:
- Its acceptance criteria are met.
- Relevant tests pass.
- Linting and build checks pass.
- Security and tenant-isolation implications are reviewed.
- Documentation is updated where needed.
- Changes are reviewed before integration.
