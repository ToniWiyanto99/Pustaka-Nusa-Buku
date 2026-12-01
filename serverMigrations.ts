export const SCHEMA_SQL = `
-- Migration 001: Initial Schema for PustakaNusa Neon PostgreSQL Database

CREATE TABLE IF NOT EXISTS server_config (
    key VARCHAR(100) PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(100) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name VARCHAR(255) NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL DEFAULT '',
    role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
    phone VARCHAR(50),
    avatar_url TEXT,
    address_line TEXT,
    city VARCHAR(100),
    postal_code VARCHAR(20),
    province VARCHAR(100),
    last_login TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'active';
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login TIMESTAMP WITH TIME ZONE;

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- Categories Table
CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    color VARCHAR(100),
    thumbnail TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE categories ADD COLUMN IF NOT EXISTS thumbnail TEXT;

-- Products Table (Buku, Komik, Majalah, Novel)
CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(100) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    category_id VARCHAR(50) NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    category_name VARCHAR(100),
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    original_price NUMERIC(12, 2),
    discount_percent INT DEFAULT 0,
    stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
    cover_image TEXT NOT NULL,
    author VARCHAR(255) NOT NULL,
    publisher VARCHAR(255) NOT NULL,
    publication_year INT NOT NULL,
    isbn VARCHAR(50) NOT NULL,
    pages INT NOT NULL,
    language VARCHAR(50) DEFAULT 'Indonesia',
    description TEXT NOT NULL,
    rating NUMERIC(3, 2) DEFAULT 5.0,
    review_count INT DEFAULT 0,
    is_bestseller BOOLEAN DEFAULT FALSE,
    is_new BOOLEAN DEFAULT FALSE,
    is_promo BOOLEAN DEFAULT FALSE,
    featured BOOLEAN DEFAULT FALSE,
    weight_grams INT DEFAULT 350,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE products ADD COLUMN IF NOT EXISTS category_name VARCHAR(100);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_rating ON products(rating);
CREATE INDEX IF NOT EXISTS idx_products_price ON products(price);

-- Coupons Table
CREATE TABLE IF NOT EXISTS coupons (
    code VARCHAR(50) PRIMARY KEY,
    description TEXT,
    discount_percent INT NOT NULL CHECK (discount_percent > 0 AND discount_percent <= 100),
    max_discount NUMERIC(12, 2) NOT NULL,
    min_spend NUMERIC(12, 2) NOT NULL DEFAULT 0,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Orders Table
CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(100) PRIMARY KEY,
    order_number VARCHAR(100) UNIQUE NOT NULL,
    user_id VARCHAR(100) NOT NULL,
    user_name VARCHAR(255) NOT NULL,
    user_email VARCHAR(255) NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL,
    discount_amount NUMERIC(12, 2) DEFAULT 0,
    shipping_fee NUMERIC(12, 2) DEFAULT 0,
    final_amount NUMERIC(12, 2) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
    shipping_full_name VARCHAR(255) NOT NULL,
    shipping_phone VARCHAR(50) NOT NULL,
    shipping_address TEXT NOT NULL,
    shipping_city VARCHAR(100) NOT NULL,
    shipping_postal_code VARCHAR(20) NOT NULL,
    shipping_province VARCHAR(100),
    courier VARCHAR(50) NOT NULL,
    courier_service VARCHAR(100) NOT NULL,
    payment_method VARCHAR(100) NOT NULL,
    payment_status VARCHAR(50) DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid', 'refunded')),
    paid_at TIMESTAMP WITH TIME ZONE,
    tracking_number VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP WITH TIME ZONE;

CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

-- Order Items Table
CREATE TABLE IF NOT EXISTS order_items (
    id VARCHAR(100) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    order_id VARCHAR(100) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id VARCHAR(100) NOT NULL,
    product_title VARCHAR(255) NOT NULL,
    cover_image TEXT,
    price NUMERIC(12, 2) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    subtotal NUMERIC(12, 2) NOT NULL
);

-- Reviews Table
CREATE TABLE IF NOT EXISTS reviews (
    id VARCHAR(100) PRIMARY KEY,
    product_id VARCHAR(100) NOT NULL,
    user_id VARCHAR(100) NOT NULL,
    user_name VARCHAR(255) NOT NULL,
    user_avatar TEXT,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'approved' CHECK (status IN ('approved', 'pending')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Banners Table
CREATE TABLE IF NOT EXISTS banners (
    id VARCHAR(100) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    subtitle TEXT,
    tag VARCHAR(100),
    badge VARCHAR(100),
    image TEXT NOT NULL,
    button_text VARCHAR(100) DEFAULT 'Lihat Produk',
    category_filter VARCHAR(50),
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Restock Logs Table
CREATE TABLE IF NOT EXISTS restock_logs (
    id VARCHAR(100) PRIMARY KEY,
    product_id VARCHAR(100) NOT NULL,
    product_title VARCHAR(255) NOT NULL,
    cover_image TEXT,
    quantity_added INT NOT NULL,
    previous_stock INT NOT NULL,
    new_stock INT NOT NULL,
    supplier VARCHAR(255),
    po_number VARCHAR(100),
    cost_per_unit NUMERIC(12, 2),
    notes TEXT,
    admin_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Admin Activity Logs Table
CREATE TABLE IF NOT EXISTS admin_activity_logs (
    id VARCHAR(100) PRIMARY KEY,
    admin_name VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL,
    action VARCHAR(255) NOT NULL,
    target VARCHAR(255) NOT NULL,
    details TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Store Settings Table
CREATE TABLE IF NOT EXISTS store_settings (
    id VARCHAR(50) PRIMARY KEY DEFAULT 'default',
    store_name VARCHAR(255) NOT NULL DEFAULT 'PustakaNusa',
    warehouse_origin VARCHAR(255) NOT NULL DEFAULT 'Jakarta Pusat (Warehouse Pusat)',
    free_shipping_threshold NUMERIC(12, 2) NOT NULL DEFAULT 250000,
    cod_fee NUMERIC(12, 2) NOT NULL DEFAULT 2500,
    support_email VARCHAR(255) NOT NULL DEFAULT 'cs@pustakanusa.com',
    support_phone VARCHAR(100) NOT NULL DEFAULT '021-555-8899',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- User Carts Table (persisted in Neon DB, zero browser localStorage)
CREATE TABLE IF NOT EXISTS user_carts (
    session_key VARCHAR(150) PRIMARY KEY,
    items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    applied_coupon_json JSONB,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- User Wishlists Table (persisted in Neon DB, zero browser localStorage)
CREATE TABLE IF NOT EXISTS user_wishlists (
    session_key VARCHAR(150) PRIMARY KEY,
    product_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Media Assets Table (cover images stored directly in Neon PostgreSQL)
CREATE TABLE IF NOT EXISTS media_assets (
    filename VARCHAR(255) PRIMARY KEY,
    mime_type VARCHAR(100) NOT NULL DEFAULT 'image/jpeg',
    data BYTEA NOT NULL,
    size_bytes INT NOT NULL DEFAULT 0,
    etag VARCHAR(64) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

UPDATE products SET cover_image = REPLACE(cover_image, '/covers/', '/api/v1/covers/') WHERE cover_image LIKE '/covers/%';
UPDATE categories SET thumbnail = REPLACE(thumbnail, '/covers/', '/api/v1/covers/') WHERE thumbnail LIKE '/covers/%';
UPDATE banners SET image = REPLACE(image, '/covers/', '/api/v1/covers/') WHERE image LIKE '/covers/%';
UPDATE order_items SET cover_image = REPLACE(cover_image, '/covers/', '/api/v1/covers/') WHERE cover_image LIKE '/covers/%';
UPDATE restock_logs SET cover_image = REPLACE(cover_image, '/covers/', '/api/v1/covers/') WHERE cover_image LIKE '/covers/%';
`;

export const SEED_SQL = `
-- Migration 002: Seed Data for PustakaNusa Neon PostgreSQL

-- Categories
INSERT INTO categories (id, name, slug, description, color) VALUES
('buku', 'Buku', 'buku', 'Buku non-fiksi, pengembangan diri, bisnis, sains, dan sejarah.', 'from-amber-500/10 to-amber-500/5'),
('komik', 'Komik', 'komik', 'Manga Jepang terjemahan, komik strip lokal, dan novel grafis.', 'from-rose-500/10 to-rose-500/5'),
('majalah', 'Majalah', 'majalah', 'Edisi berkala arsitektur, jurnalisme investigasi, dan gaya hidup.', 'from-sky-500/10 to-sky-500/5'),
('novel', 'Novel', 'novel', 'Karya sastra fiksi terbaik Indonesia dan internasional.', 'from-emerald-500/10 to-emerald-500/5')
ON CONFLICT (id) DO NOTHING;

-- Coupons
INSERT INTO coupons (code, description, discount_percent, max_discount, min_spend, active) VALUES
('PUSTAKAHEMAT10', 'Diskon 10% untuk semua buku min. Rp 100.000', 10, 25000, 100000, true),
('BACALEBIH15', 'Diskon 15% spesial pembaca baru min. Rp 150.000', 15, 35000, 150000, true),
('GRATISONGKIR', 'Potongan ongkir Rp 15.000', 8, 15000, 80000, true)
ON CONFLICT (code) DO NOTHING;

-- Store Settings
INSERT INTO store_settings (id, store_name, warehouse_origin, free_shipping_threshold, cod_fee, support_email, support_phone)
VALUES ('default', 'PustakaNusa', 'Jakarta Pusat (Warehouse Pusat)', 250000, 2500, 'cs@pustakanusa.com', '021-555-8899')
ON CONFLICT (id) DO NOTHING;
`;
