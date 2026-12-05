import { NextRequest } from 'next/server';
import { AuthService } from '@/modules/auth/auth.service';
import { ok, handleApiError } from '@/lib/http';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const token = body?.refreshToken || req.cookies.get('refresh_token')?.value;

    await AuthService.logout(token);

    const response = ok({ message: 'Berhasil logout' });
    response.cookies.delete({ name: 'refresh_token', path: '/api/v1/auth' });
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}