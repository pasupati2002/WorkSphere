# WorkSphere Database Backup and Recovery

## Database
- Engine: PostgreSQL 19
- Database: worksphere_db
- Backup utility: pg_dump
- Restore utility: pg_restore

## Backup procedure
Run `.\backend\scripts\backup-database.ps1` from the project root. The script reads settings from `backend/.env` and saves timestamped archives in `backups/`.

## Restore verification
- Date: 2026-11-30
- Backup archive: worksphere-20261130-094516.dump
- Archive listing verified.
- Restored into separate database: worksphere_restore_test
- Restore completed successfully.
- Restored public tables: 13
- Original worksphere_db was not overwritten.

## Production limitations
- Backups are currently local, not off-site.
- Automated scheduling and retention are not configured.
- Backup encryption and production restore drills remain outstanding.
- Production hosting, HTTPS, database restrictions, and monitoring remain outstanding.

This documents a local backup and restore test; it does not claim production disaster recovery is configured.
