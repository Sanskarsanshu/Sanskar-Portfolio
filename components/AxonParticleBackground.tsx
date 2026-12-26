"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export const AXON_BG_ID = "axon-particles";

const SIM_RES = 256;
const DYE_RES = 512;
const VELOCITY_DISSIPATION = 0.98;
const DENSITY_DISSIPATION = 0.97;
const PRESSURE_DISSIPATION = 0.95;
const PRESSURE_ITERATIONS = 5;
const CURL_STRENGTH = 30.0;
const FLUID_DT = 1 / 60;

const QUAD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Line-segment splat (aspect-corrected UV space)
const SPLAT_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTarget;
  uniform float uAspect;
  uniform vec2 uPointA;
  uniform vec2 uPointB;
  uniform vec3 uColor;
  uniform float uRadius;
  uniform float uClampMax;

  float distToSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    return length(pa - ba * h);
  }

  void main() {
    vec2 p = vec2(vUv.x * uAspect, vUv.y);
    vec2 a = vec2(uPointA.x * uAspect, uPointA.y);
    vec2 b = vec2(uPointB.x * uAspect, uPointB.y);
    float d = distToSegment(p, a, b);
    float r = max(uRadius, 0.002);
    float splat = exp(-(d * d) / (r * r * 0.22));
    vec3 base = texture2D(uTarget, vUv).xyz;
    vec3 outCol = base + uColor * splat;
    if (uClampMax > 0.0) {
      outCol = clamp(outCol, vec3(0.0), vec3(uClampMax));
    } else {
      outCol = clamp(outCol, vec3(-500.0), vec3(500.0));
    }
    gl_FragColor = vec4(outCol, 1.0);
  }
`;

const CURL_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;

  void main() {
    float L = texture2D(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).y;
    float R = texture2D(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).y;
    float T = texture2D(uVelocity, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uVelocity, vUv - vec2(0.0, uTexelSize.y)).x;
    float vorticity = R - L - T + B;
    gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
  }
`;

const VORTICITY_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform sampler2D uCurl;
  uniform vec2 uTexelSize;
  uniform float uCurlStrength;
  uniform float uDt;

  void main() {
    float L = texture2D(uCurl, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uCurl, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uCurl, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uCurl, vUv - vec2(0.0, uTexelSize.y)).x;
    float C = texture2D(uCurl, vUv).x;

    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
    force /= length(force) + 0.0001;
    force *= uCurlStrength * C;
    force.y *= -1.0;

    vec2 vel = texture2D(uVelocity, vUv).xy;
    vel = clamp(vel + force * uDt, vec2(-500.0), vec2(500.0));
    gl_FragColor = vec4(vel, 0.0, 1.0);
  }
`;

const DIVERGENCE_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;

  void main() {
    vec2 uvL = vUv - vec2(uTexelSize.x, 0.0);
    vec2 uvR = vUv + vec2(uTexelSize.x, 0.0);
    vec2 uvT = vUv + vec2(0.0, uTexelSize.y);
    vec2 uvB = vUv - vec2(0.0, uTexelSize.y);

    float L = texture2D(uVelocity, uvL).x;
    float R = texture2D(uVelocity, uvR).x;
    float T = texture2D(uVelocity, uvT).y;
    float B = texture2D(uVelocity, uvB).y;
    vec2 C = texture2D(uVelocity, vUv).xy;

    if (uvL.x < 0.0) L = -C.x;
    if (uvR.x > 1.0) R = -C.x;
    if (uvT.y > 1.0) T = -C.y;
    if (uvB.y < 0.0) B = -C.y;

    float div = 0.5 * (R - L + T - B);
    gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
  }
`;

const CLEAR_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform float uValue;

  void main() {
    gl_FragColor = uValue * texture2D(uTexture, vUv);
  }
`;

const PRESSURE_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uPressure;
  uniform sampler2D uDivergence;
  uniform vec2 uTexelSize;

  void main() {
    float L = texture2D(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
    float divergence = texture2D(uDivergence, vUv).x;
    float pressure = (L + R + B + T - divergence) * 0.25;
    gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
  }
`;

const GRADIENT_SUBTRACT_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uPressure;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;

  void main() {
    float L = texture2D(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
    vec2 vel = texture2D(uVelocity, vUv).xy;
    vel -= vec2(R - L, T - B);
    gl_FragColor = vec4(clamp(vel, vec2(-500.0), vec2(500.0)), 0.0, 1.0);
  }
`;

const ADVECT_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform sampler2D uSource;
  uniform vec2 uTexelSize;
  uniform float uDt;
  uniform float uDissipation;

  void main() {
    vec2 coord = vUv - uDt * texture2D(uVelocity, vUv).xy * uTexelSize;
    gl_FragColor = texture2D(uSource, clamp(coord, vec2(0.0), vec2(1.0))) * uDissipation;
  }
`;

// Viewport-sized fluid density display mask (alpha = max(r, g, b))
const DISPLAY_MASK_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uDensity;

  void main() {
    vec3 c = texture2D(uDensity, vUv).rgb;
    float a = max(c.r, max(c.g, c.b));
    gl_FragColor = vec4(c, a);
  }
`;

// Exact AXON Section 7 particle simulation pass (ping-pong float render target)
const PARTICLE_SIM_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uPositions;
  uniform sampler2D uOrigins;
  uniform sampler2D uFluidVelocity;
  uniform sampler2D uFluidDensity;
  uniform float uTime;
  uniform float uHZ;
  uniform mat4 uModelMatrix;
  uniform mat4 uProjMatrix;
  uniform mat4 uNormalMatrix;

  // Analytic curl of three sine-sum potentials (Bridson-style), normalized
  vec3 curlNoise(vec3 p) {
    vec3 f1 = vec3(1.13, 1.37, 1.21);
    vec3 f2 = vec3(2.31, 1.97, 2.53);
    vec3 f3 = vec3(3.71, 4.13, 3.37);

    // Potentials: psiX(y,z), psiY(z,x), psiZ(x,y)
    float dPz_dy =
      f1.y * cos(p.y * f1.y + p.x * f1.x) +
      0.5 * f2.y * cos(p.y * f2.y - p.x * f2.x + 1.1) +
      0.25 * f3.y * cos(p.y * f3.y + p.x * f3.x + 2.3);
    float dPy_dz =
      f1.z * cos(p.z * f1.z + p.x * f1.x + 0.7) +
      0.5 * f2.z * cos(p.z * f2.z - p.x * f2.x + 1.9) +
      0.25 * f3.z * cos(p.z * f3.z + p.x * f3.x + 3.1);

    float dPx_dz =
      f1.z * cos(p.z * f1.z + p.y * f1.y + 1.4) +
      0.5 * f2.z * cos(p.z * f2.z - p.y * f2.y + 2.6) +
      0.25 * f3.z * cos(p.z * f3.z + p.y * f3.y + 0.4);
    float dPz_dx =
      f1.x * cos(p.y * f1.y + p.x * f1.x) -
      0.5 * f2.x * cos(p.y * f2.y - p.x * f2.x + 1.1) +
      0.25 * f3.x * cos(p.y * f3.y + p.x * f3.x + 2.3);

    float dPy_dx =
      f1.x * cos(p.z * f1.z + p.x * f1.x + 0.7) -
      0.5 * f2.x * cos(p.z * f2.z - p.x * f2.x + 1.9) +
      0.25 * f3.x * cos(p.z * f3.z + p.x * f3.x + 3.1);
    float dPx_dy =
      f1.y * cos(p.z * f1.z + p.y * f1.y + 1.4) -
      0.5 * f2.y * cos(p.z * f2.z - p.y * f2.y + 2.6) +
      0.25 * f3.y * cos(p.z * f3.z + p.y * f3.y + 0.4);

    vec3 c = vec3(dPz_dy - dPy_dz, dPx_dz - dPz_dx, dPy_dx - dPx_dy);
    float l = length(c);
    return l > 1e-5 ? c / l : vec3(0.0);
  }

  vec3 rotateByQuat(vec3 v, vec4 q) {
    vec3 t = 2.0 * cross(q.xyz, v);
    return v + q.w * t + cross(q.xyz, t);
  }

  // Sculpted organic hollow twisted ring (~0.7 units across)
  float sdfShape(vec3 pIn) {
    vec3 p = pIn;
    p.z = sqrt(p.z * p.z + 0.0215) - sqrt(0.012);
    p = rotateByQuat(p, vec4(0.5, 0.5, 0.5, 0.5));

    float lenP = length(p);
    if (lenP > 0.8) {
      return lenP - 0.7;
    }

    float ang = atan(p.y, p.x);
    vec3 q = p;
    q.z += 0.12 * sin(ang * 2.0 + 0.6) + 0.06 * cos(ang * 3.0 - 0.4);

    float majorR = 0.36 + 0.06 * sin(ang * 2.0 - 0.5) + 0.03 * cos(ang * 3.0 + 1.1);
    float minorR = 0.11 + 0.035 * sin(ang * 2.0 + 0.9) + 0.015 * cos(ang * 3.0 - 0.7);

    float dRing = length(vec2(length(q.xy) - majorR, q.z)) - minorR;

    // Softer sculpted lobe blended smoothly into the ring
    vec3 lobePos = q - vec3(0.22, -0.17, 0.04);
    float dLobe = length(lobePos * vec3(0.88, 1.12, 1.3)) - 0.165;

    float h = clamp(0.5 + 0.5 * (dLobe - dRing) / 0.15, 0.0, 1.0);
    float d = mix(dLobe, dRing, h) - 0.15 * h * (1.0 - h);

    d += 0.02 * sin(q.x * 7.0 + sin(q.y * 5.0)) * cos(q.z * 6.0);

    // Smoothly blend into outer sphere bound near 0.8 so central-difference normal has no seam
    float outerBlend = smoothstep(0.72, 0.8, lenP);
    return mix(d, lenP - 0.7, outerBlend);
  }

  vec3 sdfNormal(vec3 p) {
    const float e = 0.001;
    return vec3(
      sdfShape(p + vec3(e, 0.0, 0.0)) - sdfShape(p - vec3(e, 0.0, 0.0)),
      sdfShape(p + vec3(0.0, e, 0.0)) - sdfShape(p - vec3(0.0, e, 0.0)),
      sdfShape(p + vec3(0.0, 0.0, e)) - sdfShape(p - vec3(0.0, 0.0, e))
    ) / (2.0 * e);
  }

  void main() {
    vec3 pos = texture2D(uPositions, vUv).xyz;
    vec3 origin = texture2D(uOrigins, vUv).xyz;

    if (length(pos) > 0.7) {
      pos /= 2.0;
    }

    pos += curlNoise(pos * 0.1 + uTime * 0.05) * 1.0 * 0.0002 * uHZ;

    vec3 gradient = sdfNormal(pos);
    float sdf = sdfShape(pos);

    float pLen = length(pos);
    float gLen = length(gradient);
    if (pLen > 1e-5 && gLen > 1e-5) {
      pos += cross(pos / pLen, gradient / gLen) * 0.0005;
    }

    pos += -gradient * sdf * 0.5;
    pos += (origin - pos) * 0.0002 * uHZ;

    // Mouse fluid
    vec4 worldPos = uModelMatrix * vec4(pos, 1.0);
    vec4 clipPos = uProjMatrix * worldPos;
    if (clipPos.w > 0.0001) {
      vec2 screenUV = (clipPos.xy / clipPos.w) * 0.5 + 0.5;
      if (screenUV.x >= 0.0 && screenUV.x <= 1.0 && screenUV.y >= 0.0 && screenUV.y <= 1.0) {
        vec2 vel = texture2D(uFluidVelocity, screenUV).xy;
        float dens = texture2D(uFluidDensity, screenUV).r;
        vec3 flow = (uNormalMatrix * vec4(vel.x, vel.y, 0.0, 0.0)).xyz;
        pos += flow * 0.0001 * uHZ * 0.4 * dens;
      }
    }

    gl_FragColor = vec4(pos, 1.0);
  }
`;

// Exact AXON Section 7 point sprite shaders
const PARTICLE_VERT = /* glsl */ `
  attribute vec4 aRandom;

  uniform sampler2D uPositions;
  uniform float uDpr;

  varying vec4 vRandom;
  varying float vScale;

  void main() {
    vec3 pos = texture2D(uPositions, position.xy).xyz;
    pos *= mix(1.0, 1.5, pow(aRandom.y, 150.0));

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float distToCamera = length(mvPosition.xyz);

    vScale = smoothstep(3.0, 15.0, distToCamera) * mix(0.5, 1.0, aRandom.z);
    vRandom = aRandom;

    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = 0.04 * uDpr * 2.0 * vScale * (1000.0 / max(distToCamera, 0.1));
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uMatcap;
  uniform float uTime;

  varying vec4 vRandom;
  varying float vScale;

  vec3 blendSoftLight(vec3 base, vec3 blend) {
    return mix(
      2.0 * base * blend + base * base * (1.0 - 2.0 * blend),
      sqrt(max(base, vec3(0.0))) * (2.0 * blend - 1.0) + 2.0 * base * (1.0 - blend),
      step(0.5, blend)
    );
  }

  vec3 blendOverlay(vec3 base, vec3 blend) {
    return mix(
      2.0 * base * blend,
      1.0 - 2.0 * (1.0 - base) * (1.0 - blend),
      step(0.5, base)
    );
  }

  void main() {
    if (vScale < 0.1) discard;

    vec2 uv = gl_PointCoord - 0.5;
    if (length(uv) > 0.5) discard;

    vec3 col = vec3(mix(0.0, 0.2, vRandom.x));
    col = mix(col, vec3(0.6, 0.45, 1.0), pow(vRandom.z, 100.0));

    float sparkle = 0.5 + (0.4 + sin(uTime * 4.0 + vRandom.y * 20.0)) * pow(vRandom.z, 10.0) * 2.5;
    col *= sparkle;

    float angle = sin(uTime + vRandom.z * 20.0) * 0.5 + 1.0;
    float c = cos(angle);
    float s = sin(angle);
    vec2 rotUv = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y) + 0.5;
    vec3 matcap = texture2D(uMatcap, clamp(rotUv, 0.0, 1.0)).rgb;

    col = mix(col, blendSoftLight(col, matcap), 0.8);
    col = mix(col, blendOverlay(col, matcap), 0.2);

    gl_FragColor = vec4(col, 1.0);
  }
`;

// 64x64 soft grey spherical matcap
function createSoftMatcapTexture(): THREE.DataTexture {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const lightDir = new THREE.Vector3(-0.38, 0.52, 0.76).normalize();
  const rimDir = new THREE.Vector3(0.5, -0.45, 0.74).normalize();
  const n = new THREE.Vector3();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = ((x + 0.5) / size) * 2 - 1;
      const ny = 1 - ((y + 0.5) / size) * 2;
      const r2 = nx * nx + ny * ny;
      const idx = (y * size + x) * 4;

      if (r2 >= 1) {
        data[idx] = 48;
        data[idx + 1] = 48;
        data[idx + 2] = 48;
        data[idx + 3] = 255;
        continue;
      }

      const nz = Math.sqrt(Math.max(0, 1 - r2));
      n.set(nx, ny, nz);

      const diff = Math.max(0, n.dot(lightDir));
      const spec = Math.pow(Math.max(0, n.dot(lightDir)), 14) * 0.45;
      const rim = Math.pow(1 - nz, 2.2) * Math.max(0.25, n.dot(rimDir)) * 0.35;
      const val = Math.min(1, 0.22 + diff * 0.62 + spec + rim);
      const byte = Math.round(val * 255);

      data[idx] = byte;
      data[idx + 1] = byte;
      data[idx + 2] = byte;
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function clampMap(
  val: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  const t = Math.max(0, Math.min(1, (val - inMin) / (inMax - inMin)));
  return outMin + t * (outMax - outMin);
}

interface DoubleFBO {
  read: THREE.WebGLRenderTarget;
  write: THREE.WebGLRenderTarget;
  swap: () => void;
  dispose: () => void;
}

function createDoubleFBO(
  w: number,
  h: number,
  type: THREE.TextureDataType,
  filter: THREE.MagnificationTextureFilter,
): DoubleFBO {
  const opts: THREE.RenderTargetOptions = {
    type,
    format: THREE.RGBAFormat,
    minFilter: filter,
    magFilter: filter,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    depthBuffer: false,
    stencilBuffer: false,
  };
  let read = new THREE.WebGLRenderTarget(w, h, opts);
  let write = new THREE.WebGLRenderTarget(w, h, opts);
  return {
    get read() {
      return read;
    },
    get write() {
      return write;
    },
    swap() {
      const tmp = read;
      read = write;
      write = tmp;
    },
    dispose() {
      read.dispose();
      write.dispose();
    },
  };
}

export default function AxonParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Exact spec count: 262,144 on desktop (512x512), 16,384 on mobile (128x128)
    const isMobile = window.innerWidth <= 760;
    const texSize = isMobile ? 128 : 512;
    const count = texSize * texSize;

    let W = Math.max(1, window.innerWidth);
    let H = Math.max(1, window.innerHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    renderer.setClearColor(0x000000, 1);

    const gl = renderer.getContext();
    const hasFloatRT = Boolean(
      renderer.capabilities.isWebGL2 &&
        gl.getExtension("EXT_color_buffer_float"),
    );
    const simType = hasFloatRT ? THREE.FloatType : THREE.HalfFloatType;
    const fluidType = THREE.HalfFloatType;

    // Fullscreen quad for GPGPU & fluid passes
    const fsScene = new THREE.Scene();
    const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const fsGeo = new THREE.PlaneGeometry(2, 2);
    const fsMesh = new THREE.Mesh(fsGeo);
    fsMesh.frustumCulled = false;
    fsScene.add(fsMesh);

    // Classic GPU fluid targets (Section 8)
    const velocityFBO = createDoubleFBO(SIM_RES, SIM_RES, fluidType, THREE.LinearFilter);
    const densityFBO = createDoubleFBO(DYE_RES, DYE_RES, fluidType, THREE.LinearFilter);
    const pressureFBO = createDoubleFBO(SIM_RES, SIM_RES, fluidType, THREE.NearestFilter);
    const curlRT = new THREE.WebGLRenderTarget(SIM_RES, SIM_RES, {
      type: fluidType,
      format: THREE.RGBAFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    const divergenceRT = new THREE.WebGLRenderTarget(SIM_RES, SIM_RES, {
      type: fluidType,
      format: THREE.RGBAFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    // Viewport-sized fluid density display mask target (Section 8)
    const densityMaskRT = new THREE.WebGLRenderTarget(W, H, {
      type: THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });

    const simTexel = new THREE.Vector2(1 / SIM_RES, 1 / SIM_RES);

    const splatMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: SPLAT_FRAG,
      uniforms: {
        uTarget: { value: null },
        uAspect: { value: W / H },
        uPointA: { value: new THREE.Vector2() },
        uPointB: { value: new THREE.Vector2() },
        uColor: { value: new THREE.Vector3() },
        uRadius: { value: 0.05 },
        uClampMax: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });

    const curlMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: CURL_FRAG,
      uniforms: {
        uVelocity: { value: null },
        uTexelSize: { value: simTexel },
      },
      depthTest: false,
      depthWrite: false,
    });

    const vorticityMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: VORTICITY_FRAG,
      uniforms: {
        uVelocity: { value: null },
        uCurl: { value: null },
        uTexelSize: { value: simTexel },
        uCurlStrength: { value: CURL_STRENGTH },
        uDt: { value: FLUID_DT },
      },
      depthTest: false,
      depthWrite: false,
    });

    const divergenceMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: DIVERGENCE_FRAG,
      uniforms: {
        uVelocity: { value: null },
        uTexelSize: { value: simTexel },
      },
      depthTest: false,
      depthWrite: false,
    });

    const clearMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: CLEAR_FRAG,
      uniforms: {
        uTexture: { value: null },
        uValue: { value: PRESSURE_DISSIPATION },
      },
      depthTest: false,
      depthWrite: false,
    });

    const pressureMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: PRESSURE_FRAG,
      uniforms: {
        uPressure: { value: null },
        uDivergence: { value: null },
        uTexelSize: { value: simTexel },
      },
      depthTest: false,
      depthWrite: false,
    });

    const gradSubMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: GRADIENT_SUBTRACT_FRAG,
      uniforms: {
        uPressure: { value: null },
        uVelocity: { value: null },
        uTexelSize: { value: simTexel },
      },
      depthTest: false,
      depthWrite: false,
    });

    const advectMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: ADVECT_FRAG,
      uniforms: {
        uVelocity: { value: null },
        uSource: { value: null },
        uTexelSize: { value: simTexel },
        uDt: { value: FLUID_DT },
        uDissipation: { value: VELOCITY_DISSIPATION },
      },
      depthTest: false,
      depthWrite: false,
    });

    const displayMaskMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: DISPLAY_MASK_FRAG,
      uniforms: {
        uDensity: { value: null },
      },
      depthTest: false,
      depthWrite: false,
    });

    const runPass = (
      mat: THREE.ShaderMaterial,
      target: THREE.WebGLRenderTarget | null,
    ) => {
      fsMesh.material = mat;
      renderer.setRenderTarget(target);
      renderer.render(fsScene, fsCam);
    };

    // Initial random positions uniform in [-1, 1]^3
    const originData = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      originData[i * 4] = Math.random() * 2 - 1;
      originData[i * 4 + 1] = Math.random() * 2 - 1;
      originData[i * 4 + 2] = Math.random() * 2 - 1;
      originData[i * 4 + 3] = 1;
    }

    const originTex = new THREE.DataTexture(
      originData,
      texSize,
      texSize,
      THREE.RGBAFormat,
      THREE.FloatType,
    );
    originTex.minFilter = THREE.NearestFilter;
    originTex.magFilter = THREE.NearestFilter;
    originTex.needsUpdate = true;

    const posFBO = createDoubleFBO(texSize, texSize, simType, THREE.NearestFilter);

    const copyInitMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: `
        precision highp float;
        varying vec2 vUv;
        uniform sampler2D uSrc;
        void main() { gl_FragColor = texture2D(uSrc, vUv); }
      `,
      uniforms: { uSrc: { value: originTex } },
      depthTest: false,
      depthWrite: false,
    });
    runPass(copyInitMat, posFBO.read);
    runPass(copyInitMat, posFBO.write);
    copyInitMat.dispose();

    // Exact AXON scene & camera (Section 7)
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 1000);
    const baseCamPos = new THREE.Vector3(-1.17, 0, 6);
    camera.position.copy(baseCamPos);
    camera.lookAt(0, 0, 0);

    const group = new THREE.Group();
    group.position.set(0.343, 0.16, -1);
    group.rotation.set(
      THREE.MathUtils.degToRad(-28.4),
      THREE.MathUtils.degToRad(390),
      THREE.MathUtils.degToRad(4.92),
    );
    group.scale.set(5, 5, 6);
    scene.add(group);

    // Points geometry
    const ptGeo = new THREE.BufferGeometry();
    const uvCoords = new Float32Array(count * 3);
    const randAttr = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const ix = i % texSize;
      const iy = Math.floor(i / texSize);
      uvCoords[i * 3] = (ix + 0.5) / texSize;
      uvCoords[i * 3 + 1] = (iy + 0.5) / texSize;
      uvCoords[i * 3 + 2] = 0;

      randAttr[i * 4] = Math.random();
      randAttr[i * 4 + 1] = Math.random();
      randAttr[i * 4 + 2] = Math.random();
      randAttr[i * 4 + 3] = Math.random();
    }
    ptGeo.setAttribute("position", new THREE.BufferAttribute(uvCoords, 3));
    ptGeo.setAttribute("aRandom", new THREE.BufferAttribute(randAttr, 4));

    const matcapTex = createSoftMatcapTexture();
    const particleRenderMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      uniforms: {
        uPositions: { value: posFBO.read.texture },
        uMatcap: { value: matcapTex },
        uDpr: { value: dpr },
        uTime: { value: 0 },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
    });

    const points = new THREE.Points(ptGeo, particleRenderMat);
    points.frustumCulled = false;
    group.add(points);

    const projMat = new THREE.Matrix4();
    const targetCamPos = new THREE.Vector3().copy(baseCamPos);

    const particleSimMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: PARTICLE_SIM_FRAG,
      uniforms: {
        uPositions: { value: posFBO.read.texture },
        uOrigins: { value: originTex },
        uFluidVelocity: { value: velocityFBO.read.texture },
        uFluidDensity: { value: densityMaskRT.texture },
        uTime: { value: 0 },
        uHZ: { value: 1 },
        uModelMatrix: { value: group.matrixWorld },
        uProjMatrix: { value: projMat },
        uNormalMatrix: { value: camera.matrixWorld },
      },
      depthTest: false,
      depthWrite: false,
    });

    // Cursor & touch tracking
    const mouse = { x: W * 0.5, y: H * 0.5, moved: false };
    const prevMouse = { x: W * 0.5, y: H * 0.5 };
    let lastSplatTime = 0;

    const updatePointer = (cx: number, cy: number) => {
      mouse.x = cx;
      mouse.y = cy;
      mouse.moved = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
    };

    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      prevMouse.x = t.clientX;
      prevMouse.y = t.clientY;
      updatePointer(t.clientX, t.clientY);
    };

    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      updatePointer(t.clientX, t.clientY);
    };

    const onResize = () => {
      W = Math.max(1, window.innerWidth);
      H = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);
      densityMaskRT.setSize(W, H);
      particleRenderMat.uniforms.uDpr.value = dpr;
      splatMat.uniforms.uAspect.value = W / H;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let cancelled = false;
    const startTime = performance.now();
    let lastTime = startTime;

    const tick = (now: number) => {
      rafId = 0;
      if (cancelled || document.hidden) return;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;
      const hz = dt * 60;

      // 1. Gaze camera (exact Section 7)
      const nx = (mouse.x / W) * 2 - 1;
      const ny = (mouse.y / H) * 2 - 1;
      targetCamPos.set(
        baseCamPos.x + nx * -1.0,
        baseCamPos.y + ny * 2.0,
        baseCamPos.z,
      );
      camera.position.lerp(targetCamPos, 0.05);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      group.updateMatrixWorld();

      // 2. Fluid mouse splat (exact Section 8)
      const dx = mouse.x - prevMouse.x;
      const dy = mouse.y - prevMouse.y;
      const len = Math.hypot(dx, dy);

      if (mouse.moved && len > 0.01) {
        const splatRadius =
          clampMap(len, 0, 5, 0, 60) * (isMobile ? 0.8 : 0.6);
        const mult = clampMap(len, 0, 15, 0, 10);
        const radiusUv = splatRadius / 200;

        const stale = now - lastSplatTime > 50;
        const ax = (stale ? mouse.x : prevMouse.x) / W;
        const ay = 1 - (stale ? mouse.y : prevMouse.y) / H;
        const bx = mouse.x / W;
        const by = 1 - mouse.y / H;
        lastSplatTime = now;

        splatMat.uniforms.uPointA.value.set(ax, ay);
        splatMat.uniforms.uPointB.value.set(bx, by);
        splatMat.uniforms.uRadius.value = radiusUv;

        // Splat into velocity (dx * mult, -dy * mult, 1)
        splatMat.uniforms.uTarget.value = velocityFBO.read.texture;
        splatMat.uniforms.uColor.value.set(dx * mult, -dy * mult, 1);
        splatMat.uniforms.uClampMax.value = 0;
        runPass(splatMat, velocityFBO.write);
        velocityFBO.swap();

        // Splat white into density
        splatMat.uniforms.uTarget.value = densityFBO.read.texture;
        splatMat.uniforms.uColor.value.set(1, 1, 1);
        splatMat.uniforms.uClampMax.value = 1;
        runPass(splatMat, densityFBO.write);
        densityFBO.swap();
      }
      prevMouse.x = mouse.x;
      prevMouse.y = mouse.y;

      // 3. Fluid solver pipeline (curl → vorticity → divergence → pressure → gradSub → advect → display)
      curlMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      runPass(curlMat, curlRT);

      vorticityMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      vorticityMat.uniforms.uCurl.value = curlRT.texture;
      runPass(vorticityMat, velocityFBO.write);
      velocityFBO.swap();

      divergenceMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      runPass(divergenceMat, divergenceRT);

      clearMat.uniforms.uTexture.value = pressureFBO.read.texture;
      runPass(clearMat, pressureFBO.write);
      pressureFBO.swap();

      pressureMat.uniforms.uDivergence.value = divergenceRT.texture;
      for (let i = 0; i < PRESSURE_ITERATIONS; i++) {
        pressureMat.uniforms.uPressure.value = pressureFBO.read.texture;
        runPass(pressureMat, pressureFBO.write);
        pressureFBO.swap();
      }

      gradSubMat.uniforms.uPressure.value = pressureFBO.read.texture;
      gradSubMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      runPass(gradSubMat, velocityFBO.write);
      velocityFBO.swap();

      advectMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      advectMat.uniforms.uSource.value = velocityFBO.read.texture;
      advectMat.uniforms.uDissipation.value = VELOCITY_DISSIPATION;
      runPass(advectMat, velocityFBO.write);
      velocityFBO.swap();

      advectMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      advectMat.uniforms.uSource.value = densityFBO.read.texture;
      advectMat.uniforms.uDissipation.value = DENSITY_DISSIPATION;
      runPass(advectMat, densityFBO.write);
      densityFBO.swap();

      displayMaskMat.uniforms.uDensity.value = densityFBO.read.texture;
      runPass(displayMaskMat, densityMaskRT);

      // 4. Particle simulation pass
      projMat.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      );

      particleSimMat.uniforms.uPositions.value = posFBO.read.texture;
      particleSimMat.uniforms.uFluidVelocity.value = velocityFBO.read.texture;
      particleSimMat.uniforms.uFluidDensity.value = densityMaskRT.texture;
      particleSimMat.uniforms.uTime.value = elapsed;
      particleSimMat.uniforms.uHZ.value = hz;
      runPass(particleSimMat, posFBO.write);
      posFBO.swap();

      // 5. Render points
      particleRenderMat.uniforms.uPositions.value = posFBO.read.texture;
      particleRenderMat.uniforms.uTime.value = elapsed;

      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(scene, camera);

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (cancelled || rafId || document.hidden) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const onVis = () => {
      if (!document.hidden) startLoop();
    };
    document.addEventListener("visibilitychange", onVis);
    startLoop();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("resize", onResize);

      velocityFBO.dispose();
      densityFBO.dispose();
      pressureFBO.dispose();
      posFBO.dispose();
      curlRT.dispose();
      divergenceRT.dispose();
      densityMaskRT.dispose();

      splatMat.dispose();
      curlMat.dispose();
      vorticityMat.dispose();
      divergenceMat.dispose();
      clearMat.dispose();
      pressureMat.dispose();
      gradSubMat.dispose();
      advectMat.dispose();
      displayMaskMat.dispose();
      particleSimMat.dispose();
      particleRenderMat.dispose();

      fsGeo.dispose();
      ptGeo.dispose();
      originTex.dispose();
      matcapTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden pointer-events-none select-none">
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
