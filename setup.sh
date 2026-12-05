#!/usr/bin/env bash
# Jalankan dari ROOT proyek Next.js (folder yang berisi package.json).
# Aman dijalankan ulang: file yang sudah ada tidak akan ditimpa.
set -euo pipefail

if [ ! -f package.json ]; then
  echo "Error: package.json tidak ditemukan. Jalankan dari root proyek Next.js." >&2
  exit 1
fi

# ---------- helper ----------
write() { # $1 = path file, isi dari stdin
  mkdir -p "$(dirname "$1")"
  if [ -e "$1" ]; then
    echo "  lewati  $1"
    cat > /dev/null
  else
    cat > "$1"
    echo "  buat    $1"
  fi
}

keep() { mkdir -p "$1"; [ -e "$1/.gitkeep" ] || touch "$1/.gitkeep"; }

page() {
  printf 'export default function Page() {\n  return <div>%s</div>;\n}\n' "$1" \
    | write "src/app/$1/page.tsx"
}

layout() {
  printf 'export default function Layout({ children }: { children: React.ReactNode }) {\n  return <>{children}</>;\n}\n' \
    | write "src/app/$1/layout.tsx"
}

route() { # $1 = path di bawah /api/v1, sisanya = method HTTP
  local p="src/app/api/v1/$1/route.ts"
  shift
  local body=""
  for m in "$@"; do
    body+="export async function ${m}() {
  return Response.json({ message: \"Belum diimplementasi\" }, { status: 501 });
}

"
  done
  printf "%s" "$body" | write "$p"
}

echo "== Halaman =="
# Hapus halaman bawaan create-next-app agar tidak bentrok dengan (public)/page.tsx
if [ -f "src/app/page.tsx" ] && grep -q "Get started by editing\|vercel.svg\|next.svg" src/app/page.tsx 2>/dev/null; then
  rm src/app/page.tsx
  echo "  hapus   src/app/page.tsx (bawaan)"
fi

page "(public)"
page "(public)/topup"
page "(public)/topup/[gameCode]"
page "(public)/joki"
page "(public)/joki/[gameCode]"
page "(public)/akun"
page "(public)/akun/[listingId]"
page "(public)/cek-pesanan"
page "(public)/testimoni"
layout "(public)"

page "(auth)/login"
page "(auth)/register"
layout "(auth)"

page "(customer)/dashboard"
page "(customer)/pesanan"
page "(customer)/pesanan/[orderId]"
page "(customer)/rekber/[escrowId]"
page "(customer)/jual-akun"
page "(customer)/jual-akun/baru"
page "(customer)/profil"
layout "(customer)"

page "(joki)/tugas"
page "(joki)/tugas/[orderId]"
layout "(joki)"

page "admin"
page "admin/orders"
page "admin/orders/[orderId]"
page "admin/listings"
page "admin/disputes"
page "admin/disputes/[disputeId]"
page "admin/packages"
page "admin/games"
page "admin/payment-methods"
page "admin/users"
page "admin/media"
page "admin/site-images"
page "admin/banners"
page "admin/testimonials"
layout "admin"

echo "== API routes (stub 501) =="
route "auth/register" POST
route "auth/login" POST
route "auth/refresh" POST
route "auth/logout" POST
route "users/me" GET PATCH
route "games" GET
route "games/[gameCode]/diamond-packages" GET
route "games/[gameCode]/joki-packages" GET
route "topup/validate-account" POST
route "orders" GET
route "orders/topup" POST
route "orders/joki" POST
route "orders/track/[orderCode]" GET
route "orders/[orderId]" GET
route "orders/[orderId]/cancel" POST
route "orders/[orderId]/progress" GET POST
route "orders/[orderId]/review" POST
route "listings" GET POST
route "listings/[listingId]" GET PATCH DELETE
route "listings/[listingId]/purchase" POST
route "escrow/[escrowId]" GET
route "escrow/[escrowId]/deliver" POST
route "escrow/[escrowId]/credentials" GET
route "escrow/[escrowId]/confirm" POST
route "escrow/[escrowId]/dispute" POST
route "payment-methods" GET
route "payments/[paymentId]" GET
route "testimonials" GET
route "site-images" GET
route "banners" GET
route "webhooks/payment" POST
route "webhooks/topup-provider" POST

route "admin/dashboard/summary" GET
route "admin/orders" GET
route "admin/orders/[orderId]/status" PATCH
route "admin/orders/[orderId]/assign" POST
route "admin/orders/[orderId]/refund" POST
route "admin/listings/[listingId]/moderate" POST
route "admin/listings/[listingId]/images/[mediaId]" DELETE
route "admin/disputes" GET
route "admin/disputes/[disputeId]/resolve" POST
route "admin/packages" POST
route "admin/packages/[packageId]" PATCH
route "admin/games/[gameCode]" PATCH
route "admin/payment-methods/[code]" PATCH
route "admin/testimonials/[reviewId]" PATCH
route "admin/media" GET POST
route "admin/media/[mediaId]" GET PATCH DELETE
route "admin/media/[mediaId]/replace" PUT
route "admin/site-images" GET
route "admin/site-images/[slotKey]" PUT DELETE
route "admin/banners" GET POST
route "admin/banners/reorder" PUT
route "admin/banners/[bannerId]" GET PATCH DELETE

echo "== Folder kosong =="
for d in \
  src/components/ui src/components/layout src/components/topup src/components/joki \
  src/components/marketplace src/components/escrow src/components/order \
  src/components/admin src/components/shared \
  src/modules/auth src/modules/topup/providers src/modules/joki src/modules/listing \
  src/modules/escrow src/modules/order src/modules/payment/gateways \
  src/modules/media/storage src/modules/site src/modules/review \
  src/modules/notification src/modules/admin \
  src/hooks src/services src/store src/types src/constants \
  tests/unit tests/integration tests/e2e docs
do keep "$d"; done

echo "== File dasar =="

write .env.example << 'EOF'
# Database (MariaDB / MySQL)
DATABASE_URL="mysql://root:password@localhost:3306/joki_store"

# App
APP_URL="http://localhost:3000"

# Auth: isi dengan string acak minimal 32 karakter
JWT_SECRET="ganti-dengan-string-acak-minimal-32-karakter"

# Enkripsi kredensial akun game: 64 karakter hex (32 byte)
# Buat dengan: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
ENCRYPTION_KEY="ganti-dengan-64-karakter-hex"

# Payment gateway (isi sesuai pilihan)
PAYMENT_GATEWAY="midtrans"
PAYMENT_SERVER_KEY=""
PAYMENT_WEBHOOK_SECRET=""

# Provider top up (Digiflazz / VIP Reseller / Apigames)
TOPUP_PROVIDER="digiflazz"
TOPUP_PROVIDER_USERNAME=""
TOPUP_PROVIDER_KEY=""

# Storage foto (S3 / R2 / Cloudinary)
STORAGE_BUCKET=""
STORAGE_ACCESS_KEY=""
STORAGE_SECRET_KEY=""
STORAGE_PUBLIC_URL=""
EOF

write prisma/schema.prisma << 'EOF'
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_Unpm install -D prisma @types/bcryptjsRL")
}

enum Role {
  customer
  seller
  joki
  admin
}

// Model awal. Tabel lain (Order, Listing, Escrow, Media, Banner, dll)
// akan ditambahkan pada tahap desain skema.
model User {
  id           String   @id @default(uuid()) @db.VarChar(36)
  name         String   @db.VarChar(100)
  email        String   @unique @db.VarChar(191)
  phone        String   @db.VarChar(20)
  passwordHash String   @db.VarChar(255)
  role         Role     @default(customer)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@map("users")
}
EOF

write src/lib/env.ts << 'EOF'
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  APP_URL: z.string().url(),
  JWT_SECRET: z.string().min(32, "JWT_SECRET minimal 32 karakter"),
  ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, "ENCRYPTION_KEY harus 64 karakter hex"),
});

export const env = schema.parse(process.env);
EOF

write src/lib/prisma.ts << 'EOF'
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
EOF

write src/lib/errors.ts << 'EOF'
export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: { field: string; message: string }[],
  ) {
    super(message);
  }
}

export const notFound = (msg = "Data tidak ditemukan") =>
  new AppError(404, "NOT_FOUND", msg);
export const unauthorized = (msg = "Belum login atau token tidak valid") =>
  new AppError(401, "UNAUTHORIZED", msg);
export const forbidden = (msg = "Tidak punya akses") =>
  new AppError(403, "FORBIDDEN", msg);
export const conflict = (msg = "Konflik state") =>
  new AppError(409, "CONFLICT", msg);
EOF

write src/lib/http.ts << 'EOF'
import { ZodError } from "zod";
import { AppError } from "./errors";

export const ok = <T>(data: T, status = 200) => Response.json(data, { status });

export function fail(err: unknown) {
  if (err instanceof AppError) {
    return Response.json(
      { code: err.code, message: err.message, details: err.details },
      { status: err.status },
    );
  }
  if (err instanceof ZodError) {
    return Response.json(
      {
        code: "VALIDATION_ERROR",
        message: "Validasi gagal",
        details: err.issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 422 },
    );
  }
  console.error(err);
  return Response.json(
    { code: "INTERNAL_ERROR", message: "Terjadi kesalahan pada server" },
    { status: 500 },
  );
}
EOF

write src/lib/crypto.ts << 'EOF'
// Enkripsi AES-256-GCM untuk kredensial akun game (joki dan rekber).
// Format hasil: base64(iv).base64(authTag).base64(ciphertext)
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";
import { env } from "./env";

const key = Buffer.from(env.ENCRYPTION_KEY, "hex");

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, enc].map((b) => b.toString("base64")).join(".");
}

export function decrypt(payload: string): string {
  const [iv, tag, enc] = payload.split(".").map((p) => Buffer.from(p, "base64"));
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
}
EOF

write src/constants/order-status.ts << 'EOF'
export const ORDER_TYPES = ["topup", "joki", "account_purchase"] as const;

export const ORDER_STATUSES = [
  "pending_payment",
  "paid",
  "processing",
  "in_progress",
  "delivered",
  "completed",
  "failed",
  "cancelled",
  "refunded",
  "disputed",
  "expired",
] as const;

export type OrderType = (typeof ORDER_TYPES)[number];
export type OrderStatus = (typeof ORDER_STATUSES)[number];
EOF

write src/constants/site-image-slots.ts << 'EOF'
// Daftar slot foto tetap yang bisa diatur admin lewat /admin/site-images/{slotKey}
export const SITE_IMAGE_SLOTS = [
  "logo",
  "favicon",
  "hero_image",
  "og_image",
  "footer_logo",
  "topup_header",
  "joki_header",
  "marketplace_header",
] as const;

export type SiteImageSlot = (typeof SITE_IMAGE_SLOTS)[number];
EOF

echo
echo "Selesai. Lanjut: salin .env.example ke .env, isi nilainya, lalu jalankan migrasi Prisma."