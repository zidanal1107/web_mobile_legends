import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { AppError, ConflictError, ForbiddenError, NotFoundError } from '@/lib/errors';
import { generateOrderCode } from '@/lib/utils';
import { PaymentService } from '@/modules/payment/payment.service';
import {
  createListingSchema,
  purchaseListingSchema,
  updateListingSchema,
} from './listing.schema';

export class ListingService {
  static async listPublic(filters: {
    gameCode?: string;
    minPrice?: number;
    maxPrice?: number;
    search?: string;
  }) {
    return prisma.listing.findMany({
      where: {
        status: 'active',
        ...(filters.gameCode ? { game: { gameCode: filters.gameCode } } : {}),
        ...(filters.minPrice || filters.maxPrice
          ? {
              price: {
                ...(filters.minPrice ? { gte: filters.minPrice } : {}),
                ...(filters.maxPrice ? { lte: filters.maxPrice } : {}),
              },
            }
          : {}),
        ...(filters.search ? { title: { contains: filters.search } } : {}),
      },
      include: {
        game: { select: { gameCode: true, name: true } },
        seller: { select: { id: true, name: true } },
        images: {
          orderBy: { sortOrder: 'asc' },
          include: { media: { select: { id: true, filePath: true, altText: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getDetail(listingId: string) {
    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      include: {
        game: { select: { gameCode: true, name: true } },
        seller: { select: { id: true, name: true } },
        images: {
          orderBy: { sortOrder: 'asc' },
          include: { media: { select: { id: true, filePath: true, altText: true } } },
        },
      },
    });
    if (!listing) throw new NotFoundError('Listing akun tidak ditemukan');
    return listing;
  }

  static async create(sellerId: string, input: z.infer<typeof createListingSchema>) {
    const game = await prisma.game.findUnique({
      where: { gameCode: input.gameCode, isActive: true },
    });
    if (!game) throw new NotFoundError('Game tidak ditemukan');

    return prisma.listing.create({
      data: {
        sellerId,
        gameId: game.id,
        title: input.title,
        description: input.description,
        price: input.price,
        rank: input.rank,
        accountInfo: input.accountInfo as object | undefined,
        status: input.publish ? 'active' : 'draft',
        ...(input.mediaIds?.length
          ? {
              images: {
                create: input.mediaIds.map((mediaId, idx) => ({
                  mediaId,
                  sortOrder: idx,
                })),
              },
            }
          : {}),
      },
      include: { images: { include: { media: true } } },
    });
  }

  static async update(
    listingId: string,
    userId: string,
    isAdmin: boolean,
    input: z.infer<typeof updateListingSchema>
  ) {
    const listing = await prisma.listing.findUnique({ where: { id: listingId } });
    if (!listing) throw new NotFoundError('Listing tidak ditemukan');
    if (!isAdmin && listing.sellerId !== userId) {
      throw new ForbiddenError('Anda bukan pemilik listing ini');
    }
    if (listing.status === 'reserved' || listing.status === 'sold') {
      throw new ConflictError('Listing yang sedang dipesan atau terjual tidak bisa diubah');
    }

    return prisma.listing.update({
      where: { id: listingId },
      data: {
        title: input.title,
        description: input.description,
        price: input.price,
        rank: input.rank,
        accountInfo: input.accountInfo as object | undefined,
      },
    });
  }

  static async remove(listingId: string, userId: string, isAdmin: boolean) {
    const listing = await prisma.listing.findUnique({ where: { id: listingId } });
    if (!listing) throw new NotFoundError('Listing tidak ditemukan');
    if (!isAdmin && listing.sellerId !== userId) {
      throw new ForbiddenError('Anda bukan pemilik listing ini');
    }
    if (listing.status === 'reserved' || listing.status === 'sold') {
      throw new ConflictError('Listing yang sedang dipesan atau terjual tidak bisa dihapus');
    }

    await prisma.listing.delete({ where: { id: listingId } });
  }

  static async purchase(
    listingId: string,
    buyerId: string,
    input: z.infer<typeof purchaseListingSchema>
  ) {
    const [listing, paymentMethod, buyer] = await Promise.all([
      prisma.listing.findUnique({ where: { id: listingId } }),
      prisma.paymentMethod.findFirst({
        where: { code: input.paymentMethodCode, isActive: true },
      }),
      prisma.user.findUnique({ where: { id: buyerId } }),
    ]);

    if (!listing) throw new NotFoundError('Akun tidak ditemukan');
    if (listing.sellerId === buyerId) {
      throw new AppError('Anda tidak dapat membeli akun milik sendiri', 400, 'SELF_PURCHASE');
    }
    if (listing.status !== 'active') {
      throw new ConflictError('Akun ini sudah dipesan pembeli lain atau sudah terjual');
    }
    if (!paymentMethod) throw new NotFoundError('Metode pembayaran tidak tersedia');
    if (!buyer) throw new NotFoundError('User tidak ditemukan');

    const orderCode = generateOrderCode('ACC');
    const subtotal = listing.price;
    const fee = 0; // Tambahkan biaya admin rekber di sini jika perlu
    const total = subtotal + fee;

    // Request tagihan ke Payment Gateway
    const gateway = PaymentService.getGateway(paymentMethod.provider);
    const gatewayTrx = await gateway.createTransaction({
      orderCode,
      amount: total,
      paymentMethodCode: paymentMethod.code,
      customerName: buyer.name,
      customerEmail: buyer.email,
      customerPhone: buyer.phone,
    });

    // Transaksi atomik + Optimistic Locking pada Listing
    return prisma.$transaction(async (tx) => {
      const lockResult = await tx.listing.updateMany({
        where: {
          id: listing.id,
          status: 'active',
          version: listing.version,
        },
        data: {
          status: 'reserved',
          version: { increment: 1 },
        },
      });

      if (lockResult.count !== 1) {
        throw new ConflictError('Maaf, akun baru saja dibeli oleh pengguna lain');
      }

      const order = await tx.order.create({
        data: {
          orderCode,
          buyerId,
          type: 'marketplace',
          status: 'pending_payment',
          subtotal,
          fee,
          total,
          note: input.note,
          marketplaceDetail: {
            create: {
              listingId: listing.id,
              sellerId: listing.sellerId,
            },
          },
          payments: {
            create: {
              paymentMethodId: paymentMethod.id,
              externalId: gatewayTrx.externalId,
              amount: total,
              status: 'pending',
              paymentUrl: gatewayTrx.paymentUrl,
              expiredAt: gatewayTrx.expiredAt,
            },
          },
        },
        include: {
          marketplaceDetail: { include: { listing: true } },
          payments: true,
        },
      });

      return order;
    });
  }
}