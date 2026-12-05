import { withRole } from '@/middleware/with-role';
import { AdminService } from '@/modules/admin/admin.service';
import { ok, handleApiError } from '@/lib/http';

export const GET = withRole(['admin'], async (req) => {
  try {
    const { searchParams } = new URL(req.url);
    const visibleParam = searchParams.get('isVisible');
    const isVisible =
      visibleParam === 'true' ? true : visibleParam === 'false' ? false : undefined;

    return ok(await AdminService.listTestimonials(isVisible));
  } catch (error) {
    return handleApiError(error);
  }
});