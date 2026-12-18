export type UserRole = "donor" | "claimer" | "ngo" | "admin";

export type FoodCategory = "veg" | "non-veg";

export type VenueMode = "open" | "enterprise_bulk";

export type PackagingFormat = "pre_packed" | "byo_dabba" | "bulk_vessels";

export type AllergenStatus = "known" | "none-known" | "unknown";

export type AllergenTag =
  | "dairy"
  | "nuts"
  | "peanuts"
  | "gluten"
  | "soy"
  | "eggs"
  | "shellfish"
  | "sesame"
  | "mustard"
  | "other";

export const ALLOWED_ALLERGENS: readonly AllergenTag[] = [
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

export const MUMBAI_NEIGHBORHOODS = [
  "Kandivali West",
  "Kandivali East",
  "Borivali West",
  "Malad West",
  "Andheri East",
  "Andheri West",
  "BKC Corridor",
] as const;

export type MumbaiNeighborhood = (typeof MUMBAI_NEIGHBORHOODS)[number];

export type ListingStatus = "active" | "closed" | "expired";

export type ClaimStatus = "reserved" | "collected" | "cancelled" | "rejected_temp";

export interface UserProfile {
  uid: string;
  displayName: string;
  organization: string;
  role: UserRole;
  darpanId?: string;
  verifiedOrg?: boolean;
  suspended?: boolean;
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
  venueMode?: VenueMode;
  packaging?: PackagingFormat;
  neighborhood?: string;
  location: string;
  serviceGateNotes?: string;
  imageUrl?: string;
  expiryTime: number;
  allergenStatus: AllergenStatus;
  allergens: AllergenTag[];
  allergenNotes: string;
  aiAssisted: boolean;
  donorConfirmed: boolean;
  freshnessCertified?: boolean;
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
  claimerRole?: "claimer" | "ngo";
  foodName: string;
  location: string;
  serviceGateNotes?: string;
  category: FoodCategory;
  expiryTime: number;
  quantity: number;
  adjustedQuantity?: number;
  pickupCode: string;
  status: ClaimStatus;
  checkedInAtMs?: number;
  transferredTo?: string;
  assignedRunner?: string;
  arrivalTempC?: number;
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
  quantity: number | "";
  category: FoodCategory | "";
  venueMode?: VenueMode;
  packaging?: PackagingFormat;
  neighborhood?: string;
  location: string;
  serviceGateNotes?: string;
  expiryTimeLocal: string;
  allergenStatus: AllergenStatus;
  allergens: AllergenTag[];
  allergenNotes: string;
  donorConfirmed: boolean;
}
