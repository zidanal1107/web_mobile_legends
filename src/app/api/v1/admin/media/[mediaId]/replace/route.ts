import { withRole } from '@/middleware/with-role';
import { MediaService } from '@/modules/media/media.service';
import { AppError } from '@/lib/errors';
import { ok, handleApiError } from '@/lib/http';

export const PUT = withRole<{ mediaId: string }>(['admin'], async (req, context) => {
  try {
    const { mediaId } = await context.params;
    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      throw new AppError('Field file wajib berupa berkas gambar', 400, 'MISSING_FILE');
    }

    const replaced = await MediaService.replace(mediaId, file);
    return ok(replaced);
  } catch (error) {
    return handleApiError(error);
  }
});