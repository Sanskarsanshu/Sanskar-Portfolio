"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";

export interface ExperimentItem {
  id: string;
  label: string;
  description: string;
  /** Optional local or direct image URL (bypasses default Higgs proxy). */
  image?: string;
  /** Optional subtitle/meta line (e.g. issuer & year). */
  meta?: string;
  /** Optional full PDF or external link shown in the detail modal. */
  href?: string;
}

export type PaletteName = "BLACK" | "RED" | "GREEN" | "YELLOW" | "BLUE";

export interface VektorLabGalleryProps {
  experiments?: ExperimentItem[];
  crossVideoUrl?: string;
  brandName?: string;
  studioCode?: string;
  copyrightText?: string;
  initialPalette?: PaletteName;
  /** Embed cleanly in a scrolling portfolio: transparent backdrop, portfolio typography,
      no standalone studio header/footer clutter, and off-screen RAF pausing. */
  embedded?: boolean;
  /** Tall sticky scroll runway ref so page scrolling sweeps cleanly across all items (01 → N)
      before the viewport continues scrolling down to the next section. */
  scrollTrackRef?: React.RefObject<HTMLElement | null>;
  className?: string;
}

export const CERTIFICATE_EXPERIMENTS: ExperimentItem[] = [
  {
    id: "worldquant-gold",
    image: "/certificates/worldquant-gold.png",
    label: "WORLDQUANT GOLD",
    meta: "Gold Level · WorldQuant BRAIN Challenge® · WorldQuant",
    description:
      "Certificate of Accomplishment awarded for reaching Gold Level in the WorldQuant Challenge®, authorized by Nitish Maini, Chief Strategy Officer of WorldQuant.",
    href: "/journey/Awads/WorldQuant%20Challenge%20Gold%20Certificate.pdf",
  },
  {
    id: "worldquant-silver",
    image: "/certificates/worldquant-silver.png",
    label: "WORLDQUANT SILVER",
    meta: "Silver Level · WorldQuant BRAIN Challenge® · WorldQuant",
    description:
      "Certificate of Accomplishment awarded for reaching Silver Level in the WorldQuant Challenge®, authorized by Nitish Maini, Chief Strategy Officer of WorldQuant.",
    href: "/journey/Awads/WorldQuant%20Challenge%20Silver%20Certificate.pdf",
  },
  {
    id: "worldquant-bronze",
    image: "/certificates/worldquant-bronze.png",
    label: "WORLDQUANT BRONZE",
    meta: "Bronze Level · WorldQuant BRAIN Challenge® · WorldQuant",
    description:
      "Certificate of Accomplishment awarded for reaching Bronze Level in the WorldQuant Challenge®, authorized by Nitish Maini, Chief Strategy Officer of WorldQuant.",
    href: "/journey/Awads/WorldQuant%20Challenge%20Bronze%20Certificate.pdf",
  },
  {
    id: "wall-street",
    image: "/certificates/wall-street.png",
    label: "WALL STREET",
    meta: "1st Place · BITS Pilani Hyderabad & AlgoAnalytics · 2025",
    description:
      "Certificate of Merit for securing 1st Position in the Wall Street Algo Trading Challenge 2025.",
    href: "/journey/Awads/Sanskar%20Wall%20street.pdf",
  },
  {
    id: "jpmorgan",
    image: "/certificates/jpmorgan.png",
    label: "JPMORGAN",
    meta: "Software Engineering Job Simulation · Forage · 2026",
    description:
      "Completed practical engineering tasks across Project Setup, Kafka Integration, H2, and REST API Controllers.",
    href: "/journey/Awads/jp%20morgan%20chase%20%26%20co.pdf",
  },
  {
    id: "walmart",
    image: "/certificates/walmart.png",
    label: "WALMART TECH",
    meta: "Advanced Software Engineering · Forage · 2026",
    description:
      "Built solutions across Advanced Data Structures, Software Architecture, Relational Database Design, and Data Munging.",
    href: "/journey/Awads/walmart%20global%20tech.pdf",
  },
  {
    id: "adobe",
    image: "/certificates/adobe.png",
    label: "ADOBE HACK",
    meta: "Adobe University Hackathon · IIIT Dharwad · 2026",
    description:
      "Participated in the Adobe University Hackathon representing Indian Institute of Information Technology, Dharwad.",
    href: "/journey/Awads/Adobe.pdf",
  },
  {
    id: "ey",
    image: "/certificates/ey.png",
    label: "EY TECHATHON",
    meta: "EY Techathon 6.0 · Round 1 Executive Summary",
    description:
      "Completed Round 1 Executive Summary Submission in EY Techathon 6.0 organised by EY.",
    href: "/journey/Awads/EY.pdf",
  },
  {
    id: "tata",
    image: "/certificates/tata.png",
    label: "TATA GROUP",
    meta: "Tata Imagination Challenge 2025 · Tata Quiz",
    description:
      "Participated in the Tata Quiz of Tata Imagination Challenge 2025 organised by Tata Group.",
    href: "/journey/Awads/Tata.pdf",
  },
  {
    id: "finstreet",
    image: "/certificates/finstreet.png",
    label: "FINSTREET",
    meta: "Finance & Economics Club · IIT Kharagpur",
    description:
      "Participated in Finstreet organised by the Finance and Economics Club, IIT Kharagpur.",
    href: "/journey/Awads/Finstreet.pdf",
  },
  {
    id: "hp",
    image: "/certificates/hp.png",
    label: "HP POWER LAB",
    meta: "HP Power Lab 2.0 · Hindustan Petroleum Corp. Ltd.",
    description:
      "Completed Round 1 Online Assessment of HP Power Lab 2.0 organised by Hindustan Petroleum Corporation Ltd.",
    href: "/journey/Awads/HP.pdf",
  },
];

export const DEFAULT_EXPERIMENTS: ExperimentItem[] = CERTIFICATE_EXPERIMENTS;

const DEFAULT_CROSS_VIDEO_URL =
  "https://cdn.21st.dev/assets/mirror/87/87377d3768cfc64b7e909ac6ec383c6ec0d10da004ff15daad77c61615cb8025.mp4";

const PALETTES: ReadonlyArray<{
  name: PaletteName;
  rgb: readonly [number, number, number];
}> = [
  { name: "BLACK", rgb: [0.055, 0.055, 0.065] },
  { name: "RED", rgb: [0.085, 0.05, 0.06] },
  { name: "GREEN", rgb: [0.059, 0.055, 0.078] },
  { name: "YELLOW", rgb: [0.08, 0.075, 0.05] },
  { name: "BLUE", rgb: [0.05, 0.06, 0.09] },
];

// Balanced landscape aspect (1.54:1) so both A4 (1.415:1) and 16:9 WorldQuant (1.778:1)
// certificates frame cleanly without clipping logos, medals, or borders
const CERT_ASPECT = 1.54;
const CARD_W_RATIO = 0.275;
const GAP_RATIO = 0.014;
const PITCH = CARD_W_RATIO + GAP_RATIO;
const COPIES = 3;
const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function resolveImageUrl(item: ExperimentItem, w: number): string {
  if (item.image) return item.image;
  const pngUrl = `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261119_${item.id}.png`;
  return `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(pngUrl)}&w=${w}&q=85`;
}

function randomCode(): string {
  const len1 = 3 + Math.floor(Math.random() * 2);
  const len2 = 3 + Math.floor(Math.random() * 2);
  let out = "";
  for (let i = 0; i < len1; i++) {
    out += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
  }
  out += " ";
  for (let i = 0; i < len2; i++) {
    out += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
  }
  return out;
}

function wrapX(val: number, span: number): number {
  let r = ((val % span) + span) % span;
  if (r > span * 0.5) r -= span;
  return r;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

interface GridRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function getGridRect(expIdx: number, count: number, W: number, H: number): GridRect {
  const isMobile = W < 760;
  const cols = isMobile ? 2 : count <= 12 ? 4 : 5;
  const rows = Math.ceil(count / cols);
  const maxGridW = isMobile ? 0.9 * W : 0.86 * W;
  const maxGridH = isMobile ? 0.7 * H : 0.68 * H;
  const gapX = (isMobile ? 0.028 : 0.016) * W;
  const gapY = (isMobile ? 0.026 : 0.02) * W;

  const gwByW = (maxGridW - gapX * (cols - 1)) / cols;
  const gwByH = ((maxGridH - gapY * (rows - 1)) / rows) * CERT_ASPECT;
  const gw = Math.min(gwByW, gwByH);
  const gh = gw / CERT_ASPECT;

  const col = expIdx % cols;
  const row = Math.floor(expIdx / cols);
  const itemsInRow = row === rows - 1 ? count - row * cols : cols;
  const centerCol = (itemsInRow - 1) / 2;
  const centerRow = (rows - 1) / 2;

  return {
    x: 0.5 * W + (col - centerCol) * (gw + gapX),
    y: 0.5 * H + (row - centerRow) * (gh + gapY),
    w: gw,
    h: gh,
  };
}

function getCardMetrics(W: number, H: number) {
  const isMobile = W < 760;
  const cardWRatio = isMobile ? 0.56 : CARD_W_RATIO;
  const gapRatio = isMobile ? 0.032 : GAP_RATIO;
  const pitch = cardWRatio + gapRatio;
  const cardW = cardWRatio * W;
  const desiredH = Math.min(cardW / CERT_ASPECT, H * (isMobile ? 0.5 : 0.54));
  const halfHFrac = (desiredH / Math.max(1, H)) * 0.5;
  const centerYFrac = isMobile ? 0.44 : 0.46;
  const topBase = centerYFrac - halfHFrac;
  const botBase = centerYFrac + halfHFrac;
  const distMul = isMobile ? 1.55 : 1.0;
  return { cardWRatio, pitch, cardW, topBase, botBase, distMul };
}

function cardPt(
  xNorm: number,
  u: number,
  v: number,
  scale: number,
  gridProg: number,
  gr: GridRect,
  W: number,
  H: number,
): { x: number; y: number } {
  const { cardW, topBase, botBase, distMul } = getCardMetrics(W, H);
  const cx = (0.5 + xNorm) * W;
  const sx = cx + (u - 0.5) * cardW * scale;
  const dxn = (sx - 0.5 * W) / W;

  const topY = H * (topBase - 0.028 * smoothstep(0.28, 0.46, Math.abs(dxn) * distMul));
  const botY = H * (botBase - 0.115 * smoothstep(0.14, 0.42, Math.abs(xNorm) * distMul));

  const cy = 0.5 * (topY + botY);
  const cardH = (botY - topY) * scale;
  const sy = cy + (0.5 - v) * cardH;

  const gx = gr.x + (u - 0.5) * gr.w * scale;
  const gy = gr.y + (0.5 - v) * gr.h * scale;

  return {
    x: sx + (gx - sx) * gridProg,
    y: sy + (gy - sy) * gridProg,
  };
}

const BG_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const BG_FRAGMENT_SHADER = `
  uniform vec3 uBase;
  varying vec2 vUv;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    float dist = clamp(length(vUv - 0.5) * 2.0, 0.0, 1.0);
    vec3 col = uBase * (1.0 + 0.25 * (1.0 - dist));
    float grain = (hash12(gl_FragCoord.xy) - 0.5) * 0.012;
    col += grain;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const CARD_VERTEX_SHADER = `
  uniform float uX;
  uniform vec2 uRes;
  uniform float uS;
  uniform float uGrid;
  uniform vec4 uGR;
  uniform float uCardWRatio;
  uniform float uTopBase;
  uniform float uBotBase;
  uniform float uDistMul;

  varying vec2 vUv;
  varying vec2 vSize;

  void main() {
    float cardW = uCardWRatio * uRes.x;
    float cx = (0.5 + uX) * uRes.x;
    float sx = cx + (uv.x - 0.5) * cardW * uS;
    float dxn = (sx - 0.5 * uRes.x) / uRes.x;

    float topY = uRes.y * (uTopBase - 0.028 * smoothstep(0.28, 0.46, abs(dxn) * uDistMul));
    float botY = uRes.y * (uBotBase - 0.115 * smoothstep(0.14, 0.42, abs(uX) * uDistMul));

    float cy = 0.5 * (topY + botY);
    float cardH = (botY - topY) * uS;
    float sy = cy + (0.5 - uv.y) * cardH;

    float gx = uGR.x + (uv.x - 0.5) * uGR.z * uS;
    float gy = uGR.y + (0.5 - uv.y) * uGR.w * uS;

    float px = mix(sx, gx, uGrid);
    float py = mix(sy, gy, uGrid);

    vUv = uv;
    vSize = vec2(
      mix(cardW, uGR.z, uGrid) * uS,
      mix(botY - topY, uGR.w, uGrid) * uS
    );

    float ndcX = (px / uRes.x) * 2.0 - 1.0;
    float ndcY = 1.0 - (py / uRes.y) * 2.0;
    gl_Position = vec4(ndcX, ndcY, 0.0, 1.0);
  }
`;

const CARD_FRAGMENT_SHADER = `
  uniform sampler2D uTex;
  uniform float uLoaded;
  uniform float uImgAspect;
  uniform float uRev;
  uniform float uSeed;
  uniform float uHover;
  uniform float uAlpha;

  varying vec2 vUv;
  varying vec2 vSize;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  vec2 coverUv(vec2 uv, float cardAsp, float imgAsp) {
    if (imgAsp <= 0.0) return uv;
    if (cardAsp > imgAsp) {
      float sc = imgAsp / cardAsp;
      return vec2(uv.x, (uv.y - 0.5) * sc + 0.5);
    } else {
      float sc = cardAsp / imgAsp;
      return vec2((uv.x - 0.5) * sc + 0.5, uv.y);
    }
  }

  void main() {
    vec2 p = (vUv - 0.5) * vSize;
    vec2 halfSize = 0.5 * vSize;
    float r = 0.028 * vSize.x;
    vec2 q = abs(p) - (halfSize - r);
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
    float alpha = (1.0 - smoothstep(-0.8, 0.8, d)) * uAlpha;
    if (alpha <= 0.001) discard;

    float cardAsp = vSize.x / max(vSize.y, 1.0);
    vec2 sampleUv = coverUv(vUv, cardAsp, uImgAspect);

    vec2 grid = vec2(7.0, 5.0);
    vec2 cell = floor(clamp(vUv, 0.0, 0.999) * grid);
    vec2 cellCenterUv = coverUv((cell + 0.5) / grid, cardAsp, uImgAspect);

    vec3 texCol = uLoaded > 0.5 ? texture2D(uTex, sampleUv).rgb : vec3(0.06, 0.08, 0.12);
    vec3 cellCol = uLoaded > 0.5 ? texture2D(uTex, cellCenterUv).rgb : vec3(0.06, 0.08, 0.12);

    float thresh = hash(cell + uSeed) * 0.92 + 0.04;
    vec3 col;
    if (thresh > uRev) {
      col = vec3(0.045, 0.06, 0.095);
    } else {
      float distOpen = uRev - thresh;
      float pixMask = step(distOpen, 0.12) * (1.0 - smoothstep(0.88, 1.0, uRev));
      vec3 pixCol = mix(texCol, cellCol * 0.82, 0.82);
      col = mix(texCol, pixCol, pixMask);
    }

    // Subtle crisp glass border highlight on cards
    float border = smoothstep(-2.0, -0.5, d);
    col = mix(col, vec3(0.92, 0.95, 1.0), border * (0.18 + 0.25 * uHover));
    col *= 1.0 + 0.06 * uHover;

    gl_FragColor = vec4(col, alpha);
  }
`;

const GLASS_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const GLASS_FRAGMENT_SHADER = `
  uniform sampler2D tScene;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uTransparent;

  varying vec2 vUv;

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - (b - r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 uv = vUv;
    vec2 px = uv * uRes;
    float minDim = min(uRes.x, uRes.y);
    float cornerR = 0.22 * minDim;

    vec2 halfB = 0.5 * uRes;
    vec2 centerP = px - halfB;

    float sd = sdRoundedBox(centerP, halfB, cornerR);
    float d = max(0.0, -sd);

    float rim = 0.16 * minDim * (1.0 + 0.25 * smoothstep(0.25, 0.0, uv.y));
    float t = clamp(1.0 - d / rim, 0.0, 1.0);

    float eps = 1.0;
    float dX = sdRoundedBox(centerP + vec2(eps, 0.0), halfB, cornerR) -
               sdRoundedBox(centerP - vec2(eps, 0.0), halfB, cornerR);
    float dY = sdRoundedBox(centerP + vec2(0.0, eps), halfB, cornerR) -
               sdRoundedBox(centerP - vec2(0.0, eps), halfB, cornerR);
    vec2 n = normalize(vec2(dX, dY) + vec2(1e-6));
    vec2 tang = vec2(-n.y, n.x);

    vec2 disp = n * (t * t * rim * 0.42);
    float spread = t * t * t * 0.0028 * minDim;

    vec3 col = vec3(0.0);
    float alphaSum = 0.0;
    for (int i = -2; i <= 2; i++) {
      vec2 tOff = tang * (float(i) * spread);
      vec2 uvR = clamp((px - disp * 1.05 + tOff) / uRes, 0.001, 0.999);
      vec2 uvG = clamp((px - disp * 1.00 + tOff) / uRes, 0.001, 0.999);
      vec2 uvB = clamp((px - disp * 0.95 + tOff) / uRes, 0.001, 0.999);
      vec4 sR = texture2D(tScene, uvR);
      vec4 sG = texture2D(tScene, uvG);
      vec4 sB = texture2D(tScene, uvB);
      col.r += sR.r * sR.a;
      col.g += sG.g * sG.a;
      col.b += sB.b * sB.a;
      alphaSum += (sR.a + sG.a + sB.a) / 3.0;
    }
    col /= 5.0;
    float alpha = alphaSum / 5.0;

    if (uTransparent > 0.5) {
      if (alpha <= 0.004) discard;
      vec3 unpremult = col / max(alpha, 0.001);
      // Subtle iridescent edge sheen on refracted card rims
      float ang = atan((px.y - 0.5 * uRes.y) / uRes.y, (px.x - 0.5 * uRes.x) / uRes.x);
      float T = uTime;
      float lr = smoothstep(0.32, 0.9, 0.5 + 0.5 * sin(2.0 * ang + 0.55 * T));
      float lg = smoothstep(0.32, 0.9, 0.5 + 0.5 * sin(2.0 * ang - 0.47 * T + 2.3));
      float lb = smoothstep(0.32, 0.9, 0.5 + 0.5 * sin(ang + 0.38 * T + 4.6));
      vec3 rimLight = vec3(lr, lg * 0.8, lb) + vec3(0.14, 0.18, 0.32);
      float edgeMask = pow(t, 1.8);
      unpremult += rimLight * edgeMask * 0.24;
      gl_FragColor = vec4(unpremult, alpha);
      return;
    }

    float ang = atan((px.y - 0.5 * uRes.y) / uRes.y, (px.x - 0.5 * uRes.x) / uRes.x);
    float T = uTime;

    float lr = 0.5 + 0.5 * (0.62 * sin(2.0 * ang + 0.55 * T) + 0.38 * sin(3.0 * ang - 0.41 * T + 1.7));
    float lg = 0.5 + 0.5 * (0.62 * sin(2.0 * ang - 0.47 * T + 2.3) + 0.38 * sin(ang - 0.33 * T + 4.1));
    float lb = 0.5 + 0.5 * (0.62 * sin(ang + 0.38 * T + 4.6) + 0.38 * sin(3.0 * ang + 0.52 * T + 0.9));

    lr = smoothstep(0.32, 0.9, lr);
    lg = smoothstep(0.32, 0.9, lg);
    lb = smoothstep(0.32, 0.9, lb);
    lg *= 1.0 - 0.65 * lr;

    float k = clamp(
      min(
        min(uv.x, 1.0 - uv.x) / 0.12,
        min(uv.y / 0.19, (1.0 - uv.y) / 0.09)
      ),
      0.0,
      1.0
    );
    float mask = pow(1.0 - k, 1.7);

    vec3 L = vec3(lr, lg, lb);
    vec3 light = L + vec3(0.16, 0.15, 0.34);
    float lum = dot(light, vec3(0.299, 0.587, 0.114));
    light = mix(light, vec3(lum), 0.12);

    col += light * mask * 0.34;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function VektorLabGallery({
  experiments = DEFAULT_EXPERIMENTS,
  crossVideoUrl = DEFAULT_CROSS_VIDEO_URL,
  brandName = "VEKTOR",
  studioCode = "VZX",
  copyrightText = "©2026",
  initialPalette = "BLUE",
  embedded = false,
  scrollTrackRef,
  className = "",
}: VektorLabGalleryProps) {
  const totalCards = experiments.length * COPIES;
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);

  const initPal = PALETTES.find((p) => p.name === initialPalette) ?? PALETTES[4];

  const [activeIndex, setActiveIndex] = useState(0);
  const [gridMode, setGridMode] = useState(false);
  const [sfxOn, setSfxOn] = useState(false);
  const [palette, setPalette] = useState<PaletteName>(initPal.name);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [detailExp, setDetailExp] = useState<number | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailBlocksHidden, setDetailBlocksHidden] = useState<boolean[]>(() =>
    Array(35).fill(false),
  );
  const [detailImgError, setDetailImgError] = useState(false);

  const sfxRef = useRef(false);
  const gridModeRef = useRef(false);
  const detailOpenRef = useRef(false);
  const targetRef = useRef(0);
  const posRef = useRef(0);
  const targetBaseRef = useRef<[number, number, number]>([
    initPal.rgb[0],
    initPal.rgb[1],
    initPal.rgb[2],
  ]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const blockTimersRef = useRef<number[]>([]);
  const triggerGridRevealRef = useRef<(() => void) | null>(null);
  const selectGridWinnersRef = useRef<(() => void) | null>(null);
  const jumpToIndexRef = useRef<((idx: number) => void) | null>(null);

  useEffect(() => {
    sfxRef.current = sfxOn;
  }, [sfxOn]);

  useEffect(() => {
    gridModeRef.current = gridMode;
  }, [gridMode]);

  useEffect(() => {
    detailOpenRef.current = detailOpen;
  }, [detailOpen]);

  const playBlip = useCallback((freq: number, force = false) => {
    if (!force && !sfxRef.current) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.032, ctx.currentTime + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.065);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.07);
    } catch {
      // Audio unavailable
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 1800);
  }, []);

  const openDetail = useCallback(
    (expIndex: number) => {
      blockTimersRef.current.forEach((id) => window.clearTimeout(id));
      blockTimersRef.current = [];
      setDetailImgError(false);
      setDetailExp(expIndex);
      setDetailBlocksHidden(Array(35).fill(false));
      setDetailOpen(true);
      playBlip(440);

      for (let i = 0; i < 35; i++) {
        const delay = 140 + Math.random() * 520;
        const t = window.setTimeout(() => {
          setDetailBlocksHidden((prev) => {
            const next = [...prev];
            next[i] = true;
            return next;
          });
        }, delay);
        blockTimersRef.current.push(t);
      }
    },
    [playBlip],
  );

  const closeDetail = useCallback(() => {
    blockTimersRef.current.forEach((id) => window.clearTimeout(id));
    blockTimersRef.current = [];
    setDetailOpen(false);
  }, []);

  const handleToggleGrid = useCallback(() => {
    setGridMode((prev) => {
      const next = !prev;
      gridModeRef.current = next;
      if (next) {
        selectGridWinnersRef.current?.();
      }
      triggerGridRevealRef.current?.();
      return next;
    });
  }, []);

  const handleToggleSfx = useCallback(() => {
    setSfxOn((prev) => {
      const next = !prev;
      sfxRef.current = next;
      if (next) {
        playBlip(660, true);
      }
      return next;
    });
  }, [playBlip]);

  const handleSelectPalette = useCallback((p: (typeof PALETTES)[number]) => {
    setPalette(p.name);
    targetBaseRef.current = [p.rgb[0], p.rgb[1], p.rgb[2]];
  }, []);

  const handleCrossClick = useCallback(() => {
    if (gridModeRef.current || detailOpenRef.current) return;
    if (scrollTrackRef?.current) {
      const nextIdx = (activeIndex + 2) % experiments.length;
      jumpToIndexRef.current?.(nextIdx);
      playBlip(220);
      return;
    }
    const jump = 3 + Math.floor(Math.random() * 4);
    targetRef.current += jump * PITCH;
    playBlip(220);
  }, [activeIndex, experiments.length, playBlip, scrollTrackRef]);

  useEffect(() => {
    const v = videoRef.current;
    if (v) {
      v.play().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stageEl = stageRef.current;
    if (!canvas || !stageEl) return;

    const hasScrollTrack = Boolean(scrollTrackRef);
    const measureStage = () => ({
      w: Math.max(1, stageEl.clientWidth || window.innerWidth),
      h: Math.max(1, stageEl.clientHeight || window.innerHeight),
    });

    let { w: W, h: H } = measureStage();
    let dpr = Math.min(window.devicePixelRatio || 1, embedded ? 1.5 : 2);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: embedded,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    renderer.setClearColor(0x000000, embedded ? 0 : 1);
    renderer.autoClear = true;

    const rt = new THREE.WebGLRenderTarget(
      Math.max(1, Math.round(W * dpr)),
      Math.max(1, Math.round(H * dpr)),
      {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
      },
    );

    const scene = new THREE.Scene();
    const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);

    const resVec = new THREE.Vector2(W, H);
    const baseVec = new THREE.Vector3(...targetBaseRef.current);

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    let bgMat: THREE.ShaderMaterial | null = null;
    if (!embedded) {
      bgMat = new THREE.ShaderMaterial({
        uniforms: {
          uBase: { value: baseVec },
        },
        vertexShader: BG_VERTEX_SHADER,
        fragmentShader: BG_FRAGMENT_SHADER,
        depthTest: false,
        depthWrite: false,
      });
      const bgMesh = new THREE.Mesh(quadGeo, bgMat);
      bgMesh.renderOrder = 0;
      bgMesh.frustumCulled = false;
      scene.add(bgMesh);
    }

    const texLoader = new THREE.TextureLoader();
    texLoader.setCrossOrigin("anonymous");

    const loadedTex: Array<THREE.Texture | null> = Array(experiments.length).fill(null);
    const imgAspects: number[] = Array(experiments.length).fill(CERT_ASPECT);
    const cardGeo = new THREE.PlaneGeometry(1, 1, 40, 1);

    interface CardState {
      mesh: THREE.Mesh;
      mat: THREE.ShaderMaterial;
      expIdx: number;
      xNorm: number;
      hoverVal: number;
      scaleVal: number;
      alphaVal: number;
      revVal: number;
      revStart: number;
      revActive: boolean;
      wasVisible: boolean;
      introDone: boolean;
      gridRect: GridRect;
    }

    const cards: CardState[] = [];
    const gridWinners = new Array<number>(experiments.length).fill(experiments.length);
    const initMetrics = getCardMetrics(W, H);
    let pitch = initMetrics.pitch;
    let span = totalCards * pitch;

    for (let i = 0; i < totalCards; i++) {
      const expIdx = i % experiments.length;
      const gr = getGridRect(expIdx, experiments.length, W, H);
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uX: { value: 0 },
          uRes: { value: resVec },
          uS: { value: 1 },
          uGrid: { value: 0 },
          uGR: { value: new THREE.Vector4(gr.x, gr.y, gr.w, gr.h) },
          uCardWRatio: { value: initMetrics.cardWRatio },
          uTopBase: { value: initMetrics.topBase },
          uBotBase: { value: initMetrics.botBase },
          uDistMul: { value: initMetrics.distMul },
          uTex: { value: null },
          uLoaded: { value: 0 },
          uImgAspect: { value: CERT_ASPECT },
          uRev: { value: 0 },
          uSeed: { value: i * 1.37 + 0.23 },
          uHover: { value: 0 },
          uAlpha: { value: 1 },
        },
        vertexShader: CARD_VERTEX_SHADER,
        fragmentShader: CARD_FRAGMENT_SHADER,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });

      const mesh = new THREE.Mesh(cardGeo, mat);
      mesh.renderOrder = 1;
      mesh.frustumCulled = false;
      scene.add(mesh);

      const initX = wrapX(i * pitch - posRef.current, span);
      cards.push({
        mesh,
        mat,
        expIdx,
        xNorm: initX,
        hoverVal: 0,
        scaleVal: 1,
        alphaVal: 1,
        revVal: 0,
        revStart: 0,
        revActive: false,
        wasVisible: Math.abs(initX) < 0.72,
        introDone: false,
        gridRect: gr,
      });
    }

    experiments.forEach((exp, idx) => {
      texLoader.load(
        resolveImageUrl(exp, 1000),
        (tex) => {
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
          tex.colorSpace = THREE.SRGBColorSpace;
          loadedTex[idx] = tex;
          const img = tex.image as HTMLImageElement | undefined;
          if (img && img.width && img.height) {
            imgAspects[idx] = img.width / img.height;
          }
          for (const c of cards) {
            if (c.expIdx === idx) {
              c.mat.uniforms.uTex.value = tex;
              c.mat.uniforms.uLoaded.value = 1;
              c.mat.uniforms.uImgAspect.value = imgAspects[idx];
            }
          }
        },
        undefined,
        () => {
          // Keep dark fallback
        },
      );
    });

    const postScene = new THREE.Scene();
    const postMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: rt.texture },
        uRes: { value: resVec },
        uTime: { value: 0 },
        uTransparent: { value: embedded ? 1 : 0 },
      },
      vertexShader: GLASS_VERTEX_SHADER,
      fragmentShader: GLASS_FRAGMENT_SHADER,
      transparent: embedded,
      depthTest: false,
      depthWrite: false,
    });
    const postMesh = new THREE.Mesh(quadGeo, postMat);
    postMesh.frustumCulled = false;
    postScene.add(postMesh);

    const selectGridWinners = () => {
      for (let e = 0; e < experiments.length; e++) {
        let bestIdx = e;
        let bestDist = Infinity;
        for (let copy = 0; copy < COPIES; copy++) {
          const m = copy * experiments.length + e;
          const dist = Math.abs(wrapX(m * pitch - posRef.current, span));
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = m;
          }
        }
        gridWinners[e] = bestIdx;
      }
    };
    selectGridWinnersRef.current = selectGridWinners;
    selectGridWinners();

    const triggerGridReveal = () => {
      const now = performance.now();
      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        c.introDone = true;
        c.revVal = 0;
        c.revStart = now + Math.random() * 120;
        c.revActive = true;
      }
    };
    triggerGridRevealRef.current = triggerGridReveal;

    // Sticky scroll runway sync: maps page scroll 0..1 across all 8 certificates (01 → 08)
    const EDGE_PAD = 0.04;
    const readScrollTrack = () => {
      const track = scrollTrackRef?.current;
      if (!track || gridModeRef.current || detailOpenRef.current) return;
      const rect = track.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      const scrollable = Math.max(1, track.offsetHeight - vh);
      const rawP = Math.max(0, Math.min(1, -rect.top / scrollable));
      const mappedP = Math.max(0, Math.min(1, (rawP - EDGE_PAD) / (1 - EDGE_PAD * 2)));
      targetRef.current = mappedP * Math.max(0, experiments.length - 1) * pitch;
    };

    const jumpToIndex = (idx: number) => {
      const clamped = Math.max(0, Math.min(experiments.length - 1, idx));
      const track = scrollTrackRef?.current;
      if (track) {
        const vh = Math.max(1, window.innerHeight);
        const scrollable = Math.max(1, track.offsetHeight - vh);
        const trackTop = window.scrollY + track.getBoundingClientRect().top;
        const frac = experiments.length > 1 ? clamped / (experiments.length - 1) : 0;
        const targetP = EDGE_PAD + frac * (1 - EDGE_PAD * 2);
        window.scrollTo({
          top: trackTop + targetP * scrollable,
          behavior: "smooth",
        });
        return;
      }
      targetRef.current = clamped * pitch;
    };
    jumpToIndexRef.current = jumpToIndex;

    let gridProg = 0;
    let hoveredCardIdx = -1;
    let lastCenterIdx = 0;
    let scrambleCounter = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragLastX = 0;
    let dragStartTarget = 0;
    let dragMoved = 0;

    const pickCard = (clientX: number, clientY: number): number => {
      const rect = canvas.getBoundingClientRect();
      const lx = clientX - rect.left;
      const ly = clientY - rect.top;
      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        if (c.alphaVal < 0.25) continue;
        const tl = cardPt(c.xNorm, 0, 1, c.scaleVal, gridProg, c.gridRect, W, H);
        const tr = cardPt(c.xNorm, 1, 1, c.scaleVal, gridProg, c.gridRect, W, H);
        const bl = cardPt(c.xNorm, 0, 0, c.scaleVal, gridProg, c.gridRect, W, H);
        if (lx < tl.x || lx > tr.x) continue;
        const u = (lx - tl.x) / Math.max(1, tr.x - tl.x);
        const topY = tl.y + (tr.y - tl.y) * u;
        if (ly >= topY && ly <= bl.y) {
          return i;
        }
      }
      return -1;
    };

    const onResize = () => {
      const m = measureStage();
      W = m.w;
      H = m.h;
      dpr = Math.min(window.devicePixelRatio || 1, embedded ? 1.5 : 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);
      rt.setSize(Math.max(1, Math.round(W * dpr)), Math.max(1, Math.round(H * dpr)));
      resVec.set(W, H);
      const metrics = getCardMetrics(W, H);
      if (metrics.pitch !== pitch) {
        const ratio = metrics.pitch / pitch;
        posRef.current *= ratio;
        targetRef.current *= ratio;
        pitch = metrics.pitch;
        span = totalCards * pitch;
      }
      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        const gr = getGridRect(c.expIdx, experiments.length, W, H);
        c.gridRect = gr;
        c.mat.uniforms.uGR.value.set(gr.x, gr.y, gr.w, gr.h);
        c.mat.uniforms.uCardWRatio.value = metrics.cardWRatio;
        c.mat.uniforms.uTopBase.value = metrics.topBase;
        c.mat.uniforms.uBotBase.value = metrics.botBase;
        c.mat.uniforms.uDistMul.value = metrics.distMul;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (hasScrollTrack) return;
      if (detailOpenRef.current || gridModeRef.current) return;
      e.preventDefault();
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const mult = W < 760 ? 2 : 1;
      targetRef.current += delta * 0.00042 * mult;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (detailOpenRef.current || e.button !== 0) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragLastX = e.clientX;
      dragStartTarget = targetRef.current;
      dragMoved = 0;
      const v = videoRef.current;
      if (v && v.paused) {
        v.play().catch(() => {});
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (detailOpenRef.current) {
        hoveredCardIdx = -1;
        canvas.style.cursor = "default";
        return;
      }
      if (isDragging && !gridModeRef.current) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragMoved = Math.max(dragMoved, Math.hypot(dx, dy));
        if (hasScrollTrack) {
          const stepDx = dragLastX - e.clientX;
          dragLastX = e.clientX;
          window.scrollBy({ top: stepDx * 2.4 });
        } else {
          targetRef.current = dragStartTarget - (dx / Math.max(1, W)) * 1.1;
        }
      }
      hoveredCardIdx = pickCard(e.clientX, e.clientY);
      canvas.style.cursor = hoveredCardIdx !== -1 ? "pointer" : isDragging ? "grabbing" : "grab";
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (detailOpenRef.current) return;
      if (dragMoved < 6) {
        const picked = pickCard(e.clientX, e.clientY);
        if (picked !== -1) {
          openDetail(cards[picked].expIdx);
        }
      }
    };

    const onPointerLeave = () => {
      isDragging = false;
      hoveredCardIdx = -1;
      canvas.style.cursor = "default";
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && detailOpenRef.current) {
        closeDetail();
        return;
      }
      if (detailOpenRef.current || gridModeRef.current || hasScrollTrack) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        targetRef.current = Math.round(targetRef.current / pitch + 1) * pitch;
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        targetRef.current = Math.round(targetRef.current / pitch - 1) * pitch;
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener("resize", onResize);
    const ro = new ResizeObserver(onResize);
    ro.observe(stageEl);
    if (hasScrollTrack) {
      readScrollTrack();
      posRef.current = targetRef.current;
      window.addEventListener("scroll", readScrollTrack, { passive: true });
    } else {
      canvas.addEventListener("wheel", onWheel, { passive: false });
    }
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("webglcontextlost", onContextLost);

    let rafId = 0;
    let cancelled = false;
    let inView = !embedded;
    let startTime = performance.now();
    let lastTime = startTime;

    const tick = (now: number) => {
      rafId = 0;
      if (cancelled || document.hidden || (embedded && !inView)) return;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsedSec = (now - startTime) / 1000;

      if (hasScrollTrack) readScrollTrack();

      if (bgMat) {
        const tb = targetBaseRef.current;
        baseVec.x += (tb[0] - baseVec.x) * 0.05;
        baseVec.y += (tb[1] - baseVec.y) * 0.05;
        baseVec.z += (tb[2] - baseVec.z) * 0.05;
      }

      const ease = 1 - Math.pow(1 - 0.14, dt * 30);
      posRef.current += (targetRef.current - posRef.current) * ease;

      const gridTarget = gridModeRef.current ? 1 : 0;
      gridProg += (gridTarget - gridProg) * (1 - Math.pow(0.88, dt * 60));

      let bestCenterMesh = 0;
      let bestCenterAbs = Infinity;

      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        const x = wrapX(i * pitch - posRef.current, span);
        c.xNorm = x;

        const absX = Math.abs(x);
        if (absX < bestCenterAbs) {
          bestCenterAbs = absX;
          bestCenterMesh = i;
        }

        const isHov = hoveredCardIdx === i ? 1 : 0;
        c.hoverVal += (isHov - c.hoverVal) * Math.min(1, dt * 14);
        c.scaleVal = 1 + 0.02 * c.hoverVal;

        const isWinner = gridWinners[c.expIdx] === i;
        const targetAlpha = gridModeRef.current ? (isWinner ? 1 : 0) : isWinner ? 1 : 1 - gridProg;
        c.alphaVal += (targetAlpha - c.alphaVal) * Math.min(1, dt * 12);

        const visible = absX < 0.72;
        if (!c.introDone) {
          if (visible) {
            const intro = Math.max(0, Math.min(1, (elapsedSec - 0.12 - absX * 0.65) / 0.85));
            c.revVal = intro;
            if (intro >= 1) {
              c.introDone = true;
              c.wasVisible = true;
            }
          } else {
            c.introDone = true;
            c.wasVisible = false;
            c.revVal = 0;
          }
        } else {
          if (visible && !c.wasVisible) {
            c.wasVisible = true;
            c.revVal = 0;
            c.revStart = now + Math.random() * 100;
            c.revActive = true;
          } else if (!visible && c.wasVisible && !gridModeRef.current) {
            c.wasVisible = false;
            c.revActive = false;
            c.revVal = 0;
          }
          if (c.revActive) {
            const prog = (now - c.revStart) / 680;
            if (prog >= 1) {
              c.revVal = 1;
              c.revActive = false;
            } else if (prog > 0) {
              c.revVal = prog;
            } else {
              c.revVal = 0;
            }
          }
        }

        const u = c.mat.uniforms;
        u.uX.value = x;
        u.uS.value = c.scaleVal;
        u.uGrid.value = gridProg;
        u.uRev.value = c.revVal;
        u.uHover.value = c.hoverVal;
        u.uAlpha.value = c.alphaVal;

        const lblEl = labelRefs.current[i];
        if (lblEl) {
          const tl = cardPt(x, 0, 1, c.scaleVal, gridProg, c.gridRect, W, H);
          const tr = cardPt(x, 1, 1, c.scaleVal, gridProg, c.gridRect, W, H);
          const onScreen = tr.x > -80 && tl.x < W + 80 && c.alphaVal > 0.04;
          if (onScreen) {
            const angle = (Math.atan2(tr.y - tl.y, tr.x - tl.x) * 180) / Math.PI;
            lblEl.style.transform = `translate3d(${(tl.x + 2).toFixed(2)}px, ${(tl.y - 6).toFixed(2)}px, 0) translateY(-100%) rotate(${angle.toFixed(3)}deg)`;
            lblEl.style.opacity = String(c.alphaVal);
          } else {
            lblEl.style.opacity = "0";
          }
        }
      }

      const centerExp = cards[bestCenterMesh].expIdx;
      if (centerExp !== lastCenterIdx) {
        lastCenterIdx = centerExp;
        setActiveIndex(centerExp);
        playBlip(1400);
      }

      const delta = Math.abs(targetRef.current - posRef.current);
      if (titleRef.current) {
        if (delta > 0.006) {
          if (scrambleCounter % 3 === 0) {
            titleRef.current.textContent = randomCode();
          }
          scrambleCounter++;
        } else {
          titleRef.current.textContent = experiments[centerExp].label;
          scrambleCounter = 0;
        }
      }

      const v = videoRef.current;
      if (v && !v.paused) {
        const rate = Math.min(4.0, 1.0 + delta * 9.0);
        if (Math.abs(v.playbackRate - rate) > 0.05) {
          v.playbackRate = rate;
        }
      }

      renderer.setRenderTarget(rt);
      renderer.setClearColor(0x000000, embedded ? 0 : 1);
      renderer.clear();
      renderer.render(scene, orthoCam);

      postMat.uniforms.uTime.value = elapsedSec;
      renderer.setRenderTarget(null);
      renderer.setClearColor(0x000000, embedded ? 0 : 1);
      renderer.clear();
      renderer.render(postScene, orthoCam);

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (cancelled || rafId || document.hidden || (embedded && !inView)) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const onVis = () => {
      if (!document.hidden && (!embedded || inView)) startLoop();
    };
    document.addEventListener("visibilitychange", onVis);

    let io: IntersectionObserver | null = null;
    if (embedded) {
      io = new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
          if (inView) {
            startTime = performance.now();
            onResize();
            startLoop();
          }
        },
        { threshold: 0.01 },
      );
      io.observe(stageEl);
    } else if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        startTime = performance.now();
        startLoop();
      });
    } else {
      startLoop();
    }

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      io?.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
      if (hasScrollTrack) {
        window.removeEventListener("scroll", readScrollTrack);
      } else {
        canvas.removeEventListener("wheel", onWheel);
      }
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("webglcontextlost", onContextLost);

      for (const c of cards) c.mat.dispose();
      for (const tex of loadedTex) {
        if (tex) tex.dispose();
      }
      cardGeo.dispose();
      quadGeo.dispose();
      bgMat?.dispose();
      postMat.dispose();
      rt.dispose();
      renderer.dispose();
    };
  }, [closeDetail, embedded, experiments, openDetail, playBlip, scrollTrackRef, totalCards]);

  const activeExperiment = detailExp !== null ? experiments[detailExp] : null;
  const currentCenter = experiments[activeIndex];
  const maxRuleIdx = Math.max(1, experiments.length - 1);

  return (
    <div
      ref={stageRef}
      data-tubes-ignore
      className={`relative w-full overflow-hidden select-none ${
        embedded ? "h-full bg-transparent text-ice-50" : "h-screen bg-[#0f0e14] text-[#e7e4ee]"
      } ${className}`}
    >
      <canvas
        ref={canvasRef}
        data-tubes-ignore
        className="absolute inset-0 block h-full w-full"
        aria-label={embedded ? "Certificates and achievements gallery" : `${brandName} LAB experiments gallery`}
      />

      {/* Tilted floating card labels tracked 1:1 to each curved WebGL card */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
        {Array.from({ length: totalCards }).map((_, i) => {
          const expIdx = i % experiments.length;
          return (
            <div
              key={i}
              ref={(el) => {
                labelRefs.current[i] = el;
              }}
              className="absolute left-0 top-0 origin-bottom-left whitespace-nowrap font-mono text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.14em] text-ice-200/85 will-change-transform"
              style={{ opacity: 0 }}
            >
              <span className="mr-1.5 text-ice-400/80">
                {String(expIdx + 1).padStart(2, "0")}
              </span>
              {experiments[expIdx].label}
            </div>
          );
        })}
      </div>

      {/* Controls bar: clean embedded controls OR full standalone studio chrome */}
      {embedded ? (
        <div className="pointer-events-none absolute top-2 right-6 sm:right-10 md:right-14 z-20 flex items-center gap-2">
          <button
            type="button"
            data-cursor="hover"
            data-tubes-ignore
            onClick={handleToggleGrid}
            className={`pointer-events-auto rounded-full border px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] backdrop-blur-md transition-all cursor-pointer ${
              gridMode
                ? "border-ice-200/70 bg-ice-50 text-ink-0 font-semibold"
                : "border-ice-400/30 bg-ink-0/60 text-ice-100 hover:border-ice-200/60 hover:text-white"
            }`}
          >
            {gridMode ? "RIBBON" : "LIST / GRID"}
          </button>

          <button
            type="button"
            data-cursor="hover"
            data-tubes-ignore
            onClick={handleToggleSfx}
            aria-pressed={sfxOn}
            title={sfxOn ? "Sound Effects: ON" : "Sound Effects: OFF"}
            className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] backdrop-blur-md transition-all cursor-pointer ${
              sfxOn
                ? "border-ice-200/70 bg-ink-1/85 text-ice-50"
                : "border-ice-400/25 bg-ink-0/60 text-ice-300 hover:border-ice-200/50 hover:text-white"
            }`}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M2.5 6H5.5L9.5 2.8V13.2L5.5 10H2.5V6Z"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              {sfxOn && (
                <>
                  <path
                    d="M11.5 5.8C12.2 6.5 12.6 7.2 12.6 8C12.6 8.8 12.2 9.5 11.5 10.2"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M13.3 4.1C14.4 5.2 15 6.5 15 8C15 9.5 14.4 10.8 13.3 11.9"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                </>
              )}
            </svg>
            <span>SFX</span>
          </button>
        </div>
      ) : (
        <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5 font-mono text-[11px] uppercase tracking-[0.16em]">
          <button
            type="button"
            className="pointer-events-auto text-[#e7e4ee]/80 hover:text-white cursor-pointer"
            onClick={() => showToast(`LAB.EXP — ${experiments.length} ITEMS`)}
          >
            LAB.EXP
          </button>
          <button
            type="button"
            className="pointer-events-auto text-[#e7e4ee]/80 hover:text-white cursor-pointer"
            onClick={handleToggleGrid}
          >
            LIST/GRID
          </button>
          <button
            type="button"
            className="pointer-events-auto flex items-center gap-2 text-[#e7e4ee] cursor-pointer"
            aria-label={`${brandName} LAB Home`}
            onClick={() => {
              if (gridMode) handleToggleGrid();
              targetRef.current = 0;
            }}
          >
            <svg className="h-7 w-7" viewBox="0 0 40 46" fill="none" aria-hidden="true">
              <line x1="20" y1="3" x2="20" y2="33" stroke="#e7e4ee" strokeWidth="1.6" />
              <line x1="12" y1="9" x2="28" y2="9" stroke="#e7e4ee" strokeWidth="1.6" />
              <circle cx="20" cy="21" r="7" stroke="#e7e4ee" strokeWidth="1.6" />
              <circle cx="20" cy="21" r="2.4" fill="#e7e4ee" />
              <line x1="6" y1="21" x2="10.5" y2="21" stroke="#e7e4ee" strokeWidth="1.6" />
              <line x1="29.5" y1="21" x2="34" y2="21" stroke="#e7e4ee" strokeWidth="1.6" />
              <line x1="20" y1="33" x2="13.5" y2="43" stroke="#e7e4ee" strokeWidth="1.6" />
              <line x1="20" y1="33" x2="26.5" y2="43" stroke="#e7e4ee" strokeWidth="1.6" />
            </svg>
            <span className="font-semibold tracking-[0.2em]">{studioCode}</span>
          </button>
          <button
            type="button"
            className="pointer-events-auto text-[#e7e4ee]/80 hover:text-white cursor-pointer"
            onClick={() => showToast(`${brandName} LAB · CREATIVE CODE STUDIO`)}
          >
            ABOUT
          </button>
          <button
            type="button"
            className="pointer-events-auto text-[#e7e4ee]/80 hover:text-white cursor-pointer"
            onClick={() => showToast(`HELLO@${brandName}.LAB`)}
          >
            LET&apos;S TALK
          </button>
        </header>
      )}

      {/* Standalone center spinning cross video (omitted in embedded portfolio mode for cleanliness) */}
      {!embedded && (
        <button
          type="button"
          className={`absolute left-1/2 bottom-[20%] z-20 h-14 w-14 -translate-x-1/2 overflow-hidden rounded-full border border-white/15 bg-black/50 transition-opacity duration-300 cursor-pointer ${
            gridMode ? "pointer-events-none opacity-0" : "opacity-90 hover:opacity-100"
          }`}
          onClick={handleCrossClick}
          aria-label="Jump ahead"
        >
          <video
            ref={videoRef}
            src={crossVideoUrl}
            muted
            loop
            playsInline
            autoPlay
            crossOrigin="anonymous"
            className="h-full w-full object-cover"
          />
        </button>
      )}

      {/* Scramble Title + Meta + Ruler Progress Bar (tracks 01 → 08) */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-6 sm:bottom-8 z-20 flex flex-col items-center px-6 transition-all duration-300 ${
          gridMode ? "translate-y-4 opacity-0" : "translate-y-0 opacity-100"
        }`}
      >
        <div className="mb-1 font-mono text-[11px] uppercase tracking-[0.2em] text-ice-400 tabular-nums">
          {String(activeIndex + 1).padStart(2, "0")} / {String(experiments.length).padStart(2, "0")}
        </div>

        <div
          ref={titleRef}
          className="font-mono text-xl sm:text-2xl md:text-3xl font-semibold uppercase tracking-[0.18em] text-ice-50 text-center"
          aria-live="polite"
        >
          {experiments[0]?.label ?? ""}
        </div>

        {currentCenter?.meta && (
          <p className="mt-1.5 text-center font-mono text-[11px] sm:text-xs text-ice-300/80 max-w-xl">
            {currentCenter.meta}
          </p>
        )}

        {/* Ruler bar with clickable stops + glowing moving tick */}
        <div className="pointer-events-auto relative mt-4 h-4 w-full max-w-md flex items-center">
          <div className="h-px w-full bg-ice-400/25" />
          {experiments.map((exp, idx) => (
            <button
              key={exp.id}
              type="button"
              data-cursor="hover"
              data-tubes-ignore
              onClick={() => jumpToIndexRef.current?.(idx)}
              aria-label={`Jump to ${exp.label}`}
              title={exp.label}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-4 w-4 flex items-center justify-center cursor-pointer group"
              style={{ left: `${(idx / maxRuleIdx) * 100}%` }}
            >
              <span
                className={`block rounded-full transition-all duration-200 ${
                  idx === activeIndex
                    ? "h-2.5 w-2.5 bg-ice-50 shadow-[0_0_12px_rgba(248,251,255,0.85)]"
                    : "h-1 w-1 bg-ice-400/45 group-hover:h-1.5 group-hover:w-1.5 group-hover:bg-ice-200"
                }`}
              />
            </button>
          ))}
          <div
            className="pointer-events-none absolute top-1/2 h-3 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-ice-50 transition-[left] duration-150"
            style={{ left: `${(activeIndex / maxRuleIdx) * 100}%` }}
          />
        </div>

        <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ice-400/70">
          Scroll or drag · click any certificate to inspect
        </p>
      </div>

      {/* Standalone studio footer */}
      {!embedded && (
        <footer className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex flex-wrap items-center justify-between gap-4 px-6 font-mono text-[10px] uppercase tracking-[0.16em] text-[#e7e4ee]/70">
          <button
            type="button"
            className="pointer-events-auto hover:text-white cursor-pointer"
            onClick={handleToggleSfx}
            aria-pressed={sfxOn}
          >
            SFX {sfxOn ? "ON" : "OFF"}
          </button>
          <span>EXPERIMENTS HUB</span>
          <span>{brandName}</span>
          <span>{copyrightText}</span>
          <div className="pointer-events-auto flex items-center gap-2" role="group" aria-label="Background palette">
            {PALETTES.map((p) => {
              const isActive = palette === p.name;
              return (
                <button
                  key={p.name}
                  type="button"
                  className={`cursor-pointer ${isActive ? "text-white font-semibold" : "opacity-60 hover:opacity-100"}`}
                  onClick={() => handleSelectPalette(p)}
                  aria-pressed={isActive}
                >
                  {isActive ? `▪ ${p.name}` : p.name}
                </button>
              );
            })}
          </div>
        </footer>
      )}

      {mounted &&
        toastMsg &&
        createPortal(
          <div
            className="pointer-events-none fixed bottom-8 left-1/2 z-[110] -translate-x-1/2 rounded-full border border-ice-400/30 bg-ink-0/90 px-4 py-2 font-mono text-xs uppercase tracking-[0.16em] text-ice-100 backdrop-blur-xl shadow-2xl"
            role="status"
            aria-live="polite"
          >
            {toastMsg}
          </div>,
          document.body,
        )}

      {/* Full-Screen Pixel-Reveal Certificate Detail Modal (portaled above fixed header/nav) */}
      {mounted &&
        createPortal(
          <div
            data-tubes-ignore
            className={`fixed inset-0 z-[120] flex flex-col items-center justify-center bg-ink-0/92 backdrop-blur-2xl p-6 sm:p-10 transition-all duration-300 ${
              detailOpen
                ? "pointer-events-auto opacity-100"
                : "pointer-events-none opacity-0"
            }`}
            role="dialog"
            aria-modal="true"
            aria-hidden={!detailOpen}
            aria-label={activeExperiment ? activeExperiment.label : "Certificate detail"}
            onClick={(e) => {
              if (e.target === e.currentTarget) closeDetail();
            }}
          >
            <button
              type="button"
              data-cursor="hover"
              data-tubes-ignore
              className="fixed top-6 right-6 sm:right-10 rounded-full border border-ice-400/35 bg-ink-1/80 px-4 py-2 font-mono text-xs uppercase tracking-[0.18em] text-ice-100 hover:border-ice-200 hover:text-white transition-colors cursor-pointer"
              onClick={closeDetail}
            >
              CLOSE
            </button>

            <div className="w-full max-w-4xl flex flex-col items-center gap-6">
              <div className="relative w-full max-h-[62vh] aspect-[16/10] overflow-hidden rounded-lg border border-ice-400/25 bg-ink-1/80 shadow-2xl">
                {activeExperiment && !detailImgError && (
                  <img
                    src={resolveImageUrl(activeExperiment, 1400)}
                    alt={activeExperiment.label}
                    referrerPolicy="no-referrer"
                    onError={() => setDetailImgError(true)}
                    className="h-full w-full object-contain"
                  />
                )}
                {activeExperiment && detailImgError && (
                  <div className="flex h-full w-full items-center justify-center font-mono text-xs uppercase tracking-[0.14em] text-ice-400">
                    {activeExperiment.label}
                  </div>
                )}
                {/* 7x5 mosaic pixel reveal blocks */}
                <div
                  className="pointer-events-none absolute inset-0 grid grid-cols-7 grid-rows-5"
                  aria-hidden="true"
                >
                  {detailBlocksHidden.map((hidden, idx) => (
                    <div
                      key={idx}
                      className="bg-ink-0 transition-opacity duration-300"
                      style={{ opacity: hidden ? 0 : 1 }}
                    />
                  ))}
                </div>
              </div>

              {detailExp !== null && activeExperiment && (
                <div className="flex flex-col items-center text-center max-w-2xl">
                  <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-ice-400">
                    CERTIFICATE {String(detailExp + 1).padStart(2, "0")} / {String(experiments.length).padStart(2, "0")}
                  </div>
                  <h3 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-ice-50 uppercase">
                    {activeExperiment.label}
                  </h3>
                  {activeExperiment.meta && (
                    <p className="mt-1 font-mono text-xs text-ice-300/90">
                      {activeExperiment.meta}
                    </p>
                  )}
                  <p className="mt-2.5 text-sm text-ice-200/85 leading-relaxed">
                    {activeExperiment.description}
                  </p>
                  {activeExperiment.href && (
                    <a
                      href={activeExperiment.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="hover"
                      data-tubes-ignore
                      className="mt-4 inline-flex items-center gap-2 rounded-full border border-ice-300/40 bg-ink-1/75 px-5 py-2 font-mono text-xs uppercase tracking-[0.16em] text-ice-100 hover:border-ice-100 hover:text-white transition-all"
                    >
                      <span>Open Full PDF</span>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M7 17 17 7M7 7h10v10" />
                      </svg>
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default VektorLabGallery;
