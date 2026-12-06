# Paduan Deploy Joki Store ke Vercel (TiDB Cloud + Vercel Blob)

Panduan ini mencakup proses deploy dari nol sampai verifikasi, termasuk catatan khusus untuk paket **Vercel Hobby**.

---

## 1. Prasyarat

- Akun Vercel (Hobby atau Pro), repository GitHub sudah terhubung.
- Cluster **TiDB Cloud** (Starter/Essential) + database, misalnya `joki_store`.
- Akun Tripay (sandbox atau produksi) dan Digiflazz jika fitur pembayaran/top up dipakai.
- Node.js lokal `>=20.9.0` untuk menjalankan migrasi & seed.

---

## 2. Siapkan TiDB Cloud

1. Di TiDB Cloud, buat cluster dan database `joki_store`.
2. Klik **Connect** → pilih **Prisma** → salin connection string.
3. Format TCP (dipakai untuk migrasi):

   ```text
   mysql://<user>:<password>@<host>:4000/joki_store?sslaccept=strict
   ```

   > Untuk TiDB Dedicated yang memakai CA sendiri, tambahkan `&sslcert=/path/to/ca.pem`.
   > Untuk Starter/Essential dengan public endpoint, `sslaccept=strict` saja sudah cukup.

4. Simpan string tersebut sebagai `DATABASE_URL` baik di lokal (`.env`) maupun di Vercel.

### Mode query disarankan: TiDB Serverless Driver

Di Vercel, koneksi TCP dari serverless bisa boros connection. Aktifkan adapter HTTPS:

```env
DATABASE_ADAPTER=tidb
TIDB_SERVERLESS_URL="mysql://<user>:<password>@<host>/joki_store"
```

- `TIDB_SERVERLESS_URL` **tanpa port** dan **tanpa query SSL**.
- Jika tidak diisi, aplikasi memakai `DATABASE_URL` (TCP biasa).
- Adapter hanya dipakai untuk query aplikasi. **`prisma migrate` tetap memakai TCP** lewat `DATABASE_URL`.

---

## 3. Jalankan migrasi & seed (sekali, dari lokal)

Vercel **tidak** menjalankan migrasi otomatis. Jalankan sebelum deploy:

```bash
npm install
DATABASE_URL='mysql://<user>:<password>@<host>:4000/joki_store?sslaccept=strict' npm run db:migrate
DATABASE_URL='mysql://<user>:<password>@<host>:4000/joki_store?sslaccept=strict' npm run db:seed
```

Migration `20261205095119_init` di repo sudah berisi seluruh 24 tabel dari schema. Verifikasi:

```bash
npx prisma migrate status
```

Akun seed (password default `Password123!`):

| Email | Role |
| --- | --- |
| `admin@roadtoimo.local` | admin |
| `joki@roadtoimo.local` | joki |
| `seller@roadtoimo.local` | seller |

**Ganti password admin setelah login pertama.**

---

## 4. Buat Vercel Blob

1. Vercel Dashboard → project → **Storage** → **Blob** → **Create Store**.
2. Hubungkan store ke project.
3. Vercel otomatis menambahkan env `BLOB_READ_WRITE_TOKEN` untuk Production & Preview.

Semua upload dari `/admin/media`, banner, dan gambar listing disimpan sebagai URL
`https://<store>.public.blob.vercel-storage.com/...`. File tidak ditulis ke disk server,
sehingga aman di filesystem read-only Vercel.

---

## 5. Environment variables di Vercel

Settings → Environment Variables. Salin dari `.env.example`, lalu isi nilai produksi:

| Variable | Wajib | Catatan |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | Connection string TiDB + `?sslaccept=strict` |
| `DATABASE_ADAPTER` | disarankan | Isi `tidb` untuk serverless driver |
| `TIDB_SERVERLESS_URL` | jika adapter aktif | `mysql://user:pass@host/db` tanpa port/query |
| `APP_URL` | ⭕ | Dipakai `scripts/test-api.ts`, isi URL production |
| `JWT_SECRET` | ✅ | Minimal 32 karakter acak |
| `ENCRYPTION_KEY` | ✅ | 64 karakter hex (32 byte) |
| `TRIPAY_API_KEY` | ✅ | Kredensial Tripay |
| `TRIPAY_PRIVATE_KEY` | ✅ | Dipakai tanda tangan webhook & transaksi |
| `TRIPAY_MERCHANT_CODE` | ✅ | Kode merchant |
| `TRIPAY_IS_PRODUCTION` | ✅ | `true` saat live, `false` untuk sandbox |
| `TOPUP_PROVIDER_USERNAME` | ✅ | Username Digiflazz |
| `TOPUP_PROVIDER_KEY` | ✅ | API key Digiflazz |
| `DIGIFLAZZ_WEBHOOK_SECRET` | ✅ | Verifikasi callback supplier |
| `BLOB_READ_WRITE_TOKEN` | ✅ | Otomatis dari Vercel Blob |
| `CRON_SECRET` | ✅ | Minimal 16 karakter acak |
| `ESCROW_AUTO_RELEASE_DAYS` | ⭕ | Default `3` hari sejak barang dikirim |

Buat secret acak dengan:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> Jika `JWT_SECRET`, `ENCRYPTION_KEY`, kredensial payment, atau `CRON_SECRET` kosong di
> production, aplikasi sengaja menolak berjalan/verifikasi daripada memakai mode mock.

---

## 6. Deploy

```bash
git add -A
git commit -m "deploy: konfigurasi produksi"
git push origin main
```

Di Vercel: **Add New → Project → Import repository → Deploy**.

Build command sudah di `package.json`:

```json
"build": "prisma generate && next build",
"postinstall": "prisma generate"
```

Tidak perlu override Build & Output Settings.

---

## 7. Cron (paket Hobby)

`vercel.json`:

| Jadwal (UTC) | Endpoint | Fungsi |
| --- | --- | --- |
| `0 0 * * *` | `/api/cron/expire-payments` | Menandai payment pending yang kedaluwarsa, membatalkan order, mengembalikan listing `reserved` |
| `0 1 * * *` | `/api/cron/escrow-auto-release` | Melepas dana rekber otomatis setelah `ESCROW_AUTO_RELEASE_DAYS` tanpa konfirmasi/sengketa |

Catatan Hobby:

- Maksimal **sekali sehari** per cron; jadwal lebih sering akan gagal saat deploy.
- Waktu eksekusi bisa meleset sampai ±59 menit dalam jam yang dijadwalkan.
- Cron **hanya jalan di production**, bukan preview.
- Vercel mengirim `Authorization: Bearer <CRON_SECRET>`; handler menolak jika tidak cocok.

Jika butuh tiap 10 menit (seperti jadwal awal), upgrade ke **Pro** dan ubah schedule di `vercel.json`.

Uji manual:

```bash
curl -i https://<domain>/api/cron/expire-payments
# 401 -> benar (tanpa secret)

curl -i -H "Authorization: Bearer $CRON_SECRET" \
  https://<domain>/api/cron/expire-payments
# 200 + JSON { success: true, data: {...} }
```

---

## 8. Webhook payment & provider

Arahkan ke domain production:

| Penyedia | Endpoint | Verifikasi |
| --- | --- | --- |
| Tripay | `/api/v1/webhooks/payment` | Header `x-callback-signature` = HMAC-SHA256(raw body, `TRIPAY_PRIVATE_KEY`) |
| Digiflazz | `/api/v1/webhooks/topup-provider` | Header `x-hub-signature` = `sha1=` + HMAC-SHA1(raw body, `DIGIFLAZZ_WEBHOOK_SECRET`) |

Webhook bersifat idempoten: event yang sama tidak diproses dua kali.

---

## 9. Checklist verifikasi pasca-deploy

- [ ] `npm run build` sukses (lokal) dan deploy Vercel sukses.
- [ ] Halaman `/` dan `/topup` termuat, gambar tidak broken.
- [ ] Login admin berhasil; ganti password seed.
- [ ] Upload gambar di `/admin/media` menghasilkan URL `public.blob.vercel-storage.com`.
- [ ] Buat order uji → payment URL Tripay valid → webhook membayar order.
- [ ] Top up uji → status provider berubah lewat webhook Digiflazz.
- [ ] Cron dipanggil manual dengan secret → `200`; tanpa secret → `401`.
- [ ] Cek **Runtime Logs** Vercel untuk error Prisma/Blob.

---

## 10. Troubleshooting

| Gejala | Penyebab | Solusi |
| --- | --- | --- |
| `PrismaClient did not initialize yet` | Prisma Client tidak ter-generate | Pastikan `postinstall`/`build` menjalankan `prisma generate` |
| `Table 'xxx' doesn't exist` | Migrasi belum dijalankan | Jalankan `npm run db:migrate` dengan `DATABASE_URL` TCP |
| Build gagal `mode insensitive` | Filter Prisma Postgres | Sudah diperbaiki; MySQL/TiDB case-insensitive by default |
| Cron 404 | Route tidak ada | Sudah dibuat di `src/app/api/cron/` |
| Cron 401 | `CRON_SECRET` belum diisi / salah | Isi minimal 16 karakter di Vercel |
| Deploy gagal di Hobby | Jadwal lebih sering dari harian | Ubah ke `0 0 * * *` / `0 1 * * *` atau upgrade Pro |
| Upload gagal di production | `BLOB_READ_WRITE_TOKEN` kosong | Hubungkan Blob store di Vercel |
| Webhook 401 | Signature tidak cocok | Cek private key Tripay / secret Digiflazz dan format header |
| Gambar placeholder | `filePath` kosong | Fallback `/images/placeholder.svg` sudah disediakan |

---

## 11. Catatan operasional

- **Backup**: jadwalkan export TiDB Cloud secara berkala sebelum migrasi besar.
- **Migrasi schema**: selalu jalankan `prisma migrate dev` lokal, commit migration, lalu `prisma migrate deploy` ke TiDB sebelum deploy Vercel.
- **Secret**: rotasi `JWT_SECRET`/`ENCRYPTION_KEY` akan menginvalidasi sesi & data terenkripsi lama — lakukan dengan hati-hati.
- **Lint**: ada error aturan React hooks di beberapa file lama; tidak menggagalkan build, tetapi sebaiknya dibersihkan kemudian.
