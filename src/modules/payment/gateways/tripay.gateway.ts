import crypto from 'crypto';
import {
  CreatePaymentParams,
  CreatePaymentResult,
  PaymentGatewayAdapter,
} from './gateway.interface';

export class TripayGateway implements PaymentGatewayAdapter {
  private readonly apiKey = process.env.TRIPAY_API_KEY || '';
  private readonly privateKey = process.env.TRIPAY_PRIVATE_KEY || '';
  private readonly merchantCode = process.env.TRIPAY_MERCHANT_CODE || '';
  private readonly baseUrl =
    process.env.TRIPAY_IS_PRODUCTION === 'true'
      ? 'https://tripay.co.id/api'
      : 'https://tripay.co.id/api-sandbox';

  async createTransaction(params: CreatePaymentParams): Promise<CreatePaymentResult> {
    // Jika env belum diisi saat development, kembalikan mock URL agar alur tetap bisa dites
    if (!this.apiKey || !this.privateKey || !this.merchantCode) {
      return {
        externalId: `MOCK-PAY-${params.orderCode}`,
        paymentUrl: `https://checkout-sandbox.local/pay/${params.orderCode}`,
        expiredAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      };
    }

    const signature = crypto
      .createHmac('sha256', this.privateKey)
      .update(`${this.merchantCode}${params.orderCode}${params.amount}`)
      .digest('hex');

    const response = await fetch(`${this.baseUrl}/transaction/create`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        method: params.paymentMethodCode,
        merchant_ref: params.orderCode,
        amount: params.amount,
        customer_name: params.customerName,
        customer_email: params.customerEmail,
        customer_phone: params.customerPhone || '081234567890',
        order_items: [
          {
            name: `Order ${params.orderCode}`,
            price: params.amount,
            quantity: 1,
          },
        ],
        expired_time: Math.floor(Date.now() / 1000) + 24 * 60 * 60,
        signature,
      }),
    });

    const json = await response.json();
    if (!json.success) {
      throw new Error(`Payment Gateway Error: ${json.message}`);
    }

    return {
      externalId: json.data.reference,
      paymentUrl: json.data.checkout_url,
      expiredAt: new Date(json.data.expired_time * 1000),
    };
  }

  verifyWebhookSignature(rawBody: string, headers: Headers): boolean {
    if (!this.privateKey) return true; // Bypass hanya saat mock dev tanpa key
    const callbackSignature = headers.get('x-callback-signature');
    if (!callbackSignature) return false;

    const expectedSignature = crypto
      .createHmac('sha256', this.privateKey)
      .update(rawBody)
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(callbackSignature),
      Buffer.from(expectedSignature)
    );
  }
}