"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ProjectDetail } from "@/lib/projects";
import {
  clamp,
  ease,
  mix,
  outCubic,
  ribbonStore,
  span,
  type RibbonCardItem,
} from "@/lib/ribbon-store";
import {
  buildRibbonRail,
  createRibbonCards,
  VANTE_FOV,
  updateCardsForProgress,
} from "@/lib/ribbon-engine";

interface OtherProjectsSectionProps {
  items: ProjectDetail[];
  onSelect?: (project: ProjectDetail) => void;
  githubUrl?: string;
  isMobile?: boolean;
  disabled?: boolean;
}

export default function OtherProjectsSection({
  items,
  onSelect,
  githubUrl = "https://github.com/Sanskarsanshu",
  isMobile = false,
  disabled = false,
}: OtherProjectsSectionProps) {
  const trackRef = useRef<HTMLElement>(null);
  const mobileCanvasRef = useRef<HTMLCanvasElement>(null);

  // DOM animation refs driven in 1-frame lockstep with smoothed `p`
  const l1Ref = useRef<HTMLDivElement>(null);
  const l2Ref = useRef<HTMLDivElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);

  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  // Immediately clear hover pill when a modal or terminal opens
  useEffect(() => {
    if (disabled) {
      ribbonStore.hoveredIndex = -1;
      if (nameRef.current) nameRef.current.style.opacity = "0";
      document.body.style.cursor = "auto";
    }
  }, [disabled]);

  // Build the 8-card Vante ribbon lineup:
  // - Cards 0..5 land in the 3×2 grid (5 OTHER_PROJECTS + 1 Archive card if < 6)
  // - Cards 6..7 appear only in the 3D spiral ribbon, matching Vante's 8-card flow
  const ribbonItems = useMemo<RibbonCardItem[]>(() => {
    const projectCards: RibbonCardItem[] = items.slice(0, 6).map((p) => {
      const src = p.logo || p.media?.[0]?.image || "";
      const isVideo = /\.(mp4|webm)(\?|$)/i.test(src);
      return {
        id: `proj-${p.num}`,
        title: p.name,
        num: p.num,
        badge: p.badge || "OPEN SOURCE",
        stack: p.stack,
        src,
        isVideo,
        accent: p.accent,
        cropOffsetY: src.includes("przod") ? 0.66 : 0.5,
        project: p,
      };
    });

    if (projectCards.length < 6) {
      projectCards.push({
        id: "github-more",
        title: "More Projects",
        num: "10+",
        badge: "GITHUB",
        subtitle: "GITHUB.COM/SANSKARSANSHU  ·  REPOSITORIES",
        src: "",
        accent: "#2f6293",
        isArchiveCard: true,
        href: githubUrl,
      });
    }

    // Two extra ribbon-only showcase cards so the continuous 3D ribbon sweeps
    // with full Vante cadence around the keyboard before the 6 cards land.
    const tailCards: RibbonCardItem[] = [
      {
        id: "ribbon-verisync",
        title: "VeriSync Live",
        num: "04",
        badge: "PRODUCTION",
        src: "/projects/verisync/first.mp4",
        isVideo: true,
        accent: "#205c8c",
      },
      {
        id: "ribbon-inquirex",
        title: "Inquire-X",
        num: "02",
        badge: "LEGAL AI",
        stack: ["Next.js 15", "NestJS", "pgvector", "Sarvam AI"],
        src: "/projects/inquire-x/03-voice-mode-webgl.png",
        accent: "#1e293b",
      },
    ];

    return [...projectCards, ...tailCards];
  }, [items, githubUrl]);

  // Sync card definitions into the shared 3D ribbon store
  useEffect(() => {
    ribbonStore.items = ribbonItems;
  }, [ribbonItems]);

  // Frame-synced DOM choreographer (exact Vante timeline & easing)
  useEffect(() => {
    const applyFrame = (pp: number) => {
      const rise = 1 - outCubic(span(pp, 0, 0.12));
      const run = mix(-50, 88, span(pp, 0, 0.58));
      const hlOpacity = 1 - span(pp, 0.55, 0.61);

      if (l1Ref.current) {
        l1Ref.current.style.transform = `translate3d(${run}vw,${rise * 34}vh,0)`;
        l1Ref.current.style.opacity = String(hlOpacity);
      }
      if (l2Ref.current) {
        l2Ref.current.style.transform = `translate3d(${-run}vw,${rise * 34}vh,0)`;
        l2Ref.current.style.opacity = String(hlOpacity);
      }

      if (ruleRef.current) {
        ruleRef.current.style.transform = `scaleX(${ease(span(pp, 0.72, 0.86))})`;
      }
    };

    applyFrame(ribbonStore.p);
    ribbonStore.frameListeners.add(applyFrame);
    return () => {
      ribbonStore.frameListeners.delete(applyFrame);
    };
  }, []);

  // Scroll reader: maps the tall track's viewport progress to ribbonStore.target (0..1)
  useEffect(() => {
    const readScroll = () => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      const scrollable = Math.max(1, track.offsetHeight - vh);

      const target = clamp(-rect.top / scrollable, 0, 1);
      const active = rect.bottom > 0 && rect.top < vh;

      let stageOffsetPx = 0;
      if (rect.top > 0) stageOffsetPx = rect.top;
      else if (rect.bottom < vh) stageOffsetPx = rect.bottom - vh;

      let stageOpacity = 1;
      if (!active) {
        stageOpacity = 0;
      } else if (rect.top > vh * 0.7) {
        stageOpacity = clamp(1 - (rect.top - vh * 0.7) / (vh * 0.3), 0, 1);
      } else if (rect.bottom < vh * 0.25) {
        stageOpacity = clamp(rect.bottom / (vh * 0.25), 0, 1);
      }

      ribbonStore.target = target;
      ribbonStore.active = active;
      ribbonStore.stageOffsetPx = stageOffsetPx;
      ribbonStore.stageOpacity = stageOpacity;
    };

    readScroll();
    window.addEventListener("scroll", readScroll, { passive: true });
    window.addEventListener("resize", readScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", readScroll);
      window.removeEventListener("resize", readScroll);
      ribbonStore.active = false;
      ribbonStore.stageOpacity = 0;
      ribbonStore.hoveredIndex = -1;
    };
  }, []);

  // Mobile-only standalone WebGL canvas (since desktop renders inside FrozenKeyboard's Canvas
  // so the 3D ribbon revolves around the 3D keyboard with true WebGL depth occlusion).
  useEffect(() => {
    if (!isMobile) return;
    const canvas = mobileCanvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(VANTE_FOV, 1, 0.1, 100);
    const rail = buildRibbonRail();
    const cards = createRibbonCards(ribbonItems);
    for (const c of cards) scene.add(c.mesh);

    let asp = 1;
    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      asp = w / Math.max(1, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = asp;
      camera.fov =
        asp < 16 / 9 ? (Math.atan(0.561 / asp) * 360) / Math.PI : VANTE_FOV;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    const loop = () => {
      ribbonStore.p += (ribbonStore.target - ribbonStore.p) * 0.09;
      if (Math.abs(ribbonStore.target - ribbonStore.p) < 0.00005) {
        ribbonStore.p = ribbonStore.target;
      }
      for (const fn of ribbonStore.frameListeners) {
        fn(ribbonStore.p);
      }
      ribbonStore.rects = updateCardsForProgress(
        cards,
        rail,
        ribbonStore.p,
        asp,
        ribbonStore.active,
        ribbonStore.stageOpacity,
        ribbonStore.hoveredIndex,
        0
      );
      if (ribbonStore.active) {
        renderer.render(scene, camera);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      for (const c of cards) {
        scene.remove(c.mesh);
        c.dispose();
      }
      renderer.dispose();
    };
  }, [isMobile, ribbonItems]);

  // Grid hover tooltip pill + click-to-open project modal
  useEffect(() => {
    let ownedCursor = false;

    const hitTest = (clientX: number, clientY: number): number => {
      if (
        disabledRef.current ||
        !ribbonStore.active ||
        ribbonStore.p <= 0.86 ||
        Math.abs(ribbonStore.stageOffsetPx) > 60
      ) {
        return -1;
      }
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const nx = clientX / w - 0.5;
      const ny = 0.5 - clientY / h;

      for (let i = 0; i < ribbonStore.rects.length; i++) {
        const g = ribbonStore.rects[i];
        if (!g) continue;
        const x = nx * g.vw;
        const y = ny * g.vh;
        if (Math.abs(x - g.x) < g.w / 2 && Math.abs(y - g.y) < g.h / 2) {
          return i;
        }
      }
      return -1;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = hitTest(e.clientX, e.clientY);
      ribbonStore.hoveredIndex = hit;
      const pill = nameRef.current;

      if (hit >= 0) {
        const item = ribbonStore.items[hit];
        if (pill && item) {
          pill.textContent = `${item.title}  ↗`;
          pill.style.opacity = "1";
          pill.style.transform = `translate3d(${e.clientX + 14}px,${e.clientY + 16}px,0)`;
        }
        document.body.style.cursor = "pointer";
        ownedCursor = true;
      } else {
        if (pill) pill.style.opacity = "0";
        if (ownedCursor) {
          document.body.style.cursor = "auto";
          ownedCursor = false;
        }
      }
    };

    const onClick = (e: MouseEvent) => {
      // Ignore clicks on fixed UI chrome (header, nav, modal, terminal button)
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl?.closest("header, nav, button, a, [role='dialog']")
      ) {
        return;
      }
      const hit = hitTest(e.clientX, e.clientY);
      if (hit < 0) return;
      const item = ribbonStore.items[hit];
      if (!item) return;

      if (item.project && onSelectRef.current) {
        onSelectRef.current(item.project);
      } else if (item.href) {
        window.open(item.href, "_blank", "noopener,noreferrer");
      }
    };

    const onScrollHidePill = () => {
      if (ribbonStore.p <= 0.86 || !ribbonStore.active) {
        ribbonStore.hoveredIndex = -1;
        if (nameRef.current) nameRef.current.style.opacity = "0";
        if (ownedCursor) {
          document.body.style.cursor = "auto";
          ownedCursor = false;
        }
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("click", onClick);
    window.addEventListener("scroll", onScrollHidePill, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("click", onClick);
      window.removeEventListener("scroll", onScrollHidePill);
      if (ownedCursor) document.body.style.cursor = "auto";
    };
  }, []);

  return (
    <section
      ref={trackRef}
      data-kb-section="other-projects"
      className="relative w-full"
      style={{ height: isMobile ? "520vh" : "680vh" }}
    >
      {/* LAYER 1 (z-[5]): Sits BEHIND FrozenKeyboard (z-10) on desktop so the
          3D keyboard AND the curved 3D card ribbon sweep physically IN FRONT OF
          the two-part sliding headline and center hairline. */}
      <div className="sticky top-0 h-screen h-[100svh] overflow-hidden z-[5] pointer-events-none select-none">
        {/* Two-part sliding headline ("OTHER FEATURED" / "PROJECTS") */}
        <h2 aria-label="Other Featured Projects">
          <div
            ref={l1Ref}
            aria-hidden="true"
            className="absolute inset-x-0 text-center whitespace-nowrap font-normal leading-none will-change-transform text-ice-50"
            style={{
              top: "calc(50% - 0.98em)",
              fontFamily:
                "var(--font-inter-tight), var(--font-sans), system-ui, sans-serif",
              fontSize: "clamp(40px, 6.7vw, 130px)",
              letterSpacing: "-0.055em",
            }}
          >
            <span className="inline-block mr-[15vw]">OTHER FEATURED</span>
          </div>
          <div
            ref={l2Ref}
            aria-hidden="true"
            className="absolute inset-x-0 text-center whitespace-nowrap font-normal leading-none will-change-transform text-ice-50"
            style={{
              top: "calc(50% + 0.03em)",
              fontFamily:
                "var(--font-inter-tight), var(--font-sans), system-ui, sans-serif",
              fontSize: "clamp(40px, 6.7vw, 130px)",
              letterSpacing: "-0.055em",
            }}
          >
            <span className="inline-block ml-[15vw]">PROJECTS</span>
          </div>
        </h2>

        {/* Center hairline drawing across between the two grid rows at p = 0.72..0.86 */}
        <div
          ref={ruleRef}
          className="absolute left-[3.5vw] right-[3.5vw] top-1/2 h-px origin-left"
          style={{
            background: "rgba(244,241,234,0.16)",
            transform: "scaleX(0)",
          }}
        />

        {/* Mobile-only WebGL ribbon canvas */}
        {isMobile && (
          <canvas
            ref={mobileCanvasRef}
            className="absolute inset-0 w-full h-full block"
          />
        )}
      </div>

      {/* LAYER 2 (z-20): Sits IN FRONT OF FrozenKeyboard (z-10) so the subtle
          HUD cues and the floating cursor project pill never get occluded by
          the 3D cards. Uses an un-z-indexed absolute span so sticky tracks the
          exact same 680vh scroll range without adding height. */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="sticky top-0 h-screen h-[100svh] overflow-hidden z-20 pointer-events-none select-none">
          {/* Floating ink pill following the cursor over landed grid cards (p > 0.86) */}
          <div
            ref={nameRef}
            className="fixed left-0 top-0 px-3 py-1.5 rounded-full text-[11.5px] font-semibold tracking-[0.04em] pointer-events-none whitespace-nowrap transition-opacity duration-150 shadow-lg"
            style={{
              opacity: 0,
              background: "#f4f1ea",
              color: "#0a0a0b",
              fontFamily:
                "var(--font-inter-tight), var(--font-sans), system-ui, sans-serif",
            }}
          />
        </div>
      </div>
    </section>
  );
}
