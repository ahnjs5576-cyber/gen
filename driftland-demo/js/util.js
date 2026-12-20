'use strict';
/* 공용 도구: 수학, 난수, 그리기 */
const T = 48;
const FONT = '"Jua","Gowun Dodum",sans-serif';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hyp = Math.hypot;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const irnd = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const TAU = Math.PI * 2;
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function josa(w, a, b) { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); }
function today() { const d = new Date(Date.now() - 5 * 3600e3); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function fmtTime(s) { s = Math.max(0, Math.ceil(s)); const m = Math.floor(s / 60), r = s % 60; return m ? `${m}분${r ? ' ' + r + '초' : ''}` : `${r}초`; }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

/* 캔버스 */
const cv = $('cv'); let cx = cv.getContext('2d');
function withCtx(c, fn) { const o = cx; cx = c; try { fn(); } finally { cx = o; } }
function shade(hex, a) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const t = a < 0 ? 0 : 255, p = Math.abs(a); r = Math.round(r + (t - r) * p); g = Math.round(g + (t - g) * p); b = Math.round(b + (t - b) * p); return `rgb(${r},${g},${b})`; }
function rr(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
function ell(x, y, a, b, rot = 0) { cx.beginPath(); cx.ellipse(x, y, Math.max(0, a), Math.max(0, b), rot, 0, TAU); }
function circ(x, y, r) { cx.beginPath(); cx.arc(x, y, Math.max(0, r), 0, TAU); }
function label(t, x, y, size = 15, col = '#12304a', out = '#ffffff', al = 'center') { cx.font = `${size}px ${FONT}`; cx.textAlign = al; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.lineWidth = Math.max(3, size / 4); cx.strokeStyle = out; cx.strokeText(t, x, y); cx.fillStyle = col; cx.fillText(t, x, y); }
function shadow(x, y, r) { cx.fillStyle = 'rgba(20,40,60,.22)'; ell(x, y, r, r * .32); cx.fill(); }
function star(x, y, r, col) { cx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; cx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } cx.closePath(); cx.fillStyle = col; cx.fill(); }
function drawCloud(x, y, s, col) { cx.fillStyle = col; for (const [a, b, r] of [[-40, 6, 22], [-14, -6, 30], [18, -2, 26], [42, 8, 18], [0, 12, 26]]) { circ(x + a * s, y + b * s, r * s); cx.fill(); } }
function bubble(t, x, y, view) { cx.font = `16px ${FONT}`; const w = cx.measureText(t).width + 22; if (view) x = clamp(x, view.x + w / 2 + 4, view.x + view.w - w / 2 - 4); cx.fillStyle = 'rgba(18,48,74,.9)'; rr(x - w / 2, y - 15, w, 30, 15); cx.fill(); cx.beginPath(); cx.moveTo(x - 6, y + 14); cx.lineTo(x + 6, y + 14); cx.lineTo(x, y + 21); cx.fill(); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(t, x, y + 1); }

/* 동글동글 캐릭터 */
function blob(x, y, r, col, o = {}) {
  const z = o.z || 0; if (!o.noShadow) shadow(x, y + r * .85, r * .95 * (o.sc || 1));
  cx.save(); cx.translate(x, y - z); const sc = o.sc || 1, sq = o.sq || 0; cx.scale(sc * (1 + sq), sc * (1 - sq));
  cx.globalAlpha = o.alpha ?? 1;
  cx.fillStyle = shade(col, -.3); ell(-r * .42, r * .82, r * .3, r * .17); cx.fill(); ell(r * .42, r * .82, r * .3, r * .17); cx.fill();
  cx.save(); circ(0, 0, r); cx.clip(); cx.fillStyle = shade(col, -.2); cx.fillRect(-r, -r, r * 2, r * 2); cx.fillStyle = col; circ(-r * .18, -r * .22, r * .98); cx.fill(); cx.restore();
  if (o.flash) { cx.fillStyle = `rgba(255,255,255,${o.flash})`; circ(0, 0, r); cx.fill(); }
  cx.fillStyle = 'rgba(255,255,255,.55)'; ell(-r * .42, -r * .5, r * .24, r * .13, -.6); cx.fill();
  if (o.ears) { cx.fillStyle = col; for (const s of [-1, 1]) { cx.beginPath(); cx.moveTo(s * r * .25, -r * .85); cx.lineTo(s * r * .75, -r * 1.35); cx.lineTo(s * r * .85, -r * .5); cx.fill(); } }
  if (o.round) { cx.fillStyle = col; for (const s of [-1, 1]) { circ(s * r * .62, -r * .78, r * .3); cx.fill(); } }
  const ex = (o.lx || 0) * r * .18, ey = (o.ly || 0) * r * .14;
  if (o.enemy) {
    const calm = o.calm;
    cx.fillStyle = calm ? '#1d2433' : '#ffb347';
    for (const s of [-1, 1]) { if (calm) { cx.strokeStyle = '#1d2433'; cx.lineWidth = Math.max(1.5, r * .08); cx.beginPath(); cx.arc(s * r * .33 + ex, -r * .05 + ey, r * .12, Math.PI + .3, -.3); cx.stroke(); } else { cx.beginPath(); cx.ellipse(s * r * .33 + ex, -r * .05 + ey, r * .17, r * .09, s * .4, 0, TAU); cx.fill(); } }
    if (o.sleep) label('z', r * .7, -r * .9, Math.max(10, r * .6), '#5a6a9a');
  } else {
    cx.fillStyle = '#1d2433'; for (const s of [-1, 1]) { ell(s * r * .32 + ex, -r * .06 + ey, r * .12, r * .17); cx.fill(); }
    cx.fillStyle = '#ffffff'; for (const s of [-1, 1]) { circ(s * r * .32 + ex - r * .04, -r * .13 + ey, r * .05); cx.fill(); }
    cx.fillStyle = 'rgba(255,120,140,.55)'; for (const s of [-1, 1]) { ell(s * r * .56 + ex, r * .2 + ey, r * .13, r * .08); cx.fill(); }
    cx.strokeStyle = '#1d2433'; cx.lineWidth = Math.max(1.5, r * .09); cx.beginPath(); cx.arc(ex, r * .14 + ey, r * .13, .2, Math.PI - .2); cx.stroke();
  }
  if (o.glasses) { cx.strokeStyle = '#2a2f3a'; cx.lineWidth = 2; for (const s of [-1, 1]) { circ(s * r * .32, -r * .06, r * .22); cx.stroke(); } cx.beginPath(); cx.moveTo(-r * .1, -r * .06); cx.lineTo(r * .1, -r * .06); cx.stroke(); }
  if (o.hat) drawHat(o.hat, 0, -r * .9, r);
  if (o.crown) drawHat('crown', 0, -r * .95, r * .8);
  cx.restore();
}
function drawHat(h, x, y, r) {
  if (h === 'flower') { cx.fillStyle = '#7fcf6a'; ell(x, y + 2, r * .5, r * .15); cx.fill(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; cx.fillStyle = '#ff8fb1'; circ(x + r * .12 + Math.cos(a) * r * .2, y - r * .1 + Math.sin(a) * r * .2, r * .14); cx.fill(); } cx.fillStyle = '#ffd54a'; circ(x + r * .12, y - r * .1, r * .1); cx.fill(); }
  else if (h === 'cloud') { cx.fillStyle = '#ffffff'; for (const [a, b, c] of [[-.35, 0, .32], [0, -.18, .4], [.35, 0, .32]]) { circ(x + a * r, y + b * r, c * r); cx.fill(); } cx.fillStyle = '#d9ecff'; ell(x, y + r * .18, r * .62, r * .1); cx.fill(); }
  else if (h === 'crown') { cx.fillStyle = '#ffcf3a'; cx.beginPath(); cx.moveTo(x - r * .5, y + r * .15); cx.lineTo(x - r * .5, y - r * .35); cx.lineTo(x - r * .25, y - r * .1); cx.lineTo(x, y - r * .45); cx.lineTo(x + r * .25, y - r * .1); cx.lineTo(x + r * .5, y - r * .35); cx.lineTo(x + r * .5, y + r * .15); cx.closePath(); cx.fill(); cx.fillStyle = '#e8a317'; cx.fillRect(x - r * .5, y + r * .05, r, r * .1); cx.fillStyle = '#ff5d7a'; circ(x, y - r * .05, r * .08); cx.fill(); }
  else if (h === 'mushroom') { cx.fillStyle = '#ff6b6b'; cx.beginPath(); cx.arc(x, y + r * .1, r * .55, Math.PI, 0); cx.fill(); cx.fillStyle = '#fff'; for (const a of [-.3, .05, .3]) { circ(x + a * r, y - r * .15, r * .09); cx.fill(); } }
  else if (h === 'ribbon') { cx.fillStyle = '#ff8fb1'; cx.beginPath(); cx.moveTo(x, y + r * .1); cx.lineTo(x - r * .4, y - r * .15); cx.lineTo(x - r * .4, y + r * .3); cx.closePath(); cx.fill(); cx.beginPath(); cx.moveTo(x, y + r * .1); cx.lineTo(x + r * .4, y - r * .15); cx.lineTo(x + r * .4, y + r * .3); cx.closePath(); cx.fill(); circ(x, y + r * .1, r * .1); cx.fill(); }
  else if (h === 'cat') { cx.fillStyle = '#5a4a3a'; for (const s of [-1, 1]) { cx.beginPath(); cx.moveTo(x + s * r * .2, y + r * .2); cx.lineTo(x + s * r * .45, y - r * .35); cx.lineTo(x + s * r * .6, y + r * .25); cx.fill(); } }
  else if (h === 'straw') { cx.fillStyle = '#e8c56a'; ell(x, y + r * .12, r * .8, r * .18); cx.fill(); cx.beginPath(); cx.arc(x, y + r * .1, r * .4, Math.PI, 0); cx.fill(); cx.fillStyle = '#ff6b4a'; cx.fillRect(x - r * .4, y, r * .8, r * .08); }
  else if (h === 'starband') { cx.strokeStyle = '#7a8bd6'; cx.lineWidth = r * .1; cx.beginPath(); cx.arc(x, y + r * .35, r * .55, Math.PI * 1.1, Math.PI * 1.9); cx.stroke(); star(x, y - r * .15, r * .22, '#ffcf3a'); }
  else if (h === 'hood') { cx.fillStyle = '#9fb8c8'; cx.beginPath(); cx.arc(x, y + r * .3, r * .62, Math.PI, 0); cx.fill(); }
  else if (h === 'leaf') { cx.fillStyle = '#5fb052'; ell(x + r * .1, y - r * .05, r * .3, r * .14, -.6); cx.fill(); }
  else if (h === 'earmuff') { cx.fillStyle = '#fff'; for (const s of [-1, 1]) { circ(x + s * r * .7, y + r * .7, r * .22); cx.fill(); } cx.strokeStyle = '#9ab'; cx.lineWidth = r * .08; cx.beginPath(); cx.arc(x, y + r * .7, r * .7, Math.PI, 0); cx.stroke(); }
  else if (h === 'captain') { cx.fillStyle = '#2a4a7a'; rr(x - r * .45, y - r * .2, r * .9, r * .35, r * .1); cx.fill(); cx.fillStyle = '#1a2a4a'; ell(x, y + r * .15, r * .6, r * .1); cx.fill(); star(x, y - r * .03, r * .1, '#ffcf3a'); }
}
