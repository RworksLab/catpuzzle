// 50ステージの定義（既存8問＋手順で作るレイアウト42問）
const Core = require('../src/core.js');
const old = require('./layouts.js');
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const pick = (a, r) => a[Math.floor(r() * a.length)];
const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ALLCATS = ['milk', 'cocoa', 'monaka', 'shiratama', 'kinako', 'azuki', 'purin', 'omochi'];
const NAMES = [
  'ひなたのクッション', 'ちいさなおひるね', 'ほしのまくら', 'ゆうやけの窓', 'ぽかぽかの午後', 'まくらなげの夜', 'ねこじゃらしの部屋', 'あくびの時間',
  'ミルクティーの夜', 'ひつじをかぞえて', 'こもれびの書斎', 'ふわふわ毛布', 'ゆめみるランプ', 'おやすみの合図', 'ことことスープ', 'ほしくずのカーテン', 'まどろみ会議', 'ねむりの森', 'ちくたく時計台', 'しずかな図書室', 'つきみのベランダ', 'まいごの毛糸玉',
  'よふかしの屋根裏', 'あったかヒーター', 'ねぞうのわるい子', 'ゆめのつづき', 'こねこの寄り道', 'ねがえりパズル', 'ふたごのまくら', 'おしゃべり禁止', 'ほのかな灯り', 'まんげつの晩', 'ひみつの寝床', 'ねむれない夜',
  'ほしぞら観測会', 'まよなかの迷路', 'ゆきのふる夜', 'しっぽの行方', 'あさまでぐっすり', 'ねこだらけの家', 'さいごのおやすみ', 'ゆめのおわりに',
];
function layout(w, h, nBeds, types, r) {
  const g = Array.from({ length: h }, () => Array(w).fill('.'));
  const free = (x, y) => g[y][x] === '.';
  const put = (ch, cands) => { cands = cands.filter(([x, y]) => free(x, y)); if (!cands.length) return; const [x, y] = pick(cands, r); g[y][x] = ch; };
  const all = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) all.push([x, y]);
  const edge = all.filter(([x, y]) => x === 0 || y === 0 || x === w - 1 || y === h - 1);
  const code = { window: 'W', fireplace: 'F', clock: 'C', shelf: 'S', lamp: 'L', plant: 'P', heater: 'H' };
  for (const t of types) {
    if (t === 'window') { put('W', all.filter(([x, y]) => y === 0)); if (r() < 0.45) put('W', all.filter(([x, y]) => y === 0)); }
    else if (t === 'fireplace' || t === 'shelf') put(code[t], edge);
    else put(code[t], r() < 0.6 ? edge : all);
  }
  // 寝床：となり同士がつながるように育てる
  let beds = [];
  while (beds.length < nBeds) {
    const nb = all.filter(([x, y]) => free(x, y) && beds.some(([bx, by]) => Math.abs(bx - x) + Math.abs(by - y) === 1));
    const c = nb.length && r() < 0.7 ? pick(nb, r) : pick(all.filter(([x, y]) => free(x, y)), r);
    g[c[1]][c[0]] = 'B'; beds.push(c);
  }
  return g.map(row => row.join(' '));
}
const plan = [];
const tier = (from, to, diff, f) => { for (let id = from; id <= to; id++) plan.push(Object.assign({ id, diff }, f(id - from, to - from + 1))); };
tier(1, 10, '初級', (i) => ({ cats: i < 5 ? 3 : 4, w: i < 5 ? 4 : 5, h: i < 7 ? 4 : 5, extra: i < 3 ? 1 : 2, nf: i < 5 ? 3 : 4 }));
tier(11, 24, '中級', (i) => ({ cats: 5, w: i < 8 ? 5 : 6, h: 5, extra: 2 + (i % 3 === 2 ? 1 : 0), nf: 4 + (i > 6 ? 1 : 0) }));
tier(25, 38, '上級', (i) => ({ cats: 6, w: 6, h: i < 6 ? 5 : 6, extra: 3 + (i > 7 ? 1 : 0), nf: 5 }));
tier(39, 50, '高難易度', (i) => ({ cats: i < 6 ? 7 : 8, w: 6, h: 6, extra: i < 6 ? 3 : 3 + (i % 2), nf: 5 + (i % 2) }));
const keep = { 1: 1, 2: 2, 11: 3, 12: 4, 25: 5, 26: 6, 39: 7, 40: 8 };
let ni = 0;
const defs = plan.map(p => {
  if (keep[p.id]) return Object.assign({}, old.find(o => o.id === keep[p.id]), { id: p.id, oldId: keep[p.id] });
  const r = rng(p.id * 104729 + 17);
  const pool = ['window', 'fireplace', 'clock', 'shelf', 'lamp', 'plant'].concat(p.id >= 13 ? ['heater'] : []);
  const types = ['window'].concat(shuffle(pool.filter(t => t !== 'window'), r).slice(0, p.nf - 1));
  return { id: p.id, name: NAMES[ni++], diff: p.diff, cats: shuffle(ALLCATS, r).slice(0, p.cats), map: layout(p.w, p.h, p.cats + p.extra, types, r), lseed: p.id };
});
module.exports = { defs, layout, rng, shuffle };
if (require.main === module) { for (const d of defs) console.log(d.id, d.diff, d.name, d.cats.length, d.map.join(' | ')); }
