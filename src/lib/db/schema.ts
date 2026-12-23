import { sql } from 'drizzle-orm';
import {
  boolean, check, customType, date, index, integer, jsonb, pgTable, primaryKey, serial, smallint, text, timestamp, uniqueIndex,
} from 'drizzle-orm/pg-core';

const bytea = customType<{ data: Buffer }>({ dataType: () => 'bytea' });
const time = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => time('created_at').notNull().defaultNow();

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull().default(''),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['customer', 'admin'] }).notNull().default('customer'),
  locked: boolean('locked').notNull().default(false),
  emailVerifiedAt: time('email_verified_at'),
  createdAt: createdAt(),
});

export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: time('expires_at').notNull(),
  createdAt: createdAt(),
}, t => [index('sessions_user_idx').on(t.userId)]);

/** Liên kết dùng một lần trong email: xác thực địa chỉ, đặt lại mật khẩu */
export const tokens = pgTable('tokens', {
  tokenHash: text('token_hash').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: ['verify', 'reset'] }).notNull(),
  expiresAt: time('expires_at').notNull(),
});

export const addresses = pgTable('addresses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  receiver: text('receiver').notNull(),
  phone: text('phone').notNull(),
  street: text('street').notNull(),
  ward: text('ward').notNull(),
  province: text('province').notNull(),
  isDefault: boolean('is_default').notNull().default(false),
}, t => [index('addresses_user_idx').on(t.userId)]);

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  position: integer('position').notNull().default(0),
});

export const images = pgTable('images', {
  id: text('id').primaryKey(),
  mime: text('mime').notNull(),
  data: bytea('data').notNull(),
  createdAt: createdAt(),
});

export const books = pgTable('books', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  author: text('author').notNull(),
  categoryId: integer('category_id').notNull().references(() => categories.id),
  image: text('image').notNull(),
  price: integer('price').notNull(),
  oldPrice: integer('old_price').notNull(),
  stock: integer('stock').notNull().default(0),
  sold: integer('sold').notNull().default(0),
  isbn: text('isbn').notNull().default(''),
  dimensions: text('dimensions').notNull().default(''),
  pages: integer('pages').notNull().default(0),
  cover: text('cover').notNull().default(''),
  weight: integer('weight').notNull().default(0),
  description: text('description').notNull().default(''),
  /** Tên sách và tác giả đã bỏ dấu, dùng để tìm kiếm */
  searchText: text('search_text').notNull(),
  active: boolean('active').notNull().default(true),
  createdAt: createdAt(),
}, t => [
  index('books_category_idx').on(t.categoryId),
  check('books_price_ok', sql`${t.price} >= 0 and ${t.oldPrice} >= ${t.price}`),
  check('books_stock_ok', sql`${t.stock} >= 0`),
]);

export const vouchers = pgTable('vouchers', {
  code: text('code').primaryKey(),
  label: text('label').notNull(),
  kind: text('kind', { enum: ['fixed', 'percent', 'ship'] }).notNull(),
  value: integer('value').notNull(),
  maxDiscount: integer('max_discount'),
  minOrder: integer('min_order').notNull().default(0),
  categoryId: integer('category_id').references(() => categories.id),
  quota: integer('quota').notNull(),
  used: integer('used').notNull().default(0),
  endsAt: time('ends_at'),
  active: boolean('active').notNull().default(true),
  /** Mã đổi bằng sao thưởng chỉ dùng được cho chủ của nó */
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
}, t => [index('vouchers_user_idx').on(t.userId)]);

export const flashSales = pgTable('flash_sales', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  startsAt: time('starts_at').notNull(),
  endsAt: time('ends_at').notNull(),
  active: boolean('active').notNull().default(true),
}, t => [check('flash_sales_time_ok', sql`${t.endsAt} > ${t.startsAt}`)]);

export const flashItems = pgTable('flash_items', {
  id: serial('id').primaryKey(),
  saleId: integer('sale_id').notNull().references(() => flashSales.id, { onDelete: 'cascade' }),
  bookId: integer('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  price: integer('price').notNull(),
  quota: integer('quota').notNull(),
  sold: integer('sold').notNull().default(0),
}, t => [
  uniqueIndex('flash_items_sale_book_idx').on(t.saleId, t.bookId), index('flash_items_book_idx').on(t.bookId),
  check('flash_items_ok', sql`${t.price} >= 0 and ${t.quota} > 0 and ${t.sold} >= 0 and ${t.sold} <= ${t.quota}`),
]);

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  /** Khóa bí mật để khách không đăng nhập vẫn mở được đơn hàng từ email */
  accessKey: text('access_key').notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  email: text('email').notNull(),
  receiver: text('receiver').notNull(),
  phone: text('phone').notNull(),
  address: text('address').notNull(),
  note: text('note').notNull().default(''),
  paymentMethod: text('payment_method', { enum: ['cod', 'bank', 'vnpay', 'momo'] }).notNull(),
  paymentStatus: text('payment_status', { enum: ['unpaid', 'paid', 'refund_needed', 'refunded'] }).notNull().default('unpaid'),
  status: text('status', { enum: ['pending', 'confirmed', 'shipping', 'completed', 'cancelled'] }).notNull().default('pending'),
  subtotal: integer('subtotal').notNull(),
  shipping: integer('shipping').notNull(),
  discount: integer('discount').notNull(),
  total: integer('total').notNull(),
  voucherCode: text('voucher_code'),
  giftWrap: boolean('gift_wrap').notNull().default(false),
  giftFee: integer('gift_fee').notNull().default(0),
  giftMessage: text('gift_message').notNull().default(''),
  /** Quá hạn này mà đơn trả trước chưa thanh toán thì tự hủy, trả sách về kho */
  expiresAt: time('expires_at'),
  createdAt: createdAt(),
}, t => [index('orders_user_idx').on(t.userId), index('orders_status_idx').on(t.status), index('orders_created_idx').on(t.createdAt)]);

export const orderItems = pgTable('order_items', {
  orderId: integer('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  bookId: integer('book_id').notNull().references(() => books.id),
  title: text('title').notNull(),
  slug: text('slug').notNull(),
  image: text('image').notNull(),
  price: integer('price').notNull(),
  quantity: integer('quantity').notNull(),
  /** Mua theo giá flash sale thì ghi lại, để trả suất khi hủy đơn */
  flashItemId: integer('flash_item_id').references(() => flashItems.id, { onDelete: 'set null' }),
}, t => [primaryKey({ columns: [t.orderId, t.bookId] }), index('order_items_book_idx').on(t.bookId)]);

export const orderEvents = pgTable('order_events', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  message: text('message').notNull(),
  createdAt: createdAt(),
}, t => [index('order_events_order_idx').on(t.orderId)]);

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  provider: text('provider', { enum: ['vnpay', 'momo'] }).notNull(),
  txnRef: text('txn_ref').notNull().unique(),
  amount: integer('amount').notNull(),
  status: text('status', { enum: ['pending', 'success', 'failed'] }).notNull().default('pending'),
  providerTxn: text('provider_txn'),
  raw: jsonb('raw'),
  createdAt: createdAt(),
  updatedAt: time('updated_at'),
}, t => [index('payments_order_idx').on(t.orderId)]);

export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  bookId: integer('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  rating: smallint('rating').notNull(),
  content: text('content').notNull().default(''),
  hidden: boolean('hidden').notNull().default(false),
  createdAt: createdAt(),
}, t => [
  uniqueIndex('reviews_book_user_idx').on(t.bookId, t.userId),
  check('reviews_rating_ok', sql`${t.rating} between 1 and 5`),
]);

export const reviewVotes = pgTable('review_votes', {
  reviewId: integer('review_id').notNull().references(() => reviews.id, { onDelete: 'cascade' }),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
}, t => [primaryKey({ columns: [t.reviewId, t.userId] })]);

export const wishlists = pgTable('wishlists', {
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  bookId: integer('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  createdAt: createdAt(),
}, t => [primaryKey({ columns: [t.userId, t.bookId] })]);

/** Giỏ hàng của thành viên, giống nhau trên mọi thiết bị */
export const cartItems = pgTable('cart_items', {
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  bookId: integer('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  quantity: integer('quantity').notNull(),
  position: integer('position').notNull().default(0),
}, t => [primaryKey({ columns: [t.userId, t.bookId] }), check('cart_items_ok', sql`${t.quantity} between 1 and 20`)]);

/** Sổ cộng trừ sao thưởng. Số sao đang có là tổng các dòng. */
export const starEvents = pgTable('star_events', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  amount: integer('amount').notNull(),
  kind: text('kind', { enum: ['order', 'checkin', 'review', 'redeem', 'admin'] }).notNull(),
  note: text('note').notNull(),
  orderId: integer('order_id').references(() => orders.id, { onDelete: 'set null' }),
  /** Ngày điểm danh theo giờ Việt Nam */
  day: date('day'),
  /** Khóa chống cộng hai lần, ví dụ 'don-12' hoặc 'danh-gia-5' */
  onceKey: text('once_key'),
  createdAt: createdAt(),
}, t => [
  index('star_events_user_idx').on(t.userId), uniqueIndex('star_events_day_idx').on(t.userId, t.day), uniqueIndex('star_events_once_idx').on(t.userId, t.onceKey),
]);

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  body: text('body').notNull().default(''),
  href: text('href').notNull().default('/tai-khoan'),
  readAt: time('read_at'),
  createdAt: createdAt(),
}, t => [index('notifications_user_idx').on(t.userId, t.id)]);

/** Khách muốn được báo khi sách có hàng trở lại */
export const stockAlerts = pgTable('stock_alerts', {
  id: serial('id').primaryKey(),
  bookId: integer('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  email: text('email').notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  createdAt: createdAt(),
}, t => [uniqueIndex('stock_alerts_book_email_idx').on(t.bookId, t.email)]);

export const collections = pgTable('collections', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  position: integer('position').notNull().default(0),
  active: boolean('active').notNull().default(true),
});

export const collectionBooks = pgTable('collection_books', {
  collectionId: integer('collection_id').notNull().references(() => collections.id, { onDelete: 'cascade' }),
  bookId: integer('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  position: integer('position').notNull().default(0),
}, t => [primaryKey({ columns: [t.collectionId, t.bookId] })]);

export const posts = pgTable('posts', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  excerpt: text('excerpt').notNull().default(''),
  /** Văn bản thường: dòng trống ngắt đoạn, '## ' là tiêu đề, '- ' là gạch đầu dòng */
  body: text('body').notNull(),
  bookIds: jsonb('book_ids').$type<number[]>().notNull().default([]),
  published: boolean('published').notNull().default(true),
  createdAt: createdAt(),
});

export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull().default(''),
  content: text('content').notNull(),
  reply: text('reply'),
  repliedAt: time('replied_at'),
  createdAt: createdAt(),
});

/** Nhật ký gửi email. Không lưu nội dung vì email có thể chứa liên kết bí mật. */
export const emails = pgTable('emails', {
  id: serial('id').primaryKey(),
  recipient: text('recipient').notNull(),
  subject: text('subject').notNull(),
  status: text('status', { enum: ['sent', 'failed', 'skipped'] }).notNull(),
  error: text('error'),
  createdAt: createdAt(),
}, t => [index('emails_created_idx').on(t.createdAt)]);

/** Đếm số lần thử để chặn dò mật khẩu và gửi form hàng loạt */
export const rateLimits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  resetAt: time('reset_at').notNull(),
});

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
});

export type User = typeof users.$inferSelect;
export type Book = typeof books.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Voucher = typeof vouchers.$inferSelect;
export type Address = typeof addresses.$inferSelect;
export type FlashSale = typeof flashSales.$inferSelect;
export type FlashItem = typeof flashItems.$inferSelect;
export type StarEvent = typeof starEvents.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type Collection = typeof collections.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type Payment = typeof payments.$inferSelect;
