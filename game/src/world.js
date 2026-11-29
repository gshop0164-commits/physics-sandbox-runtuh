// Pembangun struktur dan logika misi Runtuh Raya.
// Menara, jembatan, pelindung telur, dan penilaian kehancuran.

import { MATERIALS, FLOOR_Y, BALL_R } from './config.js';
import {
  addBall,
  addBlock,
  addWrecker,
  bodyCenter,
  bodyOnGround,
} from './physics.js';
import { CRANE_X, CRANE_Y, CHAIN_LINKS, WRECKER_R } from './config.js';

/** Menara berlantai: balok berselang-seling, lantai atas balok sasaran. */
export function buildTower(world, baseX, baseY, floors, rng) {
  const bodies = [];
  const w = 72;
  const h = 34;
  for (let f = 0; f < floors; f++) {
    const y = baseY - h / 2 - f * (h + 1);
    const mat = f >= floors - 2 ? 'target' : f % 3 === 2 ? 'concrete' : 'wood';
    const offset = f % 2 === 0 ? 0 : w / 2;
    const left = addBlock(world, baseX - w / 2 + offset - 1, y, w, h, mat, {
      materialDef: MATERIALS[mat],
      seed: Math.floor(rng() * 1000),
    });
    const right = addBlock(world, baseX + w / 2 + offset + 1, y, w, h, mat, {
      materialDef: MATERIALS[mat],
      seed: Math.floor(rng() * 1000),
    });
    bodies.push(left, right);
    // Lantai penutup tiap dua lantai: gelagar panjang.
    if (f % 2 === 1) {
      const slab = addBlock(world, baseX + offset / 2, y - h - 1, 168, 18, 'concrete', {
        materialDef: MATERIALS.concrete,
        seed: Math.floor(rng() * 1000),
      });
      bodies.push(slab);
    }
  }
  return bodies;
}

/** Piramida balok di atas tanah. */
export function buildPyramid(world, baseX, rows, rng) {
  const bodies = [];
  const w = 72;
  const h = 34;
  for (let r = 0; r < rows; r++) {
    const count = rows - r;
    const y = FLOOR_Y - h / 2 - r * (h + 1);
    for (let i = 0; i < count; i++) {
      const x = baseX + (i - (count - 1) / 2) * (w + 2);
      const mat = r === rows - 1 ? 'target' : i % 2 === 0 ? 'wood' : 'concrete';
      bodies.push(
        addBlock(world, x, y, w, h, mat, {
          materialDef: MATERIALS[mat],
          seed: Math.floor(rng() * 1000),
        }),
      );
    }
  }
  return bodies;
}

/** Dua pilar dengan jurang di tengah, untuk misi jembatan. */
export function buildBridgeGap(world) {
  const bodies = [];
  // Pilar kiri dan kanan dari beton.
  for (let i = 0; i < 4; i++) {
    bodies.push(
      addBlock(world, 300, FLOOR_Y - 17 - i * 35, 90, 34, 'concrete', {
        materialDef: MATERIALS.concrete,
      }),
    );
    bodies.push(
      addBlock(world, 980, FLOOR_Y - 17 - i * 35, 90, 34, 'concrete', {
        materialDef: MATERIALS.concrete,
      }),
    );
  }
  // Landasan bola uji di kiri.
  bodies.push(
    addBlock(world, 150, FLOOR_Y - 60, 120, 16, 'steel', {
      materialDef: MATERIALS.steel,
    }),
  );
  return bodies;
}

/** Telur emas di atas alas, untuk misi lindungi telur. */
export function buildEgg(world) {
  const egg = addBall(world, 640, FLOOR_Y - 26, 26, 3, {
    kind: 'egg',
    material: 'wood',
  });
  return egg;
}

/** Bola baja penguji jembatan. */
export function spawnTestBall(world) {
  return addBall(world, 150, FLOOR_Y - 110, BALL_R, 6, {
    kind: 'testball',
    material: 'steel',
  });
}

/** Crane + bola penghancur di posisi standar. */
export function buildCrane(world) {
  return addWrecker(world, CRANE_X, CRANE_Y, CHAIN_LINKS, WRECKER_R);
}

/** Persentase balok sasaran yang sudah menyentuh tanah (yang hancur
 *  jadi puing dihitung sebagai jatuh). */
export function targetDownPercent(world) {
  const targets = world.bodies.filter((b) => b.target);
  const total = targets.length + (world.targetsLost ?? 0);
  if (total === 0) return 100;
  const down = targets.filter((b) => bodyOnGround(b)).length + (world.targetsLost ?? 0);
  return Math.round((down / total) * 100);
}

/** Persentase sambungan yang sudah putus dari total awal. */
export function destructionPercent(world, initialSticks) {
  if (initialSticks <= 0) return 0;
  const broken = initialSticks - world.sticks.length;
  return Math.min(100, Math.round((broken / initialSticks) * 100));
}

/** Skor misi runtuhkan menara: kehancuran + bonus bom tersisa + waktu. */
export function demolishScore(world, initialSticks, bombsLeft, seconds) {
  const destr = destructionPercent(world, initialSticks);
  const targetPct = targetDownPercent(world);
  const timeBonus = Math.max(0, 600 - Math.floor(seconds) * 5);
  return destr * 10 + targetPct * 12 + bombsLeft * 150 + timeBonus;
}

/** Apakah bola uji sudah sampai di pilar kanan (misi jembatan). */
export function testBallArrived(world) {
  const ball = world.bodies.find((b) => b.kind === 'testball');
  if (!ball) return false;
  const c = bodyCenter(ball);
  return c.x > 900 && c.y > FLOOR_Y - 160;
}

/** Apakah telur masih utuh (tidak pecah / tidak jatuh dari alas). */
export function eggAlive(world, egg) {
  if (!egg || !world.bodies.includes(egg)) return false;
  const c = bodyCenter(egg);
  return c.y < FLOOR_Y - 4 && c.x > 480 && c.x < 800;
}
