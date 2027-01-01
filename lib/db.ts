import { Pool } from 'pg';

const globalForPool = globalThis as unknown as { eakqPool?: Pool };
export function getPool() {
  if (!process.env.DATABASE_URL) return null;
  return globalForPool.eakqPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 10000
  });
}
