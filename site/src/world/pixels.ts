/** What every hand-drawn canvas shares with the scene: its dither and its two color ramps. */
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const ease = (v: number) => v * v * (3 - 2 * v)
/** 0 before a, 1 after b. */
export const ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a))

/** Canvas pixels are stored back to front. */
export const packed = (hex: number) => (0xff000000 | ((hex & 255) << 16) | (hex & 0xff00) | (hex >> 16)) >>> 0
export const NIGHT = [0x050505, 0x070a14, 0x0c1428, 0x172645, 0x2b437c, 0x5277c8, 0x94b8ff, 0xbfd4ff, 0xdfe9ff, 0xf3f3ef].map(packed)
export const ROSE = [0x050505, 0x120810, 0x26101d, 0x4a2238, 0x7d4560, 0xc97f9b, 0xffb6d0, 0xffd3e0, 0xffe3ec, 0xf3f3ef].map(packed)

/** An 8 by 8 ordered dither: how strong a color has to be to show at this pixel, 0 to 1. */
export const bayer = (x: number, y: number) => {
  const [a, b] = [(x ^ y) & 7, y & 7]
  return ((((a & 1) << 5) | ((b & 1) << 4) | ((a & 2) << 2) | ((b & 2) << 1) | ((a & 4) >> 1) | ((b & 4) >> 2)) + 0.5) / 64
}
