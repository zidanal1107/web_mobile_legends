import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { AppError, NotFoundError, UnauthorizedError } from '@/lib/errors';
import { PaymentService } from './payment.service';
import { DigiflazzProvider } from '@/modules/topup/providers/digiflazz.provider';

export class WebhookService {
  /**
   * 1. Menangani callback dari Payment Gateway (Tripay / Midtrans / Xendit)
   */
  static async handlePaymentWebhook(rawBody: string, headers: Headers) {
    const gateway = PaymentService.getGateway('tripay');
    if (!gateway.verifyWebhookSignature(rawBody, headers)) {
      throw new UnauthorizedError('Signature webhook pembayaran tidak valid');
    }

    const payload = JSON.parse(rawBody);
    // Mendukung format Tripay (merchant_ref, reference, status) maupun mock testing
    const orderCode: string = payload.merchant_ref || payload.order_code;
    const externalId: string = payload.reference || payload.external_id || orderCode;
    const rawStatus: string = (payload.status || '').toUpperCase();
    const eventId = `${externalId}:${rawStatus}`;

    if (!orderCode || !rawStatus) {
      throw new AppError('Payload webhook pembayaran tidak lengkap', 400, 'INVALID_PAYLOAD');
    }

    // Idempotency Check: cegah pemrosesan ganda jika gateway melakukan retry
    const existingEvent = await prisma.webhookEvent.findUnique({
      where: { provider_eventId: { provider: 'payment_gateway', eventId } },
    });

    if (existingEvent?.processedAt) {
      return { status: 'ignored', reason: 'Event sudah diproses sebelumnya' };
    }

    const webhookRecord = await prisma.webhookEvent.upsert({
      where: { provider_eventId: { provider: 'payment_gateway', eventId } },
      create: {
        provider: 'payment_gateway',
        eventId,
        eventType: `PAYMENT_${rawStatus}`,
        payload,
      },
      update: {},
    });

    const order = await prisma.order.findUnique({
      where: { orderCode },
      include: {
        payments: { orderBy: { createdAt: 'desc' }, take: 1 },
        topupDetail: { include: { package: true } },
        jokiDetail: true,
        marketplaceDetail: true,
      },
    });

    if (!order) {
      throw new NotFoundError(`Order dengan kode ${orderCode} tidak ditemukan`);
    }

    // Jika pembayaran EXPIRED / FAILED
    if (rawStatus === 'EXPIRED' || rawStatus === 'FAILED') {
      await prisma.$transaction(async (tx) => {
        if (order.status === 'pending_payment') {
          await tx.order.update({
            where: { id: order.id },
            data: { status: 'cancelled' },
          });

          if (order.payments[0]) {
            await tx.payment.update({
              where: { id: order.payments[0].id },
              data: { status: rawStatus === 'EXPIRED' ? 'expired' : 'failed' },
            });
          }

          // Kembalikan status listing akun marketplace agar bisa dibeli orang lain
          if (order.type === 'marketplace' && order.marketplaceDetail) {
            await tx.listing.updateMany({
              where: { id: order.marketplaceDetail.listingId, status: 'reserved' },
              data: { status: 'active', version: { increment: 1 } },
            });
          }
        }

        await tx.webhookEvent.update({
          where: { id: webhookRecord.id },
          data: { processedAt: new Date() },
        });
      });

      return { status: 'processed', orderStatus: 'cancelled' };
    }

    // Jika pembayaran PAID (Lunas)
    if (rawStatus === 'PAID' && order.status === 'pending_payment') {
      await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: order.id },
          data: { status: 'paid' },
        });

        if (order.payments[0]) {
          await tx.payment.update({
            where: { id: order.payments[0].id },
            data: { status: 'paid', paidAt: new Date() },
          });
        }

        // A. Jika JOKI: buat catatan progres awal 'waiting'
        if (order.type === 'joki' && order.jokiDetail) {
          await tx.jokiProgress.create({
            data: {
              jokiDetailId: order.jokiDetail.id,
              authorId: order.buyerId,
              status: 'waiting',
              message: 'Pembayaran diterima. Menunggu penugasan penjoki oleh admin.',
            },
          });
        }

        // B. Jika MARKETPLACE: buat record Escrow (Rekber) otomatis
        if (order.type === 'marketplace' && order.marketplaceDetail) {
          await tx.escrow.create({
            data: {
              orderId: order.id,
              buyerId: order.buyerId,
              sellerId: order.marketplaceDetail.sellerId,
              amount: order.subtotal,
              status: 'awaiting_delivery',
            },
          });
        }

        await tx.webhookEvent.update({
          where: { id: webhookRecord.id },
          data: { processedAt: new Date() },
        });
      });

      // C. Jika TOPUP: eksekusi pengiriman diamond ke supplier (di luar DB lock agar tidak blocking)
      if (order.type === 'topup' && order.topupDetail) {
        await this.dispatchTopupToProvider(order.id, order.orderCode, order.topupDetail);
      }

      return { status: 'processed', orderStatus: 'paid' };
    }

    await prisma.webhookEvent.update({
      where: { id: webhookRecord.id },
      data: { processedAt: new Date() },
    });

    return { status: 'ignored', reason: `Status order saat ini: ${order.status}` };
  }

  /**
   * Mengirim request top up ke API Supplier (Digiflazz / VIP Reseller) setelah lunas
   */
  private static async dispatchTopupToProvider(
    orderId: string,
    orderCode: string,
    topupDetail: {
      id: string;
      playerId: string;
      serverId: string | null;
      package: { providerCode: string | null };
    }
  ) {
    const referenceId = `TRX-${orderCode}`;
    const providerCode = topupDetail.package.providerCode || 'ML_DEFAULT';

    const providerTrx = await prisma.providerTransaction.create({
      data: {
        topupDetailId: topupDetail.id,
        provider: 'digiflazz',
        referenceId,
        status: 'processing',
      },
    });

    await prisma.order.update({
      where: { id: orderId },
      data: { status: 'processing' },
    });

    const provider = new DigiflazzProvider();
    const result = await provider.executeTopup({
      referenceId,
      providerCode,
      playerId: topupDetail.playerId,
      serverId: topupDetail.serverId,
    });

    await prisma.providerTransaction.update({
      where: { id: providerTrx.id },
      data: {
        providerRef: result.providerRef,
        status: result.status,
        responseData: result.rawResponse as object,
      },
    });

    if (result.status === 'success') {
      await prisma.order.update({
        where: { id: orderId },
        data: { status: 'completed', completedAt: new Date() },
      });
    } else if (result.status === 'failed') {
      await prisma.order.update({
        where: { id: orderId },
        data: { status: 'failed' },
      });
    }
  }

  /**
   * 2. Menangani callback status dari Supplier Top Up (Digiflazz / VIP Reseller)
   */
  static async handleTopupProviderWebhook(rawBody: string, headers: Headers) {
    const secret = process.env.DIGIFLAZZ_WEBHOOK_SECRET || '';
    if (process.env.NODE_ENV === 'production' && !secret) {
      throw new UnauthorizedError('DIGIFLAZZ_WEBHOOK_SECRET wajib diisi di production');
    }
    if (secret) {
      const signature = headers.get('x-hub-signature') || '';
      const expected =
        'sha1=' + crypto.createHmac('sha1', secret).update(rawBody).digest('hex');
      const received = Buffer.from(signature);
      const expectedBuffer = Buffer.from(expected);
      if (
        received.length !== expectedBuffer.length ||
        !crypto.timingSafeEqual(received, expectedBuffer)
      ) {
        throw new UnauthorizedError('Signature webhook supplier tidak valid');
      }
    }

    const payload = JSON.parse(rawBody);
    const data = payload.data || payload;
    const referenceId: string = data.ref_id;
    const rc: string = data.rc; // '00' = Sukses, '01'/'02' = Gagal, '03' = Pending
    const sn: string | undefined = data.sn;

    if (!referenceId || !rc) {
      throw new AppError('Payload webhook supplier tidak lengkap', 400, 'INVALID_PAYLOAD');
    }

    const eventId = `${referenceId}:${rc}`;
    const existingEvent = await prisma.webhookEvent.findUnique({
      where: { provider_eventId: { provider: 'topup_provider', eventId } },
    });

    if (existingEvent?.processedAt) {
      return { status: 'ignored', reason: 'Callback supplier sudah diproses' };
    }

    const webhookRecord = await prisma.webhookEvent.upsert({
      where: { provider_eventId: { provider: 'topup_provider', eventId } },
      create: {
        provider: 'topup_provider',
        eventId,
        eventType: `TOPUP_RC_${rc}`,
        payload,
      },
      update: {},
    });

    const providerTrx = await prisma.providerTransaction.findUnique({
      where: { referenceId },
      include: { topupDetail: { include: { order: true } } },
    });

    if (!providerTrx) {
      throw new NotFoundError(`Transaksi provider ${referenceId} tidak ditemukan`);
    }

    const orderId = providerTrx.topupDetail.orderId;

    if (rc === '00') {
      await prisma.$transaction([
        prisma.providerTransaction.update({
          where: { id: providerTrx.id },
          data: {
            status: 'success',
            providerRef: sn || providerTrx.providerRef,
            responseData: payload,
          },
        }),
        prisma.order.update({
          where: { id: orderId },
          data: { status: 'completed', completedAt: new Date() },
        }),
        prisma.webhookEvent.update({
          where: { id: webhookRecord.id },
          data: { processedAt: new Date() },
        }),
      ]);
    } else if (rc !== '03') {
      // Selain '00' (sukses) dan '03' (pending), tandai gagal agar admin bisa proses refund/retry
      await prisma.$transaction([
        prisma.providerTransaction.update({
          where: { id: providerTrx.id },
          data: { status: 'failed', responseData: payload },
        }),
        prisma.order.update({
          where: { id: orderId },
          data: { status: 'failed' },
        }),
        prisma.webhookEvent.update({
          where: { id: webhookRecord.id },
          data: { processedAt: new Date() },
        }),
      ]);
    }

    return { status: 'processed', referenceId, rc };
  }
}