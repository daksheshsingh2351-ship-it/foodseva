import React, { useMemo, useState } from "react";
import { Compass, MapPin, RotateCcw, Sparkles } from "lucide-react";
import { MUMBAI_NEIGHBORHOODS, type FoodListing, type UserRole } from "../types/secondserve";
import { formatRemainingTime, isListingAvailable } from "../utils/rescueEngine";

interface MumbaiMap3DViewProps {
  listings: FoodListing[];
  role: UserRole;
  onSelectListing: (listing: FoodListing) => void;
}

const ZONE_COORDS: Record<string, { x: number; y: number; short: string }> = {
  "Borivali West": { x: 20, y: 16, short: "Borivali W" },
  "Kandivali West": { x: 30, y: 38, short: "Kandivali W" },
  "Kandivali East": { x: 68, y: 34, short: "Kandivali E" },
  "Malad West": { x: 34, y: 56, short: "Malad W" },
  "Andheri West": { x: 28, y: 74, short: "Andheri W" },
  "Andheri East": { x: 68, y: 70, short: "Andheri E" },
  "BKC Corridor": { x: 56, y: 88, short: "BKC" },
};

function inferNeighborhood(listing: FoodListing): string {
  if (listing.neighborhood && ZONE_COORDS[listing.neighborhood]) {
    return listing.neighborhood;
  }
  const haystack = `${listing.location} ${listing.donorOrganization}`.toLowerCase();
  if (haystack.includes("borivali")) return "Borivali West";
  if (haystack.includes("kandivali") && haystack.includes("east")) return "Kandivali East";
  if (haystack.includes("kandivali") || haystack.includes("shroff") || haystack.includes("thakur")) {
    return "Kandivali West";
  }
  if (haystack.includes("malad")) return "Malad West";
  if (haystack.includes("andheri") && haystack.includes("east")) return "Andheri East";
  if (haystack.includes("andheri")) return "Andheri West";
  if (haystack.includes("bkc") || haystack.includes("bandra")) return "BKC Corridor";
  return MUMBAI_NEIGHBORHOODS[0];
}

export const MumbaiMap3DView: React.FC<MumbaiMap3DViewProps> = ({
  listings,
  role,
  onSelectListing,
}) => {
  const [rotZ, setRotZ] = useState(-14);
  const [tiltX, setTiltX] = useState(52);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visibleListings = useMemo(() => {
    const now = Date.now();
    return listings
      .filter((l) => {
        if (!isListingAvailable(l, now)) return false;
        if (role === "claimer" && l.venueMode === "enterprise_bulk") return false;
        return true;
      })
      .sort((a, b) => a.expiryTime - b.expiryTime);
  }, [listings, role]);

  const selected = visibleListings.find((l) => l.listingId === selectedId) ?? visibleListings[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">
            Interactive 3D Mumbai Corridor Map
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">
            Rotate the Western Suburbs &amp; BKC corridor. Green, amber, and pulsing red beacons indicate urgency.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3.5 py-2">
          <Compass className="w-4 h-4 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
          <label className="text-xs font-medium text-[var(--color-text-muted)] flex items-center gap-2">
            Rotate
            <input
              type="range"
              min={-60}
              max={60}
              value={rotZ}
              onChange={(e) => setRotZ(Number(e.target.value))}
              className="w-24 accent-[var(--color-primary)]"
            />
          </label>
          <label className="text-xs font-medium text-[var(--color-text-muted)] flex items-center gap-2">
            Tilt
            <input
              type="range"
              min={25}
              max={65}
              value={tiltX}
              onChange={(e) => setTiltX(Number(e.target.value))}
              className="w-20 accent-[var(--color-primary)]"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              setRotZ(-14);
              setTiltX(52);
            }}
            aria-label="Reset 3D map angle"
            className="p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* 3D Rotatable Map Stage */}
        <div
          className="md:col-span-7 lg:col-span-8 bg-slate-900 rounded-2xl border border-slate-800 p-5 sm:p-6 overflow-hidden relative min-h-[380px] flex items-center justify-center"
          style={{ perspective: "1000px" }}
        >
          <div
            className="relative w-full max-w-xl h-[340px] rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-slate-800 via-slate-900 to-emerald-950/60 shadow-2xl transition-transform duration-200"
            style={{
              transform: `rotateX(${tiltX}deg) rotateZ(${rotZ}deg)`,
              transformStyle: "preserve-3d",
              backgroundImage:
                "linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)",
              backgroundSize: "36px 36px",
            }}
          >
            {/* Western Express Highway & Coastal Spine */}
            <div className="absolute left-[48%] top-4 bottom-4 w-1.5 bg-amber-400/25 rounded-full" />
            <div className="absolute left-4 top-3 text-[10px] font-mono-tabular uppercase tracking-widest text-emerald-300/80">
              Mumbai Western Corridor → BKC
            </div>

            {/* Neighborhood Zone Labels */}
            {Object.entries(ZONE_COORDS).map(([zone, pos]) => (
              <div
                key={zone}
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              >
                <span className="px-2 py-0.5 rounded bg-slate-950/75 border border-slate-700 text-[10px] font-medium text-slate-300 whitespace-nowrap">
                  {pos.short}
                </span>
              </div>
            ))}

            {/* Live Urgency Beacons */}
            {visibleListings.map((listing, idx) => {
              const zone = inferNeighborhood(listing);
              const base = ZONE_COORDS[zone] ?? { x: 50, y: 50 };
              const offsetX = ((idx % 3) - 1) * 5;
              const offsetY = (Math.floor(idx / 3) % 2 === 0 ? -4 : 4);
              const remainingMin = Math.max(0, (listing.expiryTime - Date.now()) / 60_000);
              const urgencyColor =
                remainingMin <= 45
                  ? "bg-red-500 ring-red-400/50 animate-pulse"
                  : remainingMin <= 120
                    ? "bg-amber-400 ring-amber-300/50"
                    : "bg-emerald-400 ring-emerald-300/50";
              const isSelected = selected?.listingId === listing.listingId;

              return (
                <button
                  key={listing.listingId}
                  type="button"
                  onClick={() => setSelectedId(listing.listingId)}
                  style={{
                    left: `${Math.min(90, Math.max(10, base.x + offsetX))}%`,
                    top: `${Math.min(90, Math.max(12, base.y + offsetY))}%`,
                    transform: "translate(-50%, -50%) translateZ(24px)",
                  }}
                  aria-label={`${listing.foodName} in ${zone}`}
                  className={`absolute group cursor-pointer focus:outline-none`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full ring-4 shadow-lg ${urgencyColor} ${
                      isSelected ? "scale-125 ring-white" : ""
                    }`}
                  />
                  <span className="mt-1 block px-1.5 py-0.5 rounded bg-slate-950/90 text-[10px] font-semibold text-white whitespace-nowrap shadow">
                    {listing.availableQuantity}p · {formatRemainingTime(listing.expiryTime)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="absolute bottom-3 left-4 flex items-center gap-4 text-[11px] text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
              &lt;45m Urgent
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              &lt;2h Soon
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              Fresh Window
            </span>
          </div>
        </div>

        {/* Selected Beacon Details */}
        <aside className="md:col-span-5 lg:col-span-4 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-primary)]">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Selected Beacon</span>
          </div>

          {!selected ? (
            <p className="text-sm text-[var(--color-text-muted)]">
              No active surplus listings in your role view right now.
            </p>
          ) : (
            <div className="space-y-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--color-text)]">
                  {selected.foodName}
                </h2>
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                  {selected.donorOrganization || selected.donorName} · {inferNeighborhood(selected)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-border)]">
                  <span className="text-[var(--color-text-muted)] block">Portions</span>
                  <span className="font-bold font-mono-tabular text-[var(--color-text)]">
                    {selected.availableQuantity} left
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-border)]">
                  <span className="text-[var(--color-text-muted)] block">Expires</span>
                  <span className="font-bold text-[var(--color-text)]">
                    {formatRemainingTime(selected.expiryTime)}
                  </span>
                </div>
              </div>

              <p className="text-xs text-[var(--color-text-muted)] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Exact counter/gate unlocks upon reservation
              </p>

              <button
                type="button"
                onClick={() => onSelectListing(selected)}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg cursor-pointer"
              >
                Open in Food Feed to Reserve
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
