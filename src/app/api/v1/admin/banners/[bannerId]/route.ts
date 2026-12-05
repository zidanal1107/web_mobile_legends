import { withRole } from '@/middleware/with-role';
import { updateBannerSchema } from '@/modules/admin/admin.schema';
import { AdminService } from '@/modules/admin/admin.service';
import { ok, handleApiError } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { NotFoundError } from '@/lib/errors';

export const GET = withRole<{ bannerId: string }>(['admin'], async (_req, context) => {
  try {
    const { bannerId } = await context.params;
    const banner = await prisma.banner.findUnique({
      where: { id: bannerId },
      include: { media: true },
    });
    if (!banner) throw new NotFoundError('Banner tidak ditemukan');
    return ok(banner);
  } catch (error) {
    return handleApiError(error);
  }
});

export const PATCH = withRole<{ bannerId: string }>(['admin'], async (req, context) => {
  try {
    const { bannerId } = await context.params;
    const input = updateBannerSchema.parse(await req.json());
    return ok(await AdminService.updateBanner(bannerId, input));
  } catch (error) {
    return handleApiError(error);
  }
});

export const DELETE = withRole<{ bannerId: string }>(['admin'], async (_req, context) => {
  try {
    const { bannerId } = await context.params;
    await AdminService.deleteBanner(bannerId);
    return ok({ message: 'Banner berhasil dihapus' });
  } catch (error) {
    return handleApiError(error);
  }
});