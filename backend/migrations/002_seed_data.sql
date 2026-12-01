-- Migration 002: Seed Data for PustakaNusa Neon PostgreSQL
-- Demo Users:
-- Admin: admin@pustakanusa.com / admin123
-- User:  budi@gmail.com / user123

INSERT INTO users (id, name, username, email, password_hash, role, status, phone, avatar_url, address_line, city, postal_code, province)
VALUES
('user-admin-1', 'Administrator PustakaNusa', 'admin_pustaka', 'admin@pustakanusa.com', '$2a$10$7EqJtq98hPqEX7fNZaFWoOdi.f1n2m/8M.4U3Z2z4W.v2qM2bT8lG', 'admin', 'active', '081299887766', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', 'Jl. Palmerah Barat No. 29', 'Jakarta Pusat', '10270', 'DKI Jakarta')
ON CONFLICT (email) DO NOTHING;

INSERT INTO users (id, name, username, email, password_hash, role, status, phone, avatar_url, address_line, city, postal_code, province)
VALUES
('user-customer-1', 'Budi Santoso', 'budisantoso', 'budi@gmail.com', '$2a$10$7EqJtq98hPqEX7fNZaFWoOdi.f1n2m/8M.4U3Z2z4W.v2qM2bT8lG', 'user', 'active', '085712345678', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', 'Komplek Permata Hijau Blok C No. 14', 'Jakarta Selatan', '12210', 'DKI Jakarta')
ON CONFLICT (email) DO NOTHING;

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

