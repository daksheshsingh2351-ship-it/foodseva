import type {
  AllergenTag,
  ClaimRecord,
  DonorStat,
  FoodCategory,
  FoodListing,
} from "../types/secondserve";
import { normalizePickupCode } from "./validation";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generatePickupCode(randomByteFn?: () => number): string {
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    const idx = randomByteFn
      ? Math.abs(Math.floor(randomByteFn())) % CODE_ALPHABET.length
      : Math.floor(Math.random() * CODE_ALPHABET.length);
    suffix += CODE_ALPHABET[idx];
  }
  return `SS-${suffix}`;
}

export function isListingAvailable(listing: FoodListing, nowMs: number = Date.now()): boolean {
  return (
    listing.status === "active" &&
    listing.availableQuantity > 0 &&
    listing.expiryTime > nowMs
  );
}

export interface FeedFilterOptions {
  searchQuery?: string;
  category?: "all" | FoodCategory;
  excludeAllergens?: AllergenTag[];
  hideUnknownAllergens?: boolean;
}

/**
 * Filters to active, unexpired, in-stock listings and sorts by soonest expiry first (FR-20 to FR-23).
 * Never treats allergenStatus === 'unknown' as allergen-free (FR-14).
 */
export function filterAndSortFeed(
  listings: readonly FoodListing[],
  filters: FeedFilterOptions = {},
  nowMs: number = Date.now(),
): FoodListing[] {
  const query = (filters.searchQuery ?? "").trim().toLowerCase();
  const excluded = new Set(filters.excludeAllergens ?? []);

  return listings
    .filter((listing) => {
      if (!isListingAvailable(listing, nowMs)) return false;

      if (filters.category && filters.category !== "all" && listing.category !== filters.category) {
        return false;
      }

      if (filters.hideUnknownAllergens && listing.allergenStatus === "unknown") {
        return false;
      }

      if (excluded.size > 0) {
        if (listing.allergenStatus === "unknown" && filters.hideUnknownAllergens) {
          return false;
        }
        for (const allergen of listing.allergens) {
          if (excluded.has(allergen)) {
            return false;
          }
        }
      }

      if (query.length > 0) {
        const haystack = [
          listing.foodName,
          listing.description,
          listing.location,
          listing.donorName,
          listing.donorOrganization,
          listing.allergenNotes,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    })
    .sort((a, b) => a.expiryTime - b.expiryTime);
}

export interface ReservationOutcome {
  ok: boolean;
  error?: string;
  updatedListing?: FoodListing;
  createdClaim?: ClaimRecord;
}

/**
 * Pure deterministic reservation state transition used by local sandbox and unit tests,
 * mirroring the exact Firestore runTransaction rules (FR-26 to FR-36, AT-07 to AT-09).
 */
export function applyAtomicReservation(params: {
  listing: FoodListing;
  claimerId: string;
  claimerName: string;
  requestedQuantity: number;
  claimId: string;
  pickupCode: string;
  nowMs?: number;
}): ReservationOutcome {
  const nowMs = params.nowMs ?? Date.now();
  const { listing, claimerId, claimerName, requestedQuantity, claimId, pickupCode } = params;

  if (!Number.isInteger(requestedQuantity) || requestedQuantity <= 0) {
    return { ok: false, error: "Requested quantity must be a positive whole number." };
  }

  if (listing.status !== "active") {
    return { ok: false, error: "This listing is closed and no longer accepting reservations." };
  }

  if (listing.expiryTime <= nowMs) {
    return { ok: false, error: "This listing has expired and cannot be reserved." };
  }

  if (listing.availableQuantity <= 0) {
    return { ok: false, error: "No portions remain for this listing." };
  }

  if (requestedQuantity > listing.availableQuantity) {
    return {
      ok: false,
      error: `Only ${listing.availableQuantity} portion${listing.availableQuantity === 1 ? "" : "s"} remaining.`,
    };
  }

  const nextAvailable = listing.availableQuantity - requestedQuantity;
  const nextStatus = nextAvailable === 0 ? "closed" : "active";

  const updatedListing: FoodListing = {
    ...listing,
    availableQuantity: nextAvailable,
    status: nextStatus,
    lastClaimId: claimId,
    updatedAtMs: nowMs,
  };

  const createdClaim: ClaimRecord = {
    claimId,
    listingId: listing.listingId,
    donorId: listing.donorId,
    claimerId,
    claimerName,
    foodName: listing.foodName,
    location: listing.location,
    category: listing.category,
    expiryTime: listing.expiryTime,
    quantity: requestedQuantity,
    pickupCode,
    status: "reserved",
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
  };

  return { ok: true, updatedListing, createdClaim };
}

export interface VerificationOutcome {
  ok: boolean;
  error?: string;
  updatedClaim?: ClaimRecord;
  updatedListing?: FoodListing;
}

/**
 * Pure deterministic pickup verification transition (FR-37 to FR-41, AT-10 to AT-12).
 */
export function applyPickupVerification(params: {
  claims: readonly ClaimRecord[];
  listings: readonly FoodListing[];
  donorId: string;
  rawCode: string;
  nowMs?: number;
}): VerificationOutcome {
  const nowMs = params.nowMs ?? Date.now();
  const normalizedCode = normalizePickupCode(params.rawCode);

  if (!normalizedCode) {
    return { ok: false, error: "Enter a pickup code to verify collection." };
  }

  const claim = params.claims.find((c) => c.pickupCode === normalizedCode);
  if (!claim) {
    return { ok: false, error: "Pickup code not found. Check the code and try again." };
  }

  if (claim.donorId !== params.donorId) {
    return {
      ok: false,
      error: "This pickup code belongs to another donor's listing and cannot be verified here.",
    };
  }

  if (claim.status === "collected") {
    return { ok: false, error: "This pickup code has already been collected." };
  }

  if (claim.status === "cancelled") {
    return { ok: false, error: "This reservation was cancelled and is no longer valid." };
  }

  const listing = params.listings.find((l) => l.listingId === claim.listingId);
  if (!listing) {
    return { ok: false, error: "Associated food listing could not be found." };
  }

  const updatedClaim: ClaimRecord = {
    ...claim,
    status: "collected",
    collectedAtMs: nowMs,
    updatedAtMs: nowMs,
  };

  const updatedListing: FoodListing = {
    ...listing,
    collectedCount: listing.collectedCount + claim.quantity,
    lastVerifiedClaimId: claim.claimId,
    updatedAtMs: nowMs,
  };

  return { ok: true, updatedClaim, updatedListing };
}

/**
 * Pure cancellation transition restoring uncollected portions to the listing.
 */
export function applyClaimCancellation(params: {
  claim: ClaimRecord;
  listing: FoodListing;
  claimerId: string;
  nowMs?: number;
}): { ok: boolean; error?: string; updatedClaim?: ClaimRecord; updatedListing?: FoodListing } {
  const nowMs = params.nowMs ?? Date.now();
  const { claim, listing, claimerId } = params;

  if (claim.claimerId !== claimerId) {
    return { ok: false, error: "You can only cancel your own reservations." };
  }

  if (claim.status !== "reserved") {
    return { ok: false, error: "Only active reservations can be cancelled." };
  }

  const restoredQuantity = Math.min(listing.totalQuantity, listing.availableQuantity + claim.quantity);
  const restoredStatus =
    listing.expiryTime > nowMs && restoredQuantity > 0 ? "active" : listing.status;

  return {
    ok: true,
    updatedClaim: {
      ...claim,
      status: "cancelled",
      updatedAtMs: nowMs,
    },
    updatedListing: {
      ...listing,
      availableQuantity: restoredQuantity,
      status: restoredStatus,
      lastClaimId: claim.claimId,
      updatedAtMs: nowMs,
    },
  };
}

export interface ImpactSummary {
  mealsCollected: number;
  verifiedCollectionsCount: number;
  activeListingsCount: number;
  portionsAvailableNow: number;
  topDonors: DonorStat[];
}

/**
 * Computes verified rescue impact from collected claims only (FR-43 to FR-45, AT-13).
 */
export function computeImpactSummary(
  donorStats: readonly DonorStat[],
  listings: readonly FoodListing[],
  nowMs: number = Date.now(),
): ImpactSummary {
  let mealsCollected = 0;
  let verifiedCollectionsCount = 0;

  for (const stat of donorStats) {
    mealsCollected += stat.mealsCollected;
    verifiedCollectionsCount += stat.collectionsCount;
  }

  const activeNow = listings.filter((l) => isListingAvailable(l, nowMs));
  const portionsAvailableNow = activeNow.reduce((sum, l) => sum + l.availableQuantity, 0);

  const topDonors = [...donorStats]
    .filter((d) => d.mealsCollected > 0)
    .sort((a, b) => b.mealsCollected - a.mealsCollected || b.collectionsCount - a.collectionsCount);

  return {
    mealsCollected,
    verifiedCollectionsCount,
    activeListingsCount: activeNow.length,
    portionsAvailableNow,
    topDonors,
  };
}

export function formatRemainingTime(expiryTimeMs: number, nowMs: number = Date.now()): string {
  const diffMs = expiryTimeMs - nowMs;
  if (diffMs <= 0) return "Expired";
  const totalMinutes = Math.floor(diffMs / 60_000);
  if (totalMinutes < 60) {
    return `${totalMinutes}m left`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours < 24) {
    return mins > 0 ? `${hours}h ${mins}m left` : `${hours}h left`;
  }
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h left`;
}
