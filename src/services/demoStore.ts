import type {
  ClaimRecord,
  DonorStat,
  FoodListing,
  ListingDraftInput,
  UserProfile,
} from "../types/secondserve";
import {
  applyAtomicReservation,
  applyClaimCancellation,
  applyPickupVerification,
  generatePickupCode,
} from "../utils/rescueEngine";
import { sanitizeText, validateListingDraft } from "../utils/validation";

export interface DemoAccountPreset {
  id: string;
  shortLabel: string;
  roleTag: string;
  profile: UserProfile;
}

const NOW = Date.now();

export const DEMO_ACCOUNTS: DemoAccountPreset[] = [
  {
    id: "demo-canteen",
    shortLabel: "Asha · Canteen",
    roleTag: "Donor",
    profile: {
      uid: "demo-donor-canteen",
      displayName: "Asha Rao",
      organization: "K.E.S. Shroff College Canteen",
      role: "donor",
      verifiedOrg: true,
      createdAtMs: NOW - 86_400_000 * 14,
      updatedAtMs: NOW,
    },
  },
  {
    id: "demo-hotel",
    shortLabel: "Vikram · Hotel",
    roleTag: "Bulk Donor",
    profile: {
      uid: "demo-donor-hotel",
      displayName: "Vikram Deshmukh",
      organization: "BKC Grand Pavilion Hotel",
      role: "donor",
      verifiedOrg: true,
      createdAtMs: NOW - 86_400_000 * 21,
      updatedAtMs: NOW,
    },
  },
  {
    id: "demo-student",
    shortLabel: "Riya · Student",
    roleTag: "User",
    profile: {
      uid: "demo-claimer-student",
      displayName: "Riya Nair",
      organization: "Kandivali West · Student",
      role: "claimer",
      createdAtMs: NOW - 86_400_000 * 7,
      updatedAtMs: NOW,
    },
  },
  {
    id: "demo-ngo",
    shortLabel: "Kabir · NGO",
    roleTag: "Verified NGO",
    profile: {
      uid: "demo-ngo-rotibank",
      displayName: "Kabir Mehta",
      organization: "Roti Bank Kandivali Chapter",
      role: "ngo",
      darpanId: "MH/2026/0194821",
      verifiedOrg: true,
      createdAtMs: NOW - 86_400_000 * 30,
      updatedAtMs: NOW,
    },
  },
  {
    id: "demo-admin",
    shortLabel: "Meera · Admin",
    roleTag: "Trust Admin",
    profile: {
      uid: "demo-admin-trust",
      displayName: "Meera Kulkarni",
      organization: "SecondServe Mumbai Trust",
      role: "admin",
      verifiedOrg: true,
      createdAtMs: NOW - 86_400_000 * 60,
      updatedAtMs: NOW,
    },
  },
];

export interface DemoWorldState {
  listings: FoodListing[];
  claims: ClaimRecord[];
  donorStats: DonorStat[];
  users: UserProfile[];
}

export function createInitialDemoWorld(): DemoWorldState {
  const t = Date.now();
  const listings: FoodListing[] = [
    {
      listingId: "demo-list-1",
      donorId: "demo-donor-canteen",
      donorName: "Asha Rao",
      donorOrganization: "K.E.S. Shroff College Canteen",
      foodName: "Veg Thalis (Dal Tadka, Paneer, Roti)",
      description: "Fresh afternoon canteen surplus packed in sealed food-grade trays.",
      totalQuantity: 36,
      availableQuantity: 28,
      collectedCount: 4,
      category: "veg",
      venueMode: "open",
      packaging: "pre_packed",
      neighborhood: "Kandivali West",
      location: "K.E.S. Shroff Canteen, Counter 2",
      serviceGateNotes: "Enter via Bhulabhai Desai Road student gate.",
      expiryTime: t + 75 * 60_000,
      allergenStatus: "known",
      allergens: ["dairy", "gluten"],
      allergenNotes: "Paneer contains dairy; wheat chapatis contain gluten.",
      aiAssisted: false,
      donorConfirmed: true,
      freshnessCertified: true,
      status: "active",
      lastClaimId: "demo-claim-1",
      lastVerifiedClaimId: "demo-claim-2",
      createdAtMs: t - 25 * 60_000,
      updatedAtMs: t - 10 * 60_000,
    },
    {
      listingId: "demo-list-2",
      donorId: "demo-donor-hotel",
      donorName: "Vikram Deshmukh",
      donorOrganization: "BKC Grand Pavilion Hotel",
      foodName: "Jeera Rice & Dal Makhani Bulk Vessels",
      description: "Corporate conference untouched surplus in insulated steel gastronorms.",
      totalQuantity: 120,
      availableQuantity: 120,
      collectedCount: 0,
      category: "veg",
      venueMode: "enterprise_bulk",
      packaging: "bulk_vessels",
      neighborhood: "BKC Corridor",
      location: "BKC Grand Pavilion, Gate 4 Loading Bay",
      serviceGateNotes: "Show NGO QR pass at Security Gate 4; bring relief van.",
      expiryTime: t + 140 * 60_000,
      allergenStatus: "known",
      allergens: ["dairy"],
      allergenNotes: "Dal Makhani finished with butter and cream.",
      aiAssisted: true,
      donorConfirmed: true,
      freshnessCertified: true,
      status: "active",
      lastClaimId: "none",
      lastVerifiedClaimId: "none",
      createdAtMs: t - 18 * 60_000,
      updatedAtMs: t - 18 * 60_000,
    },
    {
      listingId: "demo-list-3",
      donorId: "demo-donor-canteen",
      donorName: "Asha Rao",
      donorOrganization: "Thakur Complex Annapurna Mess",
      foodName: "Masala Khichdi & Kadhi (BYO Dabba)",
      description: "Warm evening mess batch. Bring your own tiffin/dabba.",
      totalQuantity: 22,
      availableQuantity: 18,
      collectedCount: 0,
      category: "veg",
      venueMode: "open",
      packaging: "byo_dabba",
      neighborhood: "Kandivali East",
      location: "Thakur Complex, Shop 14 Service Window",
      expiryTime: t + 38 * 60_000,
      allergenStatus: "known",
      allergens: ["dairy"],
      allergenNotes: "Kadhi prepared with yogurt.",
      aiAssisted: false,
      donorConfirmed: true,
      freshnessCertified: true,
      status: "active",
      lastClaimId: "none",
      lastVerifiedClaimId: "none",
      createdAtMs: t - 40 * 60_000,
      updatedAtMs: t - 40 * 60_000,
    },
    {
      listingId: "demo-list-4",
      donorId: "demo-donor-hotel",
      donorName: "Vikram Deshmukh",
      donorOrganization: "Andheri East Imperial Banquets",
      foodName: "Chicken Dum Biryani & Mirchi Salan",
      description: "Sealed banquet buffet trays; untouched.",
      totalQuantity: 80,
      availableQuantity: 80,
      collectedCount: 0,
      category: "non-veg",
      venueMode: "enterprise_bulk",
      packaging: "bulk_vessels",
      neighborhood: "Andheri East",
      location: "Imperial Banquets, Marol Service Gate B",
      expiryTime: t + 185 * 60_000,
      allergenStatus: "known",
      allergens: ["dairy", "nuts"],
      allergenNotes: "Contains yogurt marinade and cashew garnish.",
      aiAssisted: true,
      donorConfirmed: true,
      freshnessCertified: true,
      status: "active",
      lastClaimId: "none",
      lastVerifiedClaimId: "none",
      createdAtMs: t - 12 * 60_000,
      updatedAtMs: t - 12 * 60_000,
    },
  ];

  const claims: ClaimRecord[] = [
    {
      claimId: "demo-claim-1",
      listingId: "demo-list-1",
      donorId: "demo-donor-canteen",
      claimerId: "demo-claimer-student",
      claimerName: "Riya Nair",
      claimerRole: "claimer",
      foodName: "Veg Thalis (Dal Tadka, Paneer, Roti)",
      location: "K.E.S. Shroff Canteen, Counter 2",
      category: "veg",
      expiryTime: t + 75 * 60_000,
      quantity: 2,
      pickupCode: "SS-4M8K2P",
      status: "reserved",
      createdAtMs: t - 10 * 60_000,
      updatedAtMs: t - 10 * 60_000,
    },
    {
      claimId: "demo-claim-2",
      listingId: "demo-list-1",
      donorId: "demo-donor-canteen",
      claimerId: "demo-claimer-student",
      claimerName: "Riya Nair",
      claimerRole: "claimer",
      foodName: "Veg Thalis (Dal Tadka, Paneer, Roti)",
      location: "K.E.S. Shroff Canteen, Counter 2",
      category: "veg",
      expiryTime: t + 75 * 60_000,
      quantity: 4,
      pickupCode: "SS-7Q2N9R",
      status: "collected",
      createdAtMs: t - 35 * 60_000,
      updatedAtMs: t - 15 * 60_000,
      collectedAtMs: t - 15 * 60_000,
    },
  ];

  const donorStats: DonorStat[] = [
    {
      donorId: "demo-donor-canteen",
      donorName: "Asha Rao",
      donorOrganization: "K.E.S. Shroff College Canteen",
      mealsCollected: 142,
      collectionsCount: 19,
      lastVerifiedClaimId: "demo-claim-2",
      updatedAtMs: t - 15 * 60_000,
    },
    {
      donorId: "demo-donor-hotel",
      donorName: "Vikram Deshmukh",
      donorOrganization: "BKC Grand Pavilion Hotel",
      mealsCollected: 340,
      collectionsCount: 6,
      lastVerifiedClaimId: "demo-claim-prev",
      updatedAtMs: t - 3600_000,
    },
  ];

  const users: UserProfile[] = [
    ...DEMO_ACCOUNTS.map((a) => a.profile),
    {
      uid: "demo-ngo-annadaan",
      displayName: "Suresh Patil",
      organization: "Mumbai Annadaan Foundation",
      role: "ngo",
      darpanId: "MH/2026/0221104",
      verifiedOrg: false,
      suspended: false,
      createdAtMs: t - 86_400_000 * 3,
      updatedAtMs: t - 86_400_000 * 3,
    },
  ];

  return { listings, claims, donorStats, users };
}

export function createDemoListing(
  world: DemoWorldState,
  donor: UserProfile,
  draft: ListingDraftInput,
  aiAssisted: boolean,
): DemoWorldState {
  const validation = validateListingDraft(draft);
  if (!validation.valid) {
    throw new Error(Object.values(validation.errors)[0] || "Invalid listing details.");
  }

  const now = Date.now();
  const newListing: FoodListing = {
    listingId: `demo-list-${now}`,
    donorId: donor.uid,
    donorName: sanitizeText(donor.displayName, 100),
    donorOrganization: sanitizeText(donor.organization, 120),
    foodName: sanitizeText(draft.foodName, 140),
    description: sanitizeText(draft.description, 600),
    totalQuantity: validation.parsedQuantity,
    availableQuantity: validation.parsedQuantity,
    collectedCount: 0,
    category: draft.category === "non-veg" ? "non-veg" : "veg",
    venueMode: draft.venueMode ?? "open",
    packaging: draft.packaging ?? "pre_packed",
    neighborhood: draft.neighborhood ?? "Kandivali West",
    location: sanitizeText(draft.location, 160),
    expiryTime: validation.parsedExpiryMs,
    allergenStatus: draft.allergenStatus,
    allergens: draft.allergens,
    allergenNotes: sanitizeText(draft.allergenNotes, 200),
    aiAssisted,
    donorConfirmed: true,
    freshnessCertified: true,
    status: "active",
    lastClaimId: "none",
    lastVerifiedClaimId: "none",
    createdAtMs: now,
    updatedAtMs: now,
  };

  return {
    ...world,
    listings: [newListing, ...world.listings],
  };
}

export function reserveInDemoWorld(
  world: DemoWorldState,
  listingId: string,
  claimer: UserProfile,
  quantity: number,
): { world: DemoWorldState; claim: ClaimRecord } {
  const listing = world.listings.find((l) => l.listingId === listingId);
  if (!listing) throw new Error("Listing not found.");
  if (claimer.role === "claimer") {
    if (listing.venueMode === "enterprise_bulk") {
      throw new Error("Enterprise bulk batches are reserved exclusively for Verified NGOs.");
    }
    if (quantity > 4) {
      throw new Error("Individual claimers can reserve 1 to 4 portions per meal window.");
    }
  }

  const outcome = applyAtomicReservation({
    listing,
    claimerId: claimer.uid,
    claimerName: claimer.displayName,
    requestedQuantity: quantity,
    claimId: `demo-claim-${Date.now()}`,
    pickupCode: generatePickupCode(),
  });

  if (!outcome.ok || !outcome.updatedListing || !outcome.createdClaim) {
    throw new Error(outcome.error || "Could not complete reservation.");
  }

  return {
    world: {
      ...world,
      listings: world.listings.map((l) =>
        l.listingId === listingId ? outcome.updatedListing! : l,
      ),
      claims: [outcome.createdClaim, ...world.claims],
    },
    claim: outcome.createdClaim,
  };
}

export function cancelInDemoWorld(
  world: DemoWorldState,
  claimId: string,
  claimerId: string,
): DemoWorldState {
  const claim = world.claims.find((c) => c.claimId === claimId);
  if (!claim) throw new Error("Claim not found.");
  const listing = world.listings.find((l) => l.listingId === claim.listingId);
  if (!listing) throw new Error("Listing not found.");

  const res = applyClaimCancellation({ claim, listing, claimerId });
  if (!res.ok || !res.updatedClaim || !res.updatedListing) {
    throw new Error(res.error || "Could not cancel claim.");
  }

  return {
    ...world,
    claims: world.claims.map((c) => (c.claimId === claimId ? res.updatedClaim! : c)),
    listings: world.listings.map((l) =>
      l.listingId === listing.listingId ? res.updatedListing! : l,
    ),
  };
}

export function verifyInDemoWorld(
  world: DemoWorldState,
  donor: UserProfile,
  rawCode: string,
  adjustedQuantity?: number,
): { world: DemoWorldState; claim: ClaimRecord } {
  const res = applyPickupVerification({
    claims: world.claims,
    listings: world.listings,
    donorId: donor.uid,
    rawCode,
  });
  if (!res.ok || !res.updatedClaim || !res.updatedListing) {
    throw new Error(res.error || "Pickup verification failed.");
  }

  const deliveredQty =
    typeof adjustedQuantity === "number" &&
    Number.isInteger(adjustedQuantity) &&
    adjustedQuantity > 0
      ? adjustedQuantity
      : res.updatedClaim.quantity;

  const finalClaim: ClaimRecord = {
    ...res.updatedClaim,
    adjustedQuantity: deliveredQty,
  };
  const finalListing: FoodListing = {
    ...res.updatedListing,
    collectedCount:
      res.updatedListing.collectedCount - res.updatedClaim.quantity + deliveredQty,
  };

  const existingStat = world.donorStats.find((s) => s.donorId === donor.uid);
  const nextStats: DonorStat[] = existingStat
    ? world.donorStats.map((s) =>
        s.donorId === donor.uid
          ? {
              ...s,
              mealsCollected: s.mealsCollected + deliveredQty,
              collectionsCount: s.collectionsCount + 1,
              lastVerifiedClaimId: finalClaim.claimId,
              updatedAtMs: Date.now(),
            }
          : s,
      )
    : [
        ...world.donorStats,
        {
          donorId: donor.uid,
          donorName: donor.displayName,
          donorOrganization: donor.organization,
          mealsCollected: deliveredQty,
          collectionsCount: 1,
          lastVerifiedClaimId: finalClaim.claimId,
          updatedAtMs: Date.now(),
        },
      ];

  return {
    world: {
      ...world,
      claims: world.claims.map((c) =>
        c.claimId === finalClaim.claimId ? finalClaim : c,
      ),
      listings: world.listings.map((l) =>
        l.listingId === finalListing.listingId ? finalListing : l,
      ),
      donorStats: nextStats,
    },
    claim: finalClaim,
  };
}
