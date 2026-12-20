// Lantern drops: release physics, the chute, the predicted impact marker
// and ring scoring. A drop is also a handling event — the plane that
// released it is lighter than the plane that carried it.

import { groundAt } from './route.js';

export const SCORE_BANDS = [
  { within: 0.3, points: 500, label: 'BULLSEYE' },
  { within: 0.62, points: 350, label: 'IN THE RING' },
  { within: 1.0, points: 200, label: 'ON THE EDGE' },
  { within: 1.7, points: 80, label: 'NEAR MISS' },
];

export function releaseLantern(plane) {
  if (plane.lanterns <= 0) return null;
  plane.lanterns -= 1;
  return {
    x: plane.x, z: plane.z, y: plane.alt - 3,
    vx: Math.sin(plane.heading) * plane.speed * 0.92,
    vz: Math.cos(plane.heading) * plane.speed * 0.92,
    vy: plane.vy - 1.5,
    age: 0,
    chute: false,
    landed: false,
    score: 0,
    label: '',
  };
}

export function stepLantern(lantern, route, wind, dt) {
  if (lantern.landed) return;
  lantern.age += dt;
  if (!lantern.chute && lantern.age > 0.55) lantern.chute = true;
  const fall = lantern.chute ? -6.4 : -16;
  lantern.vy += (fall - lantern.vy) * Math.min(1, dt * 2.4);
  const drag = lantern.chute ? 0.55 : 0.12;
  lantern.vx += (wind.x * 1.6 - lantern.vx) * Math.min(1, dt * drag);
  lantern.vz += (wind.z * 1.6 - lantern.vz) * Math.min(1, dt * drag);
  lantern.x += lantern.vx * dt;
  lantern.z += lantern.vz * dt;
  lantern.y += lantern.vy * dt;
  const ground = groundAt(route, lantern.x, lantern.z);
  if (lantern.y <= ground + 1) {
    lantern.y = ground + 1;
    lantern.landed = true;
  }
}

export function scoreLanding(lantern, village) {
  const d = Math.hypot(lantern.x - village.x, lantern.z - village.z);
  const frac = d / village.ringR;
  for (const band of SCORE_BANDS) {
    if (frac <= band.within) return { points: band.points, label: band.label, metres: Math.round(d) };
  }
  return { points: 0, label: 'LOST TO THE DARK', metres: Math.round(d) };
}

export function predictImpact(plane, route, wind) {
  const ghost = {
    x: plane.x, z: plane.z, y: plane.alt - 3,
    vx: Math.sin(plane.heading) * plane.speed * 0.92,
    vz: Math.cos(plane.heading) * plane.speed * 0.92,
    vy: plane.vy - 1.5, age: 0, chute: false, landed: false,
  };
  for (let i = 0; i < 900 && !ghost.landed; i += 1) stepLantern(ghost, route, wind, 1 / 30);
  return ghost;
}
