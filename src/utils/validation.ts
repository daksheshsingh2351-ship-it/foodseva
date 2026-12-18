import {
  ALLOWED_ALLERGENS,
  type AllergenTag,
  type ListingDraftInput,
} from "../types/secondserve";

/**
 * Constants synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MAX_LEN: 128,
  PICKUP_CODE_PATTERN: /^SS-[A-Z0-9]{6}$/,
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 100,
  ORGANIZATION_MAX: 120,
  FOOD_NAME_MIN: 2,
  FOOD_NAME_MAX: 140,
  DESCRIPTION_MAX: 600,
  LOCATION_MIN: 2,
  LOCATION_MAX: 160,
  QUANTITY_MIN: 1,
  QUANTITY_MAX: 5000,
  ALLERGEN_NOTES_MAX: 200,
  ALLERGENS_MAX_ITEMS: 10,
} as const;

export interface ListingValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof ListingDraftInput | "general", string>>;
  parsedQuantity: number;
  parsedExpiryMs: number;
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function normalizeAllergens(tags: readonly string[]): AllergenTag[] {
  const allowedSet = new Set<string>(ALLOWED_ALLERGENS);
  const unique = new Set<AllergenTag>();
  for (const tag of tags) {
    if (allowedSet.has(tag)) {
      unique.add(tag as AllergenTag);
    }
    if (unique.size >= BLUEPRINT_LIMITS.ALLERGENS_MAX_ITEMS) break;
  }
  return Array.from(unique);
}

export function validateProfileInput(displayName: string, organization: string): {
  valid: boolean;
  error?: string;
} {
  const cleanName = displayName.trim();
  const cleanOrg = organization.trim();
  if (cleanName.length < BLUEPRINT_LIMITS.DISPLAY_NAME_MIN) {
    return { valid: false, error: "Full name is required." };
  }
  if (cleanName.length > BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) {
    return {
      valid: false,
      error: `Full name must be ${BLUEPRINT_LIMITS.DISPLAY_NAME_MAX} characters or fewer.`,
    };
  }
  if (cleanOrg.length > BLUEPRINT_LIMITS.ORGANIZATION_MAX) {
    return {
      valid: false,
      error: `Organisation name must be ${BLUEPRINT_LIMITS.ORGANIZATION_MAX} characters or fewer.`,
    };
  }
  return { valid: true };
}

export function validateListingDraft(
  draft: ListingDraftInput,
  nowMs: number = Date.now(),
): ListingValidationResult {
  const errors: Partial<Record<keyof ListingDraftInput | "general", string>> = {};

  const foodName = draft.foodName.trim();
  if (foodName.length < BLUEPRINT_LIMITS.FOOD_NAME_MIN) {
    errors.foodName = `Food name must be at least ${BLUEPRINT_LIMITS.FOOD_NAME_MIN} characters.`;
  } else if (foodName.length > BLUEPRINT_LIMITS.FOOD_NAME_MAX) {
    errors.foodName = `Food name must be ${BLUEPRINT_LIMITS.FOOD_NAME_MAX} characters or fewer.`;
  }

  if (draft.description.trim().length > BLUEPRINT_LIMITS.DESCRIPTION_MAX) {
    errors.description = `Description must be ${BLUEPRINT_LIMITS.DESCRIPTION_MAX} characters or fewer.`;
  }

  const parsedQuantity =
    typeof draft.quantity === "number"
      ? draft.quantity
      : Number.parseInt(String(draft.quantity).trim(), 10);

  if (
    !Number.isInteger(parsedQuantity) ||
    Number.isNaN(parsedQuantity) ||
    parsedQuantity < BLUEPRINT_LIMITS.QUANTITY_MIN ||
    parsedQuantity > BLUEPRINT_LIMITS.QUANTITY_MAX
  ) {
    errors.quantity = `Quantity must be a whole number between ${BLUEPRINT_LIMITS.QUANTITY_MIN} and ${BLUEPRINT_LIMITS.QUANTITY_MAX}.`;
  }

  if (draft.category !== "veg" && draft.category !== "non-veg") {
    errors.category = "Select either Vegetarian or Non-Vegetarian.";
  }

  const location = draft.location.trim();
  if (location.length < BLUEPRINT_LIMITS.LOCATION_MIN) {
    errors.location = `Pickup location must be at least ${BLUEPRINT_LIMITS.LOCATION_MIN} characters.`;
  } else if (location.length > BLUEPRINT_LIMITS.LOCATION_MAX) {
    errors.location = `Pickup location must be ${BLUEPRINT_LIMITS.LOCATION_MAX} characters or fewer.`;
  }

  const parsedExpiryMs = draft.expiryTimeLocal
    ? new Date(draft.expiryTimeLocal).getTime()
    : Number.NaN;

  if (!draft.expiryTimeLocal || Number.isNaN(parsedExpiryMs)) {
    errors.expiryTimeLocal = "Provide a valid pickup expiry date and time.";
  } else if (parsedExpiryMs <= nowMs + 60_000) {
    errors.expiryTimeLocal = "Expiry time must be in the future.";
  }

  if (
    draft.allergenStatus === "known" &&
    draft.allergens.length === 0 &&
    draft.allergenNotes.trim().length === 0
  ) {
    errors.allergens =
      "Select at least one allergen or change allergen status to Unknown / No known allergens.";
  }

  if (draft.allergenNotes.trim().length > BLUEPRINT_LIMITS.ALLERGEN_NOTES_MAX) {
    errors.allergenNotes = `Allergen notes must be ${BLUEPRINT_LIMITS.ALLERGEN_NOTES_MAX} characters or fewer.`;
  }

  if (!draft.donorConfirmed) {
    errors.donorConfirmed =
      "Please confirm that all food, quantity, location, expiry, and allergen details are accurate.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    parsedQuantity: Number.isInteger(parsedQuantity) ? parsedQuantity : 0,
    parsedExpiryMs: Number.isNaN(parsedExpiryMs) ? 0 : parsedExpiryMs,
  };
}

export function normalizePickupCode(raw: string): string {
  const withoutPrefix = raw.trim().toUpperCase().replace(/^CODE\s*:\s*/i, "");
  const alphanumeric = withoutPrefix.replace(/[^A-Z0-9]/g, "");
  if (alphanumeric.startsWith("SS") && alphanumeric.length === 8) {
    return `SS-${alphanumeric.slice(2)}`;
  }
  if (alphanumeric.length === 6) {
    return `SS-${alphanumeric}`;
  }
  return withoutPrefix.replace(/\s+/g, "");
}

export function isValidPickupCodeFormat(code: string): boolean {
  return BLUEPRINT_LIMITS.PICKUP_CODE_PATTERN.test(code);
}
