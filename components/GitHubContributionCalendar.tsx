"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSeason } from "@/components/SeasonProvider";
import type { SeasonId } from "@/lib/seasons";
import type { GitHubContributionsPayload } from "@/app/api/github-contributions/route";
import ContributionSkyline, {
  SkylineCubeIcon,
  SkylineGridIcon,
  type Skyline3DStyle,
  type SkylineView,
} from "@/components/ui/contribution-skyline";

const AVAILABLE_YEARS = [2026, 2025, 2024, 2023] as const;
type YearOption = (typeof AVAILABLE_YEARS)[number];

// Seasonal palettes mapped to 5 contribution levels (0 = dark empty, 1-4 = increasing intensity)
const SEASON_CALENDAR_THEMES: Record<SeasonId, string[]> = {
  winter: ["#0f131a", "#183f5e", "#205c8c", "#3684c7", "#65b4f7"],
  spring: ["#0a160d", "#1b4d27", "#256d38", "#389a50", "#60d47d"],
  summer: ["#0f131a", "#4d2800", "#8a4b08", "#c97210", "#ff9c2f"],
  autumn: ["#140809", "#4d1912", "#7a281c", "#b3412b", "#e07230"],
  gallery: ["#0f131a", "#3b0764", "#6b21a8", "#a855f7", "#c084fc"],
};

export default function GitHubContributionCalendar() {
  const { palette } = useSeason();
  const [selectedYear, setSelectedYear] = useState<YearOption>(2026);
  const [view, setView] = useState<SkylineView>("3d");
  const [threeDStyle, setThreeDStyle] = useState<Skyline3DStyle>("skyline");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);

  // Contribution data states
  const [data, setData] = useState<GitHubContributionsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSwitching, setIsSwitching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSuccessfulDate, setLastSuccessfulDate] = useState<string | null>(null);

  // In-memory client cache: year -> payload
  const cacheRef = useRef<Record<number, GitHubContributionsPayload>>({});
  const hasDataRef = useRef(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Fetch contribution data for a specific year
  const loadYearData = useCallback(async (year: YearOption, bypassCache = false) => {
    // Check client in-memory cache first
    if (!bypassCache && cacheRef.current[year]) {
      setData(cacheRef.current[year]);
      hasDataRef.current = true;
      setError(null);
      setIsSwitching(false);
      setLoading(false);
      return;
    }

    if (hasDataRef.current) {
      setIsSwitching(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const res = await fetch(`/api/github-contributions?year=${year}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        setError(errData?.error || `Failed to load ${year} contributions (HTTP ${res.status})`);
        return;
      }
      const payload: GitHubContributionsPayload = await res.json();

      // Store in client cache
      cacheRef.current[year] = payload;
      setData(payload);
      hasDataRef.current = true;
      setLastSuccessfulDate(payload.lastUpdated);
      setError(null);
    } catch (err) {
      // Use console.warn instead of console.error to prevent Next.js dev overlay from hijacking it
      console.warn(`[GitHubContributionCalendar] Fetch error:`, err);
      setError(err instanceof Error ? err.message : "GitHub contributions unavailable");
    } finally {
      setLoading(false);
      setIsSwitching(false);
    }
  }, []);

  // Initial load & year change
  useEffect(() => {
    loadYearData(selectedYear);
  }, [selectedYear, loadYearData]);

  // Click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [dropdownOpen]);

  // Keyboard accessibility for dropdown
  const handleButtonKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setDropdownOpen(true);
      setFocusedIndex(AVAILABLE_YEARS.indexOf(selectedYear));
    } else if (e.key === "Escape") {
      setDropdownOpen(false);
    }
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      setDropdownOpen(false);
      buttonRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocusedIndex((prev) => (prev + 1) % AVAILABLE_YEARS.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocusedIndex((prev) => (prev - 1 + AVAILABLE_YEARS.length) % AVAILABLE_YEARS.length);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (focusedIndex >= 0 && focusedIndex < AVAILABLE_YEARS.length) {
        const year = AVAILABLE_YEARS[focusedIndex];
        setSelectedYear(year);
        setDropdownOpen(false);
        buttonRef.current?.focus();
      }
    } else if (e.key === "Tab") {
      setDropdownOpen(false);
    }
  };

  // Seasonal shades for empty cell + 4 active levels
  const { emptyColor, activePalette } = useMemo(() => {
    const shades = SEASON_CALENDAR_THEMES[palette.id] || SEASON_CALENDAR_THEMES.winter;
    return {
      emptyColor: shades[0],
      activePalette: {
        light: shades.slice(1),
        dark: shades.slice(1),
      },
    };
  }, [palette.id]);

  // Map API contribution entries into ContributionSkyline format
  const skylineData = useMemo(() => {
    if (!data?.contributions) return undefined;
    return data.contributions.map((d) => ({ date: d.date, count: d.count }));
  }, [data]);

  // Dynamic button label
  const buttonLabel = selectedYear === 2026 ? "Past 12 Months" : `${selectedYear}`;

  const threeDOptions: { id: Skyline3DStyle; label: string; dot: string }[] = useMemo(
    () => [
      { id: "skyline", label: "Skyline", dot: activePalette.dark[3] },
      { id: "beach", label: "Beach", dot: "#dcc59c" },
      { id: "zoo", label: "Zoo", dot: "#7d9360" },
    ],
    [activePalette]
  );

  return (
    <div
      className="relative flex flex-col justify-center items-center w-full"
      style={{
        ["--color-background" as string]: "var(--ink-0)",
        ["--color-foreground" as string]: "var(--ice-50)",
        ["--color-border" as string]: "var(--ink-3)",
        ["--color-muted-foreground" as string]: "var(--ice-400)",
      }}
    >
      {/* Calendar Header — exact portfolio design with integrated 2D/3D switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full mb-5 relative z-20">
        <div className="flex items-center gap-2.5">
          <h3 className="text-xl sm:text-2xl font-bold text-ice-50">Contribution Calendar</h3>
          {isSwitching && (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-ink-2/60 border border-ink-3 text-[11px] font-mono text-ice-400 animate-pulse">
              <svg className="w-3 h-3 animate-spin text-ice-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              <span>Updating...</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 3D Style Selector (Skyline / Beach / Zoo) — nested cleanly inside the 3D mode */}
          <AnimatePresence initial={false}>
            {view === "3d" && (
              <motion.div
                initial={{ opacity: 0, scale: 0.94, x: 6 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.94, x: 6 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                role="group"
                aria-label="3D visualization style"
                data-tubes-ignore
                className="inline-flex items-center gap-0.5 rounded-lg bg-ink-0/60 border border-ink-3/80 p-0.5 shadow-sm"
              >
                {threeDOptions.map((opt) => {
                  const active = threeDStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-cursor="hover"
                      data-tubes-ignore
                      aria-pressed={active}
                      onClick={() => setThreeDStyle(opt.id)}
                      className={`relative px-2.5 py-1 rounded-md text-[11px] font-mono flex items-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? "text-ice-50"
                          : "text-ice-400 hover:text-ice-100"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="contribution-3d-style-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-md bg-ink-2/95 border border-ink-3/80 shadow-sm"
                        />
                      )}
                      <span
                        className="relative z-10 w-2 h-2 rounded-full shrink-0 ring-1 ring-white/15"
                        style={{ backgroundColor: opt.dot }}
                      />
                      <span className="relative z-10">{opt.label}</span>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>

          {/* 2D Flat Heatmap / 3D View Segmented Toggle */}
          <div
            role="group"
            aria-label="Contribution chart view"
            data-tubes-ignore
            className="relative inline-flex rounded-lg bg-ink-0/60 border border-ink-3/80 p-0.5 shadow-sm"
          >
            <span
              aria-hidden="true"
              className="absolute top-0.5 bottom-0.5 left-0.5 w-8 rounded-md bg-ice-50 transition-transform duration-500 motion-reduce:transition-none"
              style={{
                transform: view === "3d" ? "translateX(100%)" : "translateX(0%)",
                transitionTimingFunction: "cubic-bezier(0.65, 0, 0.35, 1)",
              }}
            />
            {(
              [
                { id: "2d", label: "Flat heat map", icon: <SkylineGridIcon /> },
                { id: "3d", label: "3D view", icon: <SkylineCubeIcon /> },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-cursor="hover"
                data-tubes-ignore
                aria-pressed={view === opt.id}
                aria-label={opt.label}
                title={opt.label}
                onClick={() => setView(opt.id)}
                className="relative z-10 grid h-7 w-8 cursor-pointer place-items-center rounded-md border-0 bg-transparent p-0 transition-colors duration-500 motion-reduce:transition-none"
                style={{
                  color: view === opt.id ? "var(--ink-0)" : "var(--ice-400)",
                }}
              >
                {opt.icon}
              </button>
            ))}
          </div>

          {/* Year Selector Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              ref={buttonRef}
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              onKeyDown={handleButtonKeyDown}
              aria-haspopup="listbox"
              aria-expanded={dropdownOpen}
              aria-label={`Select contribution year. Currently viewing ${buttonLabel}`}
              className="px-3 py-1.5 rounded-lg bg-ink-0/60 hover:bg-ink-2/60 border border-ink-3/80 hover:border-ice-400/50 text-xs font-mono text-ice-300 hover:text-ice-100 transition-all flex items-center gap-2 focus:outline-none focus:ring-1 focus:ring-ice-400/50 shadow-sm cursor-pointer"
            >
              <span>{buttonLabel}</span>
              <svg
                className={`w-3.5 h-3.5 text-ice-400 transition-transform duration-200 ${
                  dropdownOpen ? "rotate-180" : ""
                }`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {/* Dropdown Menu */}
            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -4 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  role="listbox"
                  aria-label="Contribution years"
                  onKeyDown={handleMenuKeyDown}
                  className="absolute right-0 top-full mt-2 w-40 rounded-xl bg-ink-0/95 backdrop-blur-xl border border-ink-3/90 shadow-2xl p-1.5 z-50 focus:outline-none"
                  tabIndex={-1}
                >
                  {AVAILABLE_YEARS.map((year, idx) => {
                    const isSelected = selectedYear === year;
                    const isFocused = focusedIndex === idx;
                    return (
                      <button
                        key={year}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setSelectedYear(year);
                          setDropdownOpen(false);
                          buttonRef.current?.focus();
                        }}
                        onMouseEnter={() => setFocusedIndex(idx)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-mono flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-ink-2/80 text-ice-50 font-medium"
                            : isFocused
                            ? "bg-ink-2/40 text-ice-200"
                            : "text-ice-300 hover:text-ice-100 hover:bg-ink-2/30"
                        }`}
                      >
                        <span>{year}</span>
                        {isSelected && (
                          <svg className="w-3.5 h-3.5 text-ice-400 animate-in fade-in zoom-in-75 duration-150" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Calendar Body or Error/Loading State */}
      <div className="w-full relative min-h-[160px] flex flex-col items-center justify-center">
        {error && !data ? (
          <div className="flex flex-col items-center justify-center p-6 text-center rounded-xl bg-ink-0/60 border border-ink-3 my-4 max-w-md w-full">
            <svg className="w-8 h-8 text-rose-400 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <h4 className="text-sm font-semibold text-ice-100 mb-1">GitHub contributions unavailable</h4>
            <p className="text-xs text-ice-400 mb-3 font-mono">
              {lastSuccessfulDate
                ? `Last successful data: ${new Date(lastSuccessfulDate).toLocaleDateString()}`
                : "Unable to retrieve contribution telemetry from GitHub API."}
            </p>
            <button
              type="button"
              onClick={() => loadYearData(selectedYear, true)}
              className="px-3.5 py-1.5 rounded-lg bg-ink-2 hover:bg-ink-3 text-xs font-mono text-ice-200 flex items-center gap-1.5 transition-colors cursor-pointer border border-ink-3 hover:border-ice-400/40"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
              </svg>
              <span>Retry</span>
            </button>
          </div>
        ) : loading && !data ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <svg className="w-6 h-6 text-ice-400 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12a9 9 0 1 1-6.219-8.56" />
            </svg>
            <p className="text-xs font-mono text-ice-400">Loading GitHub contribution telemetry...</p>
          </div>
        ) : (
          <div
            className={`w-full transition-opacity duration-200 ${
              isSwitching ? "opacity-60 pointer-events-none" : "opacity-100"
            }`}
          >
            {data && skylineData && (
              <ContributionSkyline
                embedded
                data={skylineData}
                endDate={data.lastDate}
                view={view}
                style3d={threeDStyle}
                onViewChange={setView}
                palette={activePalette}
                emptyColor={emptyColor}
                title={null}
                showToggle={false}
                showStats
                showLegend
                orbit
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
