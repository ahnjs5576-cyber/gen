'use strict';
/* 화면 크기, 입력, 알림, 대화 상자, 서랍 */
let dpr = 1, SW = 800, SH = 450; // 화면 CSS 픽셀
const view = { x: 0, y: 0, w: 800, h: 450, z: 1 };
const touchMode = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window && navigator.maxTouchPoints > 0;
function fit() {
  SW = innerWidth; SH = innerHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(SW * dpr); cv.height = Math.round(SH * dpr);
  layoutTouch();
}
function setZoom(z) { view.z = z; view.w = SW / z; view.h = SH / z; }
function autoZoom() { return clamp(Math.min(SW / 800, SH / 450), .55, 1.4); }
function camTo(tx, ty, ww, wh, snap) {
  // 화면이 좁은 쪽(세로 화면 등)에서는 플레이어가 가운데 오도록 한쪽 끝에서 반 화면까지 벗어나도 된다
  const mx = view.w * .3, my = view.h * .3;
  const x = clamp(tx - view.w / 2, -mx, ww - view.w + mx);
  const y = clamp(ty - view.h / 2, -my, wh - view.h + my);
  if (snap) { view.x = x; view.y = y; } else { view.x += (x - view.x) * .14; view.y += (y - view.y) * .14; }
}
function world() { const k = dpr * view.z; cx.setTransform(k, 0, 0, k, -view.x * k, -view.y * k); }
function screen() { cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
const onScreen = (x, y, m = 80) => x > view.x - m && x < view.x + view.w + m && y > view.y - m && y < view.y + view.h + m;
addEventListener('resize', () => { fit(); if (scene && scene.resize) scene.resize(); });

/* ---------- 알림 ---------- */
function toast(m, cls) {
  const d = document.createElement('div'); d.className = 'toast' + (cls ? ' ' + cls : ''); d.textContent = m; $('toasts').append(d);
  setTimeout(() => d.remove(), cls === 'big' ? 3600 : 2600);
  while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
}

/* ---------- 물건 그림 ---------- */
function drawItem(id, x, y, s = 1) {
  const it = ITEMS[id]; if (!it) return; const [shape, a, b = '#fff'] = it.ic;
  cx.save(); cx.translate(x, y); cx.scale(s, s);
  switch (shape) {
    case 'log': cx.fillStyle = a; rr(-11, -6, 22, 12, 6); cx.fill(); cx.fillStyle = b; ell(8, 0, 4, 6); cx.fill(); break;
    case 'rock': cx.fillStyle = a; ell(0, 1, 11, 8); cx.fill(); cx.fillStyle = b; ell(-3, -2, 6, 4); cx.fill(); break;
    case 'puff': cx.fillStyle = a; circ(-5, 1, 6); cx.fill(); circ(4, -2, 7); cx.fill(); circ(5, 3, 5); cx.fill(); cx.fillStyle = b; ell(0, 6, 9, 2); cx.fill(); break;
    case 'gem': cx.fillStyle = a; cx.beginPath(); cx.moveTo(0, -11); cx.lineTo(9, -2); cx.lineTo(0, 11); cx.lineTo(-9, -2); cx.closePath(); cx.fill(); cx.fillStyle = b; cx.beginPath(); cx.moveTo(0, -11); cx.lineTo(4, -2); cx.lineTo(-4, -2); cx.closePath(); cx.fill(); break;
    case 'leaf': cx.fillStyle = a; ell(0, 0, 11, 6, -.6); cx.fill(); cx.strokeStyle = b; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(-7, 5); cx.lineTo(7, -5); cx.stroke(); break;
    case 'drop': cx.fillStyle = a; cx.beginPath(); cx.moveTo(0, -11); cx.quadraticCurveTo(10, 2, 0, 10); cx.quadraticCurveTo(-10, 2, 0, -11); cx.fill(); cx.fillStyle = b; circ(-3, 2, 3); cx.fill(); break;
    case 'shard': star(0, 0, 12, a); star(0, 0, 6, b); break;
    case 'grain': cx.strokeStyle = b; cx.lineWidth = 2; for (const q of [-.3, 0, .3]) { cx.beginPath(); cx.moveTo(0, 9); cx.lineTo(Math.sin(q) * 12, -8); cx.stroke(); cx.fillStyle = a; ell(Math.sin(q) * 12, -8, 3, 6, q); cx.fill(); } break;
    case 'fruit': cx.fillStyle = a; circ(0, 2, 9); cx.fill(); cx.fillStyle = b; ell(-3, -1, 3, 2); cx.fill(); cx.fillStyle = '#4f9d5a'; ell(0, -7, 5, 3); cx.fill(); break;
    case 'root': cx.fillStyle = a; cx.beginPath(); cx.moveTo(-7, -3); cx.quadraticCurveTo(0, 18, 7, -3); cx.closePath(); cx.fill(); cx.fillStyle = b; ell(-3, -7, 3, 6, -.4); cx.fill(); ell(3, -7, 3, 6, .4); cx.fill(); break;
    case 'flower': cx.fillStyle = a; for (let i = 0; i < 8; i++) { const q = i * TAU / 8; ell(Math.cos(q) * 7, Math.sin(q) * 7, 4, 2.5, q); cx.fill(); } cx.fillStyle = b; circ(0, 0, 4.5); cx.fill(); break;
    case 'seed': cx.fillStyle = '#c9a77a'; rr(-8, -10, 16, 20, 4); cx.fill(); cx.fillStyle = a; circ(0, 1, 5); cx.fill(); break;
    case 'dish': cx.fillStyle = '#ffffff'; ell(0, 5, 12, 4); cx.fill(); cx.fillStyle = a; ell(0, 0, 9, 6); cx.fill(); cx.fillStyle = b; ell(-2, -2, 4, 2); cx.fill(); break;
    case 'bowl': cx.fillStyle = b; cx.beginPath(); cx.arc(0, -1, 11, 0, Math.PI); cx.fill(); cx.fillStyle = a; ell(0, -1, 10, 3); cx.fill(); break;
    case 'box': cx.fillStyle = a; rr(-10, -7, 20, 15, 4); cx.fill(); cx.fillStyle = b; cx.fillRect(-10, -2, 20, 3); break;
    case 'bottle': cx.fillStyle = 'rgba(255,255,255,.7)'; rr(-3, -11, 6, 6, 2); cx.fill(); cx.fillStyle = a; circ(0, 3, 8); cx.fill(); cx.fillStyle = b; circ(-3, 1, 2.5); cx.fill(); break;
    case 'rocket': cx.fillStyle = a; rr(-4, -10, 8, 16, 3); cx.fill(); cx.fillStyle = b; cx.beginPath(); cx.moveTo(-4, 6); cx.lineTo(0, 12); cx.lineTo(4, 6); cx.fill(); break;
    case 'furn': cx.fillStyle = a; rr(-10, -8, 20, 12, 4); cx.fill(); cx.fillStyle = shade(a, -.25); cx.fillRect(-8, 4, 4, 6); cx.fillRect(4, 4, 4, 6); break;
  }
  cx.restore();
}
const iconCache = {};
function iconURL(id) {
  if (iconCache[id]) return iconCache[id];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  withCtx(c.getContext('2d'), () => { if (id.startsWith('gear:')) drawGearIcon(id.slice(5), 32, 32, 2); else drawItem(id, 32, 32, 2); });
  return iconCache[id] = c.toDataURL();
}
function drawGearIcon(key, x, y, s = 1) {
  cx.save(); cx.translate(x, y); cx.scale(s, s);
  const [kind, col] = key.split('|'); const c = col || '#b07a45';
  if (kind === 'stick') { cx.strokeStyle = c; cx.lineWidth = 4; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(-9, 10); cx.lineTo(9, -10); cx.stroke(); }
  else if (kind === 'vine') { cx.strokeStyle = '#4f9d5a'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(-10, 10); cx.bezierCurveTo(-2, 0, 8, 8, 10, -10); cx.stroke(); cx.fillStyle = '#ff8fb1'; circ(10, -10, 3); cx.fill(); }
  else if (kind === 'shield') { cx.fillStyle = c; cx.beginPath(); cx.moveTo(0, -11); cx.lineTo(10, -6); cx.quadraticCurveTo(9, 8, 0, 12); cx.quadraticCurveTo(-9, 8, -10, -6); cx.closePath(); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.4)'; cx.fillRect(-1, -9, 2, 18); }
  else if (kind === 'bow') { cx.strokeStyle = c; cx.lineWidth = 3; cx.beginPath(); cx.arc(-4, 0, 11, -1.2, 1.2); cx.stroke(); cx.strokeStyle = '#fff'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(0, -10); cx.lineTo(0, 10); cx.stroke(); }
  else if (kind === 'head') { cx.fillStyle = c; cx.beginPath(); cx.arc(0, 3, 10, Math.PI, 0); cx.fill(); cx.fillRect(-12, 2, 24, 3); }
  else if (kind === 'body') { cx.fillStyle = c; rr(-9, -8, 18, 18, 5); cx.fill(); cx.fillStyle = shade(c, -.2); cx.fillRect(-12, -8, 5, 9); cx.fillRect(7, -8, 5, 9); }
  else if (kind === 'feet') { cx.fillStyle = c; rr(-11, 0, 9, 8, 3); cx.fill(); rr(2, 0, 9, 8, 3); cx.fill(); }
  else if (kind === 'neck') { cx.strokeStyle = '#d6b36a'; cx.lineWidth = 2; cx.beginPath(); cx.arc(0, -3, 8, .2, Math.PI - .2); cx.stroke(); cx.fillStyle = c; circ(0, 7, 4); cx.fill(); }
  else if (kind === 'ring') { cx.strokeStyle = '#d6b36a'; cx.lineWidth = 3; circ(0, 2, 7); cx.stroke(); cx.fillStyle = c; circ(0, -6, 3.5); cx.fill(); }
  else if (kind === 'off') { cx.fillStyle = c; rr(-6, -10, 12, 20, 4); cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 1.5; for (const dx of [-2, 2]) { cx.beginPath(); cx.moveTo(dx, -12); cx.lineTo(dx, -6); cx.stroke(); } }
  cx.restore();
}
const REGION_COL = ['#a8744a', '#5fb052', '#8fd8ff', '#ff9a4a'];
function gearIconKey(g) { return 'gear:' + (g.slot === 'weapon' ? g.type : g.slot) + '|' + REGION_COL[g.region]; }
const img = (id, alt = '') => `<img src="${iconURL(id)}" alt="${esc(alt)}">`;

/* ---------- 입력 ---------- */
const keys = {};
const joy = { id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
let actHeld = false, pendingAct = null;
function inputDir() {
  let x = 0, y = 0;
  if (keys.ArrowLeft || keys.KeyA) x--; if (keys.ArrowRight || keys.KeyD) x++;
  if (keys.ArrowUp || keys.KeyW) y--; if (keys.ArrowDown || keys.KeyS) y++;
  if (joy.id !== null) { x = joy.dx; y = joy.dy; }
  const l = hyp(x, y); if (l > 1) { x /= l; y /= l; }
  return [x, y];
}
function uiBlocking() { return !$('drawer').hidden || !$('dlg').hidden; }
addEventListener('keydown', e => {
  const c = e.code;
  if (!$('dlg').hidden) {
    if (['Space', 'Enter', 'KeyE', 'Escape'].includes(c) && !e.repeat) { e.preventDefault(); dlgNext(); }
    else if (/^Digit[1-4]$/.test(c)) { const b = $('dlgCh').children[+c.slice(5) - 1]; if (b) { e.preventDefault(); b.click(); } }
    return;
  }
  if (!$('drawer').hidden) {
    if (c === 'Escape' || ((c === 'KeyI' || c === 'KeyB') && drawerKind === 'bag') || (c === 'KeyC' && drawerKind === 'equip') || (c === 'KeyT' && drawerKind === 'skills') || (c === 'KeyM' && drawerKind === 'map')) { e.preventDefault(); closeDrawer(); }
    return;
  }
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(c)) e.preventDefault();
  keys[c] = true;
  if (e.repeat) return;
  if (c === 'Space' || c === 'KeyE' || c === 'Enter') { actHeld = true; doAction(); }
  else if (c === 'KeyJ' || c === 'Digit1') useSkill(0);
  else if (c === 'KeyK' || c === 'Digit2') useSkill(1);
  else if (c === 'KeyL' || c === 'Digit3') useSkill(2);
  else if (c === 'Semicolon' || c === 'Digit4') useSkill(3);
  else if (c === 'KeyQ') useQuick(0);
  else if (c === 'KeyR') useQuick(1);
  else if (c === 'ShiftLeft' || c === 'ShiftRight') doRoll();
  else if (c === 'KeyI' || c === 'KeyB') openBag();
  else if (c === 'KeyC') openEquip();
  else if (c === 'KeyT') openSkills();
  else if (c === 'KeyM') openMap();
  else if (c === 'Escape') openMenu();
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') actHeld = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; actHeld = false; joyEnd(); });

function doAction() { if (uiBlocking() || !scene || !scene.action) return; scene.action(); }
function useSkill(i) { if (uiBlocking() || !scene || !scene.skill) return; scene.skill(i); }
function useQuick(i) { if (uiBlocking() || !scene || !scene.quick) return; scene.quick(i); }
function doRoll() { if (uiBlocking() || !scene || !scene.roll) return; scene.roll(); }

/* 터치 */
function joyEnd() { joy.id = null; joy.dx = joy.dy = 0; $('joy').hidden = true; }
function setupTouch() {
  if (!touchMode) { $('keysHelp').hidden = false; return; }
  $('touch').hidden = false;
  const zone = $('joyZone'), base = $('joy'), knob = $('joyKnob');
  zone.addEventListener('pointerdown', e => {
    if (uiBlocking() || joy.id !== null) return;
    e.preventDefault(); zone.setPointerCapture(e.pointerId);
    joy.id = e.pointerId; joy.ox = clamp(e.clientX, 75, SW - 75); joy.oy = clamp(e.clientY, 75, SH - 75);
    base.style.left = joy.ox + 'px'; base.style.top = joy.oy + 'px'; base.hidden = false; knob.style.transform = '';
  });
  zone.addEventListener('pointermove', e => {
    if (e.pointerId !== joy.id) return;
    const dx = e.clientX - joy.ox, dy = e.clientY - joy.oy, l = hyp(dx, dy) || 1, R = 48, cl = Math.min(l, R);
    knob.style.transform = `translate(${dx / l * cl}px,${dy / l * cl}px)`;
    const m = cl / R; if (m < .12) { joy.dx = joy.dy = 0; return; }
    const want = Math.min(1, (m - .12) / .88 * 1.15); joy.dx = dx / l * want; joy.dy = dy / l * want;
  });
  const end = e => { if (e.pointerId === joy.id) joyEnd(); };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('lostpointercapture', end);

  const act = $('tAct');
  act.addEventListener('pointerdown', e => {
    e.preventDefault(); if (uiBlocking() || !scene) return;
    act.setPointerCapture(e.pointerId); act.classList.add('pressed');
    const info = scene.actionInfo ? scene.actionInfo() : null;
    if (info && info.ui) pendingAct = e.pointerId; // 창을 여는 행동은 손을 뗄 때 한다
    else { actHeld = true; doAction(); }
  });
  const actUp = e => {
    act.classList.remove('pressed'); actHeld = false;
    if (pendingAct === e.pointerId) {
      pendingAct = null; const r = act.getBoundingClientRect();
      if (e.type === 'pointerup' && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) doAction();
    }
  };
  act.addEventListener('pointerup', actUp); act.addEventListener('pointercancel', actUp);
  for (const b of document.querySelectorAll('#touch .sk')) b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('pressed'); useSkill(+b.dataset.sk); setTimeout(() => b.classList.remove('pressed'), 120); });
  for (const b of document.querySelectorAll('#touch .qs[data-q]')) b.addEventListener('pointerdown', e => { e.preventDefault(); useQuick(+b.dataset.q); });
  $('tRoll').addEventListener('pointerdown', e => { e.preventDefault(); doRoll(); });
  for (const b of document.querySelectorAll('#touch .tb')) b.addEventListener('contextmenu', e => e.preventDefault());
}
function layoutTouch() {
  if (!touchMode) return;
  const cs = getComputedStyle(document.documentElement);
  const sr = parseFloat(cs.getPropertyValue('--sr')) || 0, sb = parseFloat(cs.getPropertyValue('--sb')) || 0;
  const small = SH < 380, big = small ? 84 : 96, sk = small ? 56 : 64, r = small ? 100 : 112;
  const cxA = SW - sr - 22 - big / 2, cyA = SH - sb - 18 - big / 2;
  const place = (el, x, y, s) => { el.style.left = (x - s / 2) + 'px'; el.style.top = (y - s / 2) + 'px'; el.style.width = el.style.height = s + 'px'; };
  place($('tAct'), cxA, cyA, big);
  [180, 210, 240, 270].forEach((a, i) => { const q = a * Math.PI / 180; place($('tS' + i), cxA + Math.cos(q) * r, cyA + Math.sin(q) * r, sk); });
  const qy = cyA + big / 2 - 26;
  place($('tQ0'), cxA - r - sk / 2 - 40, qy, 52); place($('tQ1'), cxA - r - sk / 2 - 98, qy, 52);
  place($('tRoll'), cxA - r - sk / 2 - 40, qy - 62, 52);
}

/* ---------- 대화 상자 ---------- */
let dlgQ = [], dlgDone = null, dlgOpenedAt = 0;
function sayLines(lines, done) {
  // lines: [[npcId 또는 이름, 글, 고르기?]]
  dlgQ.push(...lines.map(l => ({ who: l[0], text: l[1], ch: l[2] })));
  if (done) dlgQ.push({ fn: done });
  if ($('dlg').hidden && $('drawer').hidden) dlgShow();
}
function dlgShow() {
  while (dlgQ.length && dlgQ[0].fn) { const f = dlgQ.shift().fn; f(); }
  const l = dlgQ[0]; if (!l) { $('dlg').hidden = true; return; }
  const n = NPCS[l.who] ? NPCS[l.who].n : l.who === 'me' ? '나' : l.who;
  $('dlgName').textContent = n; $('dlgText').textContent = l.text;
  const ch = $('dlgCh'); ch.innerHTML = '';
  $('dlg').classList.toggle('choice', !!l.ch);
  if (l.ch) l.ch.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = i ? 'alt' : ''; b.textContent = c.t; b.addEventListener('click', ev => { ev.stopPropagation(); dlgQ.shift(); if (c.fn) c.fn(); dlgShow(); }); ch.append(b); });
  $('dlg').hidden = false; dlgOpenedAt = performance.now();
  actHeld = false; joyEnd();
}
function dlgNext() {
  if (performance.now() - dlgOpenedAt < 250) return;
  const l = dlgQ[0]; if (l && l.ch) return;
  dlgQ.shift(); dlgShow();
}
$('dlg').addEventListener('pointerup', e => { if (e.target.closest('button')) return; dlgNext(); });

/* ---------- 서랍 ---------- */
let drawerKind = null, drawerTabs = null, drawerTab = null, drawerOpenedAt = 0, drawerActs = {}, backDown = false;
function openDrawer(kind, title, tabs, tab) {
  drawerKind = kind; drawerTabs = tabs; drawerTab = tab || tabs[0].id;
  $('drawerTitle').textContent = title;
  $('drawer').hidden = false; drawerOpenedAt = performance.now();
  actHeld = false; joyEnd();
  renderDrawer(true);
  $('drawerX').focus({ preventScroll: true, focusVisible: !touchMode });
}
function renderDrawer(top) {
  if ($('drawer').hidden) return;
  const nav = $('drawerTabs'); nav.innerHTML = '';
  if (drawerTabs.length > 1) for (const t of drawerTabs) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t.n; b.setAttribute('aria-selected', t.id === drawerTab); b.addEventListener('click', () => { drawerTab = t.id; renderDrawer(true); }); nav.append(b); }
  const body = $('drawerBody'), st = body.scrollTop;
  drawerActs = {};
  const t = drawerTabs.find(x => x.id === drawerTab) || drawerTabs[0];
  body.innerHTML = t.render();
  body.scrollTop = top ? 0 : st;
  updHud();
}
// 서랍 안 버튼: data-a="이름" data-v="값"
function act(name, fn) { drawerActs[name] = fn; return name; }
$('drawerBody').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const f = drawerActs[b.dataset.a]; if (f) { f(b.dataset.v); if (!$('drawer').hidden) renderDrawer(false); }
});
function closeDrawer() {
  if ($('drawer').hidden) return;
  $('drawer').hidden = true; const k = drawerKind; drawerKind = null;
  if (document.activeElement) document.activeElement.blur();
  if (scene && scene.onDrawerClose) scene.onDrawerClose(k);
  if (dlgQ.length && $('dlg').hidden) dlgShow();
  saveSoon(); updHud();
}
$('drawerX').addEventListener('click', closeDrawer);
// 바깥을 눌러 닫기: 누르고 뗀 곳이 모두 바깥이고, 연 지 0.3초가 지나야 한다
$('drawerBack').addEventListener('pointerdown', () => { backDown = performance.now() - drawerOpenedAt >= 300; });
$('drawerBack').addEventListener('pointerup', () => { if (backDown && performance.now() - drawerOpenedAt >= 300) closeDrawer(); backDown = false; });
$('drawerBack').addEventListener('pointercancel', () => { backDown = false; });

/* ---------- HUD ---------- */
function updHud() {
  $('hLv').textContent = 'Lv' + S.lv; $('hJob').textContent = JOBS[S.job].n;
  $('hHp').style.width = clamp(PL.hp / ST.hp * 100, 0, 100) + '%'; $('hHpT').textContent = Math.ceil(PL.hp) + '/' + ST.hp;
  $('hMp').style.width = clamp(PL.mp / ST.mp * 100, 0, 100) + '%'; $('hMpT').textContent = Math.floor(PL.mp) + '/' + ST.mp;
  $('hXp').style.width = (S.lv >= MAX_LV ? 100 : clamp(S.exp / expNeed(S.lv) * 100, 0, 100)) + '%';
  $('hStar').textContent = S.star; $('hTok').textContent = S.token;
  const o = scene && scene.objective ? scene.objective() : objectiveText();
  if ($('hObj').textContent !== o) $('hObj').textContent = o;
  updTouchButtons();
}
let lastTouchSig = '';
function updTouchButtons() {
  if (!touchMode || !scene) return;
  const info = scene.actionInfo ? scene.actionInfo() : null;
  const lbl = info ? info.label : '행동';
  if ($('tAct').textContent !== lbl) $('tAct').textContent = lbl;
  const sk = scene.skillButtons ? scene.skillButtons() : null;
  for (let i = 0; i < 4; i++) {
    const b = $('tS' + i), s = sk && sk[i];
    b.hidden = !s;
    if (s) {
      const sig = s.n + '|' + (s.off ? 1 : 0);
      if (b.dataset.sig !== sig) { b.dataset.sig = sig; b.innerHTML = `<span class="cd"></span><span class="n">${esc(s.n)}</span>`; }
      b.classList.toggle('off', !!s.off);
      b.firstChild.style.clipPath = s.cd > 0 ? `inset(${100 - s.cd * 100}% 0 0 0)` : 'inset(100% 0 0 0)';
    }
  }
  const showQ = !!(scene.quick && scene.showQuick !== false);
  for (let i = 0; i < 2; i++) {
    const b = $('tQ' + i), id = S.quick[i]; b.hidden = !showQ;
    if (showQ) { const sig = id + '|' + (S.inv[id] || 0); if (b.dataset.sig !== sig) { b.dataset.sig = sig; b.innerHTML = id && ITEMS[id] ? `${img(id, ITEMS[id].n)}<span class="c">${S.inv[id] || 0}</span>` : '빈칸'; } b.classList.toggle('off', !has(id)); }
  }
  $('tRoll').hidden = !scene.roll;
}
