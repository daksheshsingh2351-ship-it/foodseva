import React from "react";
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  LogOut,
  PlusCircle,
  RotateCcw,
  Ticket,
  UtensilsCrossed,
} from "lucide-react";
import type { UserProfile, UserRole } from "../types/secondserve";

export type AppSection =
  | "feed"
  | "my-claims"
  | "create-listing"
  | "my-listings"
  | "verify-pickup"
  | "impact";

interface AppShellProps {
  user: UserProfile;
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onSignOut: () => void;
  isSandbox: boolean;
  onSwitchSandboxRole?: (role: UserRole) => void;
  onResetSandbox?: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  user,
  activeSection,
  onNavigate,
  onSignOut,
  isSandbox,
  onSwitchSandboxRole,
  onResetSandbox,
  children,
}) => {
  const navItems: {
    id: AppSection;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
  }[] =
    user.role === "donor"
      ? [
          {
            id: "create-listing",
            label: "Create Listing",
            mobileLabel: "Post",
            icon: <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />,
          },
          {
            id: "my-listings",
            label: "My Listings",
            mobileLabel: "Listings",
            icon: <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />,
          },
          {
            id: "verify-pickup",
            label: "Verify Pickup",
            mobileLabel: "Verify",
            icon: <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />,
          },
          {
            id: "impact",
            label: "Impact",
            mobileLabel: "Impact",
            icon: <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />,
          },
        ]
      : [
          {
            id: "feed",
            label: "Food Feed",
            mobileLabel: "Feed",
            icon: <UtensilsCrossed className="w-4 h-4 shrink-0" aria-hidden="true" />,
          },
          {
            id: "my-claims",
            label: "My Claims",
            mobileLabel: "Claims",
            icon: <Ticket className="w-4 h-4 shrink-0" aria-hidden="true" />,
          },
          {
            id: "impact",
            label: "Impact",
            mobileLabel: "Impact",
            icon: <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />,
          },
        ];

  const sectionTitle =
    navItems.find((item) => item.id === activeSection)?.label ?? "SecondServe";

  const primaryTopAction =
    user.role === "donor"
      ? activeSection !== "create-listing"
        ? { label: "Post Surplus Food", target: "create-listing" as AppSection }
        : { label: "Verify Pickup Code", target: "verify-pickup" as AppSection }
      : activeSection !== "feed"
        ? { label: "Browse Food Feed", target: "feed" as AppSection }
        : { label: "View My Claims", target: "my-claims" as AppSection };

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:shrink-0 bg-[var(--color-surface)] border-r border-[var(--color-border)]">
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
          {isSandbox && onSwitchSandboxRole && (
            <div className="space-y-2 pb-3 border-b border-[var(--color-border)]">
              <p className="text-xs font-medium text-[var(--color-text-muted)]">
                Sandbox Role Preview
              </p>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--color-surface-subtle)] rounded-lg">
                <button
                  type="button"
                  onClick={() => onSwitchSandboxRole("claimer")}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                    user.role === "claimer"
                      ? "bg-[var(--color-surface)] text-[var(--color-text)] shadow-xs"
                      : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                  }`}
                >
                  Claimer
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchSandboxRole("donor")}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                    user.role === "donor"
                      ? "bg-[var(--color-surface)] text-[var(--color-text)] shadow-xs"
                      : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                  }`}
                >
                  Donor
                </button>
              </div>
              {onResetSandbox && (
                <button
                  type="button"
                  onClick={onResetSandbox}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] border border-[var(--color-border)] rounded-lg cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset Sandbox Data
                </button>
              )}
            </div>
          )}

          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[var(--color-text)] truncate">
              {user.displayName}
            </p>
            <p className="text-xs text-[var(--color-text-muted)] truncate">
              {user.role === "donor" ? "Donor" : "Claimer"}
              {user.organization ? ` · ${user.organization}` : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] border border-[var(--color-border)] rounded-lg cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            {isSandbox ? "Exit Sandbox" : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (3-zone contract) */}
        <header className="h-14 lg:h-16 bg-[var(--color-surface)] border-b border-[var(--color-border)] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-8">
          <div className="flex items-center gap-2 min-w-0">
            <span className="lg:hidden text-base font-bold text-[var(--color-text)] font-display whitespace-nowrap shrink-0">
              SecondServe
            </span>
            <span className="hidden lg:inline text-sm font-semibold text-[var(--color-text)] truncate">
              {sectionTitle}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--color-text-muted)] whitespace-nowrap shrink-0">
            <span>{isSandbox ? "Local Sandbox Session" : "Verified Account"}</span>
            <span aria-hidden="true">·</span>
            <span>{user.role === "donor" ? "Donor Workspace" : "Claimer Workspace"}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(primaryTopAction.target)}
              className="px-3 py-2 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              {primaryTopAction.label}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              aria-label={isSandbox ? "Exit Sandbox" : "Sign out"}
              className="lg:hidden p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text)] border border-[var(--color-border)] rounded-lg cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Mobile Sandbox Switcher + Compact Tab Bar */}
        <div className="lg:hidden bg-[var(--color-surface)] border-b border-[var(--color-border)] px-3 py-2 space-y-2">
          <nav
            aria-label="Mobile workspace navigation"
            className="grid grid-flow-col auto-cols-fr gap-1"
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
                  className={`inline-flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap min-h-[44px] ${
                    active
                      ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                      : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                  }`}
                >
                  <span className="hidden sm:inline-flex">{item.icon}</span>
                  <span className="sm:hidden">{item.mobileLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {isSandbox && onSwitchSandboxRole && (
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--color-border)] text-xs">
              <span className="text-[var(--color-text-muted)]">Sandbox role:</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSwitchSandboxRole("claimer")}
                  className={`px-2.5 py-1 rounded border cursor-pointer ${
                    user.role === "claimer"
                      ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold"
                      : "border-[var(--color-border)] text-[var(--color-text-muted)]"
                  }`}
                >
                  Claimer
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchSandboxRole("donor")}
                  className={`px-2.5 py-1 rounded border cursor-pointer ${
                    user.role === "donor"
                      ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold"
                      : "border-[var(--color-border)] text-[var(--color-text-muted)]"
                  }`}
                >
                  Donor
                </button>
              </div>
            </div>
          )}
        </div>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
