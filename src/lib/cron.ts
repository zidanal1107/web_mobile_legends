import { timingSafeEqual } from 'crypto';

/** Vercel mengirim GET dengan header: Authorization: Bearer <CRON_SECRET> */
export function isCronAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;

  const received = Buffer.from(req.headers.get('authorization') || '');
  const expected = Buffer.from(`Bearer ${secret}`);
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export function cronUnauthorized() {
  return Response.json(
    { success: false, error: { code: 'UNAUTHORIZED', message: 'Cron request tidak sah' } },
    { status: 401 }
  );
}
