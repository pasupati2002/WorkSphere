# WorkSphere – Backup and Restore Evidence

Date: 30 November 2026

## Backup
- Database: worksphere_db
- Method: PostgreSQL pg_dump (custom format)
- Backup file: worksphere-20261130-094516.dump
- File size: approximately 0.08 MB
- Archive integrity: Verified using pg_restore --list

## Restore Test
- Target database: worksphere_restore_test
- Method: PostgreSQL pg_restore
- Restore result: Successful
- Restored public tables: 13
- Original application database: Not modified

## Limitation
This backup is currently stored locally. Production deployment requires scheduled, encrypted, off-site backups and periodic restore drills.

## Local Health Checks
- Backend: GET /api/health — HTTP success response verified
- Database: GET /api/db-health — healthy response verified
- Frontend: http://localhost:3000/login — page loaded normally
- Frontend API URL setting: configured

Note: These checks were performed locally, not against a production deployment.
