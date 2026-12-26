"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Sparkles } from "lucide-react";
import TubesCursor from "@/components/ui/tubes-curor";

const STORAGE_KEY = "portfolio-tubes-cursor";

interface TubesCursorContextValue {
  enabled: boolean;
  toggle: () => void;
  setEnabled: (next: boolean) => void;
}

const TubesCursorContext = createContext<TubesCursorContextValue>({
  enabled: false,
  toggle: () => {},
  setEnabled: () => {},
});

export function useTubesCursor() {
  return useContext(TubesCursorContext);
}

export function TubesCursorProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [enabled, setEnabledState] = useState(false);

  // Hydrate preference on mount (enabled by default on hover-capable desktop
  // unless user explicitly turned it off).
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "on") {
        setEnabledState(true);
      } else if (saved === "off") {
        setEnabledState(false);
      } else if (!window.matchMedia("(hover: none)").matches) {
        setEnabledState(true);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const setEnabled = useCallback((next: boolean) => {
    setEnabledState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const toggle = useCallback(() => {
    setEnabledState((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }, []);

  return (
    <TubesCursorContext.Provider value={{ enabled, toggle, setEnabled }}>
      {children}
      {enabled && <TubesCursor overlay randomizeOnClick />}
    </TubesCursorContext.Provider>
  );
}

export function TubesCursorToggle({ className = "" }: { className?: string }) {
  const { enabled, toggle } = useTubesCursor();

  return (
    <button
      type="button"
      onClick={toggle}
      data-cursor="hover"
      data-tubes-ignore
      aria-pressed={enabled}
      aria-label={enabled ? "Turn Tubes Cursor off" : "Turn Tubes Cursor on"}
      title={enabled ? "Tubes Cursor: ON" : "Tubes Cursor: OFF"}
      className={`frost-btn !p-0 w-9 h-9 rounded-full justify-center group transition-all duration-300 ${
        enabled
          ? "!border-[#8965e0]/70 !text-[#21d4fd] shadow-[0_0_16px_-4px_rgba(137,101,224,0.75)]"
          : "text-ice-300 hover:text-ice-50"
      } ${className}`}
    >
      <Sparkles
        className={`size-4 transition-transform duration-300 group-hover:scale-110 ${
          enabled ? "text-[#21d4fd]" : "opacity-75 group-hover:opacity-100"
        }`}
      />
    </button>
  );
}
