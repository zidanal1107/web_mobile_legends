import { NextRequest } from 'next/server';
import { WebhookService } from '@/modules/payment/webhook.service';
import { ok, handleApiError } from '@/lib/http';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const result = await WebhookService.handleTopupProviderWebhook(rawBody, req.headers);
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}