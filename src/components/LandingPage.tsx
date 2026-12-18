import React, { useState } from "react";
import {
  ArrowRight,
  Clock,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  UtensilsCrossed,
  X,
} from "lucide-react";
import heroThaliImg from "../assets/images/veg-thali.jpg";
import type { FoodListing } from "../types/secondserve";
import { formatRemainingTime, isListingAvailable } from "../utils/rescueEngine";
import { getFoodImageUrl } from "../utils/foodImages";
import { FoodDietBadge } from "./FoodDietBadge";

interface LandingPageProps {
  mealsRescuedCount: number;
  listings: FoodListing[];
  onOpenAuthModal: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  mealsRescuedCount,
  listings,
  onOpenAuthModal,
}) => {
  const [showAllMeals, setShowAllMeals] = useState(false);

  const activeMeals = listings
    .filter((l) => isListingAvailable(l))
    .sort((a, b) => a.expiryTime - b.expiryTime);
  const featuredThree = activeMeals.slice(0, 3);
  const leadMeal = featuredThree[0];
  const sideMeals = featuredThree.slice(1, 3);

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-text)] flex flex-col">
      {/* Minimalist Translucent Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-canvas)]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <span className="w-8 h-8 rounded-lg bg-[var(--color-primary)] text-white inline-flex items-center justify-center">
              <UtensilsCrossed className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight font-display">
              SecondServe
            </span>
            <span className="hidden sm:inline text-xs font-medium text-[var(--color-text-muted)] border-l border-[var(--color-border-strong)] pl-3">
              Food for Everyone
            </span>
          </div>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-8 text-xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]"
          >
            <a href="#available-meals" className="hover:text-[var(--color-text)] whitespace-nowrap">
              Available Meals
            </a>
            <a href="#channels" className="hover:text-[var(--color-text)] whitespace-nowrap">
              Mumbai Corridor
            </a>
            <a href="#protocol" className="hover:text-[var(--color-text)] whitespace-nowrap">
              Protocol
            </a>
          </nav>

          <button
            type="button"
            onClick={onOpenAuthModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold tracking-wide text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-full cursor-pointer whitespace-nowrap shrink-0"
          >
            Sign In / Join
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="flex-1 animate-editorial-in">
        {/* 1. Full-Bleed Culinary Editorial Hero */}
        <section className="relative overflow-hidden bg-[#142218] text-white">
          <img
            src={heroThaliImg}
            alt="Fresh Indian vegetarian thali prepared for surplus rescue"
            className="absolute inset-0 w-full h-full object-cover opacity-35 scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#111e15]/95 via-[#142218]/85 to-[#142218]/55"
          />

          <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 lg:py-28 space-y-12">
            <div className="max-w-2xl space-y-6">
              <p className="text-xs font-mono-tabular uppercase tracking-[0.2em] text-amber-200/90 font-medium">
                Food for Everyone · Mumbai Western Suburbs &amp; BKC
              </p>
              <h1 className="text-4xl sm:text-6xl lg:text-[4.25rem] font-semibold tracking-tight leading-[1.03] text-stone-50">
                Good food belongs on tables,{" "}
                <span className="italic font-normal text-emerald-200">
                  not in closing-shift bins.
                </span>
              </h1>
              <p className="text-base sm:text-lg text-stone-200/90 max-w-xl leading-relaxed">
                Connecting Mumbai college canteens, messes, and banquet halls with nearby students and verified NGOs—free of cost, with QR-verified handoffs.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-[#142218] bg-stone-50 hover:bg-white rounded-full cursor-pointer shadow-lg"
                >
                  Find Food Near You
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowAllMeals(true)}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium text-stone-100 border border-white/30 hover:bg-white/10 rounded-full cursor-pointer backdrop-blur-xs"
                >
                  Browse All {activeMeals.length} Meals
                </button>
              </div>
            </div>

            {/* Anchored Live Impact Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-8 border-t border-white/15 max-w-3xl">
              <div>
                <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-stone-300">
                  Meals Rescued
                </p>
                <p className="text-3xl font-bold font-display text-white mt-1 tabular-nums">
                  {mealsRescuedCount.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-stone-300">
                  Live Batches
                </p>
                <p className="text-3xl font-bold font-display text-emerald-200 mt-1 tabular-nums">
                  {activeMeals.length}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-stone-300">
                  Launch Corridor
                </p>
                <p className="text-sm font-semibold text-white mt-2">
                  Kandivali → BKC
                </p>
              </div>
              <div>
                <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-stone-300">
                  Platform Fee
                </p>
                <p className="text-sm font-semibold text-amber-200 mt-2">
                  100% Free Civic Access
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Asymmetrical Editorial Showcase (Lead Feature + 2 Stacked Meals) */}
        <section id="available-meals" className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-5">
            <div>
              <p className="text-xs font-mono-tabular uppercase tracking-widest text-[var(--color-accent)] font-semibold">
                Curated Live Surplus
              </p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-[var(--color-text)] mt-1">
                Available Meals Near You
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAllMeals(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[var(--color-primary)] bg-[var(--color-primary-soft)] hover:bg-emerald-100/70 border border-emerald-200 rounded-full cursor-pointer shrink-0"
            >
              Open All {activeMeals.length} Meals
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {leadMeal && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Left 7 cols: Lead Editorial Feature Card */}
              <article
                onClick={onOpenAuthModal}
                className="lg:col-span-7 bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] rounded-2xl overflow-hidden cursor-pointer group flex flex-col shadow-xs hover:shadow-xl transition-all duration-300"
              >
                <div className="relative h-64 sm:h-80 bg-[var(--color-surface-subtle)] overflow-hidden">
                  <img
                    src={getFoodImageUrl(leadMeal)}
                    alt={leadMeal.foodName}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  <div className="absolute top-4 left-4">
                    <FoodDietBadge category={leadMeal.category} />
                  </div>
                  <span className="absolute bottom-4 right-4 px-3 py-1.5 rounded-full bg-stone-950/85 text-white text-xs font-mono-tabular font-semibold">
                    {leadMeal.availableQuantity} portions left
                  </span>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-mono-tabular uppercase tracking-wider text-[var(--color-accent)]">
                      Closing Soonest · {leadMeal.neighborhood || "Mumbai"}
                    </p>
                    <h3 className="text-2xl font-bold text-[var(--color-text)]">
                      {leadMeal.foodName}
                    </h3>
                    <p className="text-sm text-[var(--color-text-muted)]">
                      {leadMeal.donorOrganization || leadMeal.donorName}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-[var(--color-border)] text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-accent)]">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {formatRemainingTime(leadMeal.expiryTime)}
                    </span>
                    <span className="font-semibold text-[var(--color-primary)] inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      Sign in to reserve <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </article>

              {/* Right 5 cols: 2 Stacked Secondary Meals */}
              <div className="lg:col-span-5 flex flex-col gap-6">
                {sideMeals.map((meal) => (
                  <article
                    key={meal.listingId}
                    onClick={onOpenAuthModal}
                    className="flex-1 bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] rounded-2xl overflow-hidden cursor-pointer group grid grid-cols-1 sm:grid-cols-5 shadow-xs hover:shadow-lg transition-all duration-300"
                  >
                    <div className="sm:col-span-2 relative h-44 sm:h-full bg-[var(--color-surface-subtle)] overflow-hidden">
                      <img
                        src={getFoodImageUrl(meal)}
                        alt={meal.foodName}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                      />
                      <div className="absolute top-3 left-3">
                        <FoodDietBadge category={meal.category} compact />
                      </div>
                    </div>

                    <div className="sm:col-span-3 p-5 flex flex-col justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-[var(--color-text-muted)]">
                          {meal.neighborhood || "Mumbai"}
                        </p>
                        <h3 className="text-base font-bold text-[var(--color-text)] mt-1 line-clamp-2">
                          {meal.foodName}
                        </h3>
                        <p className="text-xs text-[var(--color-text-muted)] mt-1 truncate">
                          {meal.donorOrganization || meal.donorName}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-[var(--color-border)] text-xs">
                        <span className="font-mono-tabular font-semibold text-[var(--color-primary)]">
                          {meal.availableQuantity} portions
                        </span>
                        <span className="text-[var(--color-accent)] font-medium">
                          {formatRemainingTime(meal.expiryTime)}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 3. Contrast Band: Dual-Channel Distribution & 4-Step Protocol */}
        <section id="channels" className="bg-[#182b1e] text-stone-100 py-16 sm:py-24">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-7 space-y-3">
                <p className="text-xs font-mono-tabular uppercase tracking-widest text-amber-200/90">
                  Mumbai Corridor Architecture
                </p>
                <h2 className="text-3xl sm:text-4xl font-semibold text-white">
                  Built for quiet canteen counters and large hotel loading bays alike.
                </h2>
              </div>
              <div className="lg:col-span-5 text-sm text-stone-300 leading-relaxed">
                Every venue chooses between Open Community batches (1–4 portions for students) or Enterprise Bulk batches routed exclusively to Darpan-vetted NGOs.
              </div>
            </div>

            <div id="protocol" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 border-t border-white/15 pt-10">
              {[
                {
                  step: "01 / LOG",
                  title: "10-Second Presets",
                  desc: "Speak or tap presets with zero-fail offline backup.",
                  icon: <UtensilsCrossed className="w-4 h-4 text-emerald-300" aria-hidden="true" />,
                },
                {
                  step: "02 / PRIVACY",
                  title: "Masked Service Gates",
                  desc: "Exact loading bays unlock only after booking.",
                  icon: <ShieldCheck className="w-4 h-4 text-emerald-300" aria-hidden="true" />,
                },
                {
                  step: "03 / LOCK",
                  title: "Atomic Reservations",
                  desc: "Simultaneous claims never push stock below zero.",
                  icon: <Lock className="w-4 h-4 text-emerald-300" aria-hidden="true" />,
                },
                {
                  step: "04 / HANDOFF",
                  title: "QR Pass Verification",
                  desc: "Single-use SS-XXXXXX QR scanned at pickup.",
                  icon: <QrCode className="w-4 h-4 text-emerald-300" aria-hidden="true" />,
                },
              ].map((item) => (
                <div key={item.step} className="space-y-2.5 border-l border-white/15 pl-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono-tabular text-amber-200/90">
                      {item.step}
                    </span>
                    {item.icon}
                  </div>
                  <h3 className="text-base font-semibold text-white">{item.title}</h3>
                  <p className="text-xs text-stone-300 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Full Available Meals Module Modal */}
      {showAllMeals && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="All Available Surplus Meals"
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-[var(--color-canvas)] border border-[var(--color-border-strong)] rounded-2xl max-w-5xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-[var(--color-surface)] border-b border-[var(--color-border)] flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[var(--color-text)]">
                  All Available Meals ({activeMeals.length})
                </h2>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Sign in as a User or Verified NGO to reserve portions and unlock your QR pass.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAllMeals(false)}
                aria-label="Close meals directory"
                className="p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text)] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeMeals.map((meal) => (
                <article
                  key={meal.listingId}
                  className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="relative h-40 bg-[var(--color-surface-subtle)]">
                    <img
                      src={getFoodImageUrl(meal)}
                      alt={meal.foodName}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2.5 left-2.5">
                      <FoodDietBadge category={meal.category} />
                    </div>
                    <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-stone-950/85 text-white text-xs font-mono-tabular">
                      {meal.availableQuantity} left
                    </span>
                  </div>
                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[var(--color-text)]">
                        {meal.foodName}
                      </h3>
                      <p className="text-xs text-[var(--color-text-muted)] mt-0.5 inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                        {meal.donorOrganization || meal.donorName} · {meal.neighborhood || "Mumbai"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAllMeals(false);
                        onOpenAuthModal();
                      }}
                      className="w-full py-2 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg cursor-pointer"
                    >
                      Sign In to Reserve
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}

      <footer className="border-t border-[var(--color-border)] py-7 px-5 sm:px-8 text-xs text-[var(--color-text-muted)] bg-[var(--color-canvas)]">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <span>SecondServe · Food for Everyone · Free Mumbai Surplus Food Rescue</span>
          <span className="font-mono-tabular">Supported inside workspace: EN · HI · MR · GU</span>
        </div>
      </footer>
    </div>
  );
};
