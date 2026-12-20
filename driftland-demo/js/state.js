'use strict';
/* 저장, 옮기기, 능력치, 이야기 진행 */
const KEY = 'driftland-v2', KEY_V1 = 'driftland-demo-v1', KEY_V1_BACKUP = 'driftland-demo-v1-backup';

function freshPlot() { return { c: null, g: 0, w: false, t: Date.now(), root: -1, regrow: 0 }; }
function fresh() {
  return {
    v: 2, star: 100, token: 0, seedlight: 0, lv: 1, exp: 0, sp: 0, job: 'none', skills: { whirl: 1 },
    inv: { wood: 6, stone: 2, sWheat: 4, sBerry: 2, bread: 2 }, gear: {}, gearBag: [], furn: [],
    plots: Array.from({ length: 36 }, freshPlot), winds: {}, beat: {}, best: {},
    story: { ch: 0, st: 0, n: 0, done: false }, req: null, combos: [], cos: [], hat: null,
    quick: ['bread', 'salve'], cupLoss: 0, fest: '', uid: 1, intro: 0, mig: 0, soothed: 0, theme: 'auto',
  };
}
let S = fresh();

/* v1 저장 옮기기 */
function migrateV1(o) {
  const s = fresh(), inv = o.inv || {}, n = k => Math.max(0, Math.floor(+inv[k] || 0));
  s.star = Math.max(0, Math.floor(+o.star || 0)); s.token = Math.max(0, Math.floor(+o.token || 0)); s.seedlight = Math.max(0, Math.floor(+o.sl || 0));
  s.inv = { wood: n('wood'), stone: n('stone'), fluff: n('cotton'), ore: n('dust'), wheat: n('wheat'), berry: n('berry'), sWheat: n('seedW'), sBerry: n('seedB'), bread: n('lunch') };
  const FMAP = { chair: 'chair', brazier: 'brazier', arch: 'vinearch', fountain: 'flowerpot', sofa: 'sofa', lamp: 'lantern' };
  for (const f of Array.isArray(o.furn) ? o.furn : []) { const id = f && FMAP[f.id]; if (id) s.inv[id] = (s.inv[id] || 0) + 1; }
  const V1C = { seedW: { out: 'wheat', t: 40, seed: 'sWheat' }, seedB: { out: 'berry', t: 90, seed: 'sBerry' } };
  for (const p of Array.isArray(o.plots) ? o.plots : []) {
    const c = p && V1C[p.c]; if (!c) continue;
    if (Date.now() - (+p.t0 || 0) >= c.t * 1000) s.inv[c.out] = (s.inv[c.out] || 0) + 2; else s.inv[c.seed] = (s.inv[c.seed] || 0) + 1;
  }
  const hats = Array.isArray(o.hats) ? o.hats.filter(h => COSMETICS.some(c => c.id === h)) : [];
  s.cos = hats; s.hat = hats.includes(o.hat) ? o.hat : null;
  if (hats.length) s.gearBag.push(makeGear('head', null, 0, 0, s));
  s.intro = o.intro ? 1 : 0; s.mig = 1;
  for (const k in s.inv) if (!s.inv[k]) delete s.inv[k];
  return s;
}

function validate(s) {
  const f = fresh();
  if (!s || s.v !== 2 || typeof s.inv !== 'object' || !s.inv) return f;
  for (const k in f) if (s[k] === undefined) s[k] = f[k];
  for (const k of Object.keys(s.inv)) if (!ITEMS[k] || !Number.isFinite(s.inv[k]) || s.inv[k] <= 0) delete s.inv[k];
  if (!Array.isArray(s.plots)) s.plots = f.plots;
  while (s.plots.length < 36) s.plots.push(freshPlot());
  s.plots.forEach((p, i) => { if (!p || (p.c && !CROPS[p.c])) s.plots[i] = freshPlot(); });
  if (!JOBS[s.job]) s.job = 'none';
  if (!Array.isArray(s.gearBag)) s.gearBag = [];
  if (typeof s.gear !== 'object' || !s.gear) s.gear = {};
  if (!Array.isArray(s.furn)) s.furn = [];
  s.furn = s.furn.filter(x => x && ITEMS[x.id] && ITEMS[x.id].k === 'furn');
  if (!Array.isArray(s.quick) || s.quick.length !== 2) s.quick = f.quick;
  if (!STORY[s.story.ch]) s.story = { ch: STORY.length - 1, st: STORY[STORY.length - 1].steps.length, n: 0, done: true };
  s.lv = clamp(Math.floor(s.lv) || 1, 1, MAX_LV);
  return s;
}

function loadGame() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
  if (!s) {
    let o = null; try { o = JSON.parse(localStorage.getItem(KEY_V1)); } catch (e) { o = null; }
    if (o && o.v === 1) {
      try { localStorage.setItem(KEY_V1_BACKUP, JSON.stringify(o)); } catch (e) { }
      s = migrateV1(o);
    }
  }
  S = validate(s);
  learnSkills();
  ensureReq();
  return S;
}
let saveT = 0;
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } saveT = 0; }
function saveSoon() { saveT = .5; }

/* ---------- 가방 ---------- */
const has = (k, n = 1) => (S.inv[k] || 0) >= n;
function addItem(k, n = 1) { if (!ITEMS[k]) return; S.inv[k] = (S.inv[k] || 0) + n; if (S.inv[k] <= 0) delete S.inv[k]; }
function takeItem(k, n = 1) { if (!has(k, n)) return false; addItem(k, -n); return true; }
function canPay(need, fee = 0) { return S.star >= fee && Object.entries(need).every(([k, v]) => has(k, v)); }
function pay(need, fee = 0) { S.star -= fee; for (const [k, v] of Object.entries(need)) addItem(k, -v); }

/* ---------- 장비 ---------- */
function makeGear(slot, type, region, rar, s = S) {
  const lv = REGION_GEAR_LV[region] || 1;
  if (slot === 'weapon' && !type) type = 'stick';
  const key = slot === 'weapon' ? type : slot;
  return { uid: s.uid++, slot, type: slot === 'weapon' ? type : null, region, lv, rar, plus: 0, name: GEAR_NAMES[region][key] };
}
function gearName(g) { return `${g.rar ? RARITY[g.rar].n + ' ' : ''}${g.name}${g.plus ? ' +' + g.plus : ''}`; }
function gearStatText(g) {
  const s = gearStats(g.slot, g.type, g.lv, g.rar, g.plus), out = [];
  if (s.atk) out.push(`위력 ${s.atk}`); if (s.def) out.push(`방어 ${s.def}`); if (s.hp) out.push(`HP ${s.hp}`); if (s.spd) out.push(`이동 +${s.spd}%`);
  return out.join(' · ');
}
function equip(uid) {
  const i = S.gearBag.findIndex(g => g.uid === uid); if (i < 0) return;
  const g = S.gearBag[i]; S.gearBag.splice(i, 1);
  if (S.gear[g.slot]) S.gearBag.push(S.gear[g.slot]);
  S.gear[g.slot] = g; fire('equip', g.slot); refreshStats(true); saveSoon();
}
function unequip(slot) { const g = S.gear[slot]; if (!g) return; S.gearBag.push(g); delete S.gear[slot]; refreshStats(true); saveSoon(); }

/* ---------- 능력치 ---------- */
let ST = { hp: 100, mp: 20, atk: 9, def: 3, spd: 0 };
const PL = { hp: 100, mp: 20 }; // 지금 HP·숨
function calcStats() {
  const b = baseStats(S.lv), s = { hp: b.hp, mp: b.mp, atk: b.atk, def: b.def, spd: 0 };
  for (const sl of SLOTS) { const g = S.gear[sl.id]; if (!g) continue; const v = gearStats(g.slot, g.type, g.lv, g.rar, g.plus); for (const k in v) s[k] += v[k]; }
  if (!S.gear.weapon) s.atk = Math.max(3, s.atk - 2);
  return s;
}
function refreshStats(keep) {
  const old = ST; ST = calcStats();
  if (keep) { PL.hp = Math.min(ST.hp, PL.hp + Math.max(0, ST.hp - old.hp)); PL.mp = Math.min(ST.mp, PL.mp); }
  else { PL.hp = ST.hp; PL.mp = ST.mp; }
}
function weaponType() { return S.gear.weapon ? S.gear.weapon.type : 'stick'; }
function islandLv() { let l = 1; for (let i = 1; i < ISLAND_LV.length; i++) if (S.seedlight >= ISLAND_LV[i]) l = i + 1; return l; }
function addSeedlight(n) {
  const b = islandLv(); S.seedlight += n; const a = islandLv();
  if (a > b) { toast(`섬 레벨 ${a}! ${ISLAND_PERK[a] || ''}`, 'big'); if (typeof onIslandGrow === 'function') onIslandGrow(); checkStory(); }
}
function gainExp(n) {
  if (S.lv >= MAX_LV) { S.exp = 0; return; }
  S.exp += Math.round(n);
  let up = false;
  while (S.lv < MAX_LV && S.exp >= expNeed(S.lv)) { S.exp -= expNeed(S.lv); S.lv++; S.sp++; up = true; }
  if (S.lv >= MAX_LV) S.exp = 0;
  if (up) { refreshStats(false); toast(`레벨 ${S.lv}! 스킬 점수 +1`, 'big'); learnSkills(true); checkStory(); if (typeof fxLevelUp === 'function') fxLevelUp(); }
}
function learnSkills(say) {
  for (const id of [...skillsOf('none'), ...skillsOf(S.job)]) {
    if (!S.skills[id] && S.lv >= SKILLS[id].lv) { S.skills[id] = 1; if (say) toast(`새 스킬: ${SKILLS[id].n}`); }
  }
}
function hotbar() {
  const own = S.job === 'none' ? [] : skillsOf(S.job).filter(id => S.skills[id]);
  const base = skillsOf('none').filter(id => S.skills[id]);
  return [...own, ...base].slice(0, 4);
}
function rankUp(id) {
  const r = S.skills[id] || 0; if (!r || r >= SKILL_MAX || S.sp < 1 || S.lv < rankReq(id, r + 1)) return false;
  S.skills[id] = r + 1; S.sp--; saveSoon(); return true;
}
function jobUnlocked(j) { return j === 'none' || !!S.winds[JOBS[j].wind]; }
function setJob(j) {
  if (!jobUnlocked(j) || S.lv < 5 || S.job === j) return;
  S.job = j; learnSkills(true);
  // 직업 무기를 처음 고르면 하나 준다
  const wt = JOBS[j].weapon, hasW = (S.gear.weapon && S.gear.weapon.type === wt) || S.gearBag.some(g => g.type === wt);
  if (!hasW) { const reg = Math.max(0, ...Object.keys(S.beat).map(Number).filter(r => S.beat[r])); const g = makeGear('weapon', wt, Math.min(3, reg), 0); S.gearBag.push(g); toast(`${g.name}을(를) 받았어요. 가방에서 장착하세요`); }
  fire('job', j); refreshStats(true); saveSoon();
}

/* ---------- 이야기와 의뢰 ---------- */
function curStep() { if (S.story.done) return null; const ch = STORY[S.story.ch]; return ch ? ch.steps[S.story.st] : null; }
function objectiveText() {
  const st = curStep(); if (!st) return '섬을 가꾸고 바람컵에 도전해요';
  return st.n > 1 ? `${st.t} (${S.story.n}/${st.n})` : st.t;
}
function stepMatch(st, ev, arg) {
  const [type, want] = st.ev.split(':');
  if (type !== ev) return false;
  if (want === undefined || type === 'level' || type === 'island') return true;
  return String(want) === String(arg);
}
function advanceStory() {
  const ch = STORY[S.story.ch], st = curStep();
  const after = st && st.after;
  S.story.st++; S.story.n = 0;
  if (S.story.st >= ch.steps.length) {
    const rw = ch.reward; S.star += rw.star; gainExp(rw.exp); addSeedlight(rw.seedlight);
    toast(`${ch.n} 완료! 별조각 ${rw.star}, 경험치 ${rw.exp}`, 'big');
    if (S.story.ch + 1 < STORY.length) { S.story.ch++; S.story.st = 0; toast(`새 이야기: ${STORY[S.story.ch].n}`, 'big'); }
    else { S.story.done = true; }
  }
  if (after && typeof sayLines === 'function') sayLines(after);
  saveSoon(); if (typeof updHud === 'function') updHud();
  checkStory();
}
function checkStory() {
  const st = curStep(); if (!st) return;
  const [type, want] = st.ev.split(':');
  if (type === 'level' && S.lv >= +want) advanceStory();
  else if (type === 'island' && islandLv() >= +want) advanceStory();
  else if (type === 'boss' && S.beat[want]) advanceStory();
  else if (type === 'job' && S.job !== 'none') advanceStory();
  else if (type === 'equip' && S.gear.weapon) advanceStory();
}
function fire(ev, arg, n = 1) {
  const st = curStep();
  if (st && stepMatch(st, ev, arg) && !st.ev.startsWith('talk')) {
    S.story.n += n;
    if (S.story.n >= (st.n || 1)) advanceStory(); else if (typeof updHud === 'function') updHud();
  }
  // 오늘의 의뢰
  ensureReq();
  for (const q of S.req.list) {
    if (q.p >= q.n) continue;
    const match = q.ev === ev || (q.ev === 'craft' && ev === 'craft' );
    if (match) { q.p = Math.min(q.n, q.p + n); if (q.p >= q.n) toast(`의뢰 완료: ${q.t} (꾸꾸에게 보상 받기)`); }
  }
  saveSoon();
}
function ensureReq() {
  const d = today();
  if (S.req && S.req.d === d) return;
  const rng = mulberry32(d.split('-').reduce((a, b) => a * 37 + +b, 7));
  const pool = [...REQUEST_POOL], list = [];
  while (list.length < 3) { const q = pool.splice(Math.floor(rng() * pool.length), 1)[0]; list.push({ ...q, p: 0, got: false }); }
  S.req = { d, list };
}
function claimReq(i) {
  const q = S.req.list[i]; if (!q || q.got || q.p < q.n) return;
  q.got = true; const star = 40 + S.lv * 5; S.star += star; addSeedlight(10); gainExp(30 + S.lv * 12);
  toast(`의뢰 보상: 별조각 ${star}, 씨앗빛 10`); fire('request');
  if (S.req.list.every(x => x.got)) { addItem('ore', 2); toast('오늘 의뢰 3개 모두 끝! 강화석 2개'); }
  saveSoon();
}
function festivalToday() { return S.fest === today(); }
