import { readFile } from 'node:fs/promises';
import pg from 'pg';

// Production deployments need the new category in the existing database.
if (process.env.VERCEL_ENV === 'production') {
  if (!process.env.DATABASE_URL) throw Error('DATABASE_URL is required to seed the production category.');
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });
  try { await pool.query(await readFile(new URL('../db/migrations/004_discord_engagement.sql', import.meta.url), 'utf8')); }
  finally { await pool.end(); }
}
