import { NextRequest } from 'next/server';
import { withAuth } from '@/middleware/with-auth';
import { updateListingSchema } from '@/modules/listing/listing.schema';
import { ListingService } from '@/modules/listing/listing.service';
import { ok, handleApiError } from '@/lib/http';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ listingId: string }> }
) {
  try {
    const { listingId } = await context.params;
    const listing = await ListingService.getDetail(listingId);
    return ok(listing);
  } catch (error) {
    return handleApiError(error);
  }
}

export const PATCH = withAuth(async (req, context) => {
  try {
    const { listingId } = await context.params;
    const body = await req.json();
    const input = updateListingSchema.parse(body);
    const updated = await ListingService.update(
      listingId,
      req.user.sub,
      req.user.role === 'admin',
      input
    );
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
});

export const DELETE = withAuth(async (req, context) => {
  try {
    const { listingId } = await context.params;
    await ListingService.remove(listingId, req.user.sub, req.user.role === 'admin');
    return ok({ message: 'Listing berhasil dihapus' });
  } catch (error) {
    return handleApiError(error);
  }
});