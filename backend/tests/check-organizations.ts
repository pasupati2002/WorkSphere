import pool from "../src/config/db";

async function main() {
  const result = await pool.query(`
    SELECT
      conname AS constraint_name,
      pg_get_constraintdef(oid) AS definition
    FROM pg_constraint
    WHERE conrelid = 'public.auth_sessions'::regclass
      AND contype = 'f'
    ORDER BY conname
  `);

  console.log("auth_sessions foreign keys:", result.rows);
  await pool.end();
}

main().catch(async (error) => {
  console.error(error.message);
  await pool.end();
  process.exitCode = 1;
});
