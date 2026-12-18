import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase/firebaseClient";
import type {
  AllergenTag,
  ClaimRecord,
  DonorStat,
  FoodCategory,
  FoodListing,
  ListingDraftInput,
  UserProfile,
  UserRole,
} from "../types/secondserve";
import { generatePickupCode } from "../utils/rescueEngine";
import {
  BLUEPRINT_LIMITS,
  isValidPickupCodeFormat,
  normalizeAllergens,
  normalizePickupCode,
  sanitizeText,
  validateListingDraft,
  validateProfileInput,
} from "../utils/validation";

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === "number") return ts;
  return Date.now();
}

function mapListingDoc(data: Record<string, unknown>): FoodListing {
  return {
    listingId: String(data.listingId ?? ""),
    donorId: String(data.donorId ?? ""),
    donorName: String(data.donorName ?? "Donor"),
    donorOrganization: String(data.donorOrganization ?? ""),
    foodName: String(data.foodName ?? ""),
    description: String(data.description ?? ""),
    totalQuantity: Number(data.totalQuantity ?? 0),
    availableQuantity: Number(data.availableQuantity ?? 0),
    collectedCount: Number(data.collectedCount ?? 0),
    category: data.category === "non-veg" ? "non-veg" : "veg",
    venueMode: data.venueMode === "enterprise_bulk" ? "enterprise_bulk" : "open",
    packaging:
      data.packaging === "byo_dabba" || data.packaging === "bulk_vessels"
        ? data.packaging
        : "pre_packed",
    neighborhood: typeof data.neighborhood === "string" ? data.neighborhood : undefined,
    location: String(data.location ?? ""),
    serviceGateNotes:
      typeof data.serviceGateNotes === "string" ? data.serviceGateNotes : undefined,
    expiryTime: Number(data.expiryTime ?? 0),
    allergenStatus:
      data.allergenStatus === "known" || data.allergenStatus === "none-known"
        ? data.allergenStatus
        : "unknown",
    allergens: Array.isArray(data.allergens)
      ? normalizeAllergens(data.allergens.map(String))
      : [],
    allergenNotes: String(data.allergenNotes ?? ""),
    aiAssisted: Boolean(data.aiAssisted),
    donorConfirmed: Boolean(data.donorConfirmed),
    status:
      data.status === "closed" || data.status === "expired" ? data.status : "active",
    lastClaimId: String(data.lastClaimId ?? "none"),
    lastVerifiedClaimId: String(data.lastVerifiedClaimId ?? "none"),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapClaimDoc(data: Record<string, unknown>): ClaimRecord {
  return {
    claimId: String(data.claimId ?? ""),
    listingId: String(data.listingId ?? ""),
    donorId: String(data.donorId ?? ""),
    claimerId: String(data.claimerId ?? ""),
    claimerName: String(data.claimerName ?? "Claimer"),
    foodName: String(data.foodName ?? ""),
    location: String(data.location ?? ""),
    category: data.category === "non-veg" ? "non-veg" : "veg",
    expiryTime: Number(data.expiryTime ?? 0),
    quantity: Number(data.quantity ?? 0),
    pickupCode: String(data.pickupCode ?? ""),
    status:
      data.status === "collected" || data.status === "cancelled"
        ? data.status
        : "reserved",
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
    collectedAtMs: data.collectedAt ? toMillis(data.collectedAt) : undefined,
  };
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    const role: UserRole =
      d.role === "donor" || d.role === "ngo" || d.role === "admin"
        ? d.role
        : "claimer";
    return {
      uid: String(d.uid),
      displayName: String(d.displayName),
      organization: String(d.organization ?? ""),
      role,
      darpanId: typeof d.darpanId === "string" ? d.darpanId : undefined,
      verifiedOrg: Boolean(d.verifiedOrg),
      suspended: Boolean(d.suspended),
      createdAtMs: toMillis(d.createdAt),
      updatedAtMs: toMillis(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  organization: string;
  role: UserRole;
  darpanId?: string;
}): Promise<UserProfile> {
  const validation = validateProfileInput(params.displayName, params.organization);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const cleanName = sanitizeText(params.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
  const cleanOrg = sanitizeText(params.organization, BLUEPRINT_LIMITS.ORGANIZATION_MAX);
  const cleanEmail = sanitizeText(params.email, 254);
  const cleanDarpan = params.darpanId ? sanitizeText(params.darpanId, 60) : "";

  const batch = writeBatch(db);
  const userRef = doc(db, "users", params.uid);
  const privateRef = doc(db, "users", params.uid, "private", "info");

  const profilePayload: Record<string, unknown> = {
    uid: params.uid,
    displayName: cleanName,
    organization: cleanOrg,
    role: params.role,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanDarpan) {
    profilePayload.darpanId = cleanDarpan;
  }

  batch.set(userRef, profilePayload);

  batch.set(privateRef, {
    uid: params.uid,
    email: cleanEmail,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${params.uid}`);
  }

  const now = Date.now();
  return {
    uid: params.uid,
    displayName: cleanName,
    organization: cleanOrg,
    role: params.role,
    darpanId: cleanDarpan || undefined,
    createdAtMs: now,
    updatedAtMs: now,
  };
}

export function subscribeAllUsersForAdmin(
  onData: (users: UserProfile[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = "users";
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: UserProfile[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const role: UserRole =
          d.role === "donor" || d.role === "ngo" || d.role === "admin"
            ? d.role
            : "claimer";
        return {
          uid: String(d.uid),
          displayName: String(d.displayName ?? "User"),
          organization: String(d.organization ?? ""),
          role,
          darpanId: typeof d.darpanId === "string" ? d.darpanId : undefined,
          verifiedOrg: Boolean(d.verifiedOrg),
          suspended: Boolean(d.suspended),
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export async function updateUserTrustStatusInFirestore(params: {
  uid: string;
  verifiedOrg?: boolean;
  suspended?: boolean;
}): Promise<void> {
  const path = `users/${params.uid}`;
  const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (typeof params.verifiedOrg === "boolean") patch.verifiedOrg = params.verifiedOrg;
  if (typeof params.suspended === "boolean") patch.suspended = params.suspended;
  try {
    await updateDoc(doc(db, "users", params.uid), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeActiveListings(
  onData: (listings: FoodListing[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = "listings";
  const q = query(
    collection(db, path),
    where("status", "==", "active"),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapListingDoc(d.data()));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export function subscribeDonorListings(
  donorId: string,
  onData: (listings: FoodListing[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = "listings";
  const q = query(
    collection(db, path),
    where("donorId", "==", donorId),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapListingDoc(d.data()))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export function subscribeClaimerClaims(
  claimerId: string,
  onData: (claims: ClaimRecord[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = "claims";
  const q = query(
    collection(db, path),
    where("claimerId", "==", claimerId),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapClaimDoc(d.data()))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export function subscribeDonorClaims(
  donorId: string,
  onData: (claims: ClaimRecord[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = "claims";
  const q = query(
    collection(db, path),
    where("donorId", "==", donorId),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapClaimDoc(d.data()))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export function subscribeDonorStats(
  onData: (stats: DonorStat[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = "donorStats";
  const q = query(
    collection(db, path),
    where("mealsCollected", ">=", 0),
    orderBy("mealsCollected", "desc"),
    limit(25),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: DonorStat[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          donorId: String(d.donorId),
          donorName: String(d.donorName ?? "Donor"),
          donorOrganization: String(d.donorOrganization ?? ""),
          mealsCollected: Number(d.mealsCollected ?? 0),
          collectionsCount: Number(d.collectionsCount ?? 0),
          lastVerifiedClaimId: String(d.lastVerifiedClaimId ?? ""),
          updatedAtMs: toMillis(d.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export async function createFoodListingInFirestore(params: {
  donor: UserProfile;
  draft: ListingDraftInput;
  aiAssisted: boolean;
}): Promise<string> {
  const validation = validateListingDraft(params.draft);
  if (!validation.valid) {
    const firstMsg = Object.values(validation.errors)[0] || "Invalid listing details.";
    throw new Error(firstMsg);
  }

  const listingRef = doc(collection(db, "listings"));
  const listingId = listingRef.id;
  const cleanAllergens = normalizeAllergens(params.draft.allergens);

  const payload = {
    listingId,
    donorId: params.donor.uid,
    donorName: sanitizeText(params.donor.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
    donorOrganization: sanitizeText(params.donor.organization, BLUEPRINT_LIMITS.ORGANIZATION_MAX),
    foodName: sanitizeText(params.draft.foodName, BLUEPRINT_LIMITS.FOOD_NAME_MAX),
    description: sanitizeText(params.draft.description, BLUEPRINT_LIMITS.DESCRIPTION_MAX),
    totalQuantity: validation.parsedQuantity,
    availableQuantity: validation.parsedQuantity,
    collectedCount: 0,
    category: params.draft.category as FoodCategory,
    venueMode: params.draft.venueMode ?? "open",
    packaging: params.draft.packaging ?? "pre_packed",
    neighborhood: params.draft.neighborhood ?? "Kandivali West",
    location: sanitizeText(params.draft.location, BLUEPRINT_LIMITS.LOCATION_MAX),
    serviceGateNotes: sanitizeText(params.draft.serviceGateNotes ?? "", 200),
    expiryTime: validation.parsedExpiryMs,
    allergenStatus: params.draft.allergenStatus,
    allergens: cleanAllergens,
    allergenNotes: sanitizeText(params.draft.allergenNotes, BLUEPRINT_LIMITS.ALLERGEN_NOTES_MAX),
    aiAssisted: params.aiAssisted,
    donorConfirmed: true,
    status: "active",
    lastClaimId: "none",
    lastVerifiedClaimId: "none",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(listingRef, payload);
    return listingId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `listings/${listingId}`);
  }
}

export async function updateDonorListingInFirestore(params: {
  listingId: string;
  updates: {
    foodName: string;
    description: string;
    category: FoodCategory;
    location: string;
    expiryTime: number;
    allergenStatus: "known" | "none-known" | "unknown";
    allergens: AllergenTag[];
    allergenNotes: string;
    status: "active" | "closed";
  };
}): Promise<void> {
  const path = `listings/${params.listingId}`;
  try {
    await updateDoc(doc(db, "listings", params.listingId), {
      foodName: sanitizeText(params.updates.foodName, BLUEPRINT_LIMITS.FOOD_NAME_MAX),
      description: sanitizeText(params.updates.description, BLUEPRINT_LIMITS.DESCRIPTION_MAX),
      category: params.updates.category,
      location: sanitizeText(params.updates.location, BLUEPRINT_LIMITS.LOCATION_MAX),
      expiryTime: params.updates.expiryTime,
      allergenStatus: params.updates.allergenStatus,
      allergens: normalizeAllergens(params.updates.allergens),
      allergenNotes: sanitizeText(params.updates.allergenNotes, BLUEPRINT_LIMITS.ALLERGEN_NOTES_MAX),
      status: params.updates.status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function reserveFoodPortionsInFirestore(params: {
  listingId: string;
  claimer: UserProfile;
  requestedQuantity: number;
}): Promise<ClaimRecord> {
  if (!Number.isInteger(params.requestedQuantity) || params.requestedQuantity <= 0) {
    throw new Error("Requested quantity must be a positive whole number.");
  }

  const listingRef = doc(db, "listings", params.listingId);
  const claimRef = doc(collection(db, "claims"));
  const claimId = claimRef.id;

  let createdClaim: ClaimRecord | null = null;

  try {
    await runTransaction(db, async (tx) => {
      const listingSnap = await tx.get(listingRef);
      if (!listingSnap.exists()) {
        throw new Error("This food listing could not be found.");
      }

      const listing = mapListingDoc(listingSnap.data());
      const now = Date.now();

      if (listing.status !== "active") {
        throw new Error("This listing is closed and no longer accepting reservations.");
      }
      if (listing.expiryTime <= now) {
        throw new Error("This listing has expired and cannot be reserved.");
      }
      if (params.claimer.role === "claimer") {
        if (listing.venueMode === "enterprise_bulk") {
          throw new Error("Enterprise bulk batches are reserved exclusively for Verified NGOs.");
        }
        if (params.requestedQuantity > 4) {
          throw new Error("Individual claimers can reserve 1 to 4 portions per meal window.");
        }
      }
      if (listing.availableQuantity < params.requestedQuantity) {
        throw new Error(
          listing.availableQuantity === 0
            ? "Sorry, all portions have just been reserved by others."
            : `Only ${listing.availableQuantity} portion${listing.availableQuantity === 1 ? "" : "s"} remaining.`,
        );
      }

      // Generate a unique pickup code and verify uniqueness via pickupCodes/{code}
      let uniqueCode = "";
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = generatePickupCode();
        try {
          const codeSnap = await tx.get(doc(db, "pickupCodes", candidate));
          if (!codeSnap.exists()) {
            uniqueCode = candidate;
            break;
          }
        } catch {
          // Existing code owned by another user triggers permission-denied on get; retry with a new candidate
        }
      }
      if (!uniqueCode) {
        throw new Error("Could not allocate a unique pickup code. Please try again.");
      }

      const nextAvailable = listing.availableQuantity - params.requestedQuantity;
      const nextStatus = nextAvailable === 0 ? "closed" : "active";

      tx.update(listingRef, {
        availableQuantity: nextAvailable,
        status: nextStatus,
        lastClaimId: claimId,
        updatedAt: serverTimestamp(),
      });

      const cleanClaimerName = sanitizeText(
        params.claimer.displayName,
        BLUEPRINT_LIMITS.DISPLAY_NAME_MAX,
      );

      tx.set(claimRef, {
        claimId,
        listingId: listing.listingId,
        donorId: listing.donorId,
        claimerId: params.claimer.uid,
        claimerName: cleanClaimerName,
        claimerRole: params.claimer.role === "ngo" ? "ngo" : "claimer",
        foodName: listing.foodName,
        location: listing.location,
        serviceGateNotes: listing.serviceGateNotes ?? "",
        category: listing.category,
        expiryTime: listing.expiryTime,
        quantity: params.requestedQuantity,
        pickupCode: uniqueCode,
        status: "reserved",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(doc(db, "pickupCodes", uniqueCode), {
        code: uniqueCode,
        claimId,
        listingId: listing.listingId,
        donorId: listing.donorId,
        claimerId: params.claimer.uid,
        createdAt: serverTimestamp(),
      });

      createdClaim = {
        claimId,
        listingId: listing.listingId,
        donorId: listing.donorId,
        claimerId: params.claimer.uid,
        claimerName: cleanClaimerName,
        foodName: listing.foodName,
        location: listing.location,
        category: listing.category,
        expiryTime: listing.expiryTime,
        quantity: params.requestedQuantity,
        pickupCode: uniqueCode,
        status: "reserved",
        createdAtMs: now,
        updatedAtMs: now,
      };
    });
  } catch (err) {
    if (err instanceof Error && !err.message.includes("Missing or insufficient permissions")) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `claims/${claimId}`);
  }

  if (!createdClaim) {
    throw new Error("Reservation did not complete.");
  }
  return createdClaim;
}

export async function cancelClaimInFirestore(params: {
  claimId: string;
  listingId: string;
  claimerId: string;
}): Promise<void> {
  const claimRef = doc(db, "claims", params.claimId);
  const listingRef = doc(db, "listings", params.listingId);

  try {
    await runTransaction(db, async (tx) => {
      const claimSnap = await tx.get(claimRef);
      const listingSnap = await tx.get(listingRef);

      if (!claimSnap.exists() || !listingSnap.exists()) {
        throw new Error("Reservation record could not be found.");
      }

      const claim = mapClaimDoc(claimSnap.data());
      const listing = mapListingDoc(listingSnap.data());

      if (claim.claimerId !== params.claimerId) {
        throw new Error("You are not authorized to cancel this reservation.");
      }
      if (claim.status !== "reserved") {
        throw new Error("Only active reservations can be cancelled.");
      }

      const nextAvailable = Math.min(
        listing.totalQuantity,
        listing.availableQuantity + claim.quantity,
      );
      const nextStatus =
        listing.expiryTime > Date.now() && nextAvailable > 0 ? "active" : "closed";

      tx.update(claimRef, {
        status: "cancelled",
        updatedAt: serverTimestamp(),
      });

      tx.update(listingRef, {
        availableQuantity: nextAvailable,
        status: nextStatus,
        lastClaimId: claim.claimId,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (err instanceof Error && !err.message.includes("Missing or insufficient permissions")) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `claims/${params.claimId}`);
  }
}

export async function checkInClaimInFirestore(claimId: string): Promise<void> {
  const path = `claims/${claimId}`;
  try {
    await updateDoc(doc(db, "claims", claimId), {
      checkedInAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function transferClaimInFirestore(
  claimId: string,
  recipientName: string,
): Promise<void> {
  const path = `claims/${claimId}`;
  try {
    await updateDoc(doc(db, "claims", claimId), {
      transferredTo: sanitizeText(recipientName, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function rejectTempClaimInFirestore(
  claimId: string,
  arrivalTempC: number,
): Promise<void> {
  const path = `claims/${claimId}`;
  try {
    await updateDoc(doc(db, "claims", claimId), {
      status: "rejected_temp",
      arrivalTempC,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function verifyPickupCodeInFirestore(params: {
  donor: UserProfile;
  rawCode: string;
  adjustedQuantity?: number;
}): Promise<{ claim: ClaimRecord }> {
  const code = normalizePickupCode(params.rawCode);
  if (!isValidPickupCodeFormat(code)) {
    throw new Error("Enter a valid pickup code in the format SS-XXXXXX.");
  }

  let codeSnap;
  try {
    codeSnap = await getDoc(doc(db, "pickupCodes", code));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes("permission")) {
      throw new Error("This pickup code belongs to another donor or is not authorized.");
    }
    handleFirestoreError(err, OperationType.GET, `pickupCodes/${code}`);
  }

  if (!codeSnap.exists()) {
    throw new Error("Pickup code not found. Double-check the code with the claimer.");
  }

  const codeData = codeSnap.data();
  if (codeData.donorId !== params.donor.uid) {
    throw new Error("This pickup code does not belong to any of your listings.");
  }

  const claimId = String(codeData.claimId);
  const listingId = String(codeData.listingId);
  const claimRef = doc(db, "claims", claimId);
  const listingRef = doc(db, "listings", listingId);
  const statRef = doc(db, "donorStats", params.donor.uid);

  let verifiedClaim: ClaimRecord | null = null;

  try {
    await runTransaction(db, async (tx) => {
      const [claimSnap, listingSnap, statSnap] = await Promise.all([
        tx.get(claimRef),
        tx.get(listingRef),
        tx.get(statRef),
      ]);

      if (!claimSnap.exists() || !listingSnap.exists()) {
        throw new Error("Associated claim or listing record could not be found.");
      }

      const claim = mapClaimDoc(claimSnap.data());
      const listing = mapListingDoc(listingSnap.data());

      if (claim.donorId !== params.donor.uid) {
        throw new Error("You are not authorized to verify this claim.");
      }
      if (claim.status === "collected") {
        throw new Error("This pickup code has already been marked as collected.");
      }
      if (claim.status === "cancelled") {
        throw new Error("This reservation was cancelled and cannot be collected.");
      }

      const deliveredQty =
        typeof params.adjustedQuantity === "number" &&
        Number.isInteger(params.adjustedQuantity) &&
        params.adjustedQuantity > 0
          ? params.adjustedQuantity
          : claim.quantity;

      tx.update(claimRef, {
        status: "collected",
        adjustedQuantity: deliveredQty,
        collectedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.update(listingRef, {
        collectedCount: listing.collectedCount + deliveredQty,
        lastVerifiedClaimId: claimId,
        updatedAt: serverTimestamp(),
      });

      const donorName = sanitizeText(params.donor.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
      const donorOrg = sanitizeText(params.donor.organization, BLUEPRINT_LIMITS.ORGANIZATION_MAX);

      if (!statSnap.exists()) {
        tx.set(statRef, {
          donorId: params.donor.uid,
          donorName,
          donorOrganization: donorOrg,
          mealsCollected: deliveredQty,
          collectionsCount: 1,
          lastVerifiedClaimId: claimId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const existingStats = statSnap.data();
        tx.update(statRef, {
          donorName,
          donorOrganization: donorOrg,
          mealsCollected: Number(existingStats.mealsCollected ?? 0) + deliveredQty,
          collectionsCount: Number(existingStats.collectionsCount ?? 0) + 1,
          lastVerifiedClaimId: claimId,
          updatedAt: serverTimestamp(),
        });
      }

      verifiedClaim = {
        ...claim,
        adjustedQuantity: deliveredQty,
        status: "collected",
        collectedAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
    });
  } catch (err) {
    if (err instanceof Error && !err.message.includes("Missing or insufficient permissions")) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `claims/${claimId}`);
  }

  if (!verifiedClaim) {
    throw new Error("Verification did not complete.");
  }
  return { claim: verifiedClaim };
}

export async function seedSampleDonorListingsInFirestore(donor: UserProfile): Promise<void> {
  const now = Date.now();
  const samples: ListingDraftInput[] = [
    {
      foodName: "Steamed Veg Pulao & Raita Trays",
      description: "Freshly prepared lunch surplus packed in food-grade foil trays.",
      quantity: 25,
      category: "veg",
      location: donor.organization || "Main Canteen Counter 2",
      expiryTimeLocal: new Date(now + 3 * 60 * 60 * 1000 - new Date().getTimezoneOffset() * 60_000)
        .toISOString()
        .slice(0, 16),
      allergenStatus: "known",
      allergens: ["dairy"],
      allergenNotes: "Raita contains yogurt (dairy); pulao prepared with ghee.",
      donorConfirmed: true,
    },
    {
      foodName: "Grilled Chicken & Herb Rice Boxes",
      description: "Individually sealed conference catering meal boxes.",
      quantity: 18,
      category: "non-veg",
      location: "Auditorium Atrium Desk",
      expiryTimeLocal: new Date(now + 90 * 60 * 1000 - new Date().getTimezoneOffset() * 60_000)
        .toISOString()
        .slice(0, 16),
      allergenStatus: "unknown",
      allergens: [],
      allergenNotes: "Prepared by external event caterer; confirm spices/sauces at pickup.",
      donorConfirmed: true,
    },
  ];

  for (const draft of samples) {
    await createFoodListingInFirestore({ donor, draft, aiAssisted: false });
  }
}
