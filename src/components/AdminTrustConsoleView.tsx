import React, { useState } from "react";
import { Ban, CheckCircle2, ShieldAlert, ShieldCheck } from "lucide-react";
import type { FoodListing, UserProfile } from "../types/secondserve";

interface AdminTrustConsoleViewProps {
  users: UserProfile[];
  listings: FoodListing[];
  loading: boolean;
  onApproveOrg: (uid: string, approved: boolean) => Promise<void>;
  onSuspendUser: (uid: string, suspended: boolean) => Promise<void>;
}

export const AdminTrustConsoleView: React.FC<AdminTrustConsoleViewProps> = ({
  users,
  listings,
  loading,
  onApproveOrg,
  onSuspendUser,
}) => {
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ngosAndDonors = users.filter((u) => u.role === "ngo" || u.role === "donor");

  const handleAction = async (uid: string, fn: () => Promise<void>) => {
    setBusyUid(uid);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update account status.");
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-text)]">
          Platform Trust Admin Console
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-1">
          Verify NGO Darpan IDs, approve hotel/canteen bulk accounts, and enforce anti-reselling suspensions.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 text-sm text-[var(--color-danger)] bg-[var(--color-danger-soft)] border border-red-200 rounded-lg"
        >
          {error}
        </div>
      )}

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">Registered Accounts</p>
          <p className="text-3xl font-bold font-mono-tabular text-[var(--color-text)] mt-1">
            {users.length}
          </p>
        </div>
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">NGOs &amp; Donors Pending</p>
          <p className="text-3xl font-bold font-mono-tabular text-[var(--color-warning)] mt-1">
            {ngosAndDonors.filter((u) => !u.verifiedOrg).length}
          </p>
        </div>
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">Live Active Batches</p>
          <p className="text-3xl font-bold font-mono-tabular text-[var(--color-primary)] mt-1">
            {listings.filter((l) => l.status === "active").length}
          </p>
        </div>
      </section>

      <section className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl overflow-x-auto">
        <div className="px-5 py-4 border-b border-[var(--color-border)] flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--color-text)]">
            Organization KYC &amp; Account Governance
          </h2>
          <span className="text-xs text-[var(--color-text-muted)]">
            {users.length} accounts
          </span>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-[var(--color-text-muted)]">Loading governance queue...</div>
        ) : users.length === 0 ? (
          <div className="p-6 text-sm text-[var(--color-text-muted)]">
            No user records available yet.
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-xs font-semibold text-[var(--color-text-muted)]">
                <th className="py-3 px-4">Name / Org</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Darpan / ID</th>
                <th className="py-3 px-4">Trust Status</th>
                <th className="py-3 px-4 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {users.map((u) => (
                <tr key={u.uid} className="hover:bg-[var(--color-canvas)]">
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-[var(--color-text)]">{u.displayName}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {u.organization || "Individual"}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 uppercase text-xs font-semibold text-[var(--color-text-muted)]">
                    {u.role}
                  </td>
                  <td className="py-3.5 px-4 font-mono-tabular text-xs text-[var(--color-text-muted)]">
                    {u.darpanId || "—"}
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    {u.suspended ? (
                      <span className="inline-flex items-center gap-1 text-[var(--color-danger)] font-semibold">
                        <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                        Suspended
                      </span>
                    ) : u.verifiedOrg ? (
                      <span className="inline-flex items-center gap-1 text-[var(--color-primary)] font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        Verified
                      </span>
                    ) : (
                      <span className="text-[var(--color-warning)] font-medium">Pending Review</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      {(u.role === "ngo" || u.role === "donor") && (
                        <button
                          type="button"
                          disabled={busyUid === u.uid}
                          onClick={() =>
                            handleAction(u.uid, () => onApproveOrg(u.uid, !u.verifiedOrg))
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--color-primary)] border border-emerald-200 rounded-md hover:bg-[var(--color-primary-soft)] cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          {u.verifiedOrg ? "Revoke KYC" : "Approve KYC"}
                        </button>
                      )}
                      {u.role !== "admin" && (
                        <button
                          type="button"
                          disabled={busyUid === u.uid}
                          onClick={() =>
                            handleAction(u.uid, () => onSuspendUser(u.uid, !u.suspended))
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--color-danger)] border border-red-200 rounded-md hover:bg-[var(--color-danger-soft)] cursor-pointer disabled:opacity-50"
                        >
                          <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                          {u.suspended ? "Unsuspend" : "Suspend"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
};
