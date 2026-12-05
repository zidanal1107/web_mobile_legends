import { withRole } from '@/middleware/with-role';
import { createPackageSchema } from '@/modules/admin/admin.schema';
import { AdminService } from '@/modules/admin/admin.service';
import { ok, handleApiError } from '@/lib/http';

export const POST = withRole(['admin'], async (req) => {
  try {
    const input = createPackageSchema.parse(await req.json());
    return ok(await AdminService.createPackage(input), 201);
  } catch (error) {
    return handleApiError(error);
  }
});