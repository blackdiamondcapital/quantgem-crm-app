import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

function buildConfig() {
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    };
  }
  return {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'quantgem',
  };
}

export const pool = new Pool(buildConfig());

pool.on('error', (err) => {
  console.error('[CRM] Unexpected PG pool error', err);
});
