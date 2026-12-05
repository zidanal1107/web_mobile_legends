import { withAuth } from '@/middleware/with-auth';
import { EscrowService } from '@/modules/escrow/escrow.service';
import { ok, handleApiError } from '@/lib/http';

export const POST = withAuth(async (req, context) => {
  try {
    const { escrowId } = await context.params;
    const escrow = await EscrowService.confirm(escrowId, req.user.sub);
    return ok(escrow);
  } catch (error) {
    return handleApiError(error);
  }
});