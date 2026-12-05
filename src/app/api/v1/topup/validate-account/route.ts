import { NextRequest } from 'next/server';
import { validateAccountSchema } from '@/modules/topup/topup.schema';
import { TopupService } from '@/modules/topup/topup.service';
import { ok, handleApiError } from '@/lib/http';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const input = validateAccountSchema.parse(body);
    const result = await TopupService.validateAccount(input);
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}