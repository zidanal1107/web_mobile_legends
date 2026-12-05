// Daftar slot foto tetap yang bisa diatur admin lewat /admin/site-images/{slotKey}
export const SITE_IMAGE_SLOTS = [
  "logo",
  "favicon",
  "hero_image",
  "og_image",
  "footer_logo",
  "topup_header",
  "joki_header",
  "marketplace_header",
] as const;

export type SiteImageSlot = (typeof SITE_IMAGE_SLOTS)[number];
