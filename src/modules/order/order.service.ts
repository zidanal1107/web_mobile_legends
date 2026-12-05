import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { AppError, ConflictError, ForbiddenError, NotFoundError } from '@/lib/errors';
import { createReviewSchema } from './order.schema';

export class OrderService {
    static async listUserOrders(
        userId: string,
        role: string,
        filters: { status?: string; type?: string }
    ) {
        const ownerFilter =
            role === 'joki' ? { assignedJokiId: userId } : { buyerId: userId };

        return prisma.order.findMany({
            where: {
                ...ownerFilter,
                ...(filters.status ? { status: filters.status as never } : {}),
                ...(filters.type ? { type: filters.type as never } : {}),
            },
            include: {
                topupDetail: {
                    include: { package: { select: { name: true, amount: true } } },
                },
                jokiDetail: {
                    select: {
                        startingRank: true,
                        targetRank: true,
                        package: { select: { name: true } },
                    },
                },
                marketplaceDetail: {
                    include: { listing: { select: { id: true, title: true } } },
                },
                escrow: { select: { id: true, status: true } },
                payments: {
                    orderBy: { createdAt: 'desc' },
                    take: 1,
                    select: { id: true, status: true, paymentUrl: true, expiredAt: true },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    static async getOrderDetail(orderId: string, userId: string, role: string) {
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
                buyer: { select: { id: true, name: true, email: true } },
                assignedJoki: { select: { id: true, name: true } },
                topupDetail: {
                    include: {
                        package: true,
                        providerTransactions: {
                            select: { id: true, status: true, providerRef: true, updatedAt: true },
                        },
                    },
                },
                jokiDetail: {
                    select: {
                        id: true,
                        loginMethod: true,
                        startingRank: true,
                        targetRank: true,
                        requestHeroes: true,
                        customerNotes: true,
                        package: true,
                        progress: { orderBy: { createdAt: 'desc' } },
                    },
                },
                marketplaceDetail: {
                    include: {
                        listing: {
                            select: { id: true, title: true, rank: true, status: true },
                        },
                    },
                },
                escrow: true,
                payments: { include: { paymentMethod: true } },
                review: true,
            },
        });

        if (!order) throw new NotFoundError('Pesanan tidak ditemukan');

        const isAllowed =
            role === 'admin' ||
            order.buyerId === userId ||
            order.assignedJokiId === userId ||
            order.marketplaceDetail?.sellerId === userId;

        if (!isAllowed) {
            throw new ForbiddenError('Anda tidak memiliki akses ke detail pesanan ini');
        }

        return order;
    }

    /**
     * Tracking publik tanpa login menggunakan kode invoice (misal: INV-TOPUP-20261205-A1B2C3)
     * Data sensitif seperti email/password/kredensial tidak dikembalikan.
     */
    static async trackByCode(orderCode: string) {
        const order = await prisma.order.findUnique({
            where: { orderCode: orderCode.toUpperCase() },
            select: {
                id: true,
                orderCode: true,
                type: true,
                status: true,
                subtotal: true,
                fee: true,
                total: true,
                createdAt: true,
                completedAt: true,
                topupDetail: {
                    select: {
                        playerId: true,
                        serverId: true,
                        nickname: true,
                        package: { select: { name: true, amount: true } },
                    },
                },
                jokiDetail: {
                    select: {
                        startingRank: true,
                        targetRank: true,
                        package: { select: { name: true } },
                        progress: {
                            orderBy: { createdAt: 'desc' },
                            select: { status: true, message: true, createdAt: true },
                        },
                    },
                },
                marketplaceDetail: {
                    select: {
                        listing: { select: { title: true, rank: true } },
                    },
                },
                payments: {
                    orderBy: { createdAt: 'desc' },
                    take: 1,
                    select: { status: true, paymentUrl: true, expiredAt: true, paidAt: true },
                },
            },
        });

        if (!order) throw new NotFoundError('Nomor invoice tidak ditemukan');
        return order;
    }

    /**
     * Pembatalan pesanan oleh pembeli (hanya berlaku selama status masih pending_payment)
     */
    static async cancelOrder(orderId: string, userId: string) {
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: { marketplaceDetail: true },
        });

        if (!order) throw new NotFoundError('Pesanan tidak ditemukan');
        if (order.buyerId !== userId) {
            throw new ForbiddenError('Anda bukan pemilik pesanan ini');
        }
        if (order.status !== 'pending_payment') {
            throw new ConflictError(
                `Pesanan berstatus '${order.status}' tidak dapat dibatalkan secara mandiri`
            );
        }

        return prisma.$transaction(async (tx) => {
            const updated = await tx.order.update({
                where: { id: order.id },
                data: { status: 'cancelled' },
            });

            await tx.payment.updateMany({
                where: { orderId: order.id, status: 'pending' },
                data: { status: 'expired' },
            });

            // Jika pesanan marketplace dibatalkan, kembalikan status listing dari 'reserved' ke 'active'
            if (order.type === 'marketplace' && order.marketplaceDetail) {
                await tx.listing.updateMany({
                    where: {
                        id: order.marketplaceDetail.listingId,
                        status: 'reserved',
                    },
                    data: {
                        status: 'active',
                        version: { increment: 1 },
                    },
                });
            }

            return updated;
        });
    }

    /**
     * Memberikan ulasan & rating setelah pesanan berstatus 'completed'
     */
    static async createReview(
        orderId: string,
        userId: string,
        input: z.infer<typeof createReviewSchema>
    ) {
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
                review: true,
                marketplaceDetail: true,
            },
        });

        if (!order) throw new NotFoundError('Pesanan tidak ditemukan');
        if (order.buyerId !== userId) {
            throw new ForbiddenError('Hanya pembeli yang dapat memberikan ulasan');
        }
        if (order.status !== 'completed') {
            throw new AppError(
                'Ulasan hanya dapat diberikan setelah pesanan selesai',
                400,
                'ORDER_NOT_COMPLETED'
            );
        }
        if (order.review) {
            throw new ConflictError('Anda sudah memberikan ulasan untuk pesanan ini');
        }

        // Tentukan target user (penjoki untuk order joki, atau penjual untuk order marketplace)
        const targetUserId =
            order.type === 'joki'
                ? order.assignedJokiId
                : order.type === 'marketplace'
                    ? order.marketplaceDetail?.sellerId
                    : null;

        return prisma.review.create({
            data: {
                orderId: order.id,
                userId,
                targetUserId,
                rating: input.rating,
                comment: input.comment,
                isVisible: true,
            },
        });
    }
}