// The flight model. Its whole argument: mass is handling. Every lantern
// aboard makes the plane climb slower, turn wider and stall faster; every
// lantern dropped gives some of that back. A donor part fitted after storm
// damage multiplies the same numbers toward its donor airframe's character.

import { clamp } from './rng.js';

export const STEP = 1 / 60;

export function createAircraft(frame, load) {
  return {
    frame,
    x: 0, z: 0, alt: 0,
    heading: 0, pitch: 0, bank: 0,
    speed: 0, vy: 0, throttle: 0,
    lanterns: load.lanterns,
    lanternKg: load.lanternKg,
    fuel: load.fuel,
    hull: 100,
    grounded: true,
    stalled: false,
    part: null,
    partSwaps: 0,
    boostHeat: 0,
  };
}

export function massKg(plane) {
  return plane.frame.emptyKg + plane.lanterns * plane.lanternKg + plane.fuel * 0.72;
}

export function massFraction(plane, load) {
  const full = plane.frame.emptyKg + load.lanterns * load.lanternKg + load.fuel * 0.72;
  return massKg(plane) / full;
}

export function stallSpeed(plane) {
  return 21 * Math.sqrt(massKg(plane) / 520);
}

export function handlingFor(plane, load) {
  const frac = massFraction(plane, load);
  const part = plane.part;
  const rollMul = part ? part.roll : 1;
  const climbMul = part ? part.climb : 1;
  const dragMul = part ? part.drag : 1;
  const climb = plane.frame.climbBase * (1.35 - 0.62 * frac) * climbMul;
  const turnRate = plane.frame.rollBase * (1.5 - 0.85 * frac) * rollMul;
  const topSpeed = plane.frame.cruise * (1.22 - 0.34 * frac) / dragMul;
  let badge = 'NIMBLE';
  if (frac > 0.92) badge = 'HEAVY';
  else if (frac > 0.82) badge = 'STEADY';
  else if (frac > 0.72) badge = 'LIGHT';
  return { frac, climb, turnRate, topSpeed, badge };
}

export function fitDonorPart(plane, part) {
  plane.part = part;
  plane.partSwaps += 1;
  return `${part.name.toUpperCase()} FITTED — ${part.blurb}`;
}

export function stepFlight(plane, controls, load, wind, dt) {
  const handling = handlingFor(plane, load);
  plane.throttle = clamp(plane.throttle + controls.throttleDelta * dt * 0.9, 0, 1);

  const boost = controls.boost && plane.boostHeat < 1 && plane.fuel > 0;
  plane.boostHeat = clamp(plane.boostHeat + (boost ? dt * 0.34 : -dt * 0.22), 0, 1);

  const burn = (0.55 + plane.throttle * 1.5 + (boost ? 1.6 : 0)) * dt;
  plane.fuel = Math.max(0, plane.fuel - burn);
  const thrust = plane.fuel > 0 ? plane.throttle : 0;

  const targetSpeed = handling.topSpeed * (0.35 + 0.75 * thrust) * (boost ? 1.22 : 1);
  plane.speed += (targetSpeed - plane.speed) * Math.min(1, dt * 0.55);
  plane.speed -= plane.pitch * dt * 6.5;

  const bankTarget = controls.bankIn * 1.05;
  plane.bank += (bankTarget - plane.bank) * Math.min(1, dt * 5.2);
  plane.heading += Math.sin(plane.bank) * handling.turnRate * dt * (plane.speed / 46);

  const pitchTarget = controls.pitchIn * 0.42;
  plane.pitch += (pitchTarget - plane.pitch) * Math.min(1, dt * 4.4);

  const stall = stallSpeed(plane);
  plane.stalled = plane.speed < stall && !plane.grounded;
  let vy = Math.sin(plane.pitch) * handling.climb * (plane.speed / 44);
  if (plane.stalled) vy -= 5.5;
  if (plane.grounded && plane.speed > stall * 1.12 && controls.pitchIn > 0.15) {
    plane.grounded = false;
    vy = Math.max(vy, 2.2);
  }
  plane.vy = vy;
  plane.alt += vy * dt;

  const vx = Math.sin(plane.heading) * plane.speed + wind.x;
  const vz = Math.cos(plane.heading) * plane.speed + wind.z;
  plane.x += vx * dt;
  plane.z += vz * dt;
  return handling;
}
