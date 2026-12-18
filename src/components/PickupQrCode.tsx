import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

interface PickupQrCodeProps {
  code: string;
  size?: number;
}

export const PickupQrCode: React.FC<PickupQrCodeProps> = ({ code, size = 96 }) => {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(code, {
      width: size,
      margin: 1,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [code, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-lg bg-[var(--color-surface-subtle)] border border-[var(--color-border)] shrink-0"
        aria-hidden="true"
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt={`QR code for pickup code ${code}`}
      width={size}
      height={size}
      className="rounded-lg border border-[var(--color-border)] bg-white p-1 shrink-0"
    />
  );
};
