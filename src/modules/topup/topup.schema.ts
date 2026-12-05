import { z } from 'zod';

export const validateAccountSchema = z.object({
  gameCode: z.string().min(1, 'Kode game wajib diisi'),
  playerId: z.string().min(3, 'User ID tidak valid').max(50),
  serverId: z.string().max(20).optional(),
});

export const createTopupOrderSchema = z.object({
  packageId: z.string().uuid('ID paket diamond tidak valid'),
  playerId: z.string().min(3, 'User ID wajib diisi').max(50),
  serverId: z.string().max(20).optional(),
  nickname: z.string().max(100).optional(),
  paymentMethodCode: z.string().min(1, 'Metode pembayaran wajib dipilih'),
  note: z.string().max(500).optional(),
});