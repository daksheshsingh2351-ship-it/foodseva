export type UserRole = "donor" | "claimer";

export type FoodCategory = "veg" | "non-veg";

export type AllergenStatus = "known" | "none-known" | "unknown";

export const ALLOWED_ALLERGENS = [
  "dairy",
  "nuts",
  "peanuts",
  "gluten",
  "soy",
  "eggs",
  "shellfish",
  "sesame",
  "mustard",
  "other",
] as const;

export type AllergenTag = (typeof ALLOWED_ALLERGENS)[number];

export type ListingStatus = "active" | "closed" | "expired";

export type ClaimStatus = "reserved" | "collected" | "cancelled";

export interface UserProfile {
  uid: string;
  displayName: string;
  organization: string;
  role: UserRole;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface FoodListing {
  listingId: string;
  donorId: string;
  donorName: string;
  donorOrganization: string;
  foodName: string;
  description: string;
  totalQuantity: number;
  availableQuantity: number;
  collectedCount: number;
  category: FoodCategory;
  location: string;
  expiryTime: number;
  allergenStatus: AllergenStatus;
  allergens: AllergenTag[];
  allergenNotes: string;
  aiAssisted: boolean;
  donorConfirmed: boolean;
  status: ListingStatus;
  lastClaimId: string;
  lastVerifiedClaimId: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ClaimRecord {
  claimId: string;
  listingId: string;
  donorId: string;
  claimerId: string;
  claimerName: string;
  foodName: string;
  location: string;
  category: FoodCategory;
  expiryTime: number;
  quantity: number;
  pickupCode: string;
  status: ClaimStatus;
  createdAtMs: number;
  updatedAtMs: number;
  collectedAtMs?: number;
}

export interface DonorStat {
  donorId: string;
  donorName: string;
  donorOrganization: string;
  mealsCollected: number;
  collectionsCount: number;
  lastVerifiedClaimId: string;
  updatedAtMs: number;
}

export interface ExtractedListingDraft {
  foodName: string;
  description: string;
  quantity: number | null;
  category: FoodCategory | null;
  location: string;
  expiryTimeLocal: string;
  allergenStatus: AllergenStatus;
  allergens: AllergenTag[];
  allergenNotes: string;
  confidenceNotes: string;
}

export interface ListingDraftInput {
  foodName: string;
  description: string;
  quantity: string | number;
  category: FoodCategory | "";
  location: string;
  expiryTimeLocal: string;
  allergenStatus: AllergenStatus;
  allergens: AllergenTag[];
  allergenNotes: string;
  donorConfirmed: boolean;
}
