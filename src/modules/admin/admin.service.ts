import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { DisputeStatus } from '@prisma/client';
import { AppError, ConflictError, NotFoundError } from '@/lib/errors';
import {
    assignJokiSchema,
    createPackageSchema,
    moderateListingSchema,
    refundOrderSchema,
    reorderBannersSchema,
    resolveDisputeSchema,
    updateBannerSchema,
    updateGameSchema,
    updateOrderStatusSchema,
    updatePackageSchema,
    updatePaymentMethodSchema,
    updateTestimonialSchema,
} from './admin.schema';

export class AdminService {
    static async getDashboardSummary() {
        const [
            totalOrders,
            pendingOrders,
            completedRevenue,
            activeListings,
            openDisputes,
            totalUsers,
        ] = await Promise.all([
            prisma.order.count(),
            prisma.order.count({ where: { status: { in: ['paid', 'processing'] } } }),
            prisma.order.aggregate({
                where: { status: 'completed' },
                _sum: { total: true, fee: true },
            }),
            prisma.listing.count({ where: { status: 'active' } }),
            prisma.dispute.count({ where: { status: { in: ['open', 'reviewing'] } } }),
            prisma.user.count(),
        ]);

        return {
            totalOrders,
            pendingOrders,
            grossRevenue: completedRevenue._sum.total || 0,
            feeRevenue: completedRevenue._sum.fee || 0,
            activeListings,
            openDisputes,
            totalUsers,
        };
    }

    static async listOrders(filters: { status?: string; type?: string; search?: string }) {
        return prisma.order.findMany({
            where: {
                ...(filters.status ? { status: filters.status as never } : {}),
                ...(filters.type ? { type: filters.type as never } : {}),
                ...(filters.search ? { orderCode: { contains: filters.search } } : {}),
            },
            include: {
                buyer: { select: { id: true, name: true, email: true, phone: true } },
                assignedJoki: { select: { id: true, name: true } },
                topupDetail: { include: { package: true } },
                jokiDetail: { include: { package: true } },
                marketplaceDetail: { include: { listing: true } },
                escrow: true,
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    static async updateOrderStatus(
        orderId: string,
        input: z.infer<typeof updateOrderStatusSchema>
    ) {
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: { jokiDetail: true },
        });
        if (!order) throw new NotFoundError('Order tidak ditemukan');

        return prisma.$transaction(async (tx) => {
            const updated = await tx.order.update({
                where: { id: orderId },
                data: {
                    status: input.status,
                    ...(input.note ? { note: input.note } : {}),
                    ...(input.status === 'completed' ? { completedAt: new Date() } : {}),
                },
            });

            // Hapus kredensial joki otomatis jika admin menandai selesai
            if (input.status === 'completed' && order.jokiDetail) {
                await tx.jokiOrderDetail.update({
                    where: { id: order.jokiDetail.id },
                    data: { credentialsCiphertext: null, encryptionKeyVersion: null },
                });
            }

            return updated;
        });
    }

    static async assignJoki(orderId: string, input: z.infer<typeof assignJokiSchema>) {
        const [order, jokiUser] = await Promise.all([
            prisma.order.findUnique({
                where: { id: orderId },
                include: { jokiDetail: true },
            }),
            prisma.user.findUnique({ where: { id: input.jokiUserId } }),
        ]);

        if (!order || order.type !== 'joki' || !order.jokiDetail) {
            throw new NotFoundError('Order joki tidak ditemukan');
        }
        if (!jokiUser || (jokiUser.role !== 'joki' && jokiUser.role !== 'admin')) {
            throw new AppError('User yang dipilih bukan penjoki aktif', 400, 'INVALID_JOKI_USER');
        }

        return prisma.$transaction(async (tx) => {
            const updated = await tx.order.update({
                where: { id: orderId },
                data: {
                    assignedJokiId: jokiUser.id,
                    status: order.status === 'paid' ? 'processing' : order.status,
                },
            });

            await tx.jokiProgress.create({
                data: {
                    jokiDetailId: order.jokiDetail!.id,
                    authorId: jokiUser.id,
                    status: 'processing',
                    message: `Order ditugaskan kepada penjoki ${jokiUser.name}.`,
                },
            });

            return updated;
        });
    }

    static async refundOrder(orderId: string, input: z.infer<typeof refundOrderSchema>) {
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
                payments: { where: { status: 'paid' }, take: 1 },
                marketplaceDetail: true,
                escrow: true,
            },
        });

        if (!order) throw new NotFoundError('Order tidak ditemukan');
        if (input.amount > order.total) {
            throw new AppError('Nominal refund melebihi total pembayaran', 400, 'INVALID_REFUND_AMOUNT');
        }

        return prisma.$transaction(async (tx) => {
            const refund = await tx.refund.create({
                data: {
                    orderId: order.id,
                    paymentId: order.payments[0]?.id,
                    amount: input.amount,
                    reason: input.reason,
                    status: 'success',
                    referenceId: `REF-${order.orderCode}-${Date.now()}`,
                },
            });

            await tx.order.update({
                where: { id: order.id },
                data: { status: 'refunded' },
            });

            if (order.escrow) {
                await tx.escrow.update({
                    where: { id: order.escrow.id },
                    data: { status: 'refunded', version: { increment: 1 } },
                });
            }

            if (order.marketplaceDetail) {
                await tx.listing.update({
                    where: { id: order.marketplaceDetail.listingId },
                    data: { status: 'active', version: { increment: 1 } },
                });
            }

            return refund;
        });
    }

    static async moderateListing(
        listingId: string,
        input: z.infer<typeof moderateListingSchema>
    ) {
        const listing = await prisma.listing.findUnique({ where: { id: listingId } });
        if (!listing) throw new NotFoundError('Listing tidak ditemukan');

        return prisma.listing.update({
            where: { id: listingId },
            data: {
                status: input.action === 'approve' ? 'active' : 'rejected',
                version: { increment: 1 },
            },
        });
    }

    static async listDisputes(status?: string) {
        const validStatus =
            status && Object.values(DisputeStatus).includes(status as DisputeStatus)
                ? (status as DisputeStatus)
                : undefined;

        return prisma.dispute.findMany({
            where: validStatus ? { status: validStatus } : undefined,
            include: {
                openedBy: { select: { id: true, name: true, email: true } },
                escrow: {
                    include: {
                        order: { select: { id: true, orderCode: true, total: true } },
                        buyer: { select: { id: true, name: true } },
                        seller: { select: { id: true, name: true } },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    static async resolveDispute(
        disputeId: string,
        adminId: string,
        input: z.infer<typeof resolveDisputeSchema>
    ) {
        const dispute = await prisma.dispute.findUnique({
            where: { id: disputeId },
            include: {
                escrow: { include: { order: { include: { marketplaceDetail: true } } } },
            },
        });

        if (!dispute) throw new NotFoundError('Data sengketa tidak ditemukan');
        if (dispute.status === 'resolved' || dispute.status === 'rejected') {
            throw new ConflictError('Sengketa ini sudah diselesaikan sebelumnya');
        }

        const isSellerWin = input.decision === 'release_to_seller';

        return prisma.$transaction(async (tx) => {
            const resolved = await tx.dispute.update({
                where: { id: disputeId },
                data: {
                    status: 'resolved',
                    resolvedById: adminId,
                    adminNotes: input.adminNotes,
                    resolvedAt: new Date(),
                },
            });

            await tx.escrow.update({
                where: { id: dispute.escrowId },
                data: {
                    status: isSellerWin ? 'released' : 'refunded',
                    ...(isSellerWin ? { releasedAt: new Date() } : {}),
                    version: { increment: 1 },
                },
            });

            await tx.order.update({
                where: { id: dispute.escrow.orderId },
                data: {
                    status: isSellerWin ? 'completed' : 'refunded',
                    ...(isSellerWin ? { completedAt: new Date() } : {}),
                },
            });

            if (dispute.escrow.order.marketplaceDetail) {
                await tx.listing.update({
                    where: { id: dispute.escrow.order.marketplaceDetail.listingId },
                    data: {
                        status: isSellerWin ? 'sold' : 'active',
                        version: { increment: 1 },
                    },
                });
            }

            if (!isSellerWin) {
                await tx.refund.create({
                    data: {
                        orderId: dispute.escrow.orderId,
                        amount: dispute.escrow.amount,
                        reason: `Dispute resolved in favor of buyer: ${input.adminNotes}`,
                        status: 'success',
                        referenceId: `DISP-REF-${Date.now()}`,
                    },
                });
            }

            return resolved;
        });
    }

    static async createPackage(input: z.infer<typeof createPackageSchema>) {
        const game = await prisma.game.findUnique({ where: { gameCode: input.gameCode } });
        if (!game) throw new NotFoundError('Game tidak ditemukan');

        if (input.type === 'diamond') {
            if (!input.amount) {
                throw new AppError('Field amount wajib diisi untuk paket diamond', 400);
            }
            return prisma.diamondPackage.create({
                data: {
                    gameId: game.id,
                    name: input.name,
                    amount: input.amount,
                    price: input.price,
                    providerCode: input.providerCode,
                    image: input.image,
                    isActive: input.isActive,
                    sortOrder: input.sortOrder,
                },
            });
        }

        if (!input.rankFrom || !input.rankTo) {
            throw new AppError('Field rankFrom dan rankTo wajib diisi untuk paket joki', 400);
        }

        return prisma.jokiPackage.create({
            data: {
                gameId: game.id,
                name: input.name,
                description: input.description,
                rankFrom: input.rankFrom,
                rankTo: input.rankTo,
                price: input.price,
                image: input.image,
                isActive: input.isActive,
                sortOrder: input.sortOrder,
            },
        });
    }

    static async updatePackage(
        packageId: string,
        input: z.infer<typeof updatePackageSchema>
    ) {
        if (input.type === 'diamond') {
            return prisma.diamondPackage.update({
                where: { id: packageId },
                data: {
                    name: input.name,
                    amount: input.amount,
                    price: input.price,
                    providerCode: input.providerCode,
                    image: input.image,
                    isActive: input.isActive,
                    sortOrder: input.sortOrder,
                },
            });
        }

        return prisma.jokiPackage.update({
            where: { id: packageId },
            data: {
                name: input.name,
                description: input.description,
                rankFrom: input.rankFrom,
                rankTo: input.rankTo,
                price: input.price,
                image: input.image,
                isActive: input.isActive,
                sortOrder: input.sortOrder,
            },
        });
    }

    static async updateGame(
        gameCode: string,
        input: z.infer<typeof updateGameSchema>
    ) {
        const game = await prisma.game.findUnique({ where: { gameCode } });
        if (!game) throw new NotFoundError('Game tidak ditemukan');

        return prisma.game.update({
            where: { gameCode },
            data: input,
        });
    }

    static async updatePaymentMethod(
        code: string,
        input: z.infer<typeof updatePaymentMethodSchema>
    ) {
        const method = await prisma.paymentMethod.findUnique({ where: { code } });
        if (!method) throw new NotFoundError('Metode pembayaran tidak ditemukan');

        return prisma.paymentMethod.update({
            where: { code },
            data: input,
            include: { logoMedia: { select: { id: true, filePath: true, altText: true } } },
        });
    }

    static async listTestimonials(isVisible?: boolean) {
        return prisma.review.findMany({
            where: typeof isVisible === 'boolean' ? { isVisible } : undefined,
            include: {
                author: { select: { id: true, name: true, email: true } },
                order: { select: { id: true, orderCode: true, type: true } },
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    static async updateTestimonial(
        reviewId: string,
        input: z.infer<typeof updateTestimonialSchema>
    ) {
        const review = await prisma.review.findUnique({ where: { id: reviewId } });
        if (!review) throw new NotFoundError('Testimoni tidak ditemukan');

        return prisma.review.update({
            where: { id: reviewId },
            data: { isVisible: input.isVisible },
        });
    }

    static async updateBanner(
        bannerId: string,
        input: z.infer<typeof updateBannerSchema>
    ) {
        const banner = await prisma.banner.findUnique({ where: { id: bannerId } });
        if (!banner) throw new NotFoundError('Banner tidak ditemukan');

        return prisma.banner.update({
            where: { id: bannerId },
            data: {
                ...input,
                ...(input.startAt !== undefined
                    ? { startAt: input.startAt ? new Date(input.startAt) : null }
                    : {}),
                ...(input.endAt !== undefined
                    ? { endAt: input.endAt ? new Date(input.endAt) : null }
                    : {}),
            },
            include: { media: true },
        });
    }

    static async deleteBanner(bannerId: string) {
        const banner = await prisma.banner.findUnique({ where: { id: bannerId } });
        if (!banner) throw new NotFoundError('Banner tidak ditemukan');

        await prisma.banner.delete({ where: { id: bannerId } });
    }

    static async reorderBanners(input: z.infer<typeof reorderBannersSchema>) {
        await prisma.$transaction(
            input.items.map((item) =>
                prisma.banner.update({
                    where: { id: item.id },
                    data: { sortOrder: item.sortOrder },
                })
            )
        );

        return prisma.banner.findMany({
            include: { media: true },
            orderBy: { sortOrder: 'asc' },
        });
    }
}