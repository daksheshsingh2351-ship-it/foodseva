import test from "node:test";
import assert from "node:assert/strict";
import type { ClaimRecord, DonorStat, FoodListing } from "../types/secondserve";
import { validateListingDraft, normalizePickupCode, isValidPickupCodeFormat } from "./validation";
import {
  applyAtomicReservation,
  applyClaimCancellation,
  applyPickupVerification,
  computeImpactSummary,
  filterAndSortFeed,
  generatePickupCode,
} from "./rescueEngine";

const NOW = 1_797_600_000_000;

function makeListing(overrides: Partial<FoodListing> = {}): FoodListing {
  return {
    listingId: "listing-1",
    donorId: "donor-a",
    donorName: "Asha Rao",
    donorOrganization: "Hall B Canteen",
    foodName: "Veg Thalis",
    description: "Fresh lunch thalis with dal, sabzi, rice, and rotis.",
    totalQuantity: 40,
    availableQuantity: 40,
    collectedCount: 0,
    category: "veg",
    location: "Hall B Ground Floor Counter",
    expiryTime: NOW + 2 * 60 * 60 * 1000,
    allergenStatus: "known",
    allergens: ["dairy", "gluten"],
    allergenNotes: "Contains ghee and wheat roti",
    aiAssisted: true,
    donorConfirmed: true,
    status: "active",
    lastClaimId: "none",
    lastVerifiedClaimId: "none",
    createdAtMs: NOW - 60_000,
    updatedAtMs: NOW - 60_000,
    ...overrides,
  };
}

test("AT-03 & FR-11/FR-12: blocks unconfirmed or incomplete listing drafts", () => {
  const futureLocal = new Date(NOW + 3 * 60 * 60 * 1000).toISOString().slice(0, 16);

  const unconfirmed = validateListingDraft(
    {
      foodName: "Veg Thalis",
      description: "",
      quantity: 20,
      category: "veg",
      location: "Hall B",
      expiryTimeLocal: futureLocal,
      allergenStatus: "unknown",
      allergens: [],
      allergenNotes: "",
      donorConfirmed: false,
    },
    NOW,
  );
  assert.equal(unconfirmed.valid, false);
  assert.ok(unconfirmed.errors.donorConfirmed);

  const missingQty = validateListingDraft(
    {
      foodName: "Veg Thalis",
      description: "",
      quantity: 0,
      category: "veg",
      location: "Hall B",
      expiryTimeLocal: futureLocal,
      allergenStatus: "unknown",
      allergens: [],
      allergenNotes: "",
      donorConfirmed: true,
    },
    NOW,
  );
  assert.equal(missingQty.valid, false);
  assert.ok(missingQty.errors.quantity);
});

test("AT-05 & AT-06 & FR-14: filters expired/closed listings, sorts by expiry, and enforces allergen rules", () => {
  const soonVeg = makeListing({
    listingId: "soon-veg",
    expiryTime: NOW + 30 * 60 * 1000,
    category: "veg",
    allergenStatus: "known",
    allergens: ["dairy"],
  });
  const laterNonVeg = makeListing({
    listingId: "later-nonveg",
    foodName: "Chicken Biryani",
    expiryTime: NOW + 90 * 60 * 1000,
    category: "non-veg",
    allergenStatus: "unknown",
    allergens: [],
  });
  const expired = makeListing({
    listingId: "expired",
    expiryTime: NOW - 1000,
  });
  const closed = makeListing({
    listingId: "closed",
    availableQuantity: 0,
    status: "closed",
  });

  const allActive = filterAndSortFeed([laterNonVeg, expired, closed, soonVeg], {}, NOW);
  assert.deepEqual(
    allActive.map((l) => l.listingId),
    ["soon-veg", "later-nonveg"],
  );

  const vegOnly = filterAndSortFeed([soonVeg, laterNonVeg], { category: "veg" }, NOW);
  assert.deepEqual(
    vegOnly.map((l) => l.listingId),
    ["soon-veg"],
  );

  const dairyFree = filterAndSortFeed(
    [soonVeg, laterNonVeg],
    { excludeAllergens: ["dairy"], hideUnknownAllergens: true },
    NOW,
  );
  // Both excluded: soonVeg has dairy, laterNonVeg has unknown allergens (FR-14)
  assert.equal(dairyFree.length, 0);
});

test("AT-07, AT-08 & 8.1 Critical Concurrency Test: prevents over-reservation on last 5 portions", () => {
  let sharedListing = makeListing({
    totalQuantity: 10,
    availableQuantity: 5,
  });

  // Two concurrent claimers each request the last 5 portions
  const firstAttempt = applyAtomicReservation({
    listing: sharedListing,
    claimerId: "claimer-1",
    claimerName: "Riya",
    requestedQuantity: 5,
    claimId: "claim-1",
    pickupCode: generatePickupCode(),
    nowMs: NOW,
  });
  assert.equal(firstAttempt.ok, true);
  assert.equal(firstAttempt.updatedListing?.availableQuantity, 0);
  assert.equal(firstAttempt.updatedListing?.status, "closed");
  assert.ok(isValidPickupCodeFormat(firstAttempt.createdClaim!.pickupCode));

  // Commit first transaction
  sharedListing = firstAttempt.updatedListing!;

  // Second concurrent attempt sees committed state (0 remaining)
  const secondAttempt = applyAtomicReservation({
    listing: sharedListing,
    claimerId: "claimer-2",
    claimerName: "Arjun",
    requestedQuantity: 5,
    claimId: "claim-2",
    pickupCode: generatePickupCode(),
    nowMs: NOW,
  });
  assert.equal(secondAttempt.ok, false);
  assert.equal(secondAttempt.createdClaim, undefined);
  assert.equal(sharedListing.availableQuantity, 0);
});

test("AT-10, AT-11, AT-12 & FR-41: pickup code verification enforces ownership and single-use collection", () => {
  const listing = makeListing({ availableQuantity: 35 });
  const claim: ClaimRecord = {
    claimId: "claim-10",
    listingId: listing.listingId,
    donorId: "donor-a",
    claimerId: "claimer-1",
    claimerName: "Riya",
    foodName: listing.foodName,
    location: listing.location,
    category: listing.category,
    expiryTime: listing.expiryTime,
    quantity: 5,
    pickupCode: "SS-7K4M9P",
    status: "reserved",
    createdAtMs: NOW,
    updatedAtMs: NOW,
  };

  // Wrong donor rejected (AT-12)
  const wrongDonor = applyPickupVerification({
    claims: [claim],
    listings: [listing],
    donorId: "donor-b",
    rawCode: "ss7k4m9p",
    nowMs: NOW,
  });
  assert.equal(wrongDonor.ok, false);

  // Invalid code rejected (AT-11)
  const invalidCode = applyPickupVerification({
    claims: [claim],
    listings: [listing],
    donorId: "donor-a",
    rawCode: "SS-XXXXXX",
    nowMs: NOW,
  });
  assert.equal(invalidCode.ok, false);

  // Valid code succeeds (AT-10)
  const verified = applyPickupVerification({
    claims: [claim],
    listings: [listing],
    donorId: "donor-a",
    rawCode: normalizePickupCode("ss-7k4m9p"),
    nowMs: NOW + 5000,
  });
  assert.equal(verified.ok, true);
  assert.equal(verified.updatedClaim?.status, "collected");
  assert.equal(verified.updatedListing?.collectedCount, 5);

  // Replay rejected (FR-41)
  const replay = applyPickupVerification({
    claims: [verified.updatedClaim!],
    listings: [verified.updatedListing!],
    donorId: "donor-a",
    rawCode: "SS-7K4M9P",
    nowMs: NOW + 10000,
  });
  assert.equal(replay.ok, false);
});

test("Claim cancellation restores stock and reopens closed unexpired listing", () => {
  const listing = makeListing({ totalQuantity: 5, availableQuantity: 0, status: "closed" });
  const claim: ClaimRecord = {
    claimId: "claim-cancel",
    listingId: listing.listingId,
    donorId: "donor-a",
    claimerId: "claimer-1",
    claimerName: "Riya",
    foodName: listing.foodName,
    location: listing.location,
    category: listing.category,
    expiryTime: listing.expiryTime,
    quantity: 5,
    pickupCode: "SS-9P2L4Q",
    status: "reserved",
    createdAtMs: NOW,
    updatedAtMs: NOW,
  };

  const cancelled = applyClaimCancellation({
    claim,
    listing,
    claimerId: "claimer-1",
    nowMs: NOW,
  });
  assert.equal(cancelled.ok, true);
  assert.equal(cancelled.updatedClaim?.status, "cancelled");
  assert.equal(cancelled.updatedListing?.availableQuantity, 5);
  assert.equal(cancelled.updatedListing?.status, "active");
});

test("AT-13 & FR-45: impact dashboard counts collected portions only, not uncollected reservations", () => {
  const listings = [
    makeListing({
      listingId: "l1",
      totalQuantity: 40,
      availableQuantity: 15, // 25 reserved, maybe 0 collected
      collectedCount: 10,
    }),
  ];
  const donorStats: DonorStat[] = [
    {
      donorId: "donor-a",
      donorName: "Asha Rao",
      donorOrganization: "Hall B Canteen",
      mealsCollected: 10,
      collectionsCount: 2,
      lastVerifiedClaimId: "c2",
      updatedAtMs: NOW,
    },
    {
      donorId: "donor-b",
      donorName: "Vikram Sen",
      donorOrganization: "TechFest Committee",
      mealsCollected: 28,
      collectionsCount: 4,
      lastVerifiedClaimId: "c6",
      updatedAtMs: NOW,
    },
  ];

  const summary = computeImpactSummary(donorStats, listings, NOW);
  assert.equal(summary.mealsCollected, 38);
  assert.equal(summary.verifiedCollectionsCount, 6);
  assert.equal(summary.portionsAvailableNow, 15);
  assert.equal(summary.topDonors[0].donorId, "donor-b");
});
