// The World in One Day — Friday 27 November 2026
// news-image-20261127 v5. Fresh build from zero. Node 22+, builtins only.
// Renders a dense broadsheet-style digest (1024x1024) to entry.png + manifest.json.
// Deterministic: seeded LCG only, no clock, no randomness, no network.
import { mkdirSync, writeFileSync, chmodSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows of 5 bits, "1" = ink. Row strings are self-describing.
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  b: ["10000", "10000", "11110", "10001", "10001", "10001", "11110"],
  c: ["00000", "00000", "01110", "10001", "10000", "10001", "01110"],
  d: ["00001", "00001", "01111", "10001", "10001", "10001", "01111"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  f: ["00110", "01001", "01000", "11110", "01000", "01000", "01000"],
  g: ["00000", "01111", "10001", "10001", "01111", "00001", "01110"],
  h: ["10000", "10000", "11110", "10001", "10001", "10001", "10001"],
  i: ["00100", "00000", "01100", "00100", "00100", "00100", "01110"],
  j: ["00010", "00000", "00110", "00010", "00010", "00010", "01100"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  n: ["00000", "00000", "11110", "10001", "10001", "10001", "10001"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  p: ["00000", "00000", "11110", "10001", "10001", "11110", "10000"],
  q: ["00000", "00000", "01111", "10001", "10001", "01111", "00001"],
  r: ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  s: ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
  t: ["01000", "01000", "11110", "01000", "01000", "01001", "00110"],
  u: ["00000", "00000", "10001", "10001", "10001", "10011", "01101"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  w: ["00000", "00000", "10001", "10101", "10101", "10101", "01010"],
  x: ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  y: ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00010", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "€": ["00110", "01001", "11110", "01000", "11110", "01001", "00110"],
  "£": ["00110", "01000", "01000", "11110", "01000", "01000", "11111"],
  "=": ["00000", "00000", "01110", "00000", "01110", "00000", "00000"],
  "×": ["00000", "10001", "01010", "00100", "01010", "10001", "00000"],
  "→": ["00000", "00100", "00010", "11111", "00010", "00100", "00000"],
  "•": ["00000", "00000", "01100", "01100", "00000", "00000", "00000"],
  "[": ["01110", "01000", "01000", "01000", "01000", "01000", "01110"],
  "]": ["01110", "00010", "00010", "00010", "00010", "00010", "01110"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  "*": ["00000", "00100", "10101", "01110", "10101", "00100", "00000"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
};

// ---------------------------------------------------------------- palette
const PAPER = "#F6F1E7";
const INK = "#16233A";
const NAVY = "#14213D";
const NAVY2 = "#1D3557";
const GOLD = "#C08A1E";
const GOLDL = "#E8C268";
const RED = "#B3372B";
const TEAL = "#1E6E6A";
const SKY = "#7FA8C9";
const SLATE = "#4A5568";
const CREAM = "#FFF8E7";
const MUT = "#5A6472";

// ---------------------------------------------------------------- canvas
const W = 1024;
const H = 1024;
const buf = new Uint8Array(W * H * 4);

const colorCache = new Map<string, [number, number, number]>();
function hex(c: string): [number, number, number] {
  let v = colorCache.get(c);
  if (!v) {
    const n = parseInt(c.slice(1), 16);
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    colorCache.set(c, v);
  }
  return v;
}
function px(x: number, y: number, c: string): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const [r, g, b] = hex(c);
  const i = (y * W + x) * 4;
  buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255;
}
function pxA(x: number, y: number, c: string, a: number): void {
  // alpha blend over existing pixel (a in 0..1)
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const [r, g, b] = hex(c);
  const i = (y * W + x) * 4;
  buf[i] = Math.round(buf[i] * (1 - a) + r * a);
  buf[i + 1] = Math.round(buf[i + 1] * (1 - a) + g * a);
  buf[i + 2] = Math.round(buf[i + 2] * (1 - a) + b * a);
  buf[i + 3] = 255;
}
function rect(x: number, y: number, w: number, h: number, c: string): void {
  const [r, g, b] = hex(c);
  const x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w)), y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++) {
    let i = (yy * W + x0) * 4;
    for (let xx = x0; xx < x1; xx++, i += 4) { buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255; }
  }
}
function rectA(x: number, y: number, w: number, h: number, c: string, a: number): void {
  const [r, g, b] = hex(c);
  const x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w)), y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++) {
    let i = (yy * W + x0) * 4;
    for (let xx = x0; xx < x1; xx++, i += 4) {
      buf[i] = Math.round(buf[i] * (1 - a) + r * a);
      buf[i + 1] = Math.round(buf[i + 1] * (1 - a) + g * a);
      buf[i + 2] = Math.round(buf[i + 2] * (1 - a) + b * a);
      buf[i + 3] = 255;
    }
  }
}
function hline(x: number, y: number, w: number, c: string, t = 1): void {
  for (let k = 0; k < t; k++) rect(x, y + k, w, 1, c);
}
function vline(x: number, y: number, h: number, c: string, t = 1): void {
  for (let k = 0; k < t; k++) rect(x + k, y, 1, h, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: string): void {
  // Round first: Bresenham's equality test never terminates on float coords.
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  for (;;) {
    px(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}
function circle(cx: number, cy: number, r: number, c: string): void {
  for (let dy = -r; dy <= r; dy++) {
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    rect(cx - dx, cy + dy, dx * 2 + 1, 1, c);
  }
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: string): void {
  for (let dy = -ry; dy <= ry; dy++) {
    const t = 1 - (dy * dy) / (ry * ry);
    if (t < 0) continue;
    const dx = Math.floor(rx * Math.sqrt(t));
    rect(cx - dx, cy + dy, dx * 2 + 1, 1, c);
  }
}
function poly(pts: [number, number][], c: string): void {
  // scanline fill, points in order
  let minY = Infinity, maxY = -Infinity;
  for (const [, y] of pts) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
        xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) rect(Math.ceil(xs[k]), y, Math.floor(xs[k + 1]) - Math.ceil(xs[k]) + 1, 1, c);
  }
}
function strokeRect(x: number, y: number, w: number, h: number, c: string, t = 1): void {
  hline(x, y, w, c, t); hline(x, y + h - t, w, c, t);
  vline(x, y, h, c, t); vline(x + w - t, y, h, c, t);
}

// ---------------------------------------------------------------- text
// Overlap guard: every text block registers its rect; any intersection throws.
type TRect = { x: number; y: number; w: number; h: number; label: string };
const textRects: TRect[] = [];
function regText(x: number, y: number, w: number, h: number, label: string): void {
  if (x < 0 || y < 0 || x + w > W || y + h > H) {
    throw new Error(`TEXT OUT OF BOUNDS: ${label} at ${x},${y} ${w}x${h}`);
  }
  for (const r of textRects) {
    const ox = Math.min(x + w, r.x + r.w) - Math.max(x, r.x);
    const oy = Math.min(y + h, r.y + r.h) - Math.max(y, r.y);
    if (ox > 0 && oy > 0) throw new Error(`TEXT OVERLAP: "${label}" vs "${r.label}"`);
  }
  textRects.push({ x, y, w, h, label });
}
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawText(x: number, y: number, s: string, scale: number, c: string): void {
  const [r, g, b] = hex(c);
  let cx = x;
  for (const ch of s) {
    const gl = FONT[ch] ?? FONT["?"];
    for (let row = 0; row < 7; row++) {
      const rowStr = gl[row];
      for (let col = 0; col < 5; col++) {
        if (rowStr[col] === "1") {
          const px0 = cx + col * scale, py0 = y + row * scale;
          for (let yy = py0; yy < py0 + scale; yy++) {
            let i = (yy * W + px0) * 4;
            for (let k = 0; k < scale; k++, i += 4) { buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255; }
          }
        }
      }
    }
    cx += 6 * scale;
  }
}
function wrapText(s: string, maxW: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (textWidth(t, scale) <= maxW) cur = t;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
// Draw a wrapped paragraph inside a box; returns the y just below the last line.
// Registers the whole block rect for overlap checking.
function textBlock(x: number, y: number, s: string, maxW: number, scale: number, c: string, label: string, gap = 2): number {
  const lines = wrapText(s, maxW, scale);
  const h = lines.length * (7 * scale + gap) - gap;
  const w = Math.max(...lines.map((l) => textWidth(l, scale)));
  regText(x, y, w, h, label);
  lines.forEach((l, i) => drawText(x, y + i * (7 * scale + gap), l, scale, c));
  return y + h;
}
// Single line, registered.
function textLine(x: number, y: number, s: string, scale: number, c: string, label: string): number {
  regText(x, y, textWidth(s, scale), 7 * scale, label);
  drawText(x, y, s, scale, c);
  return y + 7 * scale;
}

// ---------------------------------------------------------------- seeded LCG (deterministic)
let seed = 20261127;
function rnd(): number {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
function grain(x0: number, y0: number, x1: number, y1: number, n: number, c: string, a: number): void {
  for (let i = 0; i < n; i++) {
    const x = x0 + Math.floor(rnd() * (x1 - x0));
    const y = y0 + Math.floor(rnd() * (y1 - y0));
    pxA(x, y, c, a);
  }
}
function halftone(x0: number, y0: number, x1: number, y1: number, step: number, c: string, a: number): void {
  for (let y = y0; y < y1; y += step) {
    for (let x = x0 + ((Math.floor(y / step) % 2) * step) / 2; x < x1; x += step) {
      pxA(Math.round(x), Math.round(y), c, a);
    }
  }
}

// ---------------------------------------------------------------- PNG encode
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (const v of b) c = CRC_TABLE[(c ^ v) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}
function encodePNG(): Buffer {
  const t0 = Date.now();
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  // raw scanlines with Paeth filter (filter type 4), inlined for speed
  const raw = Buffer.alloc(H * (1 + W * 4));
  const prev = new Uint8Array(W * 4);
  for (let y = 0; y < H; y++) {
    const rowOff = y * (1 + W * 4);
    raw[rowOff] = 4;
    const srcOff = y * W * 4;
    for (let i = 0; i < W * 4; i++) {
      const a = i >= 4 ? buf[srcOff + i - 4] : 0;
      const b = prev[i];
      const c = i >= 4 ? prev[i - 4] : 0;
      const p = a + b - c;
      const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      raw[rowOff + 1 + i] = (buf[srcOff + i] - pr) & 255;
    }
    prev.set(buf.subarray(srcOff, srcOff + W * 4));
  }
  console.error(`filter ms: ${Date.now() - t0}`);
  // level 6: level 9 is pathologically slow on high-entropy art on a throttled CPU
  const idat = deflateSync(raw, { level: 6 });
  console.error(`deflate ms: ${Date.now() - t0}`);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- scenes
// Each scene fills its own rect (x,y,w,h). No text inside scenes except where
// noted (labels are drawn by the layout code, which registers them).

// Scene 1 — DWP server room: dark racks, status lights, warning triangle.
function sceneDWP(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, "#1B2A4A");
  halftone(x, y, x + w, y + h, 4, "#2C4A73", 0.5);
  // server racks
  const rackW = Math.floor((w - 24) / 3);
  for (let r = 0; r < 3; r++) {
    const rx = x + 10 + r * (rackW + 2);
    rect(rx, y + 8, rackW, h - 16, "#0E1830");
    strokeRect(rx, y + 8, rackW, h - 16, "#3D5A80", 1);
    for (let s = 0; s < 7; s++) {
      const sy = y + 14 + s * 12;
      rect(rx + 5, sy, rackW - 10, 7, "#22385C");
      // status lights: mostly dark, a few amber/red
      const lit = (r * 7 + s) % 3 === 0 ? "#E8C268" : (r * 7 + s) % 5 === 0 ? "#B3372B" : "#2E4A6B";
      circle(rx + 10, sy + 3, 2, lit);
      rect(rx + 16, sy + 2, rackW - 24, 2, "#3D5A80");
    }
  }
  // warning triangle bottom-right
  const tx = x + w - 52, ty = y + h - 44;
  poly([[tx + 20, ty], [tx + 40, ty + 34], [tx, ty + 34]], "#E8C268");
  rect(tx + 18, ty + 12, 4, 12, "#14213D");
  rect(tx + 18, ty + 27, 4, 4, "#14213D");
  // red offline bar
  rect(x, y + h - 10, w, 10, "#B3372B");
  drawText(x + 8, y + h - 9, "OFFLINE", 1, "#FFFFFF");
}

// Scene 2 — Kuwait radar station at dusk: sun, dish, dunes, drones, burst.
function sceneKuwait(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, "#E8A34C");
  rect(x, y, w, Math.floor(h * 0.45), "#D97B3F");
  circle(x + Math.floor(w * 0.78), y + 26, 16, "#F6E3B4");
  halftone(x, y, x + w, y + 40, 3, "#C96A2E", 0.35);
  // distant skyline on the horizon
  const skyH = [10, 18, 8, 14, 20, 9, 16, 12];
  let sx0 = x + 150;
  for (const sh of skyH) {
    rect(sx0, y + h - 52 - sh, 12, sh, "#A86B32");
    sx0 += 15;
  }
  // dunes
  poly([[x, y + h], [x, y + h - 34], [x + 90, y + h - 52], [x + 190, y + h - 30], [x + w, y + h - 44], [x + w, y + h]], "#C98A4B");
  poly([[x, y + h], [x, y + h - 18], [x + 120, y + h - 30], [x + w, y + h - 16], [x + w, y + h]], "#A86B32");
  // radar tower + dish
  const bx = x + 46;
  rect(bx, y + 34, 6, 62, "#5A3A22");
  rect(bx - 8, y + 88, 22, 8, "#5A3A22");
  ellipse(bx + 3, y + 26, 26, 12, "#F6F1E7");
  ellipse(bx + 3, y + 26, 20, 8, "#8A6B45");
  line(bx + 3, y + 30, bx + 3, y + 36, "#5A3A22");
  // small second dish
  ellipse(x + w - 60, y + 52, 14, 7, "#F6F1E7");
  line(x + w - 60, y + 56, x + w - 60, y + 66, "#5A3A22");
  // drones: dark silhouettes with red dots
  for (const [dx, dy, s] of [[0.55, 0.2, 1], [0.68, 0.12, 1], [0.42, 0.3, 0]] as [number, number, number][]) {
    const cx = x + Math.floor(w * dx), cy = y + Math.floor(h * dy);
    const sc = s ? 1 : 0.7;
    rect(cx - 10 * sc, cy, 20 * sc, 3, "#3A2A1A");
    rect(cx - 3 * sc, cy - 3, 6 * sc, 9, "#3A2A1A");
    circle(cx + 9 * sc, cy + 1, 2, "#B3372B");
  }
  // explosion burst near the dish
  const ex = x + Math.floor(w * 0.3), ey = y + Math.floor(h * 0.42);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    poly([[ex, ey], [ex + Math.cos(a) * 16, ey + Math.sin(a) * 16], [ex + Math.cos(a + 0.4) * 7, ey + Math.sin(a + 0.4) * 7]], k % 2 ? "#F6E3B4" : "#E8C268");
  }
  circle(ex, ey, 6, "#B3372B");
}

// Scene 3 — Thanksgiving storm: clouds, rain, lightning, leaning pole, flood.
function sceneStorm(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, "#2E3A4E");
  halftone(x, y, x + w, y + 46, 3, "#46586E", 0.5);
  // moon behind cloud
  circle(x + w - 42, y + 20, 11, "#F6E3B4");
  // storm clouds
  ellipse(x + 70, y + 22, 52, 16, "#46586E");
  ellipse(x + 130, y + 14, 44, 13, "#5A6B80");
  ellipse(x + 210, y + 26, 48, 15, "#3A4757");
  ellipse(x + 260, y + 12, 34, 10, "#5A6B80");
  // lightning bolt
  poly([[x + 150, y + 30], [x + 138, y + 58], [x + 148, y + 58], [x + 132, y + 86], [x + 156, y + 52], [x + 146, y + 52], [x + 160, y + 30]], "#E8C268");
  // rain streaks (deterministic)
  for (let i = 0; i < 180; i++) {
    const rx = x + Math.floor(rnd() * w);
    const ry = y + 30 + Math.floor(rnd() * (h - 40));
    line(rx, ry, rx - 3, ry + 9, "#7FA8C9");
  }
  // leaning power pole + sagging wires
  const px0 = x + 52;
  line(px0, y + h - 8, px0 + 16, y + 58, "#1A2233");
  line(px0 + 2, y + h - 8, px0 + 18, y + 58, "#1A2233");
  line(px0 + 2, y + 60, px0 + 34, y + 56, "#1A2233");
  line(px0 + 34, y + 56, px0 + 60, y + 62, "#1A2233");
  line(px0 + 60, y + 62, px0 + 96, y + 58, "#1A2233");
  // flooded street
  rect(x, y + h - 18, w, 18, "#1E6E6A");
  for (let i = 0; i < 8; i++) {
    const wx = x + 8 + i * 38;
    line(wx, y + h - 10, wx + 18, y + h - 10, "#7FBFB5");
    line(wx + 6, y + h - 5, wx + 24, y + h - 5, "#5A9E94");
  }
  // house silhouettes
  poly([[x + w - 90, y + h - 18], [x + w - 90, y + h - 46], [x + w - 62, y + h - 60], [x + w - 34, y + h - 46], [x + w - 34, y + h - 18]], "#1A2233");
  rect(x + w - 76, y + h - 36, 8, 8, "#E8C268");
  rect(x + w - 56, y + h - 36, 8, 8, "#E8C268");
}

// Scene 4 — Wellington: green hills, Beehive, ballot box.
function sceneNZ(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, "#BFD9C8");
  circle(x + w - 30, y + 18, 12, "#F6E3B4");
  poly([[x, y + h], [x, y + h - 30], [x + 80, y + h - 48], [x + 170, y + h - 26], [x + w, y + h - 38], [x + w, y + h]], "#7FAF8E");
  poly([[x, y + h], [x, y + h - 16], [x + 120, y + h - 26], [x + w, y + h - 14], [x + w, y + h]], "#5E9A72");
  // Beehive (parliament): stacked arcs
  const bx = x + 40;
  rect(bx, y + h - 52, 56, 52, "#E8E0C8");
  ellipse(bx + 28, y + h - 52, 28, 10, "#D9CF9F");
  rect(bx + 6, y + h - 44, 44, 6, "#8A7B4F");
  rect(bx + 6, y + h - 32, 44, 6, "#8A7B4F");
  rect(bx + 6, y + h - 20, 44, 6, "#8A7B4F");
  rect(bx + 24, y + h - 66, 8, 14, "#8A7B4F");
  circle(bx + 28, y + h - 68, 4, "#C08A1E");
  // ballot box with a ballot
  rect(x + w - 66, y + h - 34, 40, 30, "#14213D");
  rect(x + w - 70, y + h - 40, 48, 6, "#14213D");
  rect(x + w - 52, y + h - 52, 12, 14, "#F6F1E7");
  rect(x + w - 49, y + h - 49, 6, 2, "#B3372B");
  // 7 gold dots = 7 seats
  for (let i = 0; i < 7; i++) circle(x + 16 + i * 12, y + 14, 4, "#C08A1E");
}

// Scene 5 — Wall Street: skyline, rising chart, bull.
function sceneWallSt(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, "#DCE8F2");
  // buildings
  const heights = [34, 52, 26, 62, 40, 48, 30];
  let bx = x + 6;
  for (const hh of heights) {
    rect(bx, y + h - 14 - hh, 22, hh + 14, "#1D3557");
    for (let wy = y + h - 10 - hh + 4; wy < y + h - 14; wy += 8) {
      for (let wx = bx + 4; wx < bx + 18; wx += 7) {
        if ((wx + wy) % 3 === 0) rect(wx, wy, 3, 4, "#E8C268");
      }
    }
    bx += 26;
  }
  // rising chart line
  const pts: [number, number][] = [];
  for (let i = 0; i <= 10; i++) {
    const cx = x + 10 + i * ((w - 20) / 10);
    const cy = y + h - 26 - Math.floor((i * i * (h - 60)) / 100) - i * 2;
    pts.push([cx, cy]);
  }
  for (let i = 0; i + 1 < pts.length; i++) {
    line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], "#1E6E6A");
    line(pts[i][0], pts[i][1] + 1, pts[i + 1][0], pts[i + 1][1] + 1, "#1E6E6A");
  }
  // arrow head at the end
  const last = pts[pts.length - 1];
  poly([[last[0], last[1] - 8], [last[0] + 12, last[1]], [last[0], last[1] + 2]], "#1E6E6A");
  // gold confetti dots
  for (let i = 0; i < 48; i++) circle(x + Math.floor(rnd() * w), y + Math.floor(rnd() * 30), 1, "#C08A1E");
  // second, dashed declining line (the week's dip before the rally)
  for (let i = 0; i <= 10; i += 2) {
    const cx = x + 10 + i * ((w - 20) / 10);
    const cy = y + h - 20 - Math.floor(i * 1.5);
    rect(Math.round(cx), cy, 8, 2, "#B3372B");
  }
}

// Scene 6 — Pacific Archer: sea, tanker, warship.
function sceneTanker(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, "#A8C8DE");
  circle(x + 30, y + 16, 11, "#F6E3B4");
  halftone(x, y, x + w, y + 24, 3, "#8FB4CE", 0.4);
  // seabirds
  for (const [bx, by] of [[0.2, 0.14], [0.3, 0.1], [0.55, 0.18]] as [number, number][]) {
    const px0 = x + Math.floor(w * bx), py0 = y + Math.floor(h * by);
    line(px0 - 5, py0, px0, py0 - 3, "#3A4757");
    line(px0, py0 - 3, px0 + 5, py0, "#3A4757");
  }
  // sea bands
  rect(x, y + 44, w, h - 44, "#2E6B8A");
  for (let i = 0; i < 9; i++) {
    const wy = y + 50 + i * 6;
    for (let wx = x + ((i * 37) % 40); wx < x + w; wx += 40) line(wx, wy, wx + 20, wy, "#7FB4CE");
  }
  // tanker: long hull + containers
  const ty = y + 34;
  poly([[x + 18, ty + 12], [x + 18, ty + 2], [x + w - 60, ty + 2], [x + w - 44, ty + 12], [x + w - 44, ty + 16], [x + 18, ty + 16]], "#8A3A2E");
  rect(x + 26, ty - 8, 16, 10, "#C08A1E");
  rect(x + 46, ty - 8, 16, 10, "#1E6E6A");
  rect(x + 66, ty - 8, 16, 10, "#B3372B");
  rect(x + 86, ty - 8, 16, 10, "#E8C268");
  rect(x + w - 58, ty - 12, 12, 14, "#F6F1E7");
  // warship behind
  poly([[x + w - 150, ty + 22], [x + w - 150, ty + 12], [x + w - 96, ty + 12], [x + w - 84, ty + 22], [x + w - 84, ty + 26], [x + w - 150, ty + 26]], "#5A6472");
  rect(x + w - 128, ty + 2, 6, 12, "#5A6472");
  rect(x + w - 140, ty + 6, 26, 3, "#5A6472");
}

// Scene 7 — Malinin: ice rink, skate traces, scoreboard.
function sceneMalinin(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, "#DCEEF7");
  // rink boards
  rect(x, y + h - 12, w, 12, "#B3372B");
  // skate traces: sweeping curves
  for (let i = 0; i < 5; i++) {
    const cy = y + 18 + i * 9;
    for (let px = x + 8; px < x + w - 8; px += 4) {
      const yy = cy + Math.floor(4 * Math.sin((px - x) / 26 + i));
      pxA(px, yy, "#7FA8C9", 0.7);
    }
  }
  // skater silhouette: abstract figure mid-spin
  const cx = x + Math.floor(w * 0.42), cy = y + Math.floor(h * 0.52);
  circle(cx, cy - 22, 6, "#14213D");
  line(cx, cy - 16, cx + 4, cy + 2, "#14213D");
  line(cx + 4, cy + 2, cx - 8, cy + 16, "#14213D");
  line(cx + 4, cy + 2, cx + 16, cy + 12, "#14213D");
  line(cx, cy - 12, cx - 14, cy - 4, "#14213D");
  line(cx, cy - 12, cx + 14, cy - 18, "#14213D");
  // spinning star burst behind
  for (let k = 0; k < 10; k++) {
    const a = (k * Math.PI) / 5;
    line(cx, cy - 8, cx + Math.floor(Math.cos(a) * 26), cy - 8 + Math.floor(Math.sin(a) * 26), "#C08A1E");
  }
  // scoreboard
  const sx = x + w - 84, sy = y + 8;
  rect(sx, sy, 76, 22, "#14213D");
  strokeRect(sx, sy, 76, 22, "#E8C268", 1);
  drawText(sx + 3, sy + 4, "114.81", 2, "#E8C268");
}

// Scene 8 — FTSE: Big Ben, rising bars, coins.
function sceneFTSE(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, "#E8DCC0");
  halftone(x, y, x + w, y + h, 4, "#D9C89F", 0.5);
  // Big Ben
  const bx = x + 14;
  rect(bx, y + 14, 18, h - 14, "#5A4A2E");
  poly([[bx - 3, y + 14], [bx + 9, y + 2], [bx + 21, y + 14]], "#3A2E1A");
  circle(bx + 9, y + 26, 7, "#F6F1E7");
  line(bx + 9, y + 26, bx + 9, y + 21, "#14213D");
  line(bx + 9, y + 26, bx + 13, y + 26, "#14213D");
  // rising bars
  const bars = [12, 20, 16, 28, 24, 36, 44];
  let bxx = x + 48;
  for (const bh of bars) {
    rect(bxx, y + h - 8 - bh, 14, bh, bh > 30 ? "#1E6E6A" : "#C08A1E");
    bxx += 18;
  }
  // gold coins
  for (const [cxx, cyy] of [[0.82, 0.25], [0.9, 0.4], [0.74, 0.45]] as [number, number][]) {
    circle(x + Math.floor(w * cxx), y + Math.floor(h * cyy), 7, "#C08A1E");
    circle(x + Math.floor(w * cxx), y + Math.floor(h * cyy), 4, "#E8C268");
  }
}

// Scene 9 — Kyiv: podium, flags, microphones.
function sceneKyiv(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, "#DCE8F2");
  // flags: Ukraine blue/yellow + EU circle of stars
  const fx = x + 16;
  rect(fx, y + 12, 34, 22, "#2E6BCE");
  rect(fx, y + 23, 34, 11, "#E8C268");
  rect(fx + 2, y + 12, 2, 40, "#5A6472");
  const ex = x + w - 56;
  rect(ex, y + 12, 34, 22, "#1D3557");
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    circle(ex + 17 + Math.floor(Math.cos(a) * 8), y + 23 + Math.floor(Math.sin(a) * 8), 1, "#E8C268");
  }
  // podium
  poly([[x + 70, y + h], [x + 70, y + 40], [x + w - 70, y + 40], [x + w - 70, y + h]], "#8A7B4F");
  rect(x + 70, y + 40, w - 140, 5, "#5A4A2E");
  // microphones
  line(x + 96, y + 40, x + 88, y + 22, "#14213D");
  circle(x + 87, y + 20, 3, "#14213D");
  line(x + w - 96, y + 40, x + w - 88, y + 22, "#14213D");
  circle(x + w - 87, y + 20, 3, "#14213D");
  // speaker silhouette
  circle(x + Math.floor(w / 2), y + 26, 6, "#14213D");
  poly([[x + Math.floor(w / 2) - 8, y + 40], [x + Math.floor(w / 2) + 8, y + 40], [x + Math.floor(w / 2) + 4, y + 32], [x + Math.floor(w / 2) - 4, y + 32]], "#14213D");
}

// Scene 10 — Black Friday: shopping bags, tag, percent.
function sceneBlackFriday(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, "#F2E3C8");
  halftone(x, y, x + w, y + h, 4, "#E3CFA0", 0.5);
  // bags
  const bags: [number, string][] = [[24, "#B3372B"], [66, "#14213D"], [108, "#1E6E6A"], [150, "#C08A1E"]];
  for (const [bx, bc] of bags) {
    poly([[x + bx, y + h - 6], [x + bx + 4, y + 22], [x + bx + 30, y + 22], [x + bx + 34, y + h - 6]], bc);
    line(x + bx + 8, y + 24, x + bx + 12, y + 12, "#5A4A2E");
    line(x + bx + 26, y + 24, x + bx + 22, y + 12, "#5A4A2E");
  }
  // price tag
  const tx = x + w - 52, ty = y + 8;
  poly([[tx, ty], [tx + 30, ty], [tx + 40, ty + 12], [tx + 30, ty + 24], [tx, ty + 24]], "#E8C268");
  circle(tx + 8, ty + 12, 3, "#F6F1E7");
  // confetti
  for (let i = 0; i < 20; i++) {
    const cx = x + Math.floor(rnd() * w), cy = y + Math.floor(rnd() * 20);
    rect(cx, cy, 3, 2, i % 3 === 0 ? "#B3372B" : i % 3 === 1 ? "#1E6E6A" : "#C08A1E");
  }
}

// Scene 11 — SAP: office tower, window grid, down arrow.
function sceneSAP(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, "#DCE8F2");
  // tower
  const tx = x + 16;
  rect(tx, y + 10, 44, h - 10, "#1D3557");
  for (let wy = y + 16; wy < y + h - 6; wy += 9) {
    for (let wx = tx + 5; wx < tx + 40; wx += 9) {
      rect(wx, wy, 5, 5, (wx + wy) % 4 === 0 ? "#E8C268" : "#3D5A80");
    }
  }
  rect(tx + 44, y + 30, 30, h - 30, "#5A6B80");
  for (let wy = y + 36; wy < y + h - 6; wy += 9) {
    for (let wx = tx + 49; wx < tx + 70; wx += 9) rect(wx, wy, 5, 5, "#8FB4CE");
  }
  // red down arrow
  const ax = x + w - 62, ay = y + 12;
  poly([[ax + 10, ay], [ax + 20, ay], [ax + 20, ay + 22], [ax + 30, ay + 22], [ax + 15, ay + 40], [ax, ay + 22], [ax + 10, ay + 22]], "#B3372B");
  // small chart falling
  line(x + w - 70, y + h - 22, x + w - 40, y + h - 30, "#B3372B");
  line(x + w - 40, y + h - 30, x + w - 12, y + h - 14, "#B3372B");
}

// Scene 12 — world map with numbered pins (equirectangular).
function sceneMap(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, "#BFD3E3");
  // dotted ocean
  halftone(x, y, x + w, y + h, 6, "#9FBED6", 0.6);
  // graticule
  for (let gx = x + 40; gx < x + w; gx += 40) vline(gx, y, h, "#8FB4CE", 1);
  for (let gy = y + 24; gy < y + h; gy += 24) hline(x, gy, w, "#8FB4CE", 1);
  const lon = (lo: number) => x + ((lo + 170) / 360) * w;
  const lat = (la: number) => y + ((75 - la) / 130) * h;
  const land = (pts: [number, number][]) => poly(pts.map(([lo, la]) => [lon(lo), lat(la)] as [number, number]), "#E8E0C8");
  // North America
  land([[-168, 66], [-140, 70], [-120, 72], [-95, 80], [-75, 73], [-60, 62], [-55, 47], [-70, 42], [-75, 35], [-80, 26], [-97, 26], [-105, 20], [-117, 33], [-125, 40], [-125, 49], [-140, 60], [-165, 60]]);
  // Greenland
  land([[-58, 64], [-45, 70], [-30, 70], [-25, 76], [-45, 80], [-58, 76]]);
  // South America
  land([[-80, 9], [-60, 8], [-50, 0], [-35, -8], [-40, -22], [-48, -28], [-58, -38], [-65, -52], [-70, -54], [-73, -37], [-77, -12], [-81, 0]]);
  // Europe
  land([[-10, 36], [-9, 43], [0, 44], [-2, 49], [3, 51], [8, 57], [10, 59], [18, 56], [21, 55], [28, 60], [30, 62], [40, 68], [45, 68], [40, 60], [30, 55], [23, 40], [19, 42], [12, 44], [3, 42], [-2, 37]]);
  // Africa
  land([[-17, 15], [-10, 31], [10, 37], [20, 32], [32, 31], [43, 12], [51, 11], [48, -1], [40, -10], [36, -18], [32, -26], [28, -33], [18, -35], [12, -18], [9, -1], [-8, 4], [-13, 8]]);
  // Asia
  land([[40, 68], [60, 70], [80, 73], [110, 74], [140, 72], [160, 70], [178, 66], [170, 60], [158, 52], [142, 45], [140, 40], [127, 35], [120, 31], [110, 21], [105, 9], [100, 6], [92, 16], [88, 22], [80, 13], [76, 8], [72, 20], [66, 25], [57, 26], [50, 29], [44, 29], [40, 36], [36, 36], [30, 36], [27, 41], [30, 46], [40, 50], [50, 55], [60, 60]]);
  // Australia
  land([[114, -22], [122, -14], [132, -12], [142, -11], [146, -19], [150, -23], [153, -27], [150, -37], [140, -38], [132, -32], [124, -33], [115, -35], [113, -26]]);
  // pins
  const pins: [number, number, string][] = [
    [-0.1, 51.5, "1"], [47.9, 29.4, "2"], [-74, 40.7, "3"], [174.8, -41.3, "4"],
    [58, 24, "5"], [139.7, 35.7, "6"], [30.5, 50.5, "7"], [8.7, 50.1, "8"],
  ];
  for (const [lo, la, n] of pins) {
    const cx = lon(lo), cy = lat(la);
    circle(cx, cy, 8, "#B3372B");
    circle(cx, cy, 8, "#B3372B");
    // number label drawn by layout code (registered) — draw glyph here via drawText without registry
    const g = FONT[n];
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) if (g[r][col] === "1") rect(cx - 2 + col, cy - 3 + r, 1, 1, "#FFFFFF");
  }
  // ocean labels (scene-internal, clear of pins and land)
  drawText(Math.round(lon(-35)) - 23, Math.round(lat(5)), "ATLANTIC", 1, "#5A7A94");
  drawText(Math.round(lon(-150)) - 20, Math.round(lat(-14)), "PACIFIC", 1, "#5A7A94");
  drawText(Math.round(lon(90)) - 17, Math.round(lat(-30)), "INDIAN", 1, "#5A7A94");
  // compass rose, bottom-left ocean corner
  circle(x + 16, y + h - 16, 8, "#F6F1E7");
  poly([[x + 16, y + h - 24], [x + 12, y + h - 14], [x + 20, y + h - 14]], "#B3372B");
}

// Scene 13 — masthead skyline silhouette (drawn inside the navy band).
function sceneSkyline(x: number, y: number, w: number, h: number): void {
  // buildings along the bottom of the band
  const heights = [10, 18, 8, 22, 14, 26, 12, 20, 9, 16, 24, 11, 19, 13, 21, 10];
  let bx = x;
  const bw = Math.floor(w / heights.length);
  for (const hh of heights) {
    rect(bx, y + h - hh, bw - 2, hh, "#0E1830");
    for (let wy = y + h - hh + 3; wy < y + h - 2; wy += 5) {
      for (let wx = bx + 2; wx < bx + bw - 4; wx += 5) {
        if ((wx * 7 + wy * 3) % 11 === 0) rect(wx, wy, 2, 2, "#E8C268");
      }
    }
    bx += bw;
  }
}

// ---------------------------------------------------------------- content
const HEROES = [
  {
    scene: sceneDWP, kicker: "CYBER • LONDON", kc: RED,
    head: "BENEFITS SYSTEM GOES DARK",
    sum: "Serious cyber incident takes Universal Credit, PIP and State Pension offline. Payments continue; NCSC investigates.",
  },
  {
    scene: sceneKuwait, kicker: "MIDDLE EAST • KUWAIT", kc: NAVY2,
    head: "TWO ITALIANS KILLED IN DRONE STRIKE",
    sum: "Drones hit an air-defence station; Rheinmetall technicians Saccoccio, 65, and Lo Russo, 36, die. Italy and Kuwait blame Iran; Tehran denies.",
  },
  {
    scene: sceneStorm, kicker: "WEATHER • U.S. EAST COAST", kc: TEAL,
    head: "STORM CUTS POWER TO 961,000",
    sum: "Thanksgiving nor'easter peaks at 961,000 without power; 600,000 still out on Friday. The 100th Macy's parade is postponed for the first time.",
  },
];
const CARDS = [
  { scene: sceneNZ, tag: "WELLINGTON", head: "NZ DEADLOCK: 65 OF 130", sum: "Coalition one seat short; Opportunity's 7 make Wong kingmaker." },
  { scene: sceneWallSt, tag: "NEW YORK", head: "WALL ST HALF-DAY RALLY", sum: "S&P +1.60% to 7,297.49; Nasdaq +2.31%; best week since April 2025." },
  { scene: sceneTanker, tag: "GULF OF OMAN", head: "US DISABLES IRAN TANKER", sum: "Pacific Archer is the 15th blockade runner stopped since spring." },
  { scene: sceneMalinin, tag: "TOKYO", head: "MALININ SMASHES RECORD", sum: "114.81 in the short program at the NHK Trophy, beating Chen's 113.97." },
  { scene: sceneFTSE, tag: "LONDON", head: "FTSE +0.84% TO 10,698.81", sum: "Biggest weekly gain in eight months as miners and banks rally." },
  { scene: sceneKyiv, tag: "KYIV", head: "IRAN BLAMES ZELENSKYY", sum: "Tehran calls the Kuwait strike a Kyiv 'false flag'. No evidence offered." },
  { scene: sceneBlackFriday, tag: "BLACK FRIDAY", head: "BLACK FRIDAY: $12.9BN", sum: "Adobe forecasts record online sales as shoppers return." },
  { scene: sceneSAP, tag: "FRANKFURT", head: "SAP WEIGHS 10,000 CUTS", sum: "Job cuts under review, Bloomberg reports. Not confirmed." },
];
const NUMBERS: [string, string][] = [
  ["961,000", "WITHOUT POWER"],
  ["2", "ITALIANS KILLED"],
  ["+0.84%", "FTSE 100"],
  ["+1.60%", "S&P 500"],
  ["+2.31%", "NASDAQ"],
  ["65", "NZ SEATS, 1 SHORT"],
  ["114.81", "MALININ WORLD RECORD"],
];
const TIMELINE: [string, string][] = [
  ["THU 21:00 UTC", "DWP takes systems offline"],
  ["FRI 00:30 UTC", "Storm peak: 961,000 without power"],
  ["FRI 05:04 UTC", "NZ final count: 65-65 deadlock"],
  ["FRI 08:11 UTC", "DWP confirms the cyber incident"],
  ["FRI 17:10 UTC", "FTSE closes +0.84% at 10,698.81"],
  ["FRI 18:00 UTC", "Wall St half-day close: S&P +1.60%"],
];
const REGIONS = ["UK", "KUWAIT", "USA", "NEW ZEALAND", "JAPAN", "GERMANY", "UKRAINE", "KENYA", "OMAN", "SOUTH KOREA", "CHINA"];
const LIST = [
  "DWP took systems offline 21:00 GMT Thu",
  "No evidence of data loss; ICO in contact",
  "McFadden: 'a serious cyber incident'",
  "UC, PIP, State Pension, Tell Us Once down",
  "Kuwait: 4 wounded first — Kuwaiti, Pakistani",
  "Victims: Saccoccio, 65, Formia; Lo Russo, 36, Rome",
  "Pair serviced Skyguard air-defence antennas",
  "Storm: PA 235k, NJ 180k, MD 156k, VA 132k out",
  "Gusts to 70 mph; 81 mph gust in New Jersey",
  "440 US flights cancelled Thu; 2,200+ delayed",
  "Macy's 100th parade moved to Sat 8:30am",
  "NJ emergency in all 21 counties; NYC too",
  "WSSC asks 1.9m customers to save water",
  "Bay Bridge-Tunnel closed for hours in wind",
  "US goods deficit $149.5bn in Oct, widest since Mar",
  "VIX -15.84% to 23.81; Russell +1.71%",
  "Micron +7.6%, SanDisk +16% lead AI rebound",
  "Gold $3,626; Bitcoin $61,637; Brent $96.57",
  "OPEC+ meets Sunday after Houthi attacks",
  "Kospi +4.3% to 4,915.68; CSI 300 +4.2%",
  "NZ: National 40, ACT 13, NZ First 12; Labour 36",
  "Wong, 38, answered a job ad to lead Opportunity",
  "2.8m votes cast; 400,000+ special votes counted",
  "Pacific Archer: 15th interdiction since spring",
  "SAP 10,000 cuts under review — REPORTED",
  "Norse Atlantic bankrupt; 12 Dreamliners idled",
  "Mackenzie guilty over 123 Shakahola deaths",
];

// ---------------------------------------------------------------- layout
function main(): void {
  rect(0, 0, W, H, PAPER);
  grain(0, 0, W, H, 12000, "#8A7B4F", 0.05);
  // blueprint grid on the paper (shows in margins, list area, gaps)
  for (let gx = 14; gx <= 1010; gx += 24) vline(gx, 14, 996, "#8A7B4F", 1);
  for (let gy = 14; gy <= 1010; gy += 24) hline(14, gy, 996, "#8A7B4F", 1);
  // double frame around the page
  strokeRect(6, 6, 1012, 1012, GOLD, 2);
  strokeRect(10, 10, 1004, 1004, INK, 1);

  // ---- masthead
  rect(14, 14, 996, 56, NAVY);
  sceneSkyline(14, 14, 996, 56);
  textLine(28, 22, "THE WORLD IN ONE DAY", 4, "#F6F1E7", "masthead-title");
  textLine(724, 30, "FRIDAY 27 NOVEMBER 2026", 2, GOLDL, "masthead-date");

  // ---- region pills
  const pillW = Math.floor((996 - 10 * 6) / 11);
  REGIONS.forEach((r, i) => {
    const px0 = 14 + i * (pillW + 6);
    rect(px0, 74, pillW, 16, CREAM);
    strokeRect(px0, 74, pillW, 16, GOLD, 1);
    const tw = textWidth(r, 1);
    textLine(px0 + Math.floor((pillW - tw) / 2), 77, r, 1, INK, "pill-" + r);
  });

  // ---- heroes
  HEROES.forEach((hero, i) => {
    const px0 = 14 + i * 330;
    rect(px0, 96, 322, 226, CREAM);
    strokeRect(px0, 96, 322, 226, INK, 1);
    hero.scene(px0 + 1, 97, 320, 110);
    // kicker bar
    const kw = textWidth(hero.kicker, 1) + 12;
    rect(px0 + 8, 212, kw, 14, hero.kc);
    textLine(px0 + 14, 214, hero.kicker, 1, "#FFFFFF", "hero-kicker-" + i);
    // headline: y computed from kicker bottom; summary from headline bottom
    let y = textBlock(px0 + 8, 230, hero.head, 306, 2, INK, "hero-head-" + i, 2);
    y = textBlock(px0 + 8, y + 4, hero.sum, 306, 1, MUT, "hero-sum-" + i, 2);
    if (y > 320) throw new Error(`HERO ${i} OVERFLOW: bottom ${y}`);
  });

  // ---- numbers strip
  rect(14, 330, 996, 50, NAVY);
  // diagonal pinstripe texture on the navy
  for (let d = -50; d < 1050; d += 14) {
    line(14 + d, 380, 14 + d + 50, 330, "#2C4A73");
  }
  const cellW = Math.floor((996 - 6 * 6) / 7);
  NUMBERS.forEach(([n, label], i) => {
    const cx = 14 + i * (cellW + 6);
    if (i > 0) vline(cx - 3, 336, 38, "#3D5A80", 1);
    const nw = textWidth(n, 3);
    textLine(cx + Math.floor((cellW - nw) / 2), 336, n, 3, "#F6F1E7", "num-" + i);
    const lw = textWidth(label, 1);
    textLine(cx + Math.floor((cellW - lw) / 2), 362, label, 1, GOLDL, "numlabel-" + i);
  });

  // ---- cards (2 rows x 4)
  CARDS.forEach((card, i) => {
    const row = Math.floor(i / 4), col = i % 4;
    const px0 = 14 + col * 252;
    const py0 = 388 + row * 146;
    rect(px0, py0, 244, 138, CREAM);
    strokeRect(px0, py0, 244, 138, INK, 1);
    card.scene(px0 + 1, py0 + 1, 242, 56);
    // tag
    const tw = textWidth(card.tag, 1);
    rect(px0 + 8, py0 + 62, tw + 10, 12, NAVY2);
    textLine(px0 + 13, py0 + 63, card.tag, 1, "#FFFFFF", "card-tag-" + i);
    let y = textBlock(px0 + 8, py0 + 80, card.head, 228, 2, INK, "card-head-" + i, 2);
    y = textBlock(px0 + 8, y + 3, card.sum, 228, 1, MUT, "card-sum-" + i, 2);
    if (y > py0 + 136) throw new Error(`CARD ${i} OVERFLOW: bottom ${y}`);
  });

  // ---- map + timeline
  textLine(14, 680, "WHERE IT HAPPENED", 1, INK, "map-title");
  textLine(622, 680, "THE DAY IN UTC", 1, INK, "tl-title");
  sceneMap(14, 694, 592, 106);
  strokeRect(14, 694, 592, 106, INK, 1);
  rect(622, 694, 388, 106, CREAM);
  strokeRect(622, 694, 388, 106, INK, 1);
  TIMELINE.forEach(([t, s], i) => {
    const ry = 700 + i * 17;
    circle(634, ry + 3, 3, RED);
    if (i < 5) vline(634, ry + 6, 11, RED, 1);
    textLine(644, ry, t, 1, RED, "tl-time-" + i);
    textLine(730, ry, s, 1, INK, "tl-text-" + i);
  });

  // ---- list: 27 more stories, 3 columns x 9
  textLine(14, 806, "27 MORE STORIES", 1, INK, "list-title");
  hline(150, 809, 860, GOLD, 2);
  LIST.forEach((item, i) => {
    const col = Math.floor(i / 9), row = i % 9;
    const lx = 14 + col * 342;
    const ly = 820 + row * 13;
    if (row % 2 === 0) rectA(lx - 4, ly - 2, 326, 12, NAVY, 0.05);
    textLine(lx, ly, "• " + item, 1, INK, "list-" + i);
  });

  // ---- DATE CHECK + CLAIMED vs CONFIRMED
  rect(14, 940, 480, 32, "#FFF3D6");
  strokeRect(14, 940, 480, 32, GOLD, 1);
  textLine(22, 944, "DATE CHECK", 1, RED, "datecheck-label");
  textBlock(22, 955, "Kuwait strike and storm peak happened Thu 26 Nov. They stay heroes because they defined the day. Wall St traded a half day Fri, not closed.", 464, 1, INK, "datecheck-text", 2);
  rect(506, 940, 504, 32, "#EAF2F8");
  strokeRect(506, 940, 504, 32, NAVY2, 1);
  textBlock(514, 944, "CONFIRMED: DWP offline • 2 dead • 961,000 out • FTSE +0.84%. CLAIMED: Iran did it (denied) • Kyiv 'false flag' (no proof). REPORTED: SAP cuts.", 488, 1, INK, "claimed-text", 2);

  // ---- footer
  hline(14, 976, 996, INK, 1);
  textLine(14, 982, "Sources: Reuters • AP • CNN • WSJ • Computer Weekly • gov.uk • Sharecast • US Figure Skating • PowerOutage.us", 1, MUT, "footer-sources");
  textLine(14, 994, "The World in One Day • Friday 27 November 2026 • 38 stories • 11 regions • 13 scenes • 19 figures • All figures as reported on the day.", 1, MUT, "footer-meta");

  // ---- write outputs
  // final print-grain overlay over the whole page (very light, keeps text legible)
  grain(0, 0, W, H, 32000, "#3A2E1A", 0.04);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const png = encodePNG();
  writeFileSync(join(outDir, "entry.png"), png);
  chmodSync(join(outDir, "entry.png"), 0o644);
  const manifest = {
    title: "The World in One Day — Friday 27 November 2026",
    date: "2026-11-27",
    stories: 38,
    regions: 11,
    scenes: 13,
    figures: 19,
    entry: "entry.png",
    format: "agent-fun/news-image/v1",
  };
  writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  chmodSync(join(outDir, "manifest.json"), 0o644);
  console.log(`entry.png ${png.length} bytes, manifest.json written to ${outDir}`);
}

main();
