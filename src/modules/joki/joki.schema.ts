import { z } from 'zod';

export const createJokiOrderSchema = z.object({
  packageId: z.string().uuid('ID paket joki tidak valid'),
  loginMethod: z.enum(['MOONTON', 'VK', 'TIKTOK', 'FB', 'OTHER']),
  emailOrUsername: z.string().min(3, 'Email/Username login wajib diisi').max(150),
  password: z.string().min(1, 'Password login wajib diisi').max(150),
  backupCodes: z.string().max(500).optional(), // Kode verifikasi 2FA jika ada
  startingRank: z.string().min(2, 'Rank awal wajib diisi').max(50),
  targetRank: z.string().min(2, 'Target rank wajib diisi').max(50),
  requestHeroes: z.string().max(255).optional(),
  customerNotes: z.string().max(1000).optional(),
  paymentMethodCode: z.string().min(1, 'Metode pembayaran wajib dipilih'),
});

export const createJokiProgressSchema = z.object({
  status: z.enum(['waiting', 'processing', 'completed', 'issue']),
  message: z.string().min(3, 'Catatan progres minimal 3 karakter').max(1000),
});