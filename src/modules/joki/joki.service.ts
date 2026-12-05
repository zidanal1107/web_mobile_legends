import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { encryptCredentials } from '@/lib/crypto';
import { ConflictError, ForbiddenError, NotFoundError } from '@/lib/errors';
import { generateOrderCode } from '@/lib/utils';
import { PaymentService } from '@/modules/payment/payment.service';
import { createJokiOrderSchema, createJokiProgressSchema } from './joki.schema';

export class JokiService {
  static async getPackagesByGame(gameCode: string) {
    const game = await prisma.game.findUnique({
      where: { gameCode, isActive: true },
      include: {
        jokiPackages: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (!game) throw new NotFoundError('Game tidak ditemukan atau nonaktif');
    return game;
  }

  static async createOrder(userId: string, input: z.infer<typeof createJokiOrderSchema>) {
    const [pkg, paymentMethod, buyer] = await Promise.all([
      prisma.jokiPackage.findFirst({
        where: { id: input.packageId, isActive: true, game: { isActive: true } },
      }),
      prisma.paymentMethod.findFirst({
        where: { code: input.paymentMethodCode, isActive: true },
      }),
      prisma.user.findUnique({ where: { id: userId } }),
    ]);

    if (!pkg) throw new NotFoundError('Paket joki tidak tersedia');
    if (!paymentMethod) throw new NotFoundError('Metode pembayaran tidak tersedia');
    if (!buyer) throw new NotFoundError('User tidak ditemukan');

    // Enkripsi kredensial akun sebelum disimpan ke database
    const encrypted = encryptCredentials({
      emailOrUsername: input.emailOrUsername,
      password: input.password,
      backupCodes: input.backupCodes || null,
    });

    const orderCode = generateOrderCode('JOKI');
    const subtotal = pkg.price;
    const fee = 0;
    const total = subtotal + fee;

    const gateway = PaymentService.getGateway(paymentMethod.provider);
    const gatewayTrx = await gateway.createTransaction({
      orderCode,
      amount: total,
      paymentMethodCode: paymentMethod.code,
      customerName: buyer.name,
      customerEmail: buyer.email,
      customerPhone: buyer.phone,
    });

    return prisma.order.create({
      data: {
        orderCode,
        buyerId: userId,
        type: 'joki',
        status: 'pending_payment',
        subtotal,
        fee,
        total,
        note: input.customerNotes,
        jokiDetail: {
          create: {
            packageId: pkg.id,
            loginMethod: input.loginMethod,
            credentialsCiphertext: encrypted.ciphertext,
            encryptionKeyVersion: encrypted.keyVersion,
            startingRank: input.startingRank,
            targetRank: input.targetRank,
            requestHeroes: input.requestHeroes,
            customerNotes: input.customerNotes,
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
        jokiDetail: {
          select: {
            id: true,
            packageId: true,
            loginMethod: true,
            startingRank: true,
            targetRank: true,
            requestHeroes: true,
            customerNotes: true,
            package: true,
          },
        },
        payments: true,
      },
    });
  }

  static async getProgress(orderId: string, userId: string, role: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        jokiDetail: {
          include: {
            progress: {
              orderBy: { createdAt: 'desc' },
              include: { author: { select: { id: true, name: true, role: true } } },
            },
          },
        },
      },
    });

    if (!order || !order.jokiDetail) {
      throw new NotFoundError('Order joki tidak ditemukan');
    }

    const isOwner = order.buyerId === userId;
    const isAssignedJoki = order.assignedJokiId === userId;
    const isAdmin = role === 'admin';

    if (!isOwner && !isAssignedJoki && !isAdmin) {
      throw new ForbiddenError('Anda tidak memiliki akses ke progres order ini');
    }

    return {
      orderId: order.id,
      orderCode: order.orderCode,
      orderStatus: order.status,
      startingRank: order.jokiDetail.startingRank,
      targetRank: order.jokiDetail.targetRank,
      timeline: order.jokiDetail.progress,
    };
  }

  static async addProgress(
    orderId: string,
    authorId: string,
    role: string,
    input: z.infer<typeof createJokiProgressSchema>
  ) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { jokiDetail: true },
    });

    if (!order || !order.jokiDetail) {
      throw new NotFoundError('Order joki tidak ditemukan');
    }

    const isAssignedJoki = order.assignedJokiId === authorId;
    const isAdmin = role === 'admin';

    if (!isAssignedJoki && !isAdmin) {
      throw new ForbiddenError('Hanya penjoki yang ditugaskan atau admin yang dapat update progres');
    }

    if (order.status === 'pending_payment' || order.status === 'cancelled' || order.status === 'refunded') {
      throw new ConflictError(`Tidak dapat menambah progres pada order berstatus '${order.status}'`);
    }

    const isFinished = input.status === 'completed';

    return prisma.$transaction(async (tx) => {
      const progress = await tx.jokiProgress.create({
        data: {
          jokiDetailId: order.jokiDetail!.id,
          authorId,
          status: input.status,
          message: input.message,
        },
      });

      // Sinkronkan status order induk & hapus kredensial otomatis jika joki selesai
      if (isFinished) {
        await tx.order.update({
          where: { id: order.id },
          data: {
            status: 'completed',
            completedAt: new Date(),
          },
        });

        await tx.jokiOrderDetail.update({
          where: { id: order.jokiDetail!.id },
          data: {
            credentialsCiphertext: null,
            encryptionKeyVersion: null,
          },
        });
      } else if (input.status === 'processing' && order.status === 'paid') {
        await tx.order.update({
          where: { id: order.id },
          data: { status: 'processing' },
        });
      }

      return progress;
    });
  }
}