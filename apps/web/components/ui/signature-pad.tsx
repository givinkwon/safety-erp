"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";

type SignaturePadProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

function isImageDataUrl(value: string) {
  return /^data:image\//.test(value);
}

export function SignaturePad({ label, value, onChange }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "#231f1a";
    context.lineWidth = 2.4;
    context.lineCap = "round";
    context.lineJoin = "round";

    if (!isImageDataUrl(value)) return;

    const image = new Image();
    image.onload = () => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
    };
    image.src = value;
  }, [value]);

  function getPoint(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height
    };
  }

  function getContext() {
    return canvasRef.current?.getContext("2d") ?? null;
  }

  function saveCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onChange(canvas.toDataURL("image/png"));
  }

  return (
    <div className="field field-full">
      <div className="signature-pad-header">
        <span>{label}</span>
        <button type="button" className="secondary-button" onClick={() => onChange("")}>
          지우기
        </button>
      </div>
      <canvas
        ref={canvasRef}
        width={720}
        height={240}
        className="signature-canvas"
        onPointerDown={(event) => {
          const context = getContext();
          const point = getPoint(event);
          if (!context || !point) return;
          context.beginPath();
          context.moveTo(point.x, point.y);
          setIsDrawing(true);
        }}
        onPointerMove={(event) => {
          if (!isDrawing) return;
          const context = getContext();
          const point = getPoint(event);
          if (!context || !point) return;
          context.lineTo(point.x, point.y);
          context.stroke();
        }}
        onPointerUp={() => {
          if (!isDrawing) return;
          setIsDrawing(false);
          saveCanvas();
        }}
        onPointerLeave={() => {
          if (!isDrawing) return;
          setIsDrawing(false);
          saveCanvas();
        }}
      />
    </div>
  );
}
