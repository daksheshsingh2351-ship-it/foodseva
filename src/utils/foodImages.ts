import vegThaliImg from "../assets/images/veg-thali.jpg";
import dalKhichdiImg from "../assets/images/dal-khichdi.jpg";
import bulkRiceDalImg from "../assets/images/bulk-rice-dal.jpg";
import chickenBiryaniImg from "../assets/images/chicken-biryani.jpg";
import type { FoodListing } from "../types/secondserve";

export function getFoodImageUrl(listing: Pick<FoodListing, "foodName" | "category" | "venueMode" | "imageUrl">): string {
  if (listing.imageUrl) return listing.imageUrl;
  const lower = listing.foodName.toLowerCase();
  if (listing.category === "non-veg" || /\b(chicken|mutton|fish|egg|biryani)\b/.test(lower)) {
    return chickenBiryaniImg;
  }
  if (/\b(khichdi|kadhi|dabba|porridge|soup)\b/.test(lower)) {
    return dalKhichdiImg;
  }
  if (listing.venueMode === "enterprise_bulk" || /\b(rice|pulao|makhani|bulk|vessel|tray)\b/.test(lower)) {
    return bulkRiceDalImg;
  }
  return vegThaliImg;
}
