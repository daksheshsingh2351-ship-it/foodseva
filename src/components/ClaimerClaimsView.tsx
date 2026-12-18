import React, { useState } from "react";
import { Check, Copy, MapPin, XCircle } from "lucide-react";
import type { ClaimRecord } from "../types/secondserve";
import { formatRemainingTime } from "../utils/rescueEngine";

interface ClaimerClaimsViewProps {
  claims: ClaimRecord[];
  loading: boolean;
  onCancelClaim: (claim: ClaimRecord) => Promise<void>;
  onGoToFeed: () => void;
}

export const ClaimerClaimsView: React.FC<ClaimerClaimsViewProps> = ({
  claims,
  loading,
  onCancelClaim,
  onGoToFeed,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeClaims = claims.filter((c) => c.status === "reserved");
  const pastClaims = claims.filter((c) => c.status !== "reserved");

  const handleCopy = async (code: string, claimId: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(claimId);
      setTimeout(() => setCopiedId((prev) => (prev === claimId ? null : prev)), 2000);
    } catch {
      // Clipboard API unavailable in restricted frames
    }
  };

  const handleCancel = async (claim: ClaimRecord) => {
    setError(null);
    setBusyId(claim.claimId);
    try {
      await onCancelClaim(claim);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel reservation.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">My Claims</h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">
            Present your pickup code to the donor when collecting reserved portions.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToFeed}
          className="px-4 py-2 text-xs font-semibold text-[var(--color-primary)] border border-[var(--color-primary)] rounded-lg cursor-pointer self-start sm:self-auto"
        >
          Browse Active Food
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
          <div className="h-16 w-full bg-[var(--color-surface-subtle)] rounded" />
        </div>
      ) : claims.length === 0 ? (
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-10 text-center space-y-3">
          <h2 className="text-base font-semibold text-[var(--color-text)]">
            No reservations yet
          </h2>
          <p className="text-sm text-[var(--color-text-muted)] max-w-md mx-auto">
            Reserve available surplus food from the Food Feed to receive a unique pickup code.
          </p>
          <button
            type="button"
            onClick={onGoToFeed}
            className="px-4 py-2.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg cursor-pointer"
          >
            Find Surplus Food
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-[var(--color-text)]">
              Active Reservations ({activeClaims.length})
            </h2>
            {activeClaims.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)] bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5">
                You have no active reservations awaiting pickup.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeClaims.map((claim) => (
                  <article
                    key={claim.claimId}
                    className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-[var(--color-text)]">
                          {claim.foodName}
                        </h3>
                        <p className="text-xs text-[var(--color-text-muted)] mt-1">
                          {claim.quantity} portion{claim.quantity === 1 ? "" : "s"} ·{" "}
                          {claim.category === "veg" ? "Vegetarian" : "Non-Vegetarian"} ·{" "}
                          {formatRemainingTime(claim.expiryTime)}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[var(--color-primary)]">
                        Reserved
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 p-3.5 bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-lg">
                      <div>
                        <p className="text-xs text-[var(--color-text-muted)]">Pickup Code</p>
                        <p className="text-xl font-bold font-mono-tabular tracking-wider text-[var(--color-text)]">
                          {claim.pickupCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(claim.pickupCode, claim.claimId)}
                        aria-label={`Copy pickup code ${claim.pickupCode}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--color-text)] bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg cursor-pointer hover:border-[var(--color-border-strong)]"
                      >
                        {copiedId === claim.claimId ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3 text-xs text-[var(--color-text-muted)] pt-1">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {claim.location}
                      </span>
                      <button
                        type="button"
                        disabled={busyId === claim.claimId}
                        onClick={() => handleCancel(claim)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-danger)] hover:underline cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        {busyId === claim.claimId ? "Cancelling..." : "Cancel"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {pastClaims.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-[var(--color-text)]">
                Past Reservations ({pastClaims.length})
              </h2>
              <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-xs font-semibold text-[var(--color-text-muted)]">
                      <th className="py-3 px-4">Food Item</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4 text-right">Portions</th>
                      <th className="py-3 px-4">Code</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {pastClaims.map((claim) => (
                      <tr key={claim.claimId} className="hover:bg-[var(--color-canvas)]">
                        <td className="py-3 px-4 font-medium text-[var(--color-text)]">
                          {claim.foodName}
                        </td>
                        <td className="py-3 px-4 text-[var(--color-text-muted)]">
                          {claim.location}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular">
                          {claim.quantity}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-xs text-[var(--color-text-muted)]">
                          {claim.pickupCode}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold">
                          {claim.status === "collected" ? (
                            <span className="text-[var(--color-primary)]">Collected</span>
                          ) : (
                            <span className="text-[var(--color-text-muted)]">Cancelled</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
