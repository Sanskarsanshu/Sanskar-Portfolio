import type { ProjectDetail } from "@/lib/projects";

export type RibbonCardItem = {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  num?: string;
  stack?: string[];
  src: string;
  isVideo?: boolean;
  accent?: string;
  /** Portrait sketchbook textures (*przod.webp) frame cleaner when cropped lower */
  cropOffsetY?: number;
  /** Render a sleek GitHub archive card canvas when no photo is provided */
  isArchiveCard?: boolean;
  project?: ProjectDetail;
  href?: string;
};

export type GridRect = {
  x: number;
  y: number;
  w: number;
  h: number;
  vw: number;
  vh: number;
  c: number;
  r: number;
};

export type RibbonFrameListener = (p: number) => void;

// Shared mutable store so the R3F 3D scene (FrozenKeyboard + Ribbon) and the
// DOM scroll stage (OtherProjectsSection) stay in exact 1-frame lockstep with
// zero React re-renders during scroll.
export const ribbonStore: {
  active: boolean;
  target: number;
  p: number;
  stageOffsetPx: number;
  stageOpacity: number;
  hoveredIndex: number;
  items: RibbonCardItem[];
  rects: (GridRect | null)[];
  frameListeners: Set<RibbonFrameListener>;
} = {
  active: false,
  target: 0,
  p: 0,
  stageOffsetPx: 0,
  stageOpacity: 0,
  hoveredIndex: -1,
  items: [],
  rects: [],
  frameListeners: new Set(),
};

export function clamp(x: number, a = 0, b = 1): number {
  return Math.min(b, Math.max(a, x));
}

export function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function ease(t: number): number {
  return t * t * (3 - 2 * t);
}

export function outCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

export function span(p: number, a: number, b: number): number {
  return clamp((p - a) / (b - a));
}
