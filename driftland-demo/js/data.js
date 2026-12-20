'use strict';
/* 게임 데이터. 수치는 설계안 v2를 따른다. */

/* ---------- 물건 ---------- */
// k: 종류(mat 재료, crop 작물, seed 씨앗, food 요리, use 쓰는 물건, furn 가구, key 귀한 것)
// ic: [모양, 색1, 색2]
const ITEMS = {
  wood: { n: '나무', k: 'mat', p: 2, ic: ['log', '#a86d3c', '#e6b77d'] },
  stone: { n: '돌', k: 'mat', p: 2, ic: ['rock', '#8f99a3', '#b7c0c8'] },
  fluff: { n: '솜털', k: 'mat', p: 4, ic: ['puff', '#ffffff', '#d6e9ff'] },
  ore: { n: '강화석', k: 'mat', p: 8, ic: ['gem', '#7a8bd6', '#c9d3ff'] },
  ash: { n: '잿가루', k: 'mat', p: 3, ic: ['puff', '#8a8580', '#b9b4ae'] },
  petal: { n: '꽃잎', k: 'mat', p: 5, ic: ['leaf', '#ff8fb1', '#ffd1e0'] },
  vine: { n: '질긴 덩굴', k: 'mat', p: 6, ic: ['leaf', '#4f9d5a', '#8fda78'] },
  frost: { n: '서리 결정', k: 'mat', p: 8, ic: ['gem', '#8fd8ff', '#e8fbff'] },
  scale: { n: '얼음 비늘', k: 'mat', p: 9, ic: ['leaf', '#9ec9e8', '#e8f6ff'] },
  coral: { n: '노을 산호', k: 'mat', p: 11, ic: ['gem', '#ff8a5c', '#ffd0b0'] },
  oil: { n: '등불 기름', k: 'mat', p: 12, ic: ['drop', '#ffb347', '#fff0b0'] },
  ember: { n: '꺼진 불씨', k: 'key', p: 30, ic: ['gem', '#c9502a', '#ffb070'] },
  wFlower: { n: '꽃바람 조각', k: 'key', p: 0, ic: ['shard', '#ff8fb1', '#fff'] },
  wFrost: { n: '서리바람 조각', k: 'key', p: 0, ic: ['shard', '#8fd8ff', '#fff'] },
  wSunset: { n: '노을바람 조각', k: 'key', p: 0, ic: ['shard', '#ff9a4a', '#fff'] },
  // 작물
  wheat: { n: '구름밀', k: 'crop', p: 3, ic: ['grain', '#f2d27a', '#c9a13b'] },
  berry: { n: '별딸기', k: 'crop', p: 4, ic: ['fruit', '#ff5d7a', '#ffe08a'] },
  potato: { n: '솜털감자', k: 'crop', p: 5, ic: ['fruit', '#d9b48a', '#f4e2c8'] },
  radish: { n: '바람무', k: 'crop', p: 10, ic: ['root', '#ffffff', '#7fcf6a'] },
  bean: { n: '이슬콩', k: 'crop', p: 5, ic: ['fruit', '#8fda78', '#d8ffc8'] },
  sunflower: { n: '해바라기', k: 'crop', p: 26, ic: ['flower', '#ffcf3a', '#8a5a37'] },
  cabbage: { n: '서리배추', k: 'crop', p: 20, ic: ['fruit', '#c8f0d8', '#7fcfa0'] },
  pumpkin: { n: '노을호박', k: 'crop', p: 220, ic: ['fruit', '#ff9a3c', '#c9602a'] },
  // 씨앗
  sWheat: { n: '구름밀 씨앗', k: 'seed', p: 1, c: 'wheat', ic: ['seed', '#f2d27a'] },
  sBerry: { n: '별딸기 씨앗', k: 'seed', p: 2, c: 'berry', ic: ['seed', '#ff5d7a'] },
  sPotato: { n: '솜털감자 씨앗', k: 'seed', p: 2, c: 'potato', ic: ['seed', '#d9b48a'] },
  sRadish: { n: '바람무 씨앗', k: 'seed', p: 3, c: 'radish', ic: ['seed', '#ffffff'] },
  sBean: { n: '이슬콩 씨앗', k: 'seed', p: 3, c: 'bean', ic: ['seed', '#8fda78'] },
  sSunflower: { n: '해바라기 씨앗', k: 'seed', p: 5, c: 'sunflower', ic: ['seed', '#ffcf3a'] },
  sCabbage: { n: '서리배추 씨앗', k: 'seed', p: 5, c: 'cabbage', ic: ['seed', '#c8f0d8'] },
  sPumpkin: { n: '노을호박 씨앗', k: 'seed', p: 12, c: 'pumpkin', ic: ['seed', '#ff9a3c'] },
  // 요리(조리대). heal: 최대 HP 비율, mana: 숨 비율, buff
  bread: { n: '구름빵', k: 'food', p: 9, heal: .3, ic: ['dish', '#f2d27a', '#c98a3c'] },
  jamtoast: { n: '잼 토스트', k: 'food', p: 16, heal: .5, ic: ['dish', '#ff8a9a', '#f2d27a'] },
  soup: { n: '감자 수프', k: 'food', p: 14, heal: .25, mana: .5, ic: ['bowl', '#f4e2c8', '#d9b48a'] },
  pickle: { n: '무 절임', k: 'food', p: 26, buff: { atk: .1, t: 90 }, ic: ['bowl', '#ffffff', '#8fda78'] },
  tofu: { n: '이슬 두부', k: 'food', p: 22, heal: .35, buff: { def: .1, t: 60 }, ic: ['dish', '#ffffff', '#d8ffc8'] },
  kimchi: { n: '서리 김치', k: 'food', p: 52, buff: { def: .2, t: 90 }, ic: ['bowl', '#ff7a59', '#c8f0d8'] },
  porridge: { n: '호박죽', k: 'food', p: 240, heal: 1, mana: 1, ic: ['bowl', '#ffb347', '#ff9a3c'] },
  seedcake: { n: '씨앗 과자', k: 'food', p: 34, mana: .4, ic: ['dish', '#e6b77d', '#ffcf3a'] },
  // 조합 요리
  stew: { n: '든든 스튜', k: 'food', p: 30, heal: .6, mana: .5, ic: ['bowl', '#c98a3c', '#f4e2c8'] },
  picnic: { n: '소풍 도시락', k: 'food', p: 34, heal: 1, buff: { atk: .1, t: 120 }, ic: ['box', '#ff6b4a', '#f2d27a'] },
  hotpot: { n: '서리 전골', k: 'food', p: 90, heal: .5, buff: { def: .25, t: 120 }, ic: ['bowl', '#ff5d5d', '#c8f0d8'] },
  pie: { n: '수확 파이', k: 'food', p: 300, heal: 1, mana: 1, buff: { atk: .15, t: 120 }, ic: ['dish', '#ff9a3c', '#c98a3c'] },
  // 쓰는 물건(작업대)
  salve: { n: '꽃잎 연고', k: 'use', p: 12, heal: .4, ic: ['bottle', '#ff8fb1', '#fff'] },
  bigsalve: { n: '꽃잎 회복약', k: 'use', p: 40, heal: 1, ic: ['bottle', '#ff5d8a', '#ffd1e0'] },
  firework: { n: '불꽃 폭죽', k: 'use', p: 10, throw: { mult: 2, r: 90 }, ic: ['rocket', '#ff6b4a', '#ffcf3a'] },
  icebottle: { n: '얼음 병', k: 'use', p: 14, throw: { mult: 1, r: 90, slow: 3 }, ic: ['bottle', '#8fd8ff', '#fff'] },
  frostcracker: { n: '서리 폭죽', k: 'use', p: 40, throw: { mult: 2.5, r: 110, slow: 3 }, ic: ['rocket', '#8fd8ff', '#ffffff'] },
  // 가구(작업대·조합대). sl: 놓을 때 씨앗빛
  chair: { n: '나무 의자', k: 'furn', p: 6, sl: 12, ic: ['furn', '#b07a45'] },
  brazier: { n: '돌 화로', k: 'furn', p: 6, sl: 12, ic: ['furn', '#8f99a3'] },
  fence: { n: '나무 울타리', k: 'furn', p: 3, sl: 4, ic: ['furn', '#c98a5c'] },
  cushion: { n: '구름 쿠션', k: 'furn', p: 10, sl: 14, ic: ['furn', '#ffffff'] },
  lantern: { n: '잿불 등', k: 'furn', p: 12, sl: 16, ic: ['furn', '#ffb347'] },
  flowerpot: { n: '꽃 화분', k: 'furn', p: 14, sl: 18, ic: ['furn', '#ff8fb1'] },
  vinearch: { n: '덩굴 아치', k: 'furn', p: 20, sl: 24, ic: ['furn', '#4f9d5a'] },
  icelamp: { n: '얼음 등', k: 'furn', p: 24, sl: 28, ic: ['furn', '#8fd8ff'] },
  shellbench: { n: '산호 벤치', k: 'furn', p: 30, sl: 32, ic: ['furn', '#ff8a5c'] },
  sofa: { n: '구름 소파', k: 'furn', p: 30, sl: 45, ic: ['furn', '#d9ecff'] },
  hearth: { n: '잿불 난로', k: 'furn', p: 36, sl: 50, ic: ['furn', '#c9502a'] },
  gardengate: { n: '꽃 정원문', k: 'furn', p: 50, sl: 65, ic: ['furn', '#ff8fb1'] },
  frostfire: { n: '서리불 등', k: 'furn', p: 46, sl: 60, ic: ['furn', '#8fd8ff'] },
  beachsofa: { n: '노을 해변 소파', k: 'furn', p: 60, sl: 75, ic: ['furn', '#ff9a4a'] },
  swing: { n: '나무 그네', k: 'furn', p: 26, sl: 40, ic: ['furn', '#c98a5c'] },
  glowpot: { n: '반딧불 화분', k: 'furn', p: 40, sl: 55, ic: ['furn', '#d8ff6a'] },
  sparkler: { n: '별불꽃 장식', k: 'furn', p: 34, sl: 50, ic: ['furn', '#ffcf3a'] },
  tidelamp: { n: '물결 등대', k: 'furn', p: 80, sl: 95, ic: ['furn', '#7cc8f2'] },
  dreampillow: { n: '꿈 베개', k: 'furn', p: 30, sl: 45, ic: ['furn', '#c3a6ff'] },
};
const FURN_IDS = Object.keys(ITEMS).filter(k => ITEMS[k].k === 'furn');

/* ---------- 작물 ---------- */
// step: 단계당 초(물 준 경우), y: 수확량, wind: 풀어야 하는 바람, big: 2×2, dry: 물 없이도 정상 속도
const CROPS = {
  wheat: { seed: 'sWheat', step: 30, y: 2, col: '#f2d27a' },
  berry: { seed: 'sBerry', step: 45, y: 3, col: '#ff5d7a' },
  potato: { seed: 'sPotato', step: 60, y: 3, col: '#d9b48a', island: 2 },
  radish: { seed: 'sRadish', step: 90, y: 2, col: '#ffffff', island: 2 },
  bean: { seed: 'sBean', step: 60, y: 4, col: '#8fda78', wind: 'flower', neighbor: .1 },
  sunflower: { seed: 'sSunflower', step: 120, y: 1, col: '#ffcf3a', wind: 'flower', seedBack: [1, 2] },
  cabbage: { seed: 'sCabbage', step: 120, y: 2, col: '#c8f0d8', wind: 'frost', dry: true },
  pumpkin: { seed: 'sPumpkin', step: 180, y: 1, col: '#ff9a3c', wind: 'sunset', big: true },
};
const PLOT_COLS = 6;
const PLOTS_BY_ISLAND = lv => lv >= 9 ? 36 : lv >= 6 ? 24 : lv >= 2 ? 12 : 6;

/* ---------- 제작 ---------- */
// st: 제작대(bench 작업대, kitchen 조리대, smith 대장간)
const RECIPES = [
  { id: 'stick', st: 'bench', out: 'gear:stick', need: { wood: 3 }, fee: 0, n: '나뭇가지 막대' },
  { id: 'fence', st: 'bench', out: 'fence', need: { wood: 2 }, fee: 0 },
  { id: 'chair', st: 'bench', out: 'chair', need: { wood: 4 }, fee: 5 },
  { id: 'brazier', st: 'bench', out: 'brazier', need: { stone: 4 }, fee: 5 },
  { id: 'cushion', st: 'bench', out: 'cushion', need: { fluff: 3 }, fee: 5 },
  { id: 'lantern', st: 'bench', out: 'lantern', need: { ash: 3, stone: 2 }, fee: 10 },
  { id: 'flowerpot', st: 'bench', out: 'flowerpot', need: { petal: 3, stone: 1 }, fee: 10, wind: 'flower' },
  { id: 'vinearch', st: 'bench', out: 'vinearch', need: { vine: 3, wood: 3 }, fee: 15, wind: 'flower' },
  { id: 'icelamp', st: 'bench', out: 'icelamp', need: { frost: 3, stone: 2 }, fee: 20, wind: 'frost' },
  { id: 'shellbench', st: 'bench', out: 'shellbench', need: { coral: 3, wood: 2 }, fee: 25, wind: 'sunset' },
  { id: 'salve', st: 'bench', out: 'salve', need: { petal: 2, fluff: 1 }, fee: 0 },
  { id: 'firework', st: 'bench', out: 'firework', need: { ash: 2, fluff: 1 }, fee: 0 },
  { id: 'icebottle', st: 'bench', out: 'icebottle', need: { frost: 2 }, fee: 0 },
  { id: 'bread', st: 'kitchen', out: 'bread', need: { wheat: 2 }, fee: 0 },
  { id: 'jamtoast', st: 'kitchen', out: 'jamtoast', need: { wheat: 1, berry: 2 }, fee: 0 },
  { id: 'soup', st: 'kitchen', out: 'soup', need: { potato: 2 }, fee: 0 },
  { id: 'pickle', st: 'kitchen', out: 'pickle', need: { radish: 2 }, fee: 0 },
  { id: 'tofu', st: 'kitchen', out: 'tofu', need: { bean: 3 }, fee: 0 },
  { id: 'seedcake', st: 'kitchen', out: 'seedcake', need: { sunflower: 1, wheat: 1 }, fee: 0 },
  { id: 'kimchi', st: 'kitchen', out: 'kimchi', need: { cabbage: 2, radish: 1 }, fee: 0 },
  { id: 'porridge', st: 'kitchen', out: 'porridge', need: { pumpkin: 1, wheat: 1 }, fee: 0 },
];
const RID = Object.fromEntries(RECIPES.map(r => [r.id, r]));

/* 조합대: 만든 것 두 개를 합친다(순서 상관없음) */
const COMBOS = [
  { a: 'chair', b: 'cushion', out: 'sofa' },
  { a: 'brazier', b: 'lantern', out: 'hearth' },
  { a: 'flowerpot', b: 'vinearch', out: 'gardengate' },
  { a: 'icelamp', b: 'brazier', out: 'frostfire' },
  { a: 'shellbench', b: 'cushion', out: 'beachsofa' },
  { a: 'chair', b: 'fence', out: 'swing' },
  { a: 'lantern', b: 'flowerpot', out: 'glowpot' },
  { a: 'firework', b: 'lantern', out: 'sparkler' },
  { a: 'icelamp', b: 'shellbench', out: 'tidelamp' },
  { a: 'cushion', b: 'salve', out: 'dreampillow' },
  { a: 'bread', b: 'jamtoast', out: 'picnic' },
  { a: 'soup', b: 'bread', out: 'stew' },
  { a: 'kimchi', b: 'tofu', out: 'hotpot' },
  { a: 'porridge', b: 'seedcake', out: 'pie' },
  { a: 'firework', b: 'icebottle', out: 'frostcracker' },
  { a: 'salve', b: 'jamtoast', out: 'bigsalve' },
];
function comboFor(a, b) { return COMBOS.find(c => (c.a === a && c.b === b) || (c.a === b && c.b === a)); }

/* ---------- 장비 ---------- */
const SLOTS = [
  { id: 'weapon', n: '무기' }, { id: 'off', n: '보조' }, { id: 'head', n: '머리' }, { id: 'body', n: '몸' },
  { id: 'feet', n: '신발' }, { id: 'neck', n: '목걸이' }, { id: 'ring', n: '반지' },
];
const RARITY = [
  { n: '흔함', m: 1, c: '#8a94a0' }, { n: '좋음', m: 1.15, c: '#2f8a4a' }, { n: '드묾', m: 1.3, c: '#2a76c9' }, { n: '영웅', m: 1.5, c: '#9a4ad6' },
];
// 무기 종류: 기본 공격 방식
const WEAPONS = {
  stick: { n: '막대', iv: .6, range: 56, arc: 1.4, melee: true, job: null },
  vine: { n: '덩굴채', iv: .65, range: 72, arc: 1.6, melee: true, job: 'gardener' },
  shield: { n: '방패채', iv: .6, range: 56, arc: 1.5, melee: true, job: 'guard', def: .5 },
  bow: { n: '활', iv: .75, range: 420, melee: false, job: 'archer' },
};
// 지역별 장비 이름 [무기 막대, 덩굴, 방패, 활, 보조, 머리, 몸, 신발, 목걸이, 반지]
const GEAR_NAMES = [
  { stick: '나뭇가지 막대', vine: '마른 덩굴채', shield: '판자 방패채', bow: '잿나무 활', off: '헝겊 주머니', head: '솜 두건', body: '헌 바람옷', feet: '짚신', neck: '조약돌 목걸이', ring: '잿돌 반지' },
  { stick: '들판 막대', vine: '꽃줄기 덩굴채', shield: '나무 방패채', bow: '들판 활', off: '씨앗 화살통', head: '꽃잎 모자', body: '풀잎 조끼', feet: '이슬 장화', neck: '씨앗 팔찌', ring: '꽃 반지' },
  { stick: '얼음 막대', vine: '서리 덩굴채', shield: '빙판 방패채', bow: '얼음 활', off: '눈솜 화살통', head: '털 귀마개', body: '눈솜 외투', feet: '얼음 징신', neck: '종소리 목걸이', ring: '종소리 반지' },
  { stick: '산호 막대', vine: '노을 덩굴채', shield: '닻 방패채', bow: '등대 활', off: '노을 화살통', head: '선장 모자', body: '노을 망토', feet: '갑판 신', neck: '등대 구슬', ring: '산호 반지' },
];
const REGION_GEAR_LV = [1, 5, 10, 15];
// 부위별 기본값: atk 위력, def 방어, hp
function gearStats(slot, type, lv, rar, plus) {
  const m = RARITY[rar].m * (1 + .08 * (plus || 0)), s = {};
  if (slot === 'weapon') { s.atk = Math.round((2 + 1.2 * lv) * m); if (type === 'shield') s.def = Math.round((1 + .2 * lv) * m); }
  if (slot === 'off') s.atk = Math.round((1 + .3 * lv) * m);
  if (slot === 'head') s.def = Math.round((1 + .3 * lv) * m);
  if (slot === 'body') s.def = Math.round((1 + .5 * lv) * m);
  if (slot === 'feet') { s.def = Math.round((1 + .3 * lv) * m); s.spd = Math.round(3 * m); }
  if (slot === 'neck') s.hp = Math.round((4 + 3 * lv) * m);
  if (slot === 'ring') s.atk = Math.round((1 + .4 * lv) * m);
  return s;
}
// 대장간 제작: 지역 재료
const SMITH_MATS = [{ wood: 3, stone: 2 }, { vine: 3, petal: 2, wood: 2 }, { frost: 3, scale: 2, stone: 2 }, { coral: 3, oil: 2, wood: 2 }];
const SMITH_FEE = [10, 40, 90, 150];
const ENHANCE_COST = k => k * k * 10; // +k 단계로 올리는 별조각
const ENHANCE_ORE = k => k;            // 강화석

/* ---------- 외형(능력치 없음) ---------- */
const COSMETICS = [
  { id: 'flower', n: '꽃 모자', tok: 2 }, { id: 'cloud', n: '구름 모자', tok: 3 }, { id: 'crown', n: '바람 왕관', tok: 6 },
  { id: 'mushroom', n: '버섯 모자', tok: 2 }, { id: 'ribbon', n: '리본', tok: 2 }, { id: 'cat', n: '고양이 귀', tok: 3 },
  { id: 'straw', n: '밀짚모자', tok: 3 }, { id: 'starband', n: '별 머리띠', tok: 4 },
];

/* ---------- 레벨·능력치 ---------- */
const MAX_LV = 19; // 첫 출시 상한
const expNeed = L => Math.round(40 * Math.pow(L, 1.6) + 60);
const baseStats = L => ({ hp: 92 + 8 * L, mp: 19 + L, atk: 7 + 2 * L, def: 2 + L });

/* ---------- 직업과 스킬 ---------- */
// kind: 'cone' 부채꼴, 'circle' 주변 원, 'dash' 돌진, 'proj' 투사체, 'heal', 'guard', 'zone' 지점 장판, 'leap' 뒤로 뛰며 쏘기
const JOBS = {
  none: { n: '견습 바람지기', col: '#ff7a59', weapon: 'stick', passive: '아직 직업이 없어요. 세아에게 전직할 수 있어요.' },
  gardener: { n: '정원지기', col: '#5fb052', weapon: 'vine', wind: 'flower', passive: '꽃바람: 잿것을 달랠 때마다 HP 3% 회복', desc: '덩굴로 묶고 꽃가루로 버티는 근접 직업' },
  guard: { n: '방패지기', col: '#5fa8d6', weapon: 'shield', wind: 'frost', passive: '서리막: 받는 피해 10% 감소', desc: '밀어내고 막아내는 단단한 근접 직업' },
  archer: { n: '노을사수', col: '#ff9a4a', weapon: 'bow', wind: 'sunset', passive: '노을빛: 200px 넘게 떨어진 적에게 피해 +20%', desc: '멀리서 쏘고 얽매는 원거리 직업' },
};
const SKILLS = {
  whirl: { job: 'none', lv: 1, n: '회오리 베기', kind: 'circle', r: 90, mult: 1.5, mp: 4, cd: 4, kb: 300, col: '#ffffff' },
  pebble: { job: 'none', lv: 3, n: '돌 던지기', kind: 'proj', mult: 1.3, mp: 3, cd: 3, speed: 520, range: 360, col: '#8f99a3' },
  lash: { job: 'gardener', lv: 5, n: '덩굴 채찍', kind: 'cone', r: 160, arc: 1.2, mult: 1.6, mp: 4, cd: 4, root: 1.5, col: '#4f9d5a' },
  pollen: { job: 'gardener', lv: 10, n: '꽃가루 쉼', kind: 'heal', heal: .25, r: 150, sleep: 1, mp: 8, cd: 12, col: '#ffd54a' },
  thorns: { job: 'gardener', lv: 13, n: '가시 울타리', kind: 'aura', r: 120, mult: 1.2, dur: 4, tick: 1, mp: 10, cd: 14, col: '#3f8a4a' },
  bloom: { job: 'gardener', lv: 16, n: '만개', kind: 'circle', r: 220, mult: 3, mp: 16, cd: 22, root: 3, col: '#ff8fb1' },
  bash: { job: 'guard', lv: 5, n: '방패 밀치기', kind: 'dash', dist: 120, mult: 1.4, mp: 4, cd: 4, kb: 620, col: '#9fd8ff' },
  wall: { job: 'guard', lv: 10, n: '얼음벽', kind: 'guard', red: .6, dur: 3, mp: 8, cd: 14, col: '#bfe8ff' },
  slam: { job: 'guard', lv: 13, n: '서리 내려찍기', kind: 'circle', r: 140, mult: 2, slow: 3, mp: 10, cd: 10, kb: 200, col: '#8fd8ff' },
  glacier: { job: 'guard', lv: 16, n: '빙하 돌격', kind: 'dash', dist: 300, mult: 3, mp: 16, cd: 20, kb: 700, pierce: true, col: '#e8fbff' },
  triple: { job: 'archer', lv: 5, n: '세 갈래 화살', kind: 'proj', count: 3, spread: .28, mult: 1.2, mp: 4, cd: 3.5, speed: 700, range: 440, col: '#ffb347' },
  snare: { job: 'archer', lv: 10, n: '덫 화살', kind: 'proj', mult: 1, mp: 8, cd: 10, speed: 600, range: 420, burst: 90, root: 3, col: '#c98a3c' },
  leapshot: { job: 'archer', lv: 13, n: '뒤로 뛰며 쏘기', kind: 'leap', mult: 2, mp: 6, cd: 6, speed: 760, range: 460, col: '#ff7a59' },
  sunrain: { job: 'archer', lv: 16, n: '노을비', kind: 'zone', r: 180, mult: .8, dur: 4, tick: .5, mp: 16, cd: 20, col: '#ff9a4a' },
};
const skillsOf = job => Object.keys(SKILLS).filter(k => SKILLS[k].job === job);
const SKILL_MAX = 5;
const rankReq = (sk, r) => SKILLS[sk].lv + (r - 1) * 2; // r단계에 필요한 레벨
const rankMult = r => 1 + .12 * (r - 1);

/* ---------- 지역·몬스터 ---------- */
const REGIONS = [
  { id: 0, n: '잿안개 여울', wind: null, lv: [1, 4], floor: '#a9b3a0', floor2: '#98a290', wall: '#6d6a66', void: '#c9d3dc', sky: ['#9aa7b4', '#d6dde3'], mats: ['wood', 'stone', 'ash', 'fluff'], boss: 'toad',
    mon: { slime: '잿방울', small: '잿먼지', tough: '숯돌이', charger: '재멧돼지', shooter: '연기두꺼비' }, monCol: '#8a8580' },
  { id: 1, n: '보풀 들판', wind: 'flower', lv: [4, 9], floor: '#9fdc7a', floor2: '#8fcf6a', wall: '#5f9a4a', void: '#cfefff', sky: ['#8fd8ff', '#fff3c9'], mats: ['wood', 'petal', 'vine', 'fluff'], boss: 'tree',
    mon: { slime: '보풀방울', small: '꽃가루벌레', tough: '그루터기', charger: '들쥐 돌격대', shooter: '씨앗총꽃' }, monCol: '#c98ad6' },
  { id: 2, n: '얼음종 고원', wind: 'frost', lv: [9, 14], floor: '#e3f2fb', floor2: '#d3e7f5', wall: '#8fb4cc', void: '#a8c8e0', sky: ['#a8d8f0', '#f0fbff'], mats: ['stone', 'frost', 'scale', 'fluff'], boss: 'whale',
    mon: { slime: '서리방울', small: '눈송이', tough: '얼음곰', charger: '썰매토끼', shooter: '고드름꽃' }, monCol: '#6aa8d6' },
  { id: 3, n: '노을포구', wind: 'sunset', lv: [14, 19], floor: '#f2d2a8', floor2: '#e8c496', wall: '#a8744a', void: '#ffb98a', sky: ['#ff9a6a', '#ffe0b0'], mats: ['wood', 'coral', 'oil', 'stone'], boss: 'lamp',
    mon: { slime: '노을방울', small: '게딱지', tough: '닻게', charger: '갈매기 돌격', shooter: '등불해파리' }, monCol: '#d65a5a' },
];
// 몬스터 종류: hp 배율, 속도, 반지름, 행동
const MON_TYPES = {
  slime: { hp: 1, spd: 70, r: 16, exp: 1, ai: 'chase' },
  small: { hp: .6, spd: 90, r: 11, exp: .6, ai: 'swarm' },
  tough: { hp: 1.8, spd: 50, r: 22, exp: 1.8, ai: 'slam', mass: 2.5 },
  charger: { hp: 1, spd: 70, r: 16, exp: 1.2, ai: 'charge' },
  shooter: { hp: .9, spd: 60, r: 15, exp: 1.2, ai: 'shoot' },
};
const monStats = (L, type) => ({ hp: Math.round(30 * (1 + .18 * (L - 1)) * type), atk: 6 + 2.2 * L, def: 2 + L });
const monExp = L => Math.round(6 + 3 * L);
const DEPTH_TIME = [210, 210, 270];
const DEPTH_CHUNKS = [6, 7, 8];
const BOSSES = {
  toad: { n: "잿불 두꺼비 '꺼진숨'", lv: 4, mult: 25, atkMul: 1.4, col: '#7a6a60', r: 44, pats: ['slam', 'fan', 'summon'], drop: { ember: 1, ash: 6, ore: 2 } },
  tree: { n: '덩굴 묶인 오래나무', lv: 9, mult: 40, atkMul: 1.7, col: '#7a5a3a', r: 52, pats: ['vines', 'rain', 'summon', 'slam'], drop: { wFlower: 1, vine: 6, petal: 6, ore: 4 }, stay: true },
  whale: { n: "빙하고래 '하얀울음'", lv: 14, mult: 50, col: '#bfe0f5', r: 54, pats: ['charge', 'ring', 'rain', 'fan'], drop: { wFrost: 1, frost: 6, scale: 6, ore: 6 } },
  lamp: { n: "등대 그림자 '노을등'", lv: 19, mult: 55, col: '#5a3a5a', r: 46, pats: ['beam', 'fan', 'charge', 'rain'], drop: { wSunset: 1, coral: 6, oil: 6, ore: 8 } },
};
// 덩어리 속 무늬(가운데 6×6). '#' 벽, '~' 구름 틈(낭떠러지), 'm' 몬스터 자리, 'c' 채집물, '.' 바닥
const CHUNK_TEMPLATES = [
  ['......', '.m..c.', '......', '..##..', '.m....', '....c.'],
  ['..~~..', '.m~~m.', '......', '......', '.c..m.', '......'],
  ['......', '.#..#.', '..m...', '...m..', '.#..#.', '..c...'],
  ['c.....', '......', '..mm..', '......', '~~..~~', '.....c'],
  ['......', '.~..~.', '..c...', '...m..', '.~..~.', 'm.....'],
  ['..c...', '.####.', '......', '.m..m.', '......', '...c..'],
  ['......', '..m...', '.~~~..', '......', '...m.c', '......'],
  ['.c....', '....m.', '.#....', '....#.', '.m....', '....c.'],
];

/* ---------- 바람컵 ---------- */
const CUP_GAMES = [
  { id: 'tiles', n: '떨어지는 구름판', d: '밟은 구름판은 잠시 뒤 떨어져요. 끝까지 남으면 이겨요.' },
  { id: 'mill', n: '바람개비 피하기', d: '돌아가는 바람개비 날개를 피하세요. 세 번 맞으면 탈락.' },
  { id: 'stars', n: '별 줍기 소동', d: '별을 가장 많이 주우면 이겨요. 밀치면 상대가 별을 떨어뜨려요.' },
  { id: 'sumo', n: '구름 씨름', d: '줄어드는 구름 위에서 서로 밀어내요. 끝까지 남으면 이겨요.' },
];
const CUP_DIFF = {
  easy: { n: '산들', s: [.25, .5], react: .45, err: 40, mistake: .12, look: .3, fall: 1.0 },
  normal: { n: '보통', s: [.45, .7], react: .32, err: 26, mistake: .07, look: .45, fall: .8 },
};
const CUP_POINTS = [10, 7, 5, 4, 3, 2, 1, 0];
const BOTS = [['몽글', '#7ec8e3'], ['파닥', '#ffd166'], ['콩떡', '#b8e07a'], ['솜솜', '#f4a6c6'], ['뽀짝', '#c3a6ff'], ['둥실', '#ffa45c'], ['꼬미', '#6fd6c4']];

/* ---------- 섬 ---------- */
const ISLAND_W = 64, ISLAND_H = 40;
const ISLAND_LV = [0, 120, 350, 700, 1200, 1900, 2800, 4000, 5500, 7500];
const ISLAND_PERK = {
  2: '밭이 12칸이 되고 솜털감자·바람무 씨앗이 상점에 들어왔어요', 3: '섬 땅이 넓어졌어요', 4: '원정 제한 시간 +10초',
  5: '섬 땅이 넓어졌어요', 6: '밭이 24칸이 되었어요', 7: '섬 위에 무지개가 떠요', 8: '섬 땅이 넓어졌어요', 9: '밭이 36칸이 되었어요', 10: '최고 레벨!'
};

/* ---------- NPC와 자리 ---------- */
// tx, ty: 타일 좌표(섬 가운데 32,20)
const NPCS = {
  mongsil: { n: '몽실', col: '#ffffff', tx: 31, ty: 15, r: 13, round: true, act: '대화' },
  ore: { n: '오르 박사', col: '#b9c7d6', tx: 39, ty: 14, r: 15, glasses: true, act: '대화' },
  pin: { n: '핀', col: '#ff9a3c', tx: 26, ty: 24, r: 14, ears: true, act: '상점' },
  sea: { n: '세아', col: '#c3a6ff', tx: 32, ty: 9, r: 14, act: '대화' },
  dodam: { n: '도담', col: '#c98a5c', tx: 43, ty: 23, r: 16, act: '대장간' },
  bori: { n: '보리', col: '#a8744a', tx: 37, ty: 26, r: 17, round: true, act: '요리' },
  kkukku: { n: '꾸꾸', col: '#f0f4f8', tx: 28, ty: 18, r: 12, act: '의뢰' },
};
const STATIONS = [
  { id: 'bench', n: '작업대', tx: 36, ty: 18, act: '제작' },
  { id: 'combine', n: '조합대', tx: 41, ty: 16, act: '조합' },
  { id: 'kitchen', n: '조리대', tx: 38, ty: 27, act: '요리' },
  { id: 'anvil', n: '모루', tx: 45, ty: 24, act: '대장간' },
  { id: 'board', n: '의뢰판', tx: 28, ty: 17, act: '의뢰' },
  { id: 'shrine', n: '바람 사당', tx: 32, ty: 7, act: '사당' },
  { id: 'dock', n: '원정 열기구', tx: 46, ty: 19, act: '원정' },
  { id: 'arena', n: '바람컵 경기장', tx: 19, ty: 26, act: '바람컵' },
  { id: 'house', n: '내 집', tx: 32, ty: 13, act: '쉬기' },
];
const FARM = { tx: 20, ty: 16 }; // 밭 왼쪽 위

/* ---------- 이야기(서장~3장) ---------- */
// ev: 'talk:npc', 'plant', 'water', 'harvest', 'craft:id', 'equip', 'boss:r', 'cook', 'combine', 'level:n', 'job', 'island:n', 'enhance', 'cup', 'request', 'sell'
const STORY = [
  { n: '서장 · 잿빛 하늘', steps: [
    { t: '오르 박사와 이야기하기', ev: 'talk:ore', say: [['ore', '오, 깨어났구나! 바람이 멈추니 섬도 가라앉고 있단다.'], ['ore', '먼저 밭부터 살리자. 집 왼쪽 밭에 씨앗을 심어 보렴.']] },
    { t: '밭에 씨앗 3개 심기', ev: 'plant', n: 3 },
    { t: '심은 작물에 물 주기 3번', ev: 'water', n: 3, after: [['mongsil', '물을 한 번만 주면 다 자랄 때까지 촉촉해요! 안 줘도 느리게 자라고요.']] },
    { t: '작업대에서 나뭇가지 막대 만들기', ev: 'craft:stick', after: [['ore', '좋아! 가방에서 막대를 장착하면 잿것을 달랠 수 있단다.']] },
    { t: '막대 장착하기 (가방 → 장비)', ev: 'equip' },
    { t: "열기구로 잿안개 여울에 가서 '꺼진숨' 달래기", ev: 'boss:0', after: [['mongsil', '꺼진숨이 편안해졌어요! 섬이 조금 떠올랐어요.']] },
    { t: '바람 사당의 세아와 이야기하기', ev: 'talk:sea', say: [['sea', '바람이 돌아오는 소리가 들려요. 일곱 바람을 풀면 섬은 다시 하늘을 날 거예요.'], ['sea', '다음은 꽃바람이에요. 보풀 들판의 오래나무가 덩굴에 묶여 있대요.']] },
  ], reward: { star: 100, exp: 80, seedlight: 40 } },
  { n: '1장 · 꽃바람', steps: [
    { t: '보리에게 요리 1번 하기', ev: 'cook', say0: [['bori', '배고프면 못 싸워! 밀 두 개면 구름빵이 된다네.']] },
    { t: '조합대에서 만든 것 두 개 조합하기', ev: 'combine', say0: [['ore', '만든 물건 두 개를 조합대에 올려 보렴. 새 물건이 나올지도 몰라. 의자와 쿠션은 어떨까?']] },
    { t: 'Lv5 되기', ev: 'level:5' },
    { t: '보풀 들판의 덩굴 묶인 오래나무 달래기', ev: 'boss:1', after: [['mongsil', '꽃바람이 풀렸어요! 이슬콩과 해바라기 씨앗을 핀이 팔 거예요.']] },
    { t: '세아에게 전직하기', ev: 'job', say0: [['sea', '바람을 풀면 그 바람의 직업을 고를 수 있어요. 사당에서 언제든 바꿀 수 있어요.']] },
    { t: '섬 레벨 2 만들기 (가구 놓기, 수확)', ev: 'island:2' },
  ], reward: { star: 200, exp: 300, seedlight: 60 } },
  { n: '2장 · 서리바람', steps: [
    { t: '도담에게 장비 강화 1번 하기', ev: 'enhance', say0: [['dodam', '흠, 쇠는 두드릴수록 단단해지지. 강화석을 가져오게.']] },
    { t: '바람컵 1번 참가하기', ev: 'cup' },
    { t: "얼음종 고원의 빙하고래 '하얀울음' 달래기", ev: 'boss:2', after: [['mongsil', '서리바람이 풀렸어요! 서리배추는 물이 없어도 잘 자라요.']] },
    { t: '세아와 이야기하기', ev: 'talk:sea', say: [['sea', '서리바람의 직업, 방패지기도 이제 고를 수 있어요.'], ['sea', '다음은 노을포구예요. 등대에 그림자가 앉았대요.']] },
    { t: '작물 5번 수확하기', ev: 'harvest', n: 5 },
  ], reward: { star: 300, exp: 600, seedlight: 80 } },
  { n: '3장 · 노을바람', steps: [
    { t: '꾸꾸의 의뢰 2개 끝내기', ev: 'request', n: 2, say0: [['kkukku', '꾸꾸! 의뢰판에 오늘 할 일이 붙어 있어!']] },
    { t: "노을포구의 등대 그림자 '노을등' 달래기", ev: 'boss:3', after: [['mongsil', '노을바람까지! 바다 냄새가 나요.']] },
    { t: '세아와 이야기하기', ev: 'talk:sea', say: [['sea', '세 바람이 돌아왔어요. 남은 네 바람(불씨·돌개·새벽·그늘)은 다음 이야기에서 만나요.'], ['sea', '그동안 섬을 가꾸고, 바람컵에서 실력을 겨뤄 보세요!']] },
  ], reward: { star: 500, exp: 1200, seedlight: 120 } },
];
const NPC_LINES = {
  mongsil: ['오늘도 바람 냄새가 좋아요!', '물은 한 번만 주면 돼요.', '원정에서 지치면 가방의 요리를 빠른 칸에 넣어 두세요.', '조합대에서 만든 걸 둘씩 합쳐 보세요!'],
  ore: ['바람이 멈춘 건 잿안개 때문이야.', '조합은 순서가 상관없단다. 둘을 올리기만 하렴.', '섬 레벨이 오르면 땅이 넓어진단다.'],
  sea: ['바람은 부수는 게 아니라 달래는 거예요.', '직업은 사당에서 언제든 바꿀 수 있어요.'],
  kkukku: ['꾸꾸!', '의뢰는 매일 새벽 5시에 바뀌어!'],
};
const REQUEST_POOL = [
  { ev: 'harvest', n: 4, t: '작물 4번 수확' }, { ev: 'soothe', n: 20, t: '잿것 20마리 달래기' }, { ev: 'cook', n: 2, t: '요리 2번 하기' },
  { ev: 'craft', n: 3, t: '작업대에서 3번 만들기' }, { ev: 'cup', n: 1, t: '바람컵 1번 참가' }, { ev: 'depth', n: 2, t: '원정 깊이 2번 넘기' },
  { ev: 'water', n: 6, t: '물 6번 주기' }, { ev: 'sell', n: 5, t: '핀에게 5번 팔기' },
];
