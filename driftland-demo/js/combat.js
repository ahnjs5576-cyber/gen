'use strict';
/* 원정 전투: 피해 공식, 몬스터 행동, 플레이어 공격·스킬, 보스 */
let E = null; // 지금 원정 상태

function calcDmg(atk, mult, def) { let d = Math.max(1, Math.round(atk * mult * 100 / (100 + def))) * rnd(.9, 1.1); const crit = Math.random() < .05; if (crit) d *= 1.5; return { d: Math.max(1, Math.round(d)), crit }; }
const tileAt = (x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); if (tx < 0 || ty < 0 || tx >= E.W || ty >= E.H) return 0; return E.tiles[ty * E.W + tx]; };
const solidFor = (who) => (x, y) => { const t = tileAt(x, y); return t === 2 || (t === 0 && !(who.kb > 0 && who.mon)); };
function moveEnt(e, dx, dy) {
  const sol = solidFor(e), r = e.r * .8;
  const test = (x, y) => sol(x - r, y - r * .6) || sol(x + r, y - r * .6) || sol(x - r, y + r * .6) || sol(x + r, y + r * .6);
  let hit = false;
  if (!test(e.x + dx, e.y)) e.x += dx; else { hit = true; e.vx *= -.2; }
  if (!test(e.x, e.y + dy)) e.y += dy; else { hit = true; e.vy *= -.2; }
  return hit;
}
function floatText(t, x, y, col = '#fff', size = 16) { E.fx.push({ k: 'txt', t, x, y, life: .9, col, size }); }
function ringFx(x, y, r, col, life = .3) { E.fx.push({ k: 'ring', x, y, r, col, life, max: life, grow: 220 }); }

/* ---------- 몬스터 ---------- */
function makeMon(type, L, x, y, elite) {
  const ty = MON_TYPES[type], st = monStats(L, ty.hp * (elite ? 10 : 1));
  const reg = REGIONS[E.region];
  return { mon: true, type, L, x, y, vx: 0, vy: 0, r: ty.r * (elite ? 1.45 : 1), hp: st.hp, max: st.hp, atk: st.atk * (elite ? 1.5 : 1), def: st.def, spd: ty.spd, mass: (ty.mass || 1) * (elite ? 3 : 1),
    elite, name: (elite ? '대장 ' : '') + reg.mon[type], col: elite ? shade(reg.monCol, -.15) : reg.monCol, ai: ty.ai, cd: rnd(.8, 2), state: 'idle', st: 0, awake: false,
    root: 0, slow: 0, sleep: 0, kb: 0, flash: 0, wob: rnd(0, 7), expMul: ty.exp * (elite ? 8 : 1), dead: 0 };
}
function monUpdate(m, dt) {
  const P = E.P;
  m.wob += dt * 6; m.flash = Math.max(0, m.flash - dt * 4); m.root -= dt; m.slow -= dt; m.kb -= dt;
  if (m.dead) { m.dead += dt; return; }
  if (m.fall) { m.fall += dt; if (m.fall > .6) m.gone = true; return; }
  const dx = P.x - m.x, dy = P.y - m.y, d = hyp(dx, dy) || 1;
  if (!m.awake) { if (d < 420 || m.hp < m.max) { m.awake = true; m.cd = rnd(.4, 1.2); } else return; }
  if (m.sleep > 0) { m.sleep -= dt; m.vx *= .8; m.vy *= .8; moveEnt(m, m.vx * dt, m.vy * dt); return; }
  const fog = E.fog ? 1.3 : 1;
  const sp = m.spd * (m.slow > 0 ? .5 : 1) * (m.root > 0 ? 0 : 1);
  let gx = 0, gy = 0;
  m.cd -= dt;
  if (m.state === 'idle') {
    if (m.ai === 'shoot') { const want = d < 200 ? -1 : d > 290 ? 1 : 0; gx = dx / d * want; gy = dy / d * want; if (want === 0) { gx = -dy / d * .5; gy = dx / d * .5; } }
    else if (m.ai === 'swarm') { gx = dx / d + Math.sin(m.wob * .7) * .4; gy = dy / d + Math.cos(m.wob * .7) * .4; }
    else { gx = dx / d; gy = dy / d; }
    if (m.cd <= 0) {
      const reach = m.r + P.r + 16;
      if ((m.ai === 'chase' || m.ai === 'swarm') && d < reach + 6) { m.state = 'warn'; m.st = m.ai === 'swarm' ? .4 : .55; m.ang = Math.atan2(dy, dx); }
      else if (m.ai === 'slam' && d < 95) { m.state = 'warn'; m.st = .9; m.tx = m.x; m.ty = m.y; }
      else if (m.ai === 'charge' && d < 320 && d > 60) { m.state = 'warn'; m.st = .7; m.ang = Math.atan2(dy, dx); }
      else if (m.ai === 'shoot' && d < 380) { m.state = 'warn'; m.st = .6; m.ang = Math.atan2(dy, dx); }
    }
  } else if (m.state === 'warn') {
    m.st -= dt; if (m.ai === 'charge' || m.ai === 'shoot') { gx = gy = 0; }
    if (m.st <= 0) {
      if (m.ai === 'chase' || m.ai === 'swarm') { m.vx += Math.cos(m.ang) * 240; m.vy += Math.sin(m.ang) * 240; if (hyp(P.x - m.x, P.y - m.y) < m.r + P.r + 22) hurtPlayer(m.atk * fog * (m.ai === 'swarm' ? .6 : 1), m.x, m.y); m.state = 'idle'; m.cd = rnd(1.6, 2.4); }
      else if (m.ai === 'slam') { ringFx(m.x, m.y, 20, '#ff9a6a', .35); if (hyp(P.x - m.x, P.y - m.y) < 80 + P.r) hurtPlayer(m.atk * 1.3 * fog, m.x, m.y); m.state = 'idle'; m.cd = rnd(1.8, 2.4); }
      else if (m.ai === 'charge') { m.state = 'dash'; m.st = .9; m.hitDone = false; }
      else if (m.ai === 'shoot') { E.projs.push({ x: m.x, y: m.y, vx: Math.cos(m.ang) * 220, vy: Math.sin(m.ang) * 220, r: 7, life: 2.2, enemy: true, atk: m.atk * fog, col: shade(m.col, .3) }); m.state = 'idle'; m.cd = rnd(1.6, 2.4); }
    }
  } else if (m.state === 'dash') {
    m.st -= dt; m.vx = Math.cos(m.ang) * 280; m.vy = Math.sin(m.ang) * 280; m.kb = .1; // 달리다 구름 틈에 빠질 수 있다
    if (!m.hitDone && hyp(P.x - m.x, P.y - m.y) < m.r + P.r) { m.hitDone = true; hurtPlayer(m.atk * 1.2 * fog, m.x, m.y); }
    if (m.st <= 0) { m.state = 'idle'; m.cd = rnd(1.6, 2.4); m.vx *= .2; m.vy *= .2; }
  }
  if (m.state !== 'dash') {
    const k = m.kb > 0 ? 1.5 : 6;
    m.vx += (gx * sp - m.vx) * Math.min(1, dt * k); m.vy += (gy * sp - m.vy) * Math.min(1, dt * k);
  }
  const hit = moveEnt(m, m.vx * dt, m.vy * dt);
  if (hit && m.state === 'dash') { m.state = 'idle'; m.cd = 1.2; m.root = .6; }
  if (tileAt(m.x, m.y) === 0) { m.fall = .001; soothe(m, true); }
}

/* ---------- 플레이어 ---------- */
function hurtPlayer(atk, sx, sy) {
  const P = E.P; if (P.inv > 0 || P.roll > 0 || E.over) return;
  let { d } = calcDmg(atk, 1, ST.def);
  if (S.job === 'guard') d *= .9;
  if (P.buffDef > 0) d *= 1 - P.buffDefV;
  if (P.guard > 0) d *= 1 - SKILLS.wall.red;
  d = Math.max(1, Math.round(d));
  PL.hp -= d; P.inv = .5; P.flash = 1;
  const dx = P.x - sx, dy = P.y - sy, l = hyp(dx, dy) || 1; P.vx += dx / l * 220; P.vy += dy / l * 220;
  floatText('-' + d, P.x, P.y - 26, '#ff8a7a'); E.shake = .15;
  if (PL.hp <= 0) { PL.hp = 0; expFail('hp'); }
}
function nearestMon(x, y, range, pred) {
  let best = null, bd = range;
  for (const m of E.mons) { if (m.dead || m.fall) continue; if (pred && !pred(m)) continue; const d = hyp(m.x - x, m.y - y) - m.r; if (d < bd) { bd = d; best = m; } }
  if (E.boss && !E.boss.dead && (!pred || pred(E.boss))) { const d = hyp(E.boss.x - x, E.boss.y - y) - E.boss.r; if (d < bd) { best = E.boss; } }
  return best;
}
function allTargets() { const a = E.mons.filter(m => !m.dead && !m.fall); if (E.boss && !E.boss.dead) a.push(E.boss); return a; }
function hitMon(m, mult, opt = {}) {
  if (m.dead || m.fall) return;
  const P = E.P;
  let atk = ST.atk * (P.buffAtk > 0 ? 1 + P.buffAtkV : 1);
  if (S.job === 'archer' && hyp(m.x - P.x, m.y - P.y) > 200) mult *= 1.2;
  if (m.boss && m.stagger > 0) mult *= 1.5;
  const { d, crit } = calcDmg(atk, mult, m.def);
  m.hp -= d; m.flash = 1; m.sleep = 0; m.awake = true;
  floatText(String(d), m.x + rnd(-8, 8), m.y - m.r - 8, crit ? '#ffcf3a' : '#ffffff', crit ? 20 : 16);
  if (opt.kb && !m.boss) { const dx = m.x - (opt.ox ?? P.x), dy = m.y - (opt.oy ?? P.y), l = hyp(dx, dy) || 1, k = opt.kb / m.mass; m.vx += dx / l * k; m.vy += dy / l * k; m.kb = .35; if (m.state === 'warn' && opt.kb > 400) { m.state = 'idle'; m.cd = 1; } }
  if (opt.root) m.root = Math.max(m.root, m.boss ? opt.root * .3 : opt.root);
  if (opt.slow) m.slow = Math.max(m.slow, opt.slow);
  if (m.boss) { m.bal += d * .5 * (opt.bal || 1); if (m.bal >= m.balMax && m.stagger <= 0) { m.stagger = 4; m.bal = 0; floatText('흔들!', m.x, m.y - m.r - 30, '#ffe26a', 24); } }
  PL.mp = Math.min(ST.mp, PL.mp + .5);
  if (m.hp <= 0) { if (m.boss) bossDown(m); else soothe(m, false); }
}
function soothe(m, ringOut) {
  if (m.dead && !ringOut) return;
  if (!m.fall) m.dead = .001;
  const bonus = ringOut ? 1.5 : 1;
  const ex = Math.round(monExp(m.L) * m.expMul * bonus);
  E.exp += ex; gainExp(ex); S.soothed++; fire('soothe');
  E.kills++;
  if (S.job === 'gardener') PL.hp = Math.min(ST.hp, PL.hp + ST.hp * .03);
  floatText(ringOut ? `퐁! 달램 +50%` : '달램', m.x, m.y - 30, ringOut ? '#ffcf3a' : '#bfffd0', ringOut ? 18 : 15);
  const stars = Math.round((1 + m.L * .6) * MON_TYPES[m.type].exp * (m.elite ? 6 : 1) * bonus);
  dropAt(m.x, m.y, '★', stars);
  const reg = REGIONS[E.region];
  const n = (Math.random() < .35 * bonus ? 1 : 0) + (m.elite ? 3 : 0);
  for (let i = 0; i < n; i++) dropAt(m.x, m.y, pick(reg.mats.slice(2)), 1);
  if (Math.random() < (m.elite ? .6 : .04)) dropAt(m.x, m.y, 'ore', 1);
  if (m.elite || Math.random() < .02) dropGear(m.x, m.y, m.elite ? 1 : 0);
}
function dropAt(x, y, k, n) {
  if (k === '★') { const piles = Math.min(5, Math.max(1, Math.ceil(n / 4))); for (let i = 0; i < piles; i++) { const a = rnd(0, TAU), s = rnd(40, 110); E.drops.push({ k, n: Math.ceil(n / piles), x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, z: 4, vz: rnd(150, 230), age: 0 }); } return; }
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(40, 100); E.drops.push({ k, n: 1, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, z: 4, vz: rnd(150, 230), age: 0 }); }
}
function rollRarity(bonus) { const x = Math.random() - bonus * .25; return x < .02 ? 3 : x < .12 ? 2 : x < .4 ? 1 : 0; }
function dropGear(x, y, bonus) {
  const sl = pick(SLOTS).id; const type = sl === 'weapon' ? (S.job !== 'none' && Math.random() < .7 ? JOBS[S.job].weapon : pick(['stick', 'vine', 'shield', 'bow'])) : null;
  const g = makeGear(sl, type, E.region, rollRarity(bonus));
  const a = rnd(0, TAU); E.drops.push({ k: 'gear', g, n: 1, x, y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, z: 4, vz: 220, age: 0 });
}

/* 기본 공격 */
function playerAttack() {
  const P = E.P; if (P.atkCd > 0 || P.roll > 0) return;
  const wt = S.gear.weapon ? weaponType() : 'stick', W = WEAPONS[wt];
  const tgt = nearestMon(P.x, P.y, W.melee ? W.range + 60 : W.range);
  if (tgt) { const dx = tgt.x - P.x, dy = tgt.y - P.y, l = hyp(dx, dy) || 1; P.fx = dx / l; P.fy = dy / l; }
  P.atkCd = W.iv; P.swing = .18;
  const mult = S.gear.weapon ? 1 : .6;
  if (W.melee) {
    const fa = Math.atan2(P.fy, P.fx);
    E.fx.push({ k: 'arc', x: P.x, y: P.y, a: fa, r: W.range, w: W.arc, life: .15, max: .15, col: wt === 'vine' ? '#8fda78' : '#ffffff' });
    for (const m of allTargets()) { const d = hyp(m.x - P.x, m.y - P.y); if (d < W.range + m.r && Math.abs(angDiff(fa, Math.atan2(m.y - P.y, m.x - P.x))) < W.arc / 2 + .2) hitMon(m, mult, { kb: wt === 'shield' ? 300 : 190 }); }
    hitNodes(P.x + P.fx * W.range * .6, P.y + P.fy * W.range * .6, W.range * .7);
  } else {
    const a = Math.atan2(P.fy, P.fx);
    E.projs.push({ x: P.x + P.fx * 14, y: P.y + P.fy * 14, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, r: 5, life: W.range / 640, mult, kb: 120, arrow: true, col: '#ffcf8a' });
  }
}
function hitNodes(x, y, r) {
  for (const n of E.nodes) { if (n.gone || hyp(n.x - x, n.y - y) > r + 18) continue; n.hp--; n.shake = .25; if (n.hp <= 0) breakNode(n); }
}
function breakNode(n) {
  n.gone = true;
  if (n.chest) { dropAt(n.x, n.y, '★', irnd(15, 30) + E.region * 10); dropAt(n.x, n.y, 'ore', 1); if (Math.random() < .35) dropGear(n.x, n.y, 0); floatText('상자!', n.x, n.y - 30, '#ffcf3a'); return; }
  dropAt(n.x, n.y, n.mat, irnd(2, 3)); if (Math.random() < .08) dropAt(n.x, n.y, 'ore', 1);
}

/* 스킬 */
function castSkill(i) {
  const P = E.P, id = hotbar()[i]; if (!id || P.roll > 0) return;
  const s = SKILLS[id], r = S.skills[id] || 1, mult = (s.mult || 0) * rankMult(r);
  if ((P.cds[id] || 0) > 0) { return; }
  if (PL.mp < s.mp) { floatText('숨이 모자라요', P.x, P.y - 34, '#8fd8ff', 14); return; }
  PL.mp -= s.mp; P.cds[id] = s.cd;
  const tgt = nearestMon(P.x, P.y, 460);
  if (tgt && s.kind !== 'leap') { const dx = tgt.x - P.x, dy = tgt.y - P.y, l = hyp(dx, dy) || 1; P.fx = dx / l; P.fy = dy / l; }
  const fa = Math.atan2(P.fy, P.fx);
  floatText(s.n, P.x, P.y - 40, '#ffe9a0', 15);
  switch (s.kind) {
    case 'circle': ringFx(P.x, P.y, 20, s.col, .35); E.fx.push({ k: 'disc', x: P.x, y: P.y, r: s.r, col: s.col, life: .3, max: .3 });
      for (const m of allTargets()) if (hyp(m.x - P.x, m.y - P.y) < s.r + m.r) hitMon(m, mult, { kb: s.kb || 160, root: s.root, slow: s.slow, bal: 1.5 }); hitNodes(P.x, P.y, s.r); break;
    case 'cone': E.fx.push({ k: 'arc', x: P.x, y: P.y, a: fa, r: s.r, w: s.arc, life: .3, max: .3, col: s.col });
      for (const m of allTargets()) { const d = hyp(m.x - P.x, m.y - P.y); if (d < s.r + m.r && Math.abs(angDiff(fa, Math.atan2(m.y - P.y, m.x - P.x))) < s.arc / 2 + .15) hitMon(m, mult, { kb: 120, root: s.root }); } break;
    case 'dash': P.dash = { t: s.dist / 600, vx: P.fx * 600, vy: P.fy * 600, hit: new Set(), mult, kb: s.kb, pierce: s.pierce }; P.inv = Math.max(P.inv, s.dist / 600); break;
    case 'proj': { const n = s.count || 1; for (let k = 0; k < n; k++) { const a = fa + (k - (n - 1) / 2) * (s.spread || 0); E.projs.push({ x: P.x, y: P.y, vx: Math.cos(a) * s.speed, vy: Math.sin(a) * s.speed, r: 7, life: s.range / s.speed, mult, kb: 160, root: s.root, burst: s.burst, col: s.col, arrow: S.job === 'archer' }); } break; }
    case 'heal': PL.hp = Math.min(ST.hp, PL.hp + ST.hp * s.heal * rankMult(r)); E.fx.push({ k: 'disc', x: P.x, y: P.y, r: s.r, col: s.col, life: .5, max: .5 });
      for (const m of allTargets()) if (!m.boss && hyp(m.x - P.x, m.y - P.y) < s.r) { m.sleep = 2; m.state = 'idle'; } floatText('+회복', P.x, P.y - 24, '#8fff9a'); break;
    case 'guard': P.guard = s.dur; ringFx(P.x, P.y, 24, s.col, .5); break;
    case 'aura': E.zones.push({ x: P.x, y: P.y, follow: true, r: s.r, t: s.dur, tick: s.tick, tt: 0, mult, col: s.col }); break;
    case 'zone': { const tx = tgt ? tgt.x : P.x + P.fx * 160, ty = tgt ? tgt.y : P.y + P.fy * 160; E.zones.push({ x: tx, y: ty, r: s.r, t: s.dur, tick: s.tick, tt: 0, mult, col: s.col, rain: true }); break; }
    case 'leap': { P.vx = -P.fx * 520; P.vy = -P.fy * 520; P.roll = .22; const a = fa; E.projs.push({ x: P.x, y: P.y, vx: Math.cos(a) * s.speed, vy: Math.sin(a) * s.speed, r: 8, life: s.range / s.speed, mult, kb: 300, col: s.col, arrow: true, pierce: true }); break; }
  }
}
function useQuickItem(i) {
  const P = E.P, id = S.quick[i]; if (!id || !has(id)) { floatText('빠른 칸이 비었어요', P.x, P.y - 34, '#fff', 14); return; }
  if ((P.qcd || 0) > 0) return;
  const it = ITEMS[id]; takeItem(id); P.qcd = .6;
  if (it.heal) PL.hp = Math.min(ST.hp, PL.hp + ST.hp * it.heal);
  if (it.mana) PL.mp = Math.min(ST.mp, PL.mp + ST.mp * it.mana);
  if (it.buff) { if (it.buff.atk) { P.buffAtk = it.buff.t; P.buffAtkV = it.buff.atk; } if (it.buff.def) { P.buffDef = it.buff.t; P.buffDefV = it.buff.def; } }
  if (it.throw) { const tg = nearestMon(P.x, P.y, 300); const tx = tg ? tg.x : P.x + P.fx * 150, ty = tg ? tg.y : P.y + P.fy * 150; E.fx.push({ k: 'boom', x: tx, y: ty, r: it.throw.r, life: .4, max: .4, col: it.throw.slow ? '#8fd8ff' : '#ff9a3c' }); for (const m of allTargets()) if (hyp(m.x - tx, m.y - ty) < it.throw.r + m.r) hitMon(m, it.throw.mult, { kb: 260, ox: tx, oy: ty, slow: it.throw.slow }); }
  floatText(it.n, P.x, P.y - 30, '#bfffd0', 15); saveSoon();
}

/* ---------- 보스 ---------- */
function makeBoss(key, x, y) {
  const B = BOSSES[key], st = monStats(B.lv, B.mult);
  const b = { boss: true, mon: true, key, n: B.n, L: B.lv, x, y, vx: 0, vy: 0, r: B.r, hp: st.hp, max: st.hp, atk: st.atk * (B.atkMul || 2), def: st.def, col: B.col, mass: 99,
    pats: [...B.pats], pi: 0, cd: 2.5, act: null, bal: 0, balMax: st.hp * .12, stagger: 0, flash: 0, wob: 0, root: 0, slow: 0, sleep: 0, kb: 0, dead: 0, stay: B.stay };
  return b;
}
function bossUpdate(b, dt) {
  const P = E.P; b.wob += dt * 3; b.flash = Math.max(0, b.flash - dt * 4); b.stagger -= dt; b.root -= dt;
  if (b.dead) { b.dead += dt; return; }
  if (b.stagger > 0) return;
  const dx = P.x - b.x, dy = P.y - b.y, d = hyp(dx, dy) || 1, fast = b.hp < b.max / 2 ? .75 : 1;
  if (b.act) { b.act.t -= dt; if (b.act.tick) b.act.tick(dt); if (b.act.t <= 0) { const a = b.act; b.act = null; if (a.end) a.end(); } return; }
  if (!b.stay && b.root <= 0) { const sp = 55; b.vx += (dx / d * sp - b.vx) * Math.min(1, dt * 3); b.vy += (dy / d * sp - b.vy) * Math.min(1, dt * 3); moveEnt(b, b.vx * dt, b.vy * dt); }
  if (d < b.r + P.r) { const o = b.r + P.r - d; moveEnt(P, -dx / d * o, -dy / d * o); }
  b.cd -= dt; if (b.cd > 0) return;
  const pat = b.pats[b.pi % b.pats.length]; b.pi++; if (b.pi % b.pats.length === 0) b.pats.sort(() => Math.random() - .5);
  b.cd = rnd(2.2, 3) * fast;
  const H = (kind, o) => E.haz.push({ kind, warn: o.warn || .9, t: 0, atk: b.atk * (o.mult || 1), ...o });
  switch (pat) {
    case 'slam': { const tx = P.x, ty = P.y; H('circle', { x: tx, y: ty, r: 90, warn: 1.1, mult: 1.1 }); b.act = { t: 1.1, tick(dt2) { b.x += (tx - b.x) * Math.min(1, dt2 * 2); b.y += (ty - b.y) * Math.min(1, dt2 * 2); } }; break; }
    case 'fan': { const n = b.hp < b.max / 2 ? 7 : 5, a0 = Math.atan2(dy, dx); b.act = { t: .6, end() { for (let k = 0; k < n; k++) { const a = a0 + (k - (n - 1) / 2) * .22; E.projs.push({ x: b.x, y: b.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 9, life: 3, enemy: true, atk: b.atk * .7, col: '#ffb070' }); } } }; E.fx.push({ k: 'warnDot', x: b.x, y: b.y, life: .6, max: .6 }); break; }
    case 'summon': { const L = Math.max(1, b.L - 2); for (let k = 0; k < 2 + (b.hp < b.max / 2 ? 1 : 0); k++) { const a = rnd(0, TAU); const m = makeMon(pick(['slime', 'small']), L, b.x + Math.cos(a) * 90, b.y + Math.sin(a) * 90, false); if (tileAt(m.x, m.y) === 1) { m.awake = true; E.mons.push(m); } } floatText('부름!', b.x, b.y - b.r - 20, '#ffcf3a'); break; }
    case 'vines': { const a0 = Math.atan2(dy, dx); for (const off of [-.5, 0, .5]) H('line', { x: b.x, y: b.y, a: a0 + off, len: 520, w: 34, warn: 1, mult: 1 }); break; }
    case 'rain': { const n = b.hp < b.max / 2 ? 7 : 5; for (let k = 0; k < n; k++) H('circle', { x: P.x + rnd(-170, 170), y: P.y + rnd(-130, 130), r: 56, warn: rnd(.9, 1.4), mult: .9 }); H('circle', { x: P.x, y: P.y, r: 56, warn: 1.2, mult: .9 }); break; }
    case 'charge': { const a = Math.atan2(dy, dx); H('line', { x: b.x, y: b.y, a, len: 560, w: b.r * 2, warn: .9, mult: 0, visualOnly: true }); b.act = { t: 1.8, tick(dt2) { if (this.t2 === undefined) this.t2 = 0; this.t2 += dt2; if (this.t2 > .9) { const hit = moveEnt(b, Math.cos(a) * 420 * dt2, Math.sin(a) * 420 * dt2); if (hyp(P.x - b.x, P.y - b.y) < b.r + P.r) hurtPlayer(b.atk * 1.2, b.x, b.y); if (hit) { b.act.t = 0; b.stagger = 1.2; E.shake = .3; } } } }; break; }
    case 'ring': { H('ring', { x: b.x, y: b.y, r: 300, inner: 130, warn: 1.3, mult: 1.1 }); break; }
    case 'beam': { const a0 = Math.atan2(dy, dx) - 1.2, dir = Math.random() < .5 ? 1 : -1; H('beam', { x: b.x, y: b.y, a: a0, va: dir * 1.1, len: 600, w: 26, warn: .8, dur: 2.2, mult: .5 }); b.act = { t: 3 }; break; }
  }
}
function hazUpdate(dt) {
  const P = E.P;
  for (const h of E.haz) {
    h.t += dt;
    if (h.kind === 'beam' && h.t > h.warn) { h.a += h.va * dt; h.tickT = (h.tickT || 0) - dt; if (h.tickT <= 0 && distToSeg(P.x, P.y, h.x, h.y, h.a, h.len) < h.w / 2 + P.r) { hurtPlayer(h.atk, h.x, h.y); h.tickT = .4; } if (h.t > h.warn + h.dur) h.done = true; continue; }
    if (h.t >= h.warn && !h.done) {
      h.done = true; if (h.visualOnly) continue;
      let hit = false;
      if (h.kind === 'circle') hit = hyp(P.x - h.x, P.y - h.y) < h.r + P.r * .5;
      else if (h.kind === 'line') hit = distToSeg(P.x, P.y, h.x, h.y, h.a, h.len) < h.w / 2 + P.r * .5;
      else if (h.kind === 'ring') { const d = hyp(P.x - h.x, P.y - h.y); hit = d > h.inner && d < h.r; }
      E.fx.push({ k: 'boom', x: h.x, y: h.y, r: h.kind === 'circle' ? h.r : 30, life: .3, max: .3, col: '#ff9a6a' });
      if (hit) hurtPlayer(h.atk, h.x, h.y);
    }
  }
  E.haz = E.haz.filter(h => !(h.done && h.t > h.warn + .2 + (h.dur || 0)));
}
function distToSeg(px, py, x, y, a, len) { const ux = Math.cos(a), uy = Math.sin(a), t = clamp((px - x) * ux + (py - y) * uy, 0, len); return hyp(px - (x + ux * t), py - (y + uy * t)); }
function bossDown(b) {
  b.dead = .001; b.hp = 0; E.haz = []; E.projs = E.projs.filter(p => !p.enemy);
  for (const m of E.mons) if (!m.dead) { m.dead = .001; }
  const B = BOSSES[b.key];
  { const ex = Math.round(monExp(b.L) * 40); E.exp += ex; gainExp(ex); }
  for (const [k, n] of Object.entries(B.drop)) dropAt(b.x, b.y, k, n);
  dropAt(b.x, b.y, '★', 60 + E.region * 60);
  dropGear(b.x, b.y, 2); dropGear(b.x, b.y, 1);
  floatText('편안해졌어요', b.x, b.y - b.r - 30, '#bfffd0', 24);
  E.bossDone = true; E.doneT = 2.5;
}
