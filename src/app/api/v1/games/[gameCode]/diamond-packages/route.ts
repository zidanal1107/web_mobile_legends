import { NextRequest } from 'next/server';
import { TopupService } from '@/modules/topup/topup.service';
import { ok, handleApiError } from '@/lib/http';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ gameCode: string }> }
) {
  try {
    const { gameCode } = await context.params;
    const data = await TopupService.getPackagesByGame(gameCode);
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}