import { prisma } from '@/lib/prisma';
import { assertValidEscrowTransition } from '@/modules/escrow/escrow.state-machine';

const DAY_MS = 24 * 60 * 60 * 1000;

function getAutoReleaseDays(): number {
  const parsed = Number(process.env.ESCROW_AUTO_RELEASE_DAYS || 3);
  return Number.isFinite(parsed) ? Math.min(Math.max(Math.floor(parsed), 1), 30) : 3;
}

export class CronService {
  /**
   * Menandai pembayaran pending yang sudah lewat expiredAt sebagai expired,
   * lalu membatalkan order yang masih menunggu pembayaran.
   * Aman dijalankan berulang (idempoten).
   */
  static async expirePayments() {
    const now = new Date();
    const fallbackDeadline = new Date(now.getTime() - DAY_MS);

    const payments = await prisma.payment.findMany({
      where: {
        status: 'pending',
        OR: [
          { expiredAt: { lte: now } },
          { expiredAt: null, createdAt: { lte: fallbackDeadline } },
        ],
      },
      select: { id: true, orderId: true },
      take: 500,
    });

    let expired = 0;
    let ordersCancelled = 0;
    let listingsReleased = 0;

    for (const payment of payments) {
      await prisma.$transaction(async (tx) => {
        const updatedPayment = await tx.payment.updateMany({
          where: { id: payment.id, status: 'pending' },
          data: { status: 'expired' },
        });
        if (updatedPayment.count === 0) return;

        expired += updatedPayment.count;

        const order = await tx.order.findUnique({
          where: { id: payment.orderId },
          include: { marketplaceDetail: true },
        });
        if (!order || order.status !== 'pending_payment') return;

        await tx.order.update({
          where: { id: order.id },
          data: { status: 'failed' },
        });
        ordersCancelled += 1;

        if (order.marketplaceDetail) {
          const listing = await tx.listing.updateMany({
            where: { id: order.marketplaceDetail.listingId, status: 'reserved' },
            data: { status: 'active', version: { increment: 1 } },
          });
          listingsReleased += listing.count;
        }
      });
    }

    return { scanned: payments.length, expired, ordersCancelled, listingsReleased };
  }

  /**
   * Melepas dana rekber otomatis jika pembeli tidak mengonfirmasi maupun
   * membuka sengketa dalam jendela `AUTO_RELEASE_DAYS` sejak barang dikirim.
   */
  static async autoReleaseEscrow() {
    const cutoff = new Date(Date.now() - getAutoReleaseDays() * DAY_MS);

    const escrows = await prisma.escrow.findMany({
      where: {
        status: { in: ['delivered', 'awaiting_confirmation'] },
        deliveredAt: { lte: cutoff },
        disputes: { none: { status: { in: ['open', 'reviewing'] } } },
      },
      select: {
        id: true,
        orderId: true,
        status: true,
        version: true,
        order: { select: { marketplaceDetail: { select: { listingId: true } } } },
      },
      take: 200,
    });

    let released = 0;

    for (const escrow of escrows) {
      await prisma.$transaction(async (tx) => {
        const current = await tx.escrow.findUnique({ where: { id: escrow.id } });
        if (!current || !['delivered', 'awaiting_confirmation'].includes(current.status)) return;

        assertValidEscrowTransition(current.status, 'released');

        const updated = await tx.escrow.updateMany({
          where: { id: current.id, version: current.version },
          data: {
            status: 'released',
            releasedAt: new Date(),
            version: { increment: 1 },
          },
        });
        if (updated.count === 0) return;

        released += 1;

        await tx.order.updateMany({
          where: { id: escrow.orderId, status: { in: ['paid', 'processing'] } },
          data: { status: 'completed', completedAt: new Date() },
        });

        if (escrow.order.marketplaceDetail) {
          await tx.listing.updateMany({
            where: { id: escrow.order.marketplaceDetail.listingId, status: 'reserved' },
            data: { status: 'sold', version: { increment: 1 } },
          });
        }
      });
    }

    return { scanned: escrows.length, released };
  }
}
