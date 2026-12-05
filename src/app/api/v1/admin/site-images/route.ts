import { withRole } from '@/middleware/with-role';
import { prisma } from '@/lib/prisma';
import { ok, handleApiError } from '@/lib/http';

export const GET = withRole(['admin'], async () => {
  try {
    const slots = await prisma.siteImage.findMany({
      include: { media: true },
      orderBy: { slotKey: 'asc' },
    });
    return ok(slots);
  } catch (error) {
    return handleApiError(error);
  }
});