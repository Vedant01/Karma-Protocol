import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { pool } from './client';

// ─── Migration Runner ─────────────────────────────────────────────────────────

async function migrate(): Promise<void> {
  console.log('\n  ✦ KARMA Protocol — Database Migration\n');

  const migrationsDir = path.join(__dirname, 'migrations');

  if (!fs.existsSync(migrationsDir)) {
    throw new Error(`Migrations directory not found: ${migrationsDir}`);
  }

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort(); // alphabetical order ensures correct sequence

  if (files.length === 0) {
    console.log('  No migration files found.\n');
    return;
  }

  for (const file of files) {
    process.stdout.write(`  ► Applying ${file} ...`);
    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf-8');

    try {
      await pool.query(sql);
      console.log(' ✓');
    } catch (err) {
      console.log(' ✗');
      throw new Error(
        `Failed to apply migration ${file}: ${(err as Error).message}`,
      );
    }
  }

  console.log('\n  ✓ All migrations applied successfully.\n');
}

// ─── Run ──────────────────────────────────────────────────────────────────────

migrate()
  .catch((err: Error) => {
    console.error('\n  ✗ Migration failed:', err.message, '\n');
    process.exit(1);
  })
  .finally(() => {
    pool.end().catch(() => undefined);
  });
