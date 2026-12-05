import { withRole } from '@/middleware/with-role';
import { AdminService } from '@/modules/admin/admin.service';
import { ok, handleApiError } from '@/lib/http';

export const GET = withRole(['admin'], async () => {
  try {
    return ok(await AdminService.getDashboardSummary());
  } catch (error) {
    return handleApiError(error);
  }
});