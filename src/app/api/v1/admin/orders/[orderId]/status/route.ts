import { withRole } from '@/middleware/with-role';
import { updateOrderStatusSchema } from '@/modules/admin/admin.schema';
import { AdminService } from '@/modules/admin/admin.service';
import { ok, handleApiError } from '@/lib/http';

export const PATCH = withRole(['admin'], async (req, context) => {
  try {
    const { orderId } = await context.params;
    const input = updateOrderStatusSchema.parse(await req.json());
    return ok(await AdminService.updateOrderStatus(orderId, input));
  } catch (error) {
    return handleApiError(error);
  }
});