import { z } from 'zod';

export const createListingSchema = z.object({
    gameCode: z.string().min(1, 'Kode game wajib diisi'),
    title: z.string().min(5, 'Judul minimal 5 karakter').max(150),
    description: z.string().min(10, 'Deskripsi minimal 10 karakter'),
    price: z.number().int().min(10000, 'Harga minimal Rp 10.000'),
    rank: z.string().max(50).optional(),
    accountInfo: z.record(z.string(), z.unknown()).optional(), 
    mediaIds: z.array(z.string().uuid()).max(10).optional(),
    publish: z.boolean().default(true),
});

export const updateListingSchema = createListingSchema
    .omit({ gameCode: true, publish: true })
    .partial();

export const purchaseListingSchema = z.object({
    paymentMethodCode: z.string().min(1, 'Metode pembayaran wajib dipilih'),
    note: z.string().max(500).optional(),
});