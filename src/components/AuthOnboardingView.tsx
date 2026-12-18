import React, { useState } from "react";
import { ArrowRight, Building2, Check, LogOut, ShieldCheck, UserCheck } from "lucide-react";
import type { UserRole } from "../types/secondserve";
import { validateProfileInput } from "../utils/validation";

interface AuthOnboardingViewProps {
  mode: "signin" | "onboarding";
  initialDisplayName?: string;
  userEmail?: string | null;
  loading?: boolean;
  error?: string | null;
  onGoogleSignIn: () => void;
  onEnterSandbox: () => void;
  onCompleteOnboarding: (data: {
    displayName: string;
    organization: string;
    role: UserRole;
  }) => Promise<void>;
  onSignOut: () => void;
}

export const AuthOnboardingView: React.FC<AuthOnboardingViewProps> = ({
  mode,
  initialDisplayName = "",
  userEmail,
  loading = false,
  error = null,
  onGoogleSignIn,
  onEnterSandbox,
  onCompleteOnboarding,
  onSignOut,
}) => {
  const [role, setRole] = useState<UserRole>("claimer");
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [organization, setOrganization] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateProfileInput(displayName, organization);
    if (!check.valid) {
      setFormError(check.error ?? "Please enter valid details.");
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      await onCompleteOnboarding({
        displayName: displayName.trim(),
        organization: organization.trim(),
        role,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save your profile.");
    } finally {
      setSubmitting(false);
    }
  };

  if (mode === "onboarding") {
    return (
      <div className="min-h-screen bg-[var(--color-canvas)] flex flex-col justify-center py-12 px-4 sm:px-6">
        <div className="max-w-xl w-full mx-auto bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] pb-5">
            <div>
              <p className="text-xs font-medium text-[var(--color-primary)]">
                SecondServe Account Setup
              </p>
              <h1 className="text-2xl font-bold text-[var(--color-text)] mt-1">
                Choose your rescue role
              </h1>
              {userEmail && (
                <p className="text-sm text-[var(--color-text-muted)] mt-1">
                  Signed in as {userEmail}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] border border-[var(--color-border)] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Sign out
            </button>
          </div>

          <form onSubmit={handleOnboardingSubmit} className="space-y-5">
            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-[var(--color-text)]">
                How will you use SecondServe?
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole("claimer")}
                  aria-pressed={role === "claimer"}
                  className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                    role === "claimer"
                      ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)]"
                      : "border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border-strong)]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[var(--color-text)]">
                      Claimer
                    </span>
                    {role === "claimer" && (
                      <Check className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)] mt-1.5 leading-relaxed">
                    Student or NGO representative reserving surplus meals and collecting with a pickup code.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setRole("donor")}
                  aria-pressed={role === "donor"}
                  className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                    role === "donor"
                      ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)]"
                      : "border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border-strong)]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[var(--color-text)]">
                      Donor
                    </span>
                    {role === "donor" && (
                      <Check className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)] mt-1.5 leading-relaxed">
                    Canteen or event organiser posting surplus food and verifying pickup codes.
                  </p>
                </button>
              </div>
              <p className="text-xs text-[var(--color-text-muted)]">
                Your role determines your permissions and cannot be changed once your account is created.
              </p>
            </fieldset>

            <div>
              <label
                htmlFor="onboarding-name"
                className="block text-sm font-medium text-[var(--color-text)] mb-1.5"
              >
                Full Name
              </label>
              <input
                id="onboarding-name"
                type="text"
                required
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., Asha Rao"
                className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="onboarding-org"
                className="block text-sm font-medium text-[var(--color-text)] mb-1.5"
              >
                {role === "donor"
                  ? "Canteen or Event Name"
                  : "Organisation / Hostel / Department (Optional)"}
              </label>
              <input
                id="onboarding-org"
                type="text"
                maxLength={120}
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder={
                  role === "donor"
                    ? "e.g., Hall B Central Canteen"
                    : "e.g., Campus Relief NGO or Hostel 4"
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              />
            </div>

            {(formError || error) && (
              <div
                role="alert"
                className="p-3 text-sm text-[var(--color-danger)] bg-[var(--color-danger-soft)] border border-red-200 rounded-lg"
              >
                {formError || error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-60 rounded-lg cursor-pointer transition-colors"
            >
              {submitting ? "Creating Profile..." : "Continue to SecondServe"}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] flex flex-col">
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <span className="text-lg font-bold tracking-tight text-[var(--color-text)] font-display whitespace-nowrap shrink-0">
            SecondServe
          </span>
          <nav
            aria-label="Overview"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--color-text-muted)]"
          >
            <a href="#how-it-works" className="hover:text-[var(--color-text)] whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#safeguards" className="hover:text-[var(--color-text)] whitespace-nowrap shrink-0">
              Safeguards
            </a>
          </nav>
          <button
            type="button"
            onClick={onGoogleSignIn}
            disabled={loading}
            className="px-4 py-2 text-sm font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-60 rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? "Signing in..." : "Sign in with Google"}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <div className="space-y-4">
              <p className="text-sm font-semibold text-[var(--color-primary)]">
                Surplus Food Rescue Coordination
              </p>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[var(--color-text)] leading-[1.12]">
                Redirect surplus meals before they go to waste
              </h1>
              <p className="text-base sm:text-lg text-[var(--color-text-muted)] max-w-xl leading-relaxed">
                Canteens and event organisers publish verified surplus food in seconds. Students and NGOs browse live portions sorted by pickup deadline and collect with a unique pickup code.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 text-sm text-[var(--color-danger)] bg-[var(--color-danger-soft)] border border-red-200 rounded-lg max-w-xl"
              >
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-60 rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                {loading ? "Connecting to Google..." : "Continue with Google"}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onEnterSandbox}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-[var(--color-text)] bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                Explore Role Sandbox
              </button>
            </div>

            <p className="text-xs text-[var(--color-text-muted)]">
              Sign in with Google to use the live cloud database, or open the local Role Sandbox to test Donor and Claimer workflows immediately.
            </p>
          </div>

          <div
            id="how-it-works"
            className="lg:col-span-5 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-6 sm:p-7 flex flex-col justify-between space-y-6"
          >
            <div>
              <h2 className="text-base font-bold text-[var(--color-text)]">
                End-to-End Rescue Flow
              </h2>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">
                Designed for fast canteen handoffs and zero over-booking.
              </p>
            </div>

            <ol className="space-y-5 divide-y divide-[var(--color-border)]">
              <li className="pt-1 first:pt-0">
                <p className="text-sm font-semibold text-[var(--color-text)]">
                  01. Describe &amp; Confirm Surplus
                </p>
                <p className="text-xs text-[var(--color-text-muted)] mt-1 leading-relaxed">
                  Donors type a quick note like &ldquo;40 veg thalis at Hall B, good till 4 PM&rdquo;. AI extracts fields for review, with full manual entry always available.
                </p>
              </li>
              <li className="pt-4">
                <p className="text-sm font-semibold text-[var(--color-text)]">
                  02. Atomic Portion Reservation
                </p>
                <p className="text-xs text-[var(--color-text-muted)] mt-1 leading-relaxed">
                  Claimers filter by diet and allergens, reserve portions in a single atomic transaction, and receive a unique <span className="font-mono-tabular">SS-XXXXXX</span> pickup code.
                </p>
              </li>
              <li className="pt-4">
                <p className="text-sm font-semibold text-[var(--color-text)]">
                  03. Verified Collection &amp; Impact
                </p>
                <p className="text-xs text-[var(--color-text-muted)] mt-1 leading-relaxed">
                  Donors verify the pickup code at handoff. Only collected portions count toward rescued meals and top donor totals.
                </p>
              </li>
            </ol>
          </div>
        </div>

        <section
          id="safeguards"
          className="mt-14 pt-10 border-t border-[var(--color-border)] grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-[var(--color-text)]">
              <ShieldCheck className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
              <h3 className="text-sm font-semibold">Concurrency Protected</h3>
            </div>
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              Simultaneous reservations run inside atomic database transactions so remaining portions can never drop below zero.
            </p>
          </div>

          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-[var(--color-text)]">
              <UserCheck className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
              <h3 className="text-sm font-semibold">Donor-Confirmed Safety</h3>
            </div>
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              Every AI-assisted draft requires explicit donor review and allergen confirmation before going live.
            </p>
          </div>

          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-[var(--color-text)]">
              <Building2 className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
              <h3 className="text-sm font-semibold">Verified Impact Ledger</h3>
            </div>
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              Impact dashboards track actual collected portions verified at pickup rather than uncollected reservations.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
};
