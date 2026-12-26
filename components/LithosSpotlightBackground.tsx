"use client";

import { useEffect, useRef } from "react";

export const LITHOS_BG_ID = "lithos-spotlight";

const BG_IMAGE_1 =
  "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260609_195923_b0ba8ace-1d1d-4f2c-9a28-1ab84b330680.png&w=1280&q=85";

const BG_IMAGE_2 =
  "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260609_201152_bba90a12-bf12-459f-91f0-51f237dbaf3b.png&w=1280&q=85";

const SPOTLIGHT_R = 260;

// Exact 6-stop soft circular mask matching Lithos's spotlight falloff,
// driven by GPU-composited CSS variables instead of per-frame canvas.toDataURL()
// so the reveal runs at native refresh rate with 0% CPU overhead when idle.
const SPOTLIGHT_MASK = `radial-gradient(circle ${SPOTLIGHT_R}px at var(--mx, -999px) var(--my, -999px), rgba(255,255,255,1) 0%, rgba(255,255,255,1) 40%, rgba(255,255,255,0.75) 60%, rgba(255,255,255,0.4) 75%, rgba(255,255,255,0.12) 88%, rgba(255,255,255,0) 100%)`;

const SPOTLIGHT_RIM = `radial-gradient(circle ${SPOTLIGHT_R}px at var(--mx, -999px) var(--my, -999px), rgba(232,112,42,0.06) 0%, rgba(255,236,214,0.03) 55%, rgba(0,0,0,0) 100%)`;

export default function LithosSpotlightBackground() {
  const revealWrapRef = useRef<HTMLDivElement | null>(null);
  const rimRef = useRef<HTMLDivElement | null>(null);

  // Preload both textures immediately so there is zero flash on reveal
  useEffect(() => {
    const img1 = new window.Image();
    img1.src = BG_IMAGE_1;
    const img2 = new window.Image();
    img2.src = BG_IMAGE_2;
  }, []);

  useEffect(() => {
    const revealEl = revealWrapRef.current;
    const rimEl = rimRef.current;
    if (!revealEl || !rimEl) return;

    const mouse = { x: -999, y: -999 };
    const smooth = { x: -999, y: -999 };
    let active = false;
    let hasEntered = false;
    let rafId = 0;
    let lastTime = performance.now();

    const applyCoords = (x: number, y: number) => {
      const px = `${x.toFixed(1)}px`;
      const py = `${y.toFixed(1)}px`;
      revealEl.style.setProperty("--mx", px);
      revealEl.style.setProperty("--my", py);
      rimEl.style.setProperty("--mx", px);
      rimEl.style.setProperty("--my", py);
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Frame-rate-independent equivalent of 0.1 lerp at 60fps
      const alpha = 1 - Math.pow(0.9, dt * 60);
      smooth.x += (mouse.x - smooth.x) * alpha;
      smooth.y += (mouse.y - smooth.y) * alpha;
      applyCoords(smooth.x, smooth.y);

      const dx = Math.abs(mouse.x - smooth.x);
      const dy = Math.abs(mouse.y - smooth.y);
      if (dx > 0.15 || dy > 0.15) {
        rafId = requestAnimationFrame(tick);
      } else {
        smooth.x = mouse.x;
        smooth.y = mouse.y;
        applyCoords(smooth.x, smooth.y);
      }
    };

    const ensureLoop = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!hasEntered) {
        hasEntered = true;
        smooth.x = e.clientX;
        smooth.y = e.clientY;
        applyCoords(smooth.x, smooth.y);
      }
      if (!active) {
        active = true;
        revealEl.style.opacity = "1";
        rimEl.style.opacity = "1";
      }
      ensureLoop();
    };

    const onPointerLeave = () => {
      active = false;
      revealEl.style.opacity = "0";
      rimEl.style.opacity = "0";
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("blur", onPointerLeave);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
    };
  }, []);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden pointer-events-none select-none">
      {/* Base geology layer — slow Ken Burns zoom-out */}
      <div
        className="absolute inset-0 bg-center bg-cover bg-no-repeat lithos-hero-zoom"
        style={{ backgroundImage: `url("${BG_IMAGE_1}")` }}
      />

      {/* Masked reveal wrapper — fixed to viewport coordinates for exact cursor tracking */}
      <div
        ref={revealWrapRef}
        className="absolute inset-0 transition-opacity duration-300 ease-out"
        style={{
          opacity: 0,
          maskImage: SPOTLIGHT_MASK,
          WebkitMaskImage: SPOTLIGHT_MASK,
          maskSize: "100% 100%",
          WebkitMaskSize: "100% 100%",
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
        }}
      >
        {/* Identical Ken Burns zoom-out keeps both strata layers 100% pixel-aligned */}
        <div
          className="absolute inset-0 bg-center bg-cover bg-no-repeat lithos-hero-zoom"
          style={{ backgroundImage: `url("${BG_IMAGE_2}")` }}
        />
      </div>

      {/* Subtle warm subsurface glow trailing the spotlight */}
      <div
        ref={rimRef}
        className="absolute inset-0 transition-opacity duration-300 ease-out"
        style={{
          opacity: 0,
          backgroundImage: SPOTLIGHT_RIM,
        }}
      />

      <style jsx>{`
        @keyframes lithosHeroZoom {
          0% {
            transform: scale(1.12);
          }
          100% {
            transform: scale(1);
          }
        }
        .lithos-hero-zoom {
          animation: lithosHeroZoom 1.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          will-change: transform;
        }
        @media (prefers-reduced-motion: reduce) {
          .lithos-hero-zoom {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
