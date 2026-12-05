import { withRole } from '@/middleware/with-role';
import { updateGameSchema } from '@/modules/admin/admin.schema';
import { AdminService } from '@/modules/admin/admin.service';
import { ok, handleApiError } from '@/lib/http';

export const PATCH = withRole<{ gameCode: string }>(['admin'], async (req, context) => {
  try {
    const { gameCode } = await context.params;
    const input = updateGameSchema.parse(await req.json());
    return ok(await AdminService.updateGame(gameCode, input));
  } catch (error) {
    return handleApiError(error);
  }
});