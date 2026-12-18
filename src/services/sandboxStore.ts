import type {
  ClaimRecord,
  DonorStat,
  FoodListing,
  ListingDraftInput,
  UserProfile,
  UserRole,
} from "../types/secondserve";
import {
  applyAtomicReservation,
  applyClaimCancellation,
  applyPickupVerification,
  generatePickupCode,
} from "../utils/rescueEngine";
import {
  BLUEPRINT_LIMITS,
  normalizeAllergens,
  sanitizeText,
  validateListingDraft,
} from "../utils/validation";

const STORAGE_KEY = "secondserve_sandbox_state_v1";

export interface SandboxState {
  activeRole: UserRole;
  donorProfile: UserProfile;
  claimerProfile: UserProfile;
  listings: FoodListing[];
  claims: ClaimRecord[];
  donorStats: DonorStat[];
}

function createInitialSandboxState(): SandboxState {
  const now = Date.now();
  const donorProfile: UserProfile = {
    uid: "sandbox-donor-1",
    displayName: "Asha Rao",
    organization: "Hall B Central Canteen",
    role: "donor",
    createdAtMs: now - 86_400_000,
    updatedAtMs: now - 86_400_000,
  };
  const claimerProfile: UserProfile = {
    uid: "sandbox-claimer-1",
    displayName: "Riya Sharma",
    organization: "Campus Meal Collective (NGO)",
    role: "claimer",
    createdAtMs: now - 86_400_000,
    updatedAtMs: now - 86_400_000,
  };

  const listings: FoodListing[] = [
    {
      listingId: "sb-listing-1",
      donorId: donorProfile.uid,
      donorName: donorProfile.displayName,
      donorOrganization: donorProfile.organization,
      foodName: "Veg Thali Combos (Dal, Paneer, Roti)",
      description: "40 freshly cooked lunch thalis sealed in insulated cambros.",
      totalQuantity: 40,
      availableQuantity: 28,
      collectedCount: 8,
      category: "veg",
      location: "Hall B Ground Floor Serving Counter",
      expiryTime: now + 95 * 60 * 1000,
      allergenStatus: "known",
      allergens: ["dairy", "gluten"],
      allergenNotes: "Paneer & ghee contain dairy; whole-wheat rotis contain gluten.",
      aiAssisted: true,
      donorConfirmed: true,
      status: "active",
      lastClaimId: "sb-claim-1",
      lastVerifiedClaimId: "sb-claim-2",
      createdAtMs: now - 45 * 60 * 1000,
      updatedAtMs: now - 15 * 60 * 1000,
    },
    {
      listingId: "sb-listing-2",
      donorId: "sandbox-donor-2",
      donorName: "Vikram Sen",
      donorOrganization: "TechSymposium Catering",
      foodName: "Herb Chicken & Saffron Rice Bowls",
      description: "Unopened seminar catering boxes kept warm in chafing dishes.",
      totalQuantity: 24,
      availableQuantity: 14,
      collectedCount: 10,
      category: "non-veg",
      location: "Engineering Block Foyer, Desk 2",
      expiryTime: now + 50 * 60 * 1000,
      allergenStatus: "unknown",
      allergens: [],
      allergenNotes: "External caterer batch — ask staff at desk for ingredient sheet.",
      aiAssisted: true,
      donorConfirmed: true,
      status: "active",
      lastClaimId: "none",
      lastVerifiedClaimId: "sb-claim-3",
      createdAtMs: now - 60 * 60 * 1000,
      updatedAtMs: now - 20 * 60 * 1000,
    },
    {
      listingId: "sb-listing-3",
      donorId: donorProfile.uid,
      donorName: donorProfile.displayName,
      donorOrganization: donorProfile.organization,
      foodName: "South Indian Idli & Sambar Packs",
      description: "Hot idli packs with coconut chutney and vegetable sambar.",
      totalQuantity: 30,
      availableQuantity: 30,
      collectedCount: 0,
      category: "veg",
      location: "Hall B Express Window",
      expiryTime: now + 3 * 60 * 60 * 1000,
      allergenStatus: "none-known",
      allergens: [],
      allergenNotes: "Rice/lentil batter; no dairy or nuts used.",
      aiAssisted: false,
      donorConfirmed: true,
      status: "active",
      lastClaimId: "none",
      lastVerifiedClaimId: "none",
      createdAtMs: now - 20 * 60 * 1000,
      updatedAtMs: now - 20 * 60 * 1000,
    },
  ];

  const claims: ClaimRecord[] = [
    {
      claimId: "sb-claim-1",
      listingId: "sb-listing-1",
      donorId: donorProfile.uid,
      claimerId: claimerProfile.uid,
      claimerName: claimerProfile.displayName,
      foodName: "Veg Thali Combos (Dal, Paneer, Roti)",
      location: "Hall B Ground Floor Serving Counter",
      category: "veg",
      expiryTime: now + 95 * 60 * 1000,
      quantity: 4,
      pickupCode: "SS-4M8K2P",
      status: "reserved",
      createdAtMs: now - 15 * 60 * 1000,
      updatedAtMs: now - 15 * 60 * 1000,
    },
    {
      claimId: "sb-claim-2",
      listingId: "sb-listing-1",
      donorId: donorProfile.uid,
      claimerId: "sandbox-claimer-2",
      claimerName: "Meera Nair",
      foodName: "Veg Thali Combos (Dal, Paneer, Roti)",
      location: "Hall B Ground Floor Serving Counter",
      category: "veg",
      expiryTime: now + 95 * 60 * 1000,
      quantity: 8,
      pickupCode: "SS-9R3W7N",
      status: "collected",
      createdAtMs: now - 40 * 60 * 1000,
      updatedAtMs: now - 10 * 60 * 1000,
      collectedAtMs: now - 10 * 60 * 1000,
    },
  ];

  const donorStats: DonorStat[] = [
    {
      donorId: "sandbox-donor-2",
      donorName: "Vikram Sen",
      donorOrganization: "TechSymposium Catering",
      mealsCollected: 42,
      collectionsCount: 5,
      lastVerifiedClaimId: "sb-claim-3",
      updatedAtMs: now - 20 * 60 * 1000,
    },
    {
      donorId: donorProfile.uid,
      donorName: donorProfile.displayName,
      donorOrganization: donorProfile.organization,
      mealsCollected: 36,
      collectionsCount: 4,
      lastVerifiedClaimId: "sb-claim-2",
      updatedAtMs: now - 10 * 60 * 1000,
    },
    {
      donorId: "sandbox-donor-3",
      donorName: "Karan Patel",
      donorOrganization: "North Hostel Mess",
      mealsCollected: 19,
      collectionsCount: 3,
      lastVerifiedClaimId: "sb-claim-0",
      updatedAtMs: now - 3 * 3600 * 1000,
    },
  ];

  return {
    activeRole: "claimer",
    donorProfile,
    claimerProfile,
    listings,
    claims,
    donorStats,
  };
}

export function loadSandboxState(): SandboxState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialSandboxState();
      saveSandboxState(initial);
      return initial;
    }
    return JSON.parse(raw) as SandboxState;
  } catch {
    return createInitialSandboxState();
  }
}

export function saveSandboxState(state: SandboxState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function resetSandboxState(): SandboxState {
  const initial = createInitialSandboxState();
  saveSandboxState(initial);
  return initial;
}

export function createListingInSandbox(
  state: SandboxState,
  draft: ListingDraftInput,
  aiAssisted: boolean,
): { state: SandboxState; listingId: string } {
  const validation = validateListingDraft(draft);
  if (!validation.valid) {
    const firstMsg = Object.values(validation.errors)[0] || "Invalid listing details.";
    throw new Error(firstMsg);
  }

  const now = Date.now();
  const listingId = `sb-listing-${now}`;
  const donor = state.donorProfile;

  const newListing: FoodListing = {
    listingId,
    donorId: donor.uid,
    donorName: donor.displayName,
    donorOrganization: donor.organization,
    foodName: sanitizeText(draft.foodName, BLUEPRINT_LIMITS.FOOD_NAME_MAX),
    description: sanitizeText(draft.description, BLUEPRINT_LIMITS.DESCRIPTION_MAX),
    totalQuantity: validation.parsedQuantity,
    availableQuantity: validation.parsedQuantity,
    collectedCount: 0,
    category: draft.category as "veg" | "non-veg",
    location: sanitizeText(draft.location, BLUEPRINT_LIMITS.LOCATION_MAX),
    expiryTime: validation.parsedExpiryMs,
    allergenStatus: draft.allergenStatus,
    allergens: normalizeAllergens(draft.allergens),
    allergenNotes: sanitizeText(draft.allergenNotes, BLUEPRINT_LIMITS.ALLERGEN_NOTES_MAX),
    aiAssisted,
    donorConfirmed: true,
    status: "active",
    lastClaimId: "none",
    lastVerifiedClaimId: "none",
    createdAtMs: now,
    updatedAtMs: now,
  };

  const nextState: SandboxState = {
    ...state,
    listings: [newListing, ...state.listings],
  };
  saveSandboxState(nextState);
  return { state: nextState, listingId };
}

export function reserveInSandbox(
  state: SandboxState,
  listingId: string,
  requestedQuantity: number,
): { state: SandboxState; claim: ClaimRecord } {
  const listing = state.listings.find((l) => l.listingId === listingId);
  if (!listing) throw new Error("Listing not found.");

  const existingCodes = new Set(state.claims.map((c) => c.pickupCode));
  let code = generatePickupCode();
  while (existingCodes.has(code)) {
    code = generatePickupCode();
  }

  const claimId = `sb-claim-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const outcome = applyAtomicReservation({
    listing,
    claimerId: state.claimerProfile.uid,
    claimerName: state.claimerProfile.displayName,
    requestedQuantity,
    claimId,
    pickupCode: code,
  });

  if (!outcome.ok || !outcome.updatedListing || !outcome.createdClaim) {
    throw new Error(outcome.error || "Could not complete reservation.");
  }

  const nextState: SandboxState = {
    ...state,
    listings: state.listings.map((l) =>
      l.listingId === listingId ? outcome.updatedListing! : l,
    ),
    claims: [outcome.createdClaim, ...state.claims],
  };
  saveSandboxState(nextState);
  return { state: nextState, claim: outcome.createdClaim };
}

export function cancelClaimInSandbox(
  state: SandboxState,
  claimId: string,
): SandboxState {
  const claim = state.claims.find((c) => c.claimId === claimId);
  if (!claim) throw new Error("Reservation not found.");
  const listing = state.listings.find((l) => l.listingId === claim.listingId);
  if (!listing) throw new Error("Listing not found.");

  const outcome = applyClaimCancellation({
    claim,
    listing,
    claimerId: state.claimerProfile.uid,
  });
  if (!outcome.ok || !outcome.updatedClaim || !outcome.updatedListing) {
    throw new Error(outcome.error || "Cannot cancel reservation.");
  }

  const nextState: SandboxState = {
    ...state,
    claims: state.claims.map((c) => (c.claimId === claimId ? outcome.updatedClaim! : c)),
    listings: state.listings.map((l) =>
      l.listingId === listing.listingId ? outcome.updatedListing! : l,
    ),
  };
  saveSandboxState(nextState);
  return nextState;
}

export function verifyPickupInSandbox(
  state: SandboxState,
  rawCode: string,
): { state: SandboxState; claim: ClaimRecord } {
  const outcome = applyPickupVerification({
    claims: state.claims,
    listings: state.listings,
    donorId: state.donorProfile.uid,
    rawCode,
  });

  if (!outcome.ok || !outcome.updatedClaim || !outcome.updatedListing) {
    throw new Error(outcome.error || "Invalid pickup code.");
  }

  const verifiedClaim = outcome.updatedClaim;
  const existingStat = state.donorStats.find((d) => d.donorId === state.donorProfile.uid);
  const nextStats: DonorStat[] = existingStat
    ? state.donorStats.map((d) =>
        d.donorId === state.donorProfile.uid
          ? {
              ...d,
              mealsCollected: d.mealsCollected + verifiedClaim.quantity,
              collectionsCount: d.collectionsCount + 1,
              lastVerifiedClaimId: verifiedClaim.claimId,
              updatedAtMs: Date.now(),
            }
          : d,
      )
    : [
        ...state.donorStats,
        {
          donorId: state.donorProfile.uid,
          donorName: state.donorProfile.displayName,
          donorOrganization: state.donorProfile.organization,
          mealsCollected: verifiedClaim.quantity,
          collectionsCount: 1,
          lastVerifiedClaimId: verifiedClaim.claimId,
          updatedAtMs: Date.now(),
        },
      ];

  const nextState: SandboxState = {
    ...state,
    claims: state.claims.map((c) =>
      c.claimId === verifiedClaim.claimId ? verifiedClaim : c,
    ),
    listings: state.listings.map((l) =>
      l.listingId === outcome.updatedListing!.listingId ? outcome.updatedListing! : l,
    ),
    donorStats: nextStats,
  };
  saveSandboxState(nextState);
  return { state: nextState, claim: verifiedClaim };
}
