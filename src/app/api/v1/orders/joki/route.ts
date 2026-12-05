import { withAuth } from '@/middleware/with-auth';
import { createJokiOrderSchema } from '@/modules/joki/joki.schema';
import { JokiService } from '@/modules/joki/joki.service';
import { ok, handleApiError } from '@/lib/http';

export const POST = withAuth(async (req) => {
  try {
    const body = await req.json();
    const input = createJokiOrderSchema.parse(body);
    const order = await JokiService.createOrder(req.user.sub, input);
    return ok(order, 201);
  } catch (error) {
    return handleApiError(error);
  }
});