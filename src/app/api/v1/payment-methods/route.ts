import { prisma } from '@/lib/prisma';
import { ok, handleApiError } from '@/lib/http';

export async function GET() {
  try {
    const methods = await prisma.paymentMethod.findMany({
      where: { isActive: true },
      include: {
        logoMedia: { select: { filePath: true, altText: true } },
      },
      orderBy: { name: 'asc' },
    });
    return ok(methods);
  } catch (error) {
    return handleApiError(error);
  }
}