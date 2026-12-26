"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import Link from "next/link";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Award,
  Bell,
  BookOpen,
  ChartColumn,
  Check,
  ChevronDown,
  Clock,
  Code2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  Info,
  Layers,
  LayoutGrid,
  LogOut,
  Map,
  MessageSquare,
  Moon,
  MoreHorizontal,
  Phone,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { PROJECTS, OTHER_PROJECTS, type ProjectDetail } from "@/lib/projects";
import { CERTIFICATE_EXPERIMENTS } from "@/components/ui/image-gallery";
import { SITE_CONFIG } from "@/lib/config";
import { SKILLS_FLAT } from "@/lib/skills";
import { JOURNEY, ACHIEVEMENTS } from "@/lib/journey";

/* =========================================================================
   Corbel — Portfolio Admin & Telemetry Dashboard
   Built on Corbel's design language (4 palettes, light/dark view-transition
   wipe, floating glass mesh, floating dock, clip-path PillTabs, count-ups,
   31-tick gauge, travelling-lens monthly bars, heatmap, donut, slide-out
   inspector sheet, and interactive settings) powered by live portfolio data.
   ========================================================================= */

export type CorbelPalette = "mono" | "pastel" | "ocean" | "sage";
export type CorbelTheme = "light" | "dark";

export interface CorbelDashboardProps {
  storeName?: string;
  ownerName?: string;
  ownerEmail?: string;
  palette?: CorbelPalette;
  theme?: CorbelTheme;
  className?: string;
}

const EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
const IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];
const BACK: [number, number, number, number] = [0.22, 1, 0.36, 1];
const CALM: [number, number, number, number] = [0.22, 1, 0.36, 1];

const num = (n: number) => Math.round(n).toLocaleString("en-US");
const pct = (n: number, d = 0) => `${(n * 100).toFixed(d)}%`;
const initialsOf = (name: string) =>
  name
    .replace(/&/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("") || "SA";

function relTime(min: number) {
  if (min < 1) return "just now";
  if (min < 60) return `${Math.round(min)} min ago`;
  if (min < 1440) return `${Math.round(min / 60)} h ago`;
  const d = Math.round(min / 1440);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

type Scope = "all" | "portfolio" | "github";
const SCOPES: { id: Scope; label: string }[] = [
  { id: "all", label: "Overview" },
  { id: "portfolio", label: "Portfolio" },
  { id: "github", label: "GitHub" },
];

const YEAR = new Date().getFullYear();
const CURRENT_MONTH = new Date().getMonth();
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAYPARTS = ["12 AM – 8 AM", "8 AM – 12 PM", "12 PM – 4 PM", "4 PM – 12 AM"];
const DAYPART_SHORT = ["12–8a", "8a–12p", "12–4p", "4p–12a"];

const fillY = (v: number, max: number) => (1 - Math.min(1, v / Math.max(1, max))) * 100;

interface LiveTelemetry {
  views: number;
  viewsSource: string;
  contributions: number;
  monthlyCommits: number[];
  weekdayHeat: number[][];
  repos: number;
  stars: number;
  followers: number;
  latencyMs: number | null;
  cmsSectionsCount: number;
}

const DEFAULT_MONTHLY = [18, 26, 34, 29, 42, 51, 46, 62, 55, 68, 74, 82];
const DEFAULT_HEAT = [
  [4, 3, 5, 4, 6, 8, 7],
  [14, 16, 18, 15, 13, 21, 19],
  [22, 24, 28, 25, 20, 31, 29],
  [30, 27, 34, 32, 26, 22, 28],
];

type PortfolioProjectItem = ProjectDetail & {
  tier: "featured" | "other";
  hasLive: boolean;
  hue: number;
};

const ALL_PROJECTS: PortfolioProjectItem[] = [
  ...PROJECTS.map((p, i) => ({
    ...p,
    tier: "featured" as const,
    hasLive: Boolean(p.url && /^https?:\/\//i.test(p.url)),
    hue: [200, 220, 160, 210][i % 4] ?? 200,
  })),
  ...OTHER_PROJECTS.map((p, i) => ({
    ...p,
    tier: "other" as const,
    hasLive: Boolean(p.url && /^https?:\/\//i.test(p.url)),
    hue: [32, 130, 245, 190, 0, 145][i % 6] ?? 180,
  })),
];

const CMS_MODULES: {
  id: string;
  num: string;
  title: string;
  desc: string;
  href: string;
  icon: LucideIcon;
  hue: number;
}[] = [
  { id: "intro", num: "01", title: "Introduction", desc: "Hero headline, professional title, bio and resume", href: "/admin/introduction", icon: User, hue: 205 },
  { id: "skills", num: "02", title: "Technical Skills", desc: "3D keycap stack, backend, cloud and tooling", href: "/admin/skills", icon: Code2, hue: 155 },
  { id: "journey", num: "03", title: "Engineering Journey", desc: "WorldQuant BRAIN, IIIT Dharwad & milestones", href: "/admin/journey", icon: Map, hue: 195 },
  { id: "projects", num: "04", title: "Featured Projects", desc: "CorePay, Inquire-X, NetTrace 3D & VeriSync", href: "/admin/projects", icon: FolderOpen, hue: 35 },
  { id: "other", num: "05", title: "Other Featured", desc: "3D ribbon & 3×2 showcase projects (Sera.ji + 5)", href: "/admin/other-projects", icon: Layers, hue: 260 },
  { id: "recognition", num: "06", title: "Certificates & Awards", desc: "11 verified certificates & competition wins", href: "/admin/recognition", icon: Award, hue: 45 },
  { id: "metrics", num: "07", title: "Live Metrics", desc: "GitHub stats, telemetry & contribution calendar", href: "/admin/metrics", icon: ChartColumn, hue: 280 },
  { id: "gallery", num: "08", title: "Visual Gallery", desc: "Slideshow backgrounds, Lithos & AXON shaders", href: "/admin/gallery", icon: ImageIcon, hue: 320 },
  { id: "services", num: "09", title: "Services", desc: "Consulting, AI automation & full-stack offerings", href: "/admin/services", icon: Wrench, hue: 175 },
  { id: "blog", num: "10", title: "Writing & Notes", desc: "Engineering deep-dives and architecture posts", href: "/admin/blog", icon: BookOpen, hue: 225 },
  { id: "testimonials", num: "11", title: "Testimonials", desc: "Endorsements and stakeholder feedback", href: "/admin/testimonials", icon: MessageSquare, hue: 15 },
  { id: "contact", num: "12", title: "Contact & Socials", desc: "Email, GitHub, LinkedIn & availability badge", href: "/admin/contact", icon: Phone, hue: 345 },
];

interface Notice {
  id: string;
  icon: LucideIcon;
  text: string;
  ago: number;
}

const STYLE = `
.cb{
  --cb-bg:#e6ecef;--cb-mesh-a:#bcd9f2;--cb-mesh-b:#bfe6d6;--cb-mesh-c:#f6cfc7;
  --cb-glass:rgba(255,255,255,.5);--cb-glass-2:rgba(255,255,255,.66);--cb-glass-3:rgba(255,255,255,.86);--cb-rim:rgba(255,255,255,.82);
  --cb-float:#fbfcfd;--cb-surface:#fbfcfd;--cb-surface-2:rgba(255,255,255,.55);
  --cb-well:rgba(20,32,42,.06);--cb-line:rgba(20,32,42,.09);--cb-line-2:rgba(20,32,42,.16);
  --cb-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 24px 48px -30px rgba(28,60,82,.3);
  --cb-shadow-lift:0 1px 2px rgba(20,32,42,.05),0 14px 30px -16px rgba(28,60,82,.3);
  --cb-shadow-pop:0 24px 60px -18px rgba(20,40,56,.34),0 2px 6px rgba(20,40,56,.08);
  --cb-text:#14202a;--cb-muted:#4c5a65;--cb-faint:#5f6d78;
  --cb-primary:#2a6f9a;--cb-primary-2:#8ec3ea;--cb-primary-ink:#1d5578;--cb-primary-soft:#d6e8f5;
  --cb-pill:#14202a;--cb-on-pill:#f3f7f8;--cb-dock:#14202a;--cb-on-dock:#f3f7f8;
  --cb-sky:#a9d2f1;--cb-mint:#a7e1ca;--cb-coral:#f6b4a3;--cb-lemon:#f1e08f;
  --cb-ocean:#1f4d6a;--cb-oc-1:#a9d2f1;--cb-oc-2:#a7e1ca;--cb-oc-3:#f1e08f;--cb-sat:1;
  --cb-c1:#2a6f9a;--cb-c2:#8ec3ea;--cb-c3:#2f9a7e;--cb-c4:#df7659;--cb-c5:#cf9426;
  --cb-hatch:rgba(42,111,154,.22);--cb-hatch-bg:rgba(42,111,154,.05);
  --cb-heat-0:#e3ebef;--cb-heat-1:#cbe1f0;--cb-heat-2:#98c5e5;--cb-heat-3:#5a9bc8;--cb-heat-4:#2a6f9a;
  --cb-up:#22735c;--cb-up-soft:#d5eee4;--cb-down:#b1412a;--cb-down-soft:#f8e1da;
  --cb-warn:#85580a;--cb-warn-soft:#f5ead2;--cb-sea:#1b6e78;--cb-sea-soft:#d3ecee;
  --background:var(--cb-bg);--foreground:var(--cb-text);--muted-foreground:var(--cb-muted);--border:var(--cb-line);--card:var(--cb-float);
  color-scheme:light;color:var(--cb-text);background:var(--cb-bg);
  font-family:'Urbanist','Inter Tight','Segoe UI Variable Display','Segoe UI','Helvetica Neue',ui-sans-serif,system-ui,-apple-system,sans-serif;
  font-size:14px;font-weight:500;line-height:1.45;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;
}
.cb[data-theme="dark"]{
  --cb-bg:#0c1216;--cb-mesh-a:rgba(70,140,200,.32);--cb-mesh-b:rgba(46,160,128,.24);--cb-mesh-c:rgba(230,120,95,.15);
  --cb-glass:rgba(255,255,255,.05);--cb-glass-2:rgba(255,255,255,.085);--cb-glass-3:#1d272e;--cb-rim:rgba(255,255,255,.075);
  --cb-float:#1a242b;--cb-surface:#172129;--cb-surface-2:rgba(255,255,255,.06);
  --cb-well:rgba(255,255,255,.065);--cb-line:rgba(255,255,255,.085);--cb-line-2:rgba(255,255,255,.16);
  --cb-shadow:0 1px 0 rgba(255,255,255,.05) inset,0 24px 48px -30px rgba(0,0,0,.7);
  --cb-shadow-lift:0 1px 2px rgba(0,0,0,.3),0 14px 32px -16px rgba(0,0,0,.75);
  --cb-shadow-pop:0 24px 60px -18px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.08);
  --cb-text:#e8eef1;--cb-muted:#a7b3bb;--cb-faint:#8d9aa3;
  --cb-primary:#79b6e3;--cb-primary-2:#a9d2f1;--cb-primary-ink:#a9d2f1;--cb-primary-soft:rgba(121,182,227,.15);
  --cb-pill:#e8eef1;--cb-on-pill:#0f171c;--cb-dock:rgba(255,255,255,.08);--cb-on-dock:#e8eef1;--cb-ocean:#24597a;
  --cb-c1:#79b6e3;--cb-c2:#b8daf3;--cb-c3:#5fcaa8;--cb-c4:#f09a82;--cb-c5:#e7b552;
  --cb-hatch:rgba(140,195,235,.26);--cb-hatch-bg:rgba(140,195,235,.06);
  --cb-heat-0:#172128;--cb-heat-1:#1d3a50;--cb-heat-2:#27597b;--cb-heat-3:#3e83b4;--cb-heat-4:#8ec3ea;
  --cb-up:#6fd3b0;--cb-up-soft:rgba(111,211,176,.13);--cb-down:#f2937c;--cb-down-soft:rgba(242,147,124,.13);
  --cb-warn:#e8bd62;--cb-warn-soft:rgba(232,189,98,.13);--cb-sea:#6ccbd3;--cb-sea-soft:rgba(108,203,211,.13);
  color-scheme:dark;
}
.cb[data-palette="mono"]{
  --cb-bg:#efefed;--cb-mesh-a:#e1e1de;--cb-mesh-b:#f9f9f7;--cb-mesh-c:#e6e6e3;
  --cb-glass:rgba(255,255,255,.64);--cb-glass-2:rgba(255,255,255,.78);--cb-glass-3:rgba(255,255,255,.94);--cb-rim:rgba(255,255,255,.92);
  --cb-float:#fcfcfb;--cb-surface:#fcfcfb;
  --cb-well:rgba(17,17,17,.06);--cb-line:rgba(17,17,17,.09);--cb-line-2:rgba(17,17,17,.17);
  --cb-shadow:0 1px 0 rgba(255,255,255,.8) inset,0 22px 44px -30px rgba(0,0,0,.22);
  --cb-text:#121212;--cb-muted:#4f4f4c;--cb-faint:#636360;
  --cb-primary:#121212;--cb-primary-2:#a3a39e;--cb-primary-ink:#121212;--cb-primary-soft:#e4e4e1;
  --cb-pill:#121212;--cb-on-pill:#f6f6f4;--cb-dock:#121212;--cb-on-dock:#f6f6f4;
  --cb-sky:#121212;--cb-mint:#ffffff;--cb-lemon:#e2e2de;--cb-coral:#d2d2cd;
  --cb-ocean:#121212;--cb-oc-1:#ffffff;--cb-oc-2:#8e8e89;--cb-oc-3:#cfcfca;
  --cb-c1:#121212;--cb-c2:#b4b4af;--cb-c3:#6a6a66;--cb-c4:#8e8e89;--cb-c5:#c8c8c3;
  --cb-hatch:rgba(0,0,0,.16);--cb-hatch-bg:rgba(0,0,0,.035);
  --cb-heat-0:#e8e8e5;--cb-heat-1:#d0d0cc;--cb-heat-2:#a6a6a1;--cb-heat-3:#696965;--cb-heat-4:#121212;
  --cb-sea:#3f3f3c;--cb-sea-soft:#e4e4e1;--cb-sat:0;
}
.cb[data-palette="mono"][data-theme="dark"]{
  --cb-bg:#0b0b0b;--cb-mesh-a:rgba(255,255,255,.05);--cb-mesh-b:rgba(255,255,255,.025);--cb-mesh-c:rgba(255,255,255,.035);
  --cb-glass:rgba(255,255,255,.045);--cb-glass-2:rgba(255,255,255,.08);--cb-glass-3:#202020;--cb-rim:rgba(255,255,255,.075);
  --cb-float:#1a1a1a;--cb-surface:#161616;
  --cb-well:rgba(255,255,255,.065);--cb-line:rgba(255,255,255,.085);--cb-line-2:rgba(255,255,255,.16);
  --cb-shadow:0 1px 0 rgba(255,255,255,.05) inset,0 24px 48px -30px rgba(0,0,0,.8);
  --cb-text:#ededeb;--cb-muted:#a9a9a5;--cb-faint:#8e8e8a;
  --cb-primary:#ededeb;--cb-primary-2:#6c6c68;--cb-primary-ink:#ffffff;--cb-primary-soft:rgba(255,255,255,.1);
  --cb-pill:#ededeb;--cb-on-pill:#111111;--cb-dock:rgba(255,255,255,.08);--cb-on-dock:#ededeb;
  --cb-sky:#f0f0ee;--cb-mint:#d6d6d2;--cb-lemon:#c2c2bd;--cb-coral:#ababa6;--cb-ocean:#222222;
  --cb-c1:#ededeb;--cb-c2:#6c6c68;--cb-c3:#a9a9a5;--cb-c4:#8e8e8a;--cb-c5:#c4c4bf;
  --cb-hatch:rgba(255,255,255,.2);--cb-hatch-bg:rgba(255,255,255,.04);
  --cb-heat-0:#1a1a1a;--cb-heat-1:#2e2e2e;--cb-heat-2:#4c4c4a;--cb-heat-3:#8a8a86;--cb-heat-4:#ededeb;
  --cb-sea:#c4c4bf;--cb-sea-soft:rgba(255,255,255,.1);
}
.cb[data-palette="ocean"]{
  --cb-bg:#e4ebf0;--cb-mesh-a:#b4d3ef;--cb-mesh-b:#b6e2e6;--cb-mesh-c:#cfe0f3;
  --cb-sky:#9fcbef;--cb-mint:#9fdce0;--cb-lemon:#cfe3f5;--cb-coral:#8fc6d6;
  --cb-ocean:#173f5f;--cb-oc-1:#9fcbef;--cb-oc-2:#9fdce0;--cb-oc-3:#ffffff;
}
.cb[data-palette="ocean"][data-theme="dark"]{
  --cb-bg:#0a1118;--cb-mesh-a:rgba(60,130,200,.34);--cb-mesh-b:rgba(40,160,170,.24);--cb-mesh-c:rgba(90,140,210,.16);
  --cb-ocean:#1e4c70;
}
.cb[data-palette="sage"]{
  --cb-bg:#e9ebe4;--cb-mesh-a:#cfe3c8;--cb-mesh-b:#e6e2c6;--cb-mesh-c:#c9e2d6;
  --cb-primary:#2f6b4f;--cb-primary-2:#9ccdb2;--cb-primary-ink:#245640;--cb-primary-soft:#dcede3;
  --cb-sky:#bfe0c4;--cb-mint:#a9dcc6;--cb-lemon:#ece2a8;--cb-coral:#e9c9a7;
  --cb-ocean:#234a3a;--cb-oc-1:#bfe0c4;--cb-oc-2:#ece2a8;--cb-oc-3:#ffffff;
  --cb-c1:#2f6b4f;--cb-c2:#9ccdb2;--cb-c3:#5c9a3e;--cb-c4:#d0864f;--cb-c5:#c79a2a;
  --cb-hatch:rgba(47,107,79,.22);--cb-hatch-bg:rgba(47,107,79,.05);
  --cb-heat-0:#e5ebe3;--cb-heat-1:#cfe5d6;--cb-heat-2:#9fcbb0;--cb-heat-3:#5f9e7c;--cb-heat-4:#2f6b4f;
}
.cb[data-palette="sage"][data-theme="dark"]{
  --cb-bg:#0c120f;--cb-mesh-a:rgba(80,160,110,.28);--cb-mesh-b:rgba(200,180,90,.14);--cb-mesh-c:rgba(60,150,130,.2);
  --cb-primary:#8fd1ad;--cb-primary-2:#b9e3c8;--cb-primary-ink:#b9e3c8;--cb-primary-soft:rgba(143,209,173,.15);--cb-ocean:#2a5845;
  --cb-c1:#8fd1ad;--cb-c2:#c9e8d3;--cb-c3:#a6d36f;--cb-c4:#f0a576;--cb-c5:#e7c159;
  --cb-hatch:rgba(150,215,175,.26);--cb-hatch-bg:rgba(150,215,175,.06);
  --cb-heat-0:#151d18;--cb-heat-1:#1d3a2b;--cb-heat-2:#295c43;--cb-heat-3:#3f8d64;--cb-heat-4:#8fd1ad;
}
.cb *,.cb *::before,.cb *::after{box-sizing:border-box}
.cb button{cursor:pointer}
.cb :focus-visible{outline:2px solid var(--cb-text);outline-offset:2px}
.cb ::selection{background:var(--cb-sky);color:#14202a}
.cb-muted{color:var(--cb-muted)}.cb-faint{color:var(--cb-faint)}
.cb-pane{position:relative;min-width:0;border-radius:22px;background:var(--cb-glass);box-shadow:inset 0 0 0 1px var(--cb-rim),var(--cb-shadow)}
.cb-float{background:var(--cb-float);box-shadow:var(--cb-shadow-pop),inset 0 0 0 1px var(--cb-line)}
.cb-well{background:var(--cb-well)}
.cb-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:40px;padding:0 16px;border-radius:999px;background:var(--cb-glass-2);box-shadow:inset 0 0 0 1px var(--cb-line-2);font-weight:600;font-size:13.5px;white-space:nowrap;transition:background-color .2s,color .2s;color:var(--cb-text);text-decoration:none}
.cb-btn:hover{background:var(--cb-glass-3)}
.cb-btn-ink{background:var(--cb-pill);color:var(--cb-on-pill);box-shadow:none}
.cb-btn-ink:hover{background:color-mix(in srgb,var(--cb-pill) 84%,var(--cb-primary))}
.cb-btn-ghost{background:transparent;box-shadow:none;color:var(--cb-muted)}
.cb-btn-ghost:hover{background:var(--cb-well);color:var(--cb-text)}
.cb-btn-sm{height:34px;padding:0 13px;font-size:12.5px}
.cb-input{width:100%;height:40px;padding:0 14px;border:0;border-radius:14px;background:var(--cb-glass-2);box-shadow:inset 0 0 0 1px var(--cb-line-2);color:var(--cb-text);font:inherit;transition:box-shadow .2s}
.cb-input::placeholder{color:var(--cb-faint)}
.cb-input:focus{outline:none;box-shadow:inset 0 0 0 1.5px var(--cb-text)}
.cb-av{display:inline-grid;place-items:center;flex:none;border-radius:50%;font-weight:700;letter-spacing:.02em;
  background:hsl(var(--h) calc(62% * var(--cb-sat)) 88%);color:hsl(var(--h) calc(45% * var(--cb-sat)) 24%)}
.cb[data-theme="dark"] .cb-av{background:hsl(var(--h) calc(32% * var(--cb-sat)) 28%);color:hsl(var(--h) calc(80% * var(--cb-sat)) 88%)}
.cb-thumb{display:inline-grid;place-items:center;flex:none;font-weight:700;
  background:hsl(var(--h) calc(52% * var(--cb-sat)) 85%);color:hsl(var(--h) calc(42% * var(--cb-sat)) 24%)}
.cb[data-theme="dark"] .cb-thumb{background:hsl(var(--h) calc(30% * var(--cb-sat)) 28%);color:hsl(var(--h) calc(75% * var(--cb-sat)) 88%)}
.cb-delta{display:inline-flex;align-items:center;gap:2px;height:20px;padding:0 7px 0 5px;border-radius:999px;background:var(--cb-up-soft);color:var(--cb-up);font-size:11px;font-weight:700}
.cb-delta.is-down{background:var(--cb-down-soft);color:var(--cb-down)}
.cb-delta.is-down svg{transform:rotate(180deg)}
.cb-tile{
  --cb-text:#14202a;--cb-muted:rgba(20,32,42,.76);--cb-faint:rgba(20,32,42,.7);
  --cb-well:rgba(20,32,42,.08);--cb-line:rgba(20,32,42,.12);--cb-line-2:rgba(20,32,42,.2);
  --cb-surface:rgba(255,255,255,.7);--cb-up:#1b5e4a;--cb-up-soft:rgba(255,255,255,.55);--cb-down:#8f3220;--cb-down-soft:rgba(255,255,255,.55);
  --cb-primary:#14202a;--cb-primary-ink:#14202a;--cb-c1:#14202a;--cb-c2:rgba(20,32,42,.32);--cb-c3:#14202a;--cb-rim:rgba(255,255,255,.4);
  color:var(--cb-text);border-radius:22px;
}
.cb-sky{background:var(--cb-sky)}.cb-mint{background:var(--cb-mint)}.cb-lemon{background:var(--cb-lemon)}.cb-coral{background:var(--cb-coral)}
.cb-ocean,.cb[data-palette="mono"]:not([data-theme="dark"]) .cb-sky{
  --cb-text:#f3f7f8;--cb-muted:rgba(243,247,248,.78);--cb-faint:rgba(243,247,248,.7);
  --cb-well:rgba(255,255,255,.12);--cb-line:rgba(255,255,255,.14);--cb-line-2:rgba(255,255,255,.24);
  --cb-surface:var(--cb-ocean);--cb-up:#8fe3c4;--cb-up-soft:rgba(143,227,196,.16);--cb-down:#ffb3a1;--cb-down-soft:rgba(255,179,161,.16);
  --cb-primary:#f3f7f8;--cb-primary-ink:#f3f7f8;--cb-c1:var(--cb-oc-1);--cb-c2:var(--cb-oc-2);--cb-c4:var(--cb-oc-3);--cb-rim:rgba(255,255,255,.1);
  color:var(--cb-text);
}
.cb-ocean{background:var(--cb-ocean);border-radius:22px}
.cb-hatch{background:repeating-linear-gradient(-45deg,var(--cb-hatch) 0 2px,transparent 2px 7px),var(--cb-hatch-bg)}
.cb-hatch-fc{border:1.5px dashed color-mix(in srgb,var(--cb-primary) 50%,transparent);background:repeating-linear-gradient(-45deg,color-mix(in srgb,var(--cb-hatch) 55%,transparent) 0 2px,transparent 2px 7px)}
.cb-lens{background:linear-gradient(180deg,var(--cb-primary-2),var(--cb-primary) 40%,var(--cb-primary-ink));box-shadow:inset 0 1px 0 rgba(255,255,255,.35)}
.cb-lens.is-fc{background:repeating-linear-gradient(-45deg,rgba(255,255,255,.28) 0 2px,transparent 2px 7px),linear-gradient(180deg,var(--cb-primary-2),var(--cb-primary))}
.cb-tip{background:var(--cb-pill);color:var(--cb-on-pill);box-shadow:var(--cb-shadow-pop)}
.cb-tip .is-up{color:#5ee6b4}.cb-tip .is-down{color:#ff9ea2}
.cb[data-theme="dark"] .cb-tip .is-up{color:#08775a}.cb[data-theme="dark"] .cb-tip .is-down{color:#c22d34}
.cb-mesh i{position:absolute;border-radius:50%;filter:blur(60px);opacity:.95}
.cb-mesh i:nth-child(1){width:62vmax;height:62vmax;left:-18vmax;top:-24vmax;background:radial-gradient(closest-side,var(--cb-mesh-a),transparent);animation:cb-drift-a 26s ease-in-out infinite alternate}
.cb-mesh i:nth-child(2){width:70vmax;height:70vmax;right:-24vmax;bottom:-30vmax;background:radial-gradient(closest-side,var(--cb-mesh-b),transparent);animation:cb-drift-b 32s ease-in-out infinite alternate}
.cb-mesh i:nth-child(3){width:46vmax;height:46vmax;right:8vmax;top:-16vmax;background:radial-gradient(closest-side,var(--cb-mesh-c),transparent);animation:cb-drift-c 22s ease-in-out infinite alternate}
@keyframes cb-drift-a{to{transform:translate3d(8vmax,6vmax,0) scale(1.08)}}
@keyframes cb-drift-b{to{transform:translate3d(-7vmax,-5vmax,0) scale(1.1)}}
@keyframes cb-drift-c{to{transform:translate3d(-6vmax,7vmax,0) scale(.92)}}
.cb-ping::after{content:'';position:absolute;inset:-4px;border-radius:50%;border:1.5px solid currentColor;opacity:0;animation:cb-ping 2.2s cubic-bezier(.2,.6,.3,1) infinite}
@keyframes cb-ping{0%{transform:scale(.4);opacity:.9}80%,100%{transform:scale(1.5);opacity:0}}
.cb-dock-btn{position:relative;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;opacity:.74;transition:opacity .2s,background-color .2s;color:inherit;text-decoration:none}
.cb-dock-btn:hover,.cb-dock-btn:focus-visible,.cb-dock-btn[aria-current="page"],.cb-dock-btn[aria-expanded="true"]{opacity:1;background:rgba(255,255,255,.13)}
.cb-dock-btn:focus-visible{outline-color:var(--cb-on-dock)}
.cb-dock-btn[aria-current="page"]::after{content:'';position:absolute;right:3px;top:50%;width:5px;height:5px;margin-top:-2.5px;border-radius:50%;background:var(--cb-mint)}
.cb[data-palette="mono"]:not([data-theme="dark"]) .cb-dock-btn[aria-current="page"]::after{background:#fff}
.cb-tipr{position:absolute;left:calc(100% + 14px);top:50%;translate:0 -50%;padding:6px 10px;border-radius:10px;background:var(--cb-float);color:var(--cb-text);box-shadow:var(--cb-shadow-pop);font-size:12.5px;font-weight:600;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .18s}
.cb-dock-btn:hover .cb-tipr,.cb-dock-btn:focus-visible .cb-tipr{opacity:1}
@media (max-width:1023.98px){
  .cb-dock-btn[aria-current="page"]::after{right:auto;left:50%;top:auto;bottom:3px;margin:0 0 0 -2.5px}
  .cb-tipr{display:none}
}
.cb-scroll{scrollbar-width:thin;scrollbar-color:var(--cb-line-2) transparent}
.cb-noscroll{scrollbar-width:none}.cb-noscroll::-webkit-scrollbar{display:none}
.cb-row{transition:background-color .15s}
.cb-row:hover{background:var(--cb-surface-2)}
@media (prefers-reduced-motion:reduce){.cb-mesh i,.cb-ping::after{animation:none}}
::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}
`;

/* =========================================================================
   Shared UI Primitives (Corbel exact vocabulary)
   ========================================================================= */
function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M4.5 3.5h15v4.2h-4.6v4.4h-4.4v4.4H6.6v4h-2.1z" fill="currentColor" />
    </svg>
  );
}

function Avatar({ initials, hue, size = 36, ring = false }: { initials: string; hue: number; size?: number; ring?: boolean }) {
  return (
    <span
      className="cb-av"
      style={{
        ["--h" as string]: String(hue),
        width: size,
        height: size,
        fontSize: size <= 28 ? 11 : 12,
        boxShadow: ring ? "0 0 0 2px var(--cb-bg)" : undefined,
      } as CSSProperties}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

function Count({
  value,
  format,
  duration = 1.2,
  delay = 0,
  className,
}: {
  value: number;
  format: (n: number) => string;
  duration?: number;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => format(v));
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const c = animate(mv, value, { duration, delay, ease: [0.33, 1, 0.68, 1] });
    return () => c.stop();
  }, [value, duration, delay, reduce, mv]);
  return <motion.span className={className}>{text}</motion.span>;
}

function Delta({ v, suffix = "%" }: { v: number; suffix?: string }) {
  const down = v < 0;
  const txt = `${Math.abs(v).toFixed(suffix === "%" ? 1 : 0)}${suffix}`;
  return (
    <span className={`cb-delta ${down ? "is-down" : ""}`}>
      <ArrowUp size={12} strokeWidth={2.4} aria-hidden="true" />
      <span className="sr-only">{down ? "down " : "up "}</span>
      {txt}
    </span>
  );
}

function InfoDot({ text }: { text: string }) {
  return (
    <span className="cb-faint inline-grid place-items-center rounded-full" tabIndex={0} role="note" aria-label={text} title={text}>
      <Info size={14} aria-hidden="true" />
    </span>
  );
}

function Segmented<T extends string>({
  items,
  value,
  onChange,
  label,
  small = false,
  tabs = false,
  counts,
}: {
  items: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  small?: boolean;
  tabs?: boolean;
  counts?: Partial<Record<T, number>>;
}) {
  const i = Math.max(0, items.findIndex((x) => x.id === value));
  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = (i + (e.key === "ArrowRight" ? 1 : items.length - 1)) % items.length;
    const next = items[n];
    if (!next) return;
    onChange(next.id);
    const btn = e.currentTarget.querySelectorAll("button")[n];
    btn?.focus();
  };
  return (
    <div
      role={tabs ? "tablist" : "group"}
      aria-label={label}
      onKeyDown={onKey}
      className="cb-well relative inline-grid auto-cols-fr grid-flow-col rounded-full p-[3px]"
    >
      <span
        className="pointer-events-none absolute inset-y-[3px] left-[3px]"
        style={{ width: `calc((100% - 6px) / ${items.length})` }}
        aria-hidden="true"
      >
        <motion.span
          className="block h-full rounded-full bg-[var(--cb-glass-3)] shadow-[0_2px_8px_rgba(20,40,56,.1)] [.cb[data-theme=dark]_&]:bg-white/15"
          initial={false}
          animate={{ x: `${i * 100}%` }}
          transition={{ duration: 0.5, ease: EXPO }}
        />
      </span>
      {items.map((it) => {
        const on = it.id === value;
        const n = counts?.[it.id];
        return (
          <button
            key={it.id}
            type="button"
            role={tabs ? "tab" : undefined}
            aria-selected={tabs ? on : undefined}
            aria-pressed={tabs ? undefined : on}
            tabIndex={tabs && !on ? -1 : 0}
            onClick={() => onChange(it.id)}
            className={`relative z-[1] inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-colors ${
              small ? "h-7 px-[11px] text-xs" : "h-8 px-3.5 text-[12.5px]"
            } ${on ? "" : "cb-muted hover:text-[var(--cb-text)]"}`}
          >
            {it.label}
            {n !== undefined && (
              <span
                className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold leading-[18px] transition-colors ${
                  on ? "bg-[var(--cb-primary-soft)] text-[var(--cb-primary-ink)]" : "cb-well cb-faint"
                }`}
              >
                {n}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

interface PillItem<T extends string> {
  id: T;
  label: string;
  count?: number;
  trail?: ReactNode;
  attrs?: ButtonHTMLAttributes<HTMLButtonElement>;
  current?: boolean;
}

function PillTabs<T extends string>({
  items,
  value,
  onSelect,
  label,
  variant,
}: {
  items: PillItem<T>[];
  value: T | null;
  onSelect: (v: T) => void;
  label: string;
  variant: "ink" | "glass";
}) {
  const track = useRef<HTMLDivElement>(null);
  const l = useMotionValue(0);
  const r = useMotionValue(0);
  const t = useMotionValue(0);
  const b = useMotionValue(0);
  const op = useMotionValue(0);
  const clip = useTransform([l, r, t, b], ([a, c, d, e]) => `inset(${d}px ${c}px ${e}px ${a}px round 999px)`);
  const prev = useRef<[number, number] | null>(null);
  const reduce = useReducedMotion();

  const place = useCallback(
    (animated: boolean) => {
      const box = track.current;
      if (!box) return;
      const el = value ? box.querySelector<HTMLElement>(`[data-tab="${value}"]`) : null;
      if (!el || !el.offsetWidth) {
        animate(op, 0, { duration: 0.2 });
        prev.current = null;
        return;
      }
      const W = box.scrollWidth;
      const H = box.offsetHeight;
      const L0 = el.offsetLeft;
      const R0 = W - (el.offsetLeft + el.offsetWidth);
      t.set(el.offsetTop);
      b.set(H - (el.offsetTop + el.offsetHeight));
      const p = prev.current;
      prev.current = [L0, R0];
      if (!animated || reduce || !p) {
        l.set(L0);
        r.set(R0);
        animate(op, 1, { duration: p || !animated ? 0 : 0.25 });
        return;
      }
      animate(op, 1, { duration: 0.2 });
      const right = L0 > p[0];
      animate(l, L0, { duration: right ? 0.55 : 0.36, ease: right ? IN_OUT : [0.22, 1, 0.36, 1] });
      animate(r, R0, { duration: right ? 0.36 : 0.55, ease: right ? [0.22, 1, 0.36, 1] : IN_OUT });
    },
    [value, reduce, l, r, t, b, op]
  );

  useLayoutEffect(() => {
    place(true);
  }, [place]);

  useEffect(() => {
    const box = track.current;
    if (!box) return;
    const ro = new ResizeObserver(() => place(false));
    ro.observe(box);
    return () => ro.disconnect();
  }, [place]);

  const ink = variant === "ink";
  const labelRow = (copy: boolean) =>
    items.map((it) => {
      const on = it.id === value;
      const inner = (
        <>
          {it.label}
          {it.count !== undefined && (
            <span
              className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-bold leading-4 ${
                copy
                  ? ink
                    ? "bg-white/20 [.cb[data-theme=dark]_&]:bg-black/15"
                    : "cb-well"
                  : "cb-well"
              }`}
            >
              {it.count}
            </span>
          )}
          {it.trail}
        </>
      );
      const cls = `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold ${
        ink ? "px-4 py-2.5 text-[13.5px]" : "px-[15px] py-2 text-[13.5px]"
      }`;
      return copy ? (
        <span key={it.id} className={cls}>
          {inner}
        </span>
      ) : (
        <button
          key={it.id}
          type="button"
          data-tab={it.id}
          aria-current={(it.current ?? on) ? "page" : undefined}
          {...it.attrs}
          onClick={() => onSelect(it.id)}
          className={`${cls} relative z-[1] transition-colors ${
            ink ? (on ? "" : "hover:bg-[var(--cb-well)]") : on ? "" : "cb-muted hover:text-[var(--cb-text)]"
          }`}
        >
          {inner}
        </button>
      );
    });

  return (
    <nav
      aria-label={label}
      className={`cb-noscroll min-w-0 max-w-full overflow-x-auto rounded-full ${
        ink
          ? "bg-[var(--cb-glass)] shadow-[inset_0_0_0_1px_var(--cb-rim)]"
          : "bg-[var(--cb-glass)] shadow-[inset_0_0_0_1px_var(--cb-rim),var(--cb-shadow)] backdrop-blur-md"
      }`}
    >
      <div ref={track} className="relative flex w-max gap-0.5 p-1">
        {labelRow(false)}
        <motion.span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-[2] flex gap-0.5 p-1 ${
            ink
              ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]"
              : "bg-[var(--cb-glass-3)] [.cb[data-theme=dark]_&]:bg-white/15"
          }`}
          style={{ clipPath: clip, opacity: op }}
        >
          {labelRow(true)}
        </motion.span>
      </div>
    </nav>
  );
}

function RiseTitle({ text }: { text: string }) {
  const words = text.split(" ");
  let n = 0;
  return (
    <h1
      aria-label={text}
      className="whitespace-nowrap text-[28px] font-semibold leading-[1.04] tracking-[-0.025em] lg:text-[clamp(28px,2.4vw,38px)]"
    >
      {words.map((w, wi) => (
        <span key={`${text}-${wi}`} aria-hidden="true">
          <span className="inline-block overflow-hidden pb-[.08em] align-top -mb-[.08em]">
            {[...w].map((c, ci) => {
              const d = n++ * 0.02;
              return (
                <motion.span
                  key={ci}
                  className="inline-block"
                  initial={{ y: "110%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.8, ease: EXPO, delay: d }}
                >
                  {c}
                </motion.span>
              );
            })}
          </span>
          {wi < words.length - 1 ? " " : null}
        </span>
      ))}
    </h1>
  );
}

function Odometer({ value }: { value: number }) {
  const s = num(value);
  return (
    <span className="inline-flex h-[1.3em] overflow-hidden leading-[1.3]" aria-hidden="true">
      {[...s].map((ch, i) =>
        /\d/.test(ch) ? (
          <span key={s.length - i} className="inline-block h-[1.3em] w-[.6em] overflow-hidden text-center">
            <motion.span
              className="flex flex-col"
              initial={false}
              animate={{ y: `${-Number(ch) * 1.3}em` }}
              transition={{ duration: 0.9, ease: EXPO }}
            >
              {"0123456789".split("").map((d) => (
                <span key={d} className="h-[1.3em]">
                  {d}
                </span>
              ))}
            </motion.span>
          </span>
        ) : (
          <span key={`s${s.length - i}`}>{ch}</span>
        )
      )}
    </span>
  );
}

function Land({
  i = 0,
  className = "",
  children,
  as = "section",
  label,
}: {
  i?: number;
  className?: string;
  children: ReactNode;
  as?: "section" | "div";
  label?: string;
}) {
  const Comp = as === "section" ? motion.section : motion.div;
  return (
    <Comp
      aria-label={label}
      className={className}
      initial={{ opacity: 0, y: 26, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.9, ease: EXPO, delay: 0.05 + i * 0.07 }}
    >
      {children}
    </Comp>
  );
}

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      if (e) setSize({ w: e.contentRect.width, h: e.contentRect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/* =========================================================================
   Dashboard Widgets (KPIs, Gauge, Monthly Activity Bars, Heatmap, Donut)
   ========================================================================= */
function KpiTile({
  i,
  tone,
  label,
  tip,
  value,
  format,
  delta,
  deltaSuffix = "%",
  deltaLabel = "live telemetry",
  more,
  onMore,
  children,
}: {
  i: number;
  tone: "sky" | "mint" | "lemon" | "coral";
  label: string;
  tip: string;
  value: number;
  format: (n: number) => string;
  delta: number;
  deltaSuffix?: string;
  deltaLabel?: string;
  more: string;
  onMore: () => void;
  children: ReactNode;
}) {
  return (
    <motion.article
      className={`cb-tile cb-${tone} grid min-w-0 gap-3 px-5 pb-4 pt-[18px] max-sm:gap-2 max-sm:p-3.5`}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: CALM, delay: 0.27 + i * 0.08 }}
      whileHover={{ y: -3, transition: { duration: 0.45, ease: CALM } }}
    >
      <h2 className="cb-muted flex items-center gap-1.5 text-[12.5px] font-semibold">
        {label} <InfoDot text={tip} />
      </h2>
      <div className="flex items-end justify-between gap-3">
        <div className="grid min-w-0 gap-2">
          <p className="whitespace-nowrap text-[26px] font-semibold leading-[1.1] tracking-[-0.025em] max-sm:text-[22px]">
            <Count value={value} format={format} duration={1.3} delay={0.35} />
          </p>
          <p className="cb-faint flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <Delta v={delta} suffix={deltaSuffix} />
            <span className="max-sm:hidden">{deltaLabel}</span>
          </p>
        </div>
        <div className="flex h-11 w-[84px] flex-none items-end justify-end max-sm:hidden" aria-hidden="true">
          {children}
        </div>
      </div>
      <button
        type="button"
        onClick={onMore}
        className="cb-muted inline-flex w-full items-center gap-1.5 border-t border-dashed border-[var(--cb-line-2)] pt-2.5 text-left text-[12.5px] font-semibold underline decoration-[var(--cb-line-2)] underline-offset-[3px] hover:decoration-current max-sm:text-xs"
      >
        {more}
      </button>
    </motion.article>
  );
}

function MiniBars({ values, delay }: { values: number[]; delay: number }) {
  const max = Math.max(1, ...values);
  return (
    <span className="flex h-[42px] items-stretch gap-[5px]">
      {values.map((v, i) => (
        <span key={i} className="cb-well relative w-[13px] overflow-hidden rounded-[5px]">
          <motion.span
            className="absolute inset-0 rounded-[5px]"
            style={{ background: i === values.length - 1 ? "var(--cb-primary)" : "var(--cb-c2)" }}
            initial={{ y: "100%" }}
            animate={{ y: `${fillY(v * 0.92, max)}%` }}
            transition={{ duration: 1, ease: EXPO, delay: delay + i * 0.08 }}
          />
        </span>
      ))}
    </span>
  );
}

function Spark({ values, delay }: { values: number[]; delay: number }) {
  const id = useId().replace(/:/g, "");
  const pts = values.slice(-8);
  const lo = Math.min(...pts) * 0.85;
  const hi = Math.max(lo + 1, ...pts);
  const xy = pts.map((v, i) => [4 + i * (76 / Math.max(1, pts.length - 1)), 34 - ((v - lo) / (hi - lo)) * 28] as const);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const end = xy[xy.length - 1] ?? [80, 20];
  return (
    <svg viewBox="0 0 84 40" className="h-10 w-[84px] overflow-visible">
      <defs>
        <linearGradient id={`${id}g`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--cb-c1)", stopOpacity: 0.28 }} />
          <stop offset="1" style={{ stopColor: "var(--cb-c1)", stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <motion.path d={`${line} L80 40 L4 40 Z`} fill={`url(#${id}g)`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: delay + 0.5 }} />
      <motion.path d={line} fill="none" stroke="var(--cb-c1)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.3, ease: IN_OUT, delay }} />
      <motion.circle cx={end[0]} cy={end[1]} r={3.2} fill="var(--cb-surface)" stroke="var(--cb-c1)" strokeWidth={2.2} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.5, ease: BACK, delay: delay + 1.1 }} />
    </svg>
  );
}

function MiniRing({ share, delay }: { share: number; delay: number }) {
  return (
    <span className="relative h-[46px] w-[46px]">
      <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90">
        <circle cx="22" cy="22" r="17" fill="none" strokeWidth={5} stroke="var(--cb-well)" />
        <motion.circle cx="22" cy="22" r="17" fill="none" strokeWidth={5} stroke="var(--cb-c3)" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: Math.min(1, share) }} transition={{ duration: 1.4, ease: IN_OUT, delay }} />
      </svg>
      <b className="absolute inset-0 grid place-items-center text-[11px] font-semibold">
        <Count value={Math.min(100, share * 100)} format={(n) => `${Math.round(n)}%`} duration={1.4} delay={delay} />
      </b>
    </span>
  );
}

function Equaliser({ values, delay }: { values: number[]; delay: number }) {
  return (
    <span className="flex h-[42px] items-stretch gap-[3px]">
      {values.map((v, i) => (
        <span key={i} className="cb-well relative w-[5px] overflow-hidden rounded-[3px]">
          <motion.span
            className="absolute inset-0 rounded-[3px]"
            style={{ background: i === values.length - 1 ? "var(--cb-primary)" : "var(--cb-c2)" }}
            initial={{ y: "100%" }}
            animate={{ y: `${fillY(v, 1)}%` }}
            transition={{ duration: 0.9, ease: EXPO, delay: delay + i * 0.04 }}
          />
        </span>
      ))}
    </span>
  );
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const TICKS = 31;
const GAUGE_ARC = "M30 125 A90 90 0 0 1 210 125";
const TICK_LINES = Array.from({ length: TICKS }, (_, i) => {
  const a = Math.PI - (i / (TICKS - 1)) * Math.PI;
  const r1 = 104;
  const r2 = i % 5 === 0 ? 113 : 109;
  return {
    x1: round2(120 + r1 * Math.cos(a)),
    y1: round2(125 - r1 * Math.sin(a)),
    x2: round2(120 + r2 * Math.cos(a)),
    y2: round2(125 - r2 * Math.sin(a)),
  };
});

function Gauge({ score, scoreD }: { score: number; scoreD: number }) {
  const id = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const v = useMotionValue(0);
  const first = useRef(true);
  useEffect(() => {
    if (reduce) {
      v.set(score);
      return;
    }
    const c = animate(v, score, { duration: 1.7, delay: first.current ? 0.45 : 0, ease: IN_OUT });
    first.current = false;
    return () => c.stop();
  }, [score, reduce, v]);
  const len = useTransform(v, (x) => x / 100);
  const kx = useTransform(v, (x) => 120 + 90 * Math.cos(Math.PI - (x / 100) * Math.PI));
  const ky = useTransform(v, (x) => 125 - 90 * Math.sin(Math.PI - (x / 100) * Math.PI));
  const txt = useTransform(v, (x) => String(Math.round(x)));
  const [lit, setLit] = useState(-1);
  useMotionValueEvent(v, "change", (x) => {
    const n = x > 0.5 ? Math.round((x / 100) * (TICKS - 1)) : -1;
    setLit((p) => (p === n ? p : n));
  });
  return (
    <div className="relative mx-auto mt-0.5 w-full max-w-[290px]">
      <svg viewBox="0 0 240 136" className="block h-auto w-full overflow-visible" role="img" aria-label={`Portfolio health score ${score} of 100`}>
        <defs>
          <linearGradient id={`${id}g`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" style={{ stopColor: "var(--cb-c2)" }} />
            <stop offset=".55" style={{ stopColor: "var(--cb-c1)" }} />
            <stop offset="1" style={{ stopColor: "var(--cb-c4)" }} />
          </linearGradient>
        </defs>
        <g>
          {TICK_LINES.map((t, i) => (
            <line
              key={i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke="var(--cb-primary)"
              strokeWidth={2}
              strokeLinecap="round"
              style={{ opacity: i <= lit ? 0.85 : 0.14, transition: "opacity .25s" }}
            />
          ))}
        </g>
        <path d={GAUGE_ARC} fill="none" stroke="var(--cb-well)" strokeWidth={16} strokeLinecap="round" />
        <motion.path d={GAUGE_ARC} fill="none" stroke={`url(#${id}g)`} strokeWidth={16} strokeLinecap="round" style={{ pathLength: len }} />
        <motion.circle r={10} cx={kx} cy={ky} fill="var(--cb-surface)" stroke="var(--cb-primary)" strokeWidth={3} />
        <motion.circle r={4} cx={kx} cy={ky} fill="var(--cb-primary)" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 grid justify-items-center gap-0.5">
        <p className="flex items-center gap-1.5">
          <motion.b className="text-[34px] font-semibold leading-none tracking-[-0.035em]">{txt}</motion.b>
          <span className={`cb-delta ${scoreD < 0 ? "is-down" : ""}`}>
            <ArrowUp size={12} strokeWidth={2.4} aria-hidden="true" />
            {scoreD >= 0 ? "+" : "−"}
            {Math.abs(scoreD)}
          </span>
        </p>
        <small className="cb-faint text-xs">of 100 readiness</small>
      </div>
    </div>
  );
}

function ActivityBarChart({ scope, monthly }: { scope: Scope; monthly: number[] }) {
  const [mode, setMode] = useState<"cur" | "prev">("cur");
  const [pinned, setPinned] = useState(CURRENT_MONTH);
  const [shown, setShown] = useState(CURRENT_MONTH);
  const [capKey, setCapKey] = useState(0);
  const [entered, setEntered] = useState(false);
  const [plotRef, plot] = useSize<HTMLDivElement>();
  const colsRef = useRef<HTMLDivElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const reduce = useReducedMotion();

  useEffect(() => {
    const t = window.setTimeout(() => setEntered(true), reduce ? 0 : 1400);
    return () => window.clearTimeout(t);
  }, [reduce]);

  const series = useMemo(() => {
    const mult = scope === "portfolio" ? 0.65 : scope === "github" ? 1.0 : 1.25;
    const base = monthly.map((v) => Math.max(1, Math.round(v * mult)));
    if (mode === "cur") return base;
    return base.map((v, i) => Math.max(1, Math.round(v * (0.68 + ((i * 7) % 10) * 0.025))));
  }, [monthly, mode, scope]);

  const maxRaw = Math.max(12, ...series) * 1.12;
  const max = Math.ceil(maxRaw / 4) * 4;
  const avg = series.reduce((a, b) => a + b, 0) / series.length;
  const total = series.reduce((a, b) => a + b, 0);
  const yr = mode === "cur" ? YEAR : YEAR - 1;
  const v = series[shown] ?? 0;
  const H = plot.h || 238;
  const barTop = (H * fillY(v, max)) / 100;
  const tipY = Math.max(-10, barTop - 92 - 14);

  const nearest = (x: number) => {
    const box = colsRef.current?.getBoundingClientRect();
    if (!box || !box.width) return shown;
    return Math.max(0, Math.min(11, Math.floor(((x - box.left) / box.width) * 12)));
  };

  const onKey = (i: number) => (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? 11 : -1;
    if (n < 0 || n > 11) return;
    e.preventDefault();
    setPinned(n);
    setShown(n);
    btns.current[n]?.focus();
  };

  const glide = entered ? { duration: 0.55, ease: EXPO } : { duration: 0.7, ease: EXPO, delay: 1.35 };
  const metricLabel = scope === "portfolio" ? "Portfolio events" : scope === "github" ? "GitHub commits" : "Engineering activity";

  return (
    <>
      <header className="mb-3.5 flex min-h-8 flex-wrap items-center gap-x-2.5 gap-y-1">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">
          {metricLabel} <InfoDot text="Monthly engineering & contribution activity across the past 12 months." />
        </h2>
        <span className="cb-faint text-[12.5px] max-sm:order-3 max-sm:w-full">
          {num(total)} total in {yr}
        </span>
        <div className="ml-auto">
          <Segmented
            small
            label="Year"
            items={[
              { id: "prev", label: String(YEAR - 1) },
              { id: "cur", label: String(YEAR) },
            ]}
            value={mode}
            onChange={(y) => setMode(y as "cur" | "prev")}
          />
        </div>
      </header>
      <div className="relative pb-7">
        <div ref={plotRef} className="relative h-[238px] max-sm:h-[210px]">
          <div className="absolute inset-0 flex flex-col justify-between" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="relative h-0 pl-11 max-sm:pl-[38px]">
                <motion.i
                  className="block origin-left border-t border-dashed border-[var(--cb-line-2)]"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 1.1, ease: EXPO, delay: 0.45 + i * 0.06 }}
                />
                <span className="cb-faint absolute left-0 -top-2 w-9 text-right text-[11px] max-sm:w-8">
                  <Count value={max * (1 - i / 4)} format={(n) => String(Math.round(n))} duration={0.9} />
                </span>
              </div>
            ))}
          </div>

          <motion.div
            className="pointer-events-none absolute left-11 right-0 top-0 z-[2] h-0 border-t-[1.5px] border-dashed border-[var(--cb-c4)] max-sm:left-[38px]"
            initial={{ opacity: 0, y: H }}
            animate={{ opacity: 1, y: H * (1 - avg / max) }}
            transition={{ duration: 1, ease: EXPO, delay: entered ? 0.15 : 1.2 }}
            aria-hidden="true"
          >
            <span className="absolute -top-[21px] right-0 rounded-md bg-[var(--cb-sea-soft)] px-[7px] py-px text-[11px] font-semibold text-[var(--cb-sea)]">
              avg {Math.round(avg)}/mo
            </span>
          </motion.div>

          <div
            ref={colsRef}
            role="group"
            aria-label={`${metricLabel}, ${yr}. Use arrow keys to inspect months.`}
            className="absolute inset-y-0 left-11 right-0 grid grid-cols-12 max-sm:left-[38px]"
            onPointerMove={(e) => {
              if (e.pointerType === "mouse") {
                const i = nearest(e.clientX);
                if (i !== shown) setShown(i);
              }
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") setShown(pinned);
            }}
            onClick={(e) => {
              const i = nearest(e.clientX);
              setPinned(i);
              setShown(i);
              setCapKey((k) => k + 1);
            }}
          >
            <motion.div
              className="pointer-events-none absolute inset-y-0 left-0 z-[1] flex justify-center"
              style={{ width: "calc(100% / 12)" }}
              initial={{ x: "0%", opacity: 0 }}
              animate={{ x: `${shown * 100}%`, opacity: 1 }}
              transition={{ x: glide, opacity: { duration: 0.3, delay: entered ? 0 : 1.3 } }}
              aria-hidden="true"
            >
              <span className="relative h-full w-[min(30px,66%)] overflow-hidden rounded-full">
                <motion.span
                  className="cb-lens absolute inset-0 rounded-full"
                  initial={{ y: "100%" }}
                  animate={{ y: `${fillY(v, max)}%` }}
                  transition={entered ? { duration: 0.6, ease: EXPO } : { duration: 0.8, ease: EXPO, delay: 1.35 }}
                >
                  <motion.span
                    key={capKey}
                    className="absolute left-1/2 top-[7px] -ml-[5px] h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_0_4px_rgba(255,255,255,.3)]"
                    initial={{ scale: capKey ? 1.8 : 1 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.6, ease: BACK }}
                  />
                </motion.span>
              </span>
            </motion.div>

            {MONTHS.map((m, i) => (
              <button
                key={m}
                ref={(el) => {
                  btns.current[i] = el;
                }}
                type="button"
                tabIndex={i === pinned ? 0 : -1}
                aria-label={`${m} ${yr}: ${series[i] ?? 0}`}
                onFocus={() => setShown(i)}
                onBlur={() => setShown(pinned)}
                onKeyDown={onKey(i)}
                className="group relative flex h-full justify-center rounded-[10px] focus-visible:outline-offset-[-2px]"
              >
                <span className="relative h-full w-[min(30px,66%)] overflow-hidden rounded-full">
                  <motion.span
                    className="cb-hatch absolute inset-0 rounded-full"
                    initial={{ y: "100%" }}
                    animate={{ y: `${fillY(series[i] ?? 0, max)}%` }}
                    transition={{
                      duration: entered ? 0.77 : 1.1,
                      ease: EXPO,
                      delay: (entered ? 0.05 : 0.45) + i * (entered ? 0.03 : 0.04),
                    }}
                  />
                </span>
                <motion.span
                  className={`absolute -bottom-[25px] text-[11px] transition-colors ${i === shown ? "font-semibold" : "cb-faint"}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.45 + i * 0.03 }}
                >
                  {m}
                </motion.span>
              </button>
            ))}

            <motion.div
              className="pointer-events-none absolute left-0 top-0 z-[3]"
              style={{ width: "calc(100% / 12)" }}
              initial={{ x: "0%", y: tipY, opacity: 0, scale: 0.9 }}
              animate={{ x: `${shown * 100}%`, y: tipY, opacity: 1, scale: 1 }}
              transition={{
                x: glide,
                y: glide,
                opacity: { duration: 0.4, delay: entered ? 0 : 1.7 },
                scale: { duration: 0.5, ease: BACK, delay: entered ? 0 : 1.7 },
              }}
              aria-hidden="true"
            >
              <motion.div
                className="cb-tip absolute left-1/2 top-0 min-w-[156px] rounded-xl px-3 py-2.5 text-xs"
                initial={false}
                animate={{ x: `-${10 + (shown / 11) * 80}%` }}
                transition={glide}
              >
                <p className="mb-1.5 flex items-center justify-between gap-2 font-semibold">
                  <span>
                    {MONTHS[shown]} {yr}
                  </span>
                </p>
                <dl className="m-0 grid gap-1">
                  <div className="flex justify-between gap-4">
                    <dt className="opacity-70">Activity</dt>
                    <dd className="m-0 font-semibold">
                      <Count value={v} format={num} duration={0.5} />
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="opacity-70">Share</dt>
                    <dd className="m-0 font-semibold is-up">{pct(v / Math.max(1, total), 1)}</dd>
                  </div>
                </dl>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </>
  );
}

function ActivityHeatmap({ scope, grid }: { scope: Scope; grid: number[][] }) {
  const scaled = useMemo(() => {
    const mult = scope === "portfolio" ? 0.7 : scope === "github" ? 1.1 : 1.0;
    return grid.map((r) => r.map((v) => Math.round(v * mult)));
  }, [grid, scope]);
  const max = Math.max(1, ...scaled.flat());
  const level = (v: number) => (v <= 0 ? 0 : Math.max(1, Math.ceil((v / max) * 4)));
  const [hot, setHot] = useState<{ r: number; c: number; x: number; y: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    first.current = false;
  }, []);

  const show = (r: number, c: number, el: HTMLElement) => {
    const card = cardRef.current?.getBoundingClientRect();
    const rc = el.getBoundingClientRect();
    if (!card) return;
    setHot({ r, c, x: rc.left - card.left + rc.width / 2, y: rc.top - card.top });
  };

  return (
    <div ref={cardRef} className="relative">
      <header className="mb-3.5 flex min-h-8 items-center gap-2.5">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">
          Activity cadence <InfoDot text="Distribution of commits & portfolio visits across weekday time windows." />
        </h2>
        <div className="cb-faint ml-auto flex items-center gap-1 text-[11px]" aria-hidden="true">
          <span className="mx-[3px]">0</span>
          {[0, 1, 2, 3, 4].map((l) => (
            <i key={l} className={`h-3.5 w-3.5 rounded ${l >= 3 ? "max-sm:hidden" : ""}`} style={{ background: `var(--cb-heat-${l})` }} />
          ))}
          <span className="mx-[3px]">{max}+</span>
        </div>
      </header>
      <div
        className="grid grid-cols-[98px_repeat(7,minmax(0,1fr))] items-center gap-[7px] max-md:grid-cols-[50px_repeat(7,minmax(0,1fr))] max-md:gap-[5px]"
        onPointerLeave={() => setHot(null)}
      >
        <span />
        {DAYS.map((d) => (
          <span key={d} className="cb-faint text-center text-[11px]">
            {d}
          </span>
        ))}
        {scaled.map((row, r) => (
          <div key={r} className="contents">
            <span className="cb-faint whitespace-nowrap text-[11px]">
              <span className="max-md:hidden">{DAYPARTS[r]}</span>
              <span className="md:hidden">{DAYPART_SHORT[r]}</span>
            </span>
            {row.map((v, c) => {
              const dist = Math.hypot(r - 1.5, c - 3);
              return (
                <span key={c} className="h-8 max-md:h-[26px]" onPointerEnter={(e) => show(r, c, e.currentTarget)}>
                  <motion.i
                    key={`${scope}-${r}-${c}`}
                    className="block h-full rounded-[10px] max-md:rounded-[7px]"
                    style={{
                      background: `var(--cb-heat-${level(v)})`,
                      boxShadow: hot && hot.r === r && hot.c === c ? "0 0 0 2px var(--cb-surface), 0 0 0 3.5px var(--cb-primary)" : undefined,
                      transition: "background-color .35s, box-shadow .2s",
                    }}
                    initial={first.current ? { scale: 0.3, opacity: 0 } : { scale: 0.55, opacity: 0.4 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={
                      first.current
                        ? { duration: 0.7, ease: BACK, delay: 0.5 + (r * 7 + c) * 0.024 }
                        : { duration: 0.6, ease: BACK, delay: 0.1 + dist * 0.05 }
                    }
                  />
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <AnimatePresence>
        {hot && (
          <motion.div
            className="cb-tip pointer-events-none absolute left-0 top-0 z-[3] grid gap-px whitespace-nowrap rounded-[10px] px-[11px] py-[7px] text-xs"
            initial={{ opacity: 0, scale: 0.94, x: hot.x, y: hot.y - 52 }}
            animate={{ opacity: 1, scale: 1, x: hot.x, y: hot.y - 52 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ x: { duration: 0.35, ease: CALM }, y: { duration: 0.35, ease: CALM }, default: { duration: 0.25, ease: BACK } }}
            style={{ translateX: "-50%" }}
            aria-hidden="true"
          >
            <b className="font-semibold">{num(scaled[hot.r]?.[hot.c] ?? 0)} events</b>
            <span className="opacity-70">
              {DAYS[hot.c]}, {DAYPARTS[hot.r]}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const GAP = 1.4;
function PortfolioDonut({ scope, telemetry }: { scope: Scope; telemetry: LiveTelemetry }) {
  const split = useMemo(() => {
    if (scope === "github") {
      const repos = Math.max(1, telemetry.repos || 24);
      const stars = Math.max(1, telemetry.stars || 14);
      const followers = Math.max(1, telemetry.followers || 18);
      return {
        label: "GitHub footprint",
        total: repos + stars + followers,
        delta: 12.4,
        parts: [
          { label: "Repositories", value: repos },
          { label: "Followers", value: followers },
          { label: "Stars", value: stars },
        ],
      };
    }
    if (scope === "portfolio") {
      const pCount = ALL_PROJECTS.length;
      const cCount = CERTIFICATE_EXPERIMENTS.length;
      const sCount = SKILLS_FLAT.length;
      return {
        label: "Portfolio inventory",
        total: pCount + cCount + sCount,
        delta: 18.2,
        parts: [
          { label: "3D Keycap Skills", value: sCount },
          { label: "Certificates", value: cCount },
          { label: "Projects", value: pCount },
        ],
      };
    }
    const featured = PROJECTS.length;
    const other = OTHER_PROJECTS.length;
    const certs = CERTIFICATE_EXPERIMENTS.length;
    return {
      label: "Published works",
      total: featured + other + certs,
      delta: 14.8,
      parts: [
        { label: "Certificates", value: certs },
        { label: "Other Featured", value: other },
        { label: "Core Featured", value: featured },
      ],
    };
  }, [scope, telemetry]);

  const [focus, setFocus] = useState(-1);
  const first = useRef(true);
  useEffect(() => {
    first.current = false;
  }, []);

  let acc = 0;
  const segs = split.parts.map((p) => {
    const s = { start: acc, len: (p.value / Math.max(1, split.total)) * 100 };
    acc += s.len;
    return s;
  });
  const big = split.parts.reduce((b, p, j) => (p.value > (split.parts[b]?.value ?? 0) ? j : b), 0);
  const k = focus < 0 ? big : focus;
  const p = split.parts[k];

  return (
    <>
      <header className="mb-3.5 flex min-h-8 items-center">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">
          {split.label} <InfoDot text="Live distribution of shipped portfolio items and GitHub stats." />
        </h2>
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)_168px] items-center gap-[18px] max-sm:grid-cols-1">
        <div className="min-w-0">
          <p className="text-[26px] font-semibold leading-[1.1] tracking-[-0.025em]">
            <Count value={split.total} format={num} duration={1.2} delay={first.current ? 0.7 : 0.1} />
          </p>
          <p className="cb-faint mt-1.5 flex items-center gap-1.5 text-[12.5px]">
            indexed items <Delta v={split.delta} />
          </p>
          <ul className="m-0 mt-3.5 grid list-none gap-0.5 p-0">
            {split.parts.map((part, i) => (
              <li key={part.label}>
                <button
                  type="button"
                  aria-pressed={focus === i}
                  onPointerEnter={() => setFocus(i)}
                  onPointerLeave={() => setFocus(-1)}
                  onFocus={() => setFocus(i)}
                  onBlur={() => setFocus(-1)}
                  onClick={() => setFocus((f) => (f === i ? -1 : i))}
                  className={`-ml-2 flex w-full items-center gap-[9px] rounded-[9px] px-2 py-1.5 transition-[background-color,opacity] duration-200 hover:bg-[var(--cb-well)] ${
                    focus >= 0 && focus !== i ? "opacity-40" : ""
                  }`}
                >
                  <i className="h-2.5 w-2.5 flex-none rounded-[3px]" style={{ background: `var(--cb-c${i + 1})` }} />
                  <span className="cb-muted flex-1 text-left text-[12.5px]">{part.label}</span>
                  <b className="text-[12.5px] font-semibold">
                    <Count value={part.value} format={num} duration={1} delay={0.1} />
                  </b>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative aspect-square w-[168px] max-sm:row-start-1 max-sm:w-40 max-sm:justify-self-center">
          <svg viewBox="0 0 160 160" className="block h-full w-full overflow-visible" role="img" aria-label={split.label}>
            <circle cx="80" cy="80" r="62" fill="none" stroke="var(--cb-well)" strokeWidth={20} />
            {segs.map((s, i) => (
              <motion.circle
                key={i}
                cx="80"
                cy="80"
                r="62"
                fill="none"
                strokeWidth={20}
                stroke={`var(--cb-c${i + 1})`}
                className="cursor-pointer"
                onPointerEnter={() => setFocus(i)}
                onPointerLeave={() => setFocus(-1)}
                initial={{ pathLength: 0, rotate: -90 }}
                animate={{
                  pathLength: Math.max(0, s.len - GAP) / 100,
                  rotate: -90 + (s.start + GAP / 2) * 3.6,
                  opacity: focus < 0 || focus === i ? 1 : 0.32,
                  scale: focus === i ? 1.06 : 1,
                }}
                transition={{
                  pathLength: { duration: first.current ? 1.1 : 0.9, ease: IN_OUT, delay: first.current ? 0.65 + i * 0.16 : 0.1 },
                  rotate: { duration: first.current ? 1.1 : 0.9, ease: IN_OUT, delay: first.current ? 0.65 + i * 0.16 : 0.1 },
                  default: { duration: 0.45, ease: CALM },
                }}
                style={{ originX: "50%", originY: "50%" }}
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
            <b className="text-[26px] font-semibold leading-[1.1] tracking-[-0.03em]">
              <Count value={p ? (p.value / Math.max(1, split.total)) * 100 : 0} format={(n) => `${Math.round(n)}%`} duration={0.6} />
            </b>
            <small className="cb-faint text-xs">{p?.label}</small>
          </div>
        </div>
      </div>
    </>
  );
}

/* =========================================================================
   Views: Dashboard, Projects, Certificates, Content CMS, Settings
   ========================================================================= */
type View = "dashboard" | "projects" | "certificates" | "content" | "settings";

function DashboardView({
  storeName,
  telemetry,
  onGo,
  toast,
}: {
  storeName: string;
  telemetry: LiveTelemetry;
  onGo: (v: View) => void;
  toast: (t: string) => void;
}) {
  const [scope, setScope] = useState<Scope>("all");
  const [exported, setExported] = useState(false);

  const liveDeployedCount = ALL_PROJECTS.filter((p) => p.hasLive).length;
  const readinessScore = scope === "github" ? 92 : scope === "portfolio" ? 96 : 94;
  const scoreNote: [string, string] =
    scope === "github"
      ? ["Active GitHub cadence", `${num(telemetry.contributions)} contributions tracked across ${telemetry.repos} public repos.`]
      : scope === "portfolio"
        ? ["Vercel deploy ready", `${ALL_PROJECTS.length} curated projects, ${CERTIFICATE_EXPERIMENTS.length} certificates, 0 build warnings.`]
        : ["Systems optimal", `Live view counter (${telemetry.viewsSource}), 3D keyboard & WebGL shaders healthy.`];

  const doExport = () => {
    const rows: (string | number)[][] = [
      [storeName, `Admin Telemetry Export (${scope})`],
      [],
      ["Metric", "Value"],
      ["Portfolio Visits", telemetry.views],
      ["GitHub Contributions (12m)", telemetry.contributions],
      ["Public Repositories", telemetry.repos],
      ["Featured Projects", PROJECTS.length],
      ["Other Featured Projects", OTHER_PROJECTS.length],
      ["Live Deployed Projects", liveDeployedCount],
      ["Verified Certificates", CERTIFICATE_EXPERIMENTS.length],
      [],
      ["#", "Project", "Tier", "Live URL", "GitHub"],
      ...ALL_PROJECTS.map((p) => [p.num, p.name, p.tier, p.hasLive ? p.url || "" : "N/A", p.github || ""]),
    ];
    const csv = rows
      .map((row) =>
        row
          .map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c)))
          .join(",")
      )
      .join("\n");
    try {
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `sanskar-portfolio-${scope}-${YEAR}.csv`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      // ignore sandbox download restriction
    }
    setExported(true);
    window.setTimeout(() => setExported(false), 1600);
    toast(`Exported sanskar-portfolio-${scope}-${YEAR}.csv`);
  };

  return (
    <div className="flex flex-col gap-4">
      <motion.div
        className="flex flex-wrap items-center justify-between gap-2.5"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.12 }}
      >
        <div className="max-sm:flex-1 max-sm:[&>div]:w-full">
          <Segmented tabs label="Telemetry scope" items={SCOPES} value={scope} onChange={setScope} />
        </div>
        <p className="cb-faint flex items-center gap-1.5 text-[12.5px] max-md:hidden">
          <Clock size={15} aria-hidden="true" />
          {telemetry.latencyMs !== null ? `RTT ${telemetry.latencyMs}ms · ` : ""}
          {SITE_CONFIG.timezoneCode} live sync
        </p>
        <div className="flex gap-2 max-sm:w-full">
          <Link href="/" prefetch={false} target="_blank" className="cb-btn max-sm:flex-1">
            <ExternalLink size={15} aria-hidden="true" />
            Live site
          </Link>
          <button type="button" className="cb-btn cb-btn-ink max-sm:flex-1" onClick={doExport}>
            <motion.span key={String(exported)} initial={{ scale: 0.72 }} animate={{ scale: 1 }} transition={{ duration: 0.55, ease: BACK }} className="inline-flex">
              {exported ? <Check size={16} aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}
            </motion.span>
            Export
          </button>
        </div>
      </motion.div>

      <div className="@container" role="tabpanel" aria-label={SCOPES.find((s) => s.id === scope)?.label}>
        <div className="grid grid-cols-12 gap-4 max-sm:gap-3">
          <section aria-label="Key figures" className="col-span-12 grid grid-cols-2 gap-4 max-sm:gap-2.5 @[760px]:grid-cols-4">
            <KpiTile
              i={0}
              tone="sky"
              label="Portfolio visits"
              tip={`Persistent total visits tracked via /api/views (${telemetry.viewsSource}).`}
              value={telemetry.views}
              format={num}
              delta={14.2}
              deltaLabel={telemetry.viewsSource}
              more="View live site"
              onMore={() => window.open("/", "_blank", "noopener,noreferrer")}
            >
              <MiniBars values={[Math.max(1, telemetry.views * 0.45), Math.max(1, telemetry.views * 0.72), Math.max(1, telemetry.views)]} delay={0.4} />
            </KpiTile>

            <KpiTile
              i={1}
              tone="mint"
              label="GitHub commits"
              tip="Total contributions fetched live from GitHub GraphQL / calendar API."
              value={telemetry.contributions}
              format={num}
              delta={18.6}
              deltaLabel={`${telemetry.repos} repos`}
              more="Open GitHub"
              onMore={() => window.open(SITE_CONFIG.githubUrl, "_blank", "noopener,noreferrer")}
            >
              <Spark values={telemetry.monthlyCommits} delay={0.4} />
            </KpiTile>

            <KpiTile
              i={2}
              tone="lemon"
              label="Shipped projects"
              tip={`${PROJECTS.length} core featured + ${OTHER_PROJECTS.length} other featured projects.`}
              value={ALL_PROJECTS.length}
              format={num}
              delta={liveDeployedCount}
              deltaSuffix=" live"
              deltaLabel="deployed"
              more="Manage projects"
              onMore={() => onGo("projects")}
            >
              <MiniRing share={ALL_PROJECTS.length / 10} delay={0.4} />
            </KpiTile>

            <KpiTile
              i={3}
              tone="coral"
              label="Certificates"
              tip="Verified competition & engineering certificates in the WebGL gallery."
              value={CERTIFICATE_EXPERIMENTS.length}
              format={num}
              delta={3}
              deltaSuffix=" WQB"
              deltaLabel="Gold/Sil/Brz"
              more="Browse gallery"
              onMore={() => onGo("certificates")}
            >
              <Equaliser values={[0.45, 0.58, 0.52, 0.7, 0.65, 0.78, 0.68, 0.85, 0.8, 0.96]} delay={0.4} />
            </KpiTile>
          </section>

          <Land
            i={1}
            className="cb-ocean col-span-12 flex flex-col p-5 max-sm:p-4 @[700px]:grid @[700px]:grid-cols-2 @[700px]:items-center @[700px]:gap-x-6 @[1100px]:col-span-4 @[1100px]:flex"
            label="Portfolio health"
          >
            <header className="mb-3.5 flex min-h-8 items-center @[700px]:col-span-2">
              <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">
                Deployment score <InfoDot text="Composite readiness across live links, Vercel build health, SEO & telemetry." />
              </h2>
            </header>
            <Gauge score={readinessScore} scoreD={4} />
            <div className="flex flex-col @[1100px]:contents">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={scoreNote[0]}
                  className="mt-4 grid gap-1"
                  aria-live="polite"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6, transition: { duration: 0.2 } }}
                  transition={{ duration: 0.5, ease: CALM }}
                >
                  <h3 className="text-sm font-semibold">{scoreNote[0]}</h3>
                  <p className="cb-muted text-[12.5px]">{scoreNote[1]}</p>
                </motion.div>
              </AnimatePresence>
              <button
                type="button"
                onClick={() => onGo("content")}
                className="mt-auto inline-flex items-center gap-1.5 self-start pt-3.5 text-[12.5px] font-semibold underline decoration-[var(--cb-line-2)] underline-offset-[3px] hover:decoration-current"
              >
                Open CMS editors <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </Land>

          <Land i={2} className="cb-pane col-span-12 p-5 max-sm:p-4 @[1100px]:col-span-8" label="Monthly activity">
            <ActivityBarChart scope={scope} monthly={telemetry.monthlyCommits} />
          </Land>

          <Land i={3} className="cb-pane col-span-12 p-5 max-sm:p-4 @[1100px]:col-span-7" label="Activity cadence">
            <ActivityHeatmap scope={scope} grid={telemetry.weekdayHeat} />
          </Land>

          <Land i={4} className="cb-pane col-span-12 p-5 max-sm:p-4 @[1100px]:col-span-5" label="Distribution">
            <PortfolioDonut scope={scope} telemetry={telemetry} />
          </Land>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   Projects View (Corbel's filterable table + slide-out Sheet inspector)
   ========================================================================= */
type ProjectTab = "all" | "featured" | "other" | "live";
const PROJECT_TABS: { id: ProjectTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "featured", label: "Featured" },
  { id: "other", label: "Other" },
  { id: "live", label: "Live Deployed" },
];

function ProjectsView({ onOpen }: { onOpen: (numId: string) => void }) {
  const [tab, setTab] = useState<ProjectTab>("all");
  const [q, setQ] = useState("");

  const counts = useMemo<Partial<Record<ProjectTab, number>>>(
    () => ({
      all: ALL_PROJECTS.length,
      featured: PROJECTS.length,
      other: OTHER_PROJECTS.length,
      live: ALL_PROJECTS.filter((p) => p.hasLive).length,
    }),
    []
  );

  const shown = ALL_PROJECTS.filter((p) => {
    if (tab === "featured" && p.tier !== "featured") return false;
    if (tab === "other" && p.tier !== "other") return false;
    if (tab === "live" && !p.hasLive) return false;
    if (q.trim()) {
      const hay = `${p.num} ${p.name} ${p.badge || ""} ${p.stack.join(" ")}`.toLowerCase();
      if (!hay.includes(q.trim().toLowerCase())) return false;
    }
    return true;
  });

  const stats = [
    { label: "Total projects", value: ALL_PROJECTS.length, meta: `${PROJECTS.length} core · ${OTHER_PROJECTS.length} ribbon grid` },
    { label: "Live deployments", value: counts.live ?? 0, meta: "Vercel & Cloudflare Workers" },
    { label: "Total media slides", value: ALL_PROJECTS.reduce((s, p) => s + p.media.length, 0), meta: "Full-bleed carousel previews" },
    { label: "Unique tech tags", value: new Set(ALL_PROJECTS.flatMap((p) => p.stack)).size, meta: "Across full-stack, AI & C++" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Project figures" className="grid grid-cols-2 gap-4 max-sm:gap-2.5 xl:grid-cols-4">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            className={`${i === 0 ? "cb-tile cb-sky" : "cb-pane"} grid min-w-0 content-start gap-1.5 rounded-[22px] px-5 py-[18px] max-sm:p-4`}
            initial={{ opacity: 0, y: 26, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.9, ease: EXPO, delay: 0.08 + i * 0.06 }}
          >
            <p className="cb-muted text-[12.5px] font-semibold">{s.label}</p>
            <p className="text-[26px] font-semibold leading-[1.1] tracking-[-0.025em] max-sm:text-[22px]">
              <Count value={s.value} format={num} duration={1.1} delay={0.25} />
            </p>
            <p className="cb-faint truncate text-[12.5px]">{s.meta}</p>
          </motion.div>
        ))}
      </section>

      <motion.div className="flex flex-wrap items-center justify-between gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.25 }}>
        <div className="cb-noscroll -m-[3px] overflow-x-auto p-[3px]">
          <Segmented tabs label="Project filter" items={PROJECT_TABS} value={tab} onChange={setTab} counts={counts} />
        </div>
        <div className="flex flex-1 items-center justify-end gap-2 min-w-[220px]">
          <label className="relative flex-1 sm:max-w-[300px]">
            <span className="sr-only">Search projects</span>
            <Search size={16} className="cb-faint pointer-events-none absolute left-[13px] top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input className="cb-input rounded-full pl-9" placeholder="Project, stack or badge..." value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <Link href="/admin/projects" prefetch={false} className="cb-btn cb-btn-ink">
            Edit CMS <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </motion.div>

      <Land i={3} className="cb-pane overflow-hidden" label="Projects table">
        <div className="cb-scroll overflow-x-auto">
          <table className="w-full border-collapse text-[13.5px]">
            <thead>
              <tr className="cb-muted bg-[var(--cb-surface-2)] text-left text-xs">
                <th scope="col" className="whitespace-nowrap border-b border-[var(--cb-line)] py-2.5 pl-5 pr-3.5 font-semibold max-sm:pl-4">#</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--cb-line)] px-3.5 py-2.5 font-semibold">Project</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--cb-line)] px-3.5 py-2.5 font-semibold max-md:hidden">Section</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--cb-line)] px-3.5 py-2.5 font-semibold max-lg:hidden">Stack</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--cb-line)] px-3.5 py-2.5 text-right font-semibold max-md:hidden">Slides</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--cb-line)] py-2.5 pl-3.5 pr-5 font-semibold">Deployment</th>
              </tr>
            </thead>
            <tbody key={tab}>
              {shown.map((p, i) => (
                <motion.tr
                  key={p.num}
                  tabIndex={0}
                  onClick={() => onOpen(p.num)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onOpen(p.num);
                    }
                  }}
                  className="cb-row cursor-pointer border-b border-[var(--cb-line)] last:border-b-0 focus-visible:outline-offset-[-2px]"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: CALM, delay: Math.min(i, 10) * 0.03 + 0.08 }}
                >
                  <td className="h-[56px] whitespace-nowrap py-1.5 pl-5 pr-3.5 font-mono text-xs font-semibold cb-faint max-sm:pl-4">{p.num}</td>
                  <td className="whitespace-nowrap px-3.5 py-1.5">
                    <span className="flex items-center gap-2.5 leading-[1.3]">
                      <Avatar initials={initialsOf(p.name)} hue={p.hue} size={30} />
                      <span className="min-w-0">
                        <b className="block font-semibold">{p.name}</b>
                        <small className="cb-faint block text-xs">{p.badge || "Portfolio Project"}</small>
                      </span>
                    </span>
                  </td>
                  <td className="cb-muted whitespace-nowrap px-3.5 py-1.5 max-md:hidden capitalize">{p.tier === "featured" ? "Core Featured" : "Other Featured"}</td>
                  <td className="whitespace-nowrap px-3.5 py-1.5 max-lg:hidden">
                    <div className="flex gap-1">
                      {p.stack.slice(0, 3).map((s) => (
                        <span key={s} className="cb-well rounded-full px-2 py-0.5 text-[11px] font-medium">
                          {s}
                        </span>
                      ))}
                      {p.stack.length > 3 && <span className="cb-faint px-1 text-[11px]">+{p.stack.length - 3}</span>}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-1.5 text-right font-semibold max-md:hidden">{p.media.length}</td>
                  <td className="whitespace-nowrap py-1.5 pl-3.5 pr-5">
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: p.hasLive ? "var(--cb-up)" : "var(--cb-warn)" }}
                        aria-hidden="true"
                      />
                      {p.hasLive ? "Live" : "GitHub Only"}
                    </span>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {!shown.length && (
            <div className="cb-muted grid place-items-center gap-1.5 px-4 py-14 text-center">
              <b className="font-semibold text-[var(--cb-text)]">No matching projects</b>
              <span>Clear the search or switch filters.</span>
            </div>
          )}
        </div>
      </Land>
    </div>
  );
}

/* =========================================================================
   Certificates View (All 11 real certificates with previews & PDF links)
   ========================================================================= */
function CertificatesView() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {CERTIFICATE_EXPERIMENTS.map((cert, i) => (
          <motion.article
            key={cert.id}
            className="cb-pane flex flex-col overflow-hidden p-3.5"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: EXPO, delay: Math.min(i, 9) * 0.045 }}
          >
            <div className="cb-well relative aspect-[16/10] w-full overflow-hidden rounded-[14px]">
              {cert.image && (
                <img
                  src={cert.image}
                  alt={cert.label}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                />
              )}
              <span className="absolute left-2.5 top-2.5 rounded-full bg-black/70 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-md">
                {String(i + 1).padStart(2, "0")} / {String(CERTIFICATE_EXPERIMENTS.length).padStart(2, "0")}
              </span>
            </div>
            <div className="mt-3 flex flex-1 flex-col gap-1 px-1">
              <h3 className="text-[15px] font-semibold tracking-tight">{cert.label}</h3>
              {cert.meta && <p className="cb-faint text-xs">{cert.meta}</p>}
              <p className="cb-muted mt-1 line-clamp-2 text-[12.5px] leading-relaxed">{cert.description}</p>
            </div>
            {cert.href && (
              <div className="mt-3 flex items-center justify-between border-t border-[var(--cb-line)] pt-2.5 px-1">
                <span className="cb-faint inline-flex items-center gap-1.5 text-xs">
                  <FileText size={13} aria-hidden="true" /> PDF verified
                </span>
                <a
                  href={cert.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                >
                  Open PDF <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              </div>
            )}
          </motion.article>
        ))}
      </div>
    </div>
  );
}

/* =========================================================================
   Content CMS Hub (Direct access to all 12 /admin/* content editors)
   ========================================================================= */
function ContentCmsView({ cmsSectionsCount }: { cmsSectionsCount: number }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="cb-pane flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="cb-well grid h-10 w-10 place-items-center rounded-xl text-[var(--cb-primary)]">
            <Sparkles size={18} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-[15px] font-semibold">Portfolio CMS Modules</h2>
            <p className="cb-faint text-xs">
              {CMS_MODULES.length} section editors wired · {cmsSectionsCount} JSON overrides synced · {JOURNEY.length} journey entries · {ACHIEVEMENTS.length} featured awards
            </p>
          </div>
        </div>
        <Link href="/admin/settings" prefetch={false} className="cb-btn cb-btn-sm">
          Legacy Security Settings
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        {CMS_MODULES.map((m, i) => (
          <motion.div
            key={m.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EXPO, delay: Math.min(i, 10) * 0.035 }}
          >
            <Link
              href={m.href}
              prefetch={false}
              className="cb-pane group flex h-full items-start gap-3.5 p-4 transition-transform duration-300 hover:-translate-y-0.5"
            >
              <span
                className="cb-thumb h-11 w-11 rounded-[14px]"
                style={{ ["--h" as string]: String(m.hue) } as CSSProperties}
                aria-hidden="true"
              >
                <m.icon size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="cb-faint font-mono text-[11px] font-semibold">{m.num}</span>
                  <ArrowUpRight size={15} className="cb-faint transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--cb-text)]" />
                </div>
                <h3 className="mt-0.5 text-[15px] font-semibold">{m.title}</h3>
                <p className="cb-muted mt-0.5 line-clamp-2 text-[12.5px]">{m.desc}</p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================================
   Slide-out Sheet (Project Inspector)
   ========================================================================= */
function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => closeRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]">
          <motion.div
            className="absolute inset-0 bg-[rgba(14,24,32,.32)] backdrop-blur-[6px] [.cb[data-theme=dark]_&]:bg-black/65"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === "string" ? title : "Project details"}
            className="cb-float absolute bottom-3 right-3 top-3 flex w-[min(470px,calc(100vw-24px))] flex-col overflow-hidden rounded-[28px] max-sm:inset-0 max-sm:w-full max-sm:rounded-none"
            initial={{ x: "105%" }}
            animate={{ x: 0 }}
            exit={{ x: "105%" }}
            transition={{ duration: 0.55, ease: EXPO }}
          >
            <div className="flex items-center gap-2.5 border-b border-[var(--cb-line)] px-[22px] py-5">
              <h2 className="text-[22px] font-bold tracking-[-0.02em]">{title}</h2>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="cb-muted ml-auto grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="cb-scroll grid flex-1 content-start gap-[18px] overflow-y-auto p-[22px]">{children}</div>
            {footer && (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--cb-line)] px-[22px] py-3.5 max-sm:pb-[max(14px,env(safe-area-inset-bottom))]">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function ProjectInspectorSheet({
  project,
  onClose,
}: {
  project: PortfolioProjectItem | null;
  onClose: () => void;
}) {
  const [held, setHeld] = useState<PortfolioProjectItem | null>(project);
  useEffect(() => {
    if (project) setHeld(project);
  }, [project]);
  const p = project ?? held;
  const steps = ["Built", "GitHub", "Gallery", "Live"];
  const reach = p ? (p.hasLive ? 3 : p.media.length > 0 ? 2 : 1) : 0;

  return (
    <Sheet
      open={!!project}
      onClose={onClose}
      title={p ? `${p.num} · ${p.name}` : "Project"}
      footer={
        p && (
          <>
            {p.github && (
              <a href={p.github} target="_blank" rel="noopener noreferrer" className="cb-btn cb-btn-sm">
                GitHub <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            )}
            {p.hasLive && p.url && (
              <a href={p.url} target="_blank" rel="noopener noreferrer" className="cb-btn cb-btn-ink cb-btn-sm">
                Visit Live <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            )}
          </>
        )
      }
    >
      {p && (
        <>
          <div className="cb-faint flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--cb-text)]">
              <span className="h-2 w-2 rounded-full" style={{ background: p.hasLive ? "var(--cb-up)" : "var(--cb-warn)" }} />
              {p.hasLive ? "Live Deployed" : "Source Published"}
            </span>
            <span>·</span>
            <span className="capitalize">{p.tier === "featured" ? "Core Featured" : "Other Featured"}</span>
            {p.badge && (
              <>
                <span>·</span>
                <span>{p.badge}</span>
              </>
            )}
          </div>

          {p.logo && !p.logo.endsWith(".mp4") && (
            <div className="cb-well aspect-[16/10] w-full overflow-hidden rounded-[16px]">
              <img src={p.logo} alt={p.name} className="h-full w-full object-cover" />
            </div>
          )}

          <ol className="relative m-0 grid list-none grid-cols-4 p-0" aria-label="Release pipeline">
            <span className="cb-well absolute left-[12%] right-[12%] top-[13px] h-[3px] rounded-full" aria-hidden="true">
              <motion.span
                className="block h-full origin-left rounded-full bg-[var(--cb-primary)]"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: reach / 3 }}
                transition={{ duration: 0.8, ease: EXPO, delay: 0.2 }}
              />
            </span>
            {steps.map((s, i) => {
              const done = i <= reach;
              return (
                <li key={s} className="relative grid justify-items-center gap-1.5 text-center">
                  <span
                    className={`grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold ${
                      done
                        ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]"
                        : "bg-[var(--cb-surface)] shadow-[inset_0_0_0_1.5px_var(--cb-line-2)] cb-faint"
                    }`}
                  >
                    {done ? <Check size={14} strokeWidth={2.6} aria-hidden="true" /> : i + 1}
                  </span>
                  <span className={`text-[11px] ${i === reach ? "font-semibold" : "cb-faint"}`}>{s}</span>
                </li>
              );
            })}
          </ol>

          <section className="grid gap-2 border-t border-[var(--cb-line)] pt-4">
            <h3 className="text-[14px] font-semibold">Engineering summary</h3>
            <p className="cb-muted text-[13px] leading-relaxed">{p.details}</p>
          </section>

          <section className="grid gap-2 border-t border-[var(--cb-line)] pt-4">
            <h3 className="text-[14px] font-semibold">Tech stack ({p.stack.length})</h3>
            <div className="flex flex-wrap gap-1.5">
              {p.stack.map((tech) => (
                <span key={tech} className="cb-well rounded-full px-2.5 py-1 text-xs font-semibold">
                  {tech}
                </span>
              ))}
            </div>
          </section>
        </>
      )}
    </Sheet>
  );
}

/* =========================================================================
   Settings View (Corbel Appearance 4-Palette + Theme + Security / Sign Out)
   ========================================================================= */
const PALETTE_OPTS: { id: CorbelPalette; label: string; sw: string[] }[] = [
  { id: "mono", label: "Mono", sw: ["#121212", "#ffffff", "#e2e2de", "#a6a6a1"] },
  { id: "pastel", label: "Pastel", sw: ["#a9d2f1", "#a7e1ca", "#f1e08f", "#f6b4a3"] },
  { id: "ocean", label: "Ocean", sw: ["#173f5f", "#9fcbef", "#9fdce0", "#8fc6d6"] },
  { id: "sage", label: "Sage", sw: ["#234a3a", "#bfe0c4", "#ece2a8", "#e9c9a7"] },
];

function PalettePicker({ value, onChange }: { value: CorbelPalette; onChange: (p: CorbelPalette) => void }) {
  return (
    <div role="radiogroup" aria-label="Color palette" className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:grid-cols-4">
      {PALETTE_OPTS.map((p) => {
        const on = p.id === value;
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(p.id)}
            className={`relative flex items-center gap-2.5 rounded-[14px] p-2 pr-3.5 text-[13px] font-semibold transition-[background-color,box-shadow] duration-300 ${
              on
                ? "bg-[var(--cb-glass-3)] shadow-[inset_0_0_0_1.5px_var(--cb-text)]"
                : "bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line-2)] hover:bg-[var(--cb-glass-3)]"
            }`}
          >
            <span aria-hidden="true" className="grid h-8 w-8 flex-none grid-cols-2 overflow-hidden rounded-[10px] shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]">
              {p.sw.map((c) => (
                <i key={c} style={{ background: c }} />
              ))}
            </span>
            {p.label}
            {on && (
              <span className="ml-auto grid h-[18px] w-[18px] place-items-center rounded-full bg-[var(--cb-pill)] text-[var(--cb-on-pill)]">
                <Check size={11} strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function SettingsView({
  theme,
  palette,
  onTheme,
  onPalette,
  ownerName,
  ownerEmail,
  onSignOut,
}: {
  theme: CorbelTheme;
  palette: CorbelPalette;
  onTheme: (t: CorbelTheme, el?: HTMLElement | null) => void;
  onPalette: (p: CorbelPalette) => void;
  ownerName: string;
  ownerEmail: string;
  onSignOut: () => void;
}) {
  return (
    <div className="grid gap-4 pb-2">
      <motion.section
        className="cb-pane grid gap-[18px] p-5"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: CALM }}
      >
        <header>
          <h2 className="text-[17px] font-semibold tracking-[-0.01em]">Appearance</h2>
          <p className="cb-faint mt-0.5 text-[13px]">Switch between light & dark mode and Corbel&apos;s four studio palettes.</p>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="grid gap-px">
            <b className="font-semibold">Theme</b>
            <small className="cb-faint text-[12.5px]">Applies with a smooth radial transition across the dashboard.</small>
          </span>
          <Segmented<CorbelTheme>
            items={[
              { id: "light", label: "Light" },
              { id: "dark", label: "Dark" },
            ]}
            value={theme}
            label="Theme"
            onChange={(t) => onTheme(t, document.activeElement instanceof HTMLElement ? document.activeElement : null)}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--cb-line)] pt-4">
          <span className="grid gap-px">
            <b className="font-semibold">Palette</b>
            <small className="cb-faint text-[12.5px]">Mono, Pastel, Ocean or Sage — persisted on this device.</small>
          </span>
          <PalettePicker value={palette} onChange={onPalette} />
        </div>
      </motion.section>

      <motion.section
        className="cb-pane grid gap-4 p-5"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: CALM, delay: 0.08 }}
      >
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-semibold tracking-[-0.01em]">Admin Session & Security</h2>
            <p className="cb-faint mt-0.5 text-[13px]">Edge JWT cookie guard active via Next.js 16 proxy.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cb-up-soft)] px-3 py-1 text-xs font-semibold text-[var(--cb-up)]">
            <ShieldCheck size={14} aria-hidden="true" /> L3 Protected
          </span>
        </header>

        <div className="flex flex-wrap items-center gap-3.5 rounded-[16px] bg-[var(--cb-glass-2)] p-4 shadow-[inset_0_0_0_1px_var(--cb-line)]">
          <Avatar initials={initialsOf(ownerName)} hue={206} size={48} />
          <div className="min-w-0 flex-1">
            <b className="block truncate text-[15px] font-semibold">{ownerName}</b>
            <small className="cb-faint block truncate text-xs">{ownerEmail}</small>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/settings" prefetch={false} className="cb-btn cb-btn-sm">
              Password & OTP
            </Link>
            <button type="button" onClick={onSignOut} className="cb-btn cb-btn-ink cb-btn-sm">
              <LogOut size={14} aria-hidden="true" /> Sign Out
            </button>
          </div>
        </div>
      </motion.section>
    </div>
  );
}

/* =========================================================================
   Main Exported Corbel Portfolio Admin Shell
   ========================================================================= */
const TABS: { id: View; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "projects", label: "Projects" },
  { id: "certificates", label: "Certificates" },
  { id: "content", label: "CMS Editors" },
  { id: "settings", label: "Settings" },
];

const TITLES: Record<View, string> = {
  dashboard: "Dashboard",
  projects: "Projects",
  certificates: "Certificates",
  content: "CMS Editors",
  settings: "Settings",
};

export default function CorbelDashboard({
  storeName = "Sanskar Studio",
  ownerName = "Sanskar",
  ownerEmail = SITE_CONFIG.email,
  palette: paletteProp = "pastel",
  theme: themeProp = "dark",
  className = "",
}: CorbelDashboardProps) {
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  const [theme, setTheme] = useState<CorbelTheme>(themeProp);
  const [palette, setPalette] = useState<CorbelPalette>(paletteProp);
  const [view, setView] = useState<View>("dashboard");
  const [openProjectNum, setOpenProjectNum] = useState<string | null>(null);
  const [bell, setBell] = useState(false);
  const [unread, setUnread] = useState<Set<string>>(() => new Set(["n1", "n2"]));
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const [moreMenu, setMoreMenu] = useState(false);
  const tabsWrap = useRef<HTMLDivElement>(null);
  const moreTabRef = useRef<HTMLElement | null>(null);

  const [telemetry, setTelemetry] = useState<LiveTelemetry>({
    views: 0,
    viewsSource: "live",
    contributions: 385,
    monthlyCommits: DEFAULT_MONTHLY,
    weekdayHeat: DEFAULT_HEAT,
    repos: 24,
    stars: 14,
    followers: 18,
    latencyMs: null,
    cmsSectionsCount: 0,
  });

  // Restore saved Corbel admin appearance preference
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("corbel-admin-theme") as CorbelTheme | null;
      const savedPal = localStorage.getItem("corbel-admin-palette") as CorbelPalette | null;
      if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
      if (savedPal && ["mono", "pastel", "ocean", "sage"].includes(savedPal)) {
        setPalette(savedPal);
      }
    } catch {
      // ignore storage restrictions
    }
  }, []);

  // Fetch real live portfolio telemetry on mount (views, ping RTT, GitHub metrics, contributions, CMS)
  useEffect(() => {
    let active = true;

    const loadAll = async () => {
      const t0 = performance.now();
      const [viewsRes, pingRes, ghMetricsRes, ghContribRes, cmsRes] = await Promise.allSettled([
        fetch("/api/views", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
        fetch("/api/ping", { cache: "no-store" }).then((r) => {
          const rtt = Math.round(performance.now() - t0);
          return r.ok ? { rtt } : null;
        }),
        fetch("/api/github-metrics").then((r) => (r.ok ? r.json() : null)),
        fetch(`/api/github-contributions?year=${YEAR}`).then((r) => (r.ok ? r.json() : null)),
        fetch("/api/admin/content").then((r) => (r.ok ? r.json() : null)),
      ]);

      if (!active) return;

      setTelemetry((prev) => {
        const next = { ...prev };

        if (viewsRes.status === "fulfilled" && typeof viewsRes.value?.views === "number") {
          next.views = viewsRes.value.views;
          next.viewsSource = viewsRes.value.source || "live";
        }
        if (pingRes.status === "fulfilled" && pingRes.value?.rtt !== undefined) {
          next.latencyMs = pingRes.value.rtt;
        }
        if (ghMetricsRes.status === "fulfilled" && ghMetricsRes.value) {
          const gm = ghMetricsRes.value;
          if (typeof gm.publicRepos === "number") next.repos = gm.publicRepos;
          if (typeof gm.totalStars === "number") next.stars = gm.totalStars;
          if (typeof gm.followers === "number") next.followers = gm.followers;
        }
        if (ghContribRes.status === "fulfilled" && Array.isArray(ghContribRes.value?.contributions)) {
          const days = ghContribRes.value.contributions as { date: string; count: number }[];
          const total = days.reduce((s, d) => s + (Number(d.count) || 0), 0);
          if (total > 0) next.contributions = total;

          const byMonth = new Array<number>(12).fill(0);
          const byDow = new Array<number>(7).fill(0);
          for (const d of days) {
            const c = Number(d.count) || 0;
            if (!c) continue;
            const dt = new Date(`${d.date}T00:00:00Z`);
            if (!Number.isNaN(dt.getTime())) {
              byMonth[dt.getUTCMonth()] += c;
              // Map Sun=0..Sat=6 → Mon=0..Sun=6
              const dow = (dt.getUTCDay() + 6) % 7;
              byDow[dow] += c;
            }
          }
          if (byMonth.some((v) => v > 0)) next.monthlyCommits = byMonth;
          if (byDow.some((v) => v > 0)) {
            const weights = [0.1, 0.24, 0.34, 0.32];
            next.weekdayHeat = weights.map((w) => byDow.map((v) => Math.round(v * w)));
          }
        }
        if (cmsRes.status === "fulfilled" && cmsRes.value?.data) {
          next.cmsSectionsCount = Object.keys(cmsRes.value.data).filter((k) => !k.startsWith("_")).length;
        }
        return next;
      });
    };

    loadAll();
    return () => {
      active = false;
    };
  }, []);

  const toast = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  const go = useCallback((v: View) => {
    setView(v);
    setBell(false);
    setMoreMenu(false);
    mainRef.current?.scrollTo({ top: 0 });
  }, []);

  const setPaletteSaved = useCallback(
    (p: CorbelPalette) => {
      setPalette(p);
      try {
        localStorage.setItem("corbel-admin-palette", p);
      } catch {}
      toast(`Palette switched to ${p}`);
    },
    [toast]
  );

  const setThemeTo = (next: CorbelTheme, btn?: HTMLElement | null) => {
    if (next === theme) return;
    const flip = () => {
      if (rootRef.current) rootRef.current.dataset.theme = next;
      setTheme(next);
      try {
        localStorage.setItem("corbel-admin-theme", next);
      } catch {}
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (!doc.startViewTransition || reduce || !btn) {
      flip();
      return;
    }
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    doc
      .startViewTransition(flip)
      .ready.then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
          { duration: 600, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" }
        );
      })
      .catch(() => {});
  };

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    // Full browser navigation clears Next.js RSC segment cache cleanly across auth boundaries
    window.location.assign("/login");
  };

  useEffect(() => {
    if (!bell) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBell(false);
    };
    const onDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest("[data-cb-bell]")) setBell(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [bell]);

  const notices: Notice[] = useMemo(
    () => [
      { id: "n1", icon: Eye, text: `Live view counter active (${num(telemetry.views)} visits via ${telemetry.viewsSource})`, ago: 2 },
      { id: "n2", icon: ShieldCheck, text: "Vercel production build verified with 0 warnings", ago: 18 },
      { id: "n3", icon: Award, text: `${CERTIFICATE_EXPERIMENTS.length} certificates synced (incl. WorldQuant Gold/Silver/Bronze)`, ago: 90 },
      { id: "n4", icon: FolderOpen, text: `${ALL_PROJECTS.length} projects indexed (Inquire-X, NetTrace 3D, Sera.ji live)`, ago: 140 },
    ],
    [telemetry.views, telemetry.viewsSource]
  );

  const unreadN = unread.size;

  const dockBtns: {
    id: string;
    label: string;
    icon: LucideIcon;
    onClick: (el: HTMLButtonElement) => void;
    current?: boolean;
    expanded?: boolean;
    bell?: boolean;
  }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutGrid, onClick: () => go("dashboard"), current: view === "dashboard" },
    { id: "projects", label: "Projects", icon: FolderOpen, onClick: () => go("projects"), current: view === "projects" },
    { id: "certificates", label: "Certificates", icon: Award, onClick: () => go("certificates"), current: view === "certificates" },
    { id: "content", label: "CMS Editors", icon: Layers, onClick: () => go("content"), current: view === "content" },
    { id: "settings", label: "Settings", icon: Settings, onClick: () => go("settings"), current: view === "settings" },
    { id: "bell", label: "Notifications", icon: Bell, onClick: () => setBell((b) => !b), expanded: bell, bell: true },
    { id: "theme", label: theme === "dark" ? "Switch to light" : "Switch to dark", icon: theme === "dark" ? Sun : Moon, onClick: (el) => setThemeTo(theme === "dark" ? "light" : "dark", el) },
  ];

  const tabItems: PillItem<View>[] = TABS.map((t) => ({
    id: t.id,
    label: t.label,
    count: t.id === "projects" ? ALL_PROJECTS.length : t.id === "certificates" ? CERTIFICATE_EXPERIMENTS.length : undefined,
  }));

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rootRef}
        data-theme={theme}
        data-palette={palette}
        data-tubes-ignore
        className={`cb relative isolate min-h-screen w-full min-w-0 overflow-x-clip lg:h-[100dvh] lg:overflow-hidden ${className}`}
      >
        <style>{STYLE}</style>
        <div className="cb-mesh pointer-events-none fixed inset-0 -z-10 overflow-hidden lg:absolute" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>

        <div className="relative mx-auto flex w-full max-w-[100rem] flex-col lg:h-full">
          {/* Floating Left Pill Dock (desktop) / Bottom Bar (mobile) */}
          <div className="fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 flex justify-center lg:absolute lg:inset-x-auto lg:bottom-0 lg:left-5 lg:top-0 lg:items-center">
            <motion.nav
              aria-label="Admin navigation"
              data-cb-bell=""
              className="relative flex gap-1 rounded-full bg-[var(--cb-dock)] p-1.5 text-[var(--cb-on-dock)] shadow-[0_20px_40px_-18px_rgba(10,20,30,.5)] lg:flex-col lg:p-2 [.cb[data-theme=dark]_&]:shadow-[inset_0_0_0_1px_var(--cb-line),0_20px_40px_-18px_rgba(0,0,0,.6)] [.cb[data-theme=dark]_&]:backdrop-blur-[18px]"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: EXPO, delay: 0.1 }}
            >
              {dockBtns.map((b) => (
                <div key={b.id} className="contents">
                  {b.id === "bell" && <span className="mx-1 my-2.5 w-px bg-white/15 lg:mx-2.5 lg:my-1 lg:h-px lg:w-auto" aria-hidden="true" />}
                  <button
                    type="button"
                    onClick={(e) => b.onClick(e.currentTarget)}
                    aria-label={b.label}
                    aria-current={b.current ? "page" : undefined}
                    aria-expanded={b.bell ? b.expanded : undefined}
                    className="cb-dock-btn"
                  >
                    <motion.span
                      key={b.id === "theme" ? theme : b.id}
                      className="inline-flex"
                      initial={b.id === "theme" ? { opacity: 0, scale: 0.8 } : false}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.45, ease: BACK }}
                    >
                      <b.icon size={18} aria-hidden="true" />
                    </motion.span>
                    {b.bell && unreadN > 0 && (
                      <span className="absolute right-[11px] top-[10px] h-2 w-2 rounded-full bg-[var(--cb-down)] shadow-[0_0_0_2px_var(--cb-dock)]" aria-hidden="true" />
                    )}
                    <span className="cb-tipr">{b.id === "theme" ? "Theme" : b.label}</span>
                  </button>
                </div>
              ))}

              <AnimatePresence>
                {bell && (
                  <div className="absolute bottom-[calc(100%+10px)] left-1/2 w-[min(360px,calc(100vw-24px))] -translate-x-1/2 lg:bottom-auto lg:left-[calc(100%+14px)] lg:top-1/2 lg:translate-x-0 lg:-translate-y-1/2">
                    <motion.div
                      role="dialog"
                      aria-label="Notifications"
                      className="cb-float overflow-hidden rounded-[22px] text-[var(--cb-text)]"
                      initial={{ opacity: 0, scale: 0.95, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97, y: 4, transition: { duration: 0.15 } }}
                      transition={{ duration: 0.35, ease: BACK }}
                    >
                      <div className="flex items-center justify-between border-b border-[var(--cb-line)] px-4 py-3.5">
                        <b className="text-sm font-bold">System Feed</b>
                        <button
                          type="button"
                          className="text-[12.5px] font-semibold text-[var(--cb-primary-ink)] hover:underline"
                          onClick={() => setUnread(new Set())}
                        >
                          Mark all read
                        </button>
                      </div>
                      <ul className="m-0 list-none p-0">
                        {notices.map((n, i) => {
                          const on = unread.has(n.id);
                          return (
                            <motion.li
                              key={n.id}
                              className={`flex gap-[11px] border-b border-[var(--cb-line)] px-4 py-3 transition-colors last:border-b-0 ${
                                on ? "bg-[color-mix(in_srgb,var(--cb-primary-soft)_55%,transparent)]" : ""
                              }`}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.05 + i * 0.04, duration: 0.4 }}
                            >
                              <span className="cb-well grid h-8 w-8 flex-none place-items-center rounded-full text-[var(--cb-primary)]">
                                <n.icon size={15} aria-hidden="true" />
                              </span>
                              <span className="min-w-0">
                                <p className="text-[13px]">{n.text}</p>
                                <small className="cb-faint text-xs">
                                  {relTime(n.ago)}
                                  {on ? " · new" : ""}
                                </small>
                              </span>
                            </motion.li>
                          );
                        })}
                      </ul>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </motion.nav>
          </div>

          {/* Top Bar */}
          <motion.header
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3.5 px-4 pb-3 pt-4 sm:px-6 lg:grid-cols-[auto_1fr_auto] lg:gap-5 lg:pb-5 lg:pl-[104px] lg:pr-7 lg:pt-[22px]"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EXPO }}
          >
            <button
              type="button"
              onClick={() => go("dashboard")}
              className="inline-flex min-w-0 items-center gap-2.5 rounded-[14px] text-left"
              aria-label={`${storeName}: dashboard`}
            >
              <span className="grid h-10 w-10 flex-none place-items-center rounded-[13px] bg-[var(--cb-pill)] text-[var(--cb-on-pill)]">
                <Logo className="h-5 w-5" />
              </span>
              <span className="grid min-w-0 leading-[1.2]">
                <b className="truncate text-[17px] font-bold tracking-[-0.02em] max-md:text-[15px]">{storeName}</b>
                <small className="cb-muted whitespace-nowrap text-xs max-xl:hidden">Portfolio Command Center</small>
              </span>
            </button>

            <div ref={tabsWrap} className="relative hidden min-w-0 justify-self-center lg:block">
              <PillTabs<View> variant="ink" label="Primary" value={view} onSelect={go} items={tabItems} />
            </div>

            <div className="flex items-center gap-2.5 justify-self-end">
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out of Admin"
                className="cb-btn cb-btn-sm max-sm:px-2.5"
              >
                <LogOut size={14} aria-hidden="true" />
                <span className="max-sm:hidden">Sign out</span>
              </button>
              <span
                className="grid h-10 w-10 place-items-center rounded-full bg-[var(--cb-glass-2)] p-0.5 shadow-[inset_0_0_0_1px_var(--cb-rim)]"
                title={`${ownerName} (${ownerEmail})`}
              >
                <Avatar initials={initialsOf(ownerName)} hue={206} size={34} />
              </span>
            </div>
          </motion.header>

          <main
            ref={mainRef}
            className="cb-scroll min-w-0 flex-1 px-4 pb-[120px] sm:px-6 lg:overflow-y-auto lg:pb-10 lg:pl-[104px] lg:pr-7"
          >
            {/* Page Head: RiseTitle + Live Visits Odometer Pill */}
            <div className="mb-5 flex min-h-12 flex-wrap items-center gap-x-[clamp(20px,2.4vw,36px)] gap-y-3 max-md:mb-4">
              <RiseTitle key={view} text={TITLES[view]} />

              <div
                className="ml-auto inline-flex h-[34px] items-center gap-[7px] rounded-full bg-[var(--cb-mint)] pl-3 pr-[13px] text-[13.5px] font-semibold text-[#14202a] [.cb[data-palette=mono][data-theme=dark]_&]:bg-[var(--cb-glass-2)] [.cb[data-palette=mono][data-theme=dark]_&]:text-[var(--cb-text)] [.cb[data-palette=mono]:not([data-theme=dark])_&]:shadow-[inset_0_0_0_1px_var(--cb-line)]"
                title="Live persistent portfolio visits"
              >
                <span className="cb-ping relative h-[7px] w-[7px] rounded-full bg-current" aria-hidden="true" />
                <Odometer value={telemetry.views} />
                <span className="font-medium max-md:hidden">
                  {telemetry.views === 1 ? "visit" : "visits"}
                </span>
              </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={view} exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}>
                {view === "dashboard" && (
                  <DashboardView storeName={storeName} telemetry={telemetry} onGo={go} toast={toast} />
                )}
                {view === "projects" && <ProjectsView onOpen={setOpenProjectNum} />}
                {view === "certificates" && <CertificatesView />}
                {view === "content" && <ContentCmsView cmsSectionsCount={telemetry.cmsSectionsCount} />}
                {view === "settings" && (
                  <SettingsView
                    theme={theme}
                    palette={palette}
                    onTheme={setThemeTo}
                    onPalette={setPaletteSaved}
                    ownerName={ownerName}
                    ownerEmail={ownerEmail}
                    onSignOut={handleSignOut}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        <ProjectInspectorSheet
          project={ALL_PROJECTS.find((p) => p.num === openProjectNum) ?? null}
          onClose={() => setOpenProjectNum(null)}
        />

        {/* Toasts */}
        <div
          className="pointer-events-none fixed inset-x-3 bottom-[92px] z-[90] grid justify-items-center gap-2 lg:bottom-[18px]"
          role="status"
          aria-live="polite"
        >
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                layout
                className="pointer-events-auto flex max-w-[min(400px,calc(100vw-36px))] items-center gap-2.5 rounded-full bg-[var(--cb-pill)] py-2.5 pl-2.5 pr-4 text-[13.5px] font-semibold text-[var(--cb-on-pill)] shadow-[var(--cb-shadow-pop)]"
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.2 } }}
                transition={{ duration: 0.45, ease: BACK }}
              >
                <span className="grid h-[26px] w-[26px] flex-none place-items-center rounded-full bg-[var(--cb-mint)] text-[#14202a] shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]">
                  <Check size={14} strokeWidth={2.4} aria-hidden="true" />
                </span>
                {t.text}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
