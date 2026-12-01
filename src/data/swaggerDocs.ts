export const SWAGGER_SPEC = {
  openapi: "3.0.3",
  info: {
    title: "PustakaNusa REST API",
    description: "API Backend Toko Buku, Komik, Majalah, dan Novel Online menggunakan Golang (Gin), PostgreSQL, dan JWT Authentication dengan Role-Based Access Control (Admin & User).",
    version: "1.0.0",
    contact: {
      name: "Tim Engineering PustakaNusa",
      email: "dev@pustakanusa.com"
    }
  },
  servers: [
    {
      url: "http://localhost:8080/api/v1",
      description: "Docker Local Backend Server"
    }
  ],
  paths: {
    "/auth/login": {
      post: {
        summary: "Masuk Akun (User & Admin)",
        description: "Autentikasi menggunakan email atau username dan password. Mengembalikan JWT token dan data profil pengguna.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  identifier: { type: "string", example: "admin@pustakanusa.com" },
                  password: { type: "string", example: "admin123" }
                },
                required: ["identifier", "password"]
              }
            }
          }
        },
        responses: {
          "200": {
            description: "Login berhasil, token JWT diberikan",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    token: { type: "string" },
                    user: { type: "object" }
                  }
                }
              }
            }
          },
          "401": { description: "Kredensial salah" }
        }
      }
    },
    "/auth/register": {
      post: {
        summary: "Pendaftaran Akun Baru (User)",
        description: "Mendaftarkan pembeli baru dengan nama lengkap, username, email, dan password.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  name: { type: "string", example: "Budi Santoso" },
                  username: { type: "string", example: "budisantoso" },
                  email: { type: "string", example: "budi@gmail.com" },
                  password: { type: "string", example: "user123" },
                  phone: { type: "string", example: "085712345678" }
                },
                required: ["name", "username", "email", "password"]
              }
            }
          }
        },
        responses: {
          "201": { description: "Pendaftaran berhasil" },
          "400": { description: "Validasi gagal atau email sudah ada" }
        }
      }
    },
    "/products": {
      get: {
        summary: "Daftar Katalog Produk",
        description: "Mengambil daftar buku, komik, majalah, atau novel dengan filter kategori, pencarian kata kunci, rating, dan sorting.",
        parameters: [
          { name: "category", in: "query", schema: { type: "string", enum: ["buku", "komik", "majalah", "novel"] } },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "sort", in: "query", schema: { type: "string", enum: ["newest", "price_asc", "price_desc", "rating", "bestseller"] } },
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 12 } }
        ],
        responses: {
          "200": { description: "Daftar produk berhasil diambil" }
        }
      },
      post: {
        summary: "Tambah Produk Baru (Khusus Admin)",
        security: [{ bearerAuth: [] }],
        description: "Menambahkan judul buku baru ke database toko.",
        responses: {
          "201": { description: "Produk berhasil dibuat" },
          "403": { description: "Hanya Admin yang berhak mengakses" }
        }
      }
    },
    "/orders": {
      post: {
        summary: "Buat Pesanan Baru / Checkout (User)",
        security: [{ bearerAuth: [] }],
        description: "Membuat invoice pesanan baru, menghitung diskon kupon, ongkir kurir, dan mengurangi stok otomatis.",
        responses: {
          "201": { description: "Pesanan berhasil dibuat" }
        }
      }
    },
    "/admin/orders/{id}/status": {
      patch: {
        summary: "Perbarui Status & Resi Pesanan (Khusus Admin)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } }
        ],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  status: { type: "string", enum: ["pending", "processing", "shipped", "delivered", "cancelled"] },
                  tracking_number: { type: "string", example: "JNE8829100412" }
                }
              }
            }
          }
        },
        responses: {
          "200": { description: "Status pesanan berhasil diperbarui" }
        }
      }
    }
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT"
      }
    }
  }
};
