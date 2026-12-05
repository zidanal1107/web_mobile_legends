// src/app/api/v1/admin/site-images/[slotKey]/route.ts
import { z } from 'zod';
import { withRole } from '@/middleware/with-role';
import { prisma } from '@/lib/prisma';
import { ok, handleApiError } from '@/lib/http';

export const PUT = withRole(['admin'], async (req, context) => {
  try {
    const { slotKey } = await context.params;
    const { mediaId } = z.object({ mediaId: z.string().uuid() }).parse(await req.json());

    const slot = await prisma.siteImage.upsert({
      where: { slotKey },
      create: { slotKey, mediaId },
      update: { mediaId },
      include: { media: true },
    });
    return ok(slot);
  } catch (error) {
    return handleApiError(error);
  }
});

export const DELETE = withRole(['admin'], async (_req, context) => {
  try {
    const { slotKey } = await context.params;
    await prisma.siteImage.delete({ where: { slotKey } });
    return ok({ message: `Slot ${slotKey} berhasil dikosongkan` });
  } catch (error) {
    return handleApiError(error);
  }
});