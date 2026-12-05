import { withAuth } from '@/middleware/with-auth';
import { OrderService } from '@/modules/order/order.service';
import { ok, handleApiError } from '@/lib/http';

export const GET = withAuth(async (req, context) => {
  try {
    const { orderId } = await context.params;
    const order = await OrderService.getOrderDetail(orderId, req.user.sub, req.user.role);
    return ok(order);
  } catch (error) {
    return handleApiError(error);
  }
});