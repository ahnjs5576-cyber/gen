'use strict';
/* 바람컵: 봇 7명과 경기 3판 */
const AW = 960, AH = 600, ACX = 480, ACY = 310;
let K = null;
function openCupLobby() {
  openDrawer('cup', '바람컵 경기장', [{ id: 'c', n: '바람컵', render: () => {
    let h = `<p>8명이 경기 3판을 겨뤄 점수가 가장 높으면 우승! 1등 10점, 2등 7점, 3등 5점…</p><p class="muted">경기는 네 가지 중 무작위 3개: ${CUP_GAMES.map(g => g.n).join(', ')}. 우승한 날은 섬 축제(작물 성장 +10%, 능력치에는 영향 없음).</p>`;
    h += `<p class="muted">보상: 1등 바람 토큰 3 + 별조각 80 · 2~3등 토큰 2 + 50 · 그 밖 토큰 1 + 20${S.cupLoss >= 2 ? ' · 지난 두 번 아쉬웠으니 봇이 조금 느슨해져요' : ''}</p>`;
    h += `<div class="btns"><button type="button" data-a="${act('easy', () => startCup('easy'))}">산들 (쉬움)</button><button type="button" class="alt" data-a="${act('normal', () => startCup('normal'))}">보통</button></div>`;
    return h;
  } }]);
}
function startCup(diff) {
  closeDrawer();
  const D = CUP_DIFF[diff], rel = S.cupLoss >= 2 ? .1 : 0;
  const games = [...CUP_GAMES].sort(() => Math.random() - .5).slice(0, 3).map(g => g.id);
  const ps = [{ me: true, n: '나', col: JOBS[S.job].col, hat: S.hat }, ...BOTS.map(([n, col]) => ({ n, col, s: Math.max(.15, rnd(D.s[0], D.s[1]) - rel) }))];
  ps.forEach((p, i) => { p.i = i; p.score = 0; });
  K = { diff, D, games, gi: 0, ps, phase: 'intro', t: 0 };
  transition(() => { setScene(CUP); beginGame(); });
}
function beginGame() {
  const id = K.games[K.gi], g = CUP_GAMES.find(x => x.id === id);
  K.game = id; K.phase = 'count'; K.cd = 3; K.t = 0; K.out = []; K.fx = []; K.stars = []; K.place = null;
  const n = K.ps.length;
  K.ps.forEach((p, i) => { const a = i / n * TAU - Math.PI / 2; Object.assign(p, { tie: Math.random(), x: ACX + Math.cos(a) * 150, y: ACY + Math.sin(a) * 110, vx: 0, vy: 0, r: 16, alive: true, fall: 0, z: 0, vz: 0, hits: 0, got: 0, dash: 0, cd: 0, inv: 0, fx: 0, fy: 1, ai: { t: 0, tx: ACX, ty: ACY, jumpT: 0 } }); });
  if (id === 'tiles') { K.tiles = []; for (let r = 0; r < 7; r++) for (let c = 0; c < 12; c++) K.tiles.push({ c, r, s: 0, t: 0 }); K.ps.forEach((p, i) => { const tl = K.tiles[(1 + (i % 2) * 4) * 12 + 1 + Math.floor(i / 2) * 3]; const q = tileCenter(tl); p.x = q.x; p.y = q.y; }); }
  if (id === 'mill') { K.arms = 2; K.ang = 0; K.spin = .9; }
  if (id === 'sumo') { K.R = 250; }
  if (id === 'stars') { K.left = 45; }
  sayLines([['오르 박사', `${K.gi + 1}경기: ${g.n}! ${g.d}${touchMode ? '' : ' (Space: ' + (id === 'mill' ? '점프' : '밀치기') + ')'}`]]);
}
const TS = 64, TCOLS = 12, TROWS = 7, TX0 = (AW - TCOLS * TS) / 2, TY0 = 90;
const tileCenter = tl => ({ x: TX0 + tl.c * TS + TS / 2, y: TY0 + tl.r * TS + TS / 2 });
const tileUnder = (x, y) => { const c = Math.floor((x - TX0) / TS), r = Math.floor((y - TY0) / TS); if (c < 0 || r < 0 || c >= TCOLS || r >= TROWS) return null; return K.tiles[r * TCOLS + c]; };

const CUP = {
  name: 'cup',
  enter() { fitCup(); $('hTimer').hidden = true; $('bossBar').hidden = true; document.body.classList.remove('boss'); },
  resize() { fitCup(); },
  objective() { const g = CUP_GAMES.find(x => x.id === K.game); return `바람컵 ${K.gi + 1}/3 · ${g ? g.n : ''}`; },
  update: cupUpdate,
  draw: drawCup,
  action() { const me = K.ps[0]; if (K.phase !== 'play' || !me.alive) return; if (K.game === 'mill') jump(me); else push(me, me.fx, me.fy); },
  actionInfo() { return { label: K && K.game === 'mill' ? '점프' : '밀치기', ui: false }; },
  skillButtons() { return null; },
  leave() { sayLines([['mongsil', '바람컵을 그만두고 섬으로 갈까요? 보상은 없어요.', [{ t: '그만두기', fn: () => { K.phase = 'done'; transition(() => setScene(HOME)); } }, { t: '계속하기' }]]]); },
  mini(m) { const c = m.getContext('2d'); c.clearRect(0, 0, m.width, m.height); c.fillStyle = '#fff'; c.font = '13px Jua'; c.textAlign = 'left'; [...K.ps].sort((a, b) => b.score - a.score).slice(0, 4).forEach((p, i) => { c.fillStyle = p.me ? '#ffcf3a' : '#fff'; c.fillText(`${i + 1}. ${p.n} ${p.score}`, 8, 18 + i * 19); }); },
};
function fitCup() { setZoom(Math.min(SW / (AW + 20), SH / (AH + 60))); view.x = (AW - view.w) / 2; view.y = (AH - view.h) / 2 - 10; }
function jump(p) { if (p.z > 0 || p.cd > 0) return; p.vz = 330; p.z = .1; p.cd = .65; }
function push(p, dx, dy) { if (p.cd > 0 || p.fall) return; const l = hyp(dx, dy) || 1; p.vx += dx / l * 430; p.vy += dy / l * 430; p.dash = .22; p.cd = 1; p.pfx = dx / l; p.pfy = dy / l; }
function knockOut(p) { if (!p.alive) return; p.alive = false; p.fall = .001; K.out.push(p); if (p.me) toast('탈락! 남은 경기를 지켜봐요'); }

function cupUpdate(dt) {
  if (!K || K.phase === 'done') return;
  K.t += dt;
  if (K.phase === 'count') { if (uiBlocking()) return; K.cd -= dt; if (K.cd <= 0) { K.phase = 'play'; K.t = 0; } return; }
  if (K.phase === 'result') { K.rt -= dt; if (K.rt <= 0 && !uiBlocking()) nextGame(); return; }
  if (K.phase !== 'play') return;
  const me = K.ps[0];
  for (const p of K.ps) {
    p.cd -= dt; p.dash -= dt; p.inv -= dt;
    if (p.fall) { p.fall += dt; continue; }
    if (p.z > 0) { p.vz -= 900 * dt; p.z += p.vz * dt; if (p.z <= 0) { p.z = 0; p.vz = 0; } }
    let ix = 0, iy = 0;
    if (p.me) { if (p.alive) [ix, iy] = inputDir(); }
    else if (p.alive) [ix, iy] = botThink(p, dt);
    if (Math.abs(ix) + Math.abs(iy) > .1) { const l = hyp(ix, iy); p.fx = ix / l; p.fy = iy / l; }
    const spd = p.me ? 200 : 170 + p.s * 40, k = p.dash > 0 ? 1.5 : 8;
    p.vx += (ix * spd - p.vx) * Math.min(1, dt * k); p.vy += (iy * spd - p.vy) * Math.min(1, dt * k);
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.x = clamp(p.x, 20, AW - 20); p.y = clamp(p.y, 40, AH - 20);
  }
  // 부딪힘
  const al = K.ps.filter(p => p.alive && !p.fall); for (let i = al.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [al[i], al[j]] = [al[j], al[i]]; }
  for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) {
    const a = al[i], b = al[j]; if (Math.abs(a.z - b.z) > 20) continue; const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || 1, o = a.r + b.r - d; if (o <= 0) continue;
    const nx = dx / d, ny = dy / d; a.x -= nx * o / 2; a.y -= ny * o / 2; b.x += nx * o / 2; b.y += ny * o / 2;
    if (a.dash > 0 && b.inv <= 0) { b.vx += nx * 380; b.vy += ny * 380; b.inv = .3; pushed(b); a.dash = 0; }
    if (b.dash > 0 && a.inv <= 0) { a.vx -= nx * 380; a.vy -= ny * 380; a.inv = .3; pushed(a); b.dash = 0; }
  }
  for (const f of K.fx) { f.life -= dt; if (f.k === 'txt') f.y -= 30 * dt; }
  K.fx = K.fx.filter(f => f.life > 0);
  ({ tiles: tilesTick, mill: millTick, stars: starsTick, sumo: sumoTick })[K.game](dt);
}
function pushed(p) { if (K.game === 'stars' && p.got > 0) { const n = Math.min(2, p.got); p.got -= n; for (let i = 0; i < n; i++) { const a = rnd(0, TAU); K.stars.push({ x: clamp(p.x + Math.cos(a) * 50, 60, AW - 60), y: clamp(p.y + Math.sin(a) * 50, 90, AH - 40), t: 0 }); } } }
function finishGame(order) {
  // order: 등수 순서 플레이어 배열
  K.phase = 'result'; K.rt = 2.8; K.place = order;
  order.forEach((p, i) => { p.score += CUP_POINTS[i]; });
  const mine = order.indexOf(K.ps[0]) + 1;
  toast(`${CUP_GAMES.find(g => g.id === K.game).n} 결과: ${mine}등 (+${CUP_POINTS[mine - 1]}점)`, 'big');
}
function nextGame() { K.gi++; if (K.gi >= K.games.length) endCup(); else beginGame(); }
function endCup() {
  K.phase = 'done';
  const order = [...K.ps].sort((a, b) => b.score - a.score || (a.me ? -1 : b.me ? 1 : 0));
  const place = order.indexOf(K.ps[0]) + 1;
  const tok = place === 1 ? 3 : place <= 3 ? 2 : 1, st = place === 1 ? 80 : place <= 3 ? 50 : 20;
  S.token += tok; S.star += st; gainExp(40 + S.lv * 10);
  if (place === 1) { S.cupLoss = 0; S.fest = today(); } else S.cupLoss++;
  fire('cup'); saveSoon();
  const lines = [['오르 박사', `최종 ${place}등! 바람 토큰 ${tok}, 별조각 ${st}.${place === 1 ? ' 우승 축하해! 오늘은 섬 축제다!' : ' 다음엔 더 잘할 수 있을 거야.'}`]];
  transition(() => { setScene(HOME); sayLines(lines); });
}

/* 경기별 규칙 */
function tilesTick(dt) {
  for (const tl of K.tiles) { if (tl.s === 1) { tl.t -= dt; if (tl.t <= 0) tl.s = 2; } }
  for (const p of K.ps) {
    if (!p.alive || p.fall) continue;
    const tl = tileUnder(p.x, p.y);
    if (!tl || tl.s === 2) { knockOut(p); continue; }
    if (tl.s === 0) { tl.s = 1; tl.t = K.D.fall; }
  }
  checkLast();
}
function millTick(dt) {
  K.spin = Math.min(2.6, .9 + K.t * .035); K.ang += K.spin * dt; if (K.t > 25) K.arms = 3; if (K.t > 45) K.arms = 4;
  for (const p of K.ps) {
    if (!p.alive || p.fall) continue;
    const d = hyp(p.x - ACX, p.y - ACY); if (d > 270) { p.x = ACX + (p.x - ACX) / d * 270; p.y = ACY + (p.y - ACY) / d * 270; }
    if (p.z > 8 || p.inv > 0 || d < 30 || d > 250) continue;
    const pa = Math.atan2(p.y - ACY, p.x - ACX);
    for (let k = 0; k < K.arms; k++) { const a = K.ang + k * TAU / K.arms; if (Math.abs(angDiff(a, pa)) * d < p.r + 8) { p.hits++; p.inv = 1; const tx = -Math.sin(a), ty = Math.cos(a); p.vx += tx * 320; p.vy += ty * 320; K.fx.push({ k: 'txt', t: '퍽!', x: p.x, y: p.y - 26, life: .7 }); if (p.hits >= 3) knockOut(p); break; } }
  }
  checkLast(70);
}
function starsTick(dt) {
  K.left -= dt;
  if (K.stars.length < 7 && Math.random() < dt * 2.2) K.stars.push({ x: rnd(80, AW - 80), y: rnd(110, AH - 50), t: 0 });
  for (const s of K.stars) s.t += dt;
  for (const p of K.ps) for (const s of K.stars) if (!s.got && s.t > .3 && hyp(p.x - s.x, p.y - s.y) < 24) { s.got = true; p.got++; }
  K.stars = K.stars.filter(s => !s.got);
  if (K.left <= 0) finishGame([...K.ps].sort((a, b) => b.got - a.got || a.tie - b.tie));
}
function sumoTick(dt) {
  K.R = Math.max(60, 250 - K.t * 3.4);
  for (const p of K.ps) { if (!p.alive || p.fall) continue; if (hyp(p.x - ACX, p.y - ACY) > K.R) knockOut(p); }
  checkLast(70);
}
function checkLast(maxT = 75) {
  const alive = K.ps.filter(p => p.alive);
  if (alive.length <= 1 || K.t > maxT || !K.ps[0].alive && alive.length <= 1) {
    const rest = alive.sort((a, b) => (a.hits || 0) - (b.hits || 0) || (K.game === 'sumo' ? hyp(a.x - ACX, a.y - ACY) - hyp(b.x - ACX, b.y - ACY) : 0) || a.tie - b.tie);
    finishGame([...rest, ...[...K.out].reverse()]);
  }
}

/* 봇 */
function botThink(p, dt) {
  const ai = p.ai, D = K.D; ai.t -= dt;
  const err = D.err * (1 - p.s);
  if (K.game === 'tiles') {
    const cur = tileUnder(p.x, p.y);
    if (ai.t <= 0 || !ai.tile || ai.tile.s !== 0) {
      ai.t = D.react / (.5 + p.s) + rnd(0, .2);
      let best = null, bs = -1e9;
      for (const tl of K.tiles) { if (tl.s !== 0) continue; const c = tileCenter(tl); const d = hyp(c.x - p.x, c.y - p.y); let nb = 0; for (const t2 of K.tiles) if (t2.s === 0 && Math.abs(t2.c - tl.c) <= 1 && Math.abs(t2.r - tl.r) <= 1) nb++; const sc = nb * 30 - d * (.6 + p.s * .3) + rnd(-40, 40) * (1 - p.s); if (sc > bs) { bs = sc; best = tl; } }
      ai.tile = Math.random() < D.mistake ? pick(K.tiles.filter(t => t.s !== 2)) : best;
      if (ai.tile) { const c = tileCenter(ai.tile); ai.tx = c.x + rnd(-err, err) * .5; ai.ty = c.y + rnd(-err, err) * .5; }
    }
    const dx = ai.tx - p.x, dy = ai.ty - p.y, d = hyp(dx, dy);
    if (cur && cur.s === 1 && cur.t < D.look) return [dx / (d || 1), dy / (d || 1)];
    return d > 8 ? [dx / d, dy / d] : [0, 0];
  }
  if (K.game === 'mill') {
    const d = hyp(p.x - ACX, p.y - ACY), pa = Math.atan2(p.y - ACY, p.x - ACX);
    for (let k = 0; k < K.arms; k++) { const a = K.ang + k * TAU / K.arms; const dist = angDiff(a, pa) * d; if (dist > 0 && dist / (K.spin * d + 1) < D.look * (.6 + p.s) && p.z === 0 && Math.random() > D.mistake * dt * 30) { if (ai.jumpT <= 0) { ai.jumpT = D.react * (1.2 - p.s); } } }
    if (ai.jumpT > 0) { ai.jumpT -= dt; if (ai.jumpT <= 0) jump(p); }
    if (ai.t <= 0) { ai.t = rnd(.8, 1.6); const a = rnd(0, TAU), r = rnd(120, 220); ai.tx = ACX + Math.cos(a) * r; ai.ty = ACY + Math.sin(a) * r; }
    const dx = ai.tx - p.x, dy = ai.ty - p.y, dd = hyp(dx, dy); return dd > 10 ? [dx / dd * .7, dy / dd * .7] : [0, 0];
  }
  if (K.game === 'stars') {
    if (ai.t <= 0) {
      ai.t = D.react / (.5 + p.s);
      let best = null, bd = 1e9; for (const s of K.stars) { const d = hyp(s.x - p.x, s.y - p.y) + rnd(0, 120) * (1 - p.s); if (d < bd) { bd = d; best = s; } }
      let rich = null, rd = 90; for (const q of K.ps) { if (q === p || q.got < 2) continue; const dq = hyp(q.x - p.x, q.y - p.y); if (dq < rd) { rd = dq; rich = q; } }
      if (rich && p.cd <= 0 && Math.random() < .5 * p.s + .1) { push(p, rich.x - p.x, rich.y - p.y); }
      if (best) { ai.tx = best.x + rnd(-err, err); ai.ty = best.y + rnd(-err, err); }
    }
    const dx = ai.tx - p.x, dy = ai.ty - p.y, d = hyp(dx, dy); return d > 8 ? [dx / d, dy / d] : [0, 0];
  }
  if (K.game === 'sumo') {
    const dc = hyp(p.x - ACX, p.y - ACY);
    if (dc > K.R - 50 - p.s * 30) { return [(ACX - p.x) / dc, (ACY - p.y) / dc]; }
    if (ai.t <= 0) {
      ai.t = D.react / (.5 + p.s);
      let best = null, bd = 1e9; for (const q of K.ps) { if (q === p || !q.alive || q.fall) continue; const d = hyp(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = q; } }
      ai.target = best;
      if (best && bd < 70 && p.cd <= 0 && Math.random() > D.mistake) { const ex = rnd(-err, err) / 100; push(p, best.x - p.x + ex * 50, best.y - p.y + ex * 50); }
    }
    const tg = ai.target; if (!tg) return [0, 0];
    const dx = tg.x - p.x, dy = tg.y - p.y, d = hyp(dx, dy) || 1; return [dx / d * .8, dy / d * .8];
  }
  return [0, 0];
}

/* 그리기 */
function drawCup(t) {
  screen(); const g = cx.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, '#7cc8f2'); g.addColorStop(1, '#e8f6ff'); cx.fillStyle = g; cx.fillRect(0, 0, SW, SH);
  world();
  for (let i = 0; i < 6; i++) drawCloud((i * 190 + t * 12) % (AW + 300) - 150, 40 + (i * 97) % 520, 1, 'rgba(255,255,255,.4)');
  if (K.game === 'tiles') {
    for (const tl of K.tiles) { if (tl.s === 2) continue; const x = TX0 + tl.c * TS, y = TY0 + tl.r * TS; const sh = tl.s === 1 ? Math.sin(t * 60) * 2 * (1 - tl.t / K.D.fall) : 0; cx.fillStyle = '#c9d9e8'; rr(x + 3 + sh, y + 8, TS - 6, TS - 6, 12); cx.fill(); cx.fillStyle = tl.s === 1 ? `rgb(255,${200 + 55 * tl.t / K.D.fall | 0},${200 + 55 * tl.t / K.D.fall | 0})` : '#ffffff'; rr(x + 3 + sh, y + 3, TS - 6, TS - 6, 12); cx.fill(); }
  } else {
    const R = K.game === 'sumo' ? K.R : 270;
    cx.fillStyle = '#c9d9e8'; circ(ACX, ACY + 12, R); cx.fill(); cx.fillStyle = '#ffffff'; circ(ACX, ACY, R); cx.fill();
    cx.save();
    if (K.game === 'mill') { for (let k = 0; k < K.arms; k++) { const a = K.ang + k * TAU / K.arms; cx.save(); cx.translate(ACX, ACY); cx.rotate(a); cx.fillStyle = ['#ff6b4a', '#4fb7ff', '#ffcf3a', '#8fda78'][k]; rr(26, -9, 224, 18, 9); cx.fill(); cx.restore(); } cx.fillStyle = '#ffcf3a'; circ(ACX, ACY, 28); cx.fill(); }
    cx.restore();
  }
  for (const s of K.stars) star(s.x, s.y - 4 + Math.sin(t * 5 + s.x) * 3, 11, '#ffcf3a');
  const sorted = [...K.ps].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    if (p.fall) { const s = Math.max(0, 1 - p.fall / .8); if (s > 0) blob(p.x, p.y + p.fall * 80, p.r, p.col, { sc: s, alpha: s, noShadow: true }); continue; }
    if (!p.alive) continue;
    blob(p.x, p.y, p.r, p.col, { z: p.z, lx: p.fx, ly: p.fy, hat: p.me ? p.hat : null, sq: p.dash > 0 ? .12 : 0, alpha: p.inv > 0 && Math.floor(t * 16) % 2 ? .6 : 1 });
    label(p.n + (K.game === 'stars' ? ` ${p.got}` : K.game === 'mill' && p.hits ? ` ${'♥'.repeat(3 - p.hits)}` : ''), p.x, p.y - p.r - 14 - p.z, 13, p.me ? '#ff6b4a' : '#12304a');
  }
  for (const f of K.fx) drawFx(f, t);
  screen();
  if (K.phase === 'count') label(K.cd > 0 ? String(Math.ceil(K.cd)) : '', SW / 2, SH / 2, 64, '#ff6b4a');
  if (K.phase === 'play' && K.t < .8) label('시작!', SW / 2, SH / 2, 54, '#ff6b4a');
  if (K.game === 'stars' && K.phase === 'play') label(`남은 시간 ${Math.ceil(K.left)}`, SW / 2, 64, 20);
  if (K.phase === 'result' && K.place) { const w = 260, x = SW / 2 - w / 2, y = SH / 2 - 120; cx.fillStyle = 'rgba(255,255,255,.95)'; rr(x, y, w, 240, 16); cx.fill(); K.place.forEach((p, i) => label(`${i + 1}등 ${p.n} +${CUP_POINTS[i]}`, SW / 2, y + 22 + i * 28, 17, p.me ? '#ff6b4a' : '#12304a')); }
}
