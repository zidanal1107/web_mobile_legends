import { z } from 'zod';
import { withRole } from '@/middleware/with-role';
import { prisma } from '@/lib/prisma';
import { ok, handleApiError } from '@/lib/http';

const createPaymentMethodSchema = z.object({
  code: z.string().min(2).max(30).toUpperCase(),
  name: z.string().min(2).max(100),
  provider: z.string().min(2).max(50).default('tripay'),
  logoMediaId: z.string().uuid().optional(),
  isActive: z.boolean().default(true),
});

export const POST = withRole(['admin'], async (req) => {
  try {
    const input = createPaymentMethodSchema.parse(await req.json());
    const method = await prisma.paymentMethod.create({
      data: input,
      include: { logoMedia: { select: { id: true, filePath: true, altText: true } } },
    });
    return ok(method, 201);
  } catch (error) {
    return handleApiError(error);
  }
});