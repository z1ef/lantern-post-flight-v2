// Seeded route building: a lantern-lit coast of villages, rings, storm
// cells and one home runway, all derived from the route's seed so a given
// route flies identically for every pilot who picks it.

import { mulberry32, rangeFrom } from './rng.js';

const VILLAGE_NAMES = [
  'Tern Hollow', 'Moth Bay', 'Gull Steps', 'Ember Wick', 'Salt Ferry',
  'Amber Quay', 'Velvet Shoal', 'Cinder Cove', 'Willow Ford', 'Beacon Row',
  'Harbor Light', 'Lantern End', 'Kelp Yard', 'Dusk Market', 'Pale Jetty',
];

export function buildRoute(routeDef, weather, mission) {
  const rng = mulberry32(routeDef.seed * 7919 + weather.cells * 131);
  const legs = routeDef.legs + (mission.id === 'long' ? 2 : 0);
  const villages = [];
  let x = 0;
  let z = 900;
  for (let i = 0; i < legs; i += 1) {
    x += rangeFrom(rng, -620, 620);
    z += rangeFrom(rng, 780, 1150);
    const ridgeLift = mission.id === 'climb' ? i * 26 : 0;
    villages.push({
      name: VILLAGE_NAMES[(routeDef.seed + i * 3) % VILLAGE_NAMES.length],
      x: Math.round(x),
      z: Math.round(z),
      ringR: mission.id === 'fragile' ? 52 : 64,
      baseAlt: Math.round(ridgeLift + rangeFrom(rng, 0, 40)),
      lit: false,
      score: 0,
    });
  }
  const runway = { x: Math.round(x * 0.4), z: Math.round(z + 1250), heading: 0, length: 620, width: 90 };
  const cells = [];
  for (let i = 0; i < weather.cells; i += 1) {
    const near = villages[Math.floor(rng() * villages.length)];
    cells.push({
      x: Math.round(near.x + rangeFrom(rng, -420, 420)),
      z: Math.round(near.z + rangeFrom(rng, -300, 300)),
      r: Math.round(rangeFrom(rng, 340, 560)),
      drift: rangeFrom(rng, 0.4, 1.4),
      phase: rng() * Math.PI * 2,
    });
  }
  return {
    def: routeDef,
    villages,
    runway,
    cells,
    ridge: routeDef.ridge,
    seed: routeDef.seed,
    length: runway.z + 400,
  };
}

export function groundAt(route, x, z) {
  const coast = Math.sin(z * 0.00042 + route.seed) * 46 + Math.cos(x * 0.0009) * 22;
  const ridge = Math.max(0, Math.sin(z * 0.00031 + 1.7)) * 120 * route.ridge;
  const hills = Math.sin(x * 0.004 + z * 0.0021) * 9 + Math.cos(z * 0.005) * 6;
  const sea = x < -900 ? -14 : 0;
  return Math.max(sea, coast + ridge + hills + 18);
}

export function isSea(route, x, z) {
  return groundAt(route, x, z) < 2;
}

export function cellAt(route, x, z, time) {
  for (const cell of route.cells) {
    const cx = cell.x + Math.sin(time * 0.05 * cell.drift + cell.phase) * 60;
    const cz = cell.z + Math.cos(time * 0.04 * cell.drift + cell.phase) * 40;
    const d = Math.hypot(x - cx, z - cz);
    if (d < cell.r) return { cell, depth: 1 - d / cell.r, cx, cz };
  }
  return null;
}
