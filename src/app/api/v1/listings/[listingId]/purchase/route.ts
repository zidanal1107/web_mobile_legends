import { withAuth } from '@/middleware/with-auth';
import { purchaseListingSchema } from '@/modules/listing/listing.schema';
import { ListingService } from '@/modules/listing/listing.service';
import { ok, handleApiError } from '@/lib/http';

export const POST = withAuth(async (req, context) => {
  try {
    const { listingId } = await context.params;
    const body = await req.json();
    const input = purchaseListingSchema.parse(body);
    const order = await ListingService.purchase(listingId, req.user.sub, input);
    return ok(order, 201);
  } catch (error) {
    return handleApiError(error);
  }
});