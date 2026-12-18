"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type MicrographCanvasProps = {
  className?: string;
  showMasks?: boolean;
  showTracks?: boolean;
  frame?: number;
  label?: string;
};

type Pore = {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rotation: number;
  alpha: number;
};

function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

export function MicrographCanvas({
  className,
  showMasks = true,
  showTracks = true,
  frame = 942,
  label = "PEEK-CF-07 · 380°C",
}: MicrographCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let animationFrame = 0;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = rect.width;
      const height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      const context = canvas.getContext("2d");
      if (!context) return;

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);

      const backdrop = context.createLinearGradient(0, 0, width, height);
      backdrop.addColorStop(0, "#101918");
      backdrop.addColorStop(0.55, "#17201e");
      backdrop.addColorStop(1, "#0b1211");
      context.fillStyle = backdrop;
      context.fillRect(0, 0, width, height);

      const pixels = context.createImageData(
        Math.ceil(width * dpr),
        Math.ceil(height * dpr),
      );
      const data = pixels.data;
      for (let y = 0; y < pixels.height; y += 1) {
        for (let x = 0; x < pixels.width; x += 1) {
          const grain =
            Math.sin(x * 0.083 + Math.sin(y * 0.018) * 2.2) * 8 +
            Math.cos(y * 0.061 + x * 0.012) * 7 +
            Math.sin((x + y) * 0.23) * 3;
          const ridge =
            Math.max(0, Math.sin(x * 0.025 + y * 0.008) - 0.72) * 42;
          const index = (y * pixels.width + x) * 4;
          const value = 29 + grain + ridge;
          data[index] = Math.max(9, value * 0.82);
          data[index + 1] = Math.max(12, value * 0.95);
          data[index + 2] = Math.max(10, value * 0.88);
          data[index + 3] = 255;
        }
      }
      context.putImageData(pixels, 0, 0);

      const random = createRandom(1127 + frame);
      const pores: Pore[] = Array.from({ length: 30 }, () => ({
        x: random() * width,
        y: random() * height,
        rx: 8 + random() * 34,
        ry: 5 + random() * 24,
        rotation: random() * Math.PI,
        alpha: 0.75 + random() * 0.25,
      }));

      pores.forEach((pore, index) => {
        context.save();
        context.translate(pore.x, pore.y);
        context.rotate(pore.rotation);

        const poreGradient = context.createRadialGradient(0, 0, 2, 0, 0, pore.rx);
        poreGradient.addColorStop(0, `rgba(3, 8, 7, ${pore.alpha})`);
        poreGradient.addColorStop(0.75, `rgba(4, 10, 9, ${pore.alpha})`);
        poreGradient.addColorStop(1, "rgba(4, 10, 9, 0)");
        context.fillStyle = poreGradient;
        context.beginPath();
        context.ellipse(0, 0, pore.rx, pore.ry, 0, 0, Math.PI * 2);
        context.fill();

        if (showMasks) {
          context.fillStyle = "rgba(15, 159, 145, 0.16)";
          context.strokeStyle = "rgba(57, 211, 193, 0.72)";
          context.lineWidth = index % 4 === 0 ? 1.4 : 0.85;
          context.beginPath();
          context.ellipse(0, 0, pore.rx, pore.ry, 0, 0, Math.PI * 2);
          context.fill();
          context.stroke();
        }

        context.restore();

        if (showTracks && index % 4 === 0) {
          context.strokeStyle = "rgba(237, 166, 75, 0.76)";
          context.lineWidth = 1;
          context.setLineDash([3, 4]);
          context.beginPath();
          context.moveTo(pore.x - pore.rx * 2.3, pore.y + pore.ry * 1.4);
          context.quadraticCurveTo(
            pore.x - pore.rx * 0.2,
            pore.y - pore.ry * 0.8,
            pore.x,
            pore.y,
          );
          context.stroke();
          context.setLineDash([]);

          context.fillStyle = "rgba(246, 190, 111, 0.92)";
          context.beginPath();
          context.arc(pore.x - pore.rx * 2.3, pore.y + pore.ry * 1.4, 2, 0, Math.PI * 2);
          context.fill();
        }
      });

      context.strokeStyle = "rgba(255,255,255,0.05)";
      context.lineWidth = 1;
      for (let x = 80; x < width; x += 80) {
        context.beginPath();
        context.moveTo(x, 0);
        context.lineTo(x, height);
        context.stroke();
      }
      for (let y = 80; y < height; y += 80) {
        context.beginPath();
        context.moveTo(0, y);
        context.lineTo(width, y);
        context.stroke();
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      cancelAnimationFrame(animationFrame);
      animationFrame = requestAnimationFrame(draw);
    });

    resizeObserver.observe(canvas);
    draw();

    return () => {
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
    };
  }, [frame, showMasks, showTracks]);

  return (
    <div className={cn("relative min-h-64 overflow-hidden bg-[#101918]", className)}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-x-0 top-0 flex items-start justify-between bg-gradient-to-b from-black/45 to-transparent p-4 text-[11px] font-medium tracking-[0.08em] text-white/62">
        <span>{label}</span>
        <span>FRAME {String(frame).padStart(4, "0")}</span>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/55 to-transparent p-4 text-[10px] text-white/58">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <i className="h-2 w-2 border border-[#39d3c1] bg-[#0f9f91]/30" />
            孔隙掩膜
          </span>
          {showTracks && (
            <span className="inline-flex items-center gap-1.5">
              <i className="h-px w-4 border-t border-dashed border-[#eda64b]" />
              轨迹
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="h-1 w-12 bg-white/60" />
          <span>200 µm</span>
        </div>
      </div>
    </div>
  );
}
