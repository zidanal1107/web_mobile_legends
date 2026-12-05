import { withRole } from '@/middleware/with-role';
import { updatePackageSchema } from '@/modules/admin/admin.schema';
import { AdminService } from '@/modules/admin/admin.service';
import { ok, handleApiError } from '@/lib/http';

export const PATCH = withRole(['admin'], async (req, context) => {
  try {
    const { packageId } = await context.params;
    const input = updatePackageSchema.parse(await req.json());
    return ok(await AdminService.updatePackage(packageId, input));
  } catch (error) {
    return handleApiError(error);
  }
});