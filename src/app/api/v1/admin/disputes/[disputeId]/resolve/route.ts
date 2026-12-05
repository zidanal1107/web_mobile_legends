import { withRole } from '@/middleware/with-role';
import { resolveDisputeSchema } from '@/modules/admin/admin.schema';
import { AdminService } from '@/modules/admin/admin.service';
import { ok, handleApiError } from '@/lib/http';

export const POST = withRole(['admin'], async (req, context) => {
  try {
    const { disputeId } = await context.params;
    const input = resolveDisputeSchema.parse(await req.json());
    return ok(await AdminService.resolveDispute(disputeId, req.user.sub, input));
  } catch (error) {
    return handleApiError(error);
  }
});