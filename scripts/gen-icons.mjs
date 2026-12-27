/**
 * Generates the PWA icons (PNG) of the yaz logo, without any dependency.
 * Home-made rasterizer: the shapes are painted on an RGBA buffer four times
 * too large, averaged down (anti-aliasing by supersampling), then encoded as
 * PNG through zlib (built into Node).
 *
 *   node scripts/gen-icons.mjs   →  public/icons/icon-192.png, icon-512.png,
 *                                   icon-maskable-512.png, apple-touch-icon.png
 *
 * icon-512.png is also the preview image of shared links (og:image, index.html).
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

// ---------- encodeur PNG minimal (RGBA 8 bits) ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()
const crc32 = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}
function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // profondeur
  ihdr[9] = 6 // couleur RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0 // filtre "None"
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// ---------- rasterizer ----------
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
const TURQUOISE = hex('#10C4A8')
const TURQUOISE_DARK = hex('#04A88F')
const CORAL = hex('#FF6F61')
const WHITE = [255, 255, 255]

function makeCanvas(size) {
  const px = Buffer.alloc(size * size * 4)
  const set = (x, y, [r, g, b]) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return
    const i = (y * size + x) * 4
    px[i] = r
    px[i + 1] = g
    px[i + 2] = b
    px[i + 3] = 255
  }
  /** `colorAt(x, y)` gives the colour of each pixel, so the tile can carry a gradient. */
  const fillRoundedRect = (x0, y0, w, h, rad, colorAt) => {
    for (let y = Math.floor(y0); y < y0 + h; y++)
      for (let x = Math.floor(x0); x < x0 + w; x++) {
        const dx = Math.max(x0 + rad - x, x - (x0 + w - 1 - rad), 0)
        const dy = Math.max(y0 + rad - y, y - (y0 + h - 1 - rad), 0)
        if (dx * dx + dy * dy <= rad * rad) set(x, y, colorAt(x, y))
      }
  }
  // Pixels are tested at their centre (+0.5): tested at their corner, every shape would sit
  // half a pixel off.
  const fillCircle = (cx, cy, r, col) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) set(x, y, col)
      }
  }
  /** Round-ended stroke: circles stamped along sampled points. */
  const stroke = (points, widthPx, col) => {
    const r = widthPx / 2
    for (const [x, y] of points) fillCircle(x, y, r, col)
  }
  return { px, fillRoundedRect, fillCircle, stroke }
}

const lerp = (a, b, t) => a + (b - a) * t
const cubic = (p0, p1, p2, p3, t) => {
  const q = (a, b, c, d) =>
    lerp(lerp(lerp(a, b, t), lerp(b, c, t), t), lerp(lerp(b, c, t), lerp(c, d, t), t), t)
  return [q(p0[0], p1[0], p2[0], p3[0]), q(p0[1], p1[1], p2[1], p3[1])]
}
const linePts = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)])
const cubicPts = (p0, p1, p2, p3, n) => Array.from({ length: n + 1 }, (_, i) => cubic(p0, p1, p2, p3, i / n))

/** The tile background: CSS `linear-gradient(145deg, #10C4A8, #04A88F)`.
 *  At that angle the CSS gradient line starts and ends outside the square; these are its two
 *  ends on a unit square, also used by the favicon in index.html. */
const GRAD_FROM = [0.1006, -0.0705]
const GRAD_TO = [0.8994, 1.0705]
function tileGradient(size) {
  const [dx, dy] = [GRAD_TO[0] - GRAD_FROM[0], GRAD_TO[1] - GRAD_FROM[1]]
  const len2 = dx * dx + dy * dy
  return (x, y) => {
    const u = (x + 0.5) / size - GRAD_FROM[0]
    const v = (y + 0.5) / size - GRAD_FROM[1]
    const t = (u * dx + v * dy) / len2
    return TURQUOISE.map((c, i) => Math.round(lerp(c, TURQUOISE_DARK[i], t)))
  }
}

/** Share of the icon width taken by the 42 units of the mark. One scale for every icon: it
 *  already fits the maskable safe zone (a centred circle of 80% of the width). */
const MARK_WIDTH = 0.646

/** Draws the logo in a `size` square. The shapes are those of `YazMark`
 *  (src/components/Logo.jsx, 42x46 box): keep the two in step. `rad` = corner radius of the
 *  tile (0 = full bleed, for the maskable and apple icons, which must be opaque edge to edge). */
function drawIcon(size, rad) {
  const c = makeCanvas(size)
  c.fillRoundedRect(0, 0, size, size, rad, tileGradient(size))
  const s = (size * MARK_WIDTH) / 42
  // (21, 22.5) is the middle of the painted mark (head top 2.3, base bottom 42.6). The middle of
  // the 42x46 box is (21, 23): centring that would leave the mark slightly high.
  const P = (x, y) => [size / 2 + (x - 21) * s, size / 2 + (y - 22.5) * s]
  const sw = 5.2 * s
  c.stroke(linePts(P(21, 12), P(21, 40), Math.ceil(30 * s)), sw, WHITE) // stem
  c.stroke(cubicPts(P(8, 6), P(8, 16), P(34, 16), P(34, 6), Math.ceil(60 * s)), sw, WHITE) // arms
  c.stroke(linePts(P(12, 40), P(30, 40), Math.ceil(20 * s)), sw, WHITE) // base
  c.fillCircle(...P(21, 7), 4.7 * s, CORAL) // coral head
  return c.px
}

/** Averages k x k blocks with PREMULTIPLIED alpha (no dark fringe along the transparent
 *  corners). */
function downsample(px, size, k) {
  const n = size / k
  const out = Buffer.alloc(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let aSum = 0
      const rgb = [0, 0, 0]
      for (let yy = y * k; yy < (y + 1) * k; yy++)
        for (let xx = x * k; xx < (x + 1) * k; xx++) {
          const i = (yy * size + xx) * 4
          aSum += px[i + 3]
          for (let ch = 0; ch < 3; ch++) rgb[ch] += px[i + ch] * px[i + 3]
        }
      const o = (y * n + x) * 4
      out[o + 3] = Math.round(aSum / (k * k))
      for (let ch = 0; ch < 3; ch++) out[o + ch] = aSum ? Math.round(rgb[ch] / aSum) : 0
    }
  return out
}

const OUT = join(ROOT, 'public', 'icons')
mkdirSync(OUT, { recursive: true })
const SUPERSAMPLING = 4
/** `corner` = corner radius as a share of the side. */
const make = (name, finalSize, corner) => {
  const size = finalSize * SUPERSAMPLING
  const big = drawIcon(size, size * corner)
  writeFileSync(join(OUT, name), encodePng(finalSize, downsample(big, size, SUPERSAMPLING)))
  console.log('✓', name)
}
make('icon-192.png', 192, 9 / 42)
make('icon-512.png', 512, 9 / 42)
// maskable/apple: FULL-BLEED background (opaque edge to edge, the launcher applies its own mask).
make('icon-maskable-512.png', 512, 0)
make('apple-touch-icon.png', 180, 0)
