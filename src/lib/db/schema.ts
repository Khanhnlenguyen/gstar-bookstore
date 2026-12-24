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
  role: text('role', { enum: ['customer', 'staff', 'admin'] }).notNull().default('customer'),
  /** Việc mà nhân viên được làm, xem lib/permissions.ts. Quản trị viên làm được mọi việc. */
  permissions: jsonb('permissions').$type<string[]>().notNull().default([]),
  locked: boolean('locked').notNull().default(false),
  googleId: text('google_id').unique(),
  /** Xác thực hai lớp bằng ứng dụng tạo mã */
  totpSecret: text('totp_secret'),
  totpEnabledAt: time('totp_enabled_at'),
  /** Bước thời gian của mã vừa dùng, để một mã không dùng được hai lần */
  totpLastStep: integer('totp_last_step').notNull().default(0),
  recoveryCodes: jsonb('recovery_codes').$type<string[]>().notNull().default([]),
  /** Đồng ý nhận email nhắc giỏ hàng và ưu đãi */
  marketing: boolean('marketing').notNull().default(false),
  cartTouchedAt: time('cart_touched_at'),
  cartRemindedAt: time('cart_reminded_at'),
  /** Số cuốn muốn đọc trong một năm, 0 là chưa đặt */
  readingGoal: integer('reading_goal').notNull().default(0),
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
  kind: text('kind', { enum: ['verify', 'reset', '2fa'] }).notNull(),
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
  /** Giá vốn bình quân, tính lại sau mỗi phiếu nhập */
  cost: integer('cost').notNull().default(0),
  /** Báo sắp hết khi tồn kho xuống đến mức này */
  lowStock: integer('low_stock').notNull().default(5),
  /** Ngày phát hành trong tương lai: sách được bán ở dạng đặt trước */
  releaseAt: time('release_at'),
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
  /** Phần địa chỉ tách riêng để tạo vận đơn */
  street: text('street').notNull().default(''),
  ward: text('ward').notNull().default(''),
  province: text('province').notNull().default(''),
  paymentMethod: text('payment_method', { enum: ['cod', 'bank', 'vnpay', 'momo'] }).notNull(),
  paymentStatus: text('payment_status', { enum: ['unpaid', 'paid', 'refund_needed', 'refunded'] }).notNull().default('unpaid'),
  status: text('status', { enum: ['pending', 'confirmed', 'shipping', 'completed', 'cancelled'] }).notNull().default('pending'),
  subtotal: integer('subtotal').notNull(),
  shipping: integer('shipping').notNull(),
  /** Giảm vì mua đủ bộ */
  bundleDiscount: integer('bundle_discount').notNull().default(0),
  bundleNote: text('bundle_note').notNull().default(''),
  discount: integer('discount').notNull(),
  total: integer('total').notNull(),
  /** Tổng tiền đã trả lại khách qua các yêu cầu đổi trả */
  refunded: integer('refunded').notNull().default(0),
  completedAt: time('completed_at'),
  /** Có sách đặt trước thì đây là ngày phát hành muộn nhất */
  preorderAt: time('preorder_at'),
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
  /** Giá vốn lúc bán, để tính lãi */
  cost: integer('cost').notNull().default(0),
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
  kind: text('kind', { enum: ['order', 'checkin', 'review', 'redeem', 'admin', 'game'] }).notNull(),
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

/** Vận đơn. Mỗi đơn hàng có nhiều nhất một vận đơn đang dùng. */
export const shipments = pgTable('shipments', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').notNull().unique().references(() => orders.id, { onDelete: 'cascade' }),
  carrier: text('carrier', { enum: ['ghn', 'khac'] }).notNull(),
  carrierName: text('carrier_name').notNull().default(''),
  trackingCode: text('tracking_code').notNull(),
  trackingUrl: text('tracking_url').notNull().default(''),
  fee: integer('fee').notNull().default(0),
  status: text('status').notNull().default('ready_to_pick'),
  expectedAt: time('expected_at'),
  createdAt: createdAt(),
}, t => [index('shipments_code_idx').on(t.trackingCode)]);

export const shipmentEvents = pgTable('shipment_events', {
  id: serial('id').primaryKey(),
  shipmentId: integer('shipment_id').notNull().references(() => shipments.id, { onDelete: 'cascade' }),
  status: text('status').notNull(),
  note: text('note').notNull().default(''),
  at: time('at').notNull().defaultNow(),
  /** Hãng vận chuyển có thể báo lại một sự kiện nhiều lần */
  onceKey: text('once_key').notNull().unique(),
}, t => [index('shipment_events_idx').on(t.shipmentId)]);

/** Phí giao hàng đã hỏi hãng vận chuyển, giữ lại một ngày */
export const shippingQuotes = pgTable('shipping_quotes', {
  key: text('key').primaryKey(),
  fee: integer('fee').notNull(),
  createdAt: createdAt(),
});

/** Tiền vào tài khoản ngân hàng, do dịch vụ đối soát báo về */
export const bankTransactions = pgTable('bank_transactions', {
  id: serial('id').primaryKey(),
  providerId: text('provider_id').notNull().unique(),
  bank: text('bank').notNull().default(''),
  amount: integer('amount').notNull(),
  content: text('content').notNull().default(''),
  reference: text('reference').notNull().default(''),
  paidAt: time('paid_at').notNull(),
  orderId: integer('order_id').references(() => orders.id, { onDelete: 'set null' }),
  outcome: text('outcome', { enum: ['paid', 'partial', 'extra', 'late', 'unknown', 'ignored'] }).notNull(),
  createdAt: createdAt(),
}, t => [index('bank_transactions_order_idx').on(t.orderId)]);

export const returns = pgTable('returns', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  orderId: integer('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: ['refund', 'exchange'] }).notNull(),
  reason: text('reason', { enum: ['loi-in', 'hu-hong', 'giao-sai', 'doi-y'] }).notNull(),
  detail: text('detail').notNull(),
  status: text('status', { enum: ['requested', 'approved', 'received', 'done', 'rejected', 'cancelled'] }).notNull().default('requested'),
  refundAmount: integer('refund_amount').notNull().default(0),
  /** Tài khoản nhận tiền hoàn, xóa khi yêu cầu kết thúc */
  refundTo: text('refund_to').notNull().default(''),
  reply: text('reply').notNull().default(''),
  createdAt: createdAt(),
  updatedAt: time('updated_at').notNull().defaultNow(),
}, t => [index('returns_order_idx').on(t.orderId), index('returns_status_idx').on(t.status)]);

export const returnItems = pgTable('return_items', {
  returnId: integer('return_id').notNull().references(() => returns.id, { onDelete: 'cascade' }),
  bookId: integer('book_id').notNull().references(() => books.id),
  quantity: integer('quantity').notNull(),
  /** Tiền hoàn cho dòng này, đã trừ phần giảm giá của đơn */
  amount: integer('amount').notNull(),
}, t => [primaryKey({ columns: [t.returnId, t.bookId] }), check('return_items_ok', sql`${t.quantity} > 0 and ${t.amount} >= 0`)]);

/** Ảnh riêng tư: chỉ chủ đơn hàng và nhà sách xem được */
export const returnImages = pgTable('return_images', {
  id: text('id').primaryKey(),
  returnId: integer('return_id').notNull().references(() => returns.id, { onDelete: 'cascade' }),
  mime: text('mime').notNull(),
  data: bytea('data').notNull(),
}, t => [index('return_images_idx').on(t.returnId)]);

export const suppliers = pgTable('suppliers', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  phone: text('phone').notNull().default(''),
  email: text('email').notNull().default(''),
  note: text('note').notNull().default(''),
});

export const receipts = pgTable('receipts', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  supplierId: integer('supplier_id').references(() => suppliers.id, { onDelete: 'set null' }),
  note: text('note').notNull().default(''),
  total: integer('total').notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
}, t => [index('receipts_supplier_idx').on(t.supplierId)]);

export const receiptItems = pgTable('receipt_items', {
  receiptId: integer('receipt_id').notNull().references(() => receipts.id, { onDelete: 'cascade' }),
  bookId: integer('book_id').notNull().references(() => books.id),
  quantity: integer('quantity').notNull(),
  cost: integer('cost').notNull(),
}, t => [primaryKey({ columns: [t.receiptId, t.bookId] }), check('receipt_items_ok', sql`${t.quantity} > 0 and ${t.cost} >= 0`)]);

/** Thẻ kho: mỗi lần tồn kho thay đổi là một dòng */
export const stockMoves = pgTable('stock_moves', {
  id: serial('id').primaryKey(),
  bookId: integer('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  change: integer('change').notNull(),
  after: integer('after').notNull(),
  kind: text('kind', { enum: ['receipt', 'order', 'cancel', 'return', 'exchange', 'adjust'] }).notNull(),
  note: text('note').notNull().default(''),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
}, t => [index('stock_moves_book_idx').on(t.bookId, t.id)]);

/** Nhật ký thao tác của nhân viên và quản trị viên */
export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  userName: text('user_name').notNull(),
  action: text('action').notNull(),
  detail: text('detail').notNull().default(''),
  ip: text('ip').notNull().default(''),
  createdAt: createdAt(),
}, t => [index('audit_logs_created_idx').on(t.createdAt)]);

/** Trang đọc thử của sách: chữ hoặc ảnh chụp trang in */
export const previews = pgTable('previews', {
  id: serial('id').primaryKey(),
  bookId: integer('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  position: integer('position').notNull(),
  text: text('text').notNull().default(''),
  image: text('image').notNull().default(''),
}, t => [index('previews_book_idx').on(t.bookId, t.position)]);

export const reviewImages = pgTable('review_images', {
  reviewId: integer('review_id').notNull().references(() => reviews.id, { onDelete: 'cascade' }),
  image: text('image').notNull(),
  position: integer('position').notNull().default(0),
}, t => [primaryKey({ columns: [t.reviewId, t.image] })]);

export const questions = pgTable('questions', {
  id: serial('id').primaryKey(),
  bookId: integer('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  content: text('content').notNull(),
  answer: text('answer'),
  answeredBy: text('answered_by'),
  answeredAt: time('answered_at'),
  hidden: boolean('hidden').notNull().default(false),
  createdAt: createdAt(),
}, t => [index('questions_book_idx').on(t.bookId)]);

/** Mua đủ bộ thì được giảm phần trăm */
export const bundles = pgTable('bundles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  percent: integer('percent').notNull(),
  position: integer('position').notNull().default(0),
  active: boolean('active').notNull().default(true),
}, t => [check('bundles_percent_ok', sql`${t.percent} between 1 and 50`)]);

export const bundleBooks = pgTable('bundle_books', {
  bundleId: integer('bundle_id').notNull().references(() => bundles.id, { onDelete: 'cascade' }),
  bookId: integer('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  position: integer('position').notNull().default(0),
}, t => [primaryKey({ columns: [t.bundleId, t.bookId] }), index('bundle_books_book_idx').on(t.bookId)]);

/** Sách thành viên đã xem, dùng để gợi ý */
export const bookViews = pgTable('book_views', {
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  bookId: integer('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  times: integer('times').notNull().default(1),
  lastAt: time('last_at').notNull().defaultNow(),
}, t => [primaryKey({ columns: [t.userId, t.bookId] })]);

/** Tiến độ đọc của thành viên. Sách đã nhận mà chưa có dòng nào ở đây là sách chưa đọc. */
export const readings = pgTable('readings', {
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  bookId: integer('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  status: text('status', { enum: ['cho', 'dang-doc', 'xong'] }).notNull(),
  page: integer('page').notNull().default(0),
  startedAt: time('started_at'),
  finishedAt: time('finished_at'),
  updatedAt: time('updated_at').notNull().defaultNow(),
}, t => [primaryKey({ columns: [t.userId, t.bookId] }), check('readings_page_ok', sql`${t.page} >= 0`)]);

/** Cuốn sách của trò chơi Đoán sách, mỗi ngày một cuốn */
export const dailyBooks = pgTable('daily_books', {
  day: date('day').primaryKey(),
  bookId: integer('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
});

export const dailyGuesses = pgTable('daily_guesses', {
  day: date('day').notNull(),
  /** 'u12' với thành viên, mã ngẫu nhiên trong cookie với khách */
  player: text('player').notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  guesses: jsonb('guesses').$type<number[]>().notNull().default([]),
  won: boolean('won').notNull().default(false),
}, t => [primaryKey({ columns: [t.day, t.player] }), index('daily_guesses_user_idx').on(t.userId)]);

/** Lượt xem trang theo ngày. Không dùng cookie, không lưu địa chỉ mạng. */
export const pageViews = pgTable('page_views', {
  day: date('day').notNull(),
  path: text('path').notNull(),
  views: integer('views').notNull().default(0),
}, t => [primaryKey({ columns: [t.day, t.path] })]);

/** Khách trong ngày, nhận ra bằng mã băm đổi mỗi ngày nên không theo dõi được qua nhiều ngày */
export const visitors = pgTable('visitors', {
  day: date('day').notNull(),
  hash: text('hash').notNull(),
}, t => [primaryKey({ columns: [t.day, t.hash] })]);

export const searchTerms = pgTable('search_terms', {
  day: date('day').notNull(),
  term: text('term').notNull(),
  times: integer('times').notNull().default(0),
  results: integer('results').notNull().default(0),
}, t => [primaryKey({ columns: [t.day, t.term] })]);

export const errorLogs = pgTable('error_logs', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  side: text('side', { enum: ['server', 'browser'] }).notNull(),
  message: text('message').notNull(),
  stack: text('stack').notNull().default(''),
  path: text('path').notNull().default(''),
  times: integer('times').notNull().default(1),
  firstAt: time('first_at').notNull().defaultNow(),
  lastAt: time('last_at').notNull().defaultNow(),
  resolved: boolean('resolved').notNull().default(false),
}, t => [index('error_logs_last_idx').on(t.lastAt)]);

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
export type Shipment = typeof shipments.$inferSelect;
export type ShipmentEvent = typeof shipmentEvents.$inferSelect;
export type BankTransaction = typeof bankTransactions.$inferSelect;
export type ReturnRequest = typeof returns.$inferSelect;
export type ReturnItem = typeof returnItems.$inferSelect;
export type Supplier = typeof suppliers.$inferSelect;
export type StockMove = typeof stockMoves.$inferSelect;
export type Bundle = typeof bundles.$inferSelect;
export type Question = typeof questions.$inferSelect;
export type Preview = typeof previews.$inferSelect;
export type Reading = typeof readings.$inferSelect;
