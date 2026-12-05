import { z } from 'zod';

export const deliverCredentialsSchema = z.object({
  loginMethod: z.enum(['MOONTON', 'VK', 'TIKTOK', 'FB', 'OTHER']),
  emailOrUsername: z.string().min(3, 'Email/Username wajib diisi'),
  password: z.string().min(1, 'Password wajib diisi'),
  secondaryPin: z.string().optional(),
  emailPassword: z.string().optional(), // Jika paket Monsep (Moonton sepaket email)
  notes: z.string().max(1000).optional(),
});

export const openDisputeSchema = z.object({
  reason: z.string().min(15, 'Jelaskan alasan komplain minimal 15 karakter').max(2000),
});