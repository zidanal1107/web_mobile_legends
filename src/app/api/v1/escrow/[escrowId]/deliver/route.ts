import { withAuth } from '@/middleware/with-auth';
import { deliverCredentialsSchema } from '@/modules/escrow/escrow.schema';
import { EscrowService } from '@/modules/escrow/escrow.service';
import { ok, handleApiError } from '@/lib/http';

export const POST = withAuth(async (req, context) => {
  try {
    const { escrowId } = await context.params;
    const body = await req.json();
    const input = deliverCredentialsSchema.parse(body);
    const escrow = await EscrowService.deliver(escrowId, req.user.sub, input);
    return ok(escrow);
  } catch (error) {
    return handleApiError(error);
  }
});