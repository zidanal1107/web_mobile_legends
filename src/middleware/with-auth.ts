import { NextRequest } from 'next/server';
import { verifyAccessToken, JwtPayloadData } from '@/lib/jwt';
import { UnauthorizedError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';

export type AuthenticatedRequest = NextRequest & {
  user: JwtPayloadData;
};

export type AuthHandler<P = Record<string, string>> = (
  req: AuthenticatedRequest,
  context: { params: Promise<P> }
) => Promise<Response>;

export function withAuth<P = Record<string, string>>(handler: AuthHandler<P>) {
  return async (req: NextRequest, context: { params: Promise<P> }) => {
    try {
      const authHeader = req.headers.get('authorization');
      const bearerToken = authHeader?.startsWith('Bearer ')
        ? authHeader.slice(7)
        : null;
      const cookieToken = req.cookies.get('access_token')?.value;
      const token = bearerToken || cookieToken;

      if (!token) {
        throw new UnauthorizedError('Token autentikasi tidak ditemukan');
      }

      const user = await verifyAccessToken(token);
      const authReq = req as AuthenticatedRequest;
      authReq.user = user;

      return await handler(authReq, context);
    } catch (error) {
      // jose memakai kode error (ERR_JWT_*, ERR_JWS_*) yang stabil.
      // error.name tidak bisa diandalkan karena ter-minify di build production.
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';

      if (code.startsWith('ERR_JWT') || code.startsWith('ERR_JWS')) {
        const message =
          code === 'ERR_JWT_EXPIRED'
            ? 'Sesi telah berakhir, silakan refresh token'
            : 'Token tidak valid';
        return handleApiError(new UnauthorizedError(message));
      }
      return handleApiError(error);
    }
  };
}