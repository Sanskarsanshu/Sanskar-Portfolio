"use client";

import { useEffect, useRef, useState } from "react";
import { Eye } from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";

const SESSION_KEY = "sanskar-portfolio-visit-counted";
// Module-level guard prevents React StrictMode dev double-mount from double-incrementing
let inFlightVisitPromise: Promise<number | null> | null = null;

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}k`;
  return new Intl.NumberFormat("en-US").format(n);
}

export default function ViewCounter() {
  const { palette } = useSeason();
  const [views, setViews] = useState<number | null>(null);
  const [displayViews, setDisplayViews] = useState<number>(0);
  const [justIncremented, setJustIncremented] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const animFromRef = useRef(0);

  // Smooth cubic ease-out rolling count animation
  useEffect(() => {
    if (views === null) return;
    const from = animFromRef.current;
    const to = views;
    if (from === to) {
      setDisplayViews(to);
      return;
    }

    const duration = Math.min(900, Math.max(320, Math.abs(to - from) * 18));
    const start = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(from + (to - from) * eased);
      setDisplayViews(val);
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        animFromRef.current = to;
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [views]);

  // Register visit once per browser session (POST), otherwise read live count (GET)
  useEffect(() => {
    let active = true;

    const loadViews = async () => {
      let alreadyCounted = false;
      try {
        alreadyCounted = sessionStorage.getItem(SESSION_KEY) === "1";
      } catch {
        alreadyCounted = false;
      }

      if (!inFlightVisitPromise) {
        inFlightVisitPromise = fetch("/api/views", {
          method: alreadyCounted ? "GET" : "POST",
          cache: "no-store",
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (typeof data?.views === "number") {
              if (!alreadyCounted) {
                try {
                  sessionStorage.setItem(SESSION_KEY, "1");
                } catch {}
              }
              return data.views as number;
            }
            return null;
          })
          .catch(() => null);
      }

      const count = await inFlightVisitPromise;
      if (active && count !== null) {
        setViews(count);
        if (!alreadyCounted) {
          setJustIncremented(true);
          window.setTimeout(() => {
            if (active) setJustIncremented(false);
          }, 1800);
        }
      }
    };

    loadViews();
    return () => {
      active = false;
    };
  }, []);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const res = await fetch("/api/views", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (typeof data?.views === "number") {
          setViews(data.views);
        }
      }
    } catch {
      // ignore
    } finally {
      setRefreshing(false);
    }
  };

  const fullFormatted =
    views !== null ? new Intl.NumberFormat("en-US").format(views) : "—";

  return (
    <button
      type="button"
      onClick={handleRefresh}
      data-cursor="hover"
      data-tubes-ignore
      title={
        views !== null
          ? `${fullFormatted} total portfolio visits · Click to refresh`
          : "Loading portfolio visits..."
      }
      aria-label={
        views !== null
          ? `${fullFormatted} portfolio visits`
          : "Loading portfolio visits"
      }
      className="group relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-[11px] font-mono tracking-wider transition-all duration-200 border bg-ink-1/80 hover:bg-ink-2/90 backdrop-blur-md cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1"
      style={{
        borderColor: justIncremented
          ? palette.accent
          : "rgba(166, 197, 228, 0.25)",
      }}
    >
      <Eye
        className={`size-3.5 transition-transform duration-300 group-hover:scale-110 ${
          refreshing ? "animate-pulse" : ""
        }`}
        style={{ color: palette.accent }}
        aria-hidden
      />
      <span className="tabular-nums font-semibold text-ice-50">
        {views !== null ? formatCompact(displayViews) : "···"}
      </span>
      <span className="hidden lg:inline text-[10px] uppercase tracking-[0.14em] text-ice-300/80">
        {views === 1 ? "visit" : "visits"}
      </span>
    </button>
  );
}
