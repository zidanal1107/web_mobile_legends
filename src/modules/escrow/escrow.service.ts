import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { encryptCredentials, decryptCredentials } from '@/lib/crypto';
import { ConflictError, ForbiddenError, NotFoundError } from '@/lib/errors';
import { assertValidEscrowTransition } from './escrow.state-machine';
import { deliverCredentialsSchema, openDisputeSchema } from './escrow.schema';

export class EscrowService {
  static async getDetail(escrowId: string, userId: string, isAdmin: boolean) {
    const escrow = await prisma.escrow.findUnique({
      where: { id: escrowId },
      include: {
        order: {
          select: {
            id: true,
            orderCode: true,
            status: true,
            total: true,
            marketplaceDetail: {
              include: { listing: { select: { id: true, title: true, rank: true } } },
            },
          },
        },
        buyer: { select: { id: true, name: true } },
        seller: { select: { id: true, name: true } },
        disputes: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!escrow) throw new NotFoundError('Data rekber tidak ditemukan');
    if (!isAdmin && escrow.buyerId !== userId && escrow.sellerId !== userId) {
      throw new ForbiddenError('Anda tidak memiliki akses ke transaksi rekber ini');
    }

    return escrow;
  }

  /**
   * Penjual mengirim data login akun setelah pembeli membayar (status order: paid)
   */
  static async deliver(
    escrowId: string,
    sellerId: string,
    input: z.infer<typeof deliverCredentialsSchema>
  ) {
    const escrow = await prisma.escrow.findUnique({
      where: { id: escrowId },
      include: { order: true },
    });

    if (!escrow) throw new NotFoundError('Data rekber tidak ditemukan');
    if (escrow.sellerId !== sellerId) {
      throw new ForbiddenError('Hanya penjual yang dapat mengirim data akun');
    }
    if (escrow.order.status !== 'paid' && escrow.order.status !== 'processing') {
      throw new ConflictError('Pembayaran pembeli belum terkonfirmasi lunas');
    }

    assertValidEscrowTransition(escrow.status, 'delivered');

    const encrypted = encryptCredentials(input);

    return prisma.$transaction(async (tx) => {
      const updated = await tx.escrow.updateMany({
        where: { id: escrow.id, version: escrow.version },
        data: {
          status: 'awaiting_confirmation',
          deliveredAt: new Date(),
          version: { increment: 1 },
        },
      });

      if (updated.count !== 1) {
        throw new ConflictError('Status rekber berubah bersamaan, silakan coba lagi');
      }

      await tx.escrowDelivery.create({
        data: {
          escrowId: escrow.id,
          credentialsCiphertext: encrypted.ciphertext,
          encryptionKeyVersion: encrypted.keyVersion,
        },
      });

      await tx.order.update({
        where: { id: escrow.orderId },
        data: { status: 'processing' },
      });

      return tx.escrow.findUnique({ where: { id: escrow.id } });
    });
  }

  /**
   * Pembeli (atau Admin saat mediasi) mendekripsi dan melihat kredensial akun
   */
  static async getCredentials(escrowId: string, userId: string, isAdmin: boolean) {
    const escrow = await prisma.escrow.findUnique({
      where: { id: escrowId },
      include: {
        deliveries: { orderBy: { deliveredAt: 'desc' }, take: 1 },
      },
    });

    if (!escrow) throw new NotFoundError('Data rekber tidak ditemukan');
    if (!isAdmin && escrow.buyerId !== userId && escrow.sellerId !== userId) {
      throw new ForbiddenError('Anda tidak berhak melihat kredensial akun ini');
    }

    const latestDelivery = escrow.deliveries[0];
    if (!latestDelivery) {
      throw new NotFoundError('Penjual belum mengirimkan data kredensial akun');
    }

    const decrypted = decryptCredentials(latestDelivery.credentialsCiphertext);

    return {
      escrowId: escrow.id,
      status: escrow.status,
      deliveredAt: latestDelivery.deliveredAt,
      credentials: decrypted,
    };
  }

  /**
   * Pembeli mengonfirmasi akun sesuai & aman -> dana dilepas ke penjual, order selesai
   */
  static async confirm(escrowId: string, buyerId: string) {
    const escrow = await prisma.escrow.findUnique({
      where: { id: escrowId },
      include: { order: { include: { marketplaceDetail: true } } },
    });

    if (!escrow) throw new NotFoundError('Data rekber tidak ditemukan');
    if (escrow.buyerId !== buyerId) {
      throw new ForbiddenError('Hanya pembeli yang dapat mengonfirmasi penerimaan akun');
    }

    assertValidEscrowTransition(escrow.status, 'released');

    return prisma.$transaction(async (tx) => {
      const updated = await tx.escrow.updateMany({
        where: { id: escrow.id, version: escrow.version },
        data: {
          status: 'released',
          releasedAt: new Date(),
          version: { increment: 1 },
        },
      });

      if (updated.count !== 1) {
        throw new ConflictError('Status rekber telah berubah');
      }

      await tx.order.update({
        where: { id: escrow.orderId },
        data: {
          status: 'completed',
          completedAt: new Date(),
        },
      });

      if (escrow.order.marketplaceDetail) {
        await tx.listing.update({
          where: { id: escrow.order.marketplaceDetail.listingId },
          data: { status: 'sold', version: { increment: 1 } },
        });
      }

      return tx.escrow.findUnique({ where: { id: escrow.id } });
    });
  }

  /**
   * Pembeli mengajukan komplain/sengketa -> dana ditahan sampai Admin memediasi
   */
  static async dispute(
    escrowId: string,
    buyerId: string,
    input: z.infer<typeof openDisputeSchema>
  ) {
    const escrow = await prisma.escrow.findUnique({ where: { id: escrowId } });

    if (!escrow) throw new NotFoundError('Data rekber tidak ditemukan');
    if (escrow.buyerId !== buyerId) {
      throw new ForbiddenError('Hanya pembeli yang dapat membuka sengketa rekber');
    }

    assertValidEscrowTransition(escrow.status, 'disputed');

    return prisma.$transaction(async (tx) => {
      const updated = await tx.escrow.updateMany({
        where: { id: escrow.id, version: escrow.version },
        data: {
          status: 'disputed',
          version: { increment: 1 },
        },
      });

      if (updated.count !== 1) {
        throw new ConflictError('Status rekber telah berubah');
      }

      const disputeRecord = await tx.dispute.create({
        data: {
          escrowId: escrow.id,
          openedById: buyerId,
          reason: input.reason,
          status: 'open',
        },
      });

      return disputeRecord;
    });
  }
}