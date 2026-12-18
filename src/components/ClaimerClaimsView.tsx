import React, { useState } from "react";
import { Check, Copy, MapPin, XCircle } from "lucide-react";
import type { ClaimRecord } from "../types/secondserve";
import { formatRemainingTime } from "../utils/rescueEngine";
import { PickupQrCode } from "./PickupQrCode";
import { FoodDietBadge } from "./FoodDietBadge";

interface ClaimerClaimsViewProps {
  claims: ClaimRecord[];
  role: "claimer" | "ngo";
  loading: boolean;
  onCancelClaim: (claim: ClaimRecord) => Promise<void>;
  onCheckInClaim?: (claimId: string) => void;
  onTransferClaim?: (claimId: string, recipientName: string) => void;
  onRejectTempClaim?: (claimId: string, tempC: number) => void;
  onGoToFeed: () => void;
}

export const ClaimerClaimsView: React.FC<ClaimerClaimsViewProps> = ({
  claims,
  role,
  loading,
  onCancelClaim,
  onCheckInClaim,
  onTransferClaim,
  onRejectTempClaim,
  onGoToFeed,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [transferTarget, setTransferTarget] = useState<Record<string, string>>({});
  const [tempInput, setTempInput] = useState<Record<string, string>>({});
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
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)] mt-1">
                          <FoodDietBadge category={claim.category} />
                          <span>
                            {claim.quantity} portion{claim.quantity === 1 ? "" : "s"} ·{" "}
                            {formatRemainingTime(claim.expiryTime)}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[var(--color-primary)]">
                        Reserved
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 p-3.5 bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-lg">
                      <div className="flex items-center gap-3 min-w-0">
                        <PickupQrCode code={claim.pickupCode} size={76} />
                        <div className="min-w-0">
                          <p className="text-xs text-[var(--color-text-muted)] whitespace-nowrap">
                            Pickup ID &amp; QR
                          </p>
                          <p className="text-lg sm:text-xl font-bold font-mono-tabular tracking-wider text-[var(--color-text)] whitespace-nowrap">
                            {claim.pickupCode}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(claim.pickupCode, claim.claimId)}
                        aria-label={`Copy pickup code ${claim.pickupCode}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--color-text)] bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg cursor-pointer hover:border-[var(--color-border-strong)] shrink-0"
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

                    {claim.serviceGateNotes && (
                      <div className="p-2.5 text-xs bg-[var(--color-primary-soft)] border border-emerald-200 rounded-md text-[var(--color-primary)]">
                        <span className="font-semibold">Unlocked Gate Directions: </span>
                        {claim.serviceGateNotes}
                      </div>
                    )}

                    {/* 7-Min Check-In, Pass Transfer & NGO Temperature Check (FR-10) */}
                    <div className="pt-2 border-t border-[var(--color-border)] space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        {claim.checkedInAtMs ? (
                          <span className="font-semibold text-[var(--color-primary)]">
                            En route · 20-min arrival window active
                          </span>
                        ) : (
                          onCheckInClaim && (
                            <button
                              type="button"
                              onClick={() => onCheckInClaim(claim.claimId)}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded cursor-pointer"
                            >
                              Confirm &ldquo;I&apos;m on the way&rdquo; (7-min check-in)
                            </button>
                          )
                        )}
                        {claim.transferredTo && (
                          <span className="text-[var(--color-text-muted)]">
                            Assigned to: <strong className="text-[var(--color-text)]">{claim.transferredTo}</strong>
                          </span>
                        )}
                      </div>

                      {onTransferClaim && !claim.transferredTo && (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={transferTarget[claim.claimId] ?? ""}
                            onChange={(e) =>
                              setTransferTarget((prev) => ({
                                ...prev,
                                [claim.claimId]: e.target.value,
                              }))
                            }
                            placeholder={
                              role === "ngo"
                                ? "Reassign to NGO runner / backup van..."
                                : "Transfer pass once to a friend..."
                            }
                            className="flex-1 px-2.5 py-1 text-xs bg-[var(--color-canvas)] border border-[var(--color-border)] rounded"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const name = (transferTarget[claim.claimId] ?? "").trim();
                              if (name) {
                                onTransferClaim(claim.claimId, name);
                              }
                            }}
                            className="px-2.5 py-1 text-xs font-medium border border-[var(--color-border-strong)] rounded hover:bg-[var(--color-surface-subtle)] cursor-pointer"
                          >
                            {role === "ngo" ? "Reassign" : "Transfer"}
                          </button>
                        </div>
                      )}

                      {role === "ngo" && onRejectTempClaim && (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            value={tempInput[claim.claimId] ?? ""}
                            onChange={(e) =>
                              setTempInput((prev) => ({
                                ...prev,
                                [claim.claimId]: e.target.value,
                              }))
                            }
                            placeholder="Arrival temp (°C)"
                            className="w-32 px-2.5 py-1 text-xs font-mono-tabular bg-[var(--color-canvas)] border border-[var(--color-border)] rounded"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const temp = Number.parseFloat(tempInput[claim.claimId] ?? "");
                              if (!Number.isNaN(temp)) {
                                onRejectTempClaim(claim.claimId, temp);
                              }
                            }}
                            className="px-2.5 py-1 text-xs font-medium text-[var(--color-danger)] border border-red-200 rounded hover:bg-[var(--color-danger-soft)] cursor-pointer"
                          >
                            Reject Unsafe Temp
                          </button>
                        </div>
                      )}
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
                        <td className="py-3 px-4 font-mono-tabular text-xs text-[var(--color-text-muted)] whitespace-nowrap">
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
