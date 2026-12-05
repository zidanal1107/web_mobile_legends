import { withRole } from '@/middleware/with-role';
import { moderateListingSchema } from '@/modules/admin/admin.schema';
import { AdminService } from '@/modules/admin/admin.service';
import { ok, handleApiError } from '@/lib/http';

export const POST = withRole(['admin'], async (req, context) => {
  try {
    const { listingId } = await context.params;
    const input = moderateListingSchema.parse(await req.json());
    return ok(await AdminService.moderateListing(listingId, input));
  } catch (error) {
    return handleApiError(error);
  }
});