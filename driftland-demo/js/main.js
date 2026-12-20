'use strict';
/* 장면 전환, 반복 루프, 시작 */
let scene = null;
function setScene(s) {
  scene = s; actHeld = false; pendingAct = null;
  if (s.enter) s.enter();
  for (const b of document.querySelectorAll('#touch .tb')) b.dataset.sig = '';
  updHud();
}
$('bMenu').addEventListener('click', () => { if (!uiBlocking()) openMenu(); });
$('bBag').addEventListener('click', () => { if (!uiBlocking()) openBag(); });
$('hudTC').addEventListener('click', () => { if (!uiBlocking()) { openMenu(); drawerTab = 'q'; renderDrawer(true); } });
$('mini').addEventListener('click', () => { if (!uiBlocking()) openMap(); });

let last = performance.now(), hudT = 0, err = null;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000;
  try {
    if (!uiBlocking()) scene.update(dt);
    scene.draw(t);
    hudT -= dt; if (hudT <= 0) { hudT = .1; updHud(); if (scene.mini) scene.mini($('mini')); }
    if (saveT > 0) { saveT -= dt; if (saveT <= 0) save(); }
  } catch (e) { if (!err) { err = e; console.error(e); } }
  requestAnimationFrame(frame);
}
function intro() {
  if (S.intro) { if (S.mig === 1) { S.mig = 2; sayLines([['mongsil', '옛 섬의 짐을 새 섬으로 옮겨 왔어요! 가구는 가방에 있어요. 밭에 있던 작물은 다 자랐으면 거둬 두었고, 덜 자랐으면 씨앗으로 돌려놨어요.']]); } return; }
  S.intro = 1;
  sayLines([
    ['mongsil', '일어났어요? 큰일이에요, 섬이 또 가라앉고 있어요!'],
    ['mongsil', '바람이 멈춰서 그래요. 오르 박사님이 연구소에 계세요. 머리 위 노란 ! 표시를 따라가요.'],
    ['mongsil', touchMode ? '왼쪽을 눌러 끌면 걷고, 오른쪽 큰 버튼으로 말을 걸어요.' : 'WASD나 방향키로 걷고, Space로 말을 걸어요.'],
  ]);
  saveSoon();
}
function start() {
  fit(); setupTouch(); loadGame(); buildLand(); refreshStats(false);
  setScene(HOME);
  if (!touchMode) { $('keysHelp').innerHTML = '이동 WASD · 행동 Space · 스킬 J K L ; · 빠른 칸 Q R · 구르기 Shift · 가방 I · 장비 C · 스킬 T · 지도 M · 메뉴 Esc'; setTimeout(() => { $('keysHelp').hidden = true; }, 25000); }
  intro();
  requestAnimationFrame(frame);
  addEventListener('visibilitychange', () => { if (document.hidden) save(); else last = performance.now(); });
  addEventListener('pagehide', save);
}

/* 시험용 창 객체 */
window.DL = {
  get S() { return S; }, get E() { return E; }, get K() { return K; }, get scene() { return scene && scene.name; }, get err() { return err; },
  home() { setScene(HOME); }, exped(r = 0, depth = 1) { E = { region: r, depth, bag: {}, star: 0, gear: [], exp: 0, kills: 0 }; buildDepth(); setScene(EXP); },
  cup(diff = 'easy') { startCup(diff); }, give(k, n = 1) { addItem(k, n); }, lv(n) { S.lv = n; S.exp = 0; learnSkills(); refreshStats(false); },
  skip(sec) { for (const p of S.plots) p.t -= sec * 1000; growPlots(); }, target() { return homeTarget && { kind: homeTarget.kind, id: homeTarget.id, i: homeTarget.i }; },
  player() { return HP_; }, genMap, comboFor, migrateV1, actionInfo() { return scene.actionInfo && scene.actionInfo(); },
  step(sec) { for (let i = 0; i < sec * 20; i++) if (!uiBlocking()) scene.update(.05); },
  ui() { return { drawer: !$('drawer').hidden, kind: drawerKind, dlg: !$('dlg').hidden }; },
};
start();
