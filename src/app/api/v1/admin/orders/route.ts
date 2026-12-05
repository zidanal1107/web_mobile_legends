import { withRole } from '@/middleware/with-role';
import { AdminService } from '@/modules/admin/admin.service';
import { ok, handleApiError } from '@/lib/http';

export const GET = withRole(['admin'], async (req) => {
  try {
    const { searchParams } = new URL(req.url);
    const data = await AdminService.listOrders({
      status: searchParams.get('status') || undefined,
      type: searchParams.get('type') || undefined,
      search: searchParams.get('search') || undefined,
    });
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
});