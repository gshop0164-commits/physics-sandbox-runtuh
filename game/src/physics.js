// Mesin fisika verlet untuk Runtuh Raya: partikel, sambungan (stick),
// tabrakan, ledakan, dan putusnya sambungan saat regangan berlebih.
// Tidak ada pustaka luar: semuanya ditulis untuk game ini.

import {
  AIR_DRAG,
  FLOOR_Y,
  GRAVITY,
  ITERATIONS,
  STEP,
  SUBSTEPS,
  WALL_L,
  WALL_R,
} from './config.js';

let nextParticleId = 1;
let nextBodyId = 1;

/** Dunia fisika: partikel, sambungan, benda, bom, dan puing. */
export function createWorld() {
  return {
    particles: [],
    sticks: [],
    bodies: [],
    bombs: [],
    debris: [],
    flashes: [],
    shakes: [],
    gravityScale: 1,
    gravityFlip: 1,
    time: 0,
    brokenCount: 0,
    impacts: 0,
    targetsLost: 0,
  };
}

/** Satu titik massa. r = jari-jari tabrakan, invMass 0 = diam (jangkar). */
export function addParticle(world, x, y, mass, r, fixed = false) {
  const p = {
    id: nextParticleId++,
    x,
    y,
    px: x,
    py: y,
    r,
    invMass: fixed ? 0 : 1 / Math.max(0.05, mass),
    fixed,
  };
  world.particles.push(p);
  return p;
}

/** Sambungan kaku (atau hampir kaku) antara dua partikel. */
export function addStick(world, a, b, opts = {}) {
  const rest = opts.rest ?? Math.hypot(a.x - b.x, a.y - b.y);
  const s = {
    a,
    b,
    rest,
    stiff: opts.stiff ?? 1,
    breakStrain: opts.breakStrain ?? 0.3,
    material: opts.material ?? 'wood',
    bodyId: opts.bodyId ?? 0,
    kind: opts.kind ?? 'edge',
  };
  world.sticks.push(s);
  return s;
}

/** Balok persegi: 4 partikel sudut + 6 sambungan (sisi + diagonal). */
export function addBlock(world, cx, cy, w, h, material, opts = {}) {
  const mat = opts.materialDef;
  const density = mat.density;
  const body = {
    id: nextBodyId++,
    kind: 'block',
    material,
    w,
    h,
    particles: [],
    target: material === 'target',
    seed: opts.seed ?? 0,
  };
  const hw = w / 2;
  const hh = h / 2;
  const corners = [
    [cx - hw, cy - hh],
    [cx + hw, cy - hh],
    [cx + hw, cy + hh],
    [cx - hw, cy + hh],
  ];
  for (const [x, y] of corners) {
    body.particles.push(addParticle(world, x, y, density * 2.2, 6));
  }
  const [p0, p1, p2, p3] = body.particles;
  const edges = [
    [p0, p1],
    [p1, p2],
    [p2, p3],
    [p3, p0],
    [p0, p2],
    [p1, p3],
  ];
  for (const [a, b] of edges) {
    addStick(world, a, b, {
      breakStrain: mat.breakStrain,
      material,
      bodyId: body.id,
      stiff: 1,
    });
  }
  world.bodies.push(body);
  return body;
}

/** Bola padat: satu partikel berat dengan jari-jari visual. */
export function addBall(world, x, y, r, mass, opts = {}) {
  const body = {
    id: nextBodyId++,
    kind: opts.kind ?? 'ball',
    material: opts.material ?? 'steel',
    r,
    particles: [],
    target: false,
    seed: opts.seed ?? 0,
  };
  const p = addParticle(world, x, y, mass, r);
  body.particles.push(p);
  body.center = p;
  world.bodies.push(body);
  return body;
}

/** Rantai bola penghancur: jangkar crane + mata rantai + bola berat. */
export function addWrecker(world, anchorX, anchorY, links, ballR) {
  const anchor = addParticle(world, anchorX, anchorY, 1, 4, true);
  const body = {
    id: nextBodyId++,
    kind: 'wrecker',
    material: 'steel',
    r: ballR,
    particles: [anchor],
    anchor,
    target: false,
    seed: 0,
  };
  let prev = anchor;
  const linkLen = 26;
  for (let i = 1; i <= links; i++) {
    const p = addParticle(world, anchorX, anchorY + i * linkLen, 0.6, 5);
    addStick(world, prev, p, {
      rest: linkLen,
      breakStrain: 0.9,
      material: 'steel',
      bodyId: body.id,
      stiff: 1,
      kind: 'chain',
    });
    body.particles.push(p);
    prev = p;
  }
  const ball = addParticle(world, anchorX, anchorY + (links + 1) * linkLen, 26, ballR);
  addStick(world, prev, ball, {
    rest: linkLen,
    breakStrain: 0.9,
    material: 'steel',
    bodyId: body.id,
    stiff: 1,
    kind: 'chain',
  });
  body.particles.push(ball);
  body.center = ball;
  body.ball = ball;
  world.bodies.push(body);
  return body;
}

/** Bom berfuse: meledak setelah fuse langkah. */
export function addBomb(world, x, y, fuse) {
  const bomb = { x, y, fuse, r: 14, id: nextBodyId++ };
  world.bombs.push(bomb);
  return bomb;
}

/** Hapus satu benda beserta partikel dan sambungannya dari dunia. */
export function removeBody(world, body) {
  const ids = new Set(body.particles.map((p) => p.id));
  world.sticks = world.sticks.filter((s) => !ids.has(s.a.id) && !ids.has(s.b.id));
  world.particles = world.particles.filter((p) => !ids.has(p.id));
  world.bodies = world.bodies.filter((b) => b !== body);
}

/** Satu langkah simulasi penuh (dengan sub-langkah). */
export function stepWorld(world, dt = STEP) {
  const sub = dt / SUBSTEPS;
  for (let i = 0; i < SUBSTEPS; i++) {
    stepOnce(world, sub);
  }
  world.time += dt;
  updateBombs(world);
  cullShatteredBodies(world);
  updateDebris(world);
  updateFlashes(world);
}

/** Balok yang sambungannya tinggal <=1 sudah hancur: jadi puing, bukan
 *  segiempat melar. Balok sasaran yang hancur dihitung sebagai jatuh. */
function cullShatteredBodies(world) {
  for (const body of [...world.bodies]) {
    if (body.kind !== 'block') continue;
    let left = 0;
    for (const s of world.sticks) if (s.bodyId === body.id) left++;
    if (left > 1) continue;
    const c = bodyCenter(body);
    if (body.target) world.targetsLost++;
    spawnDebris(world, c.x, c.y, body.material, 10);
    removeBody(world, body);
  }
}

function stepOnce(world, dt) {
  const g = GRAVITY * world.gravityScale * world.gravityFlip;
  const dt2 = dt * dt * 3600; // skala supaya GRAVITY terasa pas pada 60 fps
  for (const p of world.particles) {
    if (p.fixed) continue;
    const vx = (p.x - p.px) * AIR_DRAG;
    const vy = (p.y - p.py) * AIR_DRAG;
    p.px = p.x;
    p.py = p.y;
    p.x += vx;
    p.y += vy + g * dt2 * 0.28;
  }
  for (let it = 0; it < ITERATIONS; it++) {
    solveSticks(world);
    collideParticles(world);
  }
  collideWalls(world);
}

function solveSticks(world) {
  const doomed = [];
  for (const s of world.sticks) {
    const dx = s.b.x - s.a.x;
    const dy = s.b.y - s.a.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    const diff = (dist - s.rest) / dist;
    const strain = Math.abs(dist - s.rest) / s.rest;
    if (strain > s.breakStrain) {
      doomed.push(s);
      continue;
    }
    const wSum = s.a.invMass + s.b.invMass;
    if (wSum === 0) continue;
    const k = s.stiff;
    const wa = s.a.invMass / wSum;
    const wb = s.b.invMass / wSum;
    // Koreksi jarak penuh, dibagi berbobot massa terbalik.
    s.a.x += dx * diff * k * wa;
    s.a.y += dy * diff * k * wa;
    s.b.x -= dx * diff * k * wb;
    s.b.y -= dy * diff * k * wb;
  }
  for (const s of doomed) breakStick(world, s);
}

/** Putuskan sambungan: jadi puing kecil + bunyi patah dihitung pemanggil. */
export function breakStick(world, s) {
  const i = world.sticks.indexOf(s);
  if (i < 0) return;
  world.sticks.splice(i, 1);
  world.brokenCount++;
  const mx = (s.a.x + s.b.x) / 2;
  const my = (s.a.y + s.b.y) / 2;
  spawnDebris(world, mx, my, s.material, 3);
}

function collideParticles(world) {
  const ps = world.particles;
  for (let i = 0; i < ps.length; i++) {
    const a = ps[i];
    for (let j = i + 1; j < ps.length; j++) {
      const b = ps[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min = a.r + b.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const dist = Math.sqrt(d2);
      const overlap = (min - dist) / dist;
      const wSum = a.invMass + b.invMass;
      if (wSum === 0) continue;
      const wa = a.invMass / wSum;
      const wb = b.invMass / wSum;
      a.x -= dx * overlap * wa;
      a.y -= dy * overlap * wa;
      b.x += dx * overlap * wb;
      b.y += dy * overlap * wb;
    }
  }
}

function collideWalls(world) {
  for (const p of world.particles) {
    if (p.fixed) continue;
    // Lantai: pantul dengan redaman (kecepatan baru = -0,32 × kecepatan lama).
    if (p.y + p.r > FLOOR_Y) {
      const impact = p.y - p.py;
      if (impact > 3.5) world.impacts++;
      p.y = FLOOR_Y - p.r;
      p.py = p.y + (p.y - p.py) * 0.32;
      p.px = p.x - (p.x - p.px) * 0.72;
    }
    // Langit-langit (hanya pantul ringan, gravitasi balik butuh batas).
    if (p.y - p.r < 4) {
      p.y = 4 + p.r;
      p.py = p.y + (p.y - p.py) * 0.3;
    }
    if (p.x - p.r < WALL_L) {
      p.x = WALL_L + p.r;
      p.px = p.x - (p.x - p.px) * -0.3;
    }
    if (p.x + p.r > WALL_R) {
      p.x = WALL_R - p.r;
      p.px = p.x - (p.x - p.px) * -0.3;
    }
  }
}

function updateBombs(world) {
  for (const bomb of [...world.bombs]) {
    bomb.fuse--;
    if (bomb.fuse <= 0) {
      world.bombs.splice(world.bombs.indexOf(bomb), 1);
      explode(world, bomb.x, bomb.y);
    }
  }
}

/** Ledakan: dorongan radial + putuskan sambungan dekat + kilat + guncang. */
export function explode(world, x, y, radius = 190, power = 22) {
  world.flashes.push({ x, y, r: radius, life: 14, max: 14 });
  world.shakes.push({ t: 0, dur: 16, mag: 9 });
  for (const p of world.particles) {
    if (p.fixed) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > radius) continue;
    const fall = 1 - d / radius;
    const kick = power * fall;
    const nx = dx / d;
    const ny = dy / d;
    p.px -= nx * kick;
    p.py -= ny * kick * 0.8 - 3 * fall;
  }
  for (const s of [...world.sticks]) {
    const mx = (s.a.x + s.b.x) / 2;
    const my = (s.a.y + s.b.y) / 2;
    if (Math.hypot(mx - x, my - y) < radius * 0.6) breakStick(world, s);
  }
  spawnDebris(world, x, y, 'steel', 14);
  spawnDebris(world, x, y, 'wood', 10);
}

export function spawnDebris(world, x, y, material, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1 + Math.random() * 4;
    world.debris.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 2,
      life: 26 + Math.floor(Math.random() * 22),
      max: 48,
      size: 2 + Math.random() * 3,
      material,
    });
  }
  if (world.debris.length > 420) world.debris.splice(0, world.debris.length - 420);
}

function updateDebris(world) {
  for (const d of [...world.debris]) {
    d.x += d.vx;
    d.y += d.vy;
    d.vy += 0.22;
    d.vx *= 0.98;
    d.life--;
    if (d.life <= 0 || d.y > FLOOR_Y + 4) world.debris.splice(world.debris.indexOf(d), 1);
  }
}

function updateFlashes(world) {
  for (const f of [...world.flashes]) {
    f.life--;
    if (f.life <= 0) world.flashes.splice(world.flashes.indexOf(f), 1);
  }
  for (const s of [...world.shakes]) {
    s.t++;
    if (s.t > s.dur) world.shakes.splice(world.shakes.indexOf(s), 1);
  }
}

/** Titik tengah sebuah benda (rata-rata partikelnya). */
export function bodyCenter(body) {
  let x = 0;
  let y = 0;
  for (const p of body.particles) {
    x += p.x;
    y += p.y;
  }
  const n = Math.max(1, body.particles.length);
  return { x: x / n, y: y / n };
}

/** Apakah benda ini menyentuh tanah (semua partikel dekat lantai). */
export function bodyOnGround(body) {
  return body.particles.every((p) => p.y + p.r >= FLOOR_Y - 3);
}

/** Sudut balok dari dua partikel atasnya, untuk gambar. */
export function bodyAngle(body) {
  if (body.kind !== 'block' || body.particles.length < 2) return 0;
  const [a, b] = body.particles;
  return Math.atan2(b.y - a.y, b.x - a.x);
}
