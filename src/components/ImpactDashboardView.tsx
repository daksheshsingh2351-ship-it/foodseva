import React, { useMemo } from "react";
import type { DonorStat, FoodListing } from "../types/secondserve";
import { computeImpactSummary } from "../utils/rescueEngine";

interface ImpactDashboardViewProps {
  donorStats: DonorStat[];
  listings: FoodListing[];
  loading: boolean;
}

export const ImpactDashboardView: React.FC<ImpactDashboardViewProps> = ({
  donorStats,
  listings,
  loading,
}) => {
  const summary = useMemo(
    () => computeImpactSummary(donorStats, listings),
    [donorStats, listings],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-text)]">
          Rescue Impact Dashboard
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-1">
          Counts reflect verified meal collections confirmed at pickup, excluding uncollected or cancelled reservations.
        </p>
      </div>

      {/* KPI Strip (Meals + Weight Saved + CO2 Prevented + Live Batches) */}
      <section
        aria-label="Verified rescue metrics"
        className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4"
      >
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">
            Meals Rescued (Collected)
          </p>
          <p
            data-testid="impact-meals-collected"
            className="text-3xl font-bold font-mono-tabular text-[var(--color-primary)]"
          >
            {summary.mealsCollected}
          </p>
        </div>

        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">
            Food Weight Saved
          </p>
          <p className="text-3xl font-bold font-mono-tabular text-[var(--color-text)]">
            {(summary.mealsCollected * 0.42).toFixed(1)} kg
          </p>
        </div>

        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">
            CO2 Emissions Prevented
          </p>
          <p className="text-3xl font-bold font-mono-tabular text-[var(--color-primary)]">
            {(summary.mealsCollected * 1.05).toFixed(1)} kg
          </p>
        </div>

        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">
            Verified Pickups
          </p>
          <p className="text-3xl font-bold font-mono-tabular text-[var(--color-text)]">
            {summary.verifiedCollectionsCount}
          </p>
        </div>

        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">
            Active Surplus Batches
          </p>
          <p className="text-3xl font-bold font-mono-tabular text-[var(--color-text)]">
            {summary.activeListingsCount}
          </p>
        </div>

        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">
            Portions Open Now
          </p>
          <p className="text-3xl font-bold font-mono-tabular text-[var(--color-text)]">
            {summary.portionsAvailableNow}
          </p>
        </div>
      </section>

      {/* Top Donors Leaderboard */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--color-text)]">
            Top Donors by Verified Meals Rescued
          </h2>
          <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
            {summary.topDonors.length} contributing donor
            {summary.topDonors.length === 1 ? "" : "s"}
          </span>
        </div>

        {loading ? (
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-6 animate-pulse space-y-3">
            <div className="h-5 w-1/3 bg-[var(--color-surface-subtle)] rounded" />
            <div className="h-24 w-full bg-[var(--color-surface-subtle)] rounded" />
          </div>
        ) : summary.topDonors.length === 0 ? (
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-8 text-center text-sm text-[var(--color-text-muted)]">
            No collections have been verified yet. Donors appear here once a claimer&apos;s pickup code is verified at handoff.
          </div>
        ) : (
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-xs font-semibold text-[var(--color-text-muted)]">
                  <th className="py-3 px-4 w-16">Rank</th>
                  <th className="py-3 px-4">Donor</th>
                  <th className="py-3 px-4">Organisation / Venue</th>
                  <th className="py-3 px-4 text-right">Verified Pickups</th>
                  <th className="py-3 px-4 text-right">Meals Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {summary.topDonors.map((donor, idx) => (
                  <tr key={donor.donorId} className="hover:bg-[var(--color-canvas)]">
                    <td className="py-3.5 px-4 font-mono-tabular font-semibold text-[var(--color-text-muted)]">
                      {String(idx + 1).padStart(2, "0")}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[var(--color-text)]">
                      {donor.donorName}
                    </td>
                    <td className="py-3.5 px-4 text-[var(--color-text-muted)]">
                      {donor.donorOrganization || "—"}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-tabular text-[var(--color-text-muted)]">
                      {donor.collectionsCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-tabular font-bold text-[var(--color-primary)]">
                      {donor.mealsCollected}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Free Kitchen Surplus Insights (SRS 3.5 / FR-12) */}
      <section className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 space-y-3">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text)]">
            Free Kitchen Surplus Insights
          </h2>
          <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
            Tracks most frequently overproduced dishes so kitchens can calibrate prep quantities over time.
          </p>
        </div>
        {listings.length === 0 ? (
          <p className="text-xs text-[var(--color-text-muted)]">
            Surplus pattern insights appear as batches are logged across Mumbai venues.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {listings.slice(0, 6).map((item) => (
              <div
                key={item.listingId}
                className="p-3.5 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-border)] space-y-1"
              >
                <p className="text-xs font-semibold text-[var(--color-text)] truncate">
                  {item.foodName}
                </p>
                <p className="text-[11px] text-[var(--color-text-muted)] truncate">
                  {item.donorOrganization || item.donorName}
                </p>
                <p className="text-[11px] font-mono-tabular text-[var(--color-primary)]">
                  {item.totalQuantity} portions logged · {item.collectedCount} verified
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
