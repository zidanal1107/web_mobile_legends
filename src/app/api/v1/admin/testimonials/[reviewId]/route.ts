import { withRole } from '@/middleware/with-role';
import { updateTestimonialSchema } from '@/modules/admin/admin.schema';
import { AdminService } from '@/modules/admin/admin.service';
import { ok, handleApiError } from '@/lib/http';

export const PATCH = withRole<{ reviewId: string }>(['admin'], async (req, context) => {
  try {
    const { reviewId } = await context.params;
    const input = updateTestimonialSchema.parse(await req.json());
    return ok(await AdminService.updateTestimonial(reviewId, input));
  } catch (error) {
    return handleApiError(error);
  }
});