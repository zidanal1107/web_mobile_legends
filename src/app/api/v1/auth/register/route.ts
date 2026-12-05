import { NextRequest } from 'next/server';
import { registerSchema } from '@/modules/auth/auth.schema';
import { AuthService } from '@/modules/auth/auth.service';
import { ok, handleApiError } from '@/lib/http';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const input = registerSchema.parse(body);
    const result = await AuthService.register(input);

    const response = ok(result, 201);
    response.cookies.set('refresh_token', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/v1/auth',
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}