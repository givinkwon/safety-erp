"use client";

import { useEffect, useState } from "react";

import QRCode from "qrcode";

type QrCodeImageProps = {
  value: string;
};

export function QrCodeImage({ value }: QrCodeImageProps) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let disposed = false;
    void QRCode.toDataURL(value, {
      margin: 1,
      width: 180,
      color: { dark: "#231f1a", light: "#ffffff" }
    }).then((next) => {
      if (!disposed) setSrc(next);
    });
    return () => {
      disposed = true;
    };
  }, [value]);

  if (!src) return <p className="muted">QR 생성 중...</p>;
  return <img src={src} alt="모바일 진입 QR" className="qr-image" />;
}
