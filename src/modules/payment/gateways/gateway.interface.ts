export interface CreatePaymentParams {
  orderCode: string;
  amount: number;
  paymentMethodCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
}

export interface CreatePaymentResult {
  externalId: string;
  paymentUrl: string;
  expiredAt: Date;
}

export interface PaymentGatewayAdapter {
  createTransaction(params: CreatePaymentParams): Promise<CreatePaymentResult>;
  verifyWebhookSignature(rawBody: string, headers: Headers): boolean;
}