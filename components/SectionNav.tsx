"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";

// Vertical dots fixed to the right edge that highlight the current section
// using the same `data-kb-section` markers the 3D scene already observes.
// Click a dot → smooth scroll (Lenis is wrapping the document, so a regular
// scrollIntoView gets intercepted and animated by Lenis). Hidden on small
// screens to avoid crowding the keyboard.
export default function SectionNav() {
  const [active, setActive] = useState<string>("hero");
  const { t } = useLanguage();

  const SECTIONS = [
    { id: "hero", label: t("nav.home") },
    { id: "stack", label: t("nav.stack") },
    { id: "experience", label: t("nav.experience") },
    { id: "project1", label: `${t("nav.project")} 01` },
    { id: "project2", label: `${t("nav.project")} 02` },
    { id: "project3", label: `${t("nav.project")} 03` },
    { id: "project4", label: `${t("nav.project")} 04` },
    { id: "other-projects", label: "Featured" },
    { id: "certificates", label: "Certificates" },
    { id: "contact", label: t("nav.contact") },
  ];

  useEffect(() => {
    const ids = [
      "hero",
      "stack",
      "experience",
      "project1",
      "project2",
      "project3",
      "project4",
      "other-projects",
      "certificates",
      "contact",
    ];
    const evaluate = () => {
      const els = ids
        .map((id) =>
          document.querySelector<HTMLElement>(`[data-kb-section="${id}"]`)
        )
        .filter((el): el is HTMLElement => el !== null);

      const vh = Math.max(1, window.innerHeight);
      let best: { id: string; score: number } | null = null;
      for (const el of els) {
        const id = el.dataset.kbSection;
        if (!id) continue;
        const rect = el.getBoundingClientRect();
        const visiblePx = Math.max(
          0,
          Math.min(rect.bottom, vh) - Math.max(rect.top, 0)
        );
        const coverage = visiblePx / vh;
        const score =
          id === "other-projects" && coverage > 0.38
            ? coverage + 0.15
            : coverage;
        if (!best || score > best.score) {
          best = { id, score };
        }
      }
      if (best && best.score > 0) setActive(best.id);
    };

    const obs = new IntersectionObserver(evaluate, {
      threshold: [0, 0.05, 0.1, 0.25, 0.5, 0.75, 1],
    });
    const observeAll = () => {
      obs.disconnect();
      for (const id of ids) {
        const el = document.querySelector<HTMLElement>(`[data-kb-section="${id}"]`);
        if (el) obs.observe(el);
      }
    };
    observeAll();

    const mut = new MutationObserver(() => {
      observeAll();
      evaluate();
    });
    mut.observe(document.body, { childList: true, subtree: true });

    window.addEventListener("scroll", evaluate, { passive: true });
    window.addEventListener("resize", evaluate, { passive: true });
    evaluate();

    return () => {
      obs.disconnect();
      mut.disconnect();
      window.removeEventListener("scroll", evaluate);
      window.removeEventListener("resize", evaluate);
    };
  }, []);

  const goTo = (id: string) => {
    const target = document.querySelector<HTMLElement>(
      `[data-kb-section="${id}"]`
    );
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <nav
      aria-label={t("nav.aria")}
      className="hidden md:flex fixed right-6 top-1/2 -translate-y-1/2 z-40 flex-col gap-3 pointer-events-auto"
    >
      {SECTIONS.map((s) => {
        const isActive = active === s.id;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => goTo(s.id)}
            data-cursor="hover"
            className="group relative flex items-center gap-3"
            aria-label={s.label}
            aria-current={isActive ? "true" : undefined}
          >
            <span
              className={`text-[10px] uppercase tracking-[0.25em] text-ice-200 transition-all duration-300 ${
                isActive
                  ? "opacity-100 -translate-x-1"
                  : "opacity-0 translate-x-2 group-hover:opacity-80 group-hover:translate-x-0"
              }`}
            >
              {s.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-300 ${
                isActive
                  ? "w-2.5 h-2.5 bg-ice-100 shadow-[0_0_12px_rgba(234,242,251,0.6)]"
                  : "w-1.5 h-1.5 bg-ice-500/60 group-hover:bg-ice-200"
              }`}
            />
          </button>
        );
      })}
    </nav>
  );
}
