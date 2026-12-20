'use strict';
/* 원정: 덩어리 맵 만들기, 원정 장면, 보스 방, 지도 */
const CH = 8, GRID = 5;
function genMap(seed, n) {
  const rng = mulberry32(seed), cells = new Map(), edges = new Set(), key = (x, y) => x + ',' + y;
  const sx = 2, sy = rng() < .5 ? 0 : 4; cells.set(key(sx, sy), { x: sx, y: sy });
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let guard = 0;
  while (cells.size < n && guard++ < 999) {
    const arr = [...cells.values()], c = rng() < .6 ? arr[arr.length - 1] : arr[Math.floor(rng() * arr.length)], [dx, dy] = DIRS[Math.floor(rng() * 4)], nx = c.x + dx, ny = c.y + dy;
    if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID || cells.has(key(nx, ny))) continue;
    cells.set(key(nx, ny), { x: nx, y: ny }); edges.add([key(c.x, c.y), key(nx, ny)].sort().join('|'));
  }
  for (const c of cells.values()) for (const [dx, dy] of [[1, 0], [0, 1]]) { const k2 = key(c.x + dx, c.y + dy); if (cells.has(k2) && rng() < .25) edges.add([key(c.x, c.y), k2].sort().join('|')); }
  const linked = (a, b) => edges.has([a, b].sort().join('|'));
  // 가장 먼 덩어리 = 출구
  const dist = new Map([[key(sx, sy), 0]]), q = [key(sx, sy)];
  while (q.length) { const k = q.shift(), c = cells.get(k); for (const [dx, dy] of DIRS) { const k2 = key(c.x + dx, c.y + dy); if (cells.has(k2) && !dist.has(k2) && linked(k, k2)) { dist.set(k2, dist.get(k) + 1); q.push(k2); } } }
  let exitK = key(sx, sy); for (const [k, d] of dist) if (d > dist.get(exitK)) exitK = k;
  const W = GRID * CH, H = GRID * CH, tiles = new Uint8Array(W * H), marks = [];
  for (const [k, c] of cells) {
    const ox = c.x * CH, oy = c.y * CH;
    let tpl = CHUNK_TEMPLATES[Math.floor(rng() * CHUNK_TEMPLATES.length)];
    const fx = rng() < .5, fy = rng() < .5, tr = rng() < .5;
    const at = (i, j) => { let a = fx ? 5 - i : i, b = fy ? 5 - j : j; if (tr) [a, b] = [b, a]; return tpl[b][a]; };
    const start = k === key(sx, sy), exit = k === exitK;
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {
      let ch = at(i, j); if (start && (ch === 'm')) ch = '.';
      const tx = ox + 1 + i, ty = oy + 1 + j;
      tiles[ty * W + tx] = ch === '#' ? 2 : ch === '~' ? 0 : 1;
      if (ch === 'm' || ch === 'c') marks.push({ k: ch, tx, ty, cell: k });
    }
    const carve = (tx, ty) => { tiles[ty * W + tx] = 1; };
    for (const [dx, dy] of DIRS) {
      const k2 = key(c.x + dx, c.y + dy); if (!cells.has(k2) || !linked(k, k2)) continue;
      for (const s of [3, 4]) {
        if (dx) { const edgeX = dx > 0 ? ox + 7 : ox; for (let x = Math.min(edgeX, ox + 4); x <= Math.max(edgeX, ox + 3); x++) carve(x, oy + s); }
        else { const edgeY = dy > 0 ? oy + 7 : oy; for (let y = Math.min(edgeY, oy + 4); y <= Math.max(edgeY, oy + 3); y++) carve(ox + s, y); }
      }
    }
    for (const [i, j] of [[3, 3], [4, 3], [3, 4], [4, 4]]) carve(ox + i, oy + j);
  }
  const ce = k => { const c = cells.get(k); return { x: (c.x * CH + 4) * T, y: (c.y * CH + 4) * T }; };
  return { W, H, tiles, marks: marks.filter(m => tiles[m.ty * W + m.tx] === 1), cells, start: ce(key(sx, sy)), exit: ce(exitK), startK: key(sx, sy), exitK, edges, linked };
}
function bossRoom() {
  const W = 18, H = 14, tiles = new Uint8Array(W * H);
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) { const dx = (tx + .5 - W / 2) / 8, dy = (ty + .5 - H / 2) / 6; tiles[ty * W + tx] = dx * dx + dy * dy < 1 ? 1 : 0; }
  for (const [x, y] of [[4, 4], [13, 4], [4, 9], [13, 9]]) tiles[y * W + x] = 2;
  return { W, H, tiles, marks: [], cells: new Map([['0,0', { x: 0, y: 0 }]]), start: { x: W / 2 * T, y: (H - 3) * T }, exit: null, boss: true };
}
function regionOpen(r) { return r === 0 || !!S.beat[r - 1]; }
function startExpedition(r) {
  if (!regionOpen(r)) return;
  closeDrawer();
  E = { region: r, depth: 1, bag: {}, star: 0, gear: [], exp: 0, kills: 0 };
  transition(() => { buildDepth(); setScene(EXP); toast(`${REGIONS[r].n} 깊이 1 · 바람 소용돌이(출구)를 찾아요`); });
}
function buildDepth() {
  const r = E.region, reg = REGIONS[r], boss = E.depth === 4;
  const M = boss ? bossRoom() : genMap((Math.random() * 1e9) | 0, DEPTH_CHUNKS[E.depth - 1]);
  Object.assign(E, { W: M.W, H: M.H, tiles: M.tiles, map: M, mons: [], projs: [], drops: [], nodes: [], fx: [], zones: [], haz: [], boss: null, bossDone: false, over: false, fog: false, fogT: 0, shake: 0, explored: new Set([M.startK || '0,0']), exitPos: M.exit, exitDone: false });
  E.time = boss ? Infinity : DEPTH_TIME[E.depth - 1] + (islandLv() >= 4 ? 10 : 0);
  E.P = { x: M.start.x, y: M.start.y, vx: 0, vy: 0, r: 14, fx: 0, fy: -1, inv: 1, roll: 0, rollCd: 0, atkCd: 0, swing: 0, cds: E.P ? E.P.cds : {}, flash: 0, guard: 0, buffAtk: E.P ? E.P.buffAtk : 0, buffAtkV: E.P ? E.P.buffAtkV : 0, buffDef: E.P ? E.P.buffDef : 0, buffDefV: E.P ? E.P.buffDefV : 0, dash: null, step: 0 };
  E.C = { x: M.start.x - 30, y: M.start.y + 20, hop: 0 };
  const L = Math.round(reg.lv[0] + (E.depth - 1) * 1.5);
  if (boss) { E.boss = makeBoss(reg.boss, M.W / 2 * T, 4.5 * T); return; }
  const mslots = M.marks.filter(m => m.k === 'm'); const eliteI = E.depth >= 2 && Math.random() < .75 ? Math.floor(Math.random() * mslots.length) : -1;
  mslots.forEach((m, i) => {
    const x = m.tx * T + 24, y = m.ty * T + 24;
    if (i === eliteI) { E.mons.push(makeMon(pick(['slime', 'tough', 'charger']), L, x, y, true)); return; }
    const roll = Math.random();
    const type = roll < .33 ? 'slime' : roll < .5 ? 'small' : roll < .64 ? 'tough' : roll < .8 ? 'charger' : 'shooter';
    const n = type === 'small' ? (Math.random() < .25 ? irnd(4, 6) : irnd(2, 3)) : Math.random() < .35 ? 2 : 1;
    for (let k = 0; k < n; k++) E.mons.push(makeMon(type, L, x + rnd(-14, 14), y + rnd(-14, 14), false));
  });
  for (const m of M.marks.filter(m => m.k === 'c')) {
    const chest = Math.random() < .15, mat = Math.random() < .6 ? reg.mats[Math.floor(Math.random() * 2)] : reg.mats[2 + Math.floor(Math.random() * 2)];
    E.nodes.push({ x: m.tx * T + 24, y: m.ty * T + 26, mat, hp: chest ? 1 : 3, chest, shake: 0 });
  }
}
function transition(fn) { const f = $('fade'); f.hidden = false; requestAnimationFrame(() => f.classList.add('on')); setTimeout(() => { fn(); f.classList.remove('on'); setTimeout(() => { f.hidden = true; }, 260); }, 260); }
function commitLoot(frac) {
  const got = [];
  for (const [k, n] of Object.entries(E.bag)) { const m = Math.floor(n * frac); if (m > 0) { addItem(k, m); got.push(`${ITEMS[k].n} ${m}`); } }
  const st = Math.floor(E.star * frac); S.star += st;
  for (const g of E.gear) S.gearBag.push(g);
  saveSoon();
  return { st, got, gear: E.gear.length };
}
function goHome(msg) {
  transition(() => { setScene(HOME); if (msg) sayLines(msg); });
}
function lootLine(res) { return `별조각 ${res.st}${res.got.length ? ', ' + res.got.slice(0, 6).join(', ') : ''}${res.gear ? `, 장비 ${res.gear}개` : ''}`; }
function expFail() {
  if (E.over) return; E.over = true;
  const res = commitLoot(.5);
  setTimeout(() => goHome([['mongsil', `괜찮아요? 열기구가 데려왔어요. 모은 것의 절반만 챙겼어요. (${lootLine(res)})`]]), 700);
}
function expTimeout() {
  if (E.over) return; E.over = true;
  const res = commitLoot(1);
  goHome([['mongsil', `안개가 짙어져서 열기구가 데리러 왔어요. 모은 것은 그대로예요! (${lootLine(res)})`]]);
}
function expLeave() {
  if (!E || E.over) return; E.over = true;
  const res = commitLoot(1); goHome([['mongsil', `무사히 돌아왔어요! (${lootLine(res)})`]]);
}
function depthDone() {
  if (E.exitDone) return; E.exitDone = true;
  fire('depth'); S.best[E.region] = Math.max(S.best[E.region] || 0, E.depth);
  const r = E.region, next = E.depth + 1;
  const goOn = () => { E.depth = next; transition(() => { buildDepth(); setScene(EXP); toast(next === 4 ? `${BOSSES[REGIONS[r].boss].n}이(가) 기다려요` : `깊이 ${next}`); }); };
  sayLines([['mongsil', next === 4 ? '바람 소용돌이 너머에 큰 잿것이 있어요. 갈까요?' : `깊이 ${E.depth}를 넘었어요! 더 깊이 갈까요?`, [
    { t: next === 4 ? '보스에게 가기' : `깊이 ${next}로`, fn: goOn },
    { t: '섬으로 돌아가기', fn: () => expLeave() },
  ]]]);
}
function finishBoss() {
  if (E.over) return; E.over = true;
  const r = E.region, reg = REGIONS[r], first = !S.beat[r];
  S.beat[r] = true;
  const res = commitLoot(1);
  const lines = [];
  if (first && reg.wind) { S.winds[reg.wind] = true; lines.push(['sea', `${reg.n}의 바람이 풀렸어요! ${JOBS[Object.keys(JOBS).find(j => JOBS[j].wind === reg.wind)].n} 직업을 사당에서 고를 수 있어요.`]); }
  lines.push(['mongsil', `해냈어요! (${lootLine(res)})`]);
  fire('boss', r); checkStory();
  goHome(lines);
}

/* ---------- 원정 장면 ---------- */
const EXP = {
  name: 'exp',
  enter() { setZoom(autoZoom()); camTo(E.P.x, E.P.y, E.W * T, E.H * T, true); $('hTimer').hidden = E.depth === 4; $('bossBar').hidden = E.depth !== 4; document.body.classList.toggle('boss', E.depth === 4); },
  resize() { setZoom(autoZoom()); },
  leave: expLeave,
  objective() { if (E.depth === 4) return `${E.boss ? E.boss.n : ''} 달래기`; return `${REGIONS[E.region].n} 깊이 ${E.depth}/3 · 바람 소용돌이 찾기`; },
  update: expUpdate,
  draw: drawExp,
  action() { if (!E.over) playerAttack(); },
  actionInfo() { return { label: '공격', ui: false }; },
  skillButtons() {
    return hotbar().map(id => ({ n: SKILLS[id].n, cd: (E.P.cds[id] || 0) / SKILLS[id].cd, off: PL.mp < SKILLS[id].mp }));
  },
  skill(i) { if (!E.over) castSkill(i); },
  quick(i) { if (!E.over) useQuickItem(i); },
  roll() {
    const P = E.P; if (P.rollCd > 0 || P.roll > 0 || E.over) return;
    const [ix, iy] = inputDir(); const l = hyp(ix, iy); const dx = l > .1 ? ix / l : P.fx, dy = l > .1 ? iy / l : P.fy;
    P.vx = dx * 420; P.vy = dy * 420; P.roll = .25; P.rollCd = .8;
  },
  mini(m) { drawExpMini(m.getContext('2d'), m.width, m.height, false); },
};
function expUpdate(dt) {
  if (E.over) return;
  const P = E.P;
  if (E.depth < 4) {
    E.time -= dt;
    if (E.time <= 0 && !E.fog) { E.fog = true; E.fogT = 30; toast('안개가 짙어져요! 30초 뒤 열기구가 데리러 와요', 'big'); }
    if (E.fog) { E.fogT -= dt; if (E.fogT <= 0) { expTimeout(); return; } }
    const tm = $('hTimer'); const txt = E.fog ? `안개 ${Math.ceil(E.fogT)}` : fmtTime(E.time); if (tm.textContent !== txt) tm.textContent = txt; tm.classList.toggle('warn', E.fog || E.time < 30);
  }
  // 플레이어
  P.inv -= dt; P.roll -= dt; P.rollCd -= dt; P.atkCd -= dt; P.swing -= dt; P.flash = Math.max(0, P.flash - dt * 4); P.guard -= dt; P.buffAtk -= dt; P.buffDef -= dt; P.qcd = (P.qcd || 0) - dt;
  for (const k in P.cds) P.cds[k] = Math.max(0, P.cds[k] - dt);
  PL.mp = Math.min(ST.mp, PL.mp + dt * 1.5);
  if (P.dash) {
    P.dash.t -= dt; moveEnt(P, P.dash.vx * dt, P.dash.vy * dt);
    for (const m of allTargets()) if (!P.dash.hit.has(m) && hyp(m.x - P.x, m.y - P.y) < m.r + P.r + 10) { P.dash.hit.add(m); hitMon(m, P.dash.mult, { kb: P.dash.kb, bal: 2 }); if (!P.dash.pierce) P.dash.t = 0; }
    if (P.dash.t <= 0) P.dash = null;
  } else if (P.roll > 0) { moveEnt(P, P.vx * dt, P.vy * dt); }
  else {
    const [ix, iy] = inputDir(), spd = 180 * (1 + ST.spd / 100);
    P.vx += (ix * spd - P.vx) * Math.min(1, dt * 10); P.vy += (iy * spd - P.vy) * Math.min(1, dt * 10);
    if (Math.abs(ix) + Math.abs(iy) > .1 && P.atkCd < W_IV() - .1) { const l = hyp(ix, iy); P.fx = ix / l; P.fy = iy / l; P.step += dt * 12; }
    moveEnt(P, P.vx * dt, P.vy * dt);
  }
  if (actHeld && !uiBlocking()) playerAttack();
  // 탐험한 덩어리
  E.explored.add(Math.floor(P.x / T / CH) + ',' + Math.floor(P.y / T / CH));
  // 몽실
  const C = E.C, tx = P.x - P.fx * 34, ty = P.y - P.fy * 34 - 6; C.x += (tx - C.x) * Math.min(1, dt * 4); C.y += (ty - C.y) * Math.min(1, dt * 4); C.hop = (C.hop + dt * 6) % TAU;
  // 몬스터
  for (const m of E.mons) monUpdate(m, dt);
  if (E.boss) bossUpdate(E.boss, dt);
  hazUpdate(dt);
  // 서로 밀어내기
  const bodies = [P, ...E.mons.filter(m => !m.dead && !m.fall)]; if (E.boss && !E.boss.dead) bodies.push(E.boss);
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    const a = bodies[i], b = bodies[j], dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > 90 || Math.abs(dy) > 90) continue;
    const d = hyp(dx, dy) || 1, o = a.r + b.r - d; if (o <= 0) continue;
    const ma = a === P ? 1 : a.mass || 1, mb = b === P ? 1 : b.mass || 1, s = ma + mb, nx = dx / d, ny = dy / d;
    if (a !== P || P.roll <= 0) moveEnt(a, -nx * o * mb / s, -ny * o * mb / s);
    moveEnt(b, nx * o * ma / s, ny * o * ma / s);
  }
  for (const n of E.nodes) { if (n.gone) continue; n.shake = Math.max(0, n.shake - dt); const dx = P.x - n.x, dy = P.y - n.y, d = hyp(dx, dy) || 1, o = P.r + 16 - d; if (o > 0) moveEnt(P, dx / d * o, dy / d * o); }
  // 투사체
  for (const p of E.projs) {
    p.life -= dt; const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
    if (tileAt(nx, ny) === 2) { p.life = 0; if (p.burst) burst(p); continue; }
    p.x = nx; p.y = ny;
    if (p.enemy) { if (hyp(P.x - p.x, P.y - p.y) < P.r + p.r) { p.life = 0; hurtPlayer(p.atk, p.x - p.vx * .05, p.y - p.vy * .05); } continue; }
    for (const m of allTargets()) { if (p.hitSet && p.hitSet.has(m)) continue; if (hyp(m.x - p.x, m.y - p.y) < m.r + p.r) { hitMon(m, p.mult, { kb: p.kb, root: p.root, ox: p.x - p.vx * .05, oy: p.y - p.vy * .05 }); if (p.pierce) { (p.hitSet = p.hitSet || new Set()).add(m); } else { p.life = 0; if (p.burst) burst(p); break; } } }
    if (p.life > 0) for (const n of E.nodes) if (!n.gone && hyp(n.x - p.x, n.y - p.y) < 18) { n.hp--; n.shake = .25; if (n.hp <= 0) breakNode(n); p.life = 0; break; }
    if (p.life <= 0 && p.burst && !p.bursted) burst(p);
  }
  E.projs = E.projs.filter(p => p.life > 0);
  // 장판
  for (const z of E.zones) {
    z.t -= dt; z.tt -= dt; if (z.follow) { z.x = P.x; z.y = P.y; }
    if (z.tt <= 0) { z.tt = z.tick; for (const m of allTargets()) if (hyp(m.x - z.x, m.y - z.y) < z.r + m.r) hitMon(m, z.mult, { kb: 40, ox: z.x, oy: z.y }); }
  }
  E.zones = E.zones.filter(z => z.t > 0);
  // 떨어진 것 줍기
  for (const d of E.drops) {
    d.age += dt; d.vz -= 700 * dt; d.z += d.vz * dt; if (d.z < 0) { d.z = 0; d.vz *= -.35; }
    const f = Math.exp(-3 * dt); d.vx *= f; d.vy *= f;
    const dx = P.x - d.x, dy = P.y - d.y, dist = hyp(dx, dy);
    if (d.age > .4 && dist < 110) { d.vx += dx / (dist || 1) * 900 * dt; d.vy += dy / (dist || 1) * 900 * dt; }
    const nx = d.x + d.vx * dt, ny = d.y + d.vy * dt; if (tileAt(nx, ny) !== 2) { d.x = nx; d.y = ny; }
    if (d.age > .4 && dist < 26) {
      d.got = true;
      if (d.k === '★') { E.star += d.n; floatText('+' + d.n, d.x, d.y - 14, '#ffcf3a', 14); }
      else if (d.k === 'gear') { E.gear.push(d.g); floatText(gearName(d.g), d.x, d.y - 18, RARITY[d.g.rar].c === '#8a94a0' ? '#ffffff' : '#c9d3ff', 15); }
      else { E.bag[d.k] = (E.bag[d.k] || 0) + d.n; floatText('+' + ITEMS[d.k].n, d.x, d.y - 14, '#ffffff', 14); }
    }
  }
  E.drops = E.drops.filter(d => !d.got);
  // 효과
  for (const f of E.fx) { f.life -= dt; if (f.k === 'txt') f.y -= 34 * dt; if (f.k === 'ring') f.r += (f.grow || 220) * dt; }
  E.fx = E.fx.filter(f => f.life > 0);
  E.mons = E.mons.filter(m => !(m.gone || m.dead > .7));
  E.shake = Math.max(0, E.shake - dt);
  // 출구, 보스
  if (E.exitPos && !E.exitDone && hyp(P.x - E.exitPos.x, P.y - E.exitPos.y) < 34) depthDone();
  if (E.boss) {
    const b = E.boss; $('bossName').textContent = b.n + (b.stagger > 0 ? ' · 흔들림!' : '');
    $('bossHp').style.width = clamp(b.hp / b.max * 100, 0, 100) + '%'; $('bossBal').style.width = clamp(b.bal / b.balMax * 100, 0, 100) + '%';
    if (E.bossDone) { E.doneT -= dt; if (E.doneT <= 0) finishBoss(); }
  }
  camTo(P.x, P.y, E.W * T, E.H * T, false);
}
const W_IV = () => WEAPONS[S.gear.weapon ? weaponType() : 'stick'].iv;
function burst(p) { p.bursted = true; E.fx.push({ k: 'boom', x: p.x, y: p.y, r: p.burst, life: .35, max: .35, col: '#c98a3c' }); for (const m of allTargets()) if (hyp(m.x - p.x, m.y - p.y) < p.burst + m.r) { m.root = Math.max(m.root, m.boss ? 1 : p.root || 2); } }

/* ---------- 그리기 ---------- */
let expClouds = Array.from({ length: 10 }, () => ({ x: rnd(0, 1), y: rnd(0, 1), s: rnd(.6, 1.4), v: rnd(.004, .012) }));
function drawExp(t) {
  const reg = REGIONS[E.region];
  screen(); const g = cx.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, reg.sky[0]); g.addColorStop(1, reg.sky[1]); cx.fillStyle = g; cx.fillRect(0, 0, SW, SH);
  for (const c of expClouds) { c.x = (c.x + c.v * .016) % 1.2; drawCloud(c.x * (SW + 300) - 150 - view.x * .1 % 200, c.y * SH, c.s, 'rgba(255,255,255,.45)'); }
  world();
  if (E.shake > 0) cx.translate(rnd(-3, 3), rnd(-3, 3));
  const x0 = Math.max(0, Math.floor(view.x / T) - 1), x1 = Math.min(E.W - 1, Math.ceil((view.x + view.w) / T) + 1);
  const y0 = Math.max(0, Math.floor(view.y / T) - 1), y1 = Math.min(E.H - 1, Math.ceil((view.y + view.h) / T) + 1);
  const at = (tx, ty) => tx < 0 || ty < 0 || tx >= E.W || ty >= E.H ? 0 : E.tiles[ty * E.W + tx];
  // 낭떠러지 아랫면
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (at(tx, ty) && !at(tx, ty + 1)) { cx.fillStyle = shade(reg.wall, -.25); cx.fillRect(tx * T, ty * T + T - 2, T, 22); cx.fillStyle = shade(reg.wall, -.4); cx.beginPath(); cx.moveTo(tx * T + 8, ty * T + T + 20); cx.lineTo(tx * T + 24, ty * T + T + 40 + (tx * 7 % 3) * 8); cx.lineTo(tx * T + 40, ty * T + T + 20); cx.fill(); }
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { const v = at(tx, ty); if (!v) continue; cx.fillStyle = (tx + ty) % 2 ? reg.floor : reg.floor2; cx.fillRect(tx * T, ty * T, T, T); }
  // 가장자리 테두리
  cx.strokeStyle = 'rgba(255,255,255,.55)'; cx.lineWidth = 3;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { if (!at(tx, ty)) continue; cx.beginPath(); if (!at(tx, ty - 1)) { cx.moveTo(tx * T, ty * T + 1); cx.lineTo(tx * T + T, ty * T + 1); } if (!at(tx - 1, ty)) { cx.moveTo(tx * T + 1, ty * T); cx.lineTo(tx * T + 1, ty * T + T); } if (!at(tx + 1, ty)) { cx.moveTo(tx * T + T - 1, ty * T); cx.lineTo(tx * T + T - 1, ty * T + T); } cx.stroke(); }
  // 출구
  if (E.exitPos) { const { x, y } = E.exitPos; cx.save(); cx.translate(x, y); for (let i = 0; i < 3; i++) { cx.rotate(t * 2 + i); cx.strokeStyle = ['#ffffff', '#8fd8ff', '#ffcf3a'][i]; cx.lineWidth = 4; cx.beginPath(); cx.arc(0, 0, 18 + i * 6, 0, 4); cx.stroke(); } cx.restore(); label('출구', x, y + 40, 14); }
  // 장판·위험
  for (const z of E.zones) { cx.fillStyle = z.col; cx.globalAlpha = .22; circ(z.x, z.y, z.r); cx.fill(); cx.globalAlpha = 1; if (z.rain) for (let i = 0; i < 6; i++) { const a = t * 7 + i * 1.1, rr2 = (i * 37 % z.r); cx.fillStyle = z.col; circ(z.x + Math.cos(a) * rr2, z.y + Math.sin(a) * rr2 * .6, 4); cx.fill(); } }
  for (const h of E.haz) drawHaz(h, t);
  // 세로 정렬
  const sp = [];
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (at(tx, ty) === 2) sp.push({ y: ty * T + T, d: () => drawRock(tx * T, ty * T, reg) });
  for (const n of E.nodes) if (!n.gone && onScreen(n.x, n.y)) sp.push({ y: n.y + 8, d: () => drawNode(n, t) });
  for (const m of E.mons) if (onScreen(m.x, m.y)) sp.push({ y: m.y, d: () => drawMon(m, t) });
  if (E.boss) sp.push({ y: E.boss.y, d: () => drawBoss(E.boss, t) });
  const P = E.P, C = E.C;
  sp.push({ y: C.y, d: () => blob(C.x, C.y - Math.abs(Math.sin(C.hop)) * 4, 10, '#ffffff', { round: true, lx: P.fx, ly: P.fy }) });
  sp.push({ y: P.y, d: () => { if (P.inv > 0 && P.roll <= 0 && Math.floor(t * 20) % 2) cx.globalAlpha = .5; drawPlayer(P.x, P.y, P.fx, P.fy, P.roll > 0 ? .2 : hyp(P.vx, P.vy) > 20 ? Math.sin(P.step) * .05 : 0, t, { flash: P.flash, swing: P.swing > 0 ? -1.2 + (1 - P.swing / .18) * 2 : 0 }); cx.globalAlpha = 1; if (P.guard > 0) { cx.strokeStyle = 'rgba(191,232,255,.9)'; cx.lineWidth = 4; circ(P.x, P.y, 24); cx.stroke(); } } });
  sp.sort((a, b) => a.y - b.y).forEach(s => s.d());
  for (const d of E.drops) { if (!onScreen(d.x, d.y)) continue; shadow(d.x, d.y + 6, 7); if (d.k === '★') star(d.x, d.y - d.z, 7, '#ffcf3a'); else if (d.k === 'gear') { drawGearIcon(gearIconKey(d.g).slice(5), d.x, d.y - d.z - 4, 1); cx.strokeStyle = RARITY[d.g.rar].c; cx.lineWidth = 2; circ(d.x, d.y - d.z - 4, 14); cx.stroke(); } else drawItem(d.k, d.x, d.y - d.z - 4, .9); }
  for (const p of E.projs) { cx.fillStyle = p.col; if (p.arrow) { cx.save(); cx.translate(p.x, p.y); cx.rotate(Math.atan2(p.vy, p.vx)); cx.fillRect(-12, -1.5, 18, 3); cx.beginPath(); cx.moveTo(10, -5); cx.lineTo(16, 0); cx.lineTo(10, 5); cx.fill(); cx.restore(); } else { circ(p.x, p.y, p.r); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.6)'; circ(p.x - 2, p.y - 2, p.r * .4); cx.fill(); } }
  for (const f of E.fx) drawExpFx(f, t);
  if (E.fog) { screen(); cx.fillStyle = `rgba(120,120,130,${.25 + .1 * Math.sin(t * 2)})`; cx.fillRect(0, 0, SW, SH); }
}
function drawRock(x, y, reg) { cx.fillStyle = shade(reg.wall, -.2); rr(x + 2, y + 10, T - 4, T - 8, 8); cx.fill(); cx.fillStyle = reg.wall; rr(x + 2, y - 8, T - 4, T - 6, 8); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.18)'; rr(x + 8, y - 4, 16, 8, 4); cx.fill(); }
function drawNode(n, t) {
  const x = n.x + (n.shake > 0 ? Math.sin(t * 80) * 3 : 0), y = n.y; shadow(x, y + 12, 18);
  if (n.chest) { cx.fillStyle = '#a86d3c'; rr(x - 16, y - 12, 32, 22, 5); cx.fill(); cx.fillStyle = '#ffcf3a'; cx.fillRect(x - 16, y - 4, 32, 4); cx.fillRect(x - 3, y - 6, 6, 8); return; }
  switch (n.mat) {
    case 'wood': cx.fillStyle = '#8a5a37'; cx.fillRect(x - 5, y - 16, 10, 26); cx.fillStyle = REGIONS[E.region].wall; circ(x, y - 26, 18); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.2)'; circ(x - 6, y - 30, 6); cx.fill(); break;
    case 'stone': cx.fillStyle = '#8f99a3'; ell(x, y, 18, 13); cx.fill(); cx.fillStyle = '#b7c0c8'; ell(x - 4, y - 4, 9, 6); cx.fill(); break;
    default: { const it = ITEMS[n.mat]; cx.fillStyle = it.ic[1]; for (const [a, b, r] of [[-8, -4, 9], [7, -6, 10], [0, -14, 9]]) { circ(x + a, y + b, r); cx.fill(); } cx.fillStyle = it.ic[2] || '#fff'; circ(x - 3, y - 12, 4); cx.fill(); }
  }
}
function drawMon(m, t) {
  if (m.fall) { const s = Math.max(0, 1 - m.fall / .6); blob(m.x, m.y + m.fall * 90, m.r, m.col, { enemy: true, sc: s, alpha: s, noShadow: true }); return; }
  if (m.dead) { const s = 1 - m.dead / .7; blob(m.x, m.y - m.dead * 40, m.r, '#e8fff0', { enemy: true, calm: true, alpha: s, noShadow: true }); return; }
  const warn = m.state === 'warn';
  if (warn && m.ai === 'slam') { cx.fillStyle = 'rgba(255,80,60,.22)'; circ(m.x, m.y, 80); cx.fill(); cx.strokeStyle = 'rgba(255,80,60,.6)'; cx.lineWidth = 2; circ(m.x, m.y, 80 * (1 - m.st / .9)); cx.stroke(); }
  if (warn && m.ai === 'charge') { cx.save(); cx.translate(m.x, m.y); cx.rotate(m.ang); cx.fillStyle = 'rgba(255,80,60,.25)'; cx.fillRect(0, -m.r, 250, m.r * 2); cx.restore(); }
  const sq = Math.sin(m.wob) * .04 + (warn ? .1 : 0);
  blob(m.x, m.y, m.r, m.col, { enemy: true, sq, flash: m.flash, lx: clamp((E.P.x - m.x) / 100, -1, 1), ly: clamp((E.P.y - m.y) / 100, -1, 1), sleep: m.sleep > 0, ears: m.type === 'charger', round: m.type === 'tough', crown: m.elite });
  if (m.type === 'shooter') { cx.fillStyle = '#5fb052'; ell(m.x + 4, m.y - m.r - 2, 7, 3, -.5); cx.fill(); }
  if (m.root > 0) { cx.strokeStyle = '#4f9d5a'; cx.lineWidth = 3; ell(m.x, m.y + m.r * .7, m.r, m.r * .35); cx.stroke(); }
  if (m.slow > 0) { cx.fillStyle = 'rgba(143,216,255,.35)'; circ(m.x, m.y, m.r); cx.fill(); }
  if (warn) label('!', m.x, m.y - m.r - 14, 18, '#ff3b3b');
  if (m.hp < m.max || m.elite) { const w = m.r * 2; cx.fillStyle = 'rgba(0,0,0,.35)'; rr(m.x - w / 2, m.y - m.r - 8, w, 5, 2); cx.fill(); cx.fillStyle = '#ff7a59'; rr(m.x - w / 2, m.y - m.r - 8, w * m.hp / m.max, 5, 2); cx.fill(); }
  if (m.elite) label(m.name, m.x, m.y + m.r + 12, 12, '#ffe9a0', '#12304a');
}
function drawBoss(b, t) {
  if (b.dead) { const s = Math.max(0, 1 - b.dead / 2); blob(b.x, b.y - b.dead * 20, b.r, '#e8fff0', { enemy: true, calm: true, alpha: s }); return; }
  const k = b.key;
  if (k === 'tree') { cx.fillStyle = '#6b4329'; cx.fillRect(b.x - 14, b.y - 10, 28, 40); }
  blob(b.x, b.y, b.r, b.col, { enemy: true, sq: Math.sin(b.wob) * .03, flash: b.flash, lx: clamp((E.P.x - b.x) / 150, -1, 1), ly: clamp((E.P.y - b.y) / 150, -1, 1), sleep: b.stagger > 0 });
  if (k === 'toad') { cx.fillStyle = '#ff8a3c'; for (const s of [-1, 1]) { circ(b.x + s * 18, b.y - b.r + 4, 6 + Math.sin(t * 8) * 1.5); cx.fill(); } }
  if (k === 'tree') { cx.fillStyle = '#5fb052'; for (const [a, c] of [[-30, -52], [0, -64], [30, -52]]) { circ(b.x + a, b.y + c, 24); cx.fill(); } cx.strokeStyle = '#4f9d5a'; cx.lineWidth = 4; for (let i = 0; i < 3; i++) { cx.beginPath(); cx.arc(b.x, b.y, b.r - 4, i * 2 + t * .3, i * 2 + 1 + t * .3); cx.stroke(); } }
  if (k === 'whale') { cx.fillStyle = '#ffffff'; cx.beginPath(); cx.moveTo(b.x + b.r - 6, b.y - 6); cx.lineTo(b.x + b.r + 22, b.y - 22); cx.lineTo(b.x + b.r + 18, b.y + 10); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.7)'; circ(b.x - 6, b.y - b.r - 10 - (t * 30 % 20), 5); cx.fill(); }
  if (k === 'lamp') { cx.fillStyle = 'rgba(255,207,58,.4)'; circ(b.x, b.y - b.r - 10, 16 + Math.sin(t * 4) * 3); cx.fill(); star(b.x, b.y - b.r - 10, 9, '#ffcf3a'); }
  if (b.stagger > 0) for (let i = 0; i < 3; i++) star(b.x + Math.cos(t * 4 + i * 2) * 30, b.y - b.r - 8 + Math.sin(t * 4 + i * 2) * 6, 6, '#ffe26a');
}
function drawHaz(h, t) {
  const p = clamp(h.t / h.warn, 0, 1), alpha = h.done ? .5 : .18 + p * .2;
  cx.fillStyle = `rgba(255,70,50,${alpha})`; cx.strokeStyle = 'rgba(255,70,50,.7)'; cx.lineWidth = 2;
  if (h.kind === 'circle') { circ(h.x, h.y, h.r); cx.fill(); circ(h.x, h.y, h.r * p); cx.stroke(); }
  else if (h.kind === 'line' || h.kind === 'beam') { cx.save(); cx.translate(h.x, h.y); cx.rotate(h.a); if (h.kind === 'beam' && h.t > h.warn) cx.fillStyle = 'rgba(255,200,80,.6)'; cx.fillRect(0, -h.w / 2, h.len, h.w); cx.restore(); }
  else if (h.kind === 'ring') { cx.beginPath(); cx.arc(h.x, h.y, h.r, 0, TAU); cx.arc(h.x, h.y, h.inner, 0, TAU, true); cx.fill(); }
}
function drawExpFx(f, t) {
  const a = Math.max(0, f.life / (f.max || .3));
  if (f.k === 'arc') { cx.fillStyle = f.col; cx.globalAlpha = a * .45; cx.beginPath(); cx.moveTo(f.x, f.y); cx.arc(f.x, f.y, f.r, f.a - f.w / 2, f.a + f.w / 2); cx.closePath(); cx.fill(); cx.globalAlpha = 1; }
  else if (f.k === 'disc') { cx.fillStyle = f.col; cx.globalAlpha = a * .35; circ(f.x, f.y, f.r * (1.1 - a * .3)); cx.fill(); cx.globalAlpha = 1; }
  else if (f.k === 'boom') { cx.fillStyle = f.col; cx.globalAlpha = a * .5; circ(f.x, f.y, f.r * (1.2 - a * .4)); cx.fill(); cx.globalAlpha = 1; }
  else if (f.k === 'warnDot') { cx.fillStyle = `rgba(255,80,60,${a * .5})`; circ(f.x, f.y, 30 + (1 - a) * 20); cx.fill(); }
  else drawFx(f, t);
}
function drawExpMini(c, w, h, big) {
  c.clearRect(0, 0, w, h);
  const s = Math.min(w / E.W, h / E.H), ox = (w - E.W * s) / 2, oy = (h - E.H * s) / 2;
  for (let ty = 0; ty < E.H; ty++) for (let tx = 0; tx < E.W; tx++) {
    const v = E.tiles[ty * E.W + tx]; if (!v) continue;
    if (!E.explored.has(Math.floor(tx / CH) + ',' + Math.floor(ty / CH)) && E.depth < 4) continue;
    c.fillStyle = v === 2 ? 'rgba(80,70,60,.9)' : 'rgba(255,255,255,.85)'; c.fillRect(ox + tx * s, oy + ty * s, s + .4, s + .4);
  }
  if (E.exitPos && E.explored.has(Math.floor(E.exitPos.x / T / CH) + ',' + Math.floor(E.exitPos.y / T / CH))) { c.fillStyle = '#4fb7ff'; c.beginPath(); c.arc(ox + E.exitPos.x / T * s, oy + E.exitPos.y / T * s, big ? 7 : 3.5, 0, TAU); c.fill(); }
  if (E.boss && !E.boss.dead) { c.fillStyle = '#ff3b3b'; c.beginPath(); c.arc(ox + E.boss.x / T * s, oy + E.boss.y / T * s, big ? 8 : 4, 0, TAU); c.fill(); }
  c.fillStyle = '#ff6b4a'; c.beginPath(); c.arc(ox + E.P.x / T * s, oy + E.P.y / T * s, big ? 6 : 3.5, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke();
}

/* ---------- 지도 창 ---------- */
function openMap() {
  if (scene === EXP) { openDrawer('map', '원정 지도', [{ id: 'm', n: '지도', render: () => { const c = document.createElement('canvas'); c.width = c.height = 320; drawExpMini(c.getContext('2d'), 320, 320, true); return `<p>${EXP.objective()}</p><img src="${c.toDataURL()}" alt="지금까지 지나온 원정 지도" style="width:100%;max-width:320px;display:block;margin:auto;background:rgba(18,48,74,.6);border-radius:14px"><p class="muted">파란 점이 출구(바람 소용돌이), 빨간 점이 나예요. 지나간 곳만 보여요.</p><div class="btns"><button type="button" class="alt" data-a="${act('lv', () => { closeDrawer(); expLeave(); })}">원정 끝내고 섬으로</button></div>`; } }]); return; }
  if (scene !== HOME) return;
  openDrawer('map', '원정 열기구', [{ id: 'r', n: '어디로 갈까요?', render: renderRegions }]);
}
function renderRegions() {
  let h = `<p class="muted">깊이 1~3을 지나면 보스가 있어요. 제한 시간이 지나면 안개가 짙어지고 30초 뒤 열기구가 데리러 와요(모은 것 그대로). 쓰러지면 모은 재료의 절반을 잃어요.</p>`;
  REGIONS.forEach((r, i) => {
    const open = regionOpen(i), B = BOSSES[r.boss];
    h += `<div class="row"><div class="tx"><b>${r.n}</b> <span class="tag">Lv${r.lv[0]}~${r.lv[1]}</span>${S.beat[i] ? '<span class="tag">✓ 달램</span>' : ''}<small>보스: ${B.n}${r.wind ? ` · 풀면: ${JOBS[Object.keys(JOBS).find(j => JOBS[j].wind === r.wind)].n} 직업` : ''}<br>재료: ${r.mats.map(m => ITEMS[m].n).join(', ')}${open ? '' : `<br>${REGIONS[i - 1].n}의 보스를 먼저 달래요`}</small></div><button type="button" ${open ? '' : 'disabled'} data-a="${act('go', v => startExpedition(+v))}" data-v="${i}">출발</button></div>`;
  });
  h += `<p class="muted">빠른 칸 1: ${S.quick[0] && ITEMS[S.quick[0]] ? ITEMS[S.quick[0]].n + ' ' + (S.inv[S.quick[0]] || 0) + '개' : '비었음'} · 빠른 칸 2: ${S.quick[1] && ITEMS[S.quick[1]] ? ITEMS[S.quick[1]].n + ' ' + (S.inv[S.quick[1]] || 0) + '개' : '비었음'}</p>`;
  return h;
}
