

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type MutableRefObject,
} from "react";
import "./gradient-carousel.css";

export type GradientCarouselTheme = "auto" | "light" | "dark";

export interface GradientCarouselProps {
  images?: string[];
  alts?: string[];
  videos?: string[];
  className?: string;
  maxRotationDegrees?: number;
  maxDepthPx?: number;
  minScale?: number;
  cardGap?: number;
  cardWidth?: number;
  cardRadius?: number;
  cardAspectRatio?: number;
  frictionFactor?: number;
  wheelSensitivity?: number;
  dragSensitivity?: number;
  snap?: boolean;
  backgroundBlur?: number;
  gradientSize?: number;
  gradientIntensity?: number;
  drift?: number;
  grain?: number;
  depthBlur?: number;
  shadow?: number;
  hoverTurn?: number;
  autoplay?: number;
  pauseOnHover?: boolean;
  enableKeyboard?: boolean;
  onCardChange?: (index: number) => void;
  onCardClick?: (index: number) => void;
  initialIndex?: number;
  theme?: GradientCarouselTheme;
  ariaLabel?: string;
}

type Vec3 = [number, number, number];

interface Palette {
  primary: Vec3;
  secondary: Vec3;
}

interface Settings {
  images: string[];
  maxRotationDegrees: number;
  maxDepthPx: number;
  minScale: number;
  cardGap: number;
  cardWidth: number;
  cardRadius: number;
  cardAspectRatio: number;
  frictionFactor: number;
  wheelSensitivity: number;
  dragSensitivity: number;
  snap: boolean;
  backgroundBlur: number;
  gradientSize: number;
  gradientIntensity: number;
  drift: number;
  grain: number;
  depthBlur: number;
  shadow: number;
  hoverTurn: number;
  autoplay: number;
  pauseOnHover: boolean;
  enableKeyboard: boolean;
  initialIndex: number;
  theme: GradientCarouselTheme;
  reduced: boolean;
}

interface Events {
  change: (index: number) => void;
  select: (index: number) => void;
  copies: (copies: number) => void;
}

interface Controller {
  sync: () => void;
  destroy: () => void;
}

interface Glow {
  draw: (blobA: number[], blobB: number[], colorA: Vec3, colorB: Vec3, feather: number, grain: number) => void;
  resize: (width: number, height: number) => void;
  destroy: () => void;
}

interface Motion {
  start: number;
  from: number;
  speed: number;
  goal: number;
  omega: number;
  tau: number;
  decay: boolean;
}

const DEFAULT_IMAGES = [
  "https://static.reactbits.dev/demo-media/architecture-drum.webp",
  "https://static.reactbits.dev/demo-media/architecture-spires.webp",
  "https://static.reactbits.dev/demo-media/architecture-vault.webp",
  "https://static.reactbits.dev/demo-media/architecture-lattice.webp",
  "https://static.reactbits.dev/demo-media/architecture-balconies.webp",
  "https://static.reactbits.dev/demo-media/architecture-courtyard.webp",
  "https://static.reactbits.dev/demo-media/architecture-stair.webp",
  "https://static.reactbits.dev/demo-media/architecture-ribbons.webp",
];

const PERSPECTIVE = 1800;
const DRAG_SMOOTHING = 0.014;
const WHEEL_SMOOTHING = 0.075;
const WHEEL_IDLE = 150;
const MAX_SPEED = 6000;
const SNAP_SPRING = 11;
const HOVER_TIME = 0.16;
const COLOR_TIME = 0.14;
const SOFT_EDGE = 0.06;
const SOFT_NORM = Math.sqrt(1 + SOFT_EDGE * SOFT_EDGE) - SOFT_EDGE;

const VERTEX_SHADER = `#version 300 es
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec4 uBlobA;
uniform vec4 uBlobB;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uFeather;
uniform float uGrain;
out vec4 outColor;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float lobe(vec2 p, vec4 blob) {
  float d = length(p - blob.xy) / blob.z;
  float q = clamp(1.0 - d * d, 0.0, 1.0);
  return blob.w * q * sqrt(q);
}

void main() {
  vec2 p = gl_FragCoord.xy;
  vec2 q = abs(p / uRes * 2.0 - 1.0);
  float r = pow(q.x * q.x * q.x + q.y * q.y * q.y, 1.0 / 3.0);
  float fade = pow(clamp(1.0 - pow(r, uFeather), 0.0, 1.0), 1.5);
  float a = lobe(p, uBlobA) * fade;
  float b = lobe(p, uBlobB) * fade;
  float alpha = b + a * (1.0 - b);
  vec3 tint = alpha > 0.0001 ? (uColorB * b + uColorA * a * (1.0 - b)) / alpha : uColorA;
  float grain = (hash(p) - 0.5) * uGrain;
  float dither = (hash(p + 19.19) + hash(p + 47.77) - 1.0) / 255.0;
  float shown = clamp(alpha * (1.0 + grain) + dither * step(0.002, alpha), 0.0, 1.0);
  outColor = vec4(tint * shown, shown);
}
`;

const subscribeToMotion = (notify: () => void) => {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};

const readMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const wrap = (value: number, size: number) => ((value % size) + size) % size;

const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

const toLinear = (channel: number) => {
  const v = channel / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

const toGamma = (v: number) =>
  clamp(v <= 0.0031308 ? v * 12.92 : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055, 0, 1);

const toOklab = ([r, g, b]: Vec3): Vec3 => {
  const lr = toLinear(r);
  const lg = toLinear(g);
  const lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

const fromOklab = ([lightness, a, b]: Vec3): Vec3 => {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    toGamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    toGamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    toGamma(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
};

const mixLab = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const rgbToHsl = (r: number, g: number, b: number): Vec3 => {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === rn ? (gn - bn) / d + (gn < bn ? 6 : 0) : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
  return [h * 60, s, l];
};

const hslToRgb = (h: number, s: number, l: number): Vec3 => {
  const hue = wrap(h, 360) / 360;
  if (s === 0) return [l * 255, l * 255, l * 255];
  const channel = (p: number, q: number, t: number) => {
    const u = wrap(t, 1);
    if (u < 1 / 6) return p + (q - p) * 6 * u;
    if (u < 1 / 2) return q;
    if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [channel(p, q, hue + 1 / 3) * 255, channel(p, q, hue) * 255, channel(p, q, hue - 1 / 3) * 255];
};

const fallbackPalette = (index: number): Palette => {
  const h = (index * 37 + 200) % 360;
  return { primary: toOklab(hslToRgb(h, 0.62, 0.5)), secondary: toOklab(hslToRgb(h + 24, 0.62, 0.72)) };
};

const extractPalette = (image: HTMLImageElement, index: number): Palette => {
  try {
    const size = 48;
    const aspect = image.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : 1;
    const w = aspect >= 1 ? size : Math.max(16, Math.round(size * aspect));
    const h = aspect >= 1 ? Math.max(16, Math.round(size / aspect)) : size;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return fallbackPalette(index);
    context.drawImage(image, 0, 0, w, h);
    const data = context.getImageData(0, 0, w, h).data;
    const hueBins = 36;
    const satBins = 5;
    const bins = hueBins * satBins;
    const weight = new Float32Array(bins);
    const red = new Float32Array(bins);
    const green = new Float32Array(bins);
    const blue = new Float32Array(bins);
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3] / 255;
      if (alpha < 0.05) continue;
      const [hue, sat, light] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
      if (light < 0.1 || light > 0.92 || sat < 0.08) continue;
      const amount = alpha * sat * sat * (1 - Math.abs(light - 0.5) * 0.6);
      const bin = clamp(Math.floor((hue / 360) * hueBins), 0, hueBins - 1) * satBins + clamp(Math.floor(sat * satBins), 0, satBins - 1);
      weight[bin] += amount;
      red[bin] += data[i] * amount;
      green[bin] += data[i + 1] * amount;
      blue[bin] += data[i + 2] * amount;
    }
    let first = -1;
    for (let i = 0; i < bins; i++) if (weight[i] > 0 && (first < 0 || weight[i] > weight[first])) first = i;
    if (first < 0) return fallbackPalette(index);
    const firstHue = Math.floor(first / satBins) * (360 / hueBins);
    let second = -1;
    for (let i = 0; i < bins; i++) {
      if (weight[i] <= 0) continue;
      const gap = Math.abs(Math.floor(i / satBins) * (360 / hueBins) - firstHue);
      if (Math.min(gap, 360 - gap) >= 25 && (second < 0 || weight[i] > weight[second])) second = i;
    }
    const average = (bin: number) => rgbToHsl(red[bin] / weight[bin], green[bin] / weight[bin], blue[bin] / weight[bin]);
    const [h1, s1] = average(first);
    const sat1 = clamp(s1 * 1.15, 0.45, 1);
    const primary = hslToRgb(h1, sat1, 0.5);
    let secondary: Vec3;
    if (second >= 0 && weight[second] >= weight[first] * 0.6) {
      const [h2, s2] = average(second);
      secondary = hslToRgb(h2, clamp(s2 * 1.05, 0.45, 1), 0.72);
    } else {
      secondary = hslToRgb(h1, sat1, 0.72);
    }
    return { primary: toOklab(primary), secondary: toOklab(secondary) };
  } catch {
    return fallbackPalette(index);
  }
};

const compile = (gl: WebGL2RenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
};

const createGlow = (canvas: HTMLCanvasElement): Glow | null => {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = vertex && fragment ? gl.createProgram() : null;
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const names = ["uRes", "uBlobA", "uBlobB", "uColorA", "uColorB", "uFeather", "uGrain"] as const;
  const uniform = Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)])) as Record<
    (typeof names)[number],
    WebGLUniformLocation | null
  >;
  const vao = gl.createVertexArray();
  return {
    draw: (blobA, blobB, colorA, colorB, feather, grain) => {
      if (gl.isContextLost()) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform2f(uniform.uRes, canvas.width, canvas.height);
      gl.uniform4f(uniform.uBlobA, blobA[0], blobA[1], blobA[2], blobA[3]);
      gl.uniform4f(uniform.uBlobB, blobB[0], blobB[1], blobB[2], blobB[3]);
      gl.uniform3f(uniform.uColorA, colorA[0], colorA[1], colorA[2]);
      gl.uniform3f(uniform.uColorB, colorB[0], colorB[1], colorB[2]);
      gl.uniform1f(uniform.uFeather, clamp(feather, 1.5, 9));
      gl.uniform1f(uniform.uGrain, grain);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    resize: (width, height) => {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    },
    destroy: () => {
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    },
  };
};

const parseRgb = (value: string): Vec3 | null => {
  const match = value.match(/[\d.]+/g);
  if (!match || match.length < 3) return null;
  return [Number(match[0]) / 255, Number(match[1]) / 255, Number(match[2]) / 255];
};

function createController(
  root: HTMLDivElement,
  canvas: HTMLCanvasElement,
  settingsRef: MutableRefObject<Settings>,
  events: Events,
): Controller {
  const doc = root.ownerDocument;
  const win = doc.defaultView ?? window;
  let glow = createGlow(canvas);
  let cards: HTMLElement[] = [];
  let filters: string[] = [];
  let hidden: boolean[] = [];
  let hovers: number[] = [];
  let sources: string[] = [];
  let count = 0;
  let copies = 1;
  let width = 0;
  let height = 0;
  let cardW = 300;
  let stride = 328;
  let magnify = 1;
  let pos = 0;
  let target = 0;
  let speed = 0;
  let mode: "idle" | "drag" | "wheel" | "motion" = "idle";
  let motion: Motion = { start: 0, from: 0, speed: 0, goal: 0, omega: SNAP_SPRING, tau: 0.2, decay: false };
  let raf = 0;
  let last = 0;
  let destroyed = false;
  let visible = true;
  let ratio = 0;
  let dark = true;
  let centered = -1;
  let reported = -1;
  let hovered = -1;
  let hovering = false;
  let pointerId = -1;
  let pressX = 0;
  let pressY = 0;
  let originX = 0;
  let originPos = 0;
  let dragging = false;
  let caught = false;
  let history: [number, number][] = [];
  let wheelTimer = 0;
  let wheelOrigin = 0;
  let autoplayTimer = 0;
  let autoplayDelay = 0;
  let drift = 0;
  let glowAt = 0;
  let layoutDirty = true;
  let glowDirty = true;
  const palettes = new Map<string, Palette>();
  const loading = new Set<string>();
  const color = { a: [0, 0, 0] as Vec3, b: [0, 0, 0] as Vec3, weight: 0, ready: false };

  const now = () => win.performance.now();

  const frictionTau = () => {
    const factor = clamp(settingsRef.current.frictionFactor, 0.5, 0.995);
    return -1 / (60 * Math.log(factor));
  };

  const readTheme = () => {
    const settings = settingsRef.current;
    if (settings.theme === "auto") {
      const rgb = parseRgb(win.getComputedStyle(root).color);
      dark = rgb ? 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2] > 0.5 : true;
    } else {
      dark = settings.theme === "dark";
    }
    const strength = clamp(settings.shadow, 0, 2);
    const shadow =
      strength <= 0
        ? "none"
        : dark
          ? `0 1px 2px rgba(0,0,0,${(0.5 * strength).toFixed(3)}), 0 26px 52px -18px rgba(0,0,0,${(0.78 * strength).toFixed(3)})`
          : `0 1px 2px rgba(15,23,42,${(0.08 * strength).toFixed(3)}), 0 22px 44px -18px rgba(15,23,42,${(0.32 * strength).toFixed(3)})`;
    root.style.setProperty("--gc-shadow", shadow);
    root.style.setProperty("--gc-placeholder", dark ? "#1B1B1C" : "#ECECEE");
    root.style.setProperty("--gc-edge", dark ? "rgba(255,255,255,0.08)" : "rgba(10,10,10,0.07)");
    root.style.setProperty("--gc-ring", dark ? "#FAFAFA" : "#0A0A0A");
    glowDirty = true;
  };

  const loadPalettes = () => {
    sources.forEach((src, index) => {
      if (palettes.has(src) || loading.has(src)) return;
      loading.add(src);
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.decoding = "async";
      const done = (ok: boolean) => {
        loading.delete(src);
        if (destroyed) return;
        palettes.set(src, ok ? extractPalette(image, index) : fallbackPalette(index));
        glowDirty = true;
        wake();
      };
      image.onload = () => done(true);
      image.onerror = () => done(false);
      image.src = src;
    });
  };

  const collect = () => {
    cards = Array.from(root.querySelectorAll<HTMLElement>("[data-gc-card]"));
    filters = cards.map(() => "");
    hidden = cards.map(() => false);
    hovers = cards.map((_, index) => hovers[index] ?? 0);
    cards.forEach((card) => {
      card.style.filter = "";
      card.style.visibility = "";
      const image = card.querySelector<HTMLImageElement>("img");
      if (image?.complete && image.naturalWidth > 0) card.setAttribute("data-loaded", "");
    });
    centered = -1;
    layoutDirty = true;
  };

  const measure = () => {
    const settings = settingsRef.current;
    const previous = stride;
    width = root.clientWidth;
    height = root.clientHeight;
    const aspect = clamp(settings.cardAspectRatio, 0.25, 4);
    cardW = Math.max(60, Math.min(settings.cardWidth, width * 0.72, height * 0.74 * aspect));
    const depth = clamp(settings.maxDepthPx, 0, PERSPECTIVE * 0.6);
    magnify = (clamp(settings.minScale, 0.3, 1.5) + 0.1) * (PERSPECTIVE / (PERSPECTIVE - depth));
    stride = Math.max(40, cardW + settings.cardGap);
    if (previous !== stride && previous > 0) {
      pos = (pos / previous) * stride;
      target = (target / previous) * stride;
      if (mode === "motion") {
        const scale = stride / previous;
        motion = { ...motion, from: motion.from * scale, goal: motion.goal * scale, speed: motion.speed * scale };
      }
    }
    root.style.setProperty("--gc-w", `${(cardW * magnify).toFixed(2)}px`);
    root.style.setProperty("--gc-h", `${((cardW / aspect) * magnify).toFixed(2)}px`);
    root.style.setProperty("--gc-r", `${(Math.max(0, settings.cardRadius) * (magnify / (clamp(settings.minScale, 0.3, 1.5) + 0.1))).toFixed(2)}px`);
    const needed = count > 0 ? Math.max(1, Math.ceil((width + cardW * magnify * 2 + stride * 2) / (count * stride))) : 1;
    if (needed !== copies) {
      copies = needed;
      events.copies(needed);
    }
    const dpr = Math.min(win.devicePixelRatio || 1, 2);
    glow?.resize(Math.max(1, Math.round(width * dpr)), Math.max(1, Math.round(height * dpr)));
    layoutDirty = true;
    glowDirty = true;
  };

  const total = () => cards.length;

  const centerIndex = () => {
    const n = total();
    return n ? wrap(Math.round(pos / stride), n) : -1;
  };

  const sample = (time: number): [number, number] => {
    const t = Math.max(0, (time - motion.start) / 1000);
    if (motion.decay) {
      const fade = Math.exp(-t / motion.tau);
      return [motion.from + motion.speed * motion.tau * (1 - fade), motion.speed * fade];
    }
    const w = motion.omega;
    const a = motion.from - motion.goal;
    const b = motion.speed + w * a;
    const fade = Math.exp(-w * t);
    return [motion.goal + (a + b * t) * fade, (b - w * (a + b * t)) * fade];
  };

  const springTo = (goal: number, velocity: number, thrown = false) => {
    const settings = settingsRef.current;
    const distance = goal - pos;
    let omega = SNAP_SPRING;
    if (Math.abs(distance) > 0.5 && velocity !== 0 && Math.sign(distance) === Math.sign(velocity)) {
      const rate = Math.abs(velocity / distance);
      const floor = SNAP_SPRING * clamp(1 - Math.abs(velocity) / 1500, 0, 1);
      omega = thrown ? clamp(SNAP_SPRING, rate, Math.max(rate * 2, floor)) : Math.max(SNAP_SPRING, rate);
    }
    if (settings.reduced) {
      pos = target = goal;
      mode = "idle";
      layoutDirty = true;
      glowDirty = true;
      wake();
      settle();
      return;
    }
    motion = { start: Number.NaN, from: pos, speed: velocity, goal, omega, tau: 0, decay: false };
    mode = "motion";
    wake();
  };

  const coast = (velocity: number) => {
    const settings = settingsRef.current;
    const tau = frictionTau();
    if (settings.snap) {
      springTo(Math.round((pos + velocity * tau) / stride) * stride, velocity, true);
      return;
    }
    if (settings.reduced || Math.abs(velocity) < 4) {
      mode = "idle";
      settle();
      return;
    }
    motion = { start: Number.NaN, from: pos, speed: velocity, goal: pos + velocity * tau, omega: 0, tau, decay: true };
    mode = "motion";
    wake();
  };

  const currentSpeed = () => (mode === "motion" ? speed : mode === "wheel" ? (target - pos) / WHEEL_SMOOTHING : 0);

  const goToCard = (index: number) => {
    const n = total();
    if (!n) return;
    const k = index + n * Math.round((pos / stride - index) / n);
    stopAutoplay();
    springTo(k * stride, currentSpeed());
  };

  const step = (direction: number) => {
    const from = (mode === "motion" && !motion.decay ? motion.goal : mode === "wheel" ? target : pos) / stride;
    const index = direction > 0 ? Math.floor(from + 0.001) + 1 : Math.ceil(from - 0.001) - 1;
    const velocity = currentSpeed();
    win.clearTimeout(wheelTimer);
    springTo(index * stride, velocity);
  };

  const stopAutoplay = () => {
    win.clearTimeout(autoplayTimer);
    autoplayTimer = 0;
  };

  const scheduleAutoplay = () => {
    stopAutoplay();
    const settings = settingsRef.current;
    autoplayDelay = settings.reduced ? 0 : settings.autoplay;
    if (autoplayDelay <= 0 || destroyed) return;
    autoplayTimer = win.setTimeout(() => {
      autoplayTimer = 0;
      const current = settingsRef.current;
      const paused = (current.pauseOnHover && hovering) || mode === "drag" || mode === "wheel" || pointerId !== -1 || !visible || doc.hidden;
      if (paused) {
        scheduleAutoplay();
        return;
      }
      step(1);
    }, settings.autoplay * 1000);
  };

  const settle = () => {
    scheduleAutoplay();
  };

  const updateCursor = () => {
    if (dragging) root.style.cursor = "grabbing";
    else if (hovered >= 0 && hovered !== centered && mode === "idle") root.style.cursor = "pointer";
    else root.style.cursor = "";
  };

  const renderCards = () => {
    const settings = settingsRef.current;
    const n = total();
    if (!n) return;
    const track = n * stride;
    const half = Math.max(width / 2, 1);
    const reach = half + cardW * magnify + 24;
    const turnAmount = clamp(settings.hoverTurn, 0, 1);
    for (let j = 0; j < n; j++) {
      const card = cards[j];
      const rel = wrap(j * stride - pos + track / 2, track) - track / 2;
      if (Math.abs(rel) > reach) {
        if (!hidden[j]) {
          card.style.visibility = "hidden";
          hidden[j] = true;
        }
        continue;
      }
      if (hidden[j]) {
        card.style.visibility = "";
        hidden[j] = false;
      }
      const norm = rel / half;
      const soft = norm / Math.pow(1 + norm ** 4, 0.25);
      const away = (Math.sqrt(soft * soft + SOFT_EDGE * SOFT_EDGE) - SOFT_EDGE) / SOFT_NORM;
      const near = Math.max(0, 1 - away);
      const rotate = -soft * settings.maxRotationDegrees * (1 - turnAmount * hovers[j]);
      const depth = near * settings.maxDepthPx;
      const scale = (settings.minScale + near * 0.1) / magnify;
      card.style.transform = `translate3d(${rel.toFixed(2)}px,0,${depth.toFixed(2)}px) rotateY(${rotate.toFixed(3)}deg) scale(${scale.toFixed(4)})`;
      const reachCards = Math.abs(rel) / stride;
      const blur = settings.depthBlur > 0 ? settings.depthBlur * Math.pow(clamp(reachCards - 1.15, 0, 1), 1.1) : 0;
      const filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : "";
      if (filters[j] !== filter) {
        card.style.filter = filter;
        filters[j] = filter;
      }
    }
    const center = centerIndex();
    if (center !== centered) {
      if (centered >= 0 && cards[centered]) cards[centered].removeAttribute("data-active");
      cards[center]?.setAttribute("data-active", "");
      centered = center;
      updateCursor();
    }
    const logical = count ? center % count : -1;
    if (logical !== reported && logical >= 0) {
      reported = logical;
      events.change(logical);
    }
  };

  const glowTargets = (): { a: Vec3; b: Vec3; weight: number } | null => {
    if (!count) return null;
    const f = pos / stride;
    const base = Math.floor(f);
    const t = smooth(0.12, 0.88, f - base);
    const first = palettes.get(sources[wrap(base, count)]);
    const second = palettes.get(sources[wrap(base + 1, count)]);
    if (!first && !second) return null;
    const from = first ?? second!;
    const to = second ?? first!;
    const weight = (first ? 1 - t : 0) + (second ? t : 0);
    return { a: mixLab(from.primary, to.primary, t), b: mixLab(from.secondary, to.secondary, t), weight };
  };

  const updateColor = (dt: number) => {
    const goal = glowTargets();
    if (!goal) return false;
    const settings = settingsRef.current;
    if (!color.ready || settings.reduced) {
      color.a = goal.a;
      color.b = goal.b;
      color.weight = settings.reduced ? goal.weight : color.ready ? goal.weight : 0;
      color.ready = true;
      if (!settings.reduced && goal.weight > 0) return true;
      return false;
    }
    const keep = Math.exp(-dt / COLOR_TIME);
    const fadeKeep = Math.exp(-dt / 0.45);
    let busy = false;
    for (let i = 0; i < 3; i++) {
      const da = goal.a[i] - color.a[i];
      const db = goal.b[i] - color.b[i];
      color.a[i] = goal.a[i] - da * keep;
      color.b[i] = goal.b[i] - db * keep;
      if (Math.abs(da) > 0.0004 || Math.abs(db) > 0.0004) busy = true;
    }
    const dw = goal.weight - color.weight;
    color.weight = goal.weight - dw * fadeKeep;
    if (Math.abs(dw) > 0.002) busy = true;
    else color.weight = goal.weight;
    return busy;
  };

  const warmth = (lab: Vec3) => {
    const hue = (Math.atan2(lab[2], lab[1]) * 180) / Math.PI;
    const chroma = Math.hypot(lab[1], lab[2]);
    return smooth(-45, -10, hue) * (1 - smooth(95, 130, hue)) * smooth(0.02, 0.06, chroma);
  };

  const tone = (lab: Vec3, lift: number): Vec3 => {
    if (dark) return fromOklab(lab);
    const warm = warmth(lab);
    const chroma = 1.12 * (1 - 0.32 * warm);
    const lightness = lab[0] * (1 - lift * (1 - warm)) + (1 - lab[0]) * 0.12 * warm;
    return fromOklab([clamp(lightness, 0, 1), lab[1] * chroma, lab[2] * chroma]);
  };

  const strength = (lab: Vec3) => (dark ? 1 : 1 - 0.3 * warmth(lab));

  const drawGlow = () => {
    const settings = settingsRef.current;
    const min = Math.min(width, height);
    const size = clamp(settings.gradientSize, 0.05, 2);
    const theta = drift * 0.2;
    const amplitude = min * 0.2 * size;
    const amplitudeB = amplitude * 0.75;
    const softness = Math.max(0, settings.backgroundBlur);
    const radius = min * size + softness * 1.5;
    const intensity = clamp(settings.gradientIntensity, 0, 1) * color.weight;
    const ax = width / 2 + Math.cos(theta) * amplitude;
    const ay = height / 2 + Math.sin(theta * 0.8) * amplitude * 0.4;
    const bx = width / 2 + Math.cos(-theta * 0.9 + 1.2) * amplitudeB;
    const by = height / 2 + Math.sin(-theta * 0.7 + 0.7) * amplitudeB * 0.5;
    const colorA = tone(color.a, 0.06);
    const colorB = tone(color.b, 0.1);
    if (glow) {
      const dpr = canvas.width / Math.max(width, 1);
      const feather = 7 - softness / 12;
      glow.draw(
        [ax * dpr, (height - ay) * dpr, radius * dpr, intensity * strength(color.a)],
        [bx * dpr, (height - by) * dpr, radius * 0.9 * dpr, intensity * 0.85 * strength(color.b)],
        colorA,
        colorB,
        feather,
        clamp(settings.grain, 0, 1) * 0.22,
      );
      return;
    }
    const css = (rgb: Vec3, alpha: number) =>
      `rgba(${Math.round(rgb[0] * 255)},${Math.round(rgb[1] * 255)},${Math.round(rgb[2] * 255)},${alpha.toFixed(3)})`;
    canvas.style.background = `radial-gradient(closest-side at ${((bx / Math.max(width, 1)) * 100).toFixed(1)}% ${((by / Math.max(height, 1)) * 100).toFixed(1)}%, ${css(colorB, intensity * 0.85)}, ${css(colorB, intensity * 0.35)} 60%, transparent), radial-gradient(closest-side at ${((ax / Math.max(width, 1)) * 100).toFixed(1)}% ${((ay / Math.max(height, 1)) * 100).toFixed(1)}%, ${css(colorA, intensity)}, ${css(colorA, intensity * 0.45)} 60%, transparent)`;
  };

  const frame = (time: number) => {
    raf = 0;
    if (destroyed || !visible) {
      last = 0;
      return;
    }
    const dt = last ? Math.min((time - last) / 1000, 1 / 20) : 1 / 60;
    last = time;
    const settings = settingsRef.current;
    const before = pos;
    let busy = false;
    if (mode === "drag") {
      const ease = settings.reduced ? 1 : 1 - Math.exp(-dt / DRAG_SMOOTHING);
      pos += (target - pos) * ease;
      if (Math.abs(target - pos) < 0.01) pos = target;
      else busy = true;
    } else if (mode === "wheel") {
      const ease = settings.reduced ? 1 : 1 - Math.exp(-dt / WHEEL_SMOOTHING);
      pos += (target - pos) * ease;
      if (Math.abs(target - pos) < 0.01) pos = target;
      else busy = true;
    } else if (mode === "motion") {
      if (Number.isNaN(motion.start)) motion.start = time - dt * 1000;
      const [p, v] = sample(time);
      pos = p;
      speed = v;
      const done = motion.decay
        ? Math.abs(v) < 2
        : Math.abs(p - motion.goal) < 0.05 && Math.abs(v) < 2;
      if (done) {
        if (!motion.decay) pos = motion.goal;
        speed = 0;
        mode = "idle";
        settle();
      } else {
        busy = true;
      }
    }
    if (pos !== before) layoutDirty = true;
    let hoverBusy = false;
    for (let j = 0; j < hovers.length; j++) {
      const goal = j === hovered && j !== centered && mode === "idle" && !settings.reduced ? 1 : 0;
      if (hovers[j] === goal) continue;
      hovers[j] = goal + (hovers[j] - goal) * Math.exp(-dt / HOVER_TIME);
      if (Math.abs(hovers[j] - goal) < 0.002) hovers[j] = goal;
      else hoverBusy = true;
      layoutDirty = true;
    }
    if (layoutDirty) {
      renderCards();
      layoutDirty = false;
    }
    const colorBusy = updateColor(dt);
    const drifting = settings.drift > 0 && !settings.reduced;
    if (drifting) drift += dt * settings.drift;
    const moving = busy || hoverBusy || colorBusy;
    if (glowDirty || moving || pos !== before || (drifting && time - glowAt >= 32)) {
      drawGlow();
      glowAt = time;
      glowDirty = false;
    }
    if (moving || drifting) wake();
    else last = 0;
  };

  const wake = () => {
    if (!raf && !destroyed && visible) raf = win.requestAnimationFrame(frame);
  };

  const velocity = (time: number) => {
    const recent = history.filter((entry) => time - entry[0] <= 100);
    if (recent.length < 2 || time - recent[recent.length - 1][0] > 80) return 0;
    const first = recent[0];
    const final = recent[recent.length - 1];
    const span = Math.max((final[0] - first[0]) / 1000, 0.012);
    return clamp((final[1] - first[1]) / span, -MAX_SPEED, MAX_SPEED);
  };

  const cardFrom = (node: EventTarget | null) => {
    const element = node instanceof win.Element ? node.closest<HTMLElement>("[data-gc-card]") : null;
    return element ? cards.indexOf(element) : -1;
  };

  const onDown = (event: PointerEvent) => {
    if (pointerId !== -1 || (event.pointerType === "mouse" && event.button !== 0)) return;
    pointerId = event.pointerId;
    pressX = event.clientX;
    pressY = event.clientY;
    dragging = false;
    caught = false;
    stopAutoplay();
    if (mode === "motion" || mode === "wheel") {
      const moving = Math.abs(currentSpeed()) > 30;
      win.clearTimeout(wheelTimer);
      caught = moving;
      target = pos;
      speed = 0;
      mode = "drag";
      layoutDirty = true;
    }
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) {
      if (event.pointerType === "touch") return;
      const index = cardFrom(event.target);
      if (index !== hovered) {
        hovered = index;
        updateCursor();
        wake();
      }
      return;
    }
    if (!dragging) {
      const threshold = event.pointerType === "mouse" ? 3 : 6;
      if (Math.hypot(event.clientX - pressX, event.clientY - pressY) < threshold) return;
      dragging = true;
      hovered = -1;
      mode = "drag";
      originX = event.clientX;
      originPos = pos;
      target = pos;
      history = [];
      root.setAttribute("data-dragging", "");
      updateCursor();
      try {
        root.setPointerCapture(pointerId);
      } catch {}
    }
    const settings = settingsRef.current;
    target = originPos - (event.clientX - originX) * settings.dragSensitivity;
    history.push([now(), target]);
    if (history.length > 24) history.shift();
    wake();
  };

  const release = (event: PointerEvent, cancelled: boolean) => {
    if (event.pointerId !== pointerId) return;
    pointerId = -1;
    const settings = settingsRef.current;
    if (dragging) {
      dragging = false;
      root.removeAttribute("data-dragging");
      if (root.hasPointerCapture(event.pointerId)) root.releasePointerCapture(event.pointerId);
      const v = cancelled || settings.reduced ? 0 : velocity(now());
      coast(v);
      if (event.pointerType !== "touch") hovered = cardFrom(doc.elementFromPoint(event.clientX, event.clientY));
      updateCursor();
      return;
    }
    const held = caught;
    caught = false;
    if (mode === "drag") coast(0);
    if (cancelled || held) return;
    const index = cardFrom(event.target);
    if (index < 0) {
      if (mode === "idle") scheduleAutoplay();
      return;
    }
    if (index === centered) {
      events.select(index % Math.max(count, 1));
      scheduleAutoplay();
      return;
    }
    events.select(index % Math.max(count, 1));
    goToCard(index);
  };

  const onUp = (event: PointerEvent) => release(event, false);
  const onCancel = (event: PointerEvent) => release(event, true);
  const onLost = (event: PointerEvent) => {
    if (event.target === root && event.pointerId === pointerId) release(event, true);
  };

  const onEnter = (event: PointerEvent) => {
    if (event.pointerType !== "touch") hovering = true;
  };

  const onLeave = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    hovering = false;
    if (hovered !== -1) {
      hovered = -1;
      updateCursor();
      wake();
    }
  };

  const endWheel = () => {
    if (mode !== "wheel") return;
    const settings = settingsRef.current;
    const velocity = (target - pos) / WHEEL_SMOOTHING;
    if (!settings.snap) {
      if (Math.abs(target - pos) < 0.5) {
        pos = target;
        mode = "idle";
        layoutDirty = true;
        wake();
        settle();
        return;
      }
      motion = { start: Number.NaN, from: pos, speed: velocity, goal: target, omega: 0, tau: WHEEL_SMOOTHING, decay: true };
      mode = "motion";
      wake();
      return;
    }
    const direction = Math.sign(target - wheelOrigin);
    const index = direction > 0 ? Math.ceil(target / stride - 0.1) : direction < 0 ? Math.floor(target / stride + 0.1) : Math.round(target / stride);
    springTo(index * stride, velocity, true);
  };

  const onWheel = (event: WheelEvent) => {
    const settings = settingsRef.current;
    if (settings.wheelSensitivity <= 0 || event.ctrlKey || dragging || pointerId !== -1) return;
    let dx = event.deltaX;
    let dy = event.deltaY;
    if (event.deltaMode === 1) {
      dx *= 16;
      dy *= 16;
    } else if (event.deltaMode === 2) {
      dx *= width;
      dy *= height;
    }
    const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (!delta) return;
    event.preventDefault();
    stopAutoplay();
    if (mode !== "wheel") {
      target = pos;
      wheelOrigin = mode === "motion" && !motion.decay ? motion.goal : pos;
      mode = "wheel";
    }
    target += delta * settings.wheelSensitivity * 2;
    if (settings.reduced) pos = target;
    win.clearTimeout(wheelTimer);
    wheelTimer = win.setTimeout(endWheel, WHEEL_IDLE);
    wake();
  };

  const onKey = (event: KeyboardEvent) => {
    const settings = settingsRef.current;
    if (!settings.enableKeyboard || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Enter") return;
    const focus = doc.activeElement;
    const inside = !!focus && root.contains(focus);
    const free = !focus || focus === doc.body || focus === doc.documentElement;
    if (!inside && !(free && ratio > 0.5)) return;
    if (event.key === "Enter") {
      if (!inside) return;
      event.preventDefault();
      if (centered >= 0) events.select(centered % Math.max(count, 1));
      return;
    }
    event.preventDefault();
    stopAutoplay();
    step(event.key === "ArrowLeft" ? -1 : 1);
  };

  const onDragStart = (event: Event) => event.preventDefault();

  const onVisibility = () => {
    last = 0;
    if (!doc.hidden) wake();
  };

  const onContextLost = (event: Event) => {
    event.preventDefault();
    glow?.destroy();
    glow = null;
  };

  const onContextRestored = () => {
    glow = createGlow(canvas);
    if (glow) canvas.style.background = "";
    measure();
    wake();
  };

  root.addEventListener("pointerdown", onDown);
  root.addEventListener("pointermove", onMove);
  root.addEventListener("pointerup", onUp);
  root.addEventListener("pointercancel", onCancel);
  root.addEventListener("lostpointercapture", onLost);
  root.addEventListener("pointerenter", onEnter);
  root.addEventListener("pointerleave", onLeave);
  root.addEventListener("wheel", onWheel, { passive: false });
  root.addEventListener("dragstart", onDragStart);
  win.addEventListener("keydown", onKey);
  doc.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  const resizeObserver = new ResizeObserver(() => {
    measure();
    wake();
  });
  resizeObserver.observe(root);

  const intersection = new IntersectionObserver(
    ([entry]) => {
      visible = entry?.isIntersecting ?? true;
      ratio = entry?.intersectionRatio ?? 1;
      last = 0;
      if (visible) wake();
    },
    { threshold: [0, 0.5, 1] },
  );
  intersection.observe(root);

  const themeObserver = new MutationObserver(() => {
    readTheme();
    wake();
  });
  themeObserver.observe(doc.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });

  const sync = () => {
    const settings = settingsRef.current;
    const changed = settings.images.join("\n") !== sources.join("\n");
    sources = settings.images.slice();
    count = sources.length;
    collect();
    if (changed) {
      reported = -1;
      loadPalettes();
    }
    readTheme();
    measure();
    if (settings.reduced && mode === "motion") {
      pos = motion.decay ? motion.from + motion.speed * motion.tau : motion.goal;
      mode = "idle";
    }
    const delay = settings.reduced ? 0 : settings.autoplay;
    if (mode === "idle" && (delay !== autoplayDelay || (delay > 0 && !autoplayTimer))) scheduleAutoplay();
    wake();
  };

  const settings = settingsRef.current;
  sources = settings.images.slice();
  count = sources.length;
  collect();
  readTheme();
  measure();
  pos = target = clamp(Math.round(settings.initialIndex), 0, Math.max(count - 1, 0)) * stride;
  loadPalettes();
  scheduleAutoplay();
  wake();

  return {
    sync,
    destroy: () => {
      destroyed = true;
      if (raf) win.cancelAnimationFrame(raf);
      win.clearTimeout(wheelTimer);
      stopAutoplay();
      resizeObserver.disconnect();
      intersection.disconnect();
      themeObserver.disconnect();
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onCancel);
      root.removeEventListener("lostpointercapture", onLost);
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("dragstart", onDragStart);
      win.removeEventListener("keydown", onKey);
      doc.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      glow?.destroy();
    },
  };
}

const GradientCarousel = ({
  images = DEFAULT_IMAGES,
  alts,
  videos,
  className = "",
  maxRotationDegrees = 28,
  maxDepthPx = 140,
  minScale = 0.92,
  cardGap = 28,
  cardWidth = 360,
  cardRadius = 32,
  cardAspectRatio = 4 / 5,
  frictionFactor = 0.92,
  wheelSensitivity = 0.5,
  dragSensitivity = 1,
  snap = true,
  backgroundBlur = 32,
  gradientSize = 0.65,
  gradientIntensity = 0.7,
  drift = 1,
  grain = 0.5,
  depthBlur = 2,
  shadow = 1,
  hoverTurn = 0.35,
  autoplay = 0,
  pauseOnHover = true,
  enableKeyboard = true,
  onCardChange,
  onCardClick,
  initialIndex = 0,
  theme = "auto",
  ariaLabel = "Gradient carousel",
}: GradientCarouselProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controllerRef = useRef<Controller | null>(null);
  const changeRef = useRef(onCardChange);
  const clickRef = useRef(onCardClick);
  const reduced = useSyncExternalStore(subscribeToMotion, readMotion, () => false);
  const [copies, setCopies] = useState(1);
  const [hoveredSlide, setHoveredSlide] = useState<number | null>(null);
  const imagesKey = images.join("\n");
  const list = useMemo(() => (imagesKey ? imagesKey.split("\n") : []), [imagesKey]);

  const settings: Settings = {
    images: list,
    maxRotationDegrees,
    maxDepthPx,
    minScale,
    cardGap,
    cardWidth,
    cardRadius,
    cardAspectRatio,
    frictionFactor,
    wheelSensitivity,
    dragSensitivity,
    snap,
    backgroundBlur,
    gradientSize,
    gradientIntensity,
    drift,
    grain,
    depthBlur,
    shadow,
    hoverTurn,
    autoplay,
    pauseOnHover,
    enableKeyboard,
    initialIndex,
    theme,
    reduced,
  };
  const settingsRef = useRef(settings);

  useEffect(() => {
    settingsRef.current = settings;
    changeRef.current = onCardChange;
    clickRef.current = onCardClick;
    controllerRef.current?.sync();
  });

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const controller = createController(root, canvas, settingsRef, {
      change: (index) => changeRef.current?.(index),
      select: (index) => {
        setHoveredSlide(null);
        clickRef.current?.(index);
      },
      copies: setCopies,
    });
    controllerRef.current = controller;
    return () => {
      controller.destroy();
      controllerRef.current = null;
    };
  }, []);

  const slides = useMemo(
    () => Array.from({ length: list.length * copies }, (_, index) => ({ index, source: index % Math.max(list.length, 1) })),
    [list.length, copies],
  );

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={enableKeyboard ? 0 : undefined}
      data-gc-root=""
      className={["gradient-carousel", className].filter(Boolean).join(" ")}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="gradient-carousel__glow" />
      <div className="gradient-carousel__stage" style={{ perspective: `${PERSPECTIVE}px` } as CSSProperties}>
        {slides.map(({ index, source }) => (
          <div
            key={index}
            data-gc-card=""
            aria-hidden={index >= list.length ? true : undefined}
            className="gradient-carousel__card"
            onPointerEnter={(event) => {
              if (event.pointerType !== "touch" && !reduced && videos?.[source]) setHoveredSlide(index);
            }}
            onPointerLeave={() => setHoveredSlide((current) => (current === index ? null : current))}
            style={{
              width: "var(--gc-w)",
              height: "var(--gc-h)",
              marginLeft: "calc(var(--gc-w) / -2)",
              marginTop: "calc(var(--gc-h) / -2)",
              visibility: "hidden",
            }}
          >
            <div className="gradient-carousel__face">
              <img
                src={list[source]}
                alt={index >= list.length ? "" : (alts?.[source] ?? `Carousel item ${source + 1}`)}
                draggable={false}
                decoding="async"
                onLoad={(event) => event.currentTarget.closest("[data-gc-card]")?.setAttribute("data-loaded", "")}
                className="gradient-carousel__image"
              />
              {videos?.[source] && hoveredSlide === index && !reduced && (
                <video
                  src={videos[source]}
                  poster={list[source]}
                  aria-hidden="true"
                  muted
                  autoPlay
                  loop
                  playsInline
                  preload="metadata"
                  tabIndex={-1}
                  className="gradient-carousel__video"
                />
              )}
              <div className="gradient-carousel__edge" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

GradientCarousel.displayName = "GradientCarousel";

export { GradientCarousel };
export default GradientCarousel;
