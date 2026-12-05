import { withRole } from '@/middleware/with-role';
import { updatePaymentMethodSchema } from '@/modules/admin/admin.schema';
import { AdminService } from '@/modules/admin/admin.service';
import { ok, handleApiError } from '@/lib/http';

export const PATCH = withRole<{ code: string }>(['admin'], async (req, context) => {
  try {
    const { code } = await context.params;
    const input = updatePaymentMethodSchema.parse(await req.json());
    return ok(await AdminService.updatePaymentMethod(code, input));
  } catch (error) {
    return handleApiError(error);
  }
});