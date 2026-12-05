// src/app/api/v1/site-images/route.ts (Publik)
import { prisma } from '@/lib/prisma';
import { ok, handleApiError } from '@/lib/http';

export async function GET() {
  try {
    const slots = await prisma.siteImage.findMany({
      include: { media: { select: { id: true, filePath: true, altText: true } } },
    });
    // Kembalikan dalam bentuk map { logo: {...}, hero_image: {...} } agar mudah dipakai frontend
    const mapped = Object.fromEntries(slots.map((s) => [s.slotKey, s.media]));
    return ok(mapped);
  } catch (error) {
    return handleApiError(error);
  }
}