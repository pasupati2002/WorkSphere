
import dotenv from "dotenv";
import { Pool } from "pg";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || "worksphere_db",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD,
});

const MIGRATION_LOCK_ID = "7420611282026";

function calculateChecksum(content: string): string {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

async function runMigrations(): Promise<void> {
  const client = await pool.connect();
  let migrationLockAcquired = false;

  try {
    console.log("Waiting for the migration lock...");

    await client.query(
      "SELECT pg_advisory_lock($1::bigint)",
      [MIGRATION_LOCK_ID]
    );

    migrationLockAcquired = true;
    console.log("Migration lock acquired.");

    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id BIGSERIAL PRIMARY KEY,
        migration_name VARCHAR(255) NOT NULL UNIQUE,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Add checksum support without deleting existing migration history.
    await client.query(`
      ALTER TABLE schema_migrations
      ADD COLUMN IF NOT EXISTS checksum VARCHAR(64)
    `);

    const migrationsDirectory = path.resolve(
      process.cwd(),
      "database",
      "migrations"
    );

    const files = (await fs.readdir(migrationsDirectory))
      .filter((file) => file.endsWith(".sql"))
      .sort();

    console.log(`Found ${files.length} migration file(s).`);

    for (const file of files) {
      const sql = await fs.readFile(
        path.join(migrationsDirectory, file),
        "utf8"
      );

      const checksum = calculateChecksum(sql);

      const existing = await client.query(
        `SELECT checksum
         FROM schema_migrations
         WHERE migration_name = $1`,
        [file]
      );

      if (existing.rowCount && existing.rowCount > 0) {
        const storedChecksum = existing.rows[0].checksum;

        if (storedChecksum === null) {
          // Establish a baseline for migrations applied before checksum support.
          await client.query(
            `UPDATE schema_migrations
             SET checksum = $1
             WHERE migration_name = $2
               AND checksum IS NULL`,
            [checksum, file]
          );

          console.log(`Recorded initial checksum: ${file}`);
          continue;
        }

        if (storedChecksum !== checksum) {
          throw new Error(
            `Migration checksum mismatch: ${file}. ` +
            "An already-applied migration file has been modified. " +
            "Create a new migration instead of editing an applied one."
          );
        }

        console.log(`Verified already applied migration: ${file}`);
        continue;
      }

      console.log(`Applying migration: ${file}`);

      await client.query("BEGIN");

      try {
        await client.query(sql);

        await client.query(
          `INSERT INTO schema_migrations (migration_name, checksum)
           VALUES ($1, $2)`,
          [file, checksum]
        );

        await client.query("COMMIT");

        console.log(`Successfully applied: ${file}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }

    console.log("Migration process completed.");
  } finally {
    try {
      if (migrationLockAcquired) {
        await client.query(
          "SELECT pg_advisory_unlock($1::bigint)",
          [MIGRATION_LOCK_ID]
        );

        console.log("Migration lock released.");
      }
    } finally {
      client.release();
      await pool.end();
    }
  }
}

runMigrations().catch((error: unknown) => {
  console.error("Migration process failed:", error);
  process.exitCode = 1;
});
