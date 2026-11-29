// Adegan screenshot deterministik di balik ?shot=cover|build|blast|goal.
// Tiap adegan membangun dunia dari seed tetap, memajukan fisika sejumlah
// langkah yang tetap, lalu menggambar satu frame — jadi gambar yang sama
// selalu dihasilkan dari kode game yang sama.

import { BALL_R, BLOCK_H, BLOCK_W, FLOOR_Y, MATERIALS, MISSIONS, TOOLS } from './config.js';
import {
  addBall,
  addBlock,
  addBomb,
  createWorld,
  explode,
  stepWorld,
} from './physics.js';
import {
  buildBridgeGap,
  buildCrane,
  buildPyramid,
  buildTower,
} from './world.js';
import { drawWorld } from './render.js';
import { makeRng } from './random.js';

const STEP = 1 / 60;

/** Bangun dunia dasar: menara + piramida + crane, seperti misi utama. */
function baseWorld() {
  const world = createWorld();
  const rng = makeRng(20261129);
  buildTower(world, 620, FLOOR_Y, 7, rng);
  buildPyramid(world, 220, 3, rng);
  const wrecker = buildCrane(world);
  return { world, wrecker };
}

function steps(world, n) {
  for (let i = 0; i < n; i++) stepWorld(world, STEP);
}

/** Ayunkan bola penghancur dari kiri dengan kecepatan awal. */
function swingWrecker(wrecker, x, y, vx) {
  const ball = wrecker.ball;
  ball.x = x;
  ball.y = y;
  ball.px = x - vx;
  ball.py = y;
}

function setHud(score, banner) {
  const s = document.getElementById('score');
  const b = document.getElementById('banner');
  if (s) s.textContent = `Skor ${score}`;
  if (b && banner) {
    b.textContent = banner;
    b.classList.add('show');
  }
}

/** Isi toolbar, pilihan misi, dan brief — main.js tidak jalan di mode
 *  screenshot, jadi adegan mengisi sendiri chrome yang sama. */
function populateChrome(activeTool, missionId) {
  const toolbar = document.getElementById('toolbar');
  if (toolbar) {
    for (const tool of TOOLS) {
      const btn = document.createElement('button');
      btn.className = 'tool' + (tool.id === activeTool ? ' active' : '');
      btn.innerHTML = `<b>${tool.label}</b><span>${tool.hotkey}</span>`;
      toolbar.appendChild(btn);
    }
  }
  const select = document.getElementById('mission');
  if (select) {
    for (const m of MISSIONS) {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.name;
      if (m.id === missionId) opt.selected = true;
      select.appendChild(opt);
    }
  }
  const mission = MISSIONS.find((m) => m.id === missionId);
  const brief = document.getElementById('mission-brief');
  if (brief && mission) brief.textContent = mission.brief;
  const action = document.getElementById('action');
  if (action) {
    action.textContent =
      missionId === 'bridge' ? '▶ UJI JEMBATAN' : missionId === 'egg' ? '☄ HUJAN PUING' : '—';
    action.disabled = missionId !== 'bridge' && missionId !== 'egg';
  }
  const bombs = document.getElementById('bombs');
  if (bombs && mission) bombs.textContent = mission.bombs >= 900 ? 'Bom ∞' : `Bom ${mission.bombs}`;
}

const SCENES = {
  // Menara setengah runtuh: bola penghancur menghantam, balok beterbangan.
  cover(ctx) {
    const { world, wrecker } = baseWorld();
    swingWrecker(wrecker, 430, 320, 14);
    steps(world, 95);
    explode(world, 640, 640, 170, 20);
    steps(world, 14);
    drawWorld(ctx, world, { missionId: 'demolish' });
    setHud(1240, '');
    populateChrome('wrecker', 'demolish');
  },

  // Jembatan setengah jadi: gelagar bersandar di atas kedua pilar,
  // bola baja menggelinding di atasnya, balok baru di pilar kiri.
  build(ctx) {
    const world = createWorld();
    const rng = makeRng(4242);
    buildBridgeGap(world);
    // Lima gelagar saling tumpang sedikit, ujungnya bertumpu di pilar.
    for (let i = 0; i < 5; i++) {
      addBlock(world, 380 + i * 125, 590, 128, 20, 'wood', {
        materialDef: MATERIALS.wood,
        seed: i,
      });
    }
    addBlock(world, 300, 579, BLOCK_W, BLOCK_H, 'wood', {
      materialDef: MATERIALS.wood,
      seed: 9,
    });
    addBlock(world, 300, 544, BLOCK_W, BLOCK_H, 'concrete', {
      materialDef: MATERIALS.concrete,
      seed: 10,
    });
    addBall(world, 560, 540, BALL_R, 4, { kind: 'ball', material: 'steel' });
    addBall(world, 700, 500, BALL_R, 4, { kind: 'ball', material: 'steel' });
    buildCrane(world);
    void rng;
    // Hanya beberapa langkah: gelagar baru saja diletakkan pemain dan
    // bola baru mulai jatuh — jembatan masih utuh di atas pilar.
    steps(world, 6);
    drawWorld(ctx, world, { missionId: 'bridge', testing: true });
    setHud(0, '');
    populateChrome('beam', 'bridge');
  },

  // Detik ledakan: bom di kaki menara baru meledak, puing beterbangan.
  blast(ctx) {
    const { world } = baseWorld();
    steps(world, 40);
    addBomb(world, 560, 700, 1);
    steps(world, 2);
    drawWorld(ctx, world, { missionId: 'demolish' });
    setHud(860, '');
    populateChrome('bomb', 'demolish');
  },

  // Hasil akhir: menara sudah rata dengan tanah, sasaran jatuh semua.
  goal(ctx) {
    const { world, wrecker } = baseWorld();
    swingWrecker(wrecker, 420, 300, 16);
    steps(world, 80);
    explode(world, 620, 660, 220, 30);
    steps(world, 170);
    drawWorld(ctx, world, { missionId: 'demolish' });
    setHud(4820, '🏆 Menara runtuh! Semua sasaran jatuh. Skor: 4820');
    populateChrome('wood', 'demolish');
  },
};

/** Jalankan satu adegan dan gambar sekali; tanpa loop animasi. */
export function setupShot(canvas, ctx, name) {
  const scene = SCENES[name] ?? SCENES.cover;
  canvas.width = 1280;
  canvas.height = 800;
  scene(ctx);
  // Tandai siap untuk alat screenshot headless.
  document.title = `Runtuh Raya — shot ${name}`;
  document.body.dataset.shotReady = '1';
}
