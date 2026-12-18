import React from "react";
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Globe,
  LogOut,
  Map as MapIcon,
  PlusCircle,
  ShieldCheck,
  Ticket,
  UtensilsCrossed,
} from "lucide-react";
import type { UserProfile } from "../types/secondserve";
import {
  LANGUAGE_LABELS,
  UI_TRANSLATIONS,
  type AppLanguage,
} from "../utils/i18n";

export type AppSection =
  | "feed"
  | "map"
  | "my-claims"
  | "create-listing"
  | "my-listings"
  | "verify-pickup"
  | "impact"
  | "admin-console";

interface AppShellProps {
  user: UserProfile;
  activeSection: AppSection;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  onNavigate: (section: AppSection) => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  user,
  activeSection,
  language,
  onChangeLanguage,
  onNavigate,
  onSignOut,
  children,
}) => {
  const t = UI_TRANSLATIONS[language];

  const navItems: {
    id: AppSection;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
  }[] =
    user.role === "admin"
      ? [
          {
            id: "admin-console",
            label: t.adminConsole,
            mobileLabel: "Trust",
            icon: <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />,
          },
          {
            id: "map",
            label: t.mumbaiMap,
            mobileLabel: "3D Map",
            icon: <MapIcon className="w-4 h-4 shrink-0" aria-hidden="true" />,
          },
          {
            id: "impact",
            label: t.impact,
            mobileLabel: "Impact",
            icon: <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />,
          },
        ]
      : user.role === "donor"
        ? [
            {
              id: "create-listing",
              label: t.createListing,
              mobileLabel: "Post",
              icon: <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />,
            },
            {
              id: "my-listings",
              label: t.myListings,
              mobileLabel: "Listings",
              icon: <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />,
            },
            {
              id: "verify-pickup",
              label: t.verifyPickup,
              mobileLabel: "Verify",
              icon: <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />,
            },
            {
              id: "impact",
              label: t.impact,
              mobileLabel: "Impact",
              icon: <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />,
            },
          ]
        : [
            {
              id: "feed",
              label: t.foodFeed,
              mobileLabel: "Feed",
              icon: <UtensilsCrossed className="w-4 h-4 shrink-0" aria-hidden="true" />,
            },
            {
              id: "map",
              label: t.mumbaiMap,
              mobileLabel: "3D Map",
              icon: <MapIcon className="w-4 h-4 shrink-0" aria-hidden="true" />,
            },
            {
              id: "my-claims",
              label: t.myClaims,
              mobileLabel: "Claims",
              icon: <Ticket className="w-4 h-4 shrink-0" aria-hidden="true" />,
            },
            {
              id: "impact",
              label: t.impact,
              mobileLabel: "Impact",
              icon: <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />,
            },
          ];

  const sectionTitle =
    navItems.find((item) => item.id === activeSection)?.label ?? t.brand;

  const roleLabel =
    user.role === "donor"
      ? "Donor"
      : user.role === "ngo"
        ? "Verified NGO"
        : user.role === "admin"
          ? "Trust Admin"
          : "Claimer";

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] flex flex-col lg:flex-row">
      {/* Pinned Desktop Sidebar (100vh so Sign out never scrolls offscreen) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-[var(--color-surface)] border-r border-[var(--color-border)]">
        <div className="h-16 px-6 flex items-center border-b border-[var(--color-border)]">
          <span className="text-lg font-bold tracking-tight text-[var(--color-text)] font-display whitespace-nowrap">
            SecondServe
          </span>
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 px-3 py-5 space-y-1">
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? "page" : undefined}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                    : "text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-subtle)]"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--color-border)] space-y-3">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[var(--color-text)] truncate">
              {user.displayName}
            </p>
            <p className="text-xs text-[var(--color-text-muted)] truncate">
              {user.role === "donor"
                ? "Donor"
                : user.role === "ngo"
                  ? "Verified NGO"
                  : user.role === "admin"
                    ? "Trust Admin"
                    : "Claimer"}
              {user.organization ? ` · ${user.organization}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Globe className="w-3.5 h-3.5 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
            <select
              aria-label="Select interface language"
              value={language}
              onChange={(e) => onChangeLanguage(e.target.value as AppLanguage)}
              className="w-full px-2 py-1.5 text-xs bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)]"
            >
              {Object.entries(LANGUAGE_LABELS).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] border border-[var(--color-border)] rounded-lg cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            {t.signOut}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Bar + Tablet/Mobile Tab Navigation */}
        <div className="sticky top-0 z-30 bg-[var(--color-surface)] border-b border-[var(--color-border)]">
          <header className="h-14 lg:h-16 px-4 sm:px-6 lg:px-8 max-w-6xl w-full mx-auto flex items-center justify-between gap-3 sm:gap-6">
            <div className="flex items-center gap-2 min-w-0">
              <span className="lg:hidden text-base font-bold text-[var(--color-text)] font-display whitespace-nowrap shrink-0">
                SecondServe
              </span>
              <span className="hidden lg:inline text-sm font-semibold text-[var(--color-text)] truncate">
                {sectionTitle}
              </span>
            </div>

            <div className="hidden lg:flex items-center gap-2 text-xs text-[var(--color-text-muted)] whitespace-nowrap shrink-0">
              <span>Mumbai Corridor</span>
              <span aria-hidden="true">·</span>
              <span>
                {user.role === "donor"
                  ? "Donor Workspace"
                  : user.role === "ngo"
                    ? "Verified NGO Workspace"
                    : user.role === "admin"
                      ? "Platform Trust Console"
                      : "Claimer Workspace"}
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <span className="hidden sm:inline-flex lg:hidden items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--color-canvas)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text)]">
                <span className="font-semibold">{user.displayName}</span>
                <span className="text-[var(--color-text-muted)]">· {roleLabel}</span>
              </span>
              <select
                aria-label="Language"
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as AppLanguage)}
                className="lg:hidden px-2 py-1.5 text-xs bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)]"
              >
                {Object.entries(LANGUAGE_LABELS).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Sign out"
                className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] border border-[var(--color-border)] rounded-lg cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t.signOut}</span>
              </button>
            </div>
          </header>

          {/* Tablet & Mobile Tab Bar (aligned identically to header & main padding) */}
          <div className="lg:hidden border-t border-[var(--color-border)] px-4 sm:px-6 py-1.5 max-w-6xl w-full mx-auto">
            <nav
              aria-label="Workspace navigation"
              className="grid grid-flow-col auto-cols-fr gap-1.5"
            >
              {navItems.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    aria-label={item.label}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex items-center justify-center gap-2 px-2.5 py-2 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap min-h-[40px] ${
                      active
                        ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                        : "text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-canvas)]"
                    }`}
                  >
                    <span className="hidden sm:inline-flex">{item.icon}</span>
                    <span className="sm:hidden">{item.mobileLabel}</span>
                    <span className="hidden sm:inline">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-28 sm:pb-28 lg:pb-28 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
