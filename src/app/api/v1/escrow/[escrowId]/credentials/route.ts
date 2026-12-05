import { withAuth } from '@/middleware/with-auth';
import { EscrowService } from '@/modules/escrow/escrow.service';
import { ok, handleApiError } from '@/lib/http';

export const GET = withAuth(async (req, context) => {
  try {
    const { escrowId } = await context.params;
    const data = await EscrowService.getCredentials(
      escrowId,
      req.user.sub,
      req.user.role === 'admin'
    );
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
});