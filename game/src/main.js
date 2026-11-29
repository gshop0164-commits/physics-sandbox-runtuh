// Runtuh Raya — loop utama, alat bangun, misi, skor, dan HUD.
// Canvas 1280x800; dunia fisika verlet dari physics.js.

import {
  BALL_R,
  BEAM_H,
  BEAM_W,
  BLOCK_H,
  BLOCK_W,
  BOMB_FUSE,
  BOMB_R,
  FLOOR_Y,
  MATERIALS,
  MISSIONS,
  TOOLS,
  WRECKER_R,
} from './config.js';
import {
  addBall,
  addBlock,
  addBomb,
  bodyCenter,
  bodyOnGround,
  createWorld,
  explode,
  removeBody,
  stepWorld,
} from './physics.js';
import {
  buildBridgeGap,
  buildCrane,
  buildEgg,
  buildPyramid,
  buildTower,
  demolishScore,
  destructionPercent,
  eggAlive,
  spawnTestBall,
  targetDownPercent,
  testBallArrived,
} from './world.js';
import { drawWorld } from './render.js';
import { attachInput } from './input.js';
import { makeRng } from './random.js';
import {
  ensureAudio,
  playBoom,
  playClick,
  playCrack,
  playThud,
  playWin,
  setSoundEnabled,
} from './audio.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

// Adegan deterministik untuk screenshot (?shot=...): tanpa loop animasi.
if (params.has('shot')) {
  setupShot(canvas, ctx, params.get('shot'));
} else {
  startGame();
}

function startGame() {
  const ui = {
    missionId: 'demolish',
    tool: 'wood',
    paused: false,
    bombsLeft: 3,
    score: 0,
    won: false,
    testing: false,
    raining: false,
    rainT: 0,
    testState: 'idle', // idle | rolling | done
    seconds: 0,
    message: '',
  };

  let world = createWorld();
  let initialSticks = 0;
  let egg = null;
  let wrecker = null;
  let grabbed = null;
  let lastPlaced = null;
  let lastCrackAt = 0;
  let lastThudAt = 0;
  let lastFlashCount = 0;
  let frames = 0;

  const $ = (id) => document.getElementById(id);
  const toolbarEl = $('toolbar');
  const missionSelect = $('mission');
  const scoreEl = $('score');
  const statsEl = $('stats');
  const bannerEl = $('banner');
  const bombsEl = $('bombs');
  const gravityEl = $('gravity');
  const gravityVal = $('gravity-val');
  const actionBtn = $('action');

  // Toolbar: satu tombol per alat, dengan hotkey.
  for (const tool of TOOLS) {
    const btn = document.createElement('button');
    btn.className = 'tool';
    btn.dataset.tool = tool.id;
    btn.innerHTML = `<b>${tool.label}</b><span>${tool.hotkey}</span>`;
    btn.addEventListener('click', () => {
      ensureAudio();
      selectTool(tool.id);
      playClick();
    });
    toolbarEl.appendChild(btn);
  }

  for (const m of MISSIONS) {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.name;
    missionSelect.appendChild(opt);
  }
  missionSelect.value = ui.missionId;

  function selectTool(id) {
    ui.tool = id;
    for (const btn of toolbarEl.querySelectorAll('.tool')) {
      btn.classList.toggle('active', btn.dataset.tool === id);
    }
  }
  selectTool('wood');

  function setMessage(text, sticky = false) {
    ui.message = text;
    bannerEl.textContent = text;
    bannerEl.classList.toggle('show', text.length > 0);
    if (!sticky && text) {
      clearTimeout(setMessage._t);
      setMessage._t = setTimeout(() => {
        bannerEl.classList.remove('show');
      }, 4200);
    }
  }

  function setupMission(id) {
    ui.missionId = id;
    ui.won = false;
    ui.testing = false;
    ui.raining = false;
    ui.rainT = 0;
    ui.testState = 'idle';
    ui.seconds = 0;
    ui.score = 0;
    grabbed = null;
    world = createWorld();
    const rng = makeRng(20261129);
    const mission = MISSIONS.find((m) => m.id === id);
    ui.bombsLeft = mission.bombs;
    if (id === 'demolish') {
      buildTower(world, 620, FLOOR_Y, 7, rng);
      buildPyramid(world, 220, 3, rng);
    } else if (id === 'bridge') {
      buildBridgeGap(world);
    } else if (id === 'egg') {
      egg = buildEgg(world);
      buildPyramid(world, 220, 3, rng);
    } else {
      buildTower(world, 620, FLOOR_Y, 5, rng);
      buildPyramid(world, 220, 3, rng);
    }
    wrecker = buildCrane(world);
    initialSticks = world.sticks.length;
    $('mission-brief').textContent = mission.brief;
    actionBtn.textContent =
      id === 'bridge' ? '▶ UJI JEMBATAN' : id === 'egg' ? '☄ HUJAN PUING' : '—';
    actionBtn.disabled = id !== 'bridge' && id !== 'egg';
    setMessage(mission.brief, true);
  }

  function resetMission() {
    setupMission(ui.missionId);
    setMessage(MISSIONS.find((m) => m.id === ui.missionId).brief, true);
  }

  missionSelect.addEventListener('change', () => {
    ensureAudio();
    resetMission();
  });
  $('reset').addEventListener('click', () => {
    ensureAudio();
    resetMission();
    playClick();
  });
  $('pause').addEventListener('click', () => {
    ui.paused = !ui.paused;
    $('pause').textContent = ui.paused ? '▶ Lanjut' : '⏸ Jeda';
  });
  $('sound').addEventListener('click', () => {
    const on = $('sound').textContent.startsWith('🔊');
    setSoundEnabled(!on);
    $('sound').textContent = on ? '🔇 Suara' : '🔊 Suara';
  });
  $('flip').addEventListener('click', () => {
    world.gravityFlip *= -1;
    setMessage(world.gravityFlip < 0 ? 'Gravitasi dibalik! Semuanya jatuh ke atas.' : 'Gravitasi normal lagi.');
    playClick();
  });
  gravityEl.addEventListener('input', () => {
    world.gravityScale = parseFloat(gravityEl.value);
    gravityVal.textContent = `${world.gravityScale.toFixed(1)}×`;
  });
  actionBtn.addEventListener('click', () => {
    ensureAudio();
    if (ui.missionId === 'bridge') startBridgeTest();
    else if (ui.missionId === 'egg') startRain();
  });

  function startBridgeTest() {
    if (ui.testState === 'rolling') return;
    const ball = spawnTestBall(world);
    ball.center.px = ball.center.x - 5.5;
    ui.testing = true;
    ui.testState = 'rolling';
    setMessage('Bola baja menggelinding… tahan jembatanmu!');
    playClick();
  }

  function startRain() {
    if (ui.raining) return;
    ui.raining = true;
    ui.rainT = 0;
    setMessage('Hujan puing datang! Lindungi telur emas itu.');
    playClick();
  }

  function spawnRainPiece(rng) {
    const x = 480 + rng() * 320;
    const kind = rng();
    if (kind < 0.5) {
      const mat = rng() < 0.5 ? 'wood' : 'concrete';
      addBlock(world, x, -30, BLOCK_W, BLOCK_H, mat, { materialDef: MATERIALS[mat] });
    } else if (kind < 0.8) {
      addBall(world, x, -30, BALL_R, 4, { kind: 'ball', material: 'steel' });
    } else {
      addBomb(world, x, 60, 9999);
      const b = world.bombs[world.bombs.length - 1];
      b.fuse = 40;
    }
  }

  // ---- Alat: letak, pegang, hapus ----
  function snap(v) {
    return Math.round(v / 8) * 8;
  }

  function placeAt(p) {
    const tool = TOOLS.find((t) => t.id === ui.tool);
    if (!tool) return;
    const x = snap(p.x);
    const y = snap(p.y);
    if (tool.kind === 'block') {
      addBlock(world, x, y, BLOCK_W, BLOCK_H, tool.material, {
        materialDef: MATERIALS[tool.material],
        seed: (Math.random() * 1000) | 0,
      });
      playClick();
    } else if (tool.kind === 'beam') {
      addBlock(world, x, y, BEAM_W, BEAM_H, tool.material, {
        materialDef: MATERIALS[tool.material],
        seed: (Math.random() * 1000) | 0,
      });
      playClick();
    } else if (tool.kind === 'ball') {
      addBall(world, x, y, BALL_R, 4, { kind: 'ball', material: 'steel' });
      playClick();
    } else if (tool.kind === 'bomb') {
      if (ui.bombsLeft <= 0) {
        setMessage('Bom habis untuk misi ini!');
        return;
      }
      addBomb(world, x, y, BOMB_FUSE);
      ui.bombsLeft--;
      playClick();
    } else if (tool.kind === 'wrecker') {
      // Pindahkan bola penghancur ke posisi pointer (ayunkan dari sana).
      const ball = wrecker.ball;
      ball.px = ball.x;
      ball.py = ball.y;
      ball.x = x;
      ball.y = Math.max(140, y);
      playClick();
    }
  }

  function nearestParticle(p, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const pt of world.particles) {
      if (pt.fixed) continue;
      const d = Math.hypot(pt.x - p.x, pt.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = pt;
      }
    }
    return best;
  }

  function eraseAt(p) {
    let best = null;
    let bestD = 60;
    for (const body of world.bodies) {
      if (body.kind === 'wrecker') continue;
      const c = bodyCenter(body);
      const d = Math.hypot(c.x - p.x, c.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = body;
      }
    }
    if (best) {
      removeBody(world, best);
      playCrack();
    }
  }

  attachInput(canvas, {
    press(p) {
      ensureAudio();
      if (ui.tool === 'grab') {
        const pt = nearestParticle(p, 60);
        if (pt) grabbed = { p: pt, tx: p.x, ty: p.y, ptx: p.x, pty: p.y };
      } else if (ui.tool === 'erase') {
        eraseAt(p);
      } else {
        placeAt(p);
        lastPlaced = p;
      }
    },
    drag(p, last) {
      if (grabbed) {
        grabbed.tx = p.x;
        grabbed.ty = p.y;
      } else if (ui.tool === 'block' || ui.tool === 'beam') {
        if (lastPlaced && Math.hypot(p.x - lastPlaced.x, p.y - lastPlaced.y) > 52) {
          placeAt(p);
          lastPlaced = p;
        }
      } else if (ui.tool === 'erase') {
        eraseAt(p);
      }
    },
    release() {
      grabbed = null;
      lastPlaced = null;
    },
    key(k) {
      const tool = TOOLS.find((t) => t.hotkey === k);
      if (tool) selectTool(tool.id);
      else if (k === ' ') {
        ui.paused = !ui.paused;
        $('pause').textContent = ui.paused ? '▶ Lanjut' : '⏸ Jeda';
      } else if (k === 'r') resetMission();
      else if (k === 'g') {
        world.gravityFlip *= -1;
      }
    },
  });

  // ---- Loop ----
  let lastT = performance.now();
  let acc = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    if (ui.paused) {
      drawWorld(ctx, world, ui);
      return;
    }
    acc += dt;
    const step = 1 / 60;
    while (acc >= step) {
      if (grabbed) {
        const g = grabbed;
        g.p.px = g.p.x - (g.tx - g.ptx);
        g.p.py = g.p.y - (g.ty - g.pty);
        g.p.x = g.tx;
        g.p.y = g.ty;
        g.ptx = g.tx;
        g.pty = g.ty;
      }
      stepWorld(world, step);
      acc -= step;
      frames++;
      ui.seconds += step;
      if (ui.raining) {
        ui.rainT++;
        const rng = makeRng(777 + ui.rainT);
        if (ui.rainT % 9 === 0 && ui.rainT < 300) spawnRainPiece(rng);
        if (ui.rainT > 420) {
          ui.raining = false;
          const alive = eggAlive(world, egg);
          if (alive) winMission('Telur selamat! Pelindungmu bekerja.');
          else setMessage('Telur pecah… coba bangun pelindung yang lebih kuat.');
        }
      }
    }

    // Bunyi dari kejadian fisika.
    if (world.flashes.length > lastFlashCount) playBoom();
    lastFlashCount = world.flashes.length;
    if (world.brokenCount > 0 && now - lastCrackAt > 90) {
      playCrack();
      lastCrackAt = now;
      world.brokenCount = 0;
    }
    if (world.impacts > 0 && now - lastThudAt > 140) {
      playThud(0.7);
      lastThudAt = now;
      world.impacts = 0;
    }

    checkWin();
    updateHud();
    // Guncang layar saat ledakan.
    ctx.save();
    const shake = world.shakes[0];
    if (shake) {
      const m = shake.mag * (1 - shake.t / shake.dur);
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    drawWorld(ctx, world, ui);
    ctx.restore();
  }

  function checkWin() {
    if (ui.won) return;
    if (ui.missionId === 'demolish') {
      if (targetDownPercent(world) === 100 && world.bodies.some((b) => b.target)) {
        winMission('Menara runtuh! Semua sasaran jatuh.');
      }
    } else if (ui.missionId === 'bridge' && ui.testState === 'rolling') {
      if (testBallArrived(world)) {
        ui.testState = 'done';
        winMission('Jembatan kuat! Bola sampai di seberang.');
      } else {
        const ball = world.bodies.find((b) => b.kind === 'testball');
        if (ball) {
          const c = bodyCenter(ball);
          if (c.y > FLOOR_Y - 10 && c.x < 940) {
            ui.testState = 'idle';
            ui.testing = false;
            removeBody(world, ball);
            setMessage('Bola jatuh ke jurang… perkuat jembatanmu, lalu UJI lagi.');
          }
        }
      }
    }
  }

  function winMission(text) {
    ui.won = true;
    const base = ui.missionId === 'demolish'
      ? demolishScore(world, initialSticks, ui.bombsLeft, ui.seconds)
      : 1000 + Math.max(0, 600 - Math.floor(ui.seconds) * 5);
    ui.score = base;
    setMessage(`🏆 ${text} Skor: ${base}`, true);
    playWin();
  }

  function updateHud() {
    if (frames % 6 !== 0) return;
    const destr = destructionPercent(world, initialSticks);
    const tgt = targetDownPercent(world);
    scoreEl.textContent = `Skor ${ui.score}`;
    statsEl.textContent =
      `Kehancuran ${destr}% · Sasaran jatuh ${tgt}% · ` +
      `Benda ${world.bodies.length} · ${Math.floor(ui.seconds)} dtk`;
    bombsEl.textContent = ui.bombsLeft >= 900 ? 'Bom ∞' : `Bom ${ui.bombsLeft}`;
  }

  setupMission('demolish');
  requestAnimationFrame(frame);
}
