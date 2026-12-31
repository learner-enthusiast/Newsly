/**
 * Paints the landing page's scenery (`public/landing/painted/v1/`) in gouache-like
 * dabs. Deterministic: the same code always gives the same pictures. The files are
 * served with an immutable cache header, so bump the version when changing them.
 *
 *   node --import tsx scripts/paintLanding.ts
 */

import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

type Sharp = (input: Buffer, options?: object) => {
  webp(options: object): { toFile(file: string): Promise<{ size: number }> };
};
// sharp comes with Next.js; it is not a dependency of its own.
const sharp = createRequire(createRequire(import.meta.url).resolve("next"))("sharp") as Sharp;

const OUT = path.join("public", "landing", "painted", "v1");

type Rgb = [number, number, number];
type Random = () => number;

function seeded(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hex = (value: string): Rgb =>
  [1, 3, 5].map((at) => Number.parseInt(value.slice(at, at + 2), 16)) as Rgb;
const mix = (a: Rgb, b: Rgb, t: number): Rgb =>
  a.map((channel, i) => channel + (b[i]! - channel) * t) as Rgb;
const css = (color: Rgb) => `rgb(${color.map((c) => Math.max(0, Math.min(255, Math.round(c)))).join()})`;

/** Colour at `t` (0–1) along the stops, with a little hand-mixed variation. */
function paint(stops: Rgb[], t: number, random: Random, spread = 12): string {
  const at = Math.max(0, Math.min(0.9999, t)) * (stops.length - 1);
  const base = mix(stops[Math.floor(at)]!, stops[Math.floor(at) + 1]!, at % 1);
  const shift = (random() - 0.5) * spread;
  return css(base.map((c) => c + shift + (random() - 0.5) * spread * 0.4) as Rgb);
}

const dab = (x: number, y: number, rx: number, ry: number, angle: number, fill: string, opacity = 1) =>
  `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${fill}" opacity="${opacity.toFixed(2)}" transform="rotate(${angle.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;

const svg = (width: number, height: number, body: string, defs = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs>${defs}</defs>${body}</svg>`;

/** Summer cumulus: flat shaded base, billowing sunlit top. */
function cloud(seed: number, width: number, height: number, towers: Array<[number, number, number]>) {
  const random = seeded(seed);
  const base = height * 0.8;
  const puffs = towers.flatMap(([cx, top, spread]) =>
    Array.from({ length: 34 }, () => {
      const up = random() ** 0.8;
      const x = cx * width + (random() - 0.5) * 2 * spread * width * (1 - up * 0.72);
      const y = base - up * (base - top * height);
      return { x, y, r: height * (0.07 + random() * 0.085) * (1.15 - up * 0.35) };
    }),
  );
  puffs.sort((a, b) => a.y - b.y);
  const shade = ["#8fb0d0", "#b7cfe4", "#e9f1f7"].map(hex);
  const light = ["#dfeaf3", "#fffaf0", "#ffffff"].map(hex);
  const layers = [
    puffs.map((p) => dab(p.x, p.y + p.r * 0.15, p.r * 1.12, p.r, 0, paint(shade, 1 - p.y / base + 0.15, random, 6))).join(""),
    puffs
      .flatMap((p) =>
        Array.from({ length: 26 }, () => {
          const angle = random() * Math.PI * 2;
          const reach = Math.sqrt(random()) * p.r * 0.86;
          const dx = Math.cos(angle) * reach;
          const dy = Math.sin(angle) * reach;
          // Lit from the upper left.
          const lit = 0.55 - (dx * 0.5 + dy) / (p.r * 1.9) - (p.y / base - 0.6) * 0.75;
          const size = p.r * (0.13 + random() * 0.17);
          return dab(p.x + dx, p.y + dy, size * 1.25, size, random() * 60 - 30, paint(lit > 0.5 ? light : shade, lit, random, 8), 0.72);
        }),
      )
      .join(""),
  ];
  return svg(
    width,
    height,
    `<g filter="url(#soft)" mask="url(#base)">${layers.join("")}</g>`,
    `<filter id="soft" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="16"/><feGaussianBlur stdDeviation="0.9"/></filter>
     <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".68" stop-color="#fff"/><stop offset=".9" stop-color="#000"/></linearGradient><mask id="base"><rect width="100%" height="100%" fill="url(#fade)"/></mask>`,
  );
}

function tree(random: Random, x: number, ground: number, size: number, leaves: Rgb[]) {
  const parts = [
    `<path d="M${x - size * 0.05} ${ground + 6} Q${x} ${ground - size * 0.5} ${x - size * 0.02} ${ground - size} L${x + size * 0.04} ${ground - size} Q${x + size * 0.05} ${ground - size * 0.5} ${x + size * 0.08} ${ground + 6}Z" fill="${css(mix(leaves[0]!, [60, 40, 30], 0.6))}"/>`,
  ];
  const crown = Array.from({ length: 7 }, () => ({
    x: x + (random() - 0.5) * size * 0.95,
    y: ground - size * (0.75 + random() * 0.62),
    r: size * (0.24 + random() * 0.16),
  }));
  for (const puff of crown) {
    parts.push(dab(puff.x, puff.y, puff.r, puff.r * 0.9, 0, css(leaves[0]!)));
  }
  for (const puff of crown) {
    for (let i = 0; i < 46; i += 1) {
      const angle = random() * Math.PI * 2;
      const reach = Math.sqrt(random()) * puff.r;
      const dx = Math.cos(angle) * reach;
      const dy = Math.sin(angle) * reach;
      const lit = 0.42 - (dx * 0.6 + dy) / (puff.r * 2.1);
      const leaf = Math.max(1.6, size * (0.03 + random() * 0.035));
      parts.push(dab(puff.x + dx, puff.y + dy, leaf * 1.4, leaf * 0.8, random() * 180, paint(leaves, lit, random), 0.92));
    }
  }
  return parts.join("");
}

type HillOptions = {
  seed: number;
  width: number;
  height: number;
  ridge: (x: number) => number;
  colors: string[];
  dabs: number;
  grass?: number;
  trees?: Array<[number, number]>;
  leaves?: string[];
  flowers?: string[];
  extra?: (random: Random, ridge: (x: number) => number) => string;
};

/** A hillside: lit along its ridge, darker downhill, brushed along the slope. */
function hill(options: HillOptions) {
  const { width, height, ridge, dabs } = options;
  const random = seeded(options.seed);
  const colors = options.colors.map(hex);
  const slope = (x: number) => (Math.atan2(ridge(x + 6) - ridge(x - 6), 12) * 180) / Math.PI;
  const outline = Array.from({ length: Math.ceil(width / 12) + 1 }, (_, i) => `L${i * 12} ${ridge(i * 12).toFixed(1)}`).join("");
  const body = [
    `<path d="M0 ${height}${outline}L${width} ${height}Z" fill="url(#hill)"/>`,
    ...(options.trees ?? []).map(([at, size]) =>
      tree(random, at * width, ridge(at * width) + size * 0.08, size, (options.leaves ?? options.colors).map(hex)),
    ),
  ];
  for (let i = 0; i < dabs; i += 1) {
    const x = random() * width;
    const depth = random() ** 1.5;
    const top = ridge(x);
    const size = 3 + depth * 11 + random() * 4;
    // Broad cloud shadows drift over the slope.
    const shadow = Math.sin(x / 170 + depth * 5) * 0.09;
    body.push(
      dab(x, top + size * 0.5 + depth * (height - top), size * 2.6, size * 0.55, slope(x) + (random() - 0.5) * 16, paint(colors, depth * 0.85 + shadow + 0.04, random, 14), 0.7),
    );
  }
  for (let i = 0; i < (options.grass ?? 0); i += 1) {
    const x = random() * width;
    const depth = random() ** 2.2;
    const y = ridge(x) + depth * (height - ridge(x)) + 4;
    const tall = 9 + depth * 34 + random() * 10;
    const lean = (random() - 0.35) * tall * 0.6;
    body.push(
      `<path d="M${x.toFixed(1)} ${y.toFixed(1)}q${(lean * 0.2).toFixed(1)} ${(-tall * 0.6).toFixed(1)} ${lean.toFixed(1)} ${(-tall).toFixed(1)}" stroke="${paint(colors, depth * 0.7 + random() * 0.25 - 0.1, random, 22)}" stroke-width="${(1.2 + depth * 2.2).toFixed(1)}" fill="none" stroke-linecap="round"/>`,
    );
  }
  for (let i = 0; i < (options.flowers ? 170 : 0); i += 1) {
    const x = random() * width;
    const depth = 0.05 + random() ** 1.6 * 0.9;
    const y = ridge(x) + depth * (height - ridge(x));
    const size = 1.8 + depth * 4.4;
    const color = options.flowers![Math.floor(random() * options.flowers!.length)]!;
    body.push(dab(x, y, size, size * 0.75, random() * 90, color), dab(x - size * 0.5, y - size * 0.4, size * 0.6, size * 0.5, 0, "#fffdf2", 0.8));
  }
  if (options.extra) {
    // Behind the hill, so it hides the foundations.
    body.unshift(options.extra(random, ridge));
  }
  return svg(
    width,
    height,
    body.join(""),
    `<linearGradient id="hill" x1="0" y1="0" x2="0" y2="1">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${css(c)}"/>`).join("")}</linearGradient><radialGradient id="glow"><stop offset="0" stop-color="#ffc85a" stop-opacity=".5"/><stop offset="1" stop-color="#ffc85a" stop-opacity="0"/></radialGradient>`,
  );
}

/** Little houses with tiled roofs stepping along a ridge. */
function village(night: boolean) {
  return (random: Random, ridge: (x: number) => number) => {
    const walls = (night ? ["#2c3a5c", "#34416a", "#283456"] : ["#f3e3c3", "#e9d2ae", "#f7ecd6"]).map(hex);
    const roofs = (night ? ["#1a2442", "#222c4e"] : ["#b5553b", "#a34a36", "#c46a48"]).map(hex);
    const parts: string[] = [];
    const windows: string[] = [];
    // Its own dice, so day and night build the same houses.
    const lamps = seeded(5);
    for (let x = 60; x < 2360; x += 74 + random() * 60) {
      const w = 58 + random() * 46;
      const h = 48 + random() * 62;
      const y = ridge(x + w / 2) + 26;
      const wall = walls[Math.floor(random() * walls.length)]!;
      const roof = roofs[Math.floor(random() * roofs.length)]!;
      const rise = 24 + random() * 20;
      parts.push(
        `<rect x="${x}" y="${y - h}" width="${w}" height="${h + 40}" fill="${css(wall)}"/>`,
        `<rect x="${x + w * 0.68}" y="${y - h}" width="${w * 0.32}" height="${h + 40}" fill="${css(mix(wall, [20, 24, 50], 0.22))}"/>`,
        `<path d="M${x - 9} ${y - h + 4}L${x + w * 0.32} ${y - h - rise}L${x + w * 0.78} ${y - h - rise}L${x + w + 9} ${y - h + 4}Z" fill="${css(roof)}"/>`,
      );
      for (let i = 0; i < 20; i += 1) {
        const t = random();
        parts.push(dab(x + w * (0.12 + random() * 0.76), y - h - rise * t * 0.86, 6, 1.8, 0, css(mix(roof, night ? [90, 110, 160] : [255, 200, 150], random() * 0.35)), 0.8));
      }
      for (let wx = x + 11; wx < x + w - 14; wx += 21) {
        for (let wy = y - h + 15; wy < y - 14; wy += 28) {
          const lit = night && lamps() < 0.62;
          if (lit) {
            parts.push(`<circle cx="${wx + 5}" cy="${wy + 7}" r="26" fill="url(#glow)"/>`);
          }
          windows.push(`<rect x="${wx}" y="${wy}" width="10" height="14" rx="2" fill="${lit ? (lamps() < 0.5 ? "#ffd982" : "#ffbf57") : night ? "#1b2544" : "#5f7f92"}"/>`);
        }
      }
    }
    return [...parts, ...windows].join("");
  };
}

const W = 2400;
const wave = (base: number, ...waves: Array<[number, number, number]>) => (x: number) =>
  waves.reduce((y, [size, length, phase]) => y + Math.sin(x / length + phase) * size, base);

const PICTURES: Record<string, { art: string; quality: number }> = {
  "cloud-tall": { art: cloud(7, 1100, 760, [[0.36, 0.1, 0.27], [0.62, 0.3, 0.27], [0.5, 0.56, 0.4]]), quality: 78 },
  "cloud-wide": { art: cloud(21, 1200, 480, [[0.28, 0.32, 0.2], [0.54, 0.14, 0.24], [0.76, 0.42, 0.18]]), quality: 78 },
  "cloud-small": { art: cloud(33, 640, 330, [[0.42, 0.2, 0.26], [0.64, 0.42, 0.24]]), quality: 78 },
  "hills-far": {
    art: hill({ seed: 3, width: W, height: 560, ridge: wave(170, [70, 330, 0.4], [34, 140, 2], [9, 47, 1]), colors: ["#a9c9c4", "#86b3a8", "#6fa18f"], dabs: 3800, trees: Array.from({ length: 34 }, (_, i) => [0.012 + i * 0.0293, 20 + ((i * 7) % 15)] as [number, number]), leaves: ["#5f9384", "#7fae98", "#a8cdb0"] }),
    quality: 74,
  },
  "hills-far-night": {
    art: hill({ seed: 3, width: W, height: 560, ridge: wave(170, [70, 330, 0.4], [34, 140, 2], [9, 47, 1]), colors: ["#3d5c8c", "#34527f", "#2c4872"], dabs: 3800, trees: Array.from({ length: 34 }, (_, i) => [0.012 + i * 0.0293, 20 + ((i * 7) % 15)] as [number, number]), leaves: ["#24406a", "#32527f", "#4a6d9c"] }),
    quality: 74,
  },
  "hills-town": {
    art: hill({ seed: 11, width: W, height: 620, ridge: wave(235, [52, 420, 2.4], [16, 160, 0.6]), colors: ["#a9cc74", "#74ad57", "#4c8a4b"], dabs: 5200, grass: 900, trees: [[0.03, 92], [0.1, 70], [0.27, 84], [0.44, 74], [0.61, 96], [0.79, 78], [0.95, 104]], leaves: ["#2f6b45", "#4f9150", "#b3d66e"], extra: village(false) }),
    quality: 74,
  },
  meadow: {
    art: hill({ seed: 19, width: W, height: 520, ridge: wave(120, [44, 380, 5.2], [14, 130, 1.4]), colors: ["#c5dd74", "#7fb653", "#3f8149", "#24603f"], dabs: 6200, grass: 4200, flowers: ["#f4c94f", "#ffffff", "#ef8a5b", "#f4c94f"] }),
    quality: 74,
  },
  "meadow-night": {
    art: hill({ seed: 19, width: W, height: 520, ridge: wave(120, [44, 380, 5.2], [14, 130, 1.4]), colors: ["#2f5376", "#1f3f62", "#152f50", "#0f2340"], dabs: 6200, grass: 4200, flowers: ["#8f9a86", "#8ea3c4", "#7f8fae"] }),
    quality: 74,
  },
  "town-night": {
    art: hill({ seed: 11, width: W, height: 620, ridge: wave(235, [52, 420, 2.4], [16, 160, 0.6]), colors: ["#31507a", "#213a62", "#142647"], dabs: 5200, grass: 900, trees: [[0.03, 92], [0.1, 70], [0.27, 84], [0.44, 74], [0.61, 96], [0.79, 78], [0.95, 104]], leaves: ["#142647", "#21406a", "#4a71a0"], extra: village(true) }),
    quality: 74,
  },
};

async function main() {
  await mkdir(OUT, { recursive: true });
  await Promise.all(
    Object.entries(PICTURES).map(async ([name, { art, quality }]) => {
      const { size } = await sharp(Buffer.from(art), { unlimited: true })
        .webp({ quality, alphaQuality: 88, effort: 5 })
        .toFile(path.join(OUT, `${name}.webp`));
      console.log(`${name}.webp ${Math.round(size / 1024)} KB`);
    }),
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
