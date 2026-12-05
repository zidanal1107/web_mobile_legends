import { TripayGateway } from './gateways/tripay.gateway';
import { PaymentGatewayAdapter } from './gateways/gateway.interface';

export class PaymentService {
  static getGateway(provider?: string | null): PaymentGatewayAdapter {
    const activeGateway = (
      provider ||
      process.env.PAYMENT_GATEWAY ||
      'tripay'
    ).toLowerCase();

    switch (activeGateway) {
      case 'midtrans':
      case 'tripay':
      default:
        return new TripayGateway();
    }
  }
}