import { z } from 'zod';
import { withRole } from '@/middleware/with-role';
import { prisma } from '@/lib/prisma';
import { ok, handleApiError } from '@/lib/http';

const createGameSchema = z.object({
  gameCode: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/),
  name: z.string().min(2).max(100),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const GET = withRole(['admin'], async () => {
  try {
    const games = await prisma.game.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            diamondPackages: true,
            jokiPackages: true,
            listings: true,
          },
        },
      },
    });
    return ok(games);
  } catch (error) {
    return handleApiError(error);
  }
});

export const POST = withRole(['admin'], async (req) => {
  try {
    const input = createGameSchema.parse(await req.json());
    const game = await prisma.game.create({ data: input });
    return ok(game, 201);
  } catch (error) {
    return handleApiError(error);
  }
});