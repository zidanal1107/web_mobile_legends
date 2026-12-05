import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { NotFoundError } from '@/lib/errors';
import { ok, handleApiError } from '@/lib/http';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ paymentId: string }> }
) {
  try {
    const { paymentId } = await context.params;
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        paymentMethod: { select: { code: true, name: true } },
        order: { select: { id: true, orderCode: true, status: true, total: true } },
      },
    });

    if (!payment) throw new NotFoundError('Data pembayaran tidak ditemukan');
    return ok(payment);
  } catch (error) {
    return handleApiError(error);
  }
}