import React, { useState } from "react";
import { Pencil, Plus, Power, X } from "lucide-react";
import type { FoodCategory, FoodListing } from "../types/secondserve";
import { formatRemainingTime } from "../utils/rescueEngine";
import { BLUEPRINT_LIMITS } from "../utils/validation";
import { FoodDietBadge } from "./FoodDietBadge";

interface DonorListingsViewProps {
  listings: FoodListing[];
  loading: boolean;
  onCreateNew: () => void;
  onUpdateListing: (
    listingId: string,
    updates: {
      foodName: string;
      description: string;
      category: FoodCategory;
      location: string;
      expiryTime: number;
      allergenStatus: "known" | "none-known" | "unknown";
      allergens: FoodListing["allergens"];
      allergenNotes: string;
      status: "active" | "closed";
    },
  ) => Promise<void>;
  onSeedSamples?: () => Promise<void>;
}

function toLocalInputValue(epochMs: number): string {
  const date = new Date(epochMs);
  const tzOffsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - tzOffsetMs).toISOString().slice(0, 16);
}

export const DonorListingsView: React.FC<DonorListingsViewProps> = ({
  listings,
  loading,
  onCreateNew,
  onUpdateListing,
  onSeedSamples,
}) => {
  const [editing, setEditing] = useState<FoodListing | null>(null);
  const [foodName, setFoodName] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [expiryLocal, setExpiryLocal] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openEdit = (listing: FoodListing) => {
    setEditing(listing);
    setFoodName(listing.foodName);
    setLocation(listing.location);
    setDescription(listing.description);
    setExpiryLocal(toLocalInputValue(listing.expiryTime));
    setError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const expiryMs = new Date(expiryLocal).getTime();
    if (foodName.trim().length < 2 || location.trim().length < 2 || Number.isNaN(expiryMs)) {
      setError("Provide a valid food name, location, and expiry time.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onUpdateListing(editing.listingId, {
        foodName: foodName.trim(),
        description: description.trim(),
        category: editing.category,
        location: location.trim(),
        expiryTime: expiryMs,
        allergenStatus: editing.allergenStatus,
        allergens: editing.allergens,
        allergenNotes: editing.allergenNotes,
        status: editing.status === "closed" ? "closed" : "active",
      });
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update listing.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleListingStatus = async (
    listing: FoodListing,
    nextStatus: "active" | "closed",
  ) => {
    setBusyId(listing.listingId);
    setError(null);
    try {
      await onUpdateListing(listing.listingId, {
        foodName: listing.foodName,
        description: listing.description,
        category: listing.category,
        location: listing.location,
        expiryTime: listing.expiryTime,
        allergenStatus: listing.allergenStatus,
        allergens: listing.allergens,
        allergenNotes: listing.allergenNotes,
        status: nextStatus,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Could not ${nextStatus === "closed" ? "close" : "reopen"} listing.`,
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSeed = async () => {
    if (!onSeedSamples) return;
    setSeeding(true);
    setError(null);
    try {
      await onSeedSamples();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create sample listings.");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">My Listings</h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">
            Monitor remaining portions, collected meals, and close batches anytime.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          New Surplus Listing
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 text-sm text-[var(--color-danger)] bg-[var(--color-danger-soft)] border border-red-200 rounded-lg"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-6 animate-pulse space-y-3">
          <div className="h-5 w-1/3 bg-[var(--color-surface-subtle)] rounded" />
          <div className="h-20 w-full bg-[var(--color-surface-subtle)] rounded" />
        </div>
      ) : listings.length === 0 ? (
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-10 text-center space-y-4">
          <h2 className="text-base font-semibold text-[var(--color-text)]">
            No surplus listings posted yet
          </h2>
          <p className="text-sm text-[var(--color-text-muted)] max-w-md mx-auto">
            Post your first batch of surplus food using natural-language AI extraction or manual entry.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onCreateNew}
              className="px-4 py-2.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg cursor-pointer"
            >
              Create First Listing
            </button>
            {onSeedSamples && (
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeed}
                className="px-4 py-2.5 text-xs font-medium text-[var(--color-text)] border border-[var(--color-border)] rounded-lg cursor-pointer hover:border-[var(--color-border-strong)]"
              >
                {seeding ? "Adding Samples..." : "Add 2 Sample Listings"}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Tablet & Mobile Card Grid (no cramped 7-column table squeeze) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:hidden">
            {listings.map((listing) => {
              const isExpired =
                listing.status === "expired" || listing.expiryTime <= Date.now();
              const displayStatus =
                listing.status === "closed"
                  ? "Closed"
                  : isExpired
                    ? "Expired"
                    : "Active";

              return (
                <article
                  key={listing.listingId}
                  className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-[var(--color-text)] truncate">
                        {listing.foodName}
                      </h2>
                      <p className="text-xs text-[var(--color-text-muted)] truncate mt-0.5">
                        {listing.location}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        displayStatus === "Active"
                          ? "text-[var(--color-primary)]"
                          : displayStatus === "Closed"
                            ? "text-[var(--color-text-muted)]"
                            : "text-[var(--color-danger)]"
                      }`}
                    >
                      {displayStatus}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <FoodDietBadge category={listing.category} />
                    <span className="font-mono-tabular text-[var(--color-text)] whitespace-nowrap">
                      {listing.availableQuantity}/{listing.totalQuantity} open · {listing.collectedCount} collected
                    </span>
                  </div>

                  <div className="pt-2.5 border-t border-[var(--color-border)] flex items-center justify-between gap-2">
                    <span className="text-xs text-[var(--color-text-muted)] whitespace-nowrap">
                      {isExpired ? "Expired" : formatRemainingTime(listing.expiryTime)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {!isExpired && (
                        <button
                          type="button"
                          onClick={() => openEdit(listing)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-[var(--color-border)] rounded-md cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" aria-hidden="true" />
                          Edit
                        </button>
                      )}
                      {listing.status === "active" && !isExpired && (
                        <button
                          type="button"
                          disabled={busyId === listing.listingId}
                          onClick={() => handleToggleListingStatus(listing, "closed")}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--color-danger)] border border-red-200 rounded-md cursor-pointer"
                        >
                          <Power className="w-3 h-3" aria-hidden="true" />
                          Close
                        </button>
                      )}
                      {listing.status === "closed" && !isExpired && listing.availableQuantity > 0 && (
                        <button
                          type="button"
                          disabled={busyId === listing.listingId}
                          onClick={() => handleToggleListingStatus(listing, "active")}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--color-primary)] border border-emerald-200 rounded-md cursor-pointer"
                        >
                          <Power className="w-3 h-3" aria-hidden="true" />
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop 7-Column Table */}
          <div className="hidden lg:block bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-xs font-semibold text-[var(--color-text-muted)]">
                <th className="py-3 px-4">Food Item</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4 text-right">Available</th>
                <th className="py-3 px-4 text-right">Collected</th>
                <th className="py-3 px-4">Deadline</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {listings.map((listing) => {
                const isExpired =
                  listing.status === "expired" || listing.expiryTime <= Date.now();
                const displayStatus =
                  listing.status === "closed"
                    ? "Closed"
                    : isExpired
                      ? "Expired"
                      : "Active";

                return (
                  <tr key={listing.listingId} className="hover:bg-[var(--color-canvas)]">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[var(--color-text)]">
                        {listing.foodName}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <FoodDietBadge category={listing.category} />
                        {listing.aiAssisted && (
                          <span className="text-xs text-[var(--color-text-muted)]">AI-assisted</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[var(--color-text-muted)]">
                      {listing.location}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold text-[var(--color-text)]">
                      {listing.availableQuantity} / {listing.totalQuantity}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-tabular text-[var(--color-primary)] font-semibold">
                      {listing.collectedCount}
                    </td>
                    <td className="py-3.5 px-4 text-xs tabular-nums text-[var(--color-text-muted)]">
                      {formatRemainingTime(listing.expiryTime)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      {displayStatus === "Active" ? (
                        <span className="text-[var(--color-primary)]">Active</span>
                      ) : displayStatus === "Expired" ? (
                        <span className="text-[var(--color-warning)]">Expired</span>
                      ) : (
                        <span className="text-[var(--color-text-muted)]">Closed</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {listing.status !== "expired" && (
                          <button
                            type="button"
                            onClick={() => openEdit(listing)}
                            aria-label={`Edit ${listing.foodName}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--color-text)] border border-[var(--color-border)] rounded-md cursor-pointer hover:border-[var(--color-border-strong)]"
                          >
                            <Pencil className="w-3 h-3" aria-hidden="true" />
                            Edit
                          </button>
                        )}
                        {listing.status === "active" && !isExpired && (
                          <button
                            type="button"
                            disabled={busyId === listing.listingId}
                            onClick={() => handleToggleListingStatus(listing, "closed")}
                            aria-label={`Close ${listing.foodName}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--color-danger)] border border-red-200 rounded-md cursor-pointer hover:bg-[var(--color-danger-soft)] disabled:opacity-50"
                          >
                            <Power className="w-3 h-3" aria-hidden="true" />
                            {busyId === listing.listingId ? "Closing..." : "Close"}
                          </button>
                        )}
                        {listing.status === "closed" &&
                          !isExpired &&
                          listing.availableQuantity > 0 && (
                            <button
                              type="button"
                              disabled={busyId === listing.listingId}
                              onClick={() => handleToggleListingStatus(listing, "active")}
                              aria-label={`Reopen ${listing.foodName}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--color-primary)] border border-emerald-200 rounded-md cursor-pointer hover:bg-[var(--color-primary-soft)] disabled:opacity-50"
                            >
                              <Power className="w-3 h-3" aria-hidden="true" />
                              {busyId === listing.listingId ? "Reopening..." : "Reopen"}
                            </button>
                          )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {/* Edit Listing Dialog */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-listing-title"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
              <h2 id="edit-listing-title" className="text-lg font-bold text-[var(--color-text)]">
                Edit Listing
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close edit dialog"
                className="p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label
                  htmlFor="edit-food-name"
                  className="block text-xs font-medium text-[var(--color-text)] mb-1"
                >
                  Food Name
                </label>
                <input
                  id="edit-food-name"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.FOOD_NAME_MAX}
                  value={foodName}
                  onChange={(e) => setFoodName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--color-border)] rounded-lg"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-location"
                  className="block text-xs font-medium text-[var(--color-text)] mb-1"
                >
                  Pickup Location
                </label>
                <input
                  id="edit-location"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.LOCATION_MAX}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--color-border)] rounded-lg"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-expiry"
                  className="block text-xs font-medium text-[var(--color-text)] mb-1"
                >
                  Pickup Deadline
                </label>
                <input
                  id="edit-expiry"
                  type="datetime-local"
                  required
                  value={expiryLocal}
                  onChange={(e) => setExpiryLocal(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-[var(--color-border)] rounded-lg"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-description"
                  className="block text-xs font-medium text-[var(--color-text)] mb-1"
                >
                  Description
                </label>
                <textarea
                  id="edit-description"
                  rows={2}
                  maxLength={BLUEPRINT_LIMITS.DESCRIPTION_MAX}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--color-border)] rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-xs font-medium text-[var(--color-text-muted)] border border-[var(--color-border)] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
