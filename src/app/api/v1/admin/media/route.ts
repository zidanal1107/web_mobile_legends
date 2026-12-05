import { withRole } from '@/middleware/with-role';
import { prisma } from '@/lib/prisma';
import { MediaService } from '@/modules/media/media.service';
import { AppError } from '@/lib/errors';
import { ok, handleApiError } from '@/lib/http';

export const GET = withRole(['admin'], async () => {
  try {
    const media = await prisma.media.findMany({ orderBy: { createdAt: 'desc' } });
    return ok(media);
  } catch (error) {
    return handleApiError(error);
  }
});

export const POST = withRole(['admin'], async (req) => {
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const altText = formData.get('altText')?.toString();

    if (!(file instanceof File)) {
      throw new AppError('Field file wajib berupa berkas gambar', 400, 'MISSING_FILE');
    }

    const media = await MediaService.upload(req.user.sub, file, altText);
    return ok(media, 201);
  } catch (error) {
    return handleApiError(error);
  }
});