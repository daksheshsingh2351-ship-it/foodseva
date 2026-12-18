import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Clock, MapPin, Search, X } from "lucide-react";
import {
  ALLOWED_ALLERGENS,
  type AllergenTag,
  type ClaimRecord,
  type FoodCategory,
  type FoodListing,
  type PackagingFormat,
} from "../types/secondserve";
import { filterAndSortFeed, formatRemainingTime } from "../utils/rescueEngine";
import { getFoodImageUrl } from "../utils/foodImages";
import type { AppLanguage } from "../utils/i18n";
import { FoodDietBadge } from "./FoodDietBadge";

export interface VoiceFeedFilterPatch {
  searchQuery?: string;
  category?: "all" | FoodCategory;
  clear?: boolean;
  nonce: number;
}

interface ClaimerFeedViewProps {
  listings: FoodListing[];
  loading: boolean;
  language?: AppLanguage;
  voiceFilter?: VoiceFeedFilterPatch | null;
  onReserve: (listingId: string, quantity: number) => Promise<ClaimRecord>;
  onGoToClaims: () => void;
}

export const ClaimerFeedView: React.FC<ClaimerFeedViewProps> = ({
  listings,
  loading,
  language = "en",
  voiceFilter = null,
  onReserve,
  onGoToClaims,
}) => {
  const [translatedMap, setTranslatedMap] = useState<
    Record<string, { foodName: string; description: string }>
  >({});
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState<"all" | FoodCategory>("all");
  const [packagingFilter, setPackagingFilter] = useState<"all" | PackagingFormat>("all");
  const [excludedAllergens, setExcludedAllergens] = useState<AllergenTag[]>([]);
  const [hideUnknownAllergens, setHideUnknownAllergens] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (language === "en" || listings.length === 0) {
      setTranslatedMap({});
      return;
    }
    let active = true;
    fetch("/api/translate-listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetLang: language,
        items: listings.slice(0, 12).map((l) => ({
          id: l.listingId,
          foodName: l.foodName,
          description: l.description,
        })),
      }),
    })
      .then((r) => r.json())
      .then((data: { ok?: boolean; translations?: Record<string, { foodName: string; description: string }> }) => {
        if (active && data.ok && data.translations) {
          setTranslatedMap(data.translations);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [language, listings]);

  useEffect(() => {
    if (!voiceFilter) return;
    if (voiceFilter.clear) {
      setSearchQuery("");
      setCategory("all");
      setExcludedAllergens([]);
      setHideUnknownAllergens(false);
      return;
    }
    if (typeof voiceFilter.searchQuery === "string") {
      setSearchQuery(voiceFilter.searchQuery);
    }
    if (voiceFilter.category) {
      setCategory(voiceFilter.category);
    }
  }, [voiceFilter]);

  const [selectedListing, setSelectedListing] = useState<FoodListing | null>(null);
  const [reserveQty, setReserveQty] = useState<string>("1");
  const [reserving, setReserving] = useState(false);
  const [reserveError, setReserveError] = useState<string | null>(null);
  const [confirmedClaim, setConfirmedClaim] = useState<ClaimRecord | null>(null);

  const filteredListings = useMemo(
    () =>
      filterAndSortFeed(
        listings,
        {
          searchQuery,
          category,
          excludeAllergens: excludedAllergens,
          hideUnknownAllergens,
        },
        nowMs,
      ).filter((l) => {
        if (packagingFilter !== "all" && (l.packaging ?? "pre_packed") !== packagingFilter) {
          return false;
        }
        return true;
      }),
    [
      listings,
      searchQuery,
      category,
      packagingFilter,
      excludedAllergens,
      hideUnknownAllergens,
      nowMs,
    ],
  );

  const toggleAllergenExclusion = (tag: AllergenTag) => {
    setExcludedAllergens((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const openDetail = (listing: FoodListing) => {
    setSelectedListing(listing);
    setReserveQty("1");
    setReserveError(null);
    setConfirmedClaim(null);
  };

  const handleReserveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListing) return;

    const qty = Number.parseInt(reserveQty.trim(), 10);
    if (!Number.isInteger(qty) || qty <= 0) {
      setReserveError("Please enter a positive whole number of portions.");
      return;
    }
    if (qty > selectedListing.availableQuantity) {
      setReserveError(
        `Only ${selectedListing.availableQuantity} portion${selectedListing.availableQuantity === 1 ? "" : "s"} currently available.`,
      );
      return;
    }

    setReserveError(null);
    setReserving(true);
    try {
      const claim = await onReserve(selectedListing.listingId, qty);
      setConfirmedClaim(claim);
    } catch (err) {
      setReserveError(
        err instanceof Error ? err.message : "Could not complete reservation.",
      );
    } finally {
      setReserving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">
            Available Surplus Food
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">
            Sorted by soonest pickup deadline. Reserve portions to receive your pickup code.
          </p>
        </div>
        <p className="text-sm font-medium text-[var(--color-text-muted)] tabular-nums">
          {filteredListings.length} active listing{filteredListings.length === 1 ? "" : "s"}
        </p>
      </div>

      {/* Compact 2-Row Filter & Search Bar */}
      <section
        aria-label="Filter food listings"
        className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-4 space-y-3"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
          <div className="md:col-span-5 relative">
            <label htmlFor="feed-search" className="sr-only">
              Search surplus food by dish, location, or donor
            </label>
            <Search
              className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="feed-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dish, canteen, or area..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>

          <div
            role="group"
            aria-label="Dietary category filter"
            className="md:col-span-4 flex items-center gap-1 p-1 bg-[var(--color-surface-subtle)] rounded-lg"
          >
            {(
              [
                { value: "all", label: "All" },
                { value: "veg", label: "Veg" },
                { value: "non-veg", label: "Non-Veg" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setCategory(opt.value)}
                aria-pressed={category === opt.value}
                className={`flex-1 py-1.5 px-2.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  category === opt.value
                    ? "bg-[var(--color-surface)] text-[var(--color-text)] shadow-xs"
                    : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <select
              aria-label="Packaging format"
              value={packagingFilter}
              onChange={(e) => setPackagingFilter(e.target.value as "all" | PackagingFormat)}
              className="w-full px-2.5 py-2 text-xs bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)]"
            >
              <option value="all">All Packaging</option>
              <option value="pre_packed">Pre-Packed</option>
              <option value="byo_dabba">BYO Dabba</option>
              <option value="bulk_vessels">Bulk Vessels</option>
            </select>
          </div>
        </div>

        <div className="pt-2.5 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-[var(--color-text-muted)] mr-0.5">
              Exclude:
            </span>
            {ALLOWED_ALLERGENS.slice(0, 6).map((tag) => {
              const active = excludedAllergens.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleAllergenExclusion(tag)}
                  aria-pressed={active}
                  className={`px-2 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer capitalize whitespace-nowrap ${
                    active
                      ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                      : "border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                  }`}
                >
                  No {tag}
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[var(--color-text-muted)] cursor-pointer select-none shrink-0">
            <input
              type="checkbox"
              checked={hideUnknownAllergens}
              onChange={(e) => setHideUnknownAllergens(e.target.checked)}
              className="w-3.5 h-3.5 accent-[var(--color-primary)] rounded cursor-pointer"
            />
            <span>Hide unknown allergens</span>
          </label>
        </div>
      </section>

      {/* Feed Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 space-y-3 animate-pulse"
            >
              <div className="h-5 w-2/3 bg-[var(--color-surface-subtle)] rounded" />
              <div className="h-4 w-1/2 bg-[var(--color-surface-subtle)] rounded" />
              <div className="h-10 w-full bg-[var(--color-surface-subtle)] rounded" />
            </div>
          ))}
        </div>
      ) : filteredListings.length === 0 ? (
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-10 text-center space-y-3">
          <h2 className="text-base font-semibold text-[var(--color-text)]">
            No matching surplus meals right now
          </h2>
          <p className="text-sm text-[var(--color-text-muted)] max-w-md mx-auto">
            Try clearing your allergen or diet filters, or check back shortly as canteens and event organisers post new surplus batches.
          </p>
          {(searchQuery || category !== "all" || excludedAllergens.length > 0 || hideUnknownAllergens) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setCategory("all");
                setExcludedAllergens([]);
                setHideUnknownAllergens(false);
              }}
              className="px-4 py-2 text-xs font-semibold text-[var(--color-primary)] border border-[var(--color-primary)] rounded-lg cursor-pointer"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredListings.map((listing) => {
            const msLeft = listing.expiryTime - Date.now();
            const isUrgent = msLeft > 0 && msLeft <= 60 * 60 * 1000;
            const tr = translatedMap[listing.listingId];
            const displayFoodName = tr?.foodName || listing.foodName;
            const displayDescription = tr?.description || listing.description;

            return (
              <article
                key={listing.listingId}
                className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[var(--color-border-strong)] hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="relative h-44 bg-[var(--color-surface-subtle)] overflow-hidden">
                  <img
                    src={getFoodImageUrl(listing)}
                    alt={displayFoodName}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3">
                    <FoodDietBadge category={listing.category} />
                  </div>
                  <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-stone-950/80 text-white text-xs font-semibold font-mono-tabular">
                    {listing.availableQuantity} left
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <h2 className="text-base font-bold text-[var(--color-text)] leading-snug">
                      {displayFoodName}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--color-text-muted)]">
                      <span>{listing.donorOrganization || listing.donorName}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium tabular-nums ${
                          isUrgent ? "text-[var(--color-warning)]" : ""
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {formatRemainingTime(listing.expiryTime)}
                      </span>
                    </div>

                    {displayDescription && (
                      <p className="text-xs text-[var(--color-text-muted)] line-clamp-2">
                        {displayDescription}
                      </p>
                    )}

                    <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                      <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{listing.location}</span>
                    </div>

                    {listing.allergenStatus === "known" && (
                      <p className="text-xs text-[var(--color-text-muted)]">
                        Allergens:{" "}
                        <span className="font-medium text-[var(--color-text)] capitalize">
                          {listing.allergens.join(", ") || listing.allergenNotes}
                        </span>
                      </p>
                    )}
                    {listing.allergenStatus === "unknown" && (
                      <p className="inline-flex items-center gap-1.5 text-xs text-[var(--color-warning)] font-medium">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        Allergens unknown — verify at pickup
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[var(--color-border)] flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[var(--color-text-muted)]">
                      {listing.packaging === "byo_dabba"
                        ? "BYO Dabba"
                        : listing.packaging === "bulk_vessels"
                          ? "Bulk Vessels"
                          : "Pre-Packed"}
                    </span>
                    <button
                      type="button"
                      onClick={() => openDetail(listing)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
                    >
                      Reserve Portions
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Listing Details & Reservation Modal */}
      {selectedListing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reserve-dialog-title"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] pb-4">
              <div>
                <p className="text-xs font-medium text-[var(--color-primary)]">
                  {selectedListing.category === "veg" ? "Vegetarian" : "Non-Vegetarian"} ·{" "}
                  {selectedListing.donorOrganization || selectedListing.donorName}
                </p>
                <h2
                  id="reserve-dialog-title"
                  className="text-xl font-bold text-[var(--color-text)] mt-1"
                >
                  {selectedListing.foodName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedListing(null)}
                aria-label="Close reservation dialog"
                className="p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text)] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {confirmedClaim ? (
              <div className="space-y-5">
                <div className="p-4 bg-[var(--color-primary-soft)] border border-emerald-200 rounded-lg space-y-2">
                  <p className="text-sm font-semibold text-[var(--color-primary)]">
                    Reservation Confirmed
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Show this pickup code to the donor at{" "}
                    <span className="font-medium text-[var(--color-text)]">
                      {confirmedClaim.location}
                    </span>
                    .
                  </p>
                  <p
                    data-testid="confirmed-pickup-code"
                    className="text-2xl font-bold font-mono-tabular tracking-wider text-[var(--color-text)] pt-1"
                  >
                    {confirmedClaim.pickupCode}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)] tabular-nums">
                    Reserved: {confirmedClaim.quantity} portion
                    {confirmedClaim.quantity === 1 ? "" : "s"}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedListing(null)}
                    className="px-4 py-2 text-xs font-medium text-[var(--color-text-muted)] border border-[var(--color-border)] rounded-lg cursor-pointer"
                  >
                    Keep Browsing
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedListing(null);
                      onGoToClaims();
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg cursor-pointer"
                  >
                    Go to My Claims
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleReserveSubmit} className="space-y-4">
                {selectedListing.description && (
                  <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                    {selectedListing.description}
                  </p>
                )}

                <dl className="grid grid-cols-2 gap-3 p-3.5 bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-lg text-xs">
                  <div>
                    <dt className="text-[var(--color-text-muted)]">Pickup Location</dt>
                    <dd className="font-semibold text-[var(--color-text)] mt-0.5">
                      {selectedListing.location}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-text-muted)]">Pickup Deadline</dt>
                    <dd className="font-semibold text-[var(--color-text)] mt-0.5 tabular-nums">
                      {new Date(selectedListing.expiryTime).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      ({formatRemainingTime(selectedListing.expiryTime)})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-text-muted)]">Available Portions</dt>
                    <dd className="font-semibold text-[var(--color-primary)] mt-0.5 font-mono-tabular">
                      {selectedListing.availableQuantity} of {selectedListing.totalQuantity}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-text-muted)]">Allergen Info</dt>
                    <dd className="font-semibold text-[var(--color-text)] mt-0.5 capitalize">
                      {selectedListing.allergenStatus === "known"
                        ? selectedListing.allergens.join(", ") || "See notes"
                        : selectedListing.allergenStatus === "none-known"
                          ? "None reported"
                          : "Unknown — verify at pickup"}
                    </dd>
                  </div>
                </dl>

                {selectedListing.allergenNotes && (
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Allergen note: {selectedListing.allergenNotes}
                  </p>
                )}

                <div>
                  <label
                    htmlFor="reserve-quantity-input"
                    className="block text-sm font-medium text-[var(--color-text)] mb-1.5"
                  >
                    Portions to Reserve
                  </label>
                  <input
                    id="reserve-quantity-input"
                    type="number"
                    min={1}
                    max={selectedListing.availableQuantity}
                    step={1}
                    required
                    value={reserveQty}
                    onChange={(e) => setReserveQty(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                  />
                </div>

                {reserveError && (
                  <div
                    role="alert"
                    className="p-3 text-sm text-[var(--color-danger)] bg-[var(--color-danger-soft)] border border-red-200 rounded-lg"
                  >
                    {reserveError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedListing(null)}
                    className="px-4 py-2.5 text-xs font-medium text-[var(--color-text-muted)] border border-[var(--color-border)] rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reserving}
                    className="px-5 py-2.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-60 rounded-lg cursor-pointer transition-colors"
                  >
                    {reserving ? "Reserving..." : "Confirm Reservation"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
