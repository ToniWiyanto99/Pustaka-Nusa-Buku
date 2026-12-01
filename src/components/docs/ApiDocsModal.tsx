import React, { useState } from 'react';
import { X, Code, Terminal, Database, Server, Copy, Check, ExternalLink } from 'lucide-react';
import { SWAGGER_SPEC } from '../../data/swaggerDocs';

interface ApiDocsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ApiDocsModal: React.FC<ApiDocsModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'swagger' | 'docker' | 'golang' | 'schema'>('swagger');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const dockerCommand = `# 1. Siapkan 2 secrets utama di .env atau dashboard hosting:
# DATABASE_URL="postgresql://USER:PASSWORD@HOST.neon.tech/DBNAME?sslmode=require"
# JWT_SECRET="kunci_rahasia_acak_minimal_32_karakter"

# 2. Jalankan migrasi SQL di Neon SQL Editor lalu jalankan container:
docker compose up --build`;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-5 animate-in fade-in">
      <div className="relative w-full max-w-4xl bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col max-h-[94dvh] sm:max-h-[92vh]">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-stone-100 dark:border-stone-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Server className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 truncate">
                Arsitektur Backend Golang & Dokumentasi Swagger
              </h2>
              <p className="text-xs text-stone-500 truncate">
                Spesifikasi REST API, skema Neon PostgreSQL, dan panduan deployment.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup Dokumentasi"
            className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="px-4 sm:px-6 pt-3 border-b border-stone-100 dark:border-stone-800 flex gap-5 text-xs font-semibold overflow-x-auto scrollbar-none whitespace-nowrap shrink-0">
          <button
            onClick={() => setActiveTab('swagger')}
            className={`pb-3 border-b-2 flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
              activeTab === 'swagger'
                ? 'border-amber-600 text-amber-600 dark:text-amber-400'
                : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
            }`}
          >
            <Code className="w-4 h-4" />
            Swagger / REST API Endpoints
          </button>

          <button
            onClick={() => setActiveTab('docker')}
            className={`pb-3 border-b-2 flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
              activeTab === 'docker'
                ? 'border-amber-600 text-amber-600 dark:text-amber-400'
                : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
            }`}
          >
            <Terminal className="w-4 h-4" />
            Docker & Neon DB Setup
          </button>

          <button
            onClick={() => setActiveTab('golang')}
            className={`pb-3 border-b-2 flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
              activeTab === 'golang'
                ? 'border-amber-600 text-amber-600 dark:text-amber-400'
                : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
            }`}
          >
            <Server className="w-4 h-4" />
            Golang Handler Structure
          </button>

          <button
            onClick={() => setActiveTab('schema')}
            className={`pb-3 border-b-2 flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
              activeTab === 'schema'
                ? 'border-amber-600 text-amber-600 dark:text-amber-400'
                : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
            }`}
          >
            <Database className="w-4 h-4" />
            PostgreSQL Migrations
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6 text-xs">
          {activeTab === 'swagger' && (
            <div className="space-y-4">
              <div className="p-3 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl text-amber-800 dark:text-amber-300">
                Spesifikasi OpenAPI 3.0.3 untuk backend service Golang Gin. Mendukung autentikasi Bearer JWT dan validasi RBAC (Role: Admin & User).
              </div>

              <div className="space-y-3">
                {Object.entries(SWAGGER_SPEC.paths).map(([endpoint, methods]) =>
                  Object.entries(methods).map(([method, details]: [string, any]) => (
                    <div
                      key={`${method}-${endpoint}`}
                      className="p-3.5 sm:p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-800/40 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span
                            className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] shrink-0 ${
                              method === 'get'
                                ? 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
                                : method === 'post'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                            }`}
                          >
                            {method}
                          </span>
                          <span className="font-mono font-bold text-stone-900 dark:text-stone-100 break-all">
                            /api/v1{endpoint}
                          </span>
                        </div>
                        {details.security && (
                          <span className="text-[10px] bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-300 px-1.5 py-0.5 rounded font-semibold shrink-0">
                            JWT Protected
                          </span>
                        )}
                      </div>
                      <p className="font-semibold text-stone-800 dark:text-stone-200">
                        {details.summary}
                      </p>
                      <p className="text-stone-500 leading-relaxed">{details.description}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'docker' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-bold text-stone-800 dark:text-stone-200">
                  Konfigurasi Secrets Minimal (Tanpa Port):
                </span>
                <button
                  onClick={() => copyToClipboard(dockerCommand, 'cmd')}
                  className="px-2.5 py-1 rounded bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300 flex items-center gap-1 font-semibold"
                >
                  {copiedKey === 'cmd' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'cmd' ? 'Tersalin' : 'Salin Perintah'}
                </button>
              </div>

              <pre className="p-4 rounded-xl bg-stone-950 text-amber-400 font-mono text-[11px] overflow-x-auto leading-relaxed border border-stone-800">
                {dockerCommand}
              </pre>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900">
                  <span className="font-bold text-stone-800 dark:text-stone-200 block mb-1">
                    1. Neon DB (PostgreSQL)
                  </span>
                  <p className="text-stone-500 text-[11px]">
                    Cukup isi 1 secret <code>DATABASE_URL</code> dari Neon Console tanpa perlu mengatur host atau port secara terpisah.
                  </p>
                </div>
                <div className="p-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900">
                  <span className="font-bold text-stone-800 dark:text-stone-200 block mb-1">
                    2. Container Backend Golang
                  </span>
                  <p className="text-stone-500 text-[11px]">
                    Multi-stage build Go 1.23, binary minimal Alpine Linux dengan Gin Engine & validasi <code>JWT_SECRET</code>.
                  </p>
                </div>
                <div className="p-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900">
                  <span className="font-bold text-stone-800 dark:text-stone-200 block mb-1">
                    3. Container Frontend React
                  </span>
                  <p className="text-stone-500 text-[11px]">
                    Vite SPA build disajikan via Nginx reverse proxy dengan caching headers otomatis.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'golang' && (
            <div className="space-y-4">
              <p className="text-stone-600 dark:text-stone-300">
                Backend diimplementasikan dengan bahasa Go murni menggunakan struktur arsitektur modular:
              </p>
              <div className="p-4 bg-stone-950 text-stone-200 font-mono text-[11px] rounded-xl overflow-x-auto leading-relaxed border border-stone-800">
{`backend/
├── main.go             # Inisialisasi router Gin, database pool, CORS & rute
├── go.mod              # Definisi modul & dependencies (gin, jwt, pq, crypto)
├── models/
│   └── models.go       # Struct Go untuk User, Product, Order, Review, Coupon
├── database/
│   └── postgres.go     # Koneksi PostgreSQL & migrasi schema DDL
├── migrations/
│   ├── 001_init_schema.sql  # DDL Tabel (users, products, orders, reviews)
│   └── 002_seed_data.sql    # Data awal & akun demo (admin123, user123)
└── Dockerfile          # Multi-stage production container build`}
              </div>
            </div>
          )}

          {activeTab === 'schema' && (
            <div className="space-y-4">
              <p className="text-stone-600 dark:text-stone-300">
                Tabel database PostgreSQL yang terdefinisi pada file <code>/backend/migrations/001_init_schema.sql</code>:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                <span className="p-2 bg-stone-100 dark:bg-stone-800 rounded font-semibold text-center">
                  users
                </span>
                <span className="p-2 bg-stone-100 dark:bg-stone-800 rounded font-semibold text-center">
                  categories
                </span>
                <span className="p-2 bg-stone-100 dark:bg-stone-800 rounded font-semibold text-center">
                  products
                </span>
                <span className="p-2 bg-stone-100 dark:bg-stone-800 rounded font-semibold text-center">
                  orders
                </span>
                <span className="p-2 bg-stone-100 dark:bg-stone-800 rounded font-semibold text-center">
                  order_items
                </span>
                <span className="p-2 bg-stone-100 dark:bg-stone-800 rounded font-semibold text-center">
                  reviews
                </span>
                <span className="p-2 bg-stone-100 dark:bg-stone-800 rounded font-semibold text-center">
                  coupons
                </span>
                <span className="p-2 bg-stone-100 dark:bg-stone-800 rounded font-semibold text-center">
                  banners
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
