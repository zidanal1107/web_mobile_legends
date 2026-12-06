import { NextRequest } from 'next/server';
import { refreshSchema } from '@/modules/auth/auth.schema';
import { AuthService } from '@/modules/auth/auth.service';
import { UnauthorizedError } from '@/lib/errors';
import { ok, handleApiError } from '@/lib/http';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = refreshSchema.parse(body);
    const token = parsed.refreshToken || req.cookies.get('refresh_token')?.value;

    if (!token) {
      throw new UnauthorizedError('Refresh token tidak ditemukan');
    }

    const tokens = await AuthService.refresh(token);
    const response = ok(tokens);

    response.cookies.set('refresh_token', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/v1/auth',
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code.startsWith('ERR_JWT') || code.startsWith('ERR_JWS')) {
      return handleApiError(new UnauthorizedError('Refresh token tidak valid atau kedaluwarsa'));
    }
    return handleApiError(error);
  }
}