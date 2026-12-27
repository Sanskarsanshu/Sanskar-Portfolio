import * as THREE from "three";
import {
  clamp,
  mix,
  outCubic,
  span,
  type GridRect,
  type RibbonCardItem,
} from "@/lib/ribbon-store";

/* ---------- exact Vante constants ---------- */
export const VANTE_FOV = 35;
export const CARD_W = 2.1;
export const CARD_H = 1.32;
export const GAP = 0.03;
export const STEP = CARD_W + GAP;
export const NX = 28;
export const NY = 3;
export const GZ = 8;
export const RIB_A = 0.04;
export const RIB_B = 0.62;

export const PH0 = -1.5;
export const PH1 = Math.PI * 2 + 1.35;
export const ORBIT_SPAN = PH1 - PH0;

const SAMPLES = 1200;

export type RibbonRail = {
  pathL: number;
  at: (s: number, op: THREE.Vector3, ot: THREE.Vector3) => void;
};

export function buildRibbonRail(): RibbonRail {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 160; i++) {
    const t = i / 160;
    const ph = mix(PH0, PH1, t);
    const cs = Math.cos(ph);
    const u = 2 * t - 1;
    // Shallow arc close to the camera (depth ~5.4, in front of the keyboard),
    // then long runs far behind it (depth ~24, behind the keyboard at ~11.67).
    const depth = cs > 0 ? 7.6 + 16.4 * cs ** 0.9 : 7.6 + 2.2 * cs;
    const edge = 0.84 + 0.5 * span(0.14 - t, 0, 0.14) + 0.8 * span(t, 0.84, 1);
    pts.push(
      new THREE.Vector3(
        edge * Math.sin(ph) * depth * 0.561,
        0.5 * Math.sign(u) * Math.abs(u) ** 1.4 * depth * 0.63,
        -depth
      )
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  curve.arcLengthDivisions = 1500;
  const pathL = curve.getLength();
  const pathP: THREE.Vector3[] = [];
  const pathT: THREE.Vector3[] = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const u = i / SAMPLES;
    pathP.push(curve.getPointAt(u));
    pathT.push(curve.getTangentAt(u));
  }

  const at = (s: number, op: THREE.Vector3, ot: THREE.Vector3) => {
    const f = clamp(s / pathL) * SAMPLES;
    const i = Math.min(SAMPLES - 1, Math.floor(f));
    const k = f - i;
    op.lerpVectors(pathP[i], pathP[i + 1], k);
    ot.lerpVectors(pathT[i], pathT[i + 1], k).normalize();
  };

  return { pathL, at };
}

export function getVanteTanH(asp: number): number {
  const fovDeg = asp < 16 / 9 ? (Math.atan(0.561 / asp) * 360) / Math.PI : VANTE_FOV;
  return Math.tan((fovDeg * Math.PI) / 360);
}

export function getGridDims(asp: number) {
  const cols = asp < 0.9 ? 2 : 3;
  const rows = asp < 0.9 ? 3 : 2;
  const tanH = getVanteTanH(asp);
  return { cols, rows, tanH };
}

export function computeGridSlot(i: number, asp: number): GridRect {
  const { cols, rows, tanH } = getGridDims(asp);
  const vh = 2 * GZ * tanH;
  const vw = vh * asp;
  const gw = vw * (cols === 3 ? 0.74 : 0.88);
  const gap = gw * 0.017;
  const cw = (gw - gap * (cols - 1)) / cols;
  const ch = cw / (CARD_W / CARD_H);
  const gh = ch * rows + gap * 1.6 * (rows - 1);
  const c = i % cols;
  const r = Math.floor(i / cols);
  return {
    x: -gw / 2 + cw / 2 + c * (cw + gap),
    y: gh / 2 - ch / 2 - r * (ch + gap * 1.6),
    w: cw,
    h: ch,
    vw,
    vh,
    c,
    r,
  };
}

/* ---------- exact Vante rounded-rect double-sided shader ---------- */
const CARD_VS = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const CARD_FS = `
uniform sampler2D map;
uniform vec2 cover;
uniform float aspect, ready, radius, opacity, hover;
varying vec2 vUv;
void main() {
  vec2 q = (abs(vUv - 0.5) - 0.5) * vec2(aspect, 1.0) + radius;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  float px = fwidth(d);
  float a = (1.0 - smoothstep(-px, px, d)) * opacity;
  if (a < 0.01) discard;
  vec2 uv = vUv;
  if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
  vec3 sampled = texture2D(map, (uv - 0.5) * cover + 0.5).rgb;
  vec3 c = mix(vec3(0.075), sampled, ready);
  c = mix(c, c * 1.08 + vec3(0.025), hover);
  float edge = smoothstep(-0.012 - px, -0.012, d);
  float edgeStrength = mix(0.11, 0.42, hover);
  gl_FragColor = vec4(mix(c, vec3(1.0), edge * edgeStrength), a);
}
`;

export type RibbonCardRuntime = {
  i: number;
  item: RibbonCardItem;
  geo: THREE.PlaneGeometry;
  mat: THREE.ShaderMaterial;
  mesh: THREE.Mesh;
  tex: THREE.Texture;
  video: HTMLVideoElement | null;
  rect: GridRect | null;
  hoverVal: number;
  dispose: () => void;
};

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function paintCardCanvas(
  canvas: HTMLCanvasElement,
  item: RibbonCardItem,
  img?: HTMLImageElement
) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Base studio fill
  ctx.fillStyle = "#0a0c12";
  ctx.fillRect(0, 0, W, H);

  const accent = item.accent || "#2f6293";

  if (item.isArchiveCard) {
    // Architectural monochrome archive card for the 6th grid slot
    const rad = ctx.createRadialGradient(W * 0.78, H * 0.22, 20, W * 0.65, H * 0.35, W * 0.78);
    rad.addColorStop(0, "rgba(122, 166, 208, 0.24)");
    rad.addColorStop(0.55, "rgba(19, 31, 58, 0.32)");
    rad.addColorStop(1, "rgba(8, 10, 16, 1)");
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);

    // Subtle technical grid lines
    ctx.strokeStyle = "rgba(244, 241, 234, 0.06)";
    ctx.lineWidth = 1;
    for (let x = 64; x < W; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 64; y < H; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Center subtle crosshair
    ctx.strokeStyle = "rgba(244, 241, 234, 0.16)";
    ctx.beginPath();
    ctx.moveTo(W * 0.5 - 16, H * 0.42);
    ctx.lineTo(W * 0.5 + 16, H * 0.42);
    ctx.moveTo(W * 0.5, H * 0.42 - 16);
    ctx.lineTo(W * 0.5, H * 0.42 + 16);
    ctx.stroke();

    // Big subtle watermark
    ctx.fillStyle = "rgba(244, 241, 234, 0.05)";
    ctx.font = "600 180px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("10+", W - 44, 210);
    ctx.textAlign = "left";
  } else if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    // Cover-fit image with optional vertical crop bias (great for portrait sketchbook artwork)
    const imgAsp = img.naturalWidth / img.naturalHeight;
    const canAsp = W / H;
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;

    if (imgAsp > canAsp) {
      sw = img.naturalHeight * canAsp;
      sx = (img.naturalWidth - sw) * 0.5;
    } else {
      sh = img.naturalWidth / canAsp;
      const bias = item.cropOffsetY ?? 0.5;
      sy = (img.naturalHeight - sh) * clamp(bias, 0, 1);
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  } else {
    // Rich accent fallback while image loads
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, accent);
    grad.addColorStop(1, "#090b10");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // Subtle top vignette + rich bottom scrim for legible editorial typography
  const topGrad = ctx.createLinearGradient(0, 0, 0, H * 0.3);
  topGrad.addColorStop(0, "rgba(6, 8, 14, 0.52)");
  topGrad.addColorStop(1, "rgba(6, 8, 14, 0)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, H * 0.3);

  const botGrad = ctx.createLinearGradient(0, H * 0.34, 0, H);
  botGrad.addColorStop(0, "rgba(6, 8, 14, 0)");
  botGrad.addColorStop(0.55, "rgba(6, 8, 14, 0.72)");
  botGrad.addColorStop(1, "rgba(6, 8, 14, 0.94)");
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, H * 0.34, W, H * 0.66);

  // Top-left frosted badge pill
  const label = [item.num, item.badge?.toUpperCase()].filter(Boolean).join(" · ");
  if (label) {
    ctx.font = "500 19px ui-monospace, 'IBM Plex Mono', monospace";
    const tw = ctx.measureText(label).width;
    const pw = tw + 34;
    const ph = 38;
    drawRoundedRectPath(ctx, 36, 34, pw, ph, 19);
    ctx.fillStyle = "rgba(8, 12, 20, 0.72)";
    ctx.fill();
    ctx.strokeStyle = "rgba(244, 241, 234, 0.24)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#f4f1ea";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 36 + 17, 34 + ph / 2 + 1);
  }

  // Bottom-left title + stack subtitle
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#f4f1ea";
  ctx.font = "600 46px system-ui, -apple-system, 'Inter Tight', sans-serif";
  ctx.fillText(item.title, 38, H - 72);

  const sub =
    item.subtitle ||
    (item.stack && item.stack.length > 0
      ? item.stack.slice(0, 4).join("  ·  ").toUpperCase()
      : "");
  if (sub) {
    ctx.fillStyle = "rgba(207, 224, 242, 0.78)";
    ctx.font = "400 18px ui-monospace, 'IBM Plex Mono', monospace";
    ctx.fillText(sub, 40, H - 36);
  }

  // Bottom-right circular arrow cue
  const cx = W - 56;
  const cy = H - 56;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(244, 241, 234, 0.12)";
  ctx.fill();
  ctx.strokeStyle = "rgba(244, 241, 234, 0.36)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.strokeStyle = "#f4f1ea";
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 7, cy + 7);
  ctx.lineTo(cx + 7, cy - 7);
  ctx.moveTo(cx - 2, cy - 7);
  ctx.lineTo(cx + 7, cy - 7);
  ctx.lineTo(cx + 7, cy + 2);
  ctx.stroke();
}

export function createRibbonCards(items: RibbonCardItem[]): RibbonCardRuntime[] {
  return items.map((item, i) => {
    const geo = new THREE.PlaneGeometry(1, 1, NX, NY);
    let tex: THREE.Texture;
    let video: HTMLVideoElement | null = null;
    let readyInitial = 0;

    if (item.isVideo) {
      const v = document.createElement("video");
      v.crossOrigin = "anonymous";
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = "auto";
      v.src = item.src.startsWith("/projects/") && !item.src.includes("?") ? `${item.src}?v=2` : item.src;
      v.setAttribute("playsinline", "");
      video = v;

      const vTex = new THREE.VideoTexture(v);
      vTex.colorSpace = THREE.NoColorSpace;
      vTex.minFilter = THREE.LinearFilter;
      vTex.magFilter = THREE.LinearFilter;
      vTex.generateMipmaps = false;
      tex = vTex;
    } else {
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 644;
      paintCardCanvas(canvas, item);

      const cTex = new THREE.CanvasTexture(canvas);
      cTex.colorSpace = THREE.NoColorSpace;
      cTex.minFilter = THREE.LinearFilter;
      cTex.magFilter = THREE.LinearFilter;
      cTex.anisotropy = 4;
      cTex.generateMipmaps = false;
      cTex.needsUpdate = true;
      tex = cTex;
      readyInitial = 1;

      if (!item.isArchiveCard && item.src) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          paintCardCanvas(canvas, item, img);
          cTex.needsUpdate = true;
        };
        img.src = item.src.startsWith("/projects/") && !item.src.includes("?") ? `${item.src}?v=2` : item.src;
      }
    }

    const mat = new THREE.ShaderMaterial({
      vertexShader: CARD_VS,
      fragmentShader: CARD_FS,
      transparent: true,
      depthWrite: true,
      depthTest: true,
      side: THREE.DoubleSide,
      uniforms: {
        map: { value: tex },
        cover: { value: new THREE.Vector2(1, 1) },
        aspect: { value: CARD_W / CARD_H },
        ready: { value: readyInitial },
        radius: { value: 0.018 },
        opacity: { value: 1 },
        hover: { value: 0 },
      },
    });

    if (video) {
      const v = video;
      v.addEventListener("loadeddata", () => {
        if (v.videoWidth > 0 && v.videoHeight > 0) {
          const va = v.videoWidth / v.videoHeight;
          const ca = CARD_W / CARD_H;
          mat.uniforms.cover.value.set(
            va > ca ? ca / va : 1,
            va > ca ? 1 : va / ca
          );
          mat.uniforms.ready.value = 1;
        }
      });
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;

    const dispose = () => {
      if (video) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
      geo.dispose();
      mat.dispose();
      tex.dispose();
    };

    return {
      i,
      item,
      geo,
      mat,
      mesh,
      tex,
      video,
      rect: null,
      hoverVal: 0,
      dispose,
    };
  });
}

/* ---------- shared scratch vectors ---------- */
const _op = new THREE.Vector3();
const _ot = new THREE.Vector3();
const _up = new THREE.Vector3();
const _Y = new THREE.Vector3(0, 1, 0);
const _vp = new THREE.Vector3();

export function poseCardOnRibbon(
  c: RibbonCardRuntime,
  head: number,
  rail: RibbonRail
) {
  const pos = c.geo.attributes.position as THREE.BufferAttribute;
  const centre = head - c.i * STEP;
  for (let iy = 0; iy <= NY; iy++) {
    for (let ix = 0; ix <= NX; ix++) {
      const k = iy * (NX + 1) + ix;
      const lu = ix / NX - 0.5;
      const lv = 0.5 - iy / NY;
      rail.at(centre + lu * CARD_W, _op, _ot);
      // Keep the sheet upright, leaning naturally into the curve
      _up.copy(_Y).addScaledVector(_ot, -_Y.dot(_ot)).normalize();
      _vp.copy(_op).addScaledVector(_up, lv * CARD_H);
      pos.setXYZ(k, _vp.x, _vp.y, _vp.z);
    }
  }
  pos.needsUpdate = true;
}

export function poseCardInGrid(
  c: RibbonCardRuntime,
  q: number,
  asp: number,
  yOffsetWorld = 0
) {
  const { cols, rows } = getGridDims(asp);
  const g = computeGridSlot(c.i, asp);
  const pos = c.geo.attributes.position as THREE.BufferAttribute;
  const dx = (g.c - (cols - 1) / 2) * 1.2;
  const dy = g.r < rows / 2 ? 1 : -1;
  const ox = dx * g.vw * 0.62 * (1 - q);
  const oy = dy * g.vh * (g.c === 1 ? 0.95 : 0.34) * (1 - q);
  const tilt = (1 - q) * 0.22 * (g.c - 1 || 0.5) * dy;
  const cs = Math.cos(tilt);
  const sn = Math.sin(tilt);

  for (let iy = 0; iy <= NY; iy++) {
    for (let ix = 0; ix <= NX; ix++) {
      const k = iy * (NX + 1) + ix;
      const x = (ix / NX - 0.5) * g.w;
      const y = (0.5 - iy / NY) * g.h;
      pos.setXYZ(
        k,
        g.x + ox + x * cs - y * sn,
        g.y + oy + yOffsetWorld + x * sn + y * cs,
        -GZ - (1 - q) * 0.6 * Math.sin((ix / NX) * Math.PI)
      );
    }
  }
  pos.needsUpdate = true;
  c.rect = g;
}

export function updateCardsForProgress(
  cards: RibbonCardRuntime[],
  rail: RibbonRail,
  p: number,
  asp: number,
  active: boolean,
  stageOpacity: number,
  hoveredIndex: number,
  yOffsetWorld = 0
): (GridRect | null)[] {
  const { cols, rows } = getGridDims(asp);
  const maxGrid = cols * rows;
  const pr = span(p, RIB_A, RIB_B);
  const head = mix(0, rail.pathL + cards.length * STEP, pr);
  const end = rail.pathL - CARD_W;
  const rects: (GridRect | null)[] = new Array(cards.length).fill(null);

  for (const c of cards) {
    if (!active || stageOpacity <= 0.005) {
      c.mesh.visible = false;
      c.rect = null;
      if (c.video && !c.video.paused) c.video.pause();
      continue;
    }

    const s = head - c.i * STEP;
    if (s < end) {
      c.mesh.visible = s > CARD_W;
      c.rect = null;
      if (c.mesh.visible) {
        poseCardOnRibbon(c, head, rail);
      }
    } else if (c.i < maxGrid) {
      // Each card flies to its slot the moment it leaves the rail
      const st = mix(
        RIB_A,
        RIB_B,
        (end + c.i * STEP) / (rail.pathL + cards.length * STEP)
      );
      const q = outCubic(span(p, st, st + 0.13));
      c.mesh.visible = q > 0.001;
      if (c.mesh.visible) {
        poseCardInGrid(c, q, asp, yOffsetWorld);
        rects[c.i] = c.rect;
      } else {
        c.rect = null;
      }
    } else {
      c.mesh.visible = false;
      c.rect = null;
    }

    // Smooth hover illumination on landed cards
    const isHov = p > 0.86 && hoveredIndex === c.i ? 1 : 0;
    c.hoverVal += (isHov - c.hoverVal) * 0.16;
    c.mat.uniforms.hover.value = c.hoverVal;
    c.mat.uniforms.opacity.value = stageOpacity;

    // Play videos ONLY while their card is visible
    if (c.video) {
      if (c.mesh.visible && c.video.paused) {
        c.video.play().catch(() => {});
      } else if (!c.mesh.visible && !c.video.paused) {
        c.video.pause();
      }
    }
  }

  return rects;
}
