import { z } from 'zod';

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    'pending_payment',
    'paid',
    'processing',
    'completed',
    'cancelled',
    'failed',
    'refunded',
  ]),
  note: z.string().max(500).optional(),
});

export const assignJokiSchema = z.object({
  jokiUserId: z.string().uuid('ID penjoki tidak valid'),
});

export const refundOrderSchema = z.object({
  amount: z.number().int().min(1000),
  reason: z.string().min(5, 'Alasan refund minimal 5 karakter').max(1000),
});

export const moderateListingSchema = z.object({
  action: z.enum(['approve', 'reject']),
  reason: z.string().max(500).optional(),
});

export const resolveDisputeSchema = z.object({
  decision: z.enum(['release_to_seller', 'refund_to_buyer']),
  adminNotes: z.string().min(5, 'Catatan keputusan admin wajib diisi').max(2000),
});

export const createPackageSchema = z.object({
  type: z.enum(['diamond', 'joki']),
  gameCode: z.string().min(1),
  name: z.string().min(2).max(100),
  price: z.number().int().min(1000),
  image: z.string().max(500).optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  // Khusus diamond
  amount: z.number().int().min(1).optional(),
  providerCode: z.string().max(100).optional(),
  // Khusus joki
  description: z.string().optional(),
  rankFrom: z.string().max(50).optional(),
  rankTo: z.string().max(50).optional(),
});

export const updatePackageSchema = z.object({
  type: z.enum(['diamond', 'joki']),
  name: z.string().min(2).max(100).optional(),
  price: z.number().int().min(1000).optional(),
  image: z.string().max(500).nullable().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  amount: z.number().int().min(1).optional(),
  providerCode: z.string().max(100).nullable().optional(),
  description: z.string().nullable().optional(),
  rankFrom: z.string().max(50).optional(),
  rankTo: z.string().max(50).optional(),
});

export const updateGameSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().nullable().optional(),
  icon: z.string().max(500).nullable().optional(),
  cover: z.string().max(500).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const updatePaymentMethodSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  logoMediaId: z.string().uuid().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const updateTestimonialSchema = z.object({
  isVisible: z.boolean(),
});

export const updateBannerSchema = z.object({
  mediaId: z.string().uuid().optional(),
  title: z.string().max(150).nullable().optional(),
  description: z.string().nullable().optional(),
  link: z.string().max(500).nullable().optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  startAt: z.string().datetime().nullable().optional(),
  endAt: z.string().datetime().nullable().optional(),
});

export const reorderBannersSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        sortOrder: z.number().int().min(0),
      })
    )
    .min(1, 'Minimal 1 item banner wajib dikirim'),
});