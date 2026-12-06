# Joki Store

Marketplace top up diamond, jasa joki, dan rekber akun game. Dibangun dengan Next.js 16, Prisma, MySQL/TiDB, dan Vercel Blob.

## Development

```bash
npm install
cp .env.example .env   # isi minimal DATABASE_URL, JWT_SECRET, ENCRYPTION_KEY
npm run dev
```

Buka http://localhost:3000.

Perintah berguna:

```bash
npm run typecheck     # cek TypeScript
npm run build         # prisma generate + next build
npm run db:migrate    # prisma migrate deploy (butuh koneksi TCP)
npm run db:seed       # seed data awal
```

> Tanpa kredensial payment/provider, aplikasi memakai mode mock **hanya di development**. Semua mock dinonaktifkan di production.

## Deploy ke Vercel

### 1. TiDB Cloud

- Buat cluster TiDB Cloud (Starter/Essential) dan database `joki_store`.
- Dapatkan connection string berciri `mysql://<user>:<password>@<host>:4000/<db>?sslaccept=strict`.
- Set environment variable Vercel `DATABASE_URL` dengan string tersebut.
- **Disarankan:** set `DATABASE_ADAPTER=tidb` dan `TIDB_SERVERLESS_URL` (HTTPS, tanpa port/query SSL) agar query memakai TiDB Cloud Serverless Driver. Ini menghindari masalah connection pool di serverless.
- Jalankan migrasi sekali sebelum deploy (migrasi memakai TCP, bukan adapter):

```bash
DATABASE_URL='mysql://...@...:4000/joki_store?sslaccept=strict' npm run db:migrate
DATABASE_URL='mysql://...@...:4000/joki_store?sslaccept=strict' npm run db:seed
```

### 2. Vercel Blob

- Vercel Dashboard → Storage → Blob → Create store, lalu hubungkan ke project.
- Vercel otomatis menambahkan `BLOB_READ_WRITE_TOKEN`.
- Semua upload admin (`/admin/media`, dll.) tersimpan sebagai URL publik Blob.

### 3. Environment variablesproduction

Salin daftar dari `.env.example` ke Vercel (Settings → Environment Variables). Wajib:

| Variable | Keterangan |
| --- | --- |
| `DATABASE_URL` | Connection string TiDB + `?sslaccept=strict` |
| `DATABASE_ADAPTER` | `tidb` untuk serverless driver |
| `JWT_SECRET` | ≥ 32 karakter acak |
| `ENCRYPTION_KEY` | 64 karakter hex |
| `TRIPAY_API_KEY`, `TRIPAY_PRIVATE_KEY`, `TRIPAY_MERCHANT_CODE` | Kredensial pembayaran |
| `TRIPAY_IS_PRODUCTION` | `true` saat live |
| `TOPUP_PROVIDER_USERNAME`, `TOPUP_PROVIDER_KEY` | Kredensial Digiflazz |
| `DIGIFLAZZ_WEBHOOK_SECRET` | Verifikasi callback supplier |
| `BLOB_READ_WRITE_TOKEN` | Dari Vercel Blob |
| `CRON_SECRET` | ≥ 16 karakter acak, untuk cron |

### 4. Cron (Hobby)

`vercel.json` menjadwalkan dua cron harian (UTC):

- `0 0 * * *` → `/api/cron/expire-payments`
- `0 1 * * *` → `/api/cron/escrow-auto-release`

Pada Hobby, eksekusi bisa terjadi kapan saja dalam jam tersebut. Cron hanya berjalan di deployment production dan dilindungi `CRON_SECRET`. Untuk interval lebih rapat (mis. tiap 10 menit), upgrade ke Pro.

### 5. Deploy

Hubungkan repository ke Vercel dan deploy. Build command sudah ditangani oleh `package.json` (`prisma generate && next build`). Setelah deploy:

1. Cek runtime log untuk `/api/cron/*`.
2. Uji webhook pembayaran dengan signature asli Tripay.
3. Uji upload gambar di `/admin/media` dan pastikan URL `https://...public.blob.vercel-storage.com/...`.

## docs

Panduan lengkap Next.js: https://nextjs.org/docs
