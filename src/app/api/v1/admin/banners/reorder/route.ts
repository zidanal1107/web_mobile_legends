import { withRole } from '@/middleware/with-role';
import { reorderBannersSchema } from '@/modules/admin/admin.schema';
import { AdminService } from '@/modules/admin/admin.service';
import { ok, handleApiError } from '@/lib/http';

export const PUT = withRole(['admin'], async (req) => {
  try {
    const input = reorderBannersSchema.parse(await req.json());
    return ok(await AdminService.reorderBanners(input));
  } catch (error) {
    return handleApiError(error);
  }
});