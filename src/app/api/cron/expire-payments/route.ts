import { cronUnauthorized, isCronAuthorized } from '@/lib/cron';
import { CronService } from '@/modules/cron/cron.service';

export const maxDuration = 60;

export async function GET(req: Request) {
  if (!isCronAuthorized(req)) return cronUnauthorized();

  try {
    return Response.json({ success: true, data: await CronService.expirePayments() });
  } catch (error) {
    console.error('[CRON_EXPIRE_PAYMENTS]:', error);
    return Response.json(
      { success: false, error: { code: 'CRON_FAILED', message: 'Gagal memproses pembayaran kedaluwarsa' } },
      { status: 500 }
    );
  }
}
