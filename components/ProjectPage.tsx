"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HeroCarousel } from "@/components/ui/hero-carousel";
import { useLenis } from "lenis/react";
import { useLanguage } from "@/components/LanguageProvider";
import type { ProjectDetail } from "@/lib/projects";

type Props = {
  project: ProjectDetail | null;
  onBack: () => void;
};

/**
 * Full-viewport project showcase page.
 *
 * - HeroCarousel fills the ENTIRE screen as background.
 * - Project info (number, name, badge, description, stack) overlaid at
 *   the bottom-left ONLY on the first slide (index 0).
 * - Swipe to slide 2+ → project text fades out, carousel title shows.
 * - Back button pinned top-left at all times.
 */
export default function ProjectPage({ project, onBack }: Props) {
  const { t } = useLanguage();
  const lenis = useLenis();
  const open = project !== null;
  const [carouselIndex, setCarouselIndex] = useState(0);

  // Reset to first slide whenever a new project opens
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) setCarouselIndex(0);
  }, [open, project?.num]);

  // Freeze Lenis + page scroll while open
  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      lenis?.start();
      document.documentElement.style.overflow = prev;
    };
  }, [open, lenis]);

  // ESC to go back
  useEffect(() => {
    if (!open) return;
    const handle = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBack();
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [open, onBack]);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          key="project-page"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] bg-black text-white overflow-hidden"
        >
          {/* ── Full-bleed HeroCarousel — fills entire viewport ── */}
          <HeroCarousel
            items={[
              {
                id: "logo-slide",
                title: "",
                image: project.logo || "",
                accent: "#000000",
                credit: project.name,
              },
              ...project.media
            ]}
            index={carouselIndex}
            onIndexChange={setCarouselIndex}
            className="absolute inset-0 h-full w-full"
            autoplay
            autoplayDelay={5000}
          />

          {/* ── Top action bar — Back (top-left) + GitHub / Live (top-right), always visible across all slides ── */}
          <motion.button
            type="button"
            onClick={onBack}
            data-cursor="hover"
            data-tubes-ignore
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.25, duration: 0.4 }}
            className="absolute top-6 left-6 z-50 group flex items-center gap-2 rounded-full border border-white/15 bg-black/45 px-4 py-2 backdrop-blur-md font-mono text-[11px] uppercase tracking-[0.2em] text-white/80 hover:border-white/40 hover:bg-black/70 hover:text-white transition-all duration-300 cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              width="13"
              height="13"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="group-hover:-translate-x-0.5 transition-transform duration-300"
              aria-hidden
            >
              <path d="M19 12H5M12 5l-7 7 7 7" />
            </svg>
            Back
          </motion.button>

          {(project.github || project.url) && (
            <motion.div
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25, duration: 0.4 }}
              className="absolute top-6 right-6 z-50 flex items-center gap-2.5"
            >
              {project.github && (
                <a
                  href={project.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  data-cursor="hover"
                  data-tubes-ignore
                  aria-label={`View ${project.name} on GitHub`}
                  className="group inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/50 px-3.5 sm:px-4 py-2 backdrop-blur-md font-mono text-[11px] uppercase tracking-[0.16em] text-white/85 hover:border-white/50 hover:bg-white/15 hover:text-white transition-all duration-300"
                >
                  <svg
                    viewBox="0 0 16 16"
                    width="14"
                    height="14"
                    fill="currentColor"
                    className="transition-transform duration-300 group-hover:scale-110"
                    aria-hidden
                  >
                    <path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 005.47 7.59c.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
                  </svg>
                  <span className="hidden sm:inline">GitHub</span>
                </a>
              )}

              {project.url && (
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  data-cursor="hover"
                  data-tubes-ignore
                  aria-label={`Open ${project.name} live site`}
                  className="group inline-flex items-center gap-2 rounded-full border border-white/80 bg-white px-4 sm:px-5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-black shadow-[0_6px_24px_-6px_rgba(255,255,255,0.45)] hover:bg-white/90 hover:scale-[1.03] active:scale-95 transition-all duration-300"
                >
                  {/^https?:\/\//i.test(project.url) && (
                    <span className="relative flex h-2 w-2" aria-hidden>
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                    </span>
                  )}
                  <span>Live Site</span>
                  <svg
                    viewBox="0 0 24 24"
                    width="13"
                    height="13"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden
                  >
                    <path d="M7 17 17 7M7 7h10v10" />
                  </svg>
                </a>
              )}
            </motion.div>
          )}

          {/* ── Project info — only on slide 0, fades out on swipe ── */}
          <AnimatePresence>
            {carouselIndex === 0 && (
              <motion.div
                key="project-info-gradient"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="absolute inset-x-0 bottom-0 z-40 pointer-events-none"
                style={{
                  background:
                    "linear-gradient(to top, rgba(0,0,0,0.96) 0%, rgba(0,0,0,0.82) 28%, rgba(0,0,0,0.55) 52%, transparent 72%)",
                  paddingTop: "120px",
                }}
              >
                <motion.div
                  className="pointer-events-auto px-8 sm:px-12 md:px-16 pb-10 max-w-3xl"
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* Project name */}
                  <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-white leading-[0.95] mb-3">
                    {project.name}
                  </h1>

                  {/* Badge */}
                  {project.badge && (
                    <span className="inline-block mb-4 text-[10px] uppercase tracking-widest text-white/60 border border-white/25 rounded-full px-3 py-1">
                      {project.badge}
                    </span>
                  )}

                  {/* Description */}
                  <p className="text-white/75 text-sm sm:text-base leading-relaxed mb-6 max-w-2xl">
                    {project.details}
                  </p>

                  {/* Stack */}
                  <div className="mb-6">
                    <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40 mb-3">
                      {t("projects.stackLabel")}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {project.stack.map((s) => (
                        <span
                          key={s}
                          className="text-xs font-mono px-3 py-1.5 border border-white/15 text-white/70 hover:border-white/35 hover:text-white transition-colors duration-300 cursor-default"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Primary Action Buttons on Slide 0 */}
                  {(project.url || project.github) && (
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {project.url && (
                        <a
                          href={project.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          data-cursor="hover"
                          data-tubes-ignore
                          className="group inline-flex items-center gap-2.5 rounded-full bg-white px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-black shadow-[0_8px_28px_-8px_rgba(255,255,255,0.5)] hover:bg-white/90 hover:scale-[1.02] active:scale-95 transition-all duration-300"
                        >
                          {/^https?:\/\//i.test(project.url) && (
                            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
                          )}
                          <span>Visit Live</span>
                          <svg
                            viewBox="0 0 24 24"
                            width="13"
                            height="13"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            aria-hidden
                          >
                            <path d="M7 17 17 7M7 7h10v10" />
                          </svg>
                        </a>
                      )}

                      {project.github && (
                        <a
                          href={project.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          data-cursor="hover"
                          data-tubes-ignore
                          className="group inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-white/5 px-5 py-2.5 backdrop-blur-md font-mono text-xs uppercase tracking-[0.16em] text-white/90 hover:border-white/55 hover:bg-white/15 hover:text-white transition-all duration-300"
                        >
                          <svg
                            viewBox="0 0 16 16"
                            width="14"
                            height="14"
                            fill="currentColor"
                            className="transition-transform duration-300 group-hover:scale-110"
                            aria-hidden
                          >
                            <path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 005.47 7.59c.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
                          </svg>
                          <span>View on GitHub</span>
                        </a>
                      )}
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
