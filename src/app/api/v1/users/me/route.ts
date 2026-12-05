import { withAuth } from '@/middleware/with-auth';
import { AuthService } from '@/modules/auth/auth.service';
import { updateProfileSchema } from '@/modules/auth/auth.schema';
import { ok, handleApiError } from '@/lib/http';

export const GET = withAuth(async (req) => {
  try {
    const user = await AuthService.getMe(req.user.sub);
    return ok(user);
  } catch (error) {
    return handleApiError(error);
  }
});

export const PATCH = withAuth(async (req) => {
  try {
    const body = await req.json();
    const input = updateProfileSchema.parse(body);
    const updatedUser = await AuthService.updateMe(req.user.sub, input);
    return ok(updatedUser);
  } catch (error) {
    return handleApiError(error);
  }
});