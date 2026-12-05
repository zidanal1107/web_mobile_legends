import { withRole } from '@/middleware/with-role';
import { prisma } from '@/lib/prisma';
import { MediaService } from '@/modules/media/media.service';
import { AppError, NotFoundError } from '@/lib/errors';
import { ok, handleApiError } from '@/lib/http';

export const GET = withRole<{ mediaId: string }>(['admin'], async (_req, context) => {
  try {
    const { mediaId } = await context.params;
    const media = await prisma.media.findUnique({
      where: { id: mediaId },
      include: { uploadedBy: { select: { id: true, name: true, email: true } } },
    });
    if (!media) throw new NotFoundError('Media tidak ditemukan');
    return ok(media);
  } catch (error) {
    return handleApiError(error);
  }
});

export const PATCH = withRole<{ mediaId: string }>(['admin'], async (req, context) => {
  try {
    const { mediaId } = await context.params;
    const contentType = req.headers.get('content-type') || '';

    // Mendukung multipart/form-data (ganti file + altText) maupun JSON (ubah altText saja)
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file');
      const altText = formData.get('altText')?.toString();

      if (file instanceof File) {
        const updated = await MediaService.replace(mediaId, file);
        if (altText !== undefined) {
          return ok(
            await prisma.media.update({
              where: { id: mediaId },
              data: { altText },
            })
          );
        }
        return ok(updated);
      }

      if (altText !== undefined) {
        return ok(
          await prisma.media.update({
            where: { id: mediaId },
            data: { altText },
          })
        );
      }

      throw new AppError('Kirim file baru atau altText untuk memperbarui media', 400);
    }

    const body = await req.json();
    if (typeof body?.altText !== 'string') {
      throw new AppError('Field altText wajib berupa string', 400);
    }

    const updated = await prisma.media.update({
      where: { id: mediaId },
      data: { altText: body.altText },
    });
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
});

export const DELETE = withRole<{ mediaId: string }>(['admin'], async (_req, context) => {
  try {
    const { mediaId } = await context.params;
    await MediaService.remove(mediaId);
    return ok({ message: 'Media berhasil dihapus' });
  } catch (error) {
    return handleApiError(error);
  }
});