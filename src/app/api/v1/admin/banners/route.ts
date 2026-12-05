// src/app/api/v1/admin/banners/route.ts
import { z } from 'zod';
import { withRole } from '@/middleware/with-role';
import { prisma } from '@/lib/prisma';
import { ok, handleApiError } from '@/lib/http';

const createBannerSchema = z.object({
  mediaId: z.string().uuid(),
  title: z.string().max(150).optional(),
  description: z.string().optional(),
  link: z.string().max(500).optional(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().optional(),
});

export const GET = withRole(['admin'], async () => {
  try {
    const banners = await prisma.banner.findMany({
      include: { media: true },
      orderBy: { sortOrder: 'asc' },
    });
    return ok(banners);
  } catch (error) {
    return handleApiError(error);
  }
});

export const POST = withRole(['admin'], async (req) => {
  try {
    const input = createBannerSchema.parse(await req.json());
    const banner = await prisma.banner.create({
      data: {
        ...input,
        startAt: input.startAt ? new Date(input.startAt) : undefined,
        endAt: input.endAt ? new Date(input.endAt) : undefined,
      },
      include: { media: true },
    });
    return ok(banner, 201);
  } catch (error) {
    return handleApiError(error);
  }
});