import type {
  AllergenTag,
  ExtractedListingDraft,
  FoodCategory,
  PackagingFormat,
  VenueMode,
} from "../types/secondserve";

export interface DishPreset {
  id: string;
  label: string;
  foodName: string;
  description: string;
  defaultQuantity: number;
  category: FoodCategory;
  venueMode: VenueMode;
  packaging: PackagingFormat;
  allergens: AllergenTag[];
  allergenNotes: string;
}

export const TEN_SECOND_DISH_PRESETS: DishPreset[] = [
  {
    id: "kes-thali",
    label: "K.E.S. Shroff Veg Thali (40)",
    foodName: "Veg Thali Meals (Dal, Sabzi, Roti, Rice)",
    description: "Fresh untouched canteen lunch thalis packed in food-grade trays.",
    defaultQuantity: 40,
    category: "veg",
    venueMode: "open",
    packaging: "pre_packed",
    allergens: ["dairy", "gluten"],
    allergenNotes: "Contains ghee/butter and wheat roti.",
  },
  {
    id: "annapurna-dabba",
    label: "Annapurna Mess Khichdi (25)",
    foodName: "Dal Khichdi & Kadhi",
    description: "Warm evening mess surplus; bring your own dabba or container.",
    defaultQuantity: 25,
    category: "veg",
    venueMode: "open",
    packaging: "byo_dabba",
    allergens: ["dairy"],
    allergenNotes: "Kadhi contains yogurt (dairy).",
  },
  {
    id: "bkc-banquet-bulk",
    label: "BKC Grand Pavilion Bulk Trays (120)",
    foodName: "Paneer Pulao & Dal Makhani Bulk Vessels",
    description: "Hotel banquet surplus in sealed steel gastronorm vessels for NGOs.",
    defaultQuantity: 120,
    category: "veg",
    venueMode: "enterprise_bulk",
    packaging: "bulk_vessels",
    allergens: ["dairy"],
    allergenNotes: "Prepared with cream, butter, and paneer.",
  },
  {
    id: "andheri-chicken-bulk",
    label: "Imperial Banquets Chicken Biryani (80)",
    foodName: "Chicken Dum Biryani Bulk Trays",
    description: "Untouched event catering trays routed via back-of-house service gate.",
    defaultQuantity: 80,
    category: "non-veg",
    venueMode: "enterprise_bulk",
    packaging: "bulk_vessels",
    allergens: ["dairy"],
    allergenNotes: "Marinated in yogurt and ghee.",
  },
];

/**
 * Zero-Fail Offline Backup Parser (SRS FR-5 / 3.2):
 * Deterministically extracts dish name, quantity, diet, location, and allergens locally
 * whenever Gemini AI extraction is offline or times out.
 */
export function parseListingLocally(message: string): ExtractedListingDraft {
  const clean = message.trim();
  const lower = clean.toLowerCase();

  const qtyMatch = clean.match(/\b(\d{1,4})\b/);
  const quantity = qtyMatch ? Math.min(5000, Math.max(1, Number.parseInt(qtyMatch[1], 10))) : null;

  const isNonVeg = /\b(chicken|mutton|fish|egg|biryani|keema|prawn)\b/.test(lower);
  const isVeg = /\b(veg|vegetarian|paneer|dal|roti|thali|pulao|khichdi|sabzi|idli|dosa)\b/.test(lower);
  const category: FoodCategory | null = isNonVeg ? "non-veg" : isVeg ? "veg" : null;

  const locMatch = clean.match(/\b(?:at|from|near|@)\s+([^,.!\n]+?)(?=\s+(?:good|till|until|before|valid|for)\b|$|[,.!])/i);
  const location = locMatch?.[1]?.trim() ?? "";

  const allergens: AllergenTag[] = [];
  if (/\b(paneer|cheese|curd|raita|kadhi|ghee|butter|milk|cream|dahi)\b/.test(lower)) allergens.push("dairy");
  if (/\b(roti|naan|wheat|bread|pasta|chapati|paratha|sandwich)\b/.test(lower)) allergens.push("gluten");
  if (/\b(peanut|groundnut|singdana)\b/.test(lower)) allergens.push("peanuts");
  if (/\b(nut|cashew|almond|kaju|badam)\b/.test(lower)) allergens.push("nuts");
  if (/\b(egg|omelette|bhurji)\b/.test(lower)) allergens.push("eggs");
  if (/\b(soy|tofu|soya)\b/.test(lower)) allergens.push("soy");

  const target = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const expiryTimeLocal = new Date(target.getTime() - target.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);

  const foodName = clean
    .replace(/\b\d{1,4}\b/g, "")
    .replace(/\b(?:at|from|near|good till|till|until)\b.*$/i, "")
    .trim()
    .slice(0, 120);

  return {
    foodName: foodName || clean.slice(0, 80),
    description: clean.slice(0, 300),
    quantity,
    category,
    location,
    expiryTimeLocal,
    allergenStatus: allergens.length > 0 ? "known" : "unknown",
    allergens,
    allergenNotes:
      allergens.length > 0
        ? "Detected from dish keywords by local offline parser — please verify."
        : "Offline backup parser active — confirm allergens before publishing.",
    confidenceNotes:
      "Parsed with Zero-Fail Offline Backup. Review all fields and confirm freshness before publishing.",
  };
}
