import { withAuth } from '@/middleware/with-auth';
import { createJokiProgressSchema } from '@/modules/joki/joki.schema';
import { JokiService } from '@/modules/joki/joki.service';
import { ok, handleApiError } from '@/lib/http';

export const GET = withAuth(async (req, context) => {
  try {
    const { orderId } = await context.params;
    const data = await JokiService.getProgress(orderId, req.user.sub, req.user.role);
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
});

export const POST = withAuth(async (req, context) => {
  try {
    const { orderId } = await context.params;
    const body = await req.json();
    const input = createJokiProgressSchema.parse(body);
    const progress = await JokiService.addProgress(
      orderId,
      req.user.sub,
      req.user.role,
      input
    );
    return ok(progress, 201);
  } catch (error) {
    return handleApiError(error);
  }
});