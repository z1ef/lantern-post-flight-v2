// Seeded randomness and small numeric helpers shared by every system.
// One mulberry32 stream per route keeps a sortie identical on every load.

export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function wrapAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function pickFrom(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

export function rangeFrom(rng, low, high) {
  return low + rng() * (high - low);
}

export function compassLabel(headingRad) {
  const deg = ((headingRad * 180) / Math.PI % 360 + 360) % 360;
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return points[Math.round(deg / 45) % 8];
}

export function headingDegrees(headingRad) {
  return Math.round(((headingRad * 180) / Math.PI % 360 + 360) % 360);
}
