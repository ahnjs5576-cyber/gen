'use strict';
/* 서랍 창들 */
const needHTML = (need, fee) => `<span class="need">${Object.entries(need).map(([k, v]) => `<span class="${has(k, v) ? 'ok' : 'no'}">${ITEMS[k].n} ${S.inv[k] || 0}/${v}</span>`).join('')}${fee ? `<span class="${S.star >= fee ? 'ok' : 'no'}">별조각 ${fee}</span>` : ''}</span>`;
function itemDesc(id) {
  const it = ITEMS[id], out = [];
  if (it.heal) out.push(it.heal >= 1 ? 'HP 모두 회복' : `HP ${Math.round(it.heal * 100)}% 회복`);
  if (it.mana) out.push(it.mana >= 1 ? '숨 모두 회복' : `숨 ${Math.round(it.mana * 100)}% 회복`);
  if (it.buff) { if (it.buff.atk) out.push(`위력 +${it.buff.atk * 100}% ${it.buff.t}초`); if (it.buff.def) out.push(`받는 피해 −${it.buff.def * 100}% ${it.buff.t}초`); }
  if (it.throw) out.push(`던지면 주변에 위력 ×${it.throw.mult}${it.throw.slow ? ', 느려짐' : ''}`);
  if (it.k === 'furn') out.push(`섬에 놓는 가구 · 처음 놓으면 씨앗빛 +${it.sl}`);
  if (it.k === 'seed') { const c = CROPS[it.c]; out.push(`밭에 심기 · ${fmtTime(c.step * 4)}${c.dry ? ' · 물 없이도 정상 속도' : ''}${c.big ? ' · 2×2칸' : ''}`); }
  if (it.k === 'crop') out.push('요리 재료, 팔기');
  if (it.k === 'mat') out.push('제작 재료');
  if (it.k === 'key') out.push('바람을 푼 증표');
  return out.join(' · ');
}

/* ---------- 가방 ---------- */
let bagSel = null;
function openBag(tab) { bagSel = null; openDrawer('bag', '가방', [{ id: 'items', n: '물건', render: renderBagItems }, { id: 'gear', n: '장비', render: renderEquip }, { id: 'look', n: '외형', render: renderLook }], tab); }
function openEquip() { openBag('gear'); drawerKind = 'equip'; }
function renderBagItems() {
  const groups = [['use', '쓰는 물건·요리', ['food', 'use']], ['seed', '씨앗', ['seed']], ['furn', '가구', ['furn']], ['crop', '작물', ['crop']], ['mat', '재료', ['mat', 'key']]];
  let h = `<p class="muted">물건을 누르면 설명이 나와요. 요리와 쓰는 물건은 빠른 칸(Q·R)에 넣어 원정에서 써요.</p>`;
  for (const [, n, kinds] of groups) {
    const ids = Object.keys(S.inv).filter(k => kinds.includes(ITEMS[k].k)).sort();
    if (!ids.length) continue;
    h += `<h3>${n}</h3><div class="grid">` + ids.map(k => `<button type="button" class="cell${bagSel === k ? ' sel' : ''}" data-a="${act('sel', v => { bagSel = bagSel === v ? null : v; })}" data-v="${k}">${img(k)}<span class="cnt">${S.inv[k]}</span>${ITEMS[k].n}</button>`).join('') + '</div>';
    if (bagSel && ids.includes(bagSel)) h += bagDetail(bagSel);
  }
  if (!Object.keys(S.inv).length) h += '<p>가방이 비었어요.</p>';
  return h;
}
function bagDetail(k) {
  const it = ITEMS[k]; let b = '';
  if (it.k === 'food' || it.k === 'use') {
    b += `<button type="button" data-a="${act('q0', v => { S.quick[0] = v; if (S.quick[1] === v) S.quick[1] = null; toast('빠른 칸 1(Q)에 넣었어요'); })}" data-v="${k}">빠른 칸 1</button>`;
    b += `<button type="button" data-a="${act('q1', v => { S.quick[1] = v; if (S.quick[0] === v) S.quick[0] = null; toast('빠른 칸 2(R)에 넣었어요'); })}" data-v="${k}">빠른 칸 2</button>`;
  }
  if (it.k === 'furn' && scene === HOME) b += `<button type="button" data-a="${act('place', v => startPlace(v))}" data-v="${k}">섬에 놓기</button>`;
  if (it.k === 'seed') b += `<button type="button" class="alt" data-a="${act('seed', v => { S.lastSeed = v; toast(`${ITEMS[v].n}을(를) 심을 씨앗으로 골랐어요`); })}" data-v="${k}">심을 씨앗으로</button>`;
  return `<div class="row"><div class="ic">${img(k)}</div><div class="tx"><b>${it.n}</b><small>${itemDesc(k)}</small></div></div><div class="btns">${b}</div>`;
}
function renderEquip() {
  let h = `<div class="stats"><div><span>HP</span><b>${ST.hp}</b></div><div><span>숨</span><b>${ST.mp}</b></div><div><span>위력</span><b>${ST.atk}</b></div><div><span>방어</span><b>${ST.def}</b></div></div>`;
  h += '<h3>장착한 장비</h3>';
  for (const sl of SLOTS) {
    const g = S.gear[sl.id];
    h += `<div class="row"><div class="ic">${g ? img(gearIconKey(g)) : ''}</div><div class="tx"><b>${sl.n}</b><small>${g ? `<span style="color:${RARITY[g.rar].c}">${esc(gearName(g))}</span> · ${gearStatText(g)}` : '비어 있음'}</small></div>${g ? `<button type="button" class="alt" data-a="${act('uneq', v => unequip(v))}" data-v="${sl.id}">빼기</button>` : ''}</div>`;
  }
  h += '<h3>가방의 장비</h3>';
  if (!S.gearBag.length) h += '<p class="muted">원정에서 얻거나 대장간에서 만들 수 있어요.</p>';
  const list = [...S.gearBag].sort((a, b) => a.slot.localeCompare(b.slot) || b.lv - a.lv || b.rar - a.rar);
  for (const g of list) {
    const cur = S.gear[g.slot], a = gearStats(g.slot, g.type, g.lv, g.rar, g.plus), c = cur ? gearStats(cur.slot, cur.type, cur.lv, cur.rar, cur.plus) : {};
    const diff = ['atk', 'def', 'hp'].map(k => { const d = (a[k] || 0) - (c[k] || 0); return d ? `<span class="${d > 0 ? 'ok' : 'no'}">${{ atk: '위력', def: '방어', hp: 'HP' }[k]} ${d > 0 ? '+' : ''}${d}</span>` : ''; }).join(' ');
    h += `<div class="row"><div class="ic">${img(gearIconKey(g))}</div><div class="tx"><b style="color:${RARITY[g.rar].c}">${esc(gearName(g))}</b><small>${SLOTS.find(s => s.id === g.slot).n}${g.type ? ' · ' + WEAPONS[g.type].n : ''} · ${gearStatText(g)} ${diff}</small></div><button type="button" data-a="${act('eq', v => equip(+v))}" data-v="${g.uid}">장착</button><button type="button" class="alt" data-a="${act('sellg', v => sellGear(+v))}" data-v="${g.uid}">팔기</button></div>`;
  }
  return h;
}
function sellGear(uid) { const i = S.gearBag.findIndex(g => g.uid === uid); if (i < 0) return; const g = S.gearBag[i], p = Math.round((4 + g.lv * 3) * RARITY[g.rar].m * (1 + g.plus * .5)); S.gearBag.splice(i, 1); S.star += p; toast(`${g.name}을(를) 별조각 ${p}에 팔았어요`); fire('sell'); }
function renderLook() {
  let h = '<p class="muted">외형은 능력치가 없어요. 바람 토큰은 바람컵에서 받아요. 섬에서는 핀의 상점에서 살 수 있어요.</p><div class="grid">';
  h += `<button type="button" class="cell${!S.hat ? ' sel' : ''}" data-a="${act('hat', v => { S.hat = null; })}" data-v="">맨머리</button>`;
  for (const c of COSMETICS) if (S.cos.includes(c.id)) h += `<button type="button" class="cell${S.hat === c.id ? ' sel' : ''}" data-a="${act('hat2', v => { S.hat = v; })}" data-v="${c.id}">${c.n}</button>`;
  return h + '</div>';
}
function openWardrobe() { openBag('look'); }

/* ---------- 스킬 ---------- */
function openSkills() { openDrawer('skills', '스킬', [{ id: 'sk', n: '스킬', render: renderSkills }]); }
function renderSkills() {
  let h = `<p><b>${JOBS[S.job].n}</b> · 스킬 점수 ${S.sp}</p><p class="muted">${JOBS[S.job].passive}</p><p class="muted">단계를 올리면 위력이 12%씩 늘어요. r단계는 배우는 레벨 + (r−1)×2 레벨부터 올릴 수 있어요.</p>`;
  const ids = S.job === 'none' ? skillsOf('none') : [...skillsOf(S.job), ...skillsOf('none')];
  const bar = hotbar();
  for (const id of ids) {
    const s = SKILLS[id], r = S.skills[id] || 0, next = r + 1, req = rankReq(id, next);
    const can = r && r < SKILL_MAX && S.sp > 0 && S.lv >= req;
    const slot = bar.indexOf(id);
    h += `<div class="row"><div class="tx"><b>${s.n}</b> ${r ? `<span class="tag">${r}단계</span>` : `<span class="tag">Lv${s.lv}에 배움</span>`}${slot >= 0 ? `<span class="tag">버튼 ${slot + 1}</span>` : ''}<small>${skillDesc(id, Math.max(1, r))} · 숨 ${s.mp} · 다시 쓰기 ${s.cd}초</small></div>${r ? `<button type="button" ${can ? '' : 'disabled'} data-a="${act('rank', v => { if (rankUp(v)) toast(`${SKILLS[v].n} ${S.skills[v]}단계!`); })}" data-v="${id}">${r >= SKILL_MAX ? '최고' : `올리기${S.lv < req ? ` (Lv${req})` : ''}`}</button>` : ''}</div>`;
  }
  h += `<p class="muted">키보드: J K L ; 또는 1~4. 버튼은 직업 스킬이 먼저 놓여요.</p>`;
  return h;
}
function skillDesc(id, r) {
  const s = SKILLS[id], m = s.mult ? `위력 ×${(s.mult * rankMult(r)).toFixed(2)}` : '';
  switch (s.kind) {
    case 'circle': return `주변 ${s.r}px ${m}${s.root ? `, ${s.root}초 얽힘` : ''}${s.slow ? ', 느려짐' : ''}`;
    case 'cone': return `앞쪽 부채꼴 ${m}${s.root ? `, ${s.root}초 얽힘` : ''}`;
    case 'dash': return `${s.dist}px 돌진 ${m}, 크게 밀어냄`;
    case 'proj': return `${s.count ? s.count + '발 ' : ''}투사체 ${m}${s.root ? `, 맞은 곳 ${s.root}초 얽힘` : ''}`;
    case 'heal': return `HP ${Math.round(s.heal * rankMult(r) * 100)}% 회복, 주변 잿것 졸음`;
    case 'guard': return `${s.dur}초 동안 받는 피해 −${Math.round(s.red * 100)}%`;
    case 'aura': return `${s.dur}초 동안 주변 ${s.r}px 매초 ${m}`;
    case 'zone': return `앞쪽 땅에 ${s.dur}초 동안 ${m} 연속`;
    case 'leap': return `뒤로 뛰며 강한 화살 ${m}`;
  }
  return '';
}

/* ---------- 메뉴 ---------- */
function openMenu() {
  if (scene && scene.onEsc && scene.onEsc()) return;
  openDrawer('menu', '메뉴', [{ id: 'm', n: '메뉴', render: renderMenu }, { id: 'q', n: '할 일', render: renderQuests }, { id: 'help', n: '조작', render: renderHelp }]);
}
function renderMenu() {
  const il = islandLv(), next = ISLAND_LV[il];
  let h = `<div class="btns"><button type="button" data-a="${act('bag', () => openBag())}">가방</button><button type="button" data-a="${act('sk', () => openSkills())}">스킬</button><button type="button" data-a="${act('map', () => openMap())}">지도</button></div>`;
  h += `<h3>내 섬</h3><p>섬 레벨 ${il} · 씨앗빛 ${S.seedlight}${next ? ` / ${next}` : ''}</p><p class="muted">밭 ${PLOTS_BY_ISLAND(il)}칸 · 풀어 준 바람 ${Object.keys(S.winds).length}/7${festivalToday() ? ' · 오늘은 섬 축제(작물 성장 +10%)' : ''}</p>`;
  if (scene && scene.name !== 'home') h += `<div class="btns"><button type="button" class="alt" data-a="${act('leave', () => { closeDrawer(); scene.leave && scene.leave(); })}">섬으로 돌아가기</button></div>`;
  h += `<h3>저장</h3><p class="muted">진행은 이 브라우저에 자동 저장돼요.${S.mig ? ' 옛 데모(v1) 저장을 옮겨 왔어요.' : ''}</p>`;
  h += `<div class="btns"><button type="button" class="alt" data-a="${act('reset', () => { sayLines([['mongsil', '정말 처음부터 다시 할까요? 모든 진행이 지워져요.', [{ t: '처음부터', fn: () => { localStorage.removeItem(KEY); location.reload(); } }, { t: '그만두기' }]]]); closeDrawer(); })}">처음부터 다시</button></div>`;
  return h;
}
function renderQuests() {
  let h = '';
  if (!S.story.done) { const ch = STORY[S.story.ch]; h += `<h3>${ch.n}</h3>`; ch.steps.forEach((s, i) => { h += `<div class="row"><div class="tx"><b class="${i < S.story.st ? 'ok' : ''}">${i < S.story.st ? '✓ ' : i === S.story.st ? '▶ ' : ''}${s.t}</b>${i === S.story.st && s.n > 1 ? `<small>${S.story.n}/${s.n}</small>` : ''}</div></div>`; }); }
  else h += '<h3>이야기</h3><p>첫 출시 이야기를 모두 봤어요! 남은 바람은 다음 업데이트에서 만나요.</p>';
  h += '<h3>오늘의 의뢰 (꾸꾸)</h3>' + reqRows(false);
  return h;
}
function reqRows(claim) {
  ensureReq();
  return S.req.list.map((q, i) => `<div class="row"><div class="tx"><b>${q.t}</b><small>${q.p}/${q.n}</small></div>${q.got ? '<span class="tag">받음</span>' : claim ? `<button type="button" ${q.p >= q.n ? '' : 'disabled'} data-a="${act('claim', v => claimReq(+v))}" data-v="${i}">보상</button>` : ''}</div>`).join('');
}
function renderHelp() {
  return `<h3>키보드</h3><p>이동 WASD·방향키 · 행동 Space/E/Enter · 스킬 J K L ; 또는 1~4 · 빠른 칸 Q R · 구르기 Shift · 가방 I/B · 장비 C · 스킬 T · 지도 M · 메뉴 Esc</p>
  <h3>폰</h3><p>왼쪽 아무 곳이나 눌러 끌면 이동, 오른쪽 큰 버튼이 행동, 둘레의 네 버튼이 스킬이에요. 가로로 돌리면 더 넓게 보여요.</p>
  <h3>규칙</h3><p>몬스터는 쓰러뜨리지 않고 '달래요'. 구름 틈(낭떠러지)으로 밀어내면 바로 달래지고 얻는 것이 50% 늘어요. 작물은 물을 한 번만 주면 다 자랄 때까지 정상 속도, 안 주면 절반 속도로 자라요. 게임을 꺼도 자라요.</p>`;
}
function openRequests() { openDrawer('req', '꾸꾸의 의뢰판', [{ id: 'r', n: '의뢰', render: () => `<p class="muted">매일 새벽 5시에 새 의뢰 3개. 다 끝내면 강화석 2개를 더 줘요.</p>` + reqRows(true) }]); }

/* ---------- 상점(핀) ---------- */
function shopSeeds() {
  const il = islandLv();
  return Object.keys(CROPS).filter(c => { const cr = CROPS[c]; return (!cr.wind || S.winds[cr.wind]) && (!cr.island || il >= cr.island); }).map(c => CROPS[c].seed);
}
function openShop() { openDrawer('shop', '핀의 상점', [{ id: 'buy', n: '씨앗 사기', render: renderBuy }, { id: 'sell', n: '팔기', render: renderSell }, { id: 'cos', n: '외형', render: renderCosShop }]); }
const seedPrice = s => ITEMS[s].p * 2;
function renderBuy() {
  let h = `<p class="muted">바람을 풀어 주면 새 씨앗이 들어와요.</p>`;
  for (const s of shopSeeds()) {
    const p = seedPrice(s), c = CROPS[ITEMS[s].c], cr = ITEMS[ITEMS[s].c];
    h += `<div class="row"><div class="ic">${img(s)}</div><div class="tx"><b>${ITEMS[s].n}</b><small>${fmtTime(c.step * 4)} · ${c.y}개 수확 · 팔면 개당 ${cr.p} · 가진 것 ${S.inv[s] || 0}</small></div><button type="button" ${S.star >= p ? '' : 'disabled'} data-a="${act('buy', v => { if (S.star >= seedPrice(v)) { S.star -= seedPrice(v); addItem(v); } })}" data-v="${s}">${p}</button><button type="button" ${S.star >= p * 5 ? '' : 'disabled'} data-a="${act('buy5', v => { if (S.star >= seedPrice(v) * 5) { S.star -= seedPrice(v) * 5; addItem(v, 5); } })}" data-v="${s}">5개 ${p * 5}</button></div>`;
  }
  return h;
}
function renderSell() {
  const ids = Object.keys(S.inv).filter(k => ITEMS[k].p > 0 && ITEMS[k].k !== 'key' && ITEMS[k].k !== 'seed').sort((a, b) => ITEMS[a].k.localeCompare(ITEMS[b].k));
  if (!ids.length) return '<p>팔 물건이 없어요.</p>';
  return '<p class="muted">작물, 요리, 재료, 가구를 팔 수 있어요.</p>' + ids.map(k => `<div class="row"><div class="ic">${img(k)}</div><div class="tx"><b>${ITEMS[k].n}</b><small>개당 ${ITEMS[k].p} · ${S.inv[k]}개</small></div><button type="button" data-a="${act('sell1', v => { if (takeItem(v)) { S.star += ITEMS[v].p; fire('sell'); } })}" data-v="${k}">1개</button><button type="button" class="alt" data-a="${act('sellA', v => { const n = S.inv[v] || 0; if (n) { S.star += ITEMS[v].p * n; addItem(v, -n); fire('sell', null, n); } })}" data-v="${k}">모두</button></div>`).join('');
}
function renderCosShop() {
  return `<p class="muted">바람 토큰 ${S.token}개. 외형은 능력치가 없어요.</p>` + COSMETICS.map(c => `<div class="row"><div class="tx"><b>${c.n}</b><small>바람 토큰 ${c.tok}</small></div>${S.cos.includes(c.id) ? '<span class="tag">가짐</span>' : `<button type="button" ${S.token >= c.tok ? '' : 'disabled'} data-a="${act('cos', v => { const c2 = COSMETICS.find(x => x.id === v); if (S.token >= c2.tok) { S.token -= c2.tok; S.cos.push(v); S.hat = v; toast(`${c2.n}을(를) 썼어요`); } })}" data-v="${c.id}">사기</button>`}</div>`).join('');
}

/* ---------- 작업대·조리대 ---------- */
function openCraft(st) { openDrawer('craft', st === 'kitchen' ? '보리의 조리대' : '작업대', [{ id: 'c', n: '만들기', render: () => renderCraft(st) }]); }
function renderCraft(st) {
  let h = st === 'kitchen' ? '<p class="muted">요리는 원정에서 빠른 칸으로 먹어요. 요리 두 개를 조합대에 올리면 더 좋은 요리가 돼요.</p>' : '<p class="muted">만든 것 두 개를 조합대에 올리면 새 물건이 나와요.</p>';
  for (const r of RECIPES.filter(x => x.st === st)) {
    if (r.wind && !S.winds[r.wind]) continue;
    const out = r.out, isG = out.startsWith('gear:'), name = isG ? r.n : ITEMS[out].n, ic = isG ? img('gear:stick|#a8744a') : img(out);
    const ok = canPay(r.need, r.fee);
    h += `<div class="row"><div class="ic">${ic}</div><div class="tx"><b>${name}</b><small>${isG ? '무기 · 위력 3' : itemDesc(out)}${!isG && S.inv[out] ? ` · 가진 것 ${S.inv[out]}` : ''}</small>${needHTML(r.need, r.fee)}</div><button type="button" ${ok ? '' : 'disabled'} data-a="${act('mk', v => craft(v))}" data-v="${r.id}">만들기</button></div>`;
  }
  return h;
}
function craft(id) {
  const r = RID[id]; if (!r || !canPay(r.need, r.fee)) return;
  pay(r.need, r.fee);
  if (r.out.startsWith('gear:')) { const g = makeGear('weapon', 'stick', 0, 0); S.gearBag.push(g); toast(`${g.name} 완성! 가방의 장비에서 장착하세요`); }
  else { addItem(r.out); toast(`${ITEMS[r.out].n} 완성!`); }
  gainExp(4);
  if (r.st === 'kitchen') fire('cook', r.out); else fire('craft', id);
  saveSoon();
}

/* ---------- 조합대 ---------- */
let combA = null, combB = null;
function openCombine() { combA = combB = null; openDrawer('combine', '조합대', [{ id: 'c', n: '조합', render: renderCombine }, { id: 'book', n: '조합 도감', render: renderBook }]); }
const combinable = () => Object.keys(S.inv).filter(k => ['furn', 'food', 'use'].includes(ITEMS[k].k) && RECIPES.some(r => r.out === k));
function renderCombine() {
  const slot = k => k ? `${img(k)}<div>${ITEMS[k].n}</div>` : '<div class="muted">비어 있음</div>';
  const c = combA && combB ? comboFor(combA, combB) : null, known = c && S.combos.includes(c.out);
  let h = `<p class="muted">작업대와 조리대에서 만든 것 두 개를 골라요. 순서는 상관없어요. 맞지 않는 짝이면 아무것도 잃지 않아요.</p>`;
  h += `<div class="combo"><div class="slot">${slot(combA)}</div><b>+</b><div class="slot">${slot(combB)}</div><b>=</b><div class="slot">${c ? (known ? slot(c.out) : '<div>???</div>') : '<div class="muted">?</div>'}</div></div>`;
  const okPair = combA && combB && (combA !== combB || (S.inv[combA] || 0) >= 2);
  h += `<div class="btns"><button type="button" ${okPair ? '' : 'disabled'} data-a="${act('go', () => doCombine())}">조합하기</button><button type="button" class="alt" data-a="${act('clr', () => { combA = combB = null; })}">비우기</button></div>`;
  const ids = combinable();
  h += '<h3>올릴 물건</h3>' + (ids.length ? '<div class="grid">' + ids.map(k => `<button type="button" class="cell${k === combA || k === combB ? ' sel' : ''}" data-a="${act('pick', v => { if (!combA) combA = v; else if (!combB) combB = v; else { combA = combB; combB = v; } })}" data-v="${k}">${img(k)}<span class="cnt">${S.inv[k]}</span>${ITEMS[k].n}</button>`).join('') + '</div>' : '<p>작업대나 조리대에서 먼저 무언가를 만들어요.</p>');
  return h;
}
function doCombine() {
  if (!combA || !combB) return;
  const c = comboFor(combA, combB);
  if (!c) { toast('이 둘은 어울리지 않나 봐요. 다른 짝을 찾아봐요'); combB = null; return; }
  if (combA === combB ? !has(combA, 2) : !(has(combA) && has(combB))) return;
  takeItem(combA); takeItem(combB); addItem(c.out);
  const first = !S.combos.includes(c.out);
  if (first) { S.combos.push(c.out); addSeedlight(10); gainExp(20); toast(`새 조합 발견! ${ITEMS[c.out].n} (씨앗빛 +10)`, 'big'); } else toast(`${ITEMS[c.out].n} 완성!`);
  fire('combine', c.out); combA = combB = null; saveSoon();
}
function renderBook() {
  return `<p>발견 ${S.combos.length}/${COMBOS.length}</p>` + COMBOS.map(c => { const k = S.combos.includes(c.out); return `<div class="row"><div class="ic">${k ? img(c.out) : ''}</div><div class="tx"><b>${k ? ITEMS[c.out].n : '???'}</b><small>${k ? `${ITEMS[c.a].n} + ${ITEMS[c.b].n} · ${itemDesc(c.out)}` : '아직 몰라요'}</small></div></div>`; }).join('');
}

/* ---------- 대장간(도담) ---------- */
let smithSel = null, transA = null;
function openSmith() { smithSel = transA = null; openDrawer('smith', '도담의 대장간', [{ id: 'make', n: '만들기', render: renderSmithMake }, { id: 'up', n: '강화', render: renderSmithUp }, { id: 'tr', n: '전승', render: renderTransfer }]); }
function allGear() { return [...SLOTS.map(s => S.gear[s.id]).filter(Boolean), ...S.gearBag]; }
function renderSmithMake() {
  let h = '<p class="muted">지역 재료로 그 지역 장비를 만들어요. 등급은 무작위(흔함~드묾).</p>';
  for (let r = 0; r < 4; r++) {
    const open = r === 0 || S.beat[r - 1];
    if (!open) { h += `<h3>${REGIONS[r].n}</h3><p class="muted">${REGIONS[r - 1].n}의 보스를 달래면 열려요.</p>`; continue; }
    h += `<h3>${REGIONS[r].n} (Lv${REGION_GEAR_LV[r]})</h3>`;
    const kinds = [['weapon', S.job === 'none' ? 'stick' : JOBS[S.job].weapon], ['off'], ['head'], ['body'], ['feet'], ['neck'], ['ring']];
    for (const [slot, type] of kinds) {
      const key = slot === 'weapon' ? type : slot, nm = GEAR_NAMES[r][key], ok = canPay(SMITH_MATS[r], SMITH_FEE[r]);
      h += `<div class="row"><div class="ic">${img('gear:' + key + '|' + REGION_COL[r])}</div><div class="tx"><b>${nm}</b><small>${SLOTS.find(s => s.id === slot).n} · ${gearStatText({ slot, type: type || null, lv: REGION_GEAR_LV[r], rar: 0, plus: 0 })}</small>${needHTML(SMITH_MATS[r], SMITH_FEE[r])}</div><button type="button" ${ok ? '' : 'disabled'} data-a="${act('smk', v => smithMake(v))}" data-v="${r}|${slot}|${type || ''}">만들기</button></div>`;
    }
  }
  return h;
}
function smithMake(v) {
  const [r, slot, type] = v.split('|'); const reg = +r;
  if (!canPay(SMITH_MATS[reg], SMITH_FEE[reg])) return;
  pay(SMITH_MATS[reg], SMITH_FEE[reg]);
  const x = Math.random(), rar = x < .6 ? 0 : x < .9 ? 1 : 2;
  const g = makeGear(slot, type || null, reg, rar); S.gearBag.push(g); gainExp(10);
  toast(`${gearName(g)} 완성!`); fire('craft', 'gear'); saveSoon();
}
function renderSmithUp() {
  let h = `<p class="muted">+k로 올리는 값: 별조각 k²×10, 강화석 k개. +5까지. 한 단계마다 능력치 +8%.</p><p>강화석 ${S.inv.ore || 0}개</p>`;
  for (const g of allGear()) {
    const k = g.plus + 1, cost = ENHANCE_COST(k), ore = ENHANCE_ORE(k), ok = g.plus < 5 && S.star >= cost && has('ore', ore);
    const on = S.gear[g.slot] === g;
    h += `<div class="row"><div class="ic">${img(gearIconKey(g))}</div><div class="tx"><b style="color:${RARITY[g.rar].c}">${esc(gearName(g))}</b>${on ? ' <span class="tag">장착</span>' : ''}<small>${gearStatText(g)}${g.plus < 5 ? ` · 다음: 별조각 ${cost}, 강화석 ${ore}` : ' · 최고'}</small></div><button type="button" ${ok ? '' : 'disabled'} data-a="${act('up', v => enhance(+v))}" data-v="${g.uid}">+${Math.min(5, k)}</button></div>`;
  }
  return h;
}
function enhance(uid) {
  const g = allGear().find(x => x.uid === uid); if (!g || g.plus >= 5) return;
  const k = g.plus + 1; if (S.star < ENHANCE_COST(k) || !has('ore', ENHANCE_ORE(k))) return;
  S.star -= ENHANCE_COST(k); takeItem('ore', ENHANCE_ORE(k)); g.plus = k; refreshStats(true);
  toast(`${g.name} +${k}!`); fire('enhance'); saveSoon();
}
function renderTransfer() {
  let h = '<p class="muted">같은 부위 장비 두 개를 고르면, 앞 장비의 강화 단계를 뒤 장비로 옮겨요(앞 장비는 사라짐). 값: 별조각 = 받는 장비 Lv × 10.</p>';
  const src = allGear().filter(g => g.plus > 0);
  if (!src.length) return h + '<p>강화한 장비가 없어요.</p>';
  h += '<h3>1. 강화를 줄 장비</h3>' + src.map(g => `<div class="row"><div class="tx"><b>${esc(gearName(g))}</b></div><button type="button" class="${transA === g.uid ? '' : 'alt'}" data-a="${act('ta', v => { transA = +v; })}" data-v="${g.uid}">${transA === g.uid ? '골랐음' : '고르기'}</button></div>`).join('');
  const a = src.find(g => g.uid === transA);
  if (a) {
    const dst = allGear().filter(g => g.slot === a.slot && g.uid !== a.uid && g.plus < a.plus);
    h += '<h3>2. 받을 장비</h3>' + (dst.length ? dst.map(g => `<div class="row"><div class="tx"><b>${esc(gearName(g))}</b><small>별조각 ${g.lv * 10}</small></div><button type="button" ${S.star >= g.lv * 10 ? '' : 'disabled'} data-a="${act('tb', v => transfer(transA, +v))}" data-v="${g.uid}">옮기기</button></div>`).join('') : '<p class="muted">같은 부위의 다른 장비가 없어요.</p>');
  }
  return h;
}
function transfer(ua, ub) {
  const a = allGear().find(g => g.uid === ua), b = allGear().find(g => g.uid === ub); if (!a || !b || S.star < b.lv * 10) return;
  S.star -= b.lv * 10; b.plus = a.plus;
  if (S.gear[a.slot] === a) { delete S.gear[a.slot]; } else S.gearBag = S.gearBag.filter(g => g !== a);
  transA = null; refreshStats(true); toast(`${b.name}이(가) +${b.plus}가 되었어요`); saveSoon();
}

/* ---------- 사당(세아) ---------- */
function openShrine() { openDrawer('shrine', '바람 사당', [{ id: 'j', n: '전직', render: renderShrine }]); }
function renderShrine() {
  let h = `<p>지금 직업: <b>${JOBS[S.job].n}</b></p><p class="muted">Lv5부터, 바람을 풀어 준 직업을 고를 수 있어요. 언제든 무료로 바꿀 수 있고 스킬 단계는 직업마다 따로 남아요.</p>`;
  for (const j of ['gardener', 'guard', 'archer']) {
    const J = JOBS[j], un = jobUnlocked(j), wn = REGIONS.find(r => r.wind === J.wind);
    h += `<div class="row"><div class="tx"><b style="color:${J.col}">${J.n}</b><small>${J.desc} · 무기 ${WEAPONS[J.weapon].n}<br>${J.passive}${un ? '' : `<br>${wn.n}의 바람을 풀면 열려요`}</small></div><button type="button" ${un && S.lv >= 5 && S.job !== j ? '' : 'disabled'} data-a="${act('job', v => { setJob(v); toast(`${JOBS[v].n}이(가) 되었어요!`, 'big'); })}" data-v="${j}">${S.job === j ? '지금 직업' : S.lv < 5 ? 'Lv5부터' : '전직'}</button></div>`;
  }
  return h;
}

/* ---------- 씨앗 고르기 ---------- */
function openSeedPicker(i) {
  openDrawer('seed', '무엇을 심을까요?', [{ id: 's', n: '씨앗', render: () => {
    const ids = Object.keys(S.inv).filter(k => ITEMS[k].k === 'seed');
    if (!ids.length) return '<p>씨앗이 없어요. 핀의 상점에서 살 수 있어요.</p>';
    return ids.map(k => `<div class="row"><div class="ic">${img(k)}</div><div class="tx"><b>${ITEMS[k].n}</b><small>${S.inv[k]}개 · ${itemDesc(k)}</small></div><button type="button" data-a="${act('pl', v => { if (plant(i, v)) closeDrawer(); })}" data-v="${k}">심기</button></div>`).join('');
  } }]);
}
