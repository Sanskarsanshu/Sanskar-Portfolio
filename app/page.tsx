"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import FrozenKeyboard from "@/components/FrozenKeyboard";
import SmoothScroll from "@/components/smooth-scroll";
import Reveal from "@/components/Reveal";
import SectionNav from "@/components/SectionNav";
import CopyEmail from "@/components/CopyEmail";
import SeasonPicker from "@/components/SeasonPicker";
import { TubesCursorToggle } from "@/components/TubesCursorProvider";
import ProjectPage from "@/components/ProjectPage";
import TerminalOverlay from "@/components/terminal/TerminalOverlay";
import { useLanguage } from "@/components/LanguageProvider";
import { useIsMobile } from "@/lib/useIsMobile";
import { SKILLS_FLAT } from "@/lib/skills";
import { PROJECTS, OTHER_PROJECTS, type Project, type ProjectDetail } from "@/lib/projects";
import { JOURNEY, ACHIEVEMENTS } from "@/lib/journey";
import { SITE_CONFIG } from "@/lib/config";
import SystemStatusPill from "@/components/SystemStatusPill";
import ViewCounter from "@/components/ViewCounter";
import GitHubTelemetry from "@/components/GitHubTelemetry";
import CommandPalette from "@/components/CommandPalette";
import OtherProjectsSection from "@/components/OtherProjectsSection";
import {
  VektorLabGallery,
  CERTIFICATE_EXPERIMENTS,
} from "@/components/ui/image-gallery";
import dynamic from "next/dynamic";

const GitHubContributionCalendar = dynamic(
  () => import("@/components/GitHubContributionCalendar"),
  { ssr: false }
);

const EMAIL = SITE_CONFIG.email;
const LINKEDIN_URL = SITE_CONFIG.linkedinUrl;
const GITHUB_URL = SITE_CONFIG.githubUrl;
const LEETCODE_URL = SITE_CONFIG.leetcodeUrl;

// Hero name split per word so each can rise independently. Whitespace
// preserved as its own span so the line wraps naturally if needed.
function HeroWord({
  text,
  delay,
  className = "",
}: {
  text: string;
  delay: number;
  className?: string;
}) {
  return (
    <span className={`hero-word ${className}`}>
      <span style={{ animationDelay: `${delay}ms` }}>{text}</span>
    </span>
  );
}

export default function Home() {
  const { t } = useLanguage();
  const isMobile = useIsMobile();
  const [activeProject, setActiveProject] = useState<ProjectDetail | null>(null);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const certTrackRef = useRef<HTMLElement>(null);

  return (
    <SmoothScroll>
      <div className="relative">
        {/* Desktop: persistent 3D scene fullscreen behind content. On mobile
            the canvas lives inside the hero instead (see below) so it scrolls
            away and the rest of the page is clean, fast 2D. */}
        {!isMobile && (
          <div className="fixed inset-0 z-10">
            <FrozenKeyboard />
          </div>
        )}

        {/* Header */}
        <header className="fixed top-0 inset-x-0 z-50 px-6 sm:px-10 md:px-14 py-5 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-2 sm:gap-3 pointer-events-auto">
            <span
              data-cursor="hover"
              className="text-sm font-semibold tracking-tight text-ice-100 whitespace-nowrap"
            >
              SANSKAR
            </span>
            <SystemStatusPill />
            <ViewCounter />
          </div>
          <div className="flex items-center gap-2 pointer-events-auto">
            <TubesCursorToggle />
            <SeasonPicker />
            <Link
              href="/admin"
              prefetch={false}
              data-cursor="hover"
              className="frost-btn !py-1.5 !px-2.5 sm:!px-3 !text-xs flex items-center gap-1.5 group"
              title="Edit Portfolio (Admin Protected)"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70 group-hover:opacity-100 transition-opacity"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
              <span className="hidden sm:inline">Edit</span>
            </Link>
            <a
              href="/journey"
              data-cursor="hover"
              className="frost-btn !py-1.5 !px-2.5 sm:!px-3 !text-xs hidden md:flex items-center gap-1.5 group"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70 group-hover:opacity-100 transition-opacity"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
              <span>Journey</span>
            </a>
          </div>
        </header>

        <SectionNav />

        <main className="relative pointer-events-none">
          {/* Hero */}
          <section
            data-kb-section="hero"
            className="relative z-20 min-h-screen flex flex-col justify-center p-6 sm:p-10 md:p-14"
          >
            {/* Mobile-only 3D centerpiece. Lives inside the hero (scrolls away
                with it) and takes pointer events so keycaps are tappable. */}
            {isMobile && (
              <div className="w-full h-[34vh] mt-12 -mb-4 pointer-events-auto">
                <FrozenKeyboard mobile />
              </div>
            )}
            <div className="mt-2 md:mt-20">
              <p
                className="text-[11px] uppercase tracking-[0.3em] text-ice-300 mb-5 fade-in-up"
                style={{ ["--d" as string]: "0ms" }}
              >
                {t("hero.greeting")}
              </p>
              <h1 className="text-6xl sm:text-7xl md:text-8xl lg:text-[8.5rem] font-bold tracking-[-0.03em] text-ice-50 leading-[0.92] whitespace-nowrap">
                <HeroWord text="SANSKAR" delay={120} />
              </h1>
              <p
                className="mt-8 text-base sm:text-lg md:text-xl text-ice-200 max-w-xl leading-relaxed fade-in-up"
                style={{ ["--d" as string]: "520ms" }}
              >
                {t("hero.roleLine")}
                <br />
                {t("hero.tagline")}
              </p>

              {/* CTAs */}
              <div
                className="mt-10 flex flex-wrap items-center gap-3 pointer-events-auto fade-in-up"
                style={{ ["--d" as string]: "700ms" }}
              >
                <a
                  href="/cv_en.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="hover"
                  data-magnetic
                  className="frost-btn frost-btn--primary"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z" />
                    <path d="M14 3v5h5" />
                  </svg>
                  {t("hero.cv")}
                </a>
                <button
                  type="button"
                  data-cursor="hover"
                  data-magnetic
                  className="frost-btn"
                  onClick={() =>
                    document
                      .querySelector<HTMLElement>(
                        '[data-kb-section="contact"]'
                      )
                      ?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }
                >
                  {t("hero.hire")}
                </button>
                {/* Mobile-only full-width break: forces the social icons onto
                    their own row below the two primary buttons. Hidden on md+
                    so desktop keeps everything on a single line. */}
                <div className="basis-full h-0 md:hidden" aria-hidden />
                <a
                  href={LINKEDIN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="hover"
                  data-magnetic
                  className="frost-icon"
                  aria-label="LinkedIn"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
                    <path d="M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.22 8h4.56v14H.22V8zm7.4 0h4.37v1.92h.06c.61-1.15 2.1-2.36 4.32-2.36 4.62 0 5.47 3.04 5.47 6.99V22h-4.56v-6.59c0-1.57-.03-3.6-2.19-3.6-2.19 0-2.53 1.71-2.53 3.48V22H7.62V8z" />
                  </svg>
                </a>
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="hover"
                  data-magnetic
                  className="frost-icon"
                  aria-label="GitHub"
                >
                  <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden>
                    <path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 005.47 7.59c.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Animated scroll indicator at bottom */}
            <div
              className="mt-10 md:mt-auto flex items-center gap-3 fade-in-up"
              style={{ ["--d" as string]: "900ms" }}
            >
              <span className="scroll-indicator">
                <span>{t("hero.scroll")}</span>
                <span className="scroll-indicator__rail" />
              </span>
              <span className="text-[11px] uppercase tracking-[0.25em] text-ice-400 hidden sm:inline">
                {t("hero.keysHint")}
              </span>
            </div>
          </section>

          {/* Stack — desktop relies on the 200vh scroll + sticky title while
              the keyboard does the talking on hover. On mobile (md:) that
              choreography is gone, so we drop the tall scroll and render a
              real, legible skills grid with the same taglines. */}
          <section
            data-kb-section="stack"
            className="relative z-20 md:min-h-[200vh] p-6 sm:p-10 md:p-14"
          >
            <div className="relative md:h-[150vh]">
              <div className="md:sticky md:top-28 text-center">
                <Reveal>
                  <h2 className="text-5xl sm:text-7xl md:text-8xl font-bold tracking-[-0.03em] text-ice-50 leading-[0.95]">
                    {t("stack.title")}
                  </h2>
                </Reveal>
                <Reveal delay={120}>
                  <p className="mt-3 text-sm sm:text-base text-ice-400">
                    <span className="hidden md:inline">{t("stack.hint")}</span>
                    <span className="md:hidden">{t("stack.hintMobile")}</span>
                  </p>
                </Reveal>
              </div>

              {/* Mobile skills grid (recovers the hover interaction as static
                  content the keyboard can't surface on touch). */}
              {isMobile && (
                <div className="md:hidden mt-10 grid grid-cols-1 sm:grid-cols-2 gap-3 pointer-events-auto">
                  {SKILLS_FLAT.map((s) => (
                    <div
                      key={s.slug}
                      className="flex items-start gap-3 rounded-xl bg-ink-1/70 backdrop-blur-sm border border-ink-3 p-4"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="22"
                        height="22"
                        fill={`#${s.hex}`}
                        className="flex-none mt-0.5"
                        aria-hidden
                      >
                        <path d={s.path} />
                      </svg>
                      <div>
                        <p className="text-ice-50 font-medium text-sm">
                          {s.title}
                        </p>
                        <p className="text-ice-400 text-xs mt-0.5 leading-snug">
                          {t(`keyboard.taglines.${s.slug}`)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Experience — title is sticky at top-24 (feels anchored) but sits
              BEHIND the cards (z-0 vs. card wrapper's z-10), so as you scroll
              the card slides over the title. The section has no extra filler
              beyond the cards, so when you scroll past the last card the
              section ends and the title un-pins and exits the viewport at the
              same time — giving the "anchored then both disappear" feel. */}
          <section
            data-kb-section="experience"
            className="relative z-20 p-6 sm:p-10 md:p-14 pb-24"
          >
            <div className="sticky top-24 sm:top-28 text-center mb-12 sm:mb-16 z-0">
              <Reveal>
                <h2 className="text-5xl sm:text-7xl md:text-8xl font-bold tracking-[-0.03em] text-ice-50 leading-[0.95]">
                  {t("experience.title")}
                </h2>
              </Reveal>
              <Reveal delay={120}>
                <p className="mt-3 text-sm sm:text-base text-ice-300">
                  {t("experience.subtitle")}
                </p>
              </Reveal>
            </div>

            <div className="relative z-10 max-w-3xl mx-auto space-y-6">
              {JOURNEY.map((exp, idx) => (
                <Reveal
                  key={`${exp.organization}-${idx}`}
                  delay={idx * 120}
                  as="article"
                  className="relative rounded-2xl bg-ink-1/75 backdrop-blur-md border border-ink-3 p-6 sm:p-8 md:p-10 pointer-events-auto shadow-[0_8px_40px_-20px_rgba(0,0,0,0.6)]"
                >
                  <header className="flex flex-wrap items-start justify-between gap-3 mb-5">
                    <div>
                      <h3 className="text-2xl sm:text-3xl font-bold text-ice-50 tracking-tight">
                        {exp.role}
                      </h3>
                      <p className="text-ice-400 font-medium mt-1">
                        {exp.organization}
                        {exp.location && (
                          <span className="text-ice-500/80 font-normal">
                            {" · "}
                            {exp.location}
                          </span>
                        )}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-ice-100 px-3 py-1 rounded-full border border-ice-700/70 bg-ink-2/60 whitespace-nowrap">
                      {exp.period}
                    </span>
                  </header>

                  <p className="text-ice-200 leading-relaxed mb-5">
                    {exp.summary}
                  </p>

                  <ul className="space-y-2.5 mb-6">
                    {exp.bullets.map((b, i) => (
                      <li
                        key={i}
                        className="flex gap-3 text-ice-100 leading-relaxed"
                      >
                        <span className="mt-[0.65em] flex-none w-1.5 h-1.5 rounded-full bg-ice-400" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap gap-1.5">
                    {exp.stack.map((s) => (
                      <span
                        key={s}
                        data-cursor="hover"
                        className="frost-chip"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </Reveal>
              ))}
            </div>
          </section>

          {/* Achievements */}
          <section
            data-kb-section="achievements"
            className="relative z-20 p-6 sm:p-10 md:p-14 pb-24"
          >
            <div className="sticky top-24 sm:top-28 text-center mb-12 sm:mb-16 z-0">
              <Reveal>
                <h2 className="text-5xl sm:text-7xl md:text-8xl font-bold tracking-[-0.03em] text-ice-50 leading-[0.95]">
                  Recognition
                </h2>
              </Reveal>
            </div>
            
            <div className="relative z-10 max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 pointer-events-auto">
              {ACHIEVEMENTS.map((ach, idx) => (
                 <Reveal
                  key={idx}
                  delay={idx * 100}
                  className="relative rounded-2xl bg-ink-1/75 backdrop-blur-md border border-ink-3 p-6 sm:p-8 flex flex-col justify-between"
                 >
                    <div>
                      <h3 className="text-xl sm:text-2xl font-bold text-ice-50 mb-2">{ach.title}</h3>
                      <p className="font-mono text-sm text-ice-400 mb-4">{ach.position}</p>
                      <p className="text-ice-200">{ach.description}</p>
                    </div>
                 </Reveal>
              ))}
              <Reveal delay={300} className="relative rounded-2xl bg-ink-1/75 backdrop-blur-md border border-ink-3 p-6 sm:p-8 flex flex-col justify-center items-center text-center">
                 <h3 className="text-5xl font-bold text-ice-50 mb-2">300+</h3>
                 <p className="font-mono text-sm text-ice-400">LeetCode Problems Solved</p>
              </Reveal>
              {/* GitHub Real-Time Telemetry */}
              <Reveal delay={350} className="relative rounded-2xl bg-ink-1/75 backdrop-blur-md border border-ink-3 p-6 sm:p-8 col-span-1 md:col-span-2">
                <GitHubTelemetry />
              </Reveal>

              {/* GitHub Activity */}
              <Reveal delay={400} className="relative rounded-2xl bg-ink-1/75 backdrop-blur-md border border-ink-3 p-6 sm:p-8 col-span-1 md:col-span-2 overflow-hidden">
                <GitHubContributionCalendar />
              </Reveal>
            </div>
          </section>

          {/* Projects */}
          {PROJECTS.map((p) => (
            <section
              key={p.num}
              data-kb-section={p.section}
              data-kb-highlights={(p.highlights ?? []).join(",")}
              className="relative z-20 py-16 md:py-24 flex items-center p-6 sm:p-10 md:p-14 overflow-hidden"
            >
              <span
                aria-hidden
                className={`watermark hidden md:block top-1/2 -translate-y-1/2 ${
                  p.align === "left" ? "right-[-2vw]" : "left-[-2vw]"
                }`}
              >
                {p.num}
              </span>

              <div
                className={
                  p.align === "left"
                    ? "max-w-xl relative"
                    : // Right-aligned cards get extra right padding on md+ so
                      // the action buttons ("Ver más") don't sit under the
                      // fixed SectionNav dots on the right edge. On mobile they
                      // collapse to a normal left-aligned full-width card.
                      "max-w-xl relative md:ml-auto md:text-right md:mr-16 lg:mr-24"
                }
              >
                <Reveal>
                  <p className="font-mono text-sm text-ice-400 mb-3">
                    {p.num} · {t("projects.kicker")}
                  </p>
                </Reveal>
                <Reveal delay={80}>
                  <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-ice-50 leading-[1.05] mb-4">
                    {p.name}
                  </h2>
                </Reveal>
                {p.badge ? (
                  <Reveal delay={140}>
                    <span className="inline-block text-[10px] uppercase tracking-widest text-ice-300 border border-ice-700 rounded-full px-2 py-0.5 mb-4">
                      {p.badge}
                    </span>
                  </Reveal>
                ) : null}
                <Reveal delay={180}>
                  <p className="text-base sm:text-lg text-ice-200 leading-relaxed mb-6">
                    {p.desc}
                  </p>
                </Reveal>
                <Reveal delay={260}>
                  <div
                    className={
                      p.align === "right"
                        ? "flex flex-wrap gap-1.5 md:justify-end pointer-events-auto mb-5"
                        : "flex flex-wrap gap-1.5 pointer-events-auto mb-5"
                    }
                  >
                    {p.stack.map((s) => (
                      <span
                        key={s}
                        data-cursor="hover"
                        className="frost-chip"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </Reveal>
                <Reveal delay={320}>
                  <div
                    className={
                      p.align === "right"
                        ? "flex md:justify-end pointer-events-auto items-center gap-3"
                        : "flex pointer-events-auto items-center gap-3"
                    }
                  >
                    {/* Premium cinematic "View Project" CTA */}
                    <button
                      type="button"
                      onClick={() => setActiveProject(p)}
                      data-cursor="hover"
                      data-magnetic
                      className="group relative inline-flex items-center gap-3 overflow-hidden border border-ice-600/50 bg-transparent px-6 py-3 text-sm font-mono uppercase tracking-[0.15em] text-ice-200 transition-all duration-500 hover:border-ice-300/80 hover:text-white shrink-0"
                    >
                      {/* Sliding fill on hover */}
                      <span className="absolute inset-0 -translate-x-full bg-white/6 transition-transform duration-500 ease-out group-hover:translate-x-0" />
                      {/* Project number watermark */}
                      <span className="relative font-mono text-[10px] text-ice-500 tracking-widest group-hover:text-ice-300 transition-colors">{p.num}</span>
                      <span className="relative h-px w-8 bg-ice-600 group-hover:w-12 group-hover:bg-ice-300 transition-all duration-500" />
                      <span className="relative">{t("projects.viewMore")}</span>
                      <svg
                        viewBox="0 0 24 24"
                        width="13"
                        height="13"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        className="relative translate-x-0 transition-transform duration-500 group-hover:translate-x-1"
                        aria-hidden
                      >
                        <path d="M5 12h14M13 5l7 7-7 7" />
                      </svg>
                    </button>

                    {/* GitHub Link */}
                    {p.github && (
                      <a
                        href={p.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-cursor="hover"
                        data-magnetic
                        aria-label="View Source on GitHub"
                        className="group relative inline-flex items-center justify-center w-[46px] h-[46px] overflow-hidden border border-ice-600/50 bg-transparent text-ice-400 transition-all duration-500 hover:border-ice-300/80 hover:text-white shrink-0"
                      >
                        <span className="absolute inset-0 translate-y-full bg-white/6 transition-transform duration-500 ease-out group-hover:translate-y-0" />
                        <svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" className="relative transition-transform duration-500 group-hover:scale-110" aria-hidden>
                          <path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 005.47 7.59c.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
                        </svg>
                      </a>
                    )}

                    {/* Live Link */}
                    {p.url && (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-cursor="hover"
                        data-magnetic
                        aria-label="View Live Demo"
                        className="group relative inline-flex items-center justify-center w-[46px] h-[46px] overflow-hidden border border-ice-600/50 bg-transparent text-ice-400 transition-all duration-500 hover:border-ice-300/80 hover:text-white shrink-0"
                      >
                        <span className="absolute inset-0 translate-y-full bg-white/6 transition-transform duration-500 ease-out group-hover:translate-y-0" />
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="relative transition-transform duration-500 group-hover:scale-110 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden>
                          <path d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244" />
                        </svg>
                      </a>
                    )}
                  </div>
                </Reveal>
              </div>
            </section>
          ))}

          {/* Other Featured Projects — 3D Video/Project Ribbon revolving around the keyboard */}
          <OtherProjectsSection
            items={OTHER_PROJECTS}
            onSelect={(proj) => setActiveProject(proj)}
            githubUrl={GITHUB_URL}
            isMobile={isMobile}
            disabled={activeProject !== null || terminalOpen}
          />

          {/* Certificates & Achievements — Sticky scroll-driven Image Gallery.
              Pins the viewport while scrolling through all 11 certificates (01 → 11),
              then releases cleanly into the Contact section below. */}
          <section
            ref={certTrackRef}
            data-kb-section="certificates"
            className="relative z-20 mt-24 md:mt-28"
            style={{ height: isMobile ? "560vh" : "740vh" }}
          >
            <div className="sticky top-0 h-screen h-[100svh] flex flex-col justify-between overflow-hidden">
              <div className="px-6 sm:px-10 md:px-14 pt-16 sm:pt-20 pb-2 shrink-0 pointer-events-none">
                <Reveal>
                  <p className="font-mono text-xs sm:text-sm text-ice-400 mb-2">
                    certificates &amp; achievements
                  </p>
                </Reveal>
                <Reveal delay={80}>
                  <h2 className="text-3xl sm:text-5xl md:text-6xl font-semibold tracking-tight text-ice-50 leading-[1.02]">
                    Certificates &amp; Achievements.
                  </h2>
                </Reveal>
              </div>

              <div className="relative flex-1 min-h-0 w-full pointer-events-auto">
                <VektorLabGallery
                  embedded
                  scrollTrackRef={certTrackRef}
                  experiments={CERTIFICATE_EXPERIMENTS}
                />
              </div>
            </div>
          </section>

          {/* Contact — copy pinned to the left so the (large, hero-posed)
              keyboard on the right has room to bob its random keys. */}
          <section
            data-kb-section="contact"
            className="relative z-20 pt-24 pb-36 sm:pb-44 md:pt-28 md:pb-52 min-h-screen flex flex-col justify-center p-6 sm:p-10 md:p-14"
          >
            <div className="max-w-xl relative">
              <Reveal>
                <p className="font-mono text-sm text-ice-400 mb-3">
                  {t("contact.kicker")}
                </p>
              </Reveal>
              <Reveal delay={80}>
                <h2 className="text-4xl sm:text-6xl font-semibold tracking-tight text-ice-50 mb-6">
                  {t("contact.title")}
                </h2>
              </Reveal>
              <Reveal delay={160}>
                <p className="text-ice-200 mb-10">{t("contact.body")}</p>
              </Reveal>
              <Reveal delay={240}>
                <div className="flex flex-wrap gap-3 pointer-events-auto">
                  <CopyEmail
                    email={EMAIL}
                    className="frost-btn frost-btn--primary"
                  >
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="M3 7l9 6 9-6" />
                    </svg>
                    {t("contact.copyEmail")}
                  </CopyEmail>
                  <a
                    href={`mailto:${EMAIL}`}
                    data-cursor="hover"
                    className="frost-btn"
                  >
                    {t("contact.openMail")}
                  </a>
                  <a
                    href={GITHUB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="hover"
                    className="frost-btn"
                  >
                    {t("contact.github")}
                  </a>
                  <a
                    href={LINKEDIN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="hover"
                    className="frost-btn"
                  >
                    {t("contact.linkedin")}
                  </a>
                  <a
                    href={LEETCODE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="hover"
                    className="frost-btn"
                  >
                    {t("contact.leetcode")}
                  </a>
                </div>
              </Reveal>
            </div>
            <Reveal delay={320}>
              <p className="mt-14 text-[11px] uppercase tracking-[0.25em] text-ice-400">
                {t("contact.footer")}
              </p>
            </Reveal>
          </section>
        </main>

        <ProjectPage
          project={activeProject}
          onBack={() => setActiveProject(null)}
        />

        {!terminalOpen && (
          <button
            type="button"
            onClick={() => setTerminalOpen(true)}
            className="fixed bottom-4 right-4 md:bottom-6 md:right-6 w-[48px] h-[48px] md:w-[64px] md:h-[64px] z-50 cursor-pointer hover:scale-105 transition-transform bg-transparent border-0"
            aria-label="Open Terminal"
          >
            <img 
              src="/terminal_icon.png" 
              alt="Open Terminal" 
              width={256} 
              height={256} 
              className="w-full h-full object-contain drop-shadow-2xl"
            />
          </button>
        )}

        <TerminalOverlay
          isOpen={terminalOpen}
          onClose={() => setTerminalOpen(false)}
          onOpenProject={(id) => {
            const p = PROJECTS.find((proj) => proj.section === id);
            if (p) setActiveProject(p);
            setTerminalOpen(false);
          }}
        />

        <CommandPalette onOpenTerminal={() => setTerminalOpen(true)} />
      </div>
    </SmoothScroll>
  );
}
