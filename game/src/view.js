// The chase view: a pseudo-3D projector over the seeded coast. Terrain,
// villages, rings, the runway, storm cells, falling lanterns and the
// aircraft itself are all projected from the same world coordinates the
// flight model flies through, so what the pilot sees is what the sim does.

import { groundAt } from './route.js';
import { clamp } from './rng.js';

export function makeCamera(world) {
  const plane = world.plane;
  const back = 42;
  return {
    x: plane.x - Math.sin(plane.heading) * back,
    z: plane.z - Math.cos(plane.heading) * back,
    alt: plane.alt + 15 - plane.pitch * 30,
    heading: plane.heading,
    pitch: plane.pitch,
  };
}

export function projector(canvas, camera) {
  const focal = canvas.width * 0.92;
  const horizon = canvas.height * 0.44 + camera.pitch * 120;
  const sinH = Math.sin(camera.heading);
  const cosH = Math.cos(camera.heading);
  return function project(x, z, y) {
    const dx = x - camera.x;
    const dz = z - camera.z;
    const forward = dx * sinH + dz * cosH;
    if (forward < 6) return null;
    const right = dx * cosH - dz * sinH;
    return {
      x: canvas.width / 2 + (right / forward) * focal,
      y: horizon - ((y - camera.alt) / forward) * focal,
      forward,
      scale: focal / forward,
    };
  };
}

function drawSky(ctx, canvas, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height * 0.55);
  grad.addColorStop(0, '#141b3d');
  grad.addColorStop(0.55, '#3a3560');
  grad.addColorStop(0.85, '#a35d43');
  grad.addColorStop(1, '#e08e4e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(255,244,214,0.85)';
  for (let i = 0; i < 70; i += 1) {
    const sx = ((i * 173 + world.route.seed * 7) % canvas.width);
    const sy = ((i * 97) % Math.floor(canvas.height * 0.3));
    ctx.globalAlpha = 0.25 + ((i * 13) % 10) / 16;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f4e9c8';
  ctx.beginPath();
  ctx.arc(canvas.width * 0.82, canvas.height * 0.13, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#232a52';
  ctx.beginPath();
  ctx.arc(canvas.width * 0.82 + 10, canvas.height * 0.13 - 5, 19, 0, Math.PI * 2);
  ctx.fill();
}

function terrainColor(route, x, z, y) {
  if (y < 2) return '#24507e';
  const t = clamp(y / 170, 0, 1);
  const hash = Math.abs(Math.sin(Math.floor(x / 140) * 12.9898 + Math.floor(z / 140) * 78.233)) % 1;
  const field = hash > 0.72 ? 16 : hash > 0.45 ? 6 : -6;
  const r = Math.round(40 + t * 78 + field);
  const g = Math.round(56 + t * 54 + field);
  const b = Math.round(38 + t * 26);
  return `rgb(${r},${g},${b})`;
}

function drawTerrain(ctx, canvas, world, project) {
  const route = world.route;
  const cam = world.camera;
  const rows = [];
  let dist = 30;
  while (dist < 2800) { rows.push(dist); dist *= 1.22; }
  const cols = 13;
  const span = 1500;
  const sinH = Math.sin(cam.heading);
  const cosH = Math.cos(cam.heading);
  const grid = rows.map((d) => {
    const row = [];
    for (let c = 0; c <= cols; c += 1) {
      const right = -span + (2 * span * c) / cols;
      const wx = cam.x + sinH * d + cosH * right;
      const wz = cam.z + cosH * d - sinH * right;
      const wy = groundAt(route, wx, wz);
      row.push({ p: project(wx, wz, wy), wx, wz, wy });
    }
    return row;
  });
  for (let r = grid.length - 2; r >= 0; r -= 1) {
    for (let c = 0; c < cols; c += 1) {
      const a = grid[r][c]; const b = grid[r][c + 1];
      const d2 = grid[r + 1][c + 1]; const e = grid[r + 1][c];
      if (!a.p || !b.p || !d2.p || !e.p) continue;
      ctx.fillStyle = terrainColor(route, a.wx, a.wz, a.wy);
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y);
      ctx.lineTo(d2.p.x, d2.p.y); ctx.lineTo(e.p.x, e.p.y);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawRunway(ctx, world, project) {
  const rw = world.route.runway;
  const ground = groundAt(world.route, rw.x, rw.z);
  const corners = [
    project(rw.x - rw.width / 2, rw.z - rw.length / 2, ground + 1),
    project(rw.x + rw.width / 2, rw.z - rw.length / 2, ground + 1),
    project(rw.x + rw.width / 2, rw.z + rw.length / 2, ground + 1),
    project(rw.x - rw.width / 2, rw.z + rw.length / 2, ground + 1),
  ];
  if (corners.some((c) => !c)) return;
  ctx.fillStyle = '#3c3f46';
  ctx.beginPath();
  corners.forEach((c, i) => (i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  const mid1 = project(rw.x, rw.z - rw.length / 2, ground + 1);
  const mid2 = project(rw.x, rw.z + rw.length / 2, ground + 1);
  if (mid1 && mid2) { ctx.moveTo(mid1.x, mid1.y); ctx.lineTo(mid2.x, mid2.y); ctx.stroke(); }
  ctx.setLineDash([]);
  for (let i = -2; i <= 2; i += 1) {
    const lamp = project(rw.x + (i % 2 ? -rw.width / 2 : rw.width / 2), rw.z + i * 110, ground + 3);
    if (lamp) { ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(lamp.x, lamp.y, Math.max(2, lamp.scale * 1.4), 0, Math.PI * 2); ctx.fill(); }
  }
}

function drawVillagesAndRings(ctx, world, project) {
  world.route.villages.forEach((village, index) => {
    const ground = groundAt(world.route, village.x, village.z) + village.baseAlt;
    const center = project(village.x, village.z, ground + 2);
    if (!center) return;
    const active = index === world.activeIndex;
    const r = Math.max(4, village.ringR * center.scale * 0.62);
    ctx.strokeStyle = village.lit ? '#8fe3a0' : active ? '#ffd24d' : 'rgba(255,190,90,0.55)';
    ctx.lineWidth = active ? 4 : 2;
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, r, r * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (active) {
      ctx.strokeStyle = 'rgba(255,210,77,0.35)';
      ctx.beginPath();
      ctx.ellipse(center.x, center.y, r * 1.35, r * 0.46, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 9; i += 1) {
      const lx = village.x + Math.sin(i * 2.4 + index) * village.ringR * 0.9;
      const lz = village.z + Math.cos(i * 1.9 + index * 2) * village.ringR * 0.9;
      const lamp = project(lx, lz, groundAt(world.route, lx, lz) + 4);
      if (!lamp) continue;
      ctx.fillStyle = village.lit ? '#b8ffc4' : '#ffca6a';
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y, Math.max(1.6, lamp.scale * 1.1), 0, Math.PI * 2);
      ctx.fill();
      const hw = Math.max(2, lamp.scale * 2.6);
      ctx.fillStyle = 'rgba(24,20,34,0.85)';
      ctx.fillRect(lamp.x - hw / 2, lamp.y - hw * 0.5, hw, hw * 0.5);
      ctx.fillStyle = village.lit ? '#d8ffd2' : '#ffe9a8';
      ctx.fillRect(lamp.x - hw * 0.18, lamp.y - hw * 0.34, hw * 0.36, hw * 0.2);
    }
    if (center.forward < 1600) {
      ctx.fillStyle = 'rgba(10,12,28,0.72)';
      const label = `${village.name}${village.lit ? ' ✓' : ''}`;
      ctx.font = 'bold 13px system-ui, sans-serif';
      const w = ctx.measureText(label).width + 12;
      ctx.fillRect(center.x - w / 2, center.y - r * 0.34 - 26, w, 18);
      ctx.fillStyle = active ? '#ffd24d' : '#e8e2cf';
      ctx.textAlign = 'center';
      ctx.fillText(label, center.x, center.y - r * 0.34 - 12);
    }
  });
}

function drawCells(ctx, canvas, world, project) {
  for (const cell of world.route.cells) {
    const cx = cell.x + Math.sin(world.time * 0.05 * cell.drift + cell.phase) * 60;
    const cz = cell.z + Math.cos(world.time * 0.04 * cell.drift + cell.phase) * 40;
    const top = project(cx, cz, world.plane.alt + 90);
    if (!top) continue;
    const r = Math.max(20, cell.r * top.scale * 0.62);
    const grad = ctx.createRadialGradient(top.x, top.y, r * 0.1, top.x, top.y, r);
    grad.addColorStop(0, 'rgba(24,26,44,0.72)');
    grad.addColorStop(0.7, 'rgba(34,36,58,0.45)');
    grad.addColorStop(1, 'rgba(34,36,58,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(top.x, top.y, r, r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,190,230,0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 26; i += 1) {
      const rx = top.x + Math.sin(i * 12.9 + world.time * 3) * r * 0.7;
      const ry = top.y + ((i * 37 + world.time * 220) % (r * 0.9));
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 3, ry + 11);
      ctx.stroke();
    }
  }
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(230,238,255,${world.flash})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

function drawLanterns(ctx, world, project) {
  for (const lantern of world.lanterns) {
    const p = project(lantern.x, lantern.z, lantern.y);
    if (!p) continue;
    const s = Math.max(3, p.scale * 2.2);
    if (lantern.chute && !lantern.landed) {
      ctx.strokeStyle = '#e8e2cf';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y - s * 1.6, s * 1.5, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p.x - s * 1.5, p.y - s * 1.6); ctx.lineTo(p.x, p.y);
      ctx.moveTo(p.x + s * 1.5, p.y - s * 1.6); ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    ctx.fillStyle = lantern.landed ? '#8fe3a0' : '#ffca6a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,202,106,0.25)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, s * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.impact && world.screen === 'play' && !world.plane.grounded) {
    const p = project(world.impact.x, world.impact.z, world.impact.y + 2);
    if (p) {
      ctx.strokeStyle = '#ff8a5c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(5, p.scale * 3), 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p.x - 8, p.y); ctx.lineTo(p.x + 8, p.y);
      ctx.moveTo(p.x, p.y - 8); ctx.lineTo(p.x, p.y + 8);
      ctx.stroke();
    }
  }
}

function drawPlane(ctx, canvas, world) {
  const plane = world.plane;
  const cx = canvas.width / 2;
  const cy = canvas.height * 0.62 + plane.pitch * 60;
  const scale = 1 + plane.speed / 240;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.85);
  ctx.scale(scale, scale);
  const wingColor = plane.part && plane.part.id.includes('wing') ? plane.part.color : plane.frame.wing;
  const tailColor = plane.part && plane.part.id.includes('tail') ? plane.part.color : plane.frame.trim;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 52, 92, 11, 0, 0, Math.PI * 2); ctx.fill();
  // Wings with dihedral, seen from behind-above in the chase view.
  ctx.fillStyle = wingColor;
  ctx.beginPath();
  ctx.moveTo(-126, -2); ctx.lineTo(-26, -14); ctx.lineTo(-24, 2); ctx.lineTo(-118, 14);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(126, -2); ctx.lineTo(26, -14); ctx.lineTo(24, 2); ctx.lineTo(118, 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(-126, 8, 100, 4);
  ctx.fillRect(26, 8, 100, 4);
  // Fuselage tapering to the tail.
  ctx.fillStyle = plane.frame.trim;
  ctx.beginPath();
  ctx.moveTo(-13, -30); ctx.lineTo(13, -30); ctx.lineTo(17, 18); ctx.lineTo(7, 42);
  ctx.lineTo(-7, 42); ctx.lineTo(-17, 18);
  ctx.closePath(); ctx.fill();
  // Tailplane and fin.
  ctx.fillStyle = tailColor;
  ctx.beginPath();
  ctx.moveTo(-38, 36); ctx.lineTo(38, 36); ctx.lineTo(30, 48); ctx.lineTo(-30, 48);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4, 20); ctx.lineTo(4, 20); ctx.lineTo(5, 44); ctx.lineTo(-5, 44);
  ctx.closePath(); ctx.fill();
  // Canopy and nose.
  ctx.fillStyle = '#cfeaf7';
  ctx.beginPath(); ctx.ellipse(0, -16, 9, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(-3, -20, 3, 6, 0.3, 0, Math.PI * 2); ctx.fill();
  // Propeller blur at the nose, kept small so it reads as a prop arc.
  ctx.strokeStyle = 'rgba(235,235,225,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, -34, 13, 3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#2c2c34';
  ctx.beginPath(); ctx.arc(0, -34, 3, 0, Math.PI * 2); ctx.fill();
  // Navigation lights: red port, green starboard, white tail.
  ctx.fillStyle = '#ff5c4d';
  ctx.beginPath(); ctx.arc(-124, 4, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5ce08a';
  ctx.beginPath(); ctx.arc(124, 4, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 47, 2.6, 0, Math.PI * 2); ctx.fill();
  // Lantern rack under the fuselage: the visible weight she carries.
  for (let i = 0; i < plane.lanterns; i += 1) {
    const lx = -36 + (i % 7) * 12;
    const ly = 24 + Math.floor(i / 7) * 11;
    ctx.fillStyle = '#ffca6a';
    ctx.beginPath(); ctx.arc(lx, ly, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(60,40,10,0.8)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  if (plane.part) {
    ctx.fillStyle = plane.part.color;
    ctx.fillRect(-126, -2, 12, 15);
    ctx.fillRect(114, -2, 12, 15);
  }
  ctx.restore();
}

export function drawWorld(ctx, canvas, world) {
  world.camera = makeCamera(world);
  const project = projector(canvas, world.camera);
  drawSky(ctx, canvas, world);
  drawTerrain(ctx, canvas, world, project);
  drawRunway(ctx, world, project);
  drawVillagesAndRings(ctx, world, project);
  drawLanterns(ctx, world, project);
  drawCells(ctx, canvas, world, project);
  drawPlane(ctx, canvas, world);
}
