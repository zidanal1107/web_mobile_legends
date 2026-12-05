import { NextRequest } from 'next/server';
import { OrderService } from '@/modules/order/order.service';
import { ok, handleApiError } from '@/lib/http';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orderCode: string }> }
) {
  try {
    const { orderCode } = await context.params;
    const result = await OrderService.trackByCode(orderCode);
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}