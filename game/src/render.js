// Gambar dunia Runtuh Raya di canvas: langit, tanah, balok bertekstur,
// rantai crane, bola, bom, puing, kilat ledakan, dan penanda misi.

import { FLOOR_Y, MATERIALS, VIEW_H, VIEW_W } from './config.js';
import { bodyAngle, bodyCenter } from './physics.js';

/** Gambar satu frame penuh. ctx sudah diskalakan ke ukuran logis. */
export function drawWorld(ctx, world, ui) {
  drawSky(ctx);
  drawBackdrop(ctx, world);
  drawFloor(ctx);
  drawBodies(ctx, world);
  drawBombs(ctx, world);
  drawDebris(ctx, world);
  drawFlashes(ctx, world);
  drawMissionMarks(ctx, world, ui);
}

function drawSky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#1c2b4a');
  g.addColorStop(0.55, '#3a5a7d');
  g.addColorStop(0.8, '#c98a4b');
  g.addColorStop(1, '#e8b06a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Matahari sore.
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(150, 120, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,217,138,0.25)';
  ctx.beginPath();
  ctx.arc(150, 120, 70, 0, Math.PI * 2);
  ctx.fill();
  // Awan tipis.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (const [x, y, w] of [
    [420, 90, 130],
    [700, 150, 170],
    [1020, 80, 120],
  ]) {
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBackdrop(ctx, world) {
  // Siluet kota jauh dan crane.
  ctx.fillStyle = 'rgba(20,28,48,0.55)';
  const city = [
    [40, 420, 70, 320],
    [130, 480, 60, 260],
    [210, 440, 90, 300],
    [1120, 460, 80, 280],
    [1210, 500, 60, 240],
  ];
  for (const [x, y, w, h] of city) ctx.fillRect(x, y, w, h);
  // Menara crane.
  ctx.fillStyle = '#2c3444';
  ctx.fillRect(872, 40, 16, 120);
  ctx.fillRect(760, 40, 140, 14);
  ctx.fillStyle = '#f2b234';
  ctx.fillRect(756, 30, 148, 10);
  ctx.fillStyle = '#2c3444';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('CRANE', 772, 84);
  void world;
}

function drawFloor(ctx) {
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.fillStyle = '#6d5844';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, 6);
  ctx.fillStyle = '#4a3a28';
  for (let x = 24; x < VIEW_W; x += 72) {
    ctx.fillRect(x, FLOOR_Y + 18, 34, 4);
    ctx.fillRect(x + 10, FLOOR_Y + 40, 22, 4);
  }
  // Garis gawang misi jembatan: zona seberang.
  ctx.fillStyle = 'rgba(80,200,120,0.25)';
  ctx.fillRect(980, FLOOR_Y - 140, 220, 140);
  ctx.strokeStyle = 'rgba(120,230,150,0.8)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(980, FLOOR_Y - 140, 220, 140);
  ctx.setLineDash([]);
  ctx.fillStyle = '#b8f5c8';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('SEBERANG', 1020, FLOOR_Y - 150);
}

function drawBodies(ctx, world) {
  for (const body of world.bodies) {
    if (body.kind === 'block') drawBlock(ctx, body);
    else if (body.kind === 'wrecker') drawWrecker(ctx, body);
    else if (body.kind === 'egg') drawEgg(ctx, body);
    else drawBallBody(ctx, body);
  }
}

function drawBlock(ctx, body) {
  const mat = MATERIALS[body.material];
  const c = bodyCenter(body);
  const ang = bodyAngle(body);
  // Balok digambar sebagai persegi kaku (pusat + sudut dari partikelnya),
  // supaya balok yang sedang runtuh tetap terlihat utuh; balok yang
  // sambungannya habis sudah diubah jadi puing oleh mesin fisika.
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(ang);
  ctx.fillStyle = mat.color;
  ctx.fillRect(-body.w / 2, -body.h / 2, body.w, body.h);
  ctx.lineWidth = 2;
  ctx.strokeStyle = mat.edge;
  ctx.strokeRect(-body.w / 2, -body.h / 2, body.w, body.h);
  // Serat kayu / garis pelat sesuai material.
  ctx.strokeStyle = mat.grain;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-body.w / 2 + 8, 0);
  ctx.lineTo(body.w / 2 - 8, 0);
  ctx.stroke();
  // Balok sasaran: bintang terang di tengah.
  if (body.target) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 0, 0);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();
}

function drawBallBody(ctx, body) {
  const p = body.center;
  const r = body.r;
  const grad = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.15, p.x, p.y, r);
  if (body.kind === 'testball') {
    grad.addColorStop(0, '#d7e2f2');
    grad.addColorStop(1, '#5d6a80');
  } else {
    grad.addColorStop(0, '#e8b06a');
    grad.addColorStop(1, '#8a5c26');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#3c2c16';
  ctx.stroke();
  // Kilau.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(p.x - r * 0.35, p.y - r * 0.4, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

function drawEgg(ctx, body) {
  const p = body.center;
  const r = body.r;
  const grad = ctx.createRadialGradient(p.x - 8, p.y - 10, 4, p.x, p.y, r + 4);
  grad.addColorStop(0, '#fff3c4');
  grad.addColorStop(0.6, '#f2c14e');
  grad.addColorStop(1, '#c98f1b');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r * 0.85, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#8a6410';
  ctx.stroke();
  ctx.fillStyle = '#7a5a08';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TELUR', p.x, p.y + 4);
  ctx.textAlign = 'left';
}

function drawWrecker(ctx, body) {
  // Rantai dari jangkar ke bola.
  ctx.strokeStyle = '#3a4356';
  ctx.lineWidth = 4;
  ctx.beginPath();
  const pts = body.particles;
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  // Kait.
  ctx.fillStyle = '#f2b234';
  ctx.fillRect(pts[0].x - 8, pts[0].y - 4, 16, 10);
  const ball = body.ball;
  const r = body.r;
  const grad = ctx.createRadialGradient(ball.x - r * 0.4, ball.y - r * 0.45, r * 0.2, ball.x, ball.y, r);
  grad.addColorStop(0, '#9aa7bd');
  grad.addColorStop(0.55, '#4c5568');
  grad.addColorStop(1, '#232936');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#141824';
  ctx.stroke();
  // Paku-paku bola penghancur.
  ctx.fillStyle = '#c8d2e2';
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * r, ball.y + Math.sin(a) * r, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBombs(ctx, world) {
  for (const bomb of world.bombs) {
    const blink = bomb.fuse < 20 && bomb.fuse % 6 < 3;
    ctx.fillStyle = blink ? '#ff5a4e' : '#22262e';
    ctx.beginPath();
    ctx.arc(bomb.x, bomb.y, bomb.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#f2b234';
    ctx.stroke();
    // Sumbu menyala.
    ctx.strokeStyle = '#ffb03a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bomb.x, bomb.y - bomb.r);
    ctx.quadraticCurveTo(bomb.x + 8, bomb.y - bomb.r - 10, bomb.x + 4, bomb.y - bomb.r - 16);
    ctx.stroke();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(bomb.x + 4, bomb.y - bomb.r - 17, 3 + Math.random() * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDebris(ctx, world) {
  for (const d of world.debris) {
    const mat = MATERIALS[d.material] ?? MATERIALS.wood;
    ctx.globalAlpha = Math.max(0, d.life / d.max);
    ctx.fillStyle = mat.color;
    ctx.fillRect(d.x - d.size / 2, d.y - d.size / 2, d.size, d.size);
  }
  ctx.globalAlpha = 1;
}

function drawFlashes(ctx, world) {
  for (const f of world.flashes) {
    const t = f.life / f.max;
    ctx.fillStyle = `rgba(255,190,80,${0.55 * t})`;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r * (1.15 - t * 0.35), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,240,180,${0.85 * t})`;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r * 0.45 * t + 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMissionMarks(ctx, world, ui) {
  // Bayangan panah ke bola uji saat misi jembatan berjalan.
  if (ui && ui.missionId === 'bridge' && ui.testing) {
    const ball = world.bodies.find((b) => b.kind === 'testball');
    if (ball) {
      const c = bodyCenter(ball);
      ctx.fillStyle = '#ffe27a';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('▼ BOLA UJI', c.x - 44, c.y - 30);
    }
  }
  // Penanda sasaran yang masih berdiri.
  if (ui && ui.missionId === 'demolish') {
    for (const b of world.bodies) {
      if (!b.target) continue;
      const c = bodyCenter(b);
      if (c.y < 600) {
        ctx.fillStyle = 'rgba(255,90,80,0.9)';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('SASARAN', c.x - 32, c.y - 30);
      }
    }
  }
}
