import { withAuth } from '@/middleware/with-auth';
import { OrderService } from '@/modules/order/order.service';
import { ok, handleApiError } from '@/lib/http';

export const GET = withAuth(async (req) => {
  try {
    const { searchParams } = new URL(req.url);
    const orders = await OrderService.listUserOrders(req.user.sub, req.user.role, {
      status: searchParams.get('status') || undefined,
      type: searchParams.get('type') || undefined,
    });
    return ok(orders);
  } catch (error) {
    return handleApiError(error);
  }
});