import { NextRequest } from 'next/server';
import { withAuth } from '@/middleware/with-auth';
import { createListingSchema } from '@/modules/listing/listing.schema';
import { ListingService } from '@/modules/listing/listing.service';
import { ok, handleApiError } from '@/lib/http';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const listings = await ListingService.listPublic({
      gameCode: searchParams.get('gameCode') || undefined,
      minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
      maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
      search: searchParams.get('search') || undefined,
    });
    return ok(listings);
  } catch (error) {
    return handleApiError(error);
  }
}

export const POST = withAuth(async (req) => {
  try {
    const body = await req.json();
    const input = createListingSchema.parse(body);
    const listing = await ListingService.create(req.user.sub, input);
    return ok(listing, 201);
  } catch (error) {
    return handleApiError(error);
  }
});