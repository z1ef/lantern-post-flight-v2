// LANTERN POST II — sortie rules and the game loop. A night mail plane
// carries lanterns up a seeded coast; every drop lightens her and the
// handling answers, storm cells tear parts off and donor parts go on,
// and the sortie ends on the home runway or in the dark.

import { AIRFRAMES, LOADS, MISSIONS, ROUTES, WEATHERS } from './catalog.js';
import { STEP, createAircraft, handlingFor, stepFlight } from './aircraft.js';
import { buildRoute, groundAt } from './route.js';
import { predictImpact, releaseLantern, scoreLanding, stepLantern } from './drops.js';
import { applyWeather, lightningFlash, windNow } from './weather.js';
import { createInput, readControls } from './input.js';
import { createSound } from './sound.js';
import { drawWorld } from './view.js';
import { drawDebrief, drawHud, drawTitle } from './panel.js';
import { stageShot } from './stage.js';
import { clamp } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const sound = createSound();

function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed') || 7);
const shotParam = params.get('shot');

export function newWorld(routeIndex, frameIndex, weatherIndex, loadIndex, missionIndex) {
  const routeDef = ROUTES[routeIndex % ROUTES.length];
  const weather = WEATHERS[weatherIndex % WEATHERS.length];
  const mission = MISSIONS[missionIndex % MISSIONS.length];
  const load = LOADS[loadIndex % LOADS.length];
  const frame = AIRFRAMES[frameIndex % AIRFRAMES.length];
  const route = buildRoute(routeDef, weather, mission);
  const plane = createAircraft(frame, load);
  plane.x = route.runway.x;
  plane.z = route.runway.z - route.length - 60;
  plane.alt = groundAt(route, plane.x, plane.z) + 2;
  plane.heading = 0;
  const timeLimit = mission.id === 'dusk' ? 230 : mission.id === 'long' ? 470 : 360;
  return {
    route, weather, mission, load,
    routeIndex, frameIndex, weatherIndex, loadIndex, missionIndex,
    plane,
    lanterns: [],
    impact: null,
    activeIndex: 0,
    score: 0,
    dropsMade: 0,
    time: 0,
    timeLeft: timeLimit,
    cellDamage: 0,
    inCell: null,
    flash: 0,
    groundBelow: plane.alt,
    message: '',
    messageUntil: 0,
    screen: 'title',
    menuIndex: 0,
    paused: false,
    won: false,
    endReason: '',
    camera: null,
    thunderAt: 0,
  };
}

let world = newWorld(seedParam % 24, seedParam % 6, 1 + (seedParam % 4), 1, seedParam % 8);

function say(message, seconds = 4) {
  world.message = message;
  world.messageUntil = world.time + seconds;
}

function rebuild() {
  const keep = world;
  world = newWorld(keep.routeIndex, keep.frameIndex, keep.weatherIndex, keep.loadIndex, keep.missionIndex);
  world.menuIndex = keep.menuIndex;
  world.screen = 'title';
}

function startSortie() {
  const keep = world;
  world = newWorld(keep.routeIndex, keep.frameIndex, keep.weatherIndex, keep.loadIndex, keep.missionIndex);
  world.screen = 'play';
  say(`${world.route.def.name} — ${world.mission.name}. Throttle up, climb out.`, 5);
  sound.unlock();
}

function endSortie(won, reason) {
  world.won = won;
  world.endReason = reason;
  world.screen = 'debrief';
  if (won) {
    world.score += Math.round(world.plane.fuel) * 4 + Math.round(world.plane.hull) * 3 + Math.round(world.timeLeft) * 2;
    sound.landed();
  }
}

function checkGround() {
  const plane = world.plane;
  const ground = groundAt(world.route, plane.x, plane.z);
  world.groundBelow = ground;
  if (plane.alt > ground + 1.5) return;
  const rw = world.route.runway;
  const onRunway = Math.abs(plane.x - rw.x) < rw.width / 2 + 14 && Math.abs(plane.z - rw.z) < rw.length / 2;
  const gentle = plane.vy > -4.2 && plane.speed < 62;
  plane.alt = ground + 1.5;
  if (!plane.grounded) {
    if (onRunway && gentle && world.activeIndex >= world.route.villages.length) {
      endSortie(true, 'Wheels down on the home strip with the coast lit behind you.');
      return;
    }
    if (onRunway && gentle) {
      plane.grounded = true;
      say('Touched down early — the post is not done. Take off again.', 4);
      return;
    }
    if (gentle && ground > 2) {
      plane.grounded = true;
      plane.hull = clamp(plane.hull - 12, 0, 100);
      say('Rough field landing. She will fly again — barely.', 4);
      return;
    }
    endSortie(false, ground <= 2 ? 'Ditched in the shallows as the light went.' : 'Came down hard on the headland.');
    return;
  }
  if (plane.speed < 2) plane.speed = 0;
}

export function stepWorld(w, controls, dt) {
  const wind = windNow(w.weather, w.time);
  stepFlight(w.plane, controls, w.load, wind, dt);
  w.groundBelow = groundAt(w.route, w.plane.x, w.plane.z);
  const swapMessage = applyWeather(w, dt);
  if (swapMessage && w === world) {
    say(swapMessage, 5);
    sound.clank();
  }
  w.flash = lightningFlash(w);
  for (const lantern of w.lanterns) {
    const wasFlying = !lantern.landed;
    stepLantern(lantern, w.route, wind, dt);
    if (wasFlying && lantern.landed && !lantern.scored) {
      lantern.scored = true;
      lantern.landedAt = w.time;
      const village = w.route.villages[w.activeIndex];
      if (village) {
        const result = scoreLanding(lantern, village);
        lantern.score = result.points;
        if (result.points > 0) {
          village.lit = true;
          village.score = result.points;
          w.score += result.points;
          w.activeIndex += 1;
          if (w === world) {
            say(`${village.name}: ${result.label} +${result.points} (${result.metres} m)`, 4);
            sound.score(result.points);
          }
        } else if (w === world) {
          say(`${result.label} — ${result.metres} m from ${village.name}`, 4);
        }
      }
    }
  }
  w.lanterns = w.lanterns.filter((l) => !l.landed || w.time - (l.landedAt || w.time) < 20);
  w.impact = w.plane.grounded ? null : predictImpact(w.plane, w.route, wind);
  w.time += dt;
  if (w === world && w.screen === 'play') {
    w.timeLeft -= dt;
    checkGround();
    if (w.timeLeft <= 0) endSortie(false, 'Dark fell with villages still unlit.');
    if (w.plane.hull <= 0) endSortie(false, 'The storm took her apart piece by piece.');
    if (w.plane.fuel <= 0 && w.plane.grounded && w.plane.speed < 3) endSortie(false, 'Glided in on fumes, short of the strip.');
    if (w.activeIndex >= w.route.villages.length && !w.announcedHome) {
      w.announcedHome = true;
      say('Every village lit — home runway ahead. Land gentle.', 5);
    }
    if (w.activeIndex >= w.route.villages.length && !w.plane.grounded) {
      const rw = w.route.runway;
      const distHome = Math.hypot(w.plane.x - rw.x, w.plane.z - rw.z);
      const heightHome = w.plane.alt - groundAt(w.route, rw.x, rw.z);
      if (distHome < 1400 && w.time > (w.approachAt || 0)) {
        w.approachAt = w.time + 6;
        const glide = heightHome > distHome * 0.16 ? 'high — ease the nose down' : heightHome < distHome * 0.05 ? 'low — add a touch of throttle' : 'on the glidepath';
        say(`Final approach: ${glide}, ${Math.round(w.plane.speed * 1.94)} kt — touch down under 120 kt`, 4);
      }
    }
  }
}

function handleTitleInput() {
  const k = input.keys;
  if (input.cycleQueued) {
    world.menuIndex = (world.menuIndex + input.cycleQueued + 5) % 5;
    input.cycleQueued = 0;
  }
  if (k.has('arrowup') && !world.menuLatch) { world.menuIndex = (world.menuIndex + 4) % 5; world.menuLatch = true; }
  if (k.has('arrowdown') && !world.menuLatch) { world.menuIndex = (world.menuIndex + 1) % 5; world.menuLatch = true; }
  if (!k.has('arrowup') && !k.has('arrowdown')) world.menuLatch = false;
  const change = (k.has('arrowright') ? 1 : 0) - (k.has('arrowleft') ? 1 : 0);
  if (change && !world.changeLatch) {
    world.changeLatch = true;
    if (world.menuIndex === 0) world.routeIndex = (world.routeIndex + change + 24) % 24;
    if (world.menuIndex === 1) world.frameIndex = (world.frameIndex + change + 6) % 6;
    if (world.menuIndex === 2) world.weatherIndex = (world.weatherIndex + change + 5) % 5;
    if (world.menuIndex === 3) world.loadIndex = (world.loadIndex + change + 4) % 4;
    if (world.menuIndex === 4) world.missionIndex = (world.missionIndex + change + 8) % 8;
    rebuild();
  }
  if (!change) world.changeLatch = false;
  if (input.confirmQueued) { input.confirmQueued = false; startSortie(); }
}

function handlePlayInput(controls) {
  if (input.dropQueued) {
    input.dropQueued = false;
    const lantern = releaseLantern(world.plane);
    if (lantern) {
      world.lanterns.push(lantern);
      world.dropsMade += 1;
      const handling = handlingFor(world.plane, world.load);
      say(`Lantern away — ${world.plane.lanterns} left, handling ${handling.badge}`, 2.6);
      sound.drop();
    } else {
      say('Rack empty — the rest is flying home.', 3);
    }
  }
  if (input.pauseQueued) { input.pauseQueued = false; world.paused = !world.paused; }
  if (input.muteQueued) { input.muteQueued = false; sound.setMuted(!sound.isMuted()); }
  if (world.inCell && world.time > world.thunderAt) {
    world.thunderAt = world.time + 3.5;
    sound.thunder();
  }
  if (world.plane.stalled && Math.floor(world.time * 2) % 2 === 0) sound.alarm();
  sound.engine(world.plane.throttle, world.plane.speed, world.plane.grounded);
  return controls;
}

if (shotParam) {
  world.screen = 'play';
  stageShot(shotParam, world, stepWorld);
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (world.screen === 'title') handleTitleInput();
  if (world.screen === 'debrief' && input.confirmQueued) {
    input.confirmQueued = false;
    rebuild();
  }
  if (world.screen === 'play' && !world.paused && !shotParam) {
    accumulator += elapsed;
    const controls = handlePlayInput(readControls(input, canvas));
    while (accumulator >= STEP) {
      stepWorld(world, controls, STEP);
      accumulator -= STEP;
      if (world.screen !== 'play') break;
    }
  }
  drawWorld(ctx, canvas, world);
  if (world.screen === 'play') drawHud(ctx, canvas, world);
  if (world.screen === 'title') drawTitle(ctx, canvas, world);
  if (world.screen === 'debrief') { drawHud(ctx, canvas, world); drawDebrief(ctx, canvas, world); }
  if (world.paused && world.screen === 'play') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd24d';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('PAUSED — P to resume', canvas.width / 2, canvas.height / 2);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__game = world;
Object.defineProperty(window, '__world', { get: () => world });
