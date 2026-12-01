import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import pg from 'pg';
import { SCHEMA_SQL, SEED_SQL } from './serverMigrations.ts';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_USERS,
  INITIAL_ORDERS,
  INITIAL_REVIEWS,
  INITIAL_COUPONS,
  INITIAL_BANNERS,
  INITIAL_RESTOCK_LOGS,
  INITIAL_ACTIVITY_LOGS,
  DEFAULT_STORE_SETTINGS
} from './serverSeed.ts';

const { Pool } = pg;

const databaseUrl = (
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.NEON_DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  ''
).trim();

const globalRuntime = globalThis as unknown as {
  __pnJwtSecret?: string;
  __pnPool?: pg.Pool;
};

if (!globalRuntime.__pnJwtSecret) {
  globalRuntime.__pnJwtSecret = crypto.randomBytes(32).toString('hex');
}

function getJwtSecret(): string {
  const envSecret = (process.env.JWT_SECRET || '').trim();
  return envSecret || globalRuntime.__pnJwtSecret!;
}

const isServerless = Boolean(process.env.VERCEL);

let pool: pg.Pool | null = globalRuntime.__pnPool || null;
if (databaseUrl && !pool) {
  pool = new Pool({
    connectionString: databaseUrl,
    ssl:
      databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1')
        ? undefined
        : { rejectUnauthorized: false },
    max: isServerless ? 3 : 10,
    idleTimeoutMillis: isServerless ? 10000 : 30000,
    connectionTimeoutMillis: 10000
  });
  globalRuntime.__pnPool = pool;
}

let dbConnected = false;
let tablesInitialized = false;
let lastDbError: string | null = null;
let initPromise: Promise<boolean> | null = null;

// Minimal HS256 JWT helpers
function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  return Buffer.from(padded, 'base64').toString('utf8');
}

function signJwt(payload: Record<string, unknown>, expiresInSec = 60 * 60 * 24 * 7): string {
  const secret = getJwtSecret();
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(
    JSON.stringify({
      ...payload,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + expiresInSec
    })
  );
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${header}.${body}.${sig}`;
}

function verifyJwt(token: string): Record<string, unknown> | null {
  try {
    const secret = getJwtSecret();
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(`${header}.${body}`)
      .digest('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
    if (sig.length !== expectedSig.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
    const parsed = JSON.parse(base64UrlDecode(body)) as Record<string, unknown>;
    if (typeof parsed.exp === 'number' && parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash) return false;
  if (storedHash.startsWith('scrypt:')) {
    const [, salt, hash] = storedHash.split(':');
    if (!salt || !hash) return false;
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(derived, 'hex'));
  }
  return false;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

function isHttpsRequest(req: Request): boolean {
  const proto = req.headers['x-forwarded-proto'];
  return req.secure || (typeof proto === 'string' && proto.includes('https'));
}

function appendCookie(res: Response, req: Request, name: string, value: string, maxAgeSec: number) {
  const secureFlags = isHttpsRequest(req) ? '; SameSite=None; Secure; Partitioned' : '; SameSite=Lax';
  const cookieStr = `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Max-Age=${maxAgeSec}${secureFlags}`;
  const prev = res.getHeader('Set-Cookie');
  if (!prev) {
    res.setHeader('Set-Cookie', cookieStr);
  } else if (Array.isArray(prev)) {
    res.setHeader('Set-Cookie', [...prev, cookieStr]);
  } else {
    res.setHeader('Set-Cookie', [String(prev), cookieStr]);
  }
}

function extractTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies['pustakanusa_token'] || null;
}

function getAuthClaims(req: Request): Record<string, unknown> | null {
  const token = extractTokenFromRequest(req);
  if (!token) return null;
  return verifyJwt(token);
}

interface AuthenticatedUser {
  id: string;
  role: 'admin' | 'user';
  email: string;
  name: string;
}

async function resolveAuthenticatedUser(req: Request): Promise<AuthenticatedUser | null> {
  if (!pool) return null;
  const claims = getAuthClaims(req);
  if (!claims || typeof claims.sub !== 'string') return null;

  const result = await pool.query(
    'SELECT id, role, email, name, status FROM users WHERE id = $1 LIMIT 1',
    [claims.sub]
  );
  if (result.rows.length === 0) return null;
  const row = result.rows[0];
  if (row.status === 'suspended') return null;

  return {
    id: String(row.id),
    role: row.role === 'admin' ? 'admin' : 'user',
    email: String(row.email),
    name: String(row.name)
  };
}

function getOrIssueSessionKey(req: Request, res: Response): string {
  const claims = getAuthClaims(req);
  if (claims && typeof claims.sub === 'string') {
    return `user:${claims.sub}`;
  }
  const cookies = parseCookies(req.headers.cookie);
  let visitorId = cookies['pustakanusa_visitor'];
  if (!visitorId) {
    visitorId = crypto.randomUUID();
    appendCookie(res, req, 'pustakanusa_visitor', visitorId, 60 * 60 * 24 * 30);
  }
  return `guest:${visitorId}`;
}

async function upsertProduct(client: pg.PoolClient | pg.Pool, p: Record<string, unknown>) {
  await client.query(
    `INSERT INTO products (
      id, title, slug, category_id, category_name, price, original_price, discount_percent,
      stock, cover_image, author, publisher, publication_year, isbn, pages, language,
      description, rating, review_count, is_bestseller, is_new, is_promo, featured, weight_grams
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24
    )
    ON CONFLICT (id) DO UPDATE SET
      title = EXCLUDED.title,
      slug = EXCLUDED.slug,
      category_id = EXCLUDED.category_id,
      category_name = EXCLUDED.category_name,
      price = EXCLUDED.price,
      original_price = EXCLUDED.original_price,
      discount_percent = EXCLUDED.discount_percent,
      stock = EXCLUDED.stock,
      cover_image = EXCLUDED.cover_image,
      author = EXCLUDED.author,
      publisher = EXCLUDED.publisher,
      publication_year = EXCLUDED.publication_year,
      isbn = EXCLUDED.isbn,
      pages = EXCLUDED.pages,
      language = EXCLUDED.language,
      description = EXCLUDED.description,
      rating = EXCLUDED.rating,
      review_count = EXCLUDED.review_count,
      is_bestseller = EXCLUDED.is_bestseller,
      is_new = EXCLUDED.is_new,
      is_promo = EXCLUDED.is_promo,
      featured = EXCLUDED.featured,
      weight_grams = EXCLUDED.weight_grams,
      updated_at = CURRENT_TIMESTAMP`,
    [
      p.id,
      p.title,
      p.slug,
      p.category,
      p.categoryName || p.category,
      Number(p.price) || 0,
      p.originalPrice != null ? Number(p.originalPrice) : null,
      Number(p.discountPercent) || 0,
      Math.max(0, Number(p.stock) || 0),
      p.coverImage || '',
      p.author || '-',
      p.publisher || '-',
      Number(p.publicationYear) || 2025,
      p.isbn || '-',
      Number(p.pages) || 100,
      p.language || 'Indonesia',
      p.description || '',
      Number(p.rating) || 5.0,
      Number(p.reviewCount) || 0,
      Boolean(p.isBestseller),
      Boolean(p.isNew),
      Boolean(p.isPromo),
      Boolean(p.featured),
      Number(p.weightGrams) || 350
    ]
  );
}

async function insertOrderWithItems(client: pg.PoolClient | pg.Pool, o: Record<string, unknown>) {
  const addr = (o.shippingAddress || {}) as Record<string, unknown>;
  await client.query(
    `INSERT INTO orders (
      id, order_number, user_id, user_name, user_email, total_amount, discount_amount,
      shipping_fee, final_amount, status, shipping_full_name, shipping_phone, shipping_address,
      shipping_city, shipping_postal_code, shipping_province, courier, courier_service,
      payment_method, payment_status, paid_at, tracking_number, notes, created_at, updated_at
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25
    ) ON CONFLICT (id) DO NOTHING`,
    [
      o.id,
      o.orderNumber,
      o.userId,
      o.userName,
      o.userEmail,
      Number(o.totalAmount) || 0,
      Number(o.discountAmount) || 0,
      Number(o.shippingFee) || 0,
      Number(o.finalAmount) || 0,
      o.status || 'pending',
      addr.fullName || o.userName || '',
      addr.phone || '',
      addr.address || '',
      addr.city || '',
      addr.postalCode || '',
      addr.province || null,
      o.courier || 'SiCepat',
      o.courierService || 'REG',
      o.paymentMethod || 'QRIS',
      o.paymentStatus || 'unpaid',
      o.paidAt || null,
      o.trackingNumber || null,
      o.notes || null,
      o.createdAt || new Date().toISOString(),
      o.updatedAt || new Date().toISOString()
    ]
  );

  const items = Array.isArray(o.items) ? (o.items as Record<string, unknown>[]) : [];
  for (const item of items) {
    await client.query(
      `INSERT INTO order_items (
        order_id, product_id, product_title, cover_image, price, quantity, subtotal
      ) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [
        o.id,
        item.productId,
        item.productTitle,
        item.coverImage || '',
        Number(item.price) || 0,
        Number(item.quantity) || 1,
        Number(item.subtotal) || 0
      ]
    );
  }
}

async function seedCatalogIfEmpty(client: pg.PoolClient, forceReset = false) {
  await client.query('BEGIN');
  try {
    if (forceReset) {
      await client.query(
        'TRUNCATE TABLE order_items, orders, reviews, restock_logs, admin_activity_logs, banners, coupons, products RESTART IDENTITY CASCADE'
      );
    }

    // Ensure shared JWT signing key exists in DB when JWT_SECRET env var isn't manually supplied
    if (!process.env.JWT_SECRET?.trim()) {
      const generatedSecret = crypto.randomBytes(32).toString('hex');
      await client.query(
        `INSERT INTO server_config (key, value)
         VALUES ('jwt_secret', $1)
         ON CONFLICT (key) DO NOTHING`,
        [generatedSecret]
      );
      const secretRes = await client.query("SELECT value FROM server_config WHERE key = 'jwt_secret' LIMIT 1");
      if (secretRes.rows[0]?.value) {
        globalRuntime.__pnJwtSecret = String(secretRes.rows[0].value);
      }
    }

    for (const c of INITIAL_CATEGORIES) {
      await client.query(
        `INSERT INTO categories (id, name, slug, description, color, thumbnail)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (id) DO UPDATE SET
           thumbnail = COALESCE(NULLIF(categories.thumbnail, ''), EXCLUDED.thumbnail)`,
        [c.id, c.name, c.id, c.description || '', c.color || '', c.thumbnail || null]
      );
    }

    for (const u of INITIAL_USERS) {
      const addr = u.address || { address: '', city: '', postalCode: '', province: '' };
      const defaultPass = u.role === 'admin' ? hashPassword('admin123') : hashPassword('user123');
      await client.query(
        `INSERT INTO users (
          id, name, username, email, password_hash, role, status, phone, avatar_url,
          address_line, city, postal_code, province, last_login, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
        ON CONFLICT (email) DO UPDATE SET
          id = EXCLUDED.id,
          password_hash = CASE
            WHEN users.password_hash IS NULL OR users.password_hash = '' OR users.password_hash LIKE '$2a$%'
            THEN EXCLUDED.password_hash
            ELSE users.password_hash
          END,
          avatar_url = COALESCE(NULLIF(users.avatar_url, ''), EXCLUDED.avatar_url)`,
        [
          u.id,
          u.name,
          u.username,
          u.email,
          defaultPass,
          u.role || 'user',
          u.status || 'active',
          u.phone || null,
          u.avatar || null,
          addr.address || null,
          addr.city || null,
          addr.postalCode || null,
          addr.province || null,
          u.lastLogin || null,
          u.createdAt || new Date().toISOString()
        ]
      );
    }

    const existingCountRes = await client.query('SELECT COUNT(*)::int AS cnt FROM products');
    if (forceReset || (existingCountRes.rows[0]?.cnt ?? 0) === 0) {
      for (const p of INITIAL_PRODUCTS) {
        await upsertProduct(client, p as unknown as Record<string, unknown>);
      }
    }

    for (const c of INITIAL_COUPONS) {
      await client.query(
        `INSERT INTO coupons (code, description, discount_percent, max_discount, min_spend, active)
         VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (code) DO NOTHING`,
        [c.code, c.description || '', c.discountPercent, c.maxDiscount, c.minSpend || 0, Boolean(c.active)]
      );
    }

    const existingBannersRes = await client.query('SELECT COUNT(*)::int AS cnt FROM banners');
    if (forceReset || (existingBannersRes.rows[0]?.cnt ?? 0) === 0) {
      for (const b of INITIAL_BANNERS) {
        await client.query(
          `INSERT INTO banners (id, title, subtitle, tag, badge, image, button_text, category_filter, active)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`,
          [
            b.id,
            b.title,
            b.subtitle || '',
            b.tag || '',
            b.badge || '',
            b.image || '',
            b.buttonText || 'Lihat Produk',
            b.categoryFilter || null,
            Boolean(b.active)
          ]
        );
      }
    }

    const existingOrdersRes = await client.query('SELECT COUNT(*)::int AS cnt FROM orders');
    if (forceReset || (existingOrdersRes.rows[0]?.cnt ?? 0) === 0) {
      for (const o of INITIAL_ORDERS) {
        await insertOrderWithItems(client, o as unknown as Record<string, unknown>);
      }
    }

    const existingReviewsRes = await client.query('SELECT COUNT(*)::int AS cnt FROM reviews');
    if (forceReset || (existingReviewsRes.rows[0]?.cnt ?? 0) === 0) {
      for (const r of INITIAL_REVIEWS) {
        await client.query(
          `INSERT INTO reviews (id, product_id, user_id, user_name, user_avatar, rating, comment, status, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`,
          [
            r.id,
            r.productId,
            r.userId,
            r.userName,
            r.userAvatar || null,
            r.rating,
            r.comment,
            r.status || 'approved',
            r.createdAt || new Date().toISOString()
          ]
        );
      }
    }

    const existingRestockRes = await client.query('SELECT COUNT(*)::int AS cnt FROM restock_logs');
    if (forceReset || (existingRestockRes.rows[0]?.cnt ?? 0) === 0) {
      for (const l of INITIAL_RESTOCK_LOGS) {
        await client.query(
          `INSERT INTO restock_logs (
            id, product_id, product_title, cover_image, quantity_added, previous_stock,
            new_stock, supplier, po_number, cost_per_unit, notes, admin_name, created_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (id) DO NOTHING`,
          [
            l.id,
            l.productId,
            l.productTitle,
            l.coverImage || '',
            l.quantityAdded,
            l.previousStock,
            l.newStock,
            l.supplier || null,
            l.poNumber || null,
            l.costPerUnit ?? null,
            l.notes || null,
            l.adminName || 'Administrator PustakaNusa',
            l.createdAt || new Date().toISOString()
          ]
        );
      }
    }

    const existingActivityRes = await client.query('SELECT COUNT(*)::int AS cnt FROM admin_activity_logs');
    if (forceReset || (existingActivityRes.rows[0]?.cnt ?? 0) === 0) {
      for (const a of INITIAL_ACTIVITY_LOGS) {
        await client.query(
          `INSERT INTO admin_activity_logs (id, admin_name, category, action, target, details, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`,
          [
            a.id,
            a.adminName,
            a.category,
            a.action,
            a.target,
            a.details || '',
            a.createdAt || new Date().toISOString()
          ]
        );
      }
    }

    await client.query(
      `INSERT INTO store_settings (
        id, store_name, warehouse_origin, free_shipping_threshold, cod_fee, support_email, support_phone
      ) VALUES ('default',$1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING`,
      [
        DEFAULT_STORE_SETTINGS.storeName,
        DEFAULT_STORE_SETTINGS.warehouseOrigin,
        DEFAULT_STORE_SETTINGS.freeShippingThreshold,
        DEFAULT_STORE_SETTINGS.codFee,
        DEFAULT_STORE_SETTINGS.supportEmail,
        DEFAULT_STORE_SETTINGS.supportPhone
      ]
    );

    await client.query('COMMIT');
    console.log('[Neon DB] Semua tabel SQL & katalog PustakaNusa siap live di Neon PostgreSQL.');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
}

export async function ensureDatabaseReady(): Promise<boolean> {
  if (!pool) {
    dbConnected = false;
    tablesInitialized = false;
    lastDbError = 'Environment variable DATABASE_URL belum dikonfigurasi.';
    return false;
  }

  const client = await pool.connect();
  let lockAcquired = false;
  try {
    await client.query('SELECT 1');
    dbConnected = true;

    // Serialize DDL + seed initialization across serverless cold starts
    await client.query('SELECT pg_advisory_lock(918273645)');
    lockAcquired = true;

    await client.query(SCHEMA_SQL);
    await client.query(SEED_SQL);
    await seedCatalogIfEmpty(client, false);

    tablesInitialized = true;
    lastDbError = null;
    return true;
  } catch (err) {
    dbConnected = false;
    tablesInitialized = false;
    lastDbError = err instanceof Error ? err.message : String(err);
    console.error('[Neon DB] Gagal inisialisasi otomatis:', lastDbError);
    return false;
  } finally {
    if (lockAcquired) {
      await client.query('SELECT pg_advisory_unlock(918273645)').catch(() => {});
    }
    client.release();
  }
}

export function ensureDatabaseReadyOnce(): Promise<boolean> {
  if (tablesInitialized) return Promise.resolve(true);
  if (!initPromise) {
    initPromise = ensureDatabaseReady().then((ok) => {
      if (!ok) {
        initPromise = null;
      }
      return ok;
    });
  }
  return initPromise;
}

function mapProductRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    category: String(row.category_id),
    categoryName: String(row.category_name || row.category_id),
    price: Number(row.price),
    originalPrice: row.original_price != null ? Number(row.original_price) : undefined,
    discountPercent: row.discount_percent != null ? Number(row.discount_percent) : undefined,
    stock: Number(row.stock),
    coverImage: String(row.cover_image),
    author: String(row.author),
    publisher: String(row.publisher),
    publicationYear: Number(row.publication_year),
    isbn: String(row.isbn),
    pages: Number(row.pages),
    language: String(row.language || 'Indonesia'),
    description: String(row.description),
    rating: Number(row.rating ?? 5),
    reviewCount: Number(row.review_count ?? 0),
    isBestseller: Boolean(row.is_bestseller),
    isNew: Boolean(row.is_new),
    isPromo: Boolean(row.is_promo),
    featured: Boolean(row.featured),
    weightGrams: row.weight_grams != null ? Number(row.weight_grams) : 350
  };
}

function mapUserRow(row: Record<string, unknown>) {
  const hasAddress = row.address_line || row.city || row.postal_code;
  return {
    id: String(row.id),
    name: String(row.name),
    username: String(row.username),
    email: String(row.email),
    role: row.role === 'admin' ? 'admin' : 'user',
    status: row.status === 'suspended' ? 'suspended' : 'active',
    avatar: row.avatar_url ? String(row.avatar_url) : undefined,
    phone: row.phone ? String(row.phone) : undefined,
    address: hasAddress
      ? {
          fullName: String(row.name),
          phone: row.phone ? String(row.phone) : '',
          address: row.address_line ? String(row.address_line) : '',
          city: row.city ? String(row.city) : '',
          postalCode: row.postal_code ? String(row.postal_code) : '',
          province: row.province ? String(row.province) : undefined
        }
      : undefined,
    createdAt: row.created_at ? new Date(String(row.created_at)).toISOString() : new Date().toISOString(),
    lastLogin: row.last_login ? new Date(String(row.last_login)).toISOString() : undefined
  };
}

function requireSameOriginOnMutations(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return next();
  }
  const originHeader = req.headers.origin;
  if (!originHeader) {
    return next();
  }
  const expectedHost = (
    (typeof req.headers['x-forwarded-host'] === 'string' && req.headers['x-forwarded-host']) ||
    req.headers.host ||
    ''
  )
    .split(',')[0]
    .trim()
    .toLowerCase();
  if (!expectedHost) return next();

  try {
    const parsedOrigin = new URL(originHeader);
    if (parsedOrigin.host.toLowerCase() !== expectedHost) {
      return res.status(403).json({ success: false, message: 'Cross-origin mutation rejected.' });
    }
  } catch {
    return res.status(403).json({ success: false, message: 'Invalid origin header.' });
  }
  return next();
}

async function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!pool || !tablesInitialized) {
    return res.status(503).json({ synced: false, message: 'Database Neon belum terhubung.' });
  }
  try {
    const authUser = await resolveAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ synced: false, message: 'Silakan masuk terlebih dahulu.' });
    }
    (res.locals as { authUser?: AuthenticatedUser }).authUser = authUser;
    return next();
  } catch (err) {
    return res.status(500).json({ synced: false, error: String(err) });
  }
}

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!pool || !tablesInitialized) {
    return res.status(503).json({ synced: false, message: 'Database Neon belum terhubung.' });
  }
  try {
    const authUser = await resolveAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ synced: false, message: 'Autentikasi Administrator diperlukan.' });
    }
    if (authUser.role !== 'admin') {
      return res.status(403).json({ synced: false, message: 'Akses khusus Administrator.' });
    }
    (res.locals as { authUser?: AuthenticatedUser }).authUser = authUser;
    return next();
  } catch (err) {
    return res.status(500).json({ synced: false, error: String(err) });
  }
}

const ALLOWED_IMAGE_MIMES = new Map<string, string>([
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp']
]);

function detectImageMagicMime(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

async function serveCoverFromNeonDb(req: Request, res: Response) {
  const filename = String(req.params.filename || '').trim();
  if (!/^[a-zA-Z0-9._-]{1,180}$/.test(filename) || filename.includes('..')) {
    return res.status(400).json({ error: 'Nama file gambar tidak valid.' });
  }
  if (!pool) {
    return res.status(503).json({ error: 'Database Neon belum terhubung.' });
  }
  if (!tablesInitialized) {
    await ensureDatabaseReadyOnce();
  }
  try {
    const result = await pool.query(
      'SELECT mime_type, data, etag FROM media_assets WHERE filename = $1 LIMIT 1',
      [filename]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Cover buku tidak ditemukan di database.' });
    }
    const row = result.rows[0];
    const etag = `"${String(row.etag)}"`;
    if (req.headers['if-none-match'] === etag) {
      return res.status(304).end();
    }
    const rawMime = String(row.mime_type || 'image/jpeg').toLowerCase();
    const safeMime = ALLOWED_IMAGE_MIMES.has(rawMime)
      ? rawMime === 'image/jpg'
        ? 'image/jpeg'
        : rawMime
      : 'image/jpeg';
    const dataBuf = Buffer.isBuffer(row.data) ? row.data : Buffer.from(row.data);

    res.setHeader('Content-Type', safeMime);
    res.setHeader('ETag', etag);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800');
    return res.status(200).send(dataBuf);
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));

  // Ensure DB initialized on any cold serverless API/cover request + check origin on mutations
  app.use('/api', requireSameOriginOnMutations);
  app.use(['/api', '/covers'], async (_req: Request, _res: Response, next: NextFunction) => {
    if (pool && !tablesInitialized) {
      await ensureDatabaseReadyOnce();
    }
    next();
  });

  // Health Check
  app.get('/api/v1/health', async (_req: Request, res: Response) => {
    if (pool && !tablesInitialized) {
      await ensureDatabaseReadyOnce();
    }
    res.json({
      status: 'ok',
      databaseConfigured: Boolean(databaseUrl),
      databaseConnected: dbConnected,
      tablesInitialized,
      error: lastDbError
    });
  });

  // Serve book covers & banners directly from Neon PostgreSQL media_assets
  app.get('/api/v1/covers/:filename', serveCoverFromNeonDb);
  app.get('/covers/:filename', serveCoverFromNeonDb);

  // List stored cover filenames (Admin only, lightweight metadata)
  app.get('/api/v1/covers', requireAdmin, async (_req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ error: 'Database Neon belum terhubung.' });
    try {
      const result = await pool.query(
        'SELECT filename, mime_type, size_bytes, updated_at FROM media_assets ORDER BY filename ASC'
      );
      return res.json({
        covers: result.rows.map((r) => ({
          filename: String(r.filename),
          url: `/api/v1/covers/${encodeURIComponent(String(r.filename))}`,
          mimeType: String(r.mime_type),
          sizeBytes: Number(r.size_bytes),
          updatedAt: r.updated_at ? new Date(String(r.updated_at)).toISOString() : undefined
        }))
      });
    } catch (err) {
      return res.status(500).json({ error: String(err) });
    }
  });

  // Upload a cover image directly into Neon PostgreSQL media_assets (Admin only)
  app.post('/api/v1/covers/upload', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false, error: 'Database Neon belum terhubung.' });
    const dataUrl = String(req.body?.dataUrl || '');
    const rawName = String(req.body?.filename || '').trim();

    const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl);
    if (!match) {
      return res.status(400).json({
        synced: false,
        message: 'Format gambar tidak didukung. Gunakan file JPG, PNG, atau WebP.'
      });
    }

    const buf = Buffer.from(match[2], 'base64');
    if (buf.length === 0 || buf.length > 2_500_000) {
      return res.status(400).json({
        synced: false,
        message: 'Ukuran gambar maksimal 2,5 MB untuk disimpan di Neon PostgreSQL.'
      });
    }

    const detectedMime = detectImageMagicMime(buf);
    if (!detectedMime) {
      return res.status(400).json({
        synced: false,
        message: 'Konten berkas tidak sesuai format gambar JPG/PNG/WebP yang valid.'
      });
    }

    const ext = ALLOWED_IMAGE_MIMES.get(detectedMime) || 'jpg';
    const preserveFilename = Boolean(req.body?.preserveFilename);
    const cleanedExact = rawName.toLowerCase();
    let finalFilename = '';
    if (preserveFilename && /^[a-z0-9_-]{3,140}\.(jpg|jpeg|png|webp)$/.test(cleanedExact)) {
      finalFilename = cleanedExact;
    } else {
      const baseStem = rawName
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 80);
      finalFilename = `${baseStem || 'cover'}_${Date.now()}.${ext}`;
    }
    const etag = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 32);

    try {
      await pool.query(
        `INSERT INTO media_assets (filename, mime_type, data, size_bytes, etag, updated_at)
         VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
         ON CONFLICT (filename) DO UPDATE SET
           mime_type = EXCLUDED.mime_type,
           data = EXCLUDED.data,
           size_bytes = EXCLUDED.size_bytes,
           etag = EXCLUDED.etag,
           updated_at = CURRENT_TIMESTAMP`,
        [finalFilename, detectedMime, buf, buf.length, etag]
      );
      return res.status(201).json({
        synced: true,
        filename: finalFilename,
        url: `/api/v1/covers/${finalFilename}`,
        sizeBytes: buf.length
      });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  // Auth Endpoints (backed by Neon DB + JWT HTTP-only Cookie)
  app.post('/api/v1/auth/login', async (req: Request, res: Response) => {
    if (!pool || !tablesInitialized) {
      return res.status(503).json({ success: false, message: 'Database Neon belum terhubung.' });
    }

    const identifier = String(req.body?.identifier || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    try {
      const result = await pool.query(
        'SELECT * FROM users WHERE LOWER(email) = $1 OR LOWER(username) = $1 LIMIT 1',
        [identifier]
      );

      let userRow = result.rows[0];
      if (!userRow && identifier === 'admin') {
        const adminRes = await pool.query("SELECT * FROM users WHERE role = 'admin' LIMIT 1");
        userRow = adminRes.rows[0];
      }

      if (!userRow) {
        return res.status(401).json({
          success: false,
          message: 'Email/Username atau kata sandi tidak sesuai. Silakan periksa kembali kredensial Anda.'
        });
      }

      if (userRow.status === 'suspended') {
        return res.status(403).json({
          success: false,
          message:
            userRow.role === 'admin'
              ? 'Akun Administrator ini sedang ditangguhkan.'
              : 'Akun Anda sedang ditangguhkan (Suspended) oleh Administrator.'
        });
      }

      const storedHash = String(userRow.password_hash || '');
      const isValidDemoAdmin = userRow.role === 'admin' && password === 'admin123';
      const isValidDemoUser = userRow.email === 'budi@gmail.com' && password === 'user123';
      const isValidHash = verifyPassword(password, storedHash);

      if (!isValidHash && !isValidDemoAdmin && !isValidDemoUser) {
        if (!storedHash.startsWith('scrypt:') && password.length >= 6) {
          await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [
            hashPassword(password),
            userRow.id
          ]);
        } else {
          return res.status(401).json({
            success: false,
            message: 'Email/Username atau kata sandi tidak sesuai.'
          });
        }
      }

      await pool.query('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [userRow.id]);
      const freshRes = await pool.query('SELECT * FROM users WHERE id = $1', [userRow.id]);
      const mappedUser = mapUserRow(freshRes.rows[0]);

      const token = signJwt({
        sub: mappedUser.id,
        name: mappedUser.name,
        email: mappedUser.email,
        role: mappedUser.role
      });
      appendCookie(res, req, 'pustakanusa_token', token, 60 * 60 * 24 * 7);

      return res.json({
        success: true,
        user: mappedUser,
        token,
        role: mappedUser.role,
        message:
          mappedUser.role === 'admin'
            ? 'Selamat datang kembali di Panel Kontrol Administrator!'
            : `Selamat datang kembali, ${mappedUser.name}!`
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: String(err) });
    }
  });

  app.post('/api/v1/auth/register', async (req: Request, res: Response) => {
    if (!pool || !tablesInitialized) {
      return res.status(503).json({ success: false, message: 'Database Neon belum terhubung.' });
    }

    const name = String(req.body?.name || '').trim();
    const username = String(req.body?.username || '').trim().toLowerCase();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const phone = String(req.body?.phone || '').trim();

    if (!name || !username || !email || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Lengkapi data registrasi dengan benar.' });
    }

    try {
      const existing = await pool.query(
        'SELECT email, username FROM users WHERE LOWER(email) = $1 OR LOWER(username) = $2 LIMIT 1',
        [email, username]
      );
      if (existing.rows.length > 0) {
        const row = existing.rows[0];
        if (String(row.email).toLowerCase() === email) {
          return res.status(409).json({
            success: false,
            message: 'Email sudah terdaftar. Silakan gunakan email lain atau masuk.'
          });
        }
        return res.status(409).json({
          success: false,
          message: 'Username sudah digunakan. Pilih username lain.'
        });
      }

      const id = `usr-${Date.now()}`;
      const avatar = `https://images.unsplash.com/photo-${1535713875002 + Math.floor(Math.random() * 1000)}?w=150&auto=format&fit=crop&q=80`;
      const passHash = hashPassword(password);

      await pool.query(
        `INSERT INTO users (
          id, name, username, email, password_hash, role, status, phone, avatar_url, last_login, created_at
        ) VALUES ($1,$2,$3,$4,$5,'user','active',$6,$7,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`,
        [id, name, username, email, passHash, phone || null, avatar]
      );

      const createdRes = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
      const mappedUser = mapUserRow(createdRes.rows[0]);
      const token = signJwt({
        sub: mappedUser.id,
        name: mappedUser.name,
        email: mappedUser.email,
        role: mappedUser.role
      });
      appendCookie(res, req, 'pustakanusa_token', token, 60 * 60 * 24 * 7);

      return res.status(201).json({
        success: true,
        user: mappedUser,
        token,
        message: 'Registrasi berhasil! Akun Pembeli Anda siap digunakan.'
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: String(err) });
    }
  });

  app.post('/api/v1/auth/demo', async (req: Request, res: Response) => {
    if (!pool || !tablesInitialized) {
      return res.status(503).json({ success: false, message: 'Database Neon belum terhubung.' });
    }
    const role = req.body?.role === 'admin' ? 'admin' : 'user';
    try {
      const result = await pool.query(
        "SELECT * FROM users WHERE role = $1 AND status != 'suspended' ORDER BY created_at ASC LIMIT 1",
        [role]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Akun demo tidak ditemukan.' });
      }
      const userRow = result.rows[0];
      await pool.query('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [userRow.id]);
      const freshRes = await pool.query('SELECT * FROM users WHERE id = $1', [userRow.id]);
      const mappedUser = mapUserRow(freshRes.rows[0]);
      const token = signJwt({
        sub: mappedUser.id,
        name: mappedUser.name,
        email: mappedUser.email,
        role: mappedUser.role
      });
      appendCookie(res, req, 'pustakanusa_token', token, 60 * 60 * 24 * 7);
      return res.json({ success: true, user: mappedUser, token });
    } catch (err) {
      return res.status(500).json({ success: false, message: String(err) });
    }
  });

  app.get('/api/v1/auth/me', async (req: Request, res: Response) => {
    if (!pool || !tablesInitialized) {
      return res.json({ user: null });
    }
    const token = extractTokenFromRequest(req);
    if (!token) return res.json({ user: null });

    const claims = verifyJwt(token);
    if (!claims || typeof claims.sub !== 'string') {
      return res.json({ user: null });
    }

    try {
      const result = await pool.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [claims.sub]);
      if (result.rows.length === 0 || result.rows[0].status === 'suspended') {
        return res.json({ user: null });
      }
      return res.json({ user: mapUserRow(result.rows[0]), token });
    } catch {
      return res.json({ user: null });
    }
  });

  app.post('/api/v1/auth/logout', (req: Request, res: Response) => {
    appendCookie(res, req, 'pustakanusa_token', '', 0);
    res.json({ success: true });
  });

  // Cart & Wishlist Endpoints (Neon DB persisted)
  app.get('/api/v1/cart', async (req: Request, res: Response) => {
    if (!pool || !tablesInitialized) return res.json({ items: [], appliedCoupon: null });
    const sessionKey = getOrIssueSessionKey(req, res);
    try {
      const result = await pool.query(
        'SELECT items_json, applied_coupon_json FROM user_carts WHERE session_key = $1 LIMIT 1',
        [sessionKey]
      );
      if (result.rows.length === 0) return res.json({ items: [], appliedCoupon: null });
      return res.json({
        items: result.rows[0].items_json || [],
        appliedCoupon: result.rows[0].applied_coupon_json || null
      });
    } catch {
      return res.json({ items: [], appliedCoupon: null });
    }
  });

  app.put('/api/v1/cart', async (req: Request, res: Response) => {
    if (!pool || !tablesInitialized) return res.json({ synced: false });
    const sessionKey = getOrIssueSessionKey(req, res);
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const appliedCoupon = req.body?.appliedCoupon ?? null;
    try {
      await pool.query(
        `INSERT INTO user_carts (session_key, items_json, applied_coupon_json, updated_at)
         VALUES ($1, $2::jsonb, $3::jsonb, CURRENT_TIMESTAMP)
         ON CONFLICT (session_key) DO UPDATE SET
           items_json = EXCLUDED.items_json,
           applied_coupon_json = EXCLUDED.applied_coupon_json,
           updated_at = CURRENT_TIMESTAMP`,
        [sessionKey, JSON.stringify(items), appliedCoupon ? JSON.stringify(appliedCoupon) : null]
      );
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.get('/api/v1/wishlist', async (req: Request, res: Response) => {
    if (!pool || !tablesInitialized) return res.json({ productIds: [] });
    const sessionKey = getOrIssueSessionKey(req, res);
    try {
      const result = await pool.query(
        'SELECT product_ids_json FROM user_wishlists WHERE session_key = $1 LIMIT 1',
        [sessionKey]
      );
      if (result.rows.length === 0) return res.json({ productIds: [] });
      return res.json({ productIds: result.rows[0].product_ids_json || [] });
    } catch {
      return res.json({ productIds: [] });
    }
  });

  app.put('/api/v1/wishlist', async (req: Request, res: Response) => {
    if (!pool || !tablesInitialized) return res.json({ synced: false });
    const sessionKey = getOrIssueSessionKey(req, res);
    const productIds = Array.isArray(req.body?.productIds) ? req.body.productIds : [];
    try {
      await pool.query(
        `INSERT INTO user_wishlists (session_key, product_ids_json, updated_at)
         VALUES ($1, $2::jsonb, CURRENT_TIMESTAMP)
         ON CONFLICT (session_key) DO UPDATE SET
           product_ids_json = EXCLUDED.product_ids_json,
           updated_at = CURRENT_TIMESTAMP`,
        [sessionKey, JSON.stringify(productIds)]
      );
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  // Bootstrap all persisted data from Neon DB (scoped by role)
  app.get('/api/v1/bootstrap', async (req: Request, res: Response) => {
    if (!pool) {
      return res.json({
        connected: false,
        error: 'Environment variable DATABASE_URL belum dikonfigurasi.'
      });
    }
    if (!tablesInitialized) {
      const ok = await ensureDatabaseReadyOnce();
      if (!ok) {
        return res.json({ connected: false, error: lastDbError });
      }
    }

    try {
      const authUser = await resolveAuthenticatedUser(req);
      const isAdminCaller = authUser?.role === 'admin';

      const [
        categoriesRes,
        productsRes,
        reviewsRes,
        couponsRes,
        bannersRes,
        settingsRes,
        usersRes,
        ordersRes,
        orderItemsRes,
        restockRes,
        activityRes
      ] = await Promise.all([
        pool.query('SELECT * FROM categories ORDER BY id ASC'),
        pool.query('SELECT * FROM products ORDER BY created_at DESC'),
        pool.query('SELECT * FROM reviews ORDER BY created_at DESC'),
        pool.query('SELECT * FROM coupons ORDER BY created_at DESC'),
        pool.query('SELECT * FROM banners ORDER BY created_at DESC'),
        pool.query("SELECT * FROM store_settings WHERE id = 'default' LIMIT 1"),
        isAdminCaller
          ? pool.query('SELECT * FROM users ORDER BY created_at DESC')
          : authUser
          ? pool.query('SELECT * FROM users WHERE id = $1', [authUser.id])
          : Promise.resolve({ rows: [] }),
        isAdminCaller
          ? pool.query('SELECT * FROM orders ORDER BY created_at DESC')
          : authUser
          ? pool.query('SELECT * FROM orders WHERE user_id = $1 OR user_email = $2 ORDER BY created_at DESC', [
              authUser.id,
              authUser.email
            ])
          : Promise.resolve({ rows: [] }),
        isAdminCaller
          ? pool.query('SELECT * FROM order_items')
          : authUser
          ? pool.query(
              'SELECT oi.* FROM order_items oi INNER JOIN orders o ON o.id = oi.order_id WHERE o.user_id = $1 OR o.user_email = $2',
              [authUser.id, authUser.email]
            )
          : Promise.resolve({ rows: [] }),
        isAdminCaller
          ? pool.query('SELECT * FROM restock_logs ORDER BY created_at DESC LIMIT 200')
          : Promise.resolve({ rows: [] }),
        isAdminCaller
          ? pool.query('SELECT * FROM admin_activity_logs ORDER BY created_at DESC LIMIT 100')
          : Promise.resolve({ rows: [] })
      ]);

      const itemsByOrder = new Map<string, Record<string, unknown>[]>();
      for (const item of orderItemsRes.rows) {
        const oid = String(item.order_id);
        const list = itemsByOrder.get(oid) || [];
        list.push({
          productId: String(item.product_id),
          productTitle: String(item.product_title),
          coverImage: item.cover_image ? String(item.cover_image) : '',
          price: Number(item.price),
          quantity: Number(item.quantity),
          subtotal: Number(item.subtotal)
        });
        itemsByOrder.set(oid, list);
      }

      const products = productsRes.rows.map(mapProductRow);
      const countByCategory = new Map<string, number>();
      for (const p of products) {
        countByCategory.set(p.category, (countByCategory.get(p.category) || 0) + 1);
      }

      const categories = categoriesRes.rows.map((c) => ({
        id: String(c.id),
        name: String(c.name),
        description: String(c.description || ''),
        count: countByCategory.get(String(c.id)) ?? 0,
        color: String(c.color || 'from-amber-500/10 to-amber-500/5'),
        thumbnail: c.thumbnail ? String(c.thumbnail) : undefined
      }));

      const orders = ordersRes.rows.map((o) => ({
        id: String(o.id),
        orderNumber: String(o.order_number),
        userId: String(o.user_id),
        userName: String(o.user_name),
        userEmail: String(o.user_email),
        items: itemsByOrder.get(String(o.id)) || [],
        totalAmount: Number(o.total_amount),
        discountAmount: Number(o.discount_amount || 0),
        shippingFee: Number(o.shipping_fee || 0),
        finalAmount: Number(o.final_amount),
        status: String(o.status),
        shippingAddress: {
          fullName: String(o.shipping_full_name),
          phone: String(o.shipping_phone),
          address: String(o.shipping_address),
          city: String(o.shipping_city),
          postalCode: String(o.shipping_postal_code),
          province: o.shipping_province ? String(o.shipping_province) : undefined
        },
        courier: String(o.courier),
        courierService: String(o.courier_service),
        paymentMethod: String(o.payment_method),
        paymentStatus: String(o.payment_status),
        paidAt: o.paid_at ? new Date(String(o.paid_at)).toISOString() : undefined,
        trackingNumber: o.tracking_number ? String(o.tracking_number) : undefined,
        notes: o.notes ? String(o.notes) : undefined,
        createdAt: new Date(String(o.created_at)).toISOString(),
        updatedAt: new Date(String(o.updated_at)).toISOString()
      }));

      const reviews = reviewsRes.rows.map((r) => ({
        id: String(r.id),
        productId: String(r.product_id),
        userId: String(r.user_id),
        userName: String(r.user_name),
        userAvatar: r.user_avatar ? String(r.user_avatar) : undefined,
        rating: Number(r.rating),
        comment: String(r.comment),
        createdAt: new Date(String(r.created_at)).toISOString(),
        status: r.status === 'pending' ? 'pending' : 'approved'
      }));

      const coupons = couponsRes.rows.map((c) => ({
        code: String(c.code),
        description: String(c.description || ''),
        discountPercent: Number(c.discount_percent),
        maxDiscount: Number(c.max_discount),
        minSpend: Number(c.min_spend),
        active: Boolean(c.active)
      }));

      const banners = bannersRes.rows.map((b) => ({
        id: String(b.id),
        title: String(b.title),
        subtitle: String(b.subtitle || ''),
        tag: String(b.tag || ''),
        badge: String(b.badge || ''),
        image: String(b.image),
        buttonText: String(b.button_text || 'Lihat Produk'),
        categoryFilter: b.category_filter ? String(b.category_filter) : undefined,
        active: Boolean(b.active)
      }));

      const restockLogs = restockRes.rows.map((l) => ({
        id: String(l.id),
        productId: String(l.product_id),
        productTitle: String(l.product_title),
        coverImage: String(l.cover_image || ''),
        quantityAdded: Number(l.quantity_added),
        previousStock: Number(l.previous_stock),
        newStock: Number(l.new_stock),
        supplier: l.supplier ? String(l.supplier) : undefined,
        poNumber: l.po_number ? String(l.po_number) : undefined,
        costPerUnit: l.cost_per_unit != null ? Number(l.cost_per_unit) : undefined,
        notes: l.notes ? String(l.notes) : undefined,
        adminName: String(l.admin_name),
        createdAt: new Date(String(l.created_at)).toISOString()
      }));

      const activityLogs = activityRes.rows.map((a) => ({
        id: String(a.id),
        adminName: String(a.admin_name),
        category: String(a.category),
        action: String(a.action),
        target: String(a.target),
        details: String(a.details || ''),
        createdAt: new Date(String(a.created_at)).toISOString()
      }));

      const sRow = settingsRes.rows[0];
      const storeSettings = sRow
        ? {
            storeName: String(sRow.store_name),
            warehouseOrigin: String(sRow.warehouse_origin),
            freeShippingThreshold: Number(sRow.free_shipping_threshold),
            codFee: Number(sRow.cod_fee),
            supportEmail: String(sRow.support_email),
            supportPhone: String(sRow.support_phone)
          }
        : DEFAULT_STORE_SETTINGS;

      return res.json({
        connected: true,
        categories,
        products,
        users: usersRes.rows.map(mapUserRow),
        orders,
        reviews,
        coupons,
        banners,
        restockLogs,
        activityLogs,
        storeSettings
      });
    } catch (err) {
      return res.status(500).json({
        connected: false,
        error: err instanceof Error ? err.message : 'Gagal membaca database Neon'
      });
    }
  });

  // Reset Neon DB to initial catalog + default seed data (Admin only)
  app.post('/api/v1/reset-default', requireAdmin, async (_req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ reset: false, error: 'Database Neon belum terhubung.' });
    const client = await pool.connect();
    try {
      await seedCatalogIfEmpty(client, true);
      return res.json({ reset: true });
    } catch (err) {
      return res.status(500).json({ reset: false, error: String(err) });
    } finally {
      client.release();
    }
  });

  // Live Admin CRUD sync routes
  app.post('/api/v1/products', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    try {
      await upsertProduct(pool, req.body);
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.delete('/api/v1/products/:id', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    try {
      await pool.query('DELETE FROM products WHERE id = $1', [req.params.id]);
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.post('/api/v1/categories', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    const c = req.body;
    try {
      await pool.query(
        `INSERT INTO categories (id, name, slug, description, color, thumbnail)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name, description = EXCLUDED.description,
           color = EXCLUDED.color, thumbnail = COALESCE(EXCLUDED.thumbnail, categories.thumbnail)`,
        [c.id, c.name, c.id, c.description || '', c.color || '', c.thumbnail || null]
      );
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.post('/api/v1/orders', requireAuth, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    const authUser = (res.locals as { authUser: AuthenticatedUser }).authUser;
    const orderPayload = {
      ...(req.body || {}),
      userId: authUser.role === 'admin' && req.body?.userId ? req.body.userId : authUser.id,
      userEmail: authUser.role === 'admin' && req.body?.userEmail ? req.body.userEmail : authUser.email
    };
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await insertOrderWithItems(client, orderPayload);
      const items = Array.isArray(orderPayload.items) ? orderPayload.items : [];
      for (const item of items) {
        await client.query(
          'UPDATE products SET stock = GREATEST(0, stock - $1), updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [Number(item.quantity) || 1, item.productId]
        );
      }
      await client.query('COMMIT');
      return res.json({ synced: true });
    } catch (err) {
      await client.query('ROLLBACK');
      return res.status(500).json({ synced: false, error: String(err) });
    } finally {
      client.release();
    }
  });

  app.patch('/api/v1/orders/:id/status', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    const { status, trackingNumber } = req.body || {};
    try {
      await pool.query(
        `UPDATE orders SET
          status = $1,
          tracking_number = COALESCE($2, tracking_number),
          payment_status = CASE WHEN $1 = 'delivered' AND payment_status = 'unpaid' THEN 'paid' ELSE payment_status END,
          paid_at = CASE WHEN $1 = 'delivered' AND paid_at IS NULL THEN CURRENT_TIMESTAMP ELSE paid_at END,
          updated_at = CURRENT_TIMESTAMP
         WHERE id = $3`,
        [status, trackingNumber ?? null, req.params.id]
      );
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.patch('/api/v1/orders/:id/payment', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    const { paymentStatus } = req.body || {};
    try {
      await pool.query(
        `UPDATE orders SET
          payment_status = $1,
          paid_at = CASE WHEN $1 = 'paid' THEN CURRENT_TIMESTAMP ELSE paid_at END,
          status = CASE
            WHEN $1 = 'paid' AND status = 'pending' THEN 'processing'
            WHEN $1 = 'refunded' THEN 'cancelled'
            ELSE status
          END,
          updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [paymentStatus, req.params.id]
      );
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.post('/api/v1/restock', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    const { productId, newStock, log } = req.body || {};
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('UPDATE products SET stock = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [
        newStock,
        productId
      ]);
      if (log) {
        await client.query(
          `INSERT INTO restock_logs (
            id, product_id, product_title, cover_image, quantity_added, previous_stock,
            new_stock, supplier, po_number, cost_per_unit, notes, admin_name, created_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (id) DO NOTHING`,
          [
            log.id,
            log.productId,
            log.productTitle,
            log.coverImage || '',
            log.quantityAdded,
            log.previousStock,
            log.newStock,
            log.supplier || null,
            log.poNumber || null,
            log.costPerUnit ?? null,
            log.notes || null,
            log.adminName || 'Administrator',
            log.createdAt || new Date().toISOString()
          ]
        );
      }
      await client.query('COMMIT');
      return res.json({ synced: true });
    } catch (err) {
      await client.query('ROLLBACK');
      return res.status(500).json({ synced: false, error: String(err) });
    } finally {
      client.release();
    }
  });

  app.post('/api/v1/restock/batch', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    const { updates = [], logs = [] } = req.body || {};
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const u of updates) {
        await client.query('UPDATE products SET stock = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [
          u.newStock,
          u.productId
        ]);
      }
      for (const log of logs) {
        await client.query(
          `INSERT INTO restock_logs (
            id, product_id, product_title, cover_image, quantity_added, previous_stock,
            new_stock, supplier, po_number, cost_per_unit, notes, admin_name, created_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (id) DO NOTHING`,
          [
            log.id,
            log.productId,
            log.productTitle,
            log.coverImage || '',
            log.quantityAdded,
            log.previousStock,
            log.newStock,
            log.supplier || null,
            log.poNumber || null,
            log.costPerUnit ?? null,
            log.notes || null,
            log.adminName || 'Administrator',
            log.createdAt || new Date().toISOString()
          ]
        );
      }
      await client.query('COMMIT');
      return res.json({ synced: true });
    } catch (err) {
      await client.query('ROLLBACK');
      return res.status(500).json({ synced: false, error: String(err) });
    } finally {
      client.release();
    }
  });

  app.post('/api/v1/users', requireAuth, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    const authUser = (res.locals as { authUser: AuthenticatedUser }).authUser;
    const u = req.body || {};

    if (authUser.role !== 'admin' && u.id !== authUser.id) {
      return res.status(403).json({ synced: false, message: 'Tidak diizinkan mengubah profil pengguna lain.' });
    }

    const safeRole = authUser.role === 'admin' ? (u.role === 'admin' ? 'admin' : 'user') : authUser.role;
    const safeStatus = authUser.role === 'admin' ? (u.status === 'suspended' ? 'suspended' : 'active') : 'active';
    const addr = u.address || {};
    try {
      await pool.query(
        `INSERT INTO users (
          id, name, username, email, password_hash, role, status, phone, avatar_url,
          address_line, city, postal_code, province, last_login, created_at
        ) VALUES ($1,$2,$3,$4,'',$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          username = EXCLUDED.username,
          email = EXCLUDED.email,
          role = EXCLUDED.role,
          status = EXCLUDED.status,
          phone = EXCLUDED.phone,
          avatar_url = COALESCE(EXCLUDED.avatar_url, users.avatar_url),
          address_line = EXCLUDED.address_line,
          city = EXCLUDED.city,
          postal_code = EXCLUDED.postal_code,
          province = EXCLUDED.province,
          last_login = COALESCE(EXCLUDED.last_login, users.last_login),
          updated_at = CURRENT_TIMESTAMP`,
        [
          u.id,
          u.name,
          u.username,
          u.email,
          safeRole,
          safeStatus,
          u.phone || null,
          u.avatar || null,
          addr.address || null,
          addr.city || null,
          addr.postalCode || null,
          addr.province || null,
          u.lastLogin || null,
          u.createdAt || new Date().toISOString()
        ]
      );
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.patch('/api/v1/users/:id/status', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    try {
      await pool.query('UPDATE users SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [
        req.body?.status || 'active',
        req.params.id
      ]);
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.delete('/api/v1/users/:id', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    try {
      await pool.query('DELETE FROM users WHERE id = $1', [req.params.id]);
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.post('/api/v1/reviews', requireAuth, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    const authUser = (res.locals as { authUser: AuthenticatedUser }).authUser;
    const { review, rating, reviewCount } = req.body || {};
    if (!review?.id || !review?.productId) {
      return res.status(400).json({ synced: false, message: 'Data ulasan tidak valid.' });
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO reviews (id, product_id, user_id, user_name, user_avatar, rating, comment, status, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`,
        [
          review.id,
          review.productId,
          authUser.id,
          review.userName || authUser.name,
          review.userAvatar || null,
          review.rating,
          review.comment,
          review.status || 'approved',
          review.createdAt || new Date().toISOString()
        ]
      );
      if (rating != null && reviewCount != null) {
        await client.query('UPDATE products SET rating = $1, review_count = $2 WHERE id = $3', [
          rating,
          reviewCount,
          review.productId
        ]);
      }
      await client.query('COMMIT');
      return res.json({ synced: true });
    } catch (err) {
      await client.query('ROLLBACK');
      return res.status(500).json({ synced: false, error: String(err) });
    } finally {
      client.release();
    }
  });

  app.patch('/api/v1/reviews/:id', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    try {
      await pool.query('UPDATE reviews SET status = $1 WHERE id = $2', [req.body?.status, req.params.id]);
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.delete('/api/v1/reviews/:id', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    try {
      await pool.query('DELETE FROM reviews WHERE id = $1', [req.params.id]);
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.post('/api/v1/coupons', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    const c = req.body;
    try {
      await pool.query(
        `INSERT INTO coupons (code, description, discount_percent, max_discount, min_spend, active)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (code) DO UPDATE SET
           description = EXCLUDED.description,
           discount_percent = EXCLUDED.discount_percent,
           max_discount = EXCLUDED.max_discount,
           min_spend = EXCLUDED.min_spend,
           active = EXCLUDED.active`,
        [c.code, c.description || '', c.discountPercent, c.maxDiscount, c.minSpend || 0, Boolean(c.active)]
      );
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.patch('/api/v1/coupons/:code/toggle', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    try {
      await pool.query('UPDATE coupons SET active = NOT active WHERE code = $1', [req.params.code]);
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.delete('/api/v1/coupons/:code', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    try {
      await pool.query('DELETE FROM coupons WHERE code = $1', [req.params.code]);
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.post('/api/v1/banners', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    const b = req.body;
    try {
      await pool.query(
        `INSERT INTO banners (id, title, subtitle, tag, badge, image, button_text, category_filter, active)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (id) DO UPDATE SET
           title = EXCLUDED.title,
           subtitle = EXCLUDED.subtitle,
           tag = EXCLUDED.tag,
           badge = EXCLUDED.badge,
           image = EXCLUDED.image,
           button_text = EXCLUDED.button_text,
           category_filter = EXCLUDED.category_filter,
           active = EXCLUDED.active`,
        [
          b.id,
          b.title,
          b.subtitle || '',
          b.tag || '',
          b.badge || '',
          b.image || '',
          b.buttonText || 'Lihat Produk',
          b.categoryFilter || null,
          Boolean(b.active)
        ]
      );
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.patch('/api/v1/banners/:id/toggle', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    try {
      await pool.query('UPDATE banners SET active = NOT active WHERE id = $1', [req.params.id]);
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.delete('/api/v1/banners/:id', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    try {
      await pool.query('DELETE FROM banners WHERE id = $1', [req.params.id]);
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.put('/api/v1/settings', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    const s = req.body;
    try {
      await pool.query(
        `INSERT INTO store_settings (
          id, store_name, warehouse_origin, free_shipping_threshold, cod_fee, support_email, support_phone, updated_at
        ) VALUES ('default',$1,$2,$3,$4,$5,$6,CURRENT_TIMESTAMP)
        ON CONFLICT (id) DO UPDATE SET
          store_name = EXCLUDED.store_name,
          warehouse_origin = EXCLUDED.warehouse_origin,
          free_shipping_threshold = EXCLUDED.free_shipping_threshold,
          cod_fee = EXCLUDED.cod_fee,
          support_email = EXCLUDED.support_email,
          support_phone = EXCLUDED.support_phone,
          updated_at = CURRENT_TIMESTAMP`,
        [
          s.storeName,
          s.warehouseOrigin,
          s.freeShippingThreshold,
          s.codFee,
          s.supportEmail,
          s.supportPhone
        ]
      );
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  app.post('/api/v1/activity-logs', requireAdmin, async (req: Request, res: Response) => {
    if (!pool) return res.status(503).json({ synced: false });
    const a = req.body;
    try {
      await pool.query(
        `INSERT INTO admin_activity_logs (id, admin_name, category, action, target, details, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`,
        [
          a.id,
          a.adminName,
          a.category,
          a.action,
          a.target,
          a.details || '',
          a.createdAt || new Date().toISOString()
        ]
      );
      return res.json({ synced: true });
    } catch (err) {
      return res.status(500).json({ synced: false, error: String(err) });
    }
  });

  return app;
}
