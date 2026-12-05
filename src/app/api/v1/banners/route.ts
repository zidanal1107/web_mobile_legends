// src/app/api/v1/banners/route.ts (Publik)
import { prisma } from '@/lib/prisma';
import { ok, handleApiError } from '@/lib/http';

export async function GET() {
  try {
    const now = new Date();
    const banners = await prisma.banner.findMany({
      where: {
        isActive: true,
        AND: [
          { OR: [{ startAt: null }, { startAt: { lte: now } }] },
          { OR: [{ endAt: null }, { endAt: { gte: now } }] },
        ],
      },
      include: { media: { select: { filePath: true, altText: true } } },
      orderBy: { sortOrder: 'asc' },
    });
    return ok(banners);
  } catch (error) {
    return handleApiError(error);
  }
}