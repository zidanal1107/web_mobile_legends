import { Role } from '@prisma/client';
import { ForbiddenError } from '@/lib/errors';
import { AuthHandler, withAuth } from './with-auth';

export function withRole<P = Record<string, string>>(
  allowedRoles: Role[],
  handler: AuthHandler<P>
) {
  return withAuth<P>(async (req, context) => {
    if (!allowedRoles.includes(req.user.role)) {
      throw new ForbiddenError(
        `Akses ditolak. Role yang diizinkan: ${allowedRoles.join(', ')}`
      );
    }
    return handler(req, context);
  });
}