import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, Mic, MicOff, Wand2 } from "lucide-react";
import { extractListingFromMessage } from "../services/aiService";
import {
  ALLOWED_ALLERGENS,
  MUMBAI_NEIGHBORHOODS,
  type AllergenStatus,
  type AllergenTag,
  type ListingDraftInput,
  type PackagingFormat,
  type VenueMode,
} from "../types/secondserve";
import { BLUEPRINT_LIMITS, validateListingDraft } from "../utils/validation";
import {
  getSpeechRecognitionCtor,
  type SpeechRecognitionLike,
} from "../utils/voiceAgent";
import {
  parseListingLocally,
  TEN_SECOND_DISH_PRESETS,
  type DishPreset,
} from "../utils/offlineParser";

interface DonorCreateListingViewProps {
  defaultLocation?: string;
  voiceDraftMessage?: string | null;
  onConsumeVoiceDraft?: () => void;
  onPublish: (draft: ListingDraftInput, aiAssisted: boolean) => Promise<void>;
  onPublishedNavigate: () => void;
}

function getDefaultFutureLocalTime(hoursAhead: number = 3): string {
  const target = new Date(Date.now() + hoursAhead * 60 * 60 * 1000);
  const tzOffsetMs = target.getTimezoneOffset() * 60_000;
  return new Date(target.getTime() - tzOffsetMs).toISOString().slice(0, 16);
}

const INITIAL_DRAFT: ListingDraftInput = {
  foodName: "",
  description: "",
  quantity: "",
  category: "",
  venueMode: "open",
  packaging: "pre_packed",
  neighborhood: "Kandivali West",
  location: "",
  serviceGateNotes: "",
  expiryTimeLocal: "",
  allergenStatus: "unknown",
  allergens: [],
  allergenNotes: "",
  donorConfirmed: false,
};

export const DonorCreateListingView: React.FC<DonorCreateListingViewProps> = ({
  defaultLocation = "",
  voiceDraftMessage = null,
  onConsumeVoiceDraft,
  onPublish,
  onPublishedNavigate,
}) => {
  const [rawMessage, setRawMessage] = useState("");
  const [dictating, setDictating] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [aiAssisted, setAiAssisted] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);

  const [draft, setDraft] = useState<ListingDraftInput>({
    ...INITIAL_DRAFT,
    location: defaultLocation,
    expiryTimeLocal: getDefaultFutureLocalTime(3),
  });

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof ListingDraftInput | "general", string>>
  >({});
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (voiceDraftMessage && voiceDraftMessage.trim()) {
      setRawMessage(voiceDraftMessage.trim());
      onConsumeVoiceDraft?.();
    }
  }, [voiceDraftMessage, onConsumeVoiceDraft]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const toggleVoiceDictation = () => {
    if (dictating) {
      recognitionRef.current?.stop();
      setDictating(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setAiError("Browser voice dictation is unavailable here. Type your surplus note above.");
      return;
    }

    setAiError(null);
    try {
      const recognition = new Ctor();
      recognition.lang = "en-IN";
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.onresult = (event) => {
        let spoken = "";
        for (let i = 0; i < event.results.length; i++) {
          spoken += event.results[i]?.[0]?.transcript ?? "";
        }
        setRawMessage(spoken.trimStart());
      };
      recognition.onerror = () => {
        setDictating(false);
      };
      recognition.onend = () => {
        setDictating(false);
      };
      recognitionRef.current = recognition;
      recognition.start();
      setDictating(true);
    } catch {
      setDictating(false);
      setAiError("Could not access microphone for voice dictation.");
    }
  };

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rawMessage.trim().length < 3) {
      setAiError("Enter a short surplus description first (at least 3 characters).");
      return;
    }

    setAiError(null);
    setAiNotice(null);
    setExtracting(true);

    const applyExtracted = (extracted: NonNullable<Awaited<ReturnType<typeof extractListingFromMessage>>["draft"]>, noticeMsg: string) => {
      setDraft((prev) => ({
        foodName: extracted.foodName || prev.foodName,
        description:
          extracted.description ||
          rawMessage.trim().slice(0, BLUEPRINT_LIMITS.DESCRIPTION_MAX),
        quantity: extracted.quantity ?? prev.quantity,
        category: extracted.category ?? prev.category,
        location: extracted.location || prev.location || defaultLocation,
        expiryTimeLocal:
          extracted.expiryTimeLocal || prev.expiryTimeLocal || getDefaultFutureLocalTime(3),
        allergenStatus: extracted.allergenStatus,
        allergens: extracted.allergens,
        allergenNotes: extracted.allergenNotes,
        donorConfirmed: false,
      }));
      setAiAssisted(true);
      setAiNotice(noticeMsg);
      setFieldErrors({});
      setShowReviewForm(true);
    };

    if (simulateOffline) {
      const localDraft = parseListingLocally(rawMessage.trim());
      setExtracting(false);
      applyExtracted(localDraft, localDraft.confidenceNotes);
      return;
    }

    const res = await extractListingFromMessage(rawMessage.trim());
    setExtracting(false);

    if (!res.ok || !res.draft) {
      const localDraft = parseListingLocally(rawMessage.trim());
      applyExtracted(
        localDraft,
        "Smart AI extraction was unavailable — Zero-Fail Offline Backup filled the form automatically. Review and confirm below.",
      );
      return;
    }

    const extracted = res.draft;
    applyExtracted(
      extracted,
      extracted.confidenceNotes ||
        "Fields were pre-filled from your description. Review every field and confirm accuracy before publishing.",
    );
  };

  const applyPreset = (preset: DishPreset) => {
    setAiError(null);
    setAiNotice(`Loaded 10-second preset: ${preset.label}. Confirm freshness & location below.`);
    setAiAssisted(false);
    setDraft((prev) => ({
      ...prev,
      foodName: preset.foodName,
      description: preset.description,
      quantity: preset.defaultQuantity,
      category: preset.category,
      venueMode: preset.venueMode,
      packaging: preset.packaging,
      location: prev.location || defaultLocation || "Main Canteen Counter",
      expiryTimeLocal: getDefaultFutureLocalTime(3),
      allergenStatus: preset.allergens.length > 0 ? "known" : "unknown",
      allergens: preset.allergens,
      allergenNotes: preset.allergenNotes,
      donorConfirmed: false,
    }));
    setFieldErrors({});
    setShowReviewForm(true);
  };

  const handleOpenManual = () => {
    setAiError(null);
    setAiNotice(null);
    setAiAssisted(false);
    setShowReviewForm(true);
  };

  const toggleAllergen = (tag: AllergenTag) => {
    setDraft((prev) => {
      const exists = prev.allergens.includes(tag);
      const next = exists
        ? prev.allergens.filter((t) => t !== tag)
        : [...prev.allergens, tag];
      return {
        ...prev,
        allergenStatus: next.length > 0 ? "known" : prev.allergenStatus,
        allergens: next,
      };
    });
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateListingDraft(draft);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setPublishing(true);
    try {
      await onPublish(draft, aiAssisted);
      setRawMessage("");
      setDraft({
        ...INITIAL_DRAFT,
        location: defaultLocation,
        expiryTimeLocal: getDefaultFutureLocalTime(3),
      });
      setShowReviewForm(false);
      onPublishedNavigate();
    } catch (err) {
      setFieldErrors({
        general: err instanceof Error ? err.message : "Could not publish listing.",
      });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-text)]">
          Post Surplus Food
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-1">
          Describe what is available in plain language to extract structured details, or enter fields manually.
        </p>
      </div>

      {/* 10-Second Menu Presets (SRS 3.2) */}
      <section className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[var(--color-text)]">
              10-Second Mumbai Kitchen Presets
            </h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              One tap fills dish, tray count, packaging, and chef-verified allergens.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[var(--color-text-muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={simulateOffline}
              onChange={(e) => setSimulateOffline(e.target.checked)}
              className="rounded border-[var(--color-border)] text-[var(--color-primary)]"
            />
            Test Offline Backup Parser
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          {TEN_SECOND_DISH_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className="px-3 py-1.5 text-xs font-medium text-[var(--color-text)] bg-[var(--color-canvas)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)] border border-[var(--color-border)] hover:border-emerald-200 rounded-lg cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </section>

      {/* Step 1: Natural Language Input */}
      <section className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 sm:p-6 space-y-4">
        <form onSubmit={handleExtract} className="space-y-4">
          <div>
            <label
              htmlFor="donor-nl-input"
              className="block text-sm font-semibold text-[var(--color-text)] mb-1.5"
            >
              Surplus Food Message
            </label>
            <textarea
              id="donor-nl-input"
              rows={3}
              maxLength={1000}
              value={rawMessage}
              onChange={(e) => setRawMessage(e.target.value)}
              placeholder="Example: 40 veg thalis with paneer and wheat roti at Hall B, good till 8 PM today."
              className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                disabled={extracting}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-60 rounded-lg cursor-pointer transition-colors whitespace-nowrap"
              >
                <Wand2 className="w-4 h-4" aria-hidden="true" />
                {extracting ? "Extracting Details..." : "Extract Details with AI"}
              </button>

              <button
                type="button"
                onClick={toggleVoiceDictation}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg cursor-pointer transition-colors whitespace-nowrap border ${
                  dictating
                    ? "text-white bg-[var(--color-danger)] border-[var(--color-danger)] animate-pulse"
                    : "text-[var(--color-primary)] bg-[var(--color-primary-soft)] border-emerald-200 hover:bg-emerald-100"
                }`}
              >
                {dictating ? (
                  <MicOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Mic className="w-4 h-4" aria-hidden="true" />
                )}
                {dictating ? "Stop Listening" : "Speak Surplus"}
              </button>

              <button
                type="button"
                onClick={handleOpenManual}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-[var(--color-text)] bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] rounded-lg cursor-pointer transition-colors whitespace-nowrap"
              >
                <FileText className="w-4 h-4" aria-hidden="true" />
                Enter Manually
              </button>
            </div>

            <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
              {rawMessage.length}/1000
            </span>
          </div>
        </form>

        {aiError && (
          <div
            role="alert"
            className="p-3.5 text-sm text-[var(--color-warning)] bg-[var(--color-warning-soft)] border border-amber-200 rounded-lg flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{aiError}</span>
          </div>
        )}

        {aiNotice && (
          <div className="p-3.5 text-sm text-[var(--color-primary)] bg-[var(--color-primary-soft)] border border-emerald-200 rounded-lg flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{aiNotice}</span>
          </div>
        )}
      </section>

      {/* Step 2: Structured Review & Confirmation Form */}
      {showReviewForm && (
        <section className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 sm:p-6 space-y-5">
          <div className="border-b border-[var(--color-border)] pb-4">
            <h2 className="text-base font-bold text-[var(--color-text)]">
              {aiAssisted ? "Review Extracted Listing Details" : "Listing Details"}
            </h2>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">
              Verify food name, portion count, pickup location, deadline, and allergen disclosure before publishing.
            </p>
          </div>

          <form onSubmit={handlePublish} noValidate className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="listing-food-name"
                  className="block text-sm font-medium text-[var(--color-text)] mb-1"
                >
                  Food Name
                </label>
                <input
                  id="listing-food-name"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.FOOD_NAME_MAX}
                  value={draft.foodName}
                  onChange={(e) => setDraft({ ...draft, foodName: e.target.value })}
                  placeholder="e.g., Veg Thali Combos"
                  className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
                {fieldErrors.foodName && (
                  <p className="text-xs text-[var(--color-danger)] mt-1">
                    {fieldErrors.foodName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="listing-quantity"
                  className="block text-sm font-medium text-[var(--color-text)] mb-1"
                >
                  Available Portions
                </label>
                <input
                  id="listing-quantity"
                  type="number"
                  min={1}
                  max={BLUEPRINT_LIMITS.QUANTITY_MAX}
                  required
                  value={draft.quantity}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      quantity: e.target.value === "" ? "" : Number(e.target.value),
                    })
                  }
                  placeholder="e.g., 40"
                  className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
                {fieldErrors.quantity && (
                  <p className="text-xs text-[var(--color-danger)] mt-1">
                    {fieldErrors.quantity}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="listing-category"
                  className="block text-sm font-medium text-[var(--color-text)] mb-1"
                >
                  Food Category
                </label>
                <select
                  id="listing-category"
                  required
                  value={draft.category}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      category: e.target.value as "" | "veg" | "non-veg",
                    })
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                >
                  <option value="">Select category...</option>
                  <option value="veg">Vegetarian</option>
                  <option value="non-veg">Non-Vegetarian</option>
                </select>
                {fieldErrors.category && (
                  <p className="text-xs text-[var(--color-danger)] mt-1">
                    {fieldErrors.category}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="listing-location"
                  className="block text-sm font-medium text-[var(--color-text)] mb-1"
                >
                  Pickup Location
                </label>
                <input
                  id="listing-location"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.LOCATION_MAX}
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                  placeholder="e.g., Hall B Ground Floor Counter"
                  className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
                {fieldErrors.location && (
                  <p className="text-xs text-[var(--color-danger)] mt-1">
                    {fieldErrors.location}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="listing-expiry"
                  className="block text-sm font-medium text-[var(--color-text)] mb-1"
                >
                  Pickup Deadline (Expiry)
                </label>
                <input
                  id="listing-expiry"
                  type="datetime-local"
                  required
                  value={draft.expiryTimeLocal}
                  onChange={(e) =>
                    setDraft({ ...draft, expiryTimeLocal: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
                {fieldErrors.expiryTimeLocal && (
                  <p className="text-xs text-[var(--color-danger)] mt-1">
                    {fieldErrors.expiryTimeLocal}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="listing-venue-mode"
                  className="block text-sm font-medium text-[var(--color-text)] mb-1"
                >
                  Distribution Channel
                </label>
                <select
                  id="listing-venue-mode"
                  value={draft.venueMode ?? "open"}
                  onChange={(e) =>
                    setDraft({ ...draft, venueMode: e.target.value as VenueMode })
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)]"
                >
                  <option value="open">Open Community (1–4 portions)</option>
                  <option value="enterprise_bulk">Enterprise Bulk (NGOs Only)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="listing-packaging"
                  className="block text-sm font-medium text-[var(--color-text)] mb-1"
                >
                  Packaging Format
                </label>
                <select
                  id="listing-packaging"
                  value={draft.packaging ?? "pre_packed"}
                  onChange={(e) =>
                    setDraft({ ...draft, packaging: e.target.value as PackagingFormat })
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)]"
                >
                  <option value="pre_packed">Pre-Packed Containers</option>
                  <option value="byo_dabba">Bring Your Own Container (Dabba)</option>
                  <option value="bulk_vessels">Bulk NGO Vessels / Trays</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="listing-neighborhood"
                  className="block text-sm font-medium text-[var(--color-text)] mb-1"
                >
                  Mumbai Neighborhood
                </label>
                <select
                  id="listing-neighborhood"
                  value={draft.neighborhood ?? MUMBAI_NEIGHBORHOODS[0]}
                  onChange={(e) =>
                    setDraft({ ...draft, neighborhood: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)]"
                >
                  {MUMBAI_NEIGHBORHOODS.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="listing-gate-notes"
                  className="block text-sm font-medium text-[var(--color-text)] mb-1"
                >
                  Private Service-Gate Notes (Unlocked after booking)
                </label>
                <input
                  id="listing-gate-notes"
                  type="text"
                  maxLength={200}
                  value={draft.serviceGateNotes ?? ""}
                  onChange={(e) =>
                    setDraft({ ...draft, serviceGateNotes: e.target.value })
                  }
                  placeholder="e.g., Gate 4 Loading Bay, ask guard for Kitchen Supervisor"
                  className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)]"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="listing-description"
                  className="block text-sm font-medium text-[var(--color-text)] mb-1"
                >
                  Description &amp; Packaging Notes (Optional)
                </label>
                <textarea
                  id="listing-description"
                  rows={2}
                  maxLength={BLUEPRINT_LIMITS.DESCRIPTION_MAX}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder="e.g., Freshly packed in foil containers; bring reusable bags if claiming > 5 portions."
                  className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
              </div>
            </div>

            {/* Allergen Disclosure Section (FR-14) */}
            <fieldset className="p-4 bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-lg space-y-3">
              <legend className="text-sm font-semibold text-[var(--color-text)] px-1">
                Allergen Disclosure
              </legend>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { value: "known", label: "Contains known allergens" },
                    { value: "none-known", label: "No known allergens" },
                    { value: "unknown", label: "Unknown / verify at pickup" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        allergenStatus: opt.value as AllergenStatus,
                        allergens: opt.value === "known" ? prev.allergens : [],
                      }))
                    }
                    aria-pressed={draft.allergenStatus === opt.value}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border text-left cursor-pointer transition-colors ${
                      draft.allergenStatus === opt.value
                        ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                        : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {draft.allergenStatus === "unknown" && (
                <p className="text-xs text-[var(--color-warning)]">
                  Unknown allergen status is displayed to claimers as a safety caution and is never treated as allergen-free.
                </p>
              )}

              {draft.allergenStatus === "known" && (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-medium text-[var(--color-text-muted)]">
                    Select all applicable allergens:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {ALLOWED_ALLERGENS.map((tag) => {
                      const active = draft.allergens.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleAllergen(tag)}
                          aria-pressed={active}
                          className={`px-2.5 py-1.5 text-xs font-medium rounded-md border capitalize cursor-pointer ${
                            active
                              ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                              : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)]"
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                  {fieldErrors.allergens && (
                    <p className="text-xs text-[var(--color-danger)]">
                      {fieldErrors.allergens}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="listing-allergen-notes"
                  className="block text-xs font-medium text-[var(--color-text-muted)] mb-1"
                >
                  Allergen Details (Optional)
                </label>
                <input
                  id="listing-allergen-notes"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.ALLERGEN_NOTES_MAX}
                  value={draft.allergenNotes}
                  onChange={(e) => setDraft({ ...draft, allergenNotes: e.target.value })}
                  placeholder="e.g., Paneer curry contains dairy; rotis made with wheat."
                  className="w-full px-3 py-2 text-xs bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
              </div>
            </fieldset>

            {/* Mandatory Donor Confirmation (FR-11, FR-12) */}
            <div className="space-y-2">
              <label className="flex items-start gap-2.5 text-sm text-[var(--color-text)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={draft.donorConfirmed}
                  onChange={(e) =>
                    setDraft({ ...draft, donorConfirmed: e.target.checked })
                  }
                  className="mt-0.5 w-4 h-4 accent-[var(--color-primary)] rounded cursor-pointer shrink-0"
                />
                <span>
                  I confirm that the food details, portion quantity, pickup location, expiry time, and allergen disclosure above are accurate for claimers.
                </span>
              </label>
              {fieldErrors.donorConfirmed && (
                <p className="text-xs text-[var(--color-danger)]">
                  {fieldErrors.donorConfirmed}
                </p>
              )}
            </div>

            {fieldErrors.general && (
              <div
                role="alert"
                className="p-3 text-sm text-[var(--color-danger)] bg-[var(--color-danger-soft)] border border-red-200 rounded-lg"
              >
                {fieldErrors.general}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--color-border)]">
              <button
                type="button"
                onClick={() => setShowReviewForm(false)}
                className="px-4 py-2.5 text-xs font-medium text-[var(--color-text-muted)] border border-[var(--color-border)] rounded-lg cursor-pointer"
              >
                Collapse Form
              </button>
              <button
                type="submit"
                disabled={publishing}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-60 rounded-lg cursor-pointer transition-colors"
              >
                {publishing ? "Publishing..." : "Publish Listing"}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
};
