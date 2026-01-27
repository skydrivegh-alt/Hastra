import 'dotenv/config';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

// Check database URL
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL environment variable is not set');
}

// Determine if we're using local PostgreSQL or Neon
const isLocalDb = databaseUrl.includes('localhost') || 
                  databaseUrl.includes('127.0.0.1') ||
                  process.env.USE_LOCAL_DB === 'true';

let db: ReturnType<typeof drizzlePg>;

if (isLocalDb) {
  // Use node-postgres for local development
  const pool = new Pool({
    connectionString: databaseUrl,
  });
  db = drizzlePg(pool, { schema });
  console.log('📦 Connected to local PostgreSQL database');
} else {
  // For Neon, dynamically import to avoid loading when not needed
  const { drizzle: drizzleNeon } = require('drizzle-orm/neon-http');
  const { neon } = require('@neondatabase/serverless');
  const sql = neon(databaseUrl);
  db = drizzleNeon(sql, { schema });
  console.log('☁️ Connected to Neon serverless database');
}

// Export for use in other files
export { db };
export default db;
