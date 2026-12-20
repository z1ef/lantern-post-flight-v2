// Weather in play: the wind a drop feels, the turbulence a cell deals,
// and the damage threshold at which a torn part is replaced by a donor's.

import { cellAt } from './route.js';
import { DONOR_PARTS } from './catalog.js';
import { fitDonorPart } from './aircraft.js';
import { clamp, mulberry32 } from './rng.js';

export function windNow(weather, time) {
  const sway = Math.sin(time * 0.23) * weather.gust * 1.7;
  return { x: weather.windX + sway, z: weather.windZ + Math.cos(time * 0.19) * weather.gust };
}

export function applyWeather(world, dt) {
  const plane = world.plane;
  const hit = cellAt(world.route, plane.x, plane.z, world.time);
  world.inCell = hit;
  if (!hit || plane.grounded) return null;
  const armor = plane.part && plane.part.id === 'badger-skin' ? 0.45 : 1;
  const damage = hit.depth * world.weather.gust * 9.5 * armor * dt;
  plane.hull = clamp(plane.hull - damage, 0, 100);
  plane.bank += Math.sin(world.time * 7.3) * hit.depth * dt * 0.9;
  world.cellDamage += damage;
  if (world.cellDamage > 16 && plane.hull > 4) {
    world.cellDamage = 0;
    const rng = mulberry32(world.route.seed * 31 + plane.partSwaps * 977 + Math.round(world.time));
    const part = DONOR_PARTS[Math.floor(rng() * DONOR_PARTS.length)];
    if (plane.part && plane.part.id === part.id) return null;
    plane.hull = clamp(plane.hull + 6, 0, 100);
    return fitDonorPart(plane, part);
  }
  return null;
}

export function lightningFlash(world) {
  if (!world.inCell) return 0;
  const cycle = (world.time * 0.37 + world.route.seed) % 1;
  return cycle < 0.03 ? 0.5 : cycle < 0.06 ? 0.22 : 0;
}
