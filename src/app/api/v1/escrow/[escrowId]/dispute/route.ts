import { withAuth } from '@/middleware/with-auth';
import { openDisputeSchema } from '@/modules/escrow/escrow.schema';
import { EscrowService } from '@/modules/escrow/escrow.service';
import { ok, handleApiError } from '@/lib/http';

export const POST = withAuth(async (req, context) => {
  try {
    const { escrowId } = await context.params;
    const body = await req.json();
    const input = openDisputeSchema.parse(body);
    const dispute = await EscrowService.dispute(escrowId, req.user.sub, input);
    return ok(dispute, 201);
  } catch (error) {
    return handleApiError(error);
  }
});