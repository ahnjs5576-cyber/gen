'use strict';
/* 홈 섬: 큰 섬, 카메라, 밭, NPC, 가구 놓기 */
const IW = ISLAND_W * T, IH = ISLAND_H * T;
const AXS = [15.5, 15.5, 18, 18, 21, 21, 23, 25, 27, 31], AYS = [13, 13, 14.5, 14.5, 16, 16, 17, 18, 18.5, 19.5];
let land = new Uint8Array(ISLAND_W * ISLAND_H), landLv = 0;
const MUST = [...Object.values(NPCS), ...STATIONS];
function buildLand() {
  const lv = islandLv(); landLv = lv;
  const ax = AXS[Math.min(lv, 10) - 1], ay = AYS[Math.min(lv, 10) - 1];
  for (let ty = 0; ty < ISLAND_H; ty++) for (let tx = 0; tx < ISLAND_W; tx++) {
    const dx = (tx + .5 - 32) / ax, dy = (ty + .5 - 20) / ay;
    const n = (Math.sin(tx * .7) * Math.cos(ty * .9) + Math.sin((tx + ty) * .35)) * .06;
    let ok = dx * dx + dy * dy + n < 1;
    if (!ok) for (const m of MUST) if (Math.abs(m.tx - tx) <= 2 && Math.abs(m.ty - ty) <= 2) { ok = true; break; }
    if (!ok && tx >= FARM.tx - 1 && tx <= FARM.tx + PLOT_COLS && ty >= FARM.ty - 1 && ty <= FARM.ty + 6) ok = true;
    land[ty * ISLAND_W + tx] = ok && tx > 0 && ty > 0 && tx < ISLAND_W - 1 && ty < ISLAND_H - 2 ? 1 : 0;
  }
  buildDecor();
}
function onIslandGrow() { if (islandLv() !== landLv) buildLand(); }
const isLand = (tx, ty) => tx >= 0 && ty >= 0 && tx < ISLAND_W && ty < ISLAND_H && land[ty * ISLAND_W + tx] === 1;
const plotTile = i => ({ tx: FARM.tx + i % PLOT_COLS, ty: FARM.ty + Math.floor(i / PLOT_COLS) });
const plotOpen = i => i < PLOTS_BY_ISLAND(islandLv());
const PATHS = new Set();
(function () {
  const add = (x, y) => { if (x >= FARM.tx - 1 && x <= FARM.tx + PLOT_COLS && y >= FARM.ty - 1 && y <= FARM.ty + 6) return; PATHS.add(x + ',' + y); };
  const line = (a, b) => { let x = a.tx, y = a.ty + 1; while (x !== b.tx) { add(x, y); x += Math.sign(b.tx - x); } while (y !== b.ty + 1) { add(x, y); y += Math.sign(b.ty + 1 - y); } add(x, y); };
  const hub = { tx: 32, ty: 17 };
  for (const s of STATIONS) line(hub, s);
  line(hub, { tx: FARM.tx + 6, ty: FARM.ty + 2 });
})();
let decor = [];
function buildDecor() {
  const rng = mulberry32(99); decor = [];
  for (let ty = 1; ty < ISLAND_H - 1; ty++) for (let tx = 1; tx < ISLAND_W - 1; tx++) {
    if (!isLand(tx, ty) || PATHS.has(tx + ',' + ty)) { rng(); continue; }
    const r = rng();
    if (MUST.some(m => Math.abs(m.tx - tx) <= 2 && Math.abs(m.ty - ty) <= 2)) continue;
    if (tx >= FARM.tx - 1 && tx <= FARM.tx + PLOT_COLS && ty >= FARM.ty - 1 && ty <= FARM.ty + 6) continue;
    const edge = !isLand(tx, ty + 2) || !isLand(tx + 2, ty) || !isLand(tx - 2, ty) || !isLand(tx, ty - 2);
    if (r < (edge ? .16 : .035)) decor.push({ k: rng() < .6 ? 'tree' : 'bush', x: tx * T + 24, y: tx * 0 + ty * T + 30, tx, ty, s: .85 + rng() * .3 });
    else if (r < (edge ? .2 : .07)) decor.push({ k: 'flower', x: tx * T + 10 + rng() * 28, y: ty * T + 14 + rng() * 20, c: pick(['#ff8fb1', '#ffd54a', '#ffffff', '#c3a6ff']) });
  }
}

/* ---------- 밭 ---------- */
function cropTotal(c) { return CROPS[c].step * 4; }
function growPlots() {
  const now = Date.now(), fest = festivalToday() ? 1.1 : 1;
  S.plots.forEach((p, i) => {
    const dt = Math.max(0, (now - (p.t || now)) / 1000); p.t = now;
    if (!p.c || p.root >= 0 || p.g >= 1) return;
    const cr = CROPS[p.c];
    let sp = (p.w || cr.dry ? 1 : .5) * fest;
    if (nearBean(i)) sp *= 1.1;
    p.g = Math.min(1, p.g + dt * sp / cropTotal(p.c));
  });
}
function nearBean(i) { const { tx, ty } = plotTile(i); return S.plots.some((q, j) => j !== i && q.c === 'bean' && q.root < 0 && Math.abs(plotTile(j).tx - tx) + Math.abs(plotTile(j).ty - ty) === 1); }
function bigCells(i) { const c = i % PLOT_COLS; return c < PLOT_COLS - 1 ? [i, i + 1, i + PLOT_COLS, i + PLOT_COLS + 1] : null; }
function canPlant(i, crop) {
  if (!plotOpen(i) || S.plots[i].c) return '이미 심었어요';
  if (CROPS[crop].big) { const cells = bigCells(i); if (!cells || cells.some(j => j >= S.plots.length || !plotOpen(j) || S.plots[j].c)) return '노을호박은 빈 칸 2×2가 필요해요'; }
  return '';
}
function plant(i, seed) {
  const crop = ITEMS[seed].c, why = canPlant(i, crop); if (why) { toast(why); return false; }
  if (!takeItem(seed)) return false;
  const p = S.plots[i]; Object.assign(p, { c: crop, g: 0, w: false, t: Date.now(), root: -1 });
  if (CROPS[crop].big) for (const j of bigCells(i).slice(1)) Object.assign(S.plots[j], { c: crop, g: 0, w: false, t: Date.now(), root: i });
  S.lastSeed = seed; fire('plant', crop); fx.push({ k: 'puff', x: plotTile(i).tx * T + 24, y: plotTile(i).ty * T + 30, life: .4 }); saveSoon(); return true;
}
function water(i) { const p = S.plots[i]; if (!p.c || p.w || p.g >= 1) return; p.w = true; fire('water'); fx.push({ k: 'drops', x: plotTile(i).tx * T + 24, y: plotTile(i).ty * T + 20, life: .6 }); saveSoon(); }
function harvest(i) {
  const p = S.plots[i], cr = CROPS[p.c]; if (!p.c || p.g < 1) return;
  const id = p.c; addItem(id, cr.y);
  let msg = `${ITEMS[id].n} ${cr.y}개 수확`;
  if (cr.seedBack) { const n = irnd(cr.seedBack[0], cr.seedBack[1]); addItem(cr.seed, n); msg += `, 씨앗 ${n}개`; }
  if (cr.big) for (const j of bigCells(i).slice(1)) S.plots[j] = freshPlot();
  S.plots[i] = freshPlot();
  addSeedlight(2); gainExp(3); fire('harvest', id); toast(msg);
  fx.push({ k: 'item', id, x: plotTile(i).tx * T + 24, y: plotTile(i).ty * T + 20, life: .8 }); saveSoon();
}

/* ---------- 섬 장면 ---------- */
const HP_ = { x: 32 * T + 24, y: 16 * T + 24, vx: 0, vy: 0, fx: 0, fy: 1, r: 14, step: 0 };
let fx = [], placing = null, homeTarget = null, targetCand = null, candT = 0, homeTime = 0;
const homeClouds = Array.from({ length: 14 }, () => ({ x: rnd(-200, IW + 200), y: rnd(-100, IH + 200), s: rnd(.8, 1.8), v: rnd(6, 16) }));
function homeObstacles() {
  const o = [];
  for (const k in NPCS) { const n = NPCS[k]; o.push({ x: n.tx * T + 24, y: n.ty * T + 30, r: 16 }); }
  for (const s of STATIONS) o.push({ x: s.tx * T + 24, y: s.ty * T + 30, r: s.id === 'house' ? 40 : s.id === 'arena' ? 26 : 22 });
  for (const f of S.furn) o.push({ x: f.tx * T + 24, y: f.ty * T + 30, r: 15 });
  for (const d of decor) if (d.k === 'tree') o.push({ x: d.x, y: d.y, r: 14 });
  return o;
}
let obstCache = null;
function homeCollide(P) {
  const tx = Math.floor(P.x / T), ty = Math.floor(P.y / T);
  // 땅 밖으로 못 나감
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    if (isLand(tx + dx, ty + dy)) continue;
    const bx = (tx + dx) * T, by = (ty + dy) * T;
    const nx = clamp(P.x, bx, bx + T), ny = clamp(P.y, by, by + T), d = hyp(P.x - nx, P.y - ny);
    if (d < P.r && d > 0) { P.x += (P.x - nx) / d * (P.r - d); P.y += (P.y - ny) / d * (P.r - d); }
  }
  if (!isLand(Math.floor(P.x / T), Math.floor(P.y / T))) { P.x = 32 * T + 24; P.y = 16 * T + 24; }
  for (const o of obstCache) { const dx = P.x - o.x, dy = P.y - o.y, d = hyp(dx, dy) || 1, m = o.r + P.r - d; if (m > 0) { P.x += dx / d * m; P.y += dy / d * m; } }
}
function homeTargets() {
  const P = HP_, out = [];
  const addT = (x, y, o) => { const d = hyp(x - P.x, y - P.y); if (d < 72 + (o.extra || 0)) out.push({ ...o, x, y, d }); };
  for (const k in NPCS) { const n = NPCS[k]; addT(n.tx * T + 24, n.ty * T + 26, { kind: 'npc', id: k, name: n.n, extra: 10 }); }
  for (const s of STATIONS) addT(s.tx * T + 24, s.ty * T + 28, { kind: 'st', id: s.id, name: s.n, extra: s.id === 'house' ? 30 : 12 });
  S.plots.forEach((p, i) => { if (!plotOpen(i)) return; const t = plotTile(i); addT(t.tx * T + 24, t.ty * T + 24, { kind: 'plot', i, name: '밭' }); });
  for (const f of S.furn) addT(f.tx * T + 24, f.ty * T + 28, { kind: 'furn', f, name: ITEMS[f.id].n });
  return out;
}
function pickTarget(dt) {
  const P = HP_, list = homeTargets(); const fa = Math.atan2(P.fy, P.fx);
  let best = null, bs = 1e9;
  for (const c of list) { const a = Math.atan2(c.y - P.y, c.x - P.x); const inCone = Math.abs(angDiff(fa, a)) <= 70 * Math.PI / 180 || c.d < 18; const sc = c.d * (inCone ? 1 : 1.6) - (c.kind === 'npc' ? 6 : 0); if (sc < bs) { bs = sc; best = c; } }
  const same = (a, b) => a && b && a.kind === b.kind && (a.id === b.id && a.i === b.i && a.f === b.f);
  if (!best) { homeTarget = null; targetCand = null; return; }
  const curStill = homeTarget && list.find(c => same(c, homeTarget));
  if (!curStill) { homeTarget = best; targetCand = null; return; }
  homeTarget = curStill;
  if (same(best, curStill)) { targetCand = null; return; }
  if (!same(best, targetCand)) { targetCand = best; candT = 0; }
  candT += dt; if (candT >= .25) { homeTarget = best; targetCand = null; }
}
function targetInfo(t) {
  if (!t) return null;
  if (t.kind === 'npc') { const n = NPCS[t.id]; const st = curStep(); const talk = st && st.ev === 'talk:' + t.id; return { label: talk ? '대화' : n.act, ui: true }; }
  if (t.kind === 'st') { const s = STATIONS.find(x => x.id === t.id); return { label: s.act, ui: true }; }
  if (t.kind === 'furn') return { label: '들기', ui: false };
  if (t.kind === 'plot') {
    const p = S.plots[t.i];
    if (p.root >= 0) return targetInfo({ kind: 'plot', i: p.root });
    if (!p.c) { const seed = S.lastSeed && has(S.lastSeed) ? S.lastSeed : null; return seed ? { label: '심기', ui: false, sub: ITEMS[seed].n } : { label: '심기', ui: true }; }
    if (p.g >= 1) return { label: '수확', ui: false };
    if (!p.w && !CROPS[p.c].dry) return { label: '물 주기', ui: false };
    return { label: fmtTime((1 - p.g) * cropTotal(p.c) / (festivalToday() ? 1.1 : 1)), ui: false, wait: true };
  }
}
function homeAction() {
  if (placing) { placeHere(); return; }
  const t = homeTarget; if (!t) return;
  HP_.fx = (t.x - HP_.x) / (t.d || 1); HP_.fy = (t.y - HP_.y) / (t.d || 1);
  if (t.kind === 'npc') talkTo(t.id);
  else if (t.kind === 'st') useStation(t.id);
  else if (t.kind === 'furn') { S.furn = S.furn.filter(f => f !== t.f); addItem(t.f.id); obstCache = homeObstacles(); toast(`${ITEMS[t.f.id].n}을(를) 가방에 넣었어요`); saveSoon(); }
  else if (t.kind === 'plot') {
    const i = S.plots[t.i].root >= 0 ? S.plots[t.i].root : t.i, p = S.plots[i];
    if (!p.c) { if (S.lastSeed && has(S.lastSeed)) plant(i, S.lastSeed); else openSeedPicker(i); }
    else if (p.g >= 1) harvest(i);
    else if (!p.w && !CROPS[p.c].dry) water(i);
    else toast(`${ITEMS[p.c].n}: 다 자라기까지 ${targetInfo(t).label}`);
  }
}
function talkTo(id) {
  const st = curStep();
  if (st && st.ev === 'talk:' + id) { sayLines(st.say || [[id, '…']], () => { advanceStory(); }); return; }
  if (st && st.say0 && st.say0[0][0] === id && !S['seen' + S.story.ch + '_' + S.story.st]) { S['seen' + S.story.ch + '_' + S.story.st] = 1; sayLines(st.say0, () => openNpcUI(id)); return; }
  openNpcUI(id);
}
function openNpcUI(id) {
  if (id === 'pin') openShop();
  else if (id === 'dodam') openSmith();
  else if (id === 'bori') openCraft('kitchen');
  else if (id === 'kkukku') openRequests();
  else if (id === 'sea') sayLines([['sea', pick(NPC_LINES.sea)]], () => openShrine());
  else sayLines([[id, pick(NPC_LINES[id] || ['…'])]]);
}
function useStation(id) {
  if (id === 'bench') openCraft('bench');
  else if (id === 'kitchen') openCraft('kitchen');
  else if (id === 'combine') openCombine();
  else if (id === 'anvil') openSmith();
  else if (id === 'board') openRequests();
  else if (id === 'shrine') openShrine();
  else if (id === 'dock') openMap();
  else if (id === 'arena') openCupLobby();
  else if (id === 'house') openWardrobe();
}
/* 가구 놓기 */
function startPlace(id) { if (!has(id)) return; placing = id; closeDrawer(); toast('놓을 곳을 바라보고 행동 버튼을 누르세요'); }
function placeTile() { const P = HP_; return { tx: Math.floor((P.x + P.fx * 44) / T), ty: Math.floor((P.y + P.fy * 44 + 6) / T) }; }
function tileFree(tx, ty) {
  if (!isLand(tx, ty)) return '섬 밖이에요';
  if (tx >= FARM.tx && tx < FARM.tx + PLOT_COLS && ty >= FARM.ty && ty < FARM.ty + 6) return '밭에는 못 놓아요';
  for (const m of MUST) if (Math.abs(m.tx - tx) <= 1 && Math.abs(m.ty - ty) <= 1) return '너무 가까워요';
  if (S.furn.some(f => f.tx === tx && f.ty === ty)) return '이미 있어요';
  if (decor.some(d => d.k === 'tree' && d.tx === tx && d.ty === ty)) return '나무가 있어요';
  if (Math.floor(HP_.x / T) === tx && Math.floor(HP_.y / T) === ty) return '내가 서 있어요';
  return '';
}
function placeHere() {
  const { tx, ty } = placeTile(), why = tileFree(tx, ty); if (why) { toast(why); return; }
  if (!takeItem(placing)) { placing = null; return; }
  const id = placing; S.furn.push({ uid: S.uid++, id, tx, ty });
  S.furnMax = S.furnMax || {}; const cnt = S.furn.filter(f => f.id === id).length;
  if (cnt > (S.furnMax[id] || 0)) { S.furnMax[id] = cnt; addSeedlight(ITEMS[id].sl); toast(`${ITEMS[id].n} 놓기! 씨앗빛 +${ITEMS[id].sl}`); } else toast(`${ITEMS[id].n}을(를) 놓았어요`);
  obstCache = homeObstacles(); fire('place', id);
  if (!has(id)) placing = null; saveSoon();
}

const HOME = {
  name: 'home',
  enter() { setZoom(autoZoom()); if (islandLv() !== landLv) buildLand(); obstCache = homeObstacles(); refreshStats(false); camTo(HP_.x, HP_.y, IW, IH, true); growPlots(); $('hTimer').hidden = true; $('bossBar').hidden = true; document.body.classList.remove('boss'); },
  resize() { setZoom(autoZoom()); camTo(HP_.x, HP_.y, IW, IH, true); },
  update(dt) {
    homeTime += dt;
    const P = HP_, [ix, iy] = inputDir(), spd = 190 * (1 + ST.spd / 100);
    P.vx += (ix * spd - P.vx) * Math.min(1, dt * 10); P.vy += (iy * spd - P.vy) * Math.min(1, dt * 10);
    if (Math.abs(ix) + Math.abs(iy) > .1) { const l = hyp(ix, iy); P.fx = ix / l; P.fy = iy / l; P.step += dt * 12; }
    P.x += P.vx * dt; P.y += P.vy * dt; homeCollide(P);
    camTo(P.x, P.y, IW, IH, false);
    pickTarget(dt);
    for (const f of fx) { f.life -= dt; f.y -= f.k === 'item' ? 30 * dt : 0; }
    fx = fx.filter(f => f.life > 0);
    if ((homeTime % 1) < dt) growPlots();
  },
  action: homeAction,
  actionInfo() { if (placing) return { label: '놓기', ui: false }; return targetInfo(homeTarget) || { label: '행동', ui: false }; },
  skillButtons() { return placing ? [{ n: '취소' }] : null; },
  skill(i) { if (placing && i === 0) { placing = null; toast('놓기를 그만뒀어요'); } },
  quick: null,
  onEsc() { if (placing) { placing = null; return true; } return false; },
  draw(t) { drawHome(t); },
  mini(m) { drawHomeMini(m); },
};

/* ---------- 그리기 ---------- */
function drawHome(t) {
  screen(); const fest = festivalToday();
  const g = cx.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, '#6fc0f0'); g.addColorStop(1, '#d6f0ff'); cx.fillStyle = g; cx.fillRect(0, 0, SW, SH);
  world();
  for (const c of homeClouds) { c.x += c.v * .016; if (c.x > IW + 300) c.x = -300; if (onScreen(c.x, c.y, 200)) drawCloud(c.x, c.y, c.s, 'rgba(255,255,255,.55)'); }
  if (islandLv() >= 7) { cx.lineWidth = 16; ['#ff8a8a', '#ffcf6a', '#9be15d', '#7cc8f2', '#a39bff'].forEach((c, i) => { cx.strokeStyle = c; cx.globalAlpha = .35; cx.beginPath(); cx.arc(IW / 2, IH * .95, IW * .45 - i * 16, Math.PI * 1.1, Math.PI * 1.9); cx.stroke(); }); cx.globalAlpha = 1; }
  const x0 = Math.max(0, Math.floor(view.x / T) - 1), x1 = Math.min(ISLAND_W - 1, Math.ceil((view.x + view.w) / T) + 1);
  const y0 = Math.max(0, Math.floor(view.y / T) - 1), y1 = Math.min(ISLAND_H - 1, Math.ceil((view.y + view.h) / T) + 2);
  // 섬 아랫면
  for (let ty = y0 - 3; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!isLand(tx, ty) || isLand(tx, ty + 1)) continue;
    const top = (ty + 1) * T - 8, depth = 50 + ((tx * 13 + ty * 7) % 5) * 14;
    cx.fillStyle = '#8a5a37'; cx.beginPath(); cx.moveTo(tx * T - 6, top); cx.lineTo(tx * T + T + 6, top); cx.lineTo(tx * T + T * .55, top + depth); cx.closePath(); cx.fill();
    cx.fillStyle = '#6b4329'; cx.beginPath(); cx.moveTo(tx * T + T * .5, top); cx.lineTo(tx * T + T + 6, top); cx.lineTo(tx * T + T * .55, top + depth); cx.closePath(); cx.fill();
    cx.fillStyle = '#a8744a'; cx.fillRect(tx * T - 4, top - 2, T + 8, 16);
  }
  cx.fillStyle = '#4f9e47'; for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (isLand(tx, ty)) { circ(tx * T + 24, ty * T + 32, 35); cx.fill(); }
  cx.fillStyle = '#7fcf6a'; for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (isLand(tx, ty)) { circ(tx * T + 24, ty * T + 24, 35); cx.fill(); }
  cx.fillStyle = '#8fda78'; for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (isLand(tx, ty) && (tx + ty) % 2 === 0) { rr(tx * T + 6, ty * T + 6, 36, 36, 12); cx.fill(); }
  cx.fillStyle = 'rgba(233,206,150,.8)'; for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (PATHS.has(tx + ',' + ty) && isLand(tx, ty)) { rr(tx * T + 6, ty * T + 10, 36, 28, 13); cx.fill(); }
  for (const d of decor) if (d.k === 'flower' && onScreen(d.x, d.y, 20)) { cx.fillStyle = d.c; for (let i = 0; i < 5; i++) { circ(d.x + Math.cos(i * 1.26) * 3, d.y + Math.sin(i * 1.26) * 3, 2.4); cx.fill(); } cx.fillStyle = '#ffcf3a'; circ(d.x, d.y, 1.8); cx.fill(); }
  // 밭
  S.plots.forEach((p, i) => {
    const q = plotTile(i), x = q.tx * T, y = q.ty * T; if (!onScreen(x, y)) return;
    if (!plotOpen(i)) { cx.strokeStyle = 'rgba(90,60,40,.35)'; cx.setLineDash([5, 5]); cx.lineWidth = 2; rr(x + 5, y + 5, 38, 38, 9); cx.stroke(); cx.setLineDash([]); return; }
    cx.fillStyle = '#6f4429'; rr(x + 3, y + 7, 42, 39, 10); cx.fill(); cx.fillStyle = p.c && (p.w || CROPS[p.c].dry) ? '#6a4026' : '#8a5a3b'; rr(x + 3, y + 3, 42, 39, 10); cx.fill();
    cx.strokeStyle = 'rgba(0,0,0,.12)'; cx.lineWidth = 2; for (const yy of [16, 26, 36]) { cx.beginPath(); cx.moveTo(x + 10, y + yy); cx.lineTo(x + 38, y + yy); cx.stroke(); }
  });
  S.plots.forEach((p, i) => { if (p.c && p.root < 0) { const q = plotTile(i); if (onScreen(q.tx * T, q.ty * T)) drawCrop(p, q.tx * T + 24, q.ty * T + 30, t, CROPS[p.c].big); } });
  // 세로로 정렬해 그린다
  const sp = [];
  for (const s of STATIONS) { const x = s.tx * T + 24, y = s.ty * T + 30; if (onScreen(x, y, 120)) sp.push({ y, d: () => drawStation(s, x, y, t) }); }
  for (const k in NPCS) { const n = NPCS[k], x = n.tx * T + 24, y = n.ty * T + 30; if (onScreen(x, y)) sp.push({ y: y + 1, d: () => drawNpc(k, x, y, t) }); }
  for (const f of S.furn) { const x = f.tx * T + 24, y = f.ty * T + 30; if (onScreen(x, y)) sp.push({ y, d: () => drawFurn(f.id, x, y, t) }); }
  for (const d of decor) if (d.k !== 'flower' && onScreen(d.x, d.y, 60)) sp.push({ y: d.y, d: () => drawTree(d, t) });
  const P = HP_; sp.push({ y: P.y, d: () => drawPlayer(P.x, P.y, P.fx, P.fy, hyp(P.vx, P.vy) > 20 ? Math.sin(P.step) * .05 : 0, t) });
  sp.sort((a, b) => a.y - b.y).forEach(s => s.d());
  if (fest) { for (let i = 0; i < 12; i++) { const x = 25 * T + i * T * 1.2, y = 12 * T + Math.sin(i) * 20; cx.fillStyle = ['#ff6b4a', '#ffcf3a', '#7cc8f2', '#8fda78'][i % 4]; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + 18, y); cx.lineTo(x + 9, y + 18); cx.fill(); } }
  for (const f of fx) drawFx(f, t);
  // 대상 표시
  if (placing) {
    const { tx, ty } = placeTile(), why = tileFree(tx, ty);
    cx.strokeStyle = why ? '#ff6b4a' : '#2f8a4a'; cx.lineWidth = 3; rr(tx * T + 3, ty * T + 3, 42, 42, 10); cx.stroke();
    cx.globalAlpha = .6; drawFurn(placing, tx * T + 24, ty * T + 30, t); cx.globalAlpha = 1;
    label(why || `${ITEMS[placing].n} 놓기 (${S.inv[placing] || 0})`, tx * T + 24, ty * T - 8, 14, why ? '#c2412a' : '#2f6a3a');
  } else if (homeTarget && $('dlg').hidden && $('drawer').hidden) {
    const tg = homeTarget, info = targetInfo(tg);
    if (tg.kind === 'plot') { const q = plotTile(S.plots[tg.i].root >= 0 ? S.plots[tg.i].root : tg.i); cx.strokeStyle = '#ffffff'; cx.lineWidth = 3; rr(q.tx * T + 2, q.ty * T + 2, 44, 44, 11); cx.stroke(); }
    else { cx.strokeStyle = 'rgba(255,255,255,.9)'; cx.lineWidth = 3; ell(tg.x, tg.y + 14, 26, 9); cx.stroke(); }
    const nm = tg.kind === 'plot' ? (S.plots[tg.i].c ? ITEMS[S.plots[(S.plots[tg.i].root >= 0 ? S.plots[tg.i].root : tg.i)].c].n : '빈 밭') : tg.name;
    bubble(`${nm} · ${info.label}${info.sub ? ' ' + info.sub : ''}${touchMode ? '' : ' [Space]'}`, tg.x, tg.y - 52, view);
  }
}
function drawPlayer(x, y, fx_, fy_, sq, t, o = {}) {
  const col = JOBS[S.job].col;
  blob(x, y, 14, col, { lx: fx_, ly: fy_, sq, hat: S.hat, ...o });
  const w = S.gear.weapon; if (!w) return;
  cx.save(); cx.translate(x + (fx_ >= 0 ? 13 : -13), y + 4 - (o.z || 0)); cx.scale(fx_ >= 0 ? 1 : -1, 1); cx.rotate(o.swing || 0); drawGearIcon(gearIconKey(w).slice(5), 6, -6, .9); cx.restore();
}
function drawNpc(k, x, y, t) {
  const n = NPCS[k], P = HP_, lx = clamp((P.x - x) / 120, -1, 1), ly = clamp((P.y - y) / 120, -1, 1);
  blob(x, y + Math.sin(t * 2 + n.tx) * 1.5, n.r, n.col, { lx, ly, ears: n.ears, round: n.round, glasses: n.glasses });
  if (k === 'kkukku') { cx.fillStyle = '#ffb347'; cx.beginPath(); cx.moveTo(x + 8, y); cx.lineTo(x + 18, y + 3); cx.lineTo(x + 8, y + 6); cx.fill(); }
  if (k === 'sea') { cx.fillStyle = '#ffffff'; cx.beginPath(); cx.moveTo(x - 14, y - 10); cx.quadraticCurveTo(x, y - 30, x + 14, y - 10); cx.fill(); }
  if (k === 'dodam') { cx.fillStyle = '#5a4a3a'; rr(x - 12, y + 2, 24, 12, 4); cx.fill(); }
  if (k === 'bori') { cx.fillStyle = '#ffffff'; rr(x - 10, y - 30, 20, 14, 6); cx.fill(); circ(x - 6, y - 30, 6); cx.fill(); circ(x + 6, y - 30, 6); cx.fill(); }
  const st = curStep();
  const mark = st && (st.ev === 'talk:' + k || (st.say0 && st.say0[0][0] === k && !S['seen' + S.story.ch + '_' + S.story.st])) ? '!' : (k === 'kkukku' && S.req && S.req.list.some(q => q.p >= q.n && !q.got)) ? '?' : '';
  if (mark) { const yy = y - n.r - 26 + Math.sin(t * 5) * 3; cx.fillStyle = '#ffcf3a'; circ(x, yy, 11); cx.fill(); label(mark, x, yy, 18, '#12304a', '#ffcf3a'); }
  label(n.n, x, y + n.r + 14, 13);
}
function drawTree(d, t) {
  const { x, y } = d, s = d.s;
  if (d.k === 'tree') { shadow(x, y + 6, 22 * s); cx.fillStyle = '#8a5a37'; cx.fillRect(x - 5 * s, y - 20 * s, 10 * s, 26 * s); cx.fillStyle = '#4f9d5a'; circ(x, y - 34 * s, 22 * s); cx.fill(); cx.fillStyle = '#5fb052'; circ(x - 8 * s, y - 40 * s, 14 * s); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.18)'; circ(x - 10 * s, y - 44 * s, 6 * s); cx.fill(); }
  else { shadow(x, y + 4, 16 * s); cx.fillStyle = '#5fb052'; circ(x - 8 * s, y - 6 * s, 11 * s); cx.fill(); circ(x + 8 * s, y - 6 * s, 11 * s); cx.fill(); circ(x, y - 13 * s, 12 * s); cx.fill(); }
}
function drawCrop(p, x, y, t, big) {
  const g = p.g, c = CROPS[p.c], col = c.col;
  if (big) { x += 24; y += 24; }
  const s = big ? 1.8 : 1;
  if (g < .25) { cx.fillStyle = '#5fb052'; ell(x - 5, y - 4, 6, 3, -.5); cx.fill(); ell(x + 5, y - 4, 6, 3, .5); cx.fill(); }
  else if (g < .5) { cx.strokeStyle = '#5fb052'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x, y - 14 * s); cx.stroke(); cx.fillStyle = '#7fcf6a'; ell(x - 6, y - 12 * s, 7, 3.5, -.5); cx.fill(); ell(x + 6, y - 14 * s, 7, 3.5, .5); cx.fill(); }
  else {
    const h = (14 + g * 10) * s, sw = Math.sin(t * 2 + x) * 1.5;
    cx.fillStyle = '#4f9d5a'; circ(x - 7 * s, y - 6 * s, 8 * s); cx.fill(); circ(x + 7 * s, y - 7 * s, 8 * s); cx.fill(); circ(x + sw, y - h * .6, 9 * s); cx.fill();
    if (g >= .75) { cx.fillStyle = g >= 1 ? col : shade(col, -.15); cx.globalAlpha = g >= 1 ? 1 : .6; for (const [a, b] of [[-7, -10], [6, -14], [0, -4]]) { circ(x + a * s + sw, y + b * s, (g >= 1 ? 5.5 : 4) * s); cx.fill(); } cx.globalAlpha = 1; }
  }
  if (g >= 1) star(x + 14 * s, y - 24 * s + Math.sin(t * 4) * 3, 6, '#ffcf3a');
  else { cx.fillStyle = 'rgba(0,0,0,.25)'; rr(x - 16, y + 10, 32, 5, 3); cx.fill(); cx.fillStyle = '#ffcf3a'; rr(x - 16, y + 10, 32 * g, 5, 3); cx.fill(); if (!p.w && !c.dry) { cx.fillStyle = '#4fb7ff'; cx.beginPath(); cx.moveTo(x + 18, y - 26); cx.quadraticCurveTo(x + 25, y - 16, x + 18, y - 13); cx.quadraticCurveTo(x + 11, y - 16, x + 18, y - 26); cx.fill(); } }
}
function drawStation(s, x, y, t) {
  const id = s.id;
  if (id === 'bench') { shadow(x, y + 16, 30); cx.fillStyle = '#7a4a2a'; cx.fillRect(x - 24, y - 4, 6, 20); cx.fillRect(x + 18, y - 4, 6, 20); cx.fillStyle = '#b07a45'; rr(x - 30, y - 14, 60, 14, 4); cx.fill(); cx.fillStyle = '#d49a5c'; rr(x - 30, y - 16, 60, 6, 3); cx.fill(); cx.fillStyle = '#9aa3ad'; cx.fillRect(x - 14, y - 26, 4, 12); cx.fillStyle = '#6b7480'; rr(x - 20, y - 30, 16, 7, 2); cx.fill(); }
  else if (id === 'combine') { shadow(x, y + 16, 28); cx.fillStyle = '#8a6ad6'; ell(x, y + 4, 28, 12); cx.fill(); cx.fillStyle = '#b9a6ff'; ell(x, y - 2, 28, 12); cx.fill(); for (const s2 of [-1, 1]) { cx.fillStyle = '#fff'; ell(x + s2 * 13, y - 3, 8, 4); cx.fill(); } cx.strokeStyle = '#ffcf3a'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x, y - 22, 8, t * 3, t * 3 + 4.5); cx.stroke(); star(x, y - 22, 4, '#ffcf3a'); }
  else if (id === 'kitchen') { shadow(x, y + 16, 26); cx.fillStyle = '#a3adb7'; rr(x - 24, y - 12, 48, 28, 6); cx.fill(); cx.fillStyle = '#6b7480'; rr(x - 24, y - 14, 48, 6, 3); cx.fill(); cx.fillStyle = '#ff8a3c'; circ(x - 8, y + 4, 4 + Math.sin(t * 9)); cx.fill(); cx.fillStyle = '#5a6470'; rr(x - 2, y - 30, 22, 16, 5); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.6)'; circ(x + 9, y - 36 - (t * 20 % 12), 4); cx.fill(); }
  else if (id === 'anvil') { shadow(x, y + 16, 24); cx.fillStyle = '#5a6470'; cx.fillRect(x - 6, y - 4, 12, 18); cx.fillStyle = '#7d8791'; cx.beginPath(); cx.moveTo(x - 24, y - 14); cx.lineTo(x + 18, y - 14); cx.lineTo(x + 26, y - 8); cx.lineTo(x - 18, y - 4); cx.closePath(); cx.fill(); cx.fillStyle = '#ff8a3c'; circ(x + 20, y + 10, 5 + Math.sin(t * 7)); cx.fill(); }
  else if (id === 'board') { shadow(x, y + 16, 20); cx.fillStyle = '#8a5a37'; cx.fillRect(x - 18, y - 10, 5, 26); cx.fillRect(x + 13, y - 10, 5, 26); cx.fillStyle = '#d49a5c'; rr(x - 22, y - 34, 44, 28, 4); cx.fill(); cx.fillStyle = '#fff8e0'; for (const [a, b] of [[-16, -30], [2, -28]]) { cx.fillRect(x + a, y + b, 13, 16); } cx.fillStyle = '#ff6b4a'; circ(x - 10, y - 30, 2); cx.fill(); circ(x + 8, y - 28, 2); cx.fill(); }
  else if (id === 'shrine') { shadow(x, y + 16, 34); cx.fillStyle = '#ff6b4a'; cx.fillRect(x - 28, y - 40, 7, 56); cx.fillRect(x + 21, y - 40, 7, 56); rr(x - 36, y - 48, 72, 9, 4); cx.fill(); cx.fillRect(x - 30, y - 34, 60, 5); cx.save(); cx.translate(x, y - 10); cx.rotate(t * 2); for (let i = 0; i < 4; i++) { cx.rotate(Math.PI / 2); cx.fillStyle = ['#ff8fb1', '#8fd8ff', '#ff9a4a', '#ffcf3a'][i]; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(12, -3); cx.lineTo(10, 6); cx.fill(); } cx.restore(); }
  else if (id === 'dock') { const b = Math.sin(t * 1.5) * 4; shadow(x, y + 16, 22); cx.strokeStyle = '#7a5a3a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x - 10, y + b); cx.lineTo(x - 18, y - 28 + b); cx.moveTo(x + 10, y + b); cx.lineTo(x + 18, y - 28 + b); cx.stroke(); cx.fillStyle = '#a86d3c'; rr(x - 13, y - 2 + b, 26, 16, 4); cx.fill(); cx.fillStyle = '#ffcf3a'; circ(x, y - 50 + b, 28); cx.fill(); cx.save(); circ(x, y - 50 + b, 28); cx.clip(); cx.fillStyle = '#ff6b4a'; for (const dx of [-18, 0, 18]) cx.fillRect(x + dx - 4, y - 82 + b, 8, 64); cx.restore(); }
  else if (id === 'arena') { shadow(x, y + 16, 30); cx.fillStyle = '#d49a5c'; ell(x, y + 10, 30, 10); cx.fill(); cx.fillStyle = '#e8e8ee'; cx.fillRect(x - 2, y - 58, 4, 68); const w = Math.sin(t * 4) * 4; cx.fillStyle = '#4fb7ff'; cx.beginPath(); cx.moveTo(x + 2, y - 58); cx.quadraticCurveTo(x + 18, y - 52 + w, x + 34, y - 48 + w); cx.quadraticCurveTo(x + 18, y - 42 + w, x + 2, y - 38); cx.fill(); star(x, y - 62, 6, '#ffcf3a'); }
  else if (id === 'house') { shadow(x, y + 14, 50); cx.fillStyle = '#fff3e0'; rr(x - 40, y - 46, 80, 58, 8); cx.fill(); cx.fillStyle = '#ff7a59'; cx.beginPath(); cx.moveTo(x - 50, y - 42); cx.lineTo(x, y - 84); cx.lineTo(x + 50, y - 42); cx.closePath(); cx.fill(); cx.fillStyle = '#a86d3c'; rr(x - 10, y - 22, 20, 34, 6); cx.fill(); cx.fillStyle = '#8fd8ff'; rr(x - 32, y - 34, 16, 14, 3); cx.fill(); rr(x + 16, y - 34, 16, 14, 3); cx.fill(); }
  label(s.n, x, y + 26, 13);
}
function drawFurn(id, x, y, t) {
  shadow(x, y + 8, 18);
  const c = ITEMS[id].ic[1];
  switch (id) {
    case 'chair': cx.fillStyle = '#8a5a37'; cx.fillRect(x - 12, y - 6, 4, 14); cx.fillRect(x + 8, y - 6, 4, 14); cx.fillStyle = '#b07a45'; rr(x - 14, y - 10, 28, 8, 3); cx.fill(); rr(x - 14, y - 30, 28, 6, 3); cx.fill(); cx.fillRect(x - 12, y - 26, 4, 16); cx.fillRect(x + 8, y - 26, 4, 16); break;
    case 'fence': cx.fillStyle = '#c98a5c'; for (const dx of [-16, 0, 16]) { cx.fillRect(x + dx - 3, y - 22, 6, 28); } cx.fillRect(x - 20, y - 16, 40, 4); cx.fillRect(x - 20, y - 6, 40, 4); break;
    case 'brazier': case 'hearth': case 'frostfire': { cx.fillStyle = '#7d8791'; ell(x, y, 16, 9); cx.fill(); cx.fillStyle = '#a3adb7'; ell(x, y - 4, 16, 7); cx.fill(); const f = Math.sin(t * 9) * 2, fc = id === 'frostfire' ? '#8fd8ff' : '#ff8a3c'; cx.fillStyle = fc; cx.beginPath(); cx.moveTo(x - 9, y - 6); cx.quadraticCurveTo(x, y - 30 - f, x + 9, y - 6); cx.fill(); cx.fillStyle = id === 'frostfire' ? '#ffffff' : '#ffd54a'; cx.beginPath(); cx.moveTo(x - 4, y - 6); cx.quadraticCurveTo(x, y - 20 + f, x + 4, y - 6); cx.fill(); if (id === 'hearth') { cx.fillStyle = '#c9502a'; rr(x - 18, y - 2, 36, 10, 4); cx.fill(); } break; }
    case 'cushion': case 'sofa': case 'dreampillow': { const cc = id === 'dreampillow' ? '#c3a6ff' : '#ffffff'; cx.fillStyle = id === 'sofa' ? '#d9ecff' : cc; rr(x - 16, y - 10, 32, 14, 7); cx.fill(); if (id === 'sofa') { cx.fillStyle = '#fff'; for (const [a, b, r] of [[-14, -16, 9], [0, -20, 11], [14, -16, 9]]) { circ(x + a, y + b, r); cx.fill(); } } if (id === 'dreampillow') label('z', x + 12, y - 20, 12, '#7a6ad6'); break; }
    case 'lantern': case 'glowpot': case 'sparkler': { cx.fillStyle = '#5a4a3a'; cx.fillRect(x - 2, y - 26, 4, 30); cx.fillStyle = 'rgba(255,207,58,.35)'; circ(x, y - 30, 14 + Math.sin(t * 3) * 2); cx.fill(); if (id === 'sparkler') { for (let i = 0; i < 6; i++) { const a = t * 2 + i; star(x + Math.cos(a) * 12, y - 30 + Math.sin(a) * 12, 3, '#ffcf3a'); } } else { cx.fillStyle = id === 'glowpot' ? '#d8ff6a' : '#ffb347'; rr(x - 7, y - 38, 14, 14, 4); cx.fill(); } if (id === 'glowpot') { cx.fillStyle = '#c98a5c'; rr(x - 10, y - 6, 20, 12, 4); cx.fill(); } break; }
    case 'flowerpot': case 'gardengate': case 'vinearch': {
      if (id === 'flowerpot') { cx.fillStyle = '#c9602a'; rr(x - 10, y - 10, 20, 16, 4); cx.fill(); for (const [a, b] of [[-6, -16], [5, -18], [0, -22]]) { cx.fillStyle = '#ff8fb1'; circ(x + a, y + b, 5); cx.fill(); } }
      else { cx.fillStyle = '#8a5a37'; cx.fillRect(x - 18, y - 32, 6, 40); cx.fillRect(x + 12, y - 32, 6, 40); cx.strokeStyle = '#4f9d5a'; cx.lineWidth = 7; cx.beginPath(); cx.arc(x, y - 30, 16, Math.PI, 0); cx.stroke(); for (const a of [3.4, 4.2, 5, 5.8]) { cx.fillStyle = id === 'gardengate' ? '#ffcf3a' : '#ff8fb1'; circ(x + Math.cos(a) * 16, y - 30 + Math.sin(a) * 16, 4); cx.fill(); } }
      break; }
    case 'icelamp': case 'tidelamp': { cx.fillStyle = id === 'tidelamp' ? '#ffffff' : '#bfe8ff'; cx.beginPath(); cx.moveTo(x - 10, y + 6); cx.lineTo(x - 6, y - 30); cx.lineTo(x + 6, y - 30); cx.lineTo(x + 10, y + 6); cx.fill(); if (id === 'tidelamp') { cx.fillStyle = '#4fb7ff'; cx.fillRect(x - 8, y - 14, 16, 6); } cx.fillStyle = 'rgba(143,216,255,.4)'; circ(x, y - 38, 14 + Math.sin(t * 3) * 2); cx.fill(); star(x, y - 38, 8, '#e8fbff'); break; }
    case 'shellbench': case 'beachsofa': { cx.fillStyle = id === 'beachsofa' ? '#ff9a4a' : '#ff8a5c'; rr(x - 20, y - 12, 40, 14, 6); cx.fill(); cx.fillStyle = '#ffd0b0'; for (const dx of [-12, 0, 12]) { cx.beginPath(); cx.arc(x + dx, y - 14, 7, Math.PI, 0); cx.fill(); } break; }
    case 'swing': { cx.fillStyle = '#8a5a37'; cx.fillRect(x - 20, y - 40, 5, 48); cx.fillRect(x + 15, y - 40, 5, 48); cx.fillRect(x - 20, y - 42, 40, 5); const sw = Math.sin(t * 2) * 4; cx.strokeStyle = '#d6b36a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x - 8, y - 38); cx.lineTo(x - 8 + sw, y - 6); cx.moveTo(x + 8, y - 38); cx.lineTo(x + 8 + sw, y - 6); cx.stroke(); cx.fillStyle = '#b07a45'; rr(x - 11 + sw, y - 8, 22, 5, 2); cx.fill(); break; }
    default: cx.fillStyle = c; rr(x - 14, y - 16, 28, 20, 6); cx.fill();
  }
}
function drawFx(f, t) {
  if (f.k === 'puff') { cx.fillStyle = `rgba(140,100,70,${f.life})`; for (let i = 0; i < 5; i++) { circ(f.x + Math.cos(i * 1.3) * (1 - f.life) * 30, f.y + Math.sin(i * 1.3) * (1 - f.life) * 12, 6); cx.fill(); } }
  else if (f.k === 'drops') { cx.fillStyle = `rgba(79,183,255,${f.life})`; for (let i = 0; i < 6; i++) { circ(f.x - 14 + i * 6, f.y + (1 - f.life) * 30 + (i % 2) * 6, 3); cx.fill(); } }
  else if (f.k === 'item') { cx.globalAlpha = Math.min(1, f.life * 2); drawItem(f.id, f.x, f.y, 1.2); cx.globalAlpha = 1; }
  else if (f.k === 'txt') { cx.globalAlpha = Math.min(1, f.life * 2); label(f.t, f.x, f.y, f.size || 16, f.col || '#fff', '#12304a'); cx.globalAlpha = 1; }
  else if (f.k === 'ring') { cx.strokeStyle = f.col || '#fff'; cx.globalAlpha = Math.max(0, f.life / (f.max || .3)); cx.lineWidth = 3; circ(f.x, f.y, f.r); cx.stroke(); cx.globalAlpha = 1; }
}
function drawHomeMini(m) {
  const c = m.getContext('2d'), w = m.width, h = m.height, sx = w / ISLAND_W, sy = h / ISLAND_H;
  c.clearRect(0, 0, w, h); c.fillStyle = '#7fcf6a';
  for (let ty = 0; ty < ISLAND_H; ty++) for (let tx = 0; tx < ISLAND_W; tx++) if (isLand(tx, ty)) c.fillRect(tx * sx, ty * sy, sx + .5, sy + .5);
  c.fillStyle = '#8a5a3b'; c.fillRect(FARM.tx * sx, FARM.ty * sy, PLOT_COLS * sx, 6 * sy);
  c.fillStyle = '#ffcf3a'; for (const s of STATIONS) { c.fillRect(s.tx * sx - 1.5, s.ty * sy - 1.5, 3, 3); }
  const st = curStep();
  for (const k in NPCS) { const n = NPCS[k], hot = st && st.ev === 'talk:' + k; c.fillStyle = hot ? '#ff3b3b' : '#ffffff'; c.beginPath(); c.arc(n.tx * sx + sx / 2, n.ty * sy + sy / 2, hot ? 3 : 2, 0, TAU); c.fill(); }
  c.fillStyle = '#ff6b4a'; c.beginPath(); c.arc(HP_.x / T * sx, HP_.y / T * sy, 3.5, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.strokeRect(view.x / T * sx, view.y / T * sy, view.w / T * sx, view.h / T * sy);
}
