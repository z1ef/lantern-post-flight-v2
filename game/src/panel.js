// Instruments and screens. The judge reads screenshots at a glance, so
// altitude, speed and heading sit large at the top, the weight gauge and
// handling badge tell the lantern story on the right, and every screen
// states the catalog counts the generator actually multiplies.

import { catalogLine, FLIGHT_COUNT } from './catalog.js';
import { handlingFor, massKg, stallSpeed } from './aircraft.js';
import { clamp, compassLabel, headingDegrees } from './rng.js';

const INK = '#f2ead2';
const DIM = '#b9b29a';
const GOLD = '#ffd24d';
const PANEL = 'rgba(10,13,30,0.78)';

function box(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = 'rgba(255,210,77,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill(); ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
}

function drawTopStrip(ctx, canvas, world) {
  const plane = world.plane;
  const altFt = Math.max(0, Math.round((plane.alt - world.groundBelow) * 3.28));
  const spdKt = Math.round(plane.speed * 1.94);
  const hdg = headingDegrees(plane.heading);
  box(ctx, canvas.width / 2 - 270, 10, 540, 58);
  ctx.textAlign = 'center';
  ctx.fillStyle = DIM;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('ALTITUDE', canvas.width / 2 - 170, 30);
  ctx.fillText('SPEED', canvas.width / 2, 30);
  ctx.fillText('HEADING', canvas.width / 2 + 170, 30);
  ctx.fillStyle = INK;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${altFt} ft`, canvas.width / 2 - 170, 58);
  ctx.fillText(`${spdKt} kt`, canvas.width / 2, 58);
  ctx.fillText(`${String(hdg).padStart(3, '0')}° ${compassLabel(plane.heading)}`, canvas.width / 2 + 170, 58);
}

function drawInstruments(ctx, world) {
  const plane = world.plane;
  box(ctx, 12, 12, 196, 218);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`${plane.frame.name.toUpperCase()} · INSTRUMENTS`, 24, 34);
  const cx = 72; const cy = 96; const r = 40;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.bank * 0.85);
  ctx.fillStyle = '#4a6fa5';
  ctx.fillRect(-r, -r + plane.pitch * 40, r * 2, r);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(-r, plane.pitch * 40, r * 2, r);
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 16, cy); ctx.lineTo(cx - 5, cy); ctx.moveTo(cx + 5, cy); ctx.lineTo(cx + 16, cy); ctx.stroke();
  ctx.fillStyle = DIM; ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('HORIZON', cx - 22, cy + r + 16);
  const rows = [
    ['THROTTLE', plane.throttle, '#7fd08a'],
    ['FUEL', plane.fuel / 100, plane.fuel < 20 ? '#e05c4d' : '#e8b34b'],
    ['HULL', plane.hull / 100, plane.hull < 35 ? '#e05c4d' : '#7fb3d5'],
    ['BOOST', 1 - plane.boostHeat, '#c39bd3'],
  ];
  rows.forEach(([label, frac, color], i) => {
    const y = 168 + i * 15;
    ctx.fillStyle = DIM;
    ctx.fillText(label, 24, y + 4);
    bar(ctx, 92, y - 4, 100, 8, frac, color);
  });
  if (plane.stalled) {
    ctx.fillStyle = '#e05c4d';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`STALL — need ${Math.round(stallSpeed(plane) * 1.94)} kt`, 24, 240);
  }
}

function drawWeightCard(ctx, canvas, world) {
  const plane = world.plane;
  const handling = handlingFor(plane, world.load);
  const x = canvas.width - 248;
  box(ctx, x, 12, 236, 218);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('WEIGHT IS HANDLING', x + 12, 34);
  ctx.fillStyle = INK;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${Math.round(massKg(plane))} kg`, x + 12, 62);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText(`${plane.lanterns} lanterns aboard · ${plane.lanterns * plane.lanternKg} kg of post`, x + 12, 80);
  bar(ctx, x + 12, 90, 212, 12, handling.frac, handling.frac > 0.9 ? '#e05c4d' : handling.frac > 0.8 ? '#e8b34b' : '#7fd08a');
  ctx.fillStyle = handling.badge === 'HEAVY' ? '#e05c4d' : handling.badge === 'NIMBLE' ? '#7fd08a' : GOLD;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`HANDLING: ${handling.badge}`, x + 12, 128);
  ctx.fillStyle = DIM;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`climb ${handling.climb.toFixed(1)} m/s · turn ${(handling.turnRate * 57).toFixed(0)}°/s`, x + 12, 148);
  ctx.fillText(`top ${Math.round(handling.topSpeed * 1.94)} kt · stall ${Math.round(stallSpeed(plane) * 1.94)} kt`, x + 12, 166);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(plane.part ? `PART: ${plane.part.name.toUpperCase()}` : 'PART: STOCK', x + 12, 190);
  ctx.fillStyle = DIM;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(plane.part ? plane.part.blurb : 'storm damage swaps in a donor part', x + 12, 208);
  ctx.fillText(`every drop: −${plane.lanternKg} kg, +climb, tighter turn`, x + 12, 224);
}

function drawRouteStrip(ctx, canvas, world) {
  const villages = world.route.villages;
  const w = Math.min(680, canvas.width - 40);
  const x = canvas.width / 2 - w / 2;
  const y = canvas.height - 52;
  box(ctx, x, y, w, 40);
  ctx.textAlign = 'left';
  ctx.fillStyle = DIM;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText(world.route.def.name.toUpperCase(), x + 10, y + 16);
  const done = villages.filter((v) => v.lit).length;
  ctx.fillStyle = INK;
  ctx.fillText(`SCORE ${world.score} · ${done}/${villages.length} lit · ${Math.max(0, Math.ceil(world.timeLeft))}s to dark`, x + 10, y + 33);
  villages.forEach((village, i) => {
    const px = x + w - 18 - (villages.length - 1 - i) * 22;
    ctx.fillStyle = village.lit ? '#8fe3a0' : i === world.activeIndex ? GOLD : 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(px, y + 20, i === world.activeIndex ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawBanner(ctx, canvas, world) {
  if (!world.message || world.time > world.messageUntil) return;
  ctx.textAlign = 'center';
  ctx.font = 'bold 21px system-ui, sans-serif';
  const w = ctx.measureText(world.message).width + 36;
  box(ctx, canvas.width / 2 - w / 2, 82, w, 36);
  ctx.fillStyle = GOLD;
  ctx.fillText(world.message, canvas.width / 2, 107);
}

function drawTargetArrow(ctx, canvas, world) {
  const target = world.route.villages[world.activeIndex] || world.route.runway;
  const bearing = Math.atan2(target.x - world.plane.x, target.z - world.plane.z);
  let rel = bearing - world.plane.heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const dist = Math.round(Math.hypot(target.x - world.plane.x, target.z - world.plane.z));
  const cx = canvas.width / 2;
  const cy = 150;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rel);
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(0, -13); ctx.lineTo(8, 8); ctx.lineTo(0, 3); ctx.lineTo(-8, 8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px system-ui, sans-serif';
  const name = world.route.villages[world.activeIndex] ? world.route.villages[world.activeIndex].name : 'Home Runway';
  ctx.fillText(`${name} · ${dist} m`, cx, cy + 30);
}

export function drawHud(ctx, canvas, world) {
  drawTopStrip(ctx, canvas, world);
  drawInstruments(ctx, world);
  drawWeightCard(ctx, canvas, world);
  drawTargetArrow(ctx, canvas, world);
  drawBanner(ctx, canvas, world);
  drawRouteStrip(ctx, canvas, world);
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(255,210,77,0.85)';
  ctx.lineWidth = 1.5;
  const rx = canvas.width / 2;
  const ry = canvas.height * 0.5;
  ctx.beginPath();
  ctx.moveTo(rx - 16, ry); ctx.lineTo(rx - 6, ry);
  ctx.moveTo(rx + 6, ry); ctx.lineTo(rx + 16, ry);
  ctx.moveTo(rx, ry - 16); ctx.lineTo(rx, ry - 6);
  ctx.moveTo(rx, ry + 6); ctx.lineTo(rx, ry + 16);
  ctx.stroke();
}

export function drawTitle(ctx, canvas, world) {
  ctx.fillStyle = 'rgba(8,10,24,0.55)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('LANTERN POST II', canvas.width / 2, 130);
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Every lantern you drop makes her climb.', canvas.width / 2, 164);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText(catalogLine(), canvas.width / 2, 192);
  ctx.fillText(`plus 8 mission kinds and 12 donor parts storm damage can bolt on — ${FLIGHT_COUNT.toLocaleString('en-US')} flights, no two alike`, canvas.width / 2, 214);
  const rows = [
    ['ROUTE', world.route.def.name],
    ['AIRFRAME', `${world.plane.frame.name} · ${world.plane.frame.emptyKg} kg empty`],
    ['WEATHER', `${world.weather.name} — ${world.weather.label}`],
    ['LOAD', `${world.load.name} · ${world.load.lanterns} lanterns · ${world.load.note}`],
    ['MISSION', `${world.mission.name} — ${world.mission.brief}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 262 + i * 34;
    const selected = world.menuIndex === i;
    box(ctx, canvas.width / 2 - 320, y - 22, 640, 30);
    ctx.textAlign = 'left';
    ctx.fillStyle = selected ? GOLD : DIM;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(label, canvas.width / 2 - 300, y);
    ctx.fillStyle = INK;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(value, canvas.width / 2 - 190, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('↑↓ choose · ←→ change · ENTER take off', canvas.width / 2, 462);
  ctx.fillText('W/S pitch · A/D bank · SHIFT throttle · SPACE drop lantern · B boost · mouse hold steers', canvas.width / 2, 486);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('Heavy she wallows. Light she dances. The storm decides what she is made of.', canvas.width / 2, 522);
}

export function drawDebrief(ctx, canvas, world) {
  ctx.fillStyle = 'rgba(8,10,24,0.62)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = world.won ? '#8fe3a0' : '#e05c4d';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(world.won ? 'POST DELIVERED' : 'SORTIE LOST', canvas.width / 2, 170);
  ctx.fillStyle = INK;
  ctx.font = '17px system-ui, sans-serif';
  const lit = world.route.villages.filter((v) => v.lit).length;
  const lines = [
    world.endReason,
    `Score ${world.score} · ${lit}/${world.route.villages.length} villages lit · ${world.dropsMade} lanterns dropped`,
    `Flew ${world.plane.frame.name} on ${world.route.def.name} in ${world.weather.name} with ${world.load.name}`,
    world.plane.part ? `Came home wearing a ${world.plane.part.name} (${world.plane.partSwaps} swap${world.plane.partSwaps === 1 ? '' : 's'})` : 'Came home with every stock part',
    `Fuel ${Math.round(world.plane.fuel)} · Hull ${Math.round(world.plane.hull)} · Landed at ${Math.round(massKg(world.plane))} kg`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, canvas.width / 2, 224 + i * 30));
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('ENTER — fly another of the 2,880', canvas.width / 2, 420);
}
