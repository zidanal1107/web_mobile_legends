import { withRole } from '@/middleware/with-role';
import { prisma } from '@/lib/prisma';
import { ok, handleApiError } from '@/lib/http';

export const GET = withRole(['admin'], async (req) => {
  try {
    const { searchParams } = new URL(req.url);
    const role = searchParams.get('role');
    const search = searchParams.get('search');

    const users = await prisma.user.findMany({
      where: {
        ...(role ? { role: role as never } : {}),
        ...(search
          ? {
            OR: [
              // MySQL/TiDB melakukan pencarian case-insensitive secara default
              { name: { contains: search } },
              { email: { contains: search } },
            ],
          }
          : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return ok(users);
  } catch (error) {
    return handleApiError(error);
  }
});