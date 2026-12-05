import { prisma } from '@/lib/prisma';
import { ok, handleApiError } from '@/lib/http';

export async function GET() {
  try {
    const games = await prisma.game.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
    return ok(games);
  } catch (error) {
    return handleApiError(error);
  }
}