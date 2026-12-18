import React, { useEffect, useState } from "react";
import { Download, Share, UtensilsCrossed, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const INSTALLED_KEY = "secondserve_pwa_installed";
const DISMISSED_KEY = "secondserve_pwa_dismissed_at";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

function isAppInstalled(): boolean {
  if (typeof window === "undefined") return true;
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as { standalone?: boolean }).standalone === true;
  if (isStandalone) return true;
  return window.localStorage.getItem(INSTALLED_KEY) === "1";
}

function isDismissedRecently(): boolean {
  if (typeof window === "undefined") return false;
  const raw = window.localStorage.getItem(DISMISSED_KEY);
  if (!raw) return false;
  const ts = Number.parseInt(raw, 10);
  return !Number.isNaN(ts) && Date.now() - ts < DISMISS_COOLDOWN_MS;
}

function isIosSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export const PwaInstallBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [iosMode, setIosMode] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (isAppInstalled() || isDismissedRecently()) {
      return;
    }

    if (isIosSafari()) {
      setIosMode(true);
      setVisible(true);
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIosMode(false);
      setVisible(true);
    };

    const handleAppInstalled = () => {
      window.localStorage.setItem(INSTALLED_KEY, "1");
      setDeferredPrompt(null);
      setVisible(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  if (!visible || isAppInstalled()) {
    return null;
  }

  const handleDismiss = () => {
    window.localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    setVisible(false);
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        window.localStorage.setItem(INSTALLED_KEY, "1");
        setVisible(false);
      }
      setDeferredPrompt(null);
    } finally {
      setInstalling(false);
    }
  };

  return (
    <aside
      aria-label="Install SecondServe App"
      className="fixed bottom-4 left-4 right-4 sm:right-auto sm:w-80 z-40 bg-[var(--color-surface)] border border-[var(--color-border-strong)] rounded-xl p-3.5 shadow-xl animate-editorial-in"
    >
      <div className="flex items-start gap-3">
        <span className="w-9 h-9 rounded-lg bg-[var(--color-primary)] text-white inline-flex items-center justify-center shrink-0">
          <UtensilsCrossed className="w-4 h-4" aria-hidden="true" />
        </span>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-bold text-[var(--color-text)] leading-tight">
              Install SecondServe App
            </p>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss install prompt"
              className="p-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {iosMode ? (
            <p className="text-[11px] text-[var(--color-text-muted)] leading-snug inline-flex items-center gap-1">
              <Share className="w-3 h-3 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
              Tap Share → <strong>Add to Home Screen</strong> for offline QR passes.
            </p>
          ) : (
            <>
              <p className="text-[11px] text-[var(--color-text-muted)] leading-snug">
                Cache QR passes &amp; gate directions offline.
              </p>
              <div className="pt-1 flex items-center gap-2">
                <button
                  type="button"
                  disabled={installing || !deferredPrompt}
                  onClick={() => void handleInstall()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-60 rounded-md cursor-pointer"
                >
                  <Download className="w-3 h-3" aria-hidden="true" />
                  {installing ? "Installing..." : "Install App"}
                </button>
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="px-2 py-1.5 text-[11px] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
                >
                  Not now
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </aside>
  );
};
