"use client";

import React, { useEffect, useRef } from "react";

type TubesCursorInstance = {
  tubes: {
    setColors: (colors: string[]) => void;
    setLightsColors: (colors: string[]) => void;
  };
  dispose?: () => void;
};

type TubesCursorFactory = (
  canvas: HTMLCanvasElement,
  options?: {
    tubes?: {
      colors?: string[];
      lights?: {
        intensity?: number;
        colors?: string[];
      };
    };
  }
) => TubesCursorInstance;

export interface TubesCursorProps {
  /** When true, renders only a non-blocking fullscreen overlay canvas with screen blending. */
  overlay?: boolean;
  /** Randomize tube and light colors on background clicks. */
  randomizeOnClick?: boolean;
  /** Optional custom className for the canvas (overlay mode) or wrapper (standalone mode). */
  className?: string;
}

const TUBES_MODULE_URL =
  "https://cdn.jsdelivr.net/npm/threejs-components@0.0.19/build/cursors/tubes1.min.js";

const randomColors = (count: number): string[] =>
  new Array(count)
    .fill(0)
    .map(
      () =>
        "#" +
        Math.floor(Math.random() * 16777215)
          .toString(16)
          .padStart(6, "0")
    );

// Runtime ES module import that bypasses Next.js/webpack static URL resolution
function loadTubesModule(): Promise<{ default: TubesCursorFactory }> {
  const importer = new Function("u", "return import(u)") as (
    u: string
  ) => Promise<{ default: TubesCursorFactory }>;
  return importer(TUBES_MODULE_URL);
}

export default function TubesCursor({
  overlay = false,
  randomizeOnClick = true,
  className = "",
}: TubesCursorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const appRef = useRef<TubesCursorInstance | null>(null);

  useEffect(() => {
    let cancelled = false;

    // Delay initialization slightly so the canvas has final painted dimensions
    // and avoids the "Computed radius is NaN" race condition.
    const initTimer = window.setTimeout(() => {
      loadTubesModule()
        .then((mod) => {
          if (cancelled || !canvasRef.current) return;
          const createTubes = mod.default;
          const app = createTubes(canvasRef.current, {
            tubes: {
              colors: ["#5e72e4", "#8965e0", "#f5365c"],
              lights: {
                intensity: 200,
                colors: ["#21d4fd", "#b721ff", "#f4d03f", "#11cdef"],
              },
            },
          });
          appRef.current = app;
        })
        .catch((err) => {
          console.error("Failed to load TubesCursor module:", err);
        });
    }, 100);

    return () => {
      cancelled = true;
      window.clearTimeout(initTimer);
      if (appRef.current && typeof appRef.current.dispose === "function") {
        try {
          appRef.current.dispose();
        } catch {
          // Ignore teardown errors if WebGL context already lost
        }
      }
      appRef.current = null;
    };
  }, []);

  const randomize = () => {
    if (!appRef.current) return;
    appRef.current.tubes.setColors(randomColors(3));
    appRef.current.tubes.setLightsColors(randomColors(4));
  };

  // In overlay mode, clicking non-interactive page areas smoothly shuffles colors
  useEffect(() => {
    if (!overlay || !randomizeOnClick) return;
    const onWindowClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, a, input, textarea, [data-tubes-ignore]")) {
        return;
      }
      randomize();
    };
    window.addEventListener("click", onWindowClick);
    return () => window.removeEventListener("click", onWindowClick);
  }, [overlay, randomizeOnClick]);

  if (overlay) {
    // IMPORTANT: threejs-components initializes with `size: "parent"` and
    // measures `canvas.parentNode.offsetWidth / offsetHeight`. Wrapping the
    // canvas in a fixed 100vw×100vh container prevents it from sizing to
    // document.body's full multi-screen scroll height (~15,000px).
    return (
      <div
        aria-hidden="true"
        style={{ contain: "strict" }}
        className={`fixed inset-0 z-[1] w-screen h-screen pointer-events-none overflow-hidden mix-blend-screen ${className}`}
      >
        <canvas ref={canvasRef} className="block w-full h-full pointer-events-none" />
      </div>
    );
  }

  return (
    <div
      onClick={randomizeOnClick ? randomize : undefined}
      className={`h-screen w-screen bg-black overflow-hidden cursor-pointer ${className}`}
    >
      <canvas ref={canvasRef} className="fixed inset-0 z-0 w-full h-full" />
      <div className="relative h-full flex flex-col items-center justify-center gap-2.5 z-10">
        <h1 className="m-0 p-0 text-white text-[80px] font-bold uppercase leading-none select-none [text-shadow:0_0_20px_rgba(0,0,0,1)]">
          Tubes
        </h1>
        <h2 className="m-0 p-0 text-white text-[60px] font-medium uppercase leading-none select-none [text-shadow:0_0_20px_rgba(0,0,0,1)]">
          Cursor
        </h2>
        <p className="m-0 p-0 text-white text-xl leading-none select-none [text-shadow:0_0_20px_rgba(0,0,0,1)]">
          Click to change colors
        </p>
      </div>
    </div>
  );
}
