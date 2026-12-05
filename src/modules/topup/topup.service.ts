import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { AppError, NotFoundError } from '@/lib/errors';
import { generateOrderCode } from '@/lib/utils';
import { PaymentService } from '@/modules/payment/payment.service';
import { DigiflazzProvider } from './providers/digiflazz.provider';
import { createTopupOrderSchema, validateAccountSchema } from './topup.schema';

export class TopupService {
  private static provider = new DigiflazzProvider();

  static async getPackagesByGame(gameCode: string) {
    const game = await prisma.game.findUnique({
      where: { gameCode, isActive: true },
      include: {
        diamondPackages: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (!game) throw new NotFoundError('Game tidak ditemukan atau nonaktif');
    return game;
  }

  static async validateAccount(input: z.infer<typeof validateAccountSchema>) {
    const game = await prisma.game.findUnique({
      where: { gameCode: input.gameCode, isActive: true },
    });
    if (!game) throw new NotFoundError('Game tidak ditemukan');

    const result = await this.provider.validateAccount(
      input.gameCode,
      input.playerId,
      input.serverId
    );

    if (!result.valid) {
      throw new AppError('ID Akun atau Zone ID tidak ditemukan', 400, 'INVALID_GAME_ACCOUNT');
    }

    return result;
  }

  static async createOrder(userId: string, input: z.infer<typeof createTopupOrderSchema>) {
    // 1. Validasi paket & metode pembayaran langsung dari database (anti manipulasi harga)
    const [pkg, paymentMethod, buyer] = await Promise.all([
      prisma.diamondPackage.findFirst({
        where: { id: input.packageId, isActive: true, game: { isActive: true } },
      }),
      prisma.paymentMethod.findFirst({
        where: { code: input.paymentMethodCode, isActive: true },
      }),
      prisma.user.findUnique({ where: { id: userId } }),
    ]);

    if (!pkg) throw new NotFoundError('Paket diamond tidak tersedia');
    if (!paymentMethod) throw new NotFoundError('Metode pembayaran tidak tersedia');
    if (!buyer) throw new NotFoundError('User tidak ditemukan');

    const orderCode = generateOrderCode('TOPUP');
    const subtotal = pkg.price;
    const fee = 0; // Bisa diisi kalkulasi biaya admin payment gateway
    const total = subtotal + fee;

    // 2. Request tagihan ke Payment Gateway
    const gateway = PaymentService.getGateway(paymentMethod.provider);
    const gatewayTrx = await gateway.createTransaction({
      orderCode,
      amount: total,
      paymentMethodCode: paymentMethod.code,
      customerName: buyer.name,
      customerEmail: buyer.email,
      customerPhone: buyer.phone,
    });

    // 3. Simpan Order, TopupOrderDetail, dan Payment secara atomik
    const order = await prisma.order.create({
      data: {
        orderCode,
        buyerId: userId,
        type: 'topup',
        status: 'pending_payment',
        subtotal,
        fee,
        total,
        note: input.note,
        topupDetail: {
          create: {
            packageId: pkg.id,
            playerId: input.playerId,
            serverId: input.serverId,
            nickname: input.nickname,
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
        topupDetail: { include: { package: true } },
        payments: true,
      },
    });

    return order;
  }
}