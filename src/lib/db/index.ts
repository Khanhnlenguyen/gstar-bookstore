import path from 'node:path';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema';

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;
/** Dùng được cả bên trong lẫn bên ngoài giao dịch */
export type Tx = Parameters<Parameters<DB['transaction']>[0]>[0] | DB;

export class DatabaseMissingError extends Error {
  constructor() {
    super('DATABASE_URL chưa được cấu hình.');
    this.name = 'DatabaseMissingError';
  }
}

const MIGRATIONS = path.join(process.cwd(), 'drizzle');

/** PostgreSQL thật: Neon trên Vercel, hoặc máy chủ bất kỳ qua DATABASE_URL */
export async function connectPostgres(url: string) {
  const [{ Pool }, { drizzle }] = await Promise.all([import('pg'), import('drizzle-orm/node-postgres')]);
  const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 15_000 });
  pool.on('error', error => console.error('Mất kết nối PostgreSQL:', error.message));
  const db = drizzle(pool, { schema });
  return {
    db: db as unknown as DB,
    migrate: async () => (await import('drizzle-orm/node-postgres/migrator')).migrate(db, { migrationsFolder: MIGRATIONS }),
    close: () => pool.end(),
  };
}

/** PostgreSQL nhúng, không cần cài đặt. Bỏ trống dir để chạy trong bộ nhớ (kiểm thử). */
export async function connectPglite(dir?: string) {
  const [{ PGlite }, { drizzle }] = await Promise.all([import('@electric-sql/pglite'), import('drizzle-orm/pglite')]);
  const client = await PGlite.create(dir);
  const db = drizzle(client, { schema });
  return {
    db: db as unknown as DB,
    migrate: async () => (await import('drizzle-orm/pglite/migrator')).migrate(db, { migrationsFolder: MIGRATIONS }),
    close: () => client.close(),
  };
}

async function open(): Promise<DB> {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) return (await connectPostgres(url)).db;
  if (process.env.VERCEL) throw new DatabaseMissingError();
  const fs = await import('node:fs/promises');
  const dir = process.env.PGLITE_DIR || path.join(process.cwd(), '.data', 'pglite');
  await fs.mkdir(dir, { recursive: true });
  const local = await connectPglite(dir);
  await local.migrate();
  await (await import('./seed')).seed(local.db);
  await (await import('./seed-extras')).seedExtras(local.db);
  await (await import('./seed-more')).seedMore(local.db);
  return local.db;
}

const store = globalThis as unknown as { gstarDb?: Promise<DB> };

export function getDb(): Promise<DB> {
  store.gstarDb ??= open().catch(error => {
    store.gstarDb = undefined;
    throw error;
  });
  return store.gstarDb;
}

export { schema };
