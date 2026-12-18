import React, { useState } from "react";
import { AlertCircle, CheckCircle2, KeyRound } from "lucide-react";
import type { ClaimRecord } from "../types/secondserve";
import { normalizePickupCode } from "../utils/validation";

interface DonorVerifyPickupViewProps {
  donorClaims: ClaimRecord[];
  loading: boolean;
  onVerifyCode: (rawCode: string) => Promise<ClaimRecord>;
}

export const DonorVerifyPickupView: React.FC<DonorVerifyPickupViewProps> = ({
  donorClaims,
  loading,
  onVerifyCode,
}) => {
  const [codeInput, setCodeInput] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifiedClaim, setVerifiedClaim] = useState<ClaimRecord | null>(null);

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizePickupCode(codeInput);
    if (!cleaned) {
      setVerifyError("Enter a pickup code from the claimer.");
      return;
    }

    setVerifyError(null);
    setVerifiedClaim(null);
    setVerifying(true);
    try {
      const claim = await onVerifyCode(cleaned);
      setVerifiedClaim(claim);
      setCodeInput("");
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setVerifying(false);
    }
  };

  const pendingCount = donorClaims.filter((c) => c.status === "reserved").length;
  const collectedCount = donorClaims.filter((c) => c.status === "collected").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-text)]">
          Verify Pickup Code
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-1">
          Enter the claimer&apos;s <span className="font-mono-tabular">SS-XXXXXX</span> code to mark portions as collected.
        </p>
      </div>

      {/* Verification Box */}
      <section className="max-w-xl bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 sm:p-6 space-y-4">
        <form onSubmit={handleVerifySubmit} className="space-y-4">
          <div>
            <label
              htmlFor="pickup-code-input"
              className="block text-sm font-semibold text-[var(--color-text)] mb-1.5"
            >
              Claimer Pickup Code
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <KeyRound
                  className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="pickup-code-input"
                  type="text"
                  maxLength={12}
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="SS-4M8K2P"
                  className="w-full pl-10 pr-3.5 py-2.5 text-base font-mono-tabular uppercase tracking-wider bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
              </div>
              <button
                type="submit"
                disabled={verifying}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-60 rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                {verifying ? "Verifying..." : "Verify Collection"}
              </button>
            </div>
          </div>
        </form>

        {verifyError && (
          <div
            role="alert"
            className="p-3.5 text-sm text-[var(--color-danger)] bg-[var(--color-danger-soft)] border border-red-200 rounded-lg flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{verifyError}</span>
          </div>
        )}

        {verifiedClaim && (
          <div
            role="status"
            className="p-4 text-sm text-[var(--color-primary)] bg-[var(--color-primary-soft)] border border-emerald-200 rounded-lg flex items-start gap-3"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">
                Collection verified ({verifiedClaim.pickupCode})
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                {verifiedClaim.quantity} portion{verifiedClaim.quantity === 1 ? "" : "s"} of{" "}
                <span className="font-medium text-[var(--color-text)]">
                  {verifiedClaim.foodName}
                </span>{" "}
                handed off to {verifiedClaim.claimerName}.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Donor Reservations Log */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--color-text)]">
            Reservations for Your Listings
          </h2>
          <p className="text-xs text-[var(--color-text-muted)] tabular-nums">
            {pendingCount} awaiting pickup · {collectedCount} collected
          </p>
        </div>

        {loading ? (
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-6 animate-pulse space-y-3">
            <div className="h-5 w-1/3 bg-[var(--color-surface-subtle)] rounded" />
            <div className="h-16 w-full bg-[var(--color-surface-subtle)] rounded" />
          </div>
        ) : donorClaims.length === 0 ? (
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-8 text-center text-sm text-[var(--color-text-muted)]">
            No reservations have been placed on your listings yet.
          </div>
        ) : (
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-xs font-semibold text-[var(--color-text-muted)]">
                  <th className="py-3 px-4">Food Item</th>
                  <th className="py-3 px-4">Claimer</th>
                  <th className="py-3 px-4 text-right">Portions</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Reserved At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {donorClaims.map((claim) => (
                  <tr key={claim.claimId} className="hover:bg-[var(--color-canvas)]">
                    <td className="py-3 px-4 font-medium text-[var(--color-text)]">
                      {claim.foodName}
                    </td>
                    <td className="py-3 px-4 text-[var(--color-text-muted)]">
                      {claim.claimerName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular">
                      {claim.quantity}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      {claim.status === "collected" ? (
                        <span className="text-[var(--color-primary)]">Collected</span>
                      ) : claim.status === "reserved" ? (
                        <span className="text-[var(--color-warning)]">Awaiting Pickup</span>
                      ) : (
                        <span className="text-[var(--color-text-muted)]">Cancelled</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-muted)] tabular-nums">
                      {new Date(claim.createdAtMs).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
