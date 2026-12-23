import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import EmbeddedPostgres from 'embedded-postgres';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { connectPostgres } from '@/lib/db';
import { books, orders, vouchers } from '@/lib/db/schema';
import { seed } from '@/lib/db/seed';
import { cancelByCustomer, placeOrder } from '@/lib/services/orders';
import { bookBySlug, orderInput } from './helpers';

// Chạy trên máy chủ PostgreSQL thật vì bản nhúng chỉ có một kết nối, không tạo ra tranh chấp
const root = process.getuid?.() === 0; // PostgreSQL không chịu chạy bằng quyền root
const dir = path.join(os.tmpdir(), `gstar-pg-${process.pid}`);
if (root) { fs.mkdirSync(dir); fs.chmodSync(dir, 0o777); }
const server = new EmbeddedPostgres({ databaseDir: dir, user: 'gstar', password: 'gstar', port: 54329, persistent: false, createPostgresUser: root, onLog: () => {} });
let pg: Awaited<ReturnType<typeof connectPostgres>>;

beforeAll(async () => {
  await server.initialise();
  await server.start();
  await server.createDatabase('gstar');
  pg = await connectPostgres('postgres://gstar:gstar@localhost:54329/gstar');
  await pg.migrate();
  await seed(pg.db);
}, 90_000);
afterAll(async () => { await pg?.close(); await server.stop(); });

it('12 người cùng mua 3 cuốn cuối cùng: chỉ 3 người mua được', async () => {
  const book = await bookBySlug(pg.db, 'one-piece-tap-32');
  await pg.db.update(books).set({ stock: 3 }).where(eq(books.id, book.id));
  const inputs = await Promise.all(Array.from({ length: 12 }, (_, i) => orderInput(pg.db, [{ id: book.id, quantity: 1 }], { email: `k${i}@example.com` })));
  const results = await Promise.allSettled(inputs.map(i => placeOrder(pg.db, i)));
  expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(3);
  expect((await bookBySlug(pg.db, 'one-piece-tap-32')).stock).toBe(0);
});

it('mua chéo nhiều sách không bị khóa chết, lượt mã giảm giá không vượt giới hạn', async () => {
  const a = await bookBySlug(pg.db, 'vo-quang-mot-doi-tho-van');
  const b = await bookBySlug(pg.db, 'naruto-tap-70');
  await pg.db.update(vouchers).set({ quota: 4 }).where(eq(vouchers.code, 'PDBTS27T03'));
  const inputs = await Promise.all(Array.from({ length: 10 }, (_, i) => orderInput(pg.db,
    i % 2 ? [{ id: a.id, quantity: 2 }, { id: b.id, quantity: 2 }] : [{ id: b.id, quantity: 2 }, { id: a.id, quantity: 2 }],
    { email: `m${i}@example.com`, voucher: 'PDBTS27T03' })));
  const results = await Promise.allSettled(inputs.map(i => placeOrder(pg.db, i)));
  const placed = results.flatMap(r => r.status === 'fulfilled' ? [r.value] : []);
  expect(placed).toHaveLength(4);
  expect((await pg.db.select().from(vouchers).where(eq(vouchers.code, 'PDBTS27T03')))[0]!.used).toBe(4);
  await Promise.allSettled([...placed, ...placed].map(o => cancelByCustomer(pg.db, o.id)));
  expect((await bookBySlug(pg.db, 'naruto-tap-70')).stock).toBe(50);
  expect((await pg.db.select().from(orders).where(eq(orders.status, 'cancelled')))).toHaveLength(4);
});
