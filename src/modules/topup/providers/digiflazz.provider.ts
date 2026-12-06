import crypto from 'crypto';
import {
  ExecuteTopupParams,
  ExecuteTopupResult,
  TopupProviderAdapter,
  ValidateAccountResult,
} from './provider.interface';

export class DigiflazzProvider implements TopupProviderAdapter {
  private readonly username =
    process.env.TOPUP_PROVIDER_USERNAME || process.env.DIGIFLAZZ_USERNAME || '';
  private readonly apiKey =
    process.env.TOPUP_PROVIDER_KEY || process.env.DIGIFLAZZ_API_KEY || '';
  private readonly baseUrl = 'https://api.digiflazz.com/v1';

  async validateAccount(
    gameCode: string,
    playerId: string,
    serverId?: string
  ): Promise<ValidateAccountResult> {
    // Fallback mode development jika kredensial API belum dipasang
    if (!this.username || !this.apiKey) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('TOPUP_PROVIDER_USERNAME dan TOPUP_PROVIDER_KEY wajib diisi');
      }
      return {
        valid: true,
        nickname: `Player_${playerId}${serverId ? `(${serverId})` : ''}`,
      };
    }

    // Contoh integrasi ke endpoint cek ID game (bisa disesuaikan dengan VIP Reseller / Apigames)
    const customerNo = serverId ? `${playerId}${serverId}` : playerId;
    const sign = crypto
      .createHash('md5')
      .update(`${this.username}${this.apiKey}${customerNo}`)
      .digest('hex');

    const res = await fetch(`${this.baseUrl}/transaction`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        commands: 'pln-subscribe', // Sesuaikan command cek nickname supplier aktif kamu
        username: this.username,
        customer_no: customerNo,
        sign,
      }),
    });

    const data = await res.json();
    if (data?.data?.name) {
      return { valid: true, nickname: data.data.name };
    }
    return { valid: false };
  }

  async executeTopup(params: ExecuteTopupParams): Promise<ExecuteTopupResult> {
    const customerNo = params.serverId
      ? `${params.playerId}${params.serverId}`
      : params.playerId;

    if (!this.username || !this.apiKey) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('TOPUP_PROVIDER_USERNAME dan TOPUP_PROVIDER_KEY wajib diisi');
      }
      return {
        providerRef: `MOCK-DF-${params.referenceId}`,
        status: 'processing',
        rawResponse: { mock: true, customerNo, sku: params.providerCode },
      };
    }

    const sign = crypto
      .createHash('md5')
      .update(`${this.username}${this.apiKey}${params.referenceId}`)
      .digest('hex');

    const res = await fetch(`${this.baseUrl}/transaction`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: this.username,
        buyer_sku_code: params.providerCode,
        customer_no: customerNo,
        ref_id: params.referenceId,
        sign,
      }),
    });

    const json = await res.json();
    const rc = json?.data?.rc;

    // RC '00' = Sukses, '03' = Pending/Processing di Digiflazz
    const status = rc === '00' ? 'success' : rc === '03' ? 'processing' : 'failed';

    return {
      providerRef: json?.data?.ref_id,
      status,
      rawResponse: json,
    };
  }
}