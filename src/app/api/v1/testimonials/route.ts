import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, handleApiError } from '@/lib/http';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = Math.min(Number(searchParams.get('limit') || 20), 50);

    const reviews = await prisma.review.findMany({
      where: { isVisible: true },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { name: true } },
        order: { select: { type: true, orderCode: true } },
      },
    });

    // Sensor sebagian nama pembeli untuk privasi di halaman testimoni publik
    const sanitized = reviews.map((rev) => {
      const name = rev.author.name;
      const maskedName =
        name.length <= 2
          ? `${name[0]}*`
          : `${name.slice(0, 2)}${'*'.repeat(Math.min(name.length - 2, 5))}`;

      return {
        id: rev.id,
        rating: rev.rating,
        comment: rev.comment,
        orderType: rev.order.type,
        customerName: maskedName,
        createdAt: rev.createdAt,
      };
    });

    return ok(sanitized);
  } catch (error) {
    return handleApiError(error);
  }
}