import React, { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { AlertCircle, Camera, CheckCircle2, KeyRound, Mic, MicOff, X } from "lucide-react";
import type { ClaimRecord } from "../types/secondserve";
import { normalizePickupCode } from "../utils/validation";
import {
  getSpeechRecognitionCtor,
  type SpeechRecognitionLike,
} from "../utils/voiceAgent";

interface DonorVerifyPickupViewProps {
  donorClaims: ClaimRecord[];
  loading: boolean;
  voiceCode?: string | null;
  onConsumeVoiceCode?: () => void;
  onVerifyCode: (rawCode: string, adjustedQuantity?: number) => Promise<ClaimRecord>;
}

export const DonorVerifyPickupView: React.FC<DonorVerifyPickupViewProps> = ({
  donorClaims,
  loading,
  voiceCode = null,
  onConsumeVoiceCode,
  onVerifyCode,
}) => {
  const [codeInput, setCodeInput] = useState("");
  const [adjustedQtyInput, setAdjustedQtyInput] = useState("");
  const [dictating, setDictating] = useState(false);
  const [scanningQr, setScanningQr] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanRafRef = useRef<number | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifiedClaim, setVerifiedClaim] = useState<ClaimRecord | null>(null);

  useEffect(() => {
    if (voiceCode && voiceCode.trim()) {
      setCodeInput(voiceCode.trim().toUpperCase());
      onConsumeVoiceCode?.();
    }
  }, [voiceCode, onConsumeVoiceCode]);

  const stopQrScanner = () => {
    if (scanRafRef.current !== null) {
      cancelAnimationFrame(scanRafRef.current);
      scanRafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setScanningQr(false);
  };

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopQrScanner();
    };
  }, []);

  const startQrScanner = async () => {
    if (scanningQr) {
      stopQrScanner();
      return;
    }

    setVerifyError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setVerifyError(
        "Camera access is unavailable in this browser. Enter or speak the SS-XXXXXX code above.",
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setScanningQr(true);

      const scanLoop = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !streamRef.current) return;

        if (video.readyState >= 2 && canvas && video.videoWidth > 0 && video.videoHeight > 0) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: "dontInvert",
            });
            if (decoded?.data) {
              const normalized = normalizePickupCode(decoded.data);
              setCodeInput(normalized);
              stopQrScanner();
              void runVerification(normalized);
              return;
            }
          }
        }
        scanRafRef.current = requestAnimationFrame(scanLoop);
      };

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
          scanRafRef.current = requestAnimationFrame(scanLoop);
        }
      });
    } catch {
      stopQrScanner();
      setVerifyError("Camera access was denied or unavailable. Enter or speak the SS-XXXXXX code above.");
    }
  };

  const toggleVoiceCode = () => {
    if (dictating) {
      recognitionRef.current?.stop();
      setDictating(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVerifyError("Browser voice input is unavailable here. Type the pickup code instead.");
      return;
    }

    setVerifyError(null);
    try {
      const recognition = new Ctor();
      recognition.lang = "en-IN";
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.onresult = (event) => {
        const spoken = event.results[0]?.[0]?.transcript ?? "";
        const compact = spoken.toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (compact.startsWith("SS") && compact.length >= 8) {
          setCodeInput(`SS-${compact.slice(2, 8)}`);
        } else if (compact.length === 6) {
          setCodeInput(`SS-${compact}`);
        } else {
          setCodeInput(spoken.toUpperCase().trim());
        }
      };
      recognition.onerror = () => setDictating(false);
      recognition.onend = () => setDictating(false);
      recognitionRef.current = recognition;
      recognition.start();
      setDictating(true);
    } catch {
      setDictating(false);
      setVerifyError("Could not start microphone.");
    }
  };

  const runVerification = async (raw: string) => {
    const cleaned = normalizePickupCode(raw);
    if (!cleaned) {
      setVerifyError("Enter a pickup code from the claimer.");
      return;
    }

    setVerifyError(null);
    setVerifiedClaim(null);
    setVerifying(true);
    try {
      const parsedAdj = adjustedQtyInput.trim()
        ? Number.parseInt(adjustedQtyInput.trim(), 10)
        : undefined;
      const claim = await onVerifyCode(
        cleaned,
        parsedAdj && parsedAdj > 0 ? parsedAdj : undefined,
      );
      setVerifiedClaim(claim);
      setCodeInput("");
      setAdjustedQtyInput("");
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setVerifying(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runVerification(codeInput);
  };

  const pendingCount = donorClaims.filter((c) => c.status === "reserved").length;
  const collectedCount = donorClaims.filter((c) => c.status === "collected").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-text)]">
          Verify Pickup Code
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-1">
          Enter the claimer&apos;s <span className="font-mono-tabular">SS-XXXXXX</span> code to mark portions as collected.
        </p>
      </div>

      {/* Verification Box */}
      <section className="w-full lg:max-w-2xl bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-5 sm:p-6 space-y-4">
        <form onSubmit={handleVerifySubmit} className="space-y-4">
          <div>
            <label
              htmlFor="pickup-code-input"
              className="block text-sm font-semibold text-[var(--color-text)] mb-1.5"
            >
              Claimer Pickup Code
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <KeyRound
                  className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="pickup-code-input"
                  type="text"
                  maxLength={12}
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="SS-4M8K2P"
                  className="w-full pl-10 pr-3.5 py-2.5 text-base font-mono-tabular uppercase tracking-wider bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-lg text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
              </div>
              <button
                type="button"
                onClick={() => void startQrScanner()}
                aria-label={scanningQr ? "Close QR scanner" : "Scan pickup QR code"}
                className={`px-3.5 py-2.5 text-sm font-medium rounded-lg cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5 border shrink-0 ${
                  scanningQr
                    ? "text-white bg-[var(--color-danger)] border-[var(--color-danger)]"
                    : "text-[var(--color-text)] bg-[var(--color-surface)] border-[var(--color-border-strong)] hover:bg-[var(--color-surface-subtle)]"
                }`}
              >
                {scanningQr ? (
                  <X className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Camera className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{scanningQr ? "Close" : "Scan QR"}</span>
              </button>
              <button
                type="button"
                onClick={toggleVoiceCode}
                aria-label={dictating ? "Stop listening for code" : "Speak pickup code"}
                className={`px-3.5 py-2.5 text-sm font-medium rounded-lg cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5 border shrink-0 ${
                  dictating
                    ? "text-white bg-[var(--color-danger)] border-[var(--color-danger)] animate-pulse"
                    : "text-[var(--color-primary)] bg-[var(--color-primary-soft)] border-emerald-200 hover:bg-emerald-100"
                }`}
              >
                {dictating ? (
                  <MicOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Mic className="w-4 h-4" aria-hidden="true" />
                )}
                <span className="sm:hidden">{dictating ? "Stop" : "Speak Code"}</span>
              </button>
              <button
                type="submit"
                disabled={verifying}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-60 rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                {verifying ? "Verifying..." : "Verify Collection"}
              </button>
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <label
                htmlFor="adjusted-qty-input"
                className="text-xs text-[var(--color-text-muted)] whitespace-nowrap"
              >
                Actual delivered portions (optional override):
              </label>
              <input
                id="adjusted-qty-input"
                type="number"
                min={1}
                max={5000}
                value={adjustedQtyInput}
                onChange={(e) => setAdjustedQtyInput(e.target.value)}
                placeholder="Reserved count"
                className="w-36 px-2.5 py-1 text-xs font-mono-tabular bg-[var(--color-canvas)] border border-[var(--color-border)] rounded text-[var(--color-text)]"
              />
            </div>
          </div>
        </form>

        {scanningQr && (
          <div className="space-y-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3">
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
              <span>Point camera at the claimer&apos;s QR code</span>
              <button
                type="button"
                onClick={stopQrScanner}
                className="text-[var(--color-danger)] font-medium hover:underline cursor-pointer"
              >
                Close camera
              </button>
            </div>
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full max-h-60 rounded-lg bg-black object-cover"
            />
            <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
          </div>
        )}

        {verifyError && (
          <div
            role="alert"
            className="p-3.5 text-sm text-[var(--color-danger)] bg-[var(--color-danger-soft)] border border-red-200 rounded-lg flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{verifyError}</span>
          </div>
        )}

        {verifiedClaim && (
          <div
            role="status"
            className="p-4 text-sm text-[var(--color-primary)] bg-[var(--color-primary-soft)] border border-emerald-200 rounded-lg flex items-start gap-3"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">
                Collection verified ({verifiedClaim.pickupCode})
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                {verifiedClaim.quantity} portion{verifiedClaim.quantity === 1 ? "" : "s"} of{" "}
                <span className="font-medium text-[var(--color-text)]">
                  {verifiedClaim.foodName}
                </span>{" "}
                handed off to {verifiedClaim.claimerName}.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Donor Reservations Log */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--color-text)]">
            Reservations for Your Listings
          </h2>
          <p className="text-xs text-[var(--color-text-muted)] tabular-nums">
            {pendingCount} awaiting pickup · {collectedCount} collected
          </p>
        </div>

        {loading ? (
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-6 animate-pulse space-y-3">
            <div className="h-5 w-1/3 bg-[var(--color-surface-subtle)] rounded" />
            <div className="h-16 w-full bg-[var(--color-surface-subtle)] rounded" />
          </div>
        ) : donorClaims.length === 0 ? (
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-8 text-center text-sm text-[var(--color-text-muted)]">
            No reservations have been placed on your listings yet.
          </div>
        ) : (
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-xs font-semibold text-[var(--color-text-muted)]">
                  <th className="py-3 px-4">Food Item</th>
                  <th className="py-3 px-4">Claimer</th>
                  <th className="py-3 px-4 text-right">Portions</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Reserved At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {donorClaims.map((claim) => (
                  <tr key={claim.claimId} className="hover:bg-[var(--color-canvas)]">
                    <td className="py-3 px-4 font-medium text-[var(--color-text)]">
                      {claim.foodName}
                    </td>
                    <td className="py-3 px-4 text-[var(--color-text-muted)]">
                      {claim.claimerName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular">
                      {claim.quantity}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      {claim.status === "collected" ? (
                        <span className="text-[var(--color-primary)]">Collected</span>
                      ) : claim.status === "reserved" ? (
                        <span className="text-[var(--color-warning)]">Awaiting Pickup</span>
                      ) : (
                        <span className="text-[var(--color-text-muted)]">Cancelled</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-muted)] tabular-nums">
                      {new Date(claim.createdAtMs).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
