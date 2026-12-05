import { withAuth } from '@/middleware/with-auth';
import { EscrowService } from '@/modules/escrow/escrow.service';
import { ok, handleApiError } from '@/lib/http';

export const GET = withAuth(async (req, context) => {
  try {
    const { escrowId } = await context.params;
    const escrow = await EscrowService.getDetail(
      escrowId,
      req.user.sub,
      req.user.role === 'admin'
    );
    return ok(escrow);
  } catch (error) {
    return handleApiError(error);
  }
});