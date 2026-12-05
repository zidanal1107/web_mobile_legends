import { withRole } from '@/middleware/with-role';
import { refundOrderSchema } from '@/modules/admin/admin.schema';
import { AdminService } from '@/modules/admin/admin.service';
import { ok, handleApiError } from '@/lib/http';

export const POST = withRole(['admin'], async (req, context) => {
  try {
    const { orderId } = await context.params;
    const input = refundOrderSchema.parse(await req.json());
    return ok(await AdminService.refundOrder(orderId, input), 201);
  } catch (error) {
    return handleApiError(error);
  }
});