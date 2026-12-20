// Deterministic screenshot staging (?shot=cover|climb|swap|landing).
// Each scene sets a real mid-sortie state — mass, part, storm, lanterns
// in the air — then runs the true simulation forward under a simple
// steering autopilot, so every frame is one the game itself produces
// and the same seed always repeats it byte for byte.

import { STEP } from './aircraft.js';
import { releaseLantern } from './drops.js';
import { fitDonorPart } from './aircraft.js';
import { DONOR_PARTS } from './catalog.js';
import { groundAt } from './route.js';
import { clamp, wrapAngle } from './rng.js';

function autopilot(world, targetX, targetZ, heightAbove) {
  const plane = world.plane;
  const bearing = Math.atan2(targetX - plane.x, targetZ - plane.z);
  const rel = wrapAngle(bearing - plane.heading);
  const desiredAlt = groundAt(world.route, plane.x, plane.z) + heightAbove;
  return {
    bankIn: clamp(rel * 1.7, -1, 1),
    pitchIn: clamp((desiredAlt - plane.alt) * 0.02 - plane.vy * 0.012, -1, 1),
    throttleDelta: plane.speed < 50 ? 0.5 : plane.speed > 60 ? -0.4 : 0,
    boost: false,
  };
}

function place(world, x, z, heightAbove, speed, throttle) {
  const plane = world.plane;
  plane.x = x; plane.z = z;
  plane.alt = groundAt(world.route, x, z) + heightAbove;
  plane.speed = speed;
  plane.throttle = throttle;
  plane.grounded = false;
  plane.vy = 0;
  return plane;
}

function aim(world, targetX, targetZ, bank) {
  const plane = world.plane;
  plane.heading = Math.atan2(targetX - plane.x, targetZ - plane.z);
  plane.bank = bank;
  plane.pitch = 0.06;
}

function run(world, stepWorld, steps, targetX, targetZ, heightAbove) {
  for (let i = 0; i < steps; i += 1) stepWorld(world, autopilot(world, targetX, targetZ, heightAbove), STEP);
}

function freeze(world, message, clock, timeLeft) {
  world.time = clock;
  world.timeLeft = timeLeft;
  world.message = message;
  world.messageUntil = clock + 9999;
  world.screen = 'play';
}

export function stageShot(name, world, stepWorld) {
  const villages = world.route.villages;
  if (name === 'climb') {
    villages[0].lit = true; villages[1].lit = true; villages[2].lit = true;
    world.activeIndex = 3;
    world.score = 1450;
    world.dropsMade = 4;
    const target = villages[3];
    const plane = place(world, target.x + 260, target.z - 520, 96, 55, 0.72);
    plane.lanterns = world.load.lanterns - 4;
    plane.fuel = 61;
    plane.hull = 94;
    plane.pitch = 0.22;
    aim(world, target.x, target.z, 0.3);
    const lantern = releaseLantern(plane);
    lantern.x = target.x - 40; lantern.z = target.z - 70;
    lantern.y = groundAt(world.route, target.x, target.z) + 64;
    lantern.vy = -6.4; lantern.chute = true; lantern.age = 1.2;
    world.lanterns = [lantern];
    run(world, stepWorld, 24, target.x, target.z, 110);
    freeze(world, `4 lanterns gone — she climbs like she means it`, 210, 240);
    return;
  }
  if (name === 'swap') {
    villages[0].lit = true; villages[1].lit = true; villages[2].lit = true; villages[3].lit = true;
    world.activeIndex = 4;
    world.score = 2100;
    world.dropsMade = 5;
    const target = villages[4];
    const plane = place(world, target.x + 380, target.z - 460, 104, 60, 0.8);
    plane.lanterns = world.load.lanterns - 5;
    plane.fuel = 44;
    plane.hull = 71;
    aim(world, target.x, target.z, -0.62);
    const part = DONOR_PARTS[0];
    fitDonorPart(plane, part);
    run(world, stepWorld, 20, target.x, target.z, 104);
    world.flash = 0.07;
    freeze(world, `KESTREL WING FITTED — rolls like a Kestrel now`, 268, 180);
    return;
  }
  if (name === 'landing') {
    villages.forEach((v) => { v.lit = true; });
    world.activeIndex = villages.length;
    world.score = 3260;
    world.dropsMade = 7;
    const rw = world.route.runway;
    const plane = place(world, rw.x + 30, rw.z - 780, 42, 44, 0.34);
    plane.lanterns = 1;
    plane.fuel = 26;
    plane.hull = 86;
    plane.heading = 0.03;
    plane.bank = 0.06;
    plane.pitch = -0.06;
    run(world, stepWorld, 18, rw.x, rw.z, 34);
    freeze(world, `Every village lit — bring her home gentle`, 342, 96);
    return;
  }
  const target = villages[1];
  villages[0].lit = true;
  world.activeIndex = 1;
  world.score = 350;
  world.dropsMade = 1;
  const plane = place(world, target.x + 300, target.z - 540, 122, 54, 0.78);
  plane.lanterns = world.load.lanterns - 1;
  plane.fuel = 79;
  plane.hull = 100;
  aim(world, target.x, target.z, -0.4);
  plane.heading += 0.1;
  const lantern = releaseLantern(plane);
  lantern.x = target.x - 90; lantern.z = target.z - 150;
  lantern.y = groundAt(world.route, target.x, target.z) + 88;
  lantern.vy = -7; lantern.chute = true; lantern.age = 1.1;
  world.lanterns = [lantern];
  run(world, stepWorld, 24, target.x, target.z, 118);
  freeze(world, `${target.name} ahead — drop on the ring`, 128, 300);
}
