import { withRole } from '@/middleware/with-role';
import { prisma } from '@/lib/prisma';
import { NotFoundError } from '@/lib/errors';
import { ok, handleApiError } from '@/lib/http';

export const DELETE = withRole<{ listingId: string; mediaId: string }>(
  ['admin'],
  async (_req, context) => {
    try {
      const { listingId, mediaId } = await context.params;

      const existing = await prisma.listingImage.findUnique({
        where: { listingId_mediaId: { listingId, mediaId } },
      });
      if (!existing) {
        throw new NotFoundError('Foto pada listing tersebut tidak ditemukan');
      }

      await prisma.listingImage.delete({
        where: { listingId_mediaId: { listingId, mediaId } },
      });

      return ok({ message: 'Foto listing berhasil dihapus oleh admin' });
    } catch (error) {
      return handleApiError(error);
    }
  }
);