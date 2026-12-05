import { withAuth } from '@/middleware/with-auth';
import { createTopupOrderSchema } from '@/modules/topup/topup.schema';
import { TopupService } from '@/modules/topup/topup.service';
import { ok, handleApiError } from '@/lib/http';

export const POST = withAuth(async (req) => {
  try {
    const body = await req.json();
    const input = createTopupOrderSchema.parse(body);
    const order = await TopupService.createOrder(req.user.sub, input);
    return ok(order, 201);
  } catch (error) {
    return handleApiError(error);
  }
});