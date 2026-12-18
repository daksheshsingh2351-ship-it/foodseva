import React, { useState } from "react";
import { ArrowRight, LogOut, MailCheck, RefreshCw, X } from "lucide-react";
import { DEMO_ACCOUNTS, type DemoAccountPreset } from "../services/demoStore";
import type { UserRole } from "../types/secondserve";
import { validateProfileInput } from "../utils/validation";

interface AuthModalProps {
  open: boolean;
  mode: "signin" | "verify-email" | "onboarding";
  selectedPortal: UserRole;
  onSelectPortal: (role: UserRole) => void;
  initialDisplayName?: string;
  userEmail?: string | null;
  loading?: boolean;
  error?: string | null;
  notice?: string | null;
  onClose: () => void;
  onGoogleSignIn: (role: UserRole) => void;
  onEmailSignIn: (email: string, password: string, role: UserRole) => Promise<void>;
  onEmailSignUp: (params: {
    email: string;
    password: string;
    displayName: string;
    role: UserRole;
  }) => Promise<void>;
  onCheckEmailVerification: () => Promise<void>;
  onResendVerification: () => Promise<void>;
  onCompleteOnboarding: (data: {
    displayName: string;
    organization: string;
    role: UserRole;
    darpanId?: string;
  }) => Promise<void>;
  onSignOut: () => void;
  onDemoLogin: (preset: DemoAccountPreset) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  mode,
  selectedPortal,
  onSelectPortal,
  initialDisplayName = "",
  userEmail,
  loading = false,
  error = null,
  notice = null,
  onClose,
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onCheckEmailVerification,
  onResendVerification,
  onCompleteOnboarding,
  onSignOut,
  onDemoLogin,
}) => {
  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signUpName, setSignUpName] = useState("");
  const [role, setRole] = useState<UserRole>(selectedPortal);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [organization, setOrganization] = useState("");
  const [darpanId, setDarpanId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!email.trim() || !password) {
      setFormError("Please enter both email and password.");
      return;
    }
    if (authTab === "signup" && !signUpName.trim()) {
      setFormError("Please enter your full name to create an account.");
      return;
    }
    if (authTab === "signin") {
      await onEmailSignIn(email, password, selectedPortal);
    } else {
      await onEmailSignUp({
        email,
        password,
        displayName: signUpName,
        role: selectedPortal,
      });
    }
  };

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
        darpanId: role === "ngo" ? darpanId.trim() : undefined,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save your profile.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="SecondServe Sign In"
      className="fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-[var(--color-surface)] border border-[var(--color-border-strong)] rounded-xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] pb-3">
          <div>
            <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-[var(--color-accent)] font-semibold">
              SecondServe · Food for Everyone
            </p>
            <h2 className="text-xl font-semibold text-[var(--color-text)] mt-0.5">
              {mode === "verify-email"
                ? "Verify your email"
                : mode === "onboarding"
                  ? "Complete your profile"
                  : "Sign in to your workspace"}
            </h2>
          </div>

          {mode === "signin" ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in popup"
              className="p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] border border-[var(--color-border)] rounded-md cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Sign out
            </button>
          )}
        </div>

        {(formError || error) && (
          <div
            role="alert"
            className="p-3 text-xs text-[var(--color-danger)] bg-[var(--color-danger-soft)] border border-red-200 rounded-md"
          >
            {formError || error}
          </div>
        )}

        {notice && (
          <div className="p-3 text-xs text-[var(--color-primary)] bg-[var(--color-primary-soft)] border border-emerald-200 rounded-md">
            {notice}
          </div>
        )}

        {mode === "verify-email" ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-3 bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-md">
              <MailCheck className="w-5 h-5 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                Verification link sent to{" "}
                <span className="font-semibold text-[var(--color-text)]">
                  {userEmail ?? "your email"}
                </span>
                . Confirm it in your inbox, then continue below.
              </p>
            </div>
            <button
              type="button"
              onClick={onCheckEmailVerification}
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-60 rounded-md cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              {loading ? "Checking..." : "I've verified my email — Continue"}
            </button>
            <button
              type="button"
              onClick={onResendVerification}
              disabled={loading}
              className="w-full px-4 py-2 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] border border-[var(--color-border)] rounded-md cursor-pointer"
            >
              Resend verification email
            </button>
          </div>
        ) : mode === "onboarding" ? (
          <form onSubmit={handleOnboardingSubmit} className="space-y-3.5">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "claimer", label: "Claimer" },
                  { id: "ngo", label: "NGO" },
                  { id: "donor", label: "Donor" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRole(opt.id)}
                  className={`py-2 px-2 text-xs font-semibold rounded-md border cursor-pointer ${
                    role === opt.id
                      ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                      : "border-[var(--color-border)] text-[var(--color-text-muted)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="modal-name" className="block text-xs font-medium mb-1">
                Full Name
              </label>
              <input
                id="modal-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., Asha Rao"
                className="w-full px-3 py-2 text-sm bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-md"
              />
            </div>

            <div>
              <label htmlFor="modal-org" className="block text-xs font-medium mb-1">
                {role === "donor"
                  ? "Canteen / Hotel Name"
                  : role === "ngo"
                    ? "NGO Name"
                    : "Hostel / Area (Optional)"}
              </label>
              <input
                id="modal-org"
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder={role === "donor" ? "K.E.S. Shroff Canteen" : "Kandivali West"}
                className="w-full px-3 py-2 text-sm bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-md"
              />
            </div>

            {role === "ngo" && (
              <div>
                <label htmlFor="modal-darpan" className="block text-xs font-medium mb-1">
                  NGO Darpan ID
                </label>
                <input
                  id="modal-darpan"
                  type="text"
                  value={darpanId}
                  onChange={(e) => setDarpanId(e.target.value)}
                  placeholder="MH/2026/0194821"
                  className="w-full px-3 py-2 text-sm bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-md"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-md cursor-pointer"
            >
              {submitting ? "Saving..." : "Continue to Workspace"}
            </button>
          </form>
        ) : (
          <>
            {/* Compact Portal Selector */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onSelectPortal("claimer")}
                className={`py-2 px-3 text-left rounded-md border cursor-pointer ${
                  selectedPortal === "claimer"
                    ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)]"
                    : "border-[var(--color-border)] bg-[var(--color-canvas)]"
                }`}
              >
                <p className="text-xs font-semibold">User / NGO</p>
                <p className="text-[11px] text-[var(--color-text-muted)]">Claim food</p>
              </button>
              <button
                type="button"
                onClick={() => onSelectPortal("donor")}
                className={`py-2 px-3 text-left rounded-md border cursor-pointer ${
                  selectedPortal === "donor"
                    ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)]"
                    : "border-[var(--color-border)] bg-[var(--color-canvas)]"
                }`}
              >
                <p className="text-xs font-semibold">Donor</p>
                <p className="text-[11px] text-[var(--color-text-muted)]">Post &amp; verify</p>
              </button>
            </div>

            {/* Sign In / Create Account Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--color-surface-subtle)] rounded-md">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("signin");
                  setFormError(null);
                }}
                className={`py-1.5 text-xs font-semibold rounded cursor-pointer ${
                  authTab === "signin"
                    ? "bg-[var(--color-surface)] text-[var(--color-text)]"
                    : "text-[var(--color-text-muted)]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("signup");
                  setFormError(null);
                }}
                className={`py-1.5 text-xs font-semibold rounded cursor-pointer ${
                  authTab === "signup"
                    ? "bg-[var(--color-surface)] text-[var(--color-text)]"
                    : "text-[var(--color-text-muted)]"
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleEmailAuthSubmit} className="space-y-3">
              {authTab === "signup" && (
                <div>
                  <label htmlFor="auth-modal-name" className="block text-xs font-semibold text-[var(--color-text)] mb-1">
                    Full Name
                  </label>
                  <input
                    id="auth-modal-name"
                    type="text"
                    value={signUpName}
                    onChange={(e) => setSignUpName(e.target.value)}
                    placeholder="e.g., Asha Rao"
                    className="w-full px-3 py-2 text-sm bg-white border border-[var(--color-border-strong)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                  />
                </div>
              )}
              <div>
                <label htmlFor="auth-modal-email" className="block text-xs font-semibold text-[var(--color-text)] mb-1">
                  Email Address
                </label>
                <input
                  id="auth-modal-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2 text-sm bg-white border border-[var(--color-border-strong)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
              </div>
              <div>
                <label htmlFor="auth-modal-password" className="block text-xs font-semibold text-[var(--color-text)] mb-1">
                  Password
                </label>
                <input
                  id="auth-modal-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3 py-2 text-sm bg-white border border-[var(--color-border-strong)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {loading
                  ? "Connecting..."
                  : authTab === "signin"
                    ? "Sign In with Email"
                    : "Create Account"}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>

            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-[var(--color-border)]" />
              <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-[var(--color-text-muted)]">
                or
              </span>
              <div className="flex-grow border-t border-[var(--color-border)]" />
            </div>

            <button
              type="button"
              onClick={() => onGoogleSignIn(selectedPortal)}
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2.5 py-2.5 px-4 text-xs font-semibold text-[var(--color-text)] bg-white border border-[var(--color-border-strong)] hover:bg-[var(--color-canvas)] rounded-lg cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"/>
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"/>
              </svg>
              Continue with Google
            </button>

            {/* 5 Quick Test Accounts (visible ONLY inside this Login Popup) */}
            <div className="pt-3 border-t border-[var(--color-border)] space-y-2">
              <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-[var(--color-text-muted)]">
                Quick Test Accounts (Demo)
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {DEMO_ACCOUNTS.map((acct, idx) => (
                  <button
                    key={acct.id}
                    type="button"
                    onClick={() => onDemoLogin(acct)}
                    className={`px-2.5 py-1.5 text-left text-[11px] font-medium bg-[var(--color-canvas)] hover:bg-[var(--color-primary-soft)] border border-[var(--color-border)] hover:border-[var(--color-primary)] rounded-lg cursor-pointer text-[var(--color-text)] truncate ${
                      idx === DEMO_ACCOUNTS.length - 1 && DEMO_ACCOUNTS.length % 2 === 1
                        ? "col-span-2"
                        : ""
                    }`}
                  >
                    <span className="font-semibold">{acct.shortLabel}</span>{" "}
                    <span className="text-[var(--color-text-muted)]">· {acct.roleTag}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
