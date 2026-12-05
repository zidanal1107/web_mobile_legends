import { withAuth } from '@/middleware/with-auth';
import { OrderService } from '@/modules/order/order.service';
import { ok, handleApiError } from '@/lib/http';

export const POST = withAuth(async (req, context) => {
  try {
    const { orderId } = await context.params;
    const order = await OrderService.cancelOrder(orderId, req.user.sub);
    return ok(order);
  } catch (error) {
    return handleApiError(error);
  }
});