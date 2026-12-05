import { withRole } from '@/middleware/with-role';
import { AdminService } from '@/modules/admin/admin.service';
import { ok, handleApiError } from '@/lib/http';

export const GET = withRole(['admin'], async (req) => {
  try {
    const { searchParams } = new URL(req.url);
    return ok(await AdminService.listDisputes(searchParams.get('status') || undefined));
  } catch (error) {
    return handleApiError(error);
  }
});