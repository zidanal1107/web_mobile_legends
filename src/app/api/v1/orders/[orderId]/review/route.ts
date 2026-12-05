import { withAuth } from '@/middleware/with-auth';
import { createReviewSchema } from '@/modules/order/order.schema';
import { OrderService } from '@/modules/order/order.service';
import { ok, handleApiError } from '@/lib/http';

export const POST = withAuth(async (req, context) => {
  try {
    const { orderId } = await context.params;
    const body = await req.json();
    const input = createReviewSchema.parse(body);
    const review = await OrderService.createReview(orderId, req.user.sub, input);
    return ok(review, 201);
  } catch (error) {
    return handleApiError(error);
  }
});