// ステージ条件の作成補助：手作りレイアウト＋正解から、正解が1通りになる最小の条件セットを探す
const Core = require('../src/core.js');

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function candidates(st, sol, allow, r) {
  const out = [];
  const types = [...new Set(st.furn.map(f => f.t))];
  const add = c => { if (allow.includes(c.t) && Core.evalCond(c, sol, st)) out.push(c); };
  for (const o of st.cats) {
    const p = sol[o];
    for (const f of types) {
      const d = Core.fDist(st, p, f);
      add({ o, t: 'fAdj', f }); add({ o, t: 'fNotAdj', f });
      if (d >= 2 && d <= 3) add({ o, t: 'fWithin', f, d });
      if (d >= 3) add({ o, t: 'fFar', f, d: Math.min(d, 4) });
      add({ o, t: 'fFarthest', f }); add({ o, t: 'fNearest', f });
    }
    add({ o, t: 'corner' }); add({ o, t: 'edge' }); add({ o, t: 'notEdge' });
    for (const c of st.cats) if (c !== o) {
      for (const t of ['cAdj', 'cNotAdj', 'cSameRow', 'cNotSameRow', 'cSameCol', 'cNotSameCol', 'cAbove', 'cBelow', 'cLeft', 'cRight']) add({ o, t, c });
      const d = Core.md(p, sol[c]);
      if (d >= 3) add({ o, t: 'cFar', c, d: Math.min(d, 4) });
    }
    // 「AとBがとなり同士なら…」は A,B が実際にとなりのときだけ意味がある
    for (const a of st.cats) for (const b of st.cats) if (a < b && a !== o && b !== o && Core.md(sol[a], sol[b]) === 1) add({ o, t: 'pair', a, b });
  }
  // 「いちばん遠い/近い」は正解寝床が唯一の最遠/最近のときだけ
  return out.filter(c => {
    if (c.t !== 'fFarthest' && c.t !== 'fNearest') return true;
    return Core.bedsExtreme(st, c.f, c.t === 'fFarthest').length === 1;
  });
}

function minimize(st, cands, r, weight, locked = []) {
  let set = locked.concat(shuffle(cands.filter(c => !locked.includes(c)), r));
  if (Core.solve(st, set, 2).length !== 1) return null;
  // 消しやすい順（weight 大＝先に消す）に試す
  const order = set.slice().sort((a, b) => (weight(b) + r() * 0.5) - (weight(a) + r() * 0.5));
  for (const c of order) {
    if (locked.includes(c)) continue;
    const owner = set.filter(x => x.o === c.o).length;
    if (owner <= 1) continue;
    const next = set.filter(x => x !== c);
    if (Core.solve(st, next, 2).length === 1) set = next;
  }
  return set;
}

const UNARY = ['fAdj', 'fNotAdj', 'fWithin', 'fFar', 'fFarthest', 'fNearest', 'corner', 'edge', 'notEdge'];
const REL = ['cAdj', 'cNotAdj', 'cFar', 'cSameRow', 'cNotSameRow', 'cSameCol', 'cNotSameCol', 'cAbove', 'cBelow', 'cLeft', 'cRight'];

const cnt = (s, L) => s.filter(c => L.includes(c.t)).length;
const PROFILES = {
  '初級': { allow: UNARY, w: c => 0, ok: (a, s, st) => a.level === 1 && s.length <= st.cats.length * 2 },
  '中級': { allow: UNARY.concat(REL), w: c => (UNARY.includes(c.t) ? 0.5 : 0), ok: (a, s, st) => a.level === 1 && a.unaryFixed <= 1 && cnt(s, REL) >= 2 && cnt(s, UNARY) >= 2 },
  '上級': { allow: UNARY.concat(REL, ['pair']), w: c => (UNARY.includes(c.t) ? 1 : 0), ok: (a, s, st) => a.level <= 2 && a.unaryFixed === 0 && a.rounds >= 4 && cnt(s, REL) >= 4 },
  '高難易度': { allow: UNARY.concat(REL, ['pair']), w: c => (UNARY.includes(c.t) ? 1 : c.t === 'pair' ? -1 : 0), ok: (a, s, st) => a.level === 2 && a.unaryFixed === 0 && cnt(s, ['pair']) >= 1 },
};

function generate(def, tries = 400, seed0 = 1) {
  const st = Core.parseStage(def);
  const prof = PROFILES[def.diff];
  let best = null;
  for (let s = seed0; s < seed0 + tries; s++) {
    const r = rng(s * 7919);
    const bedIdx = shuffle(st.beds.map((_, i) => i), r).slice(0, st.cats.length);
    const sol = {}; st.cats.forEach((k, i) => (sol[k] = st.beds[bedIdx[i]]));
    const cands = candidates(st, sol, prof.allow, r);
    let locked = [];
    const K = { '初級': 0, '中級': 2, '上級': 3, '高難易度': 3 }[def.diff];
    if (K) {
      const un = shuffle(cands.filter(c => UNARY.includes(c.t) && c.t !== 'edge' && c.t !== 'notEdge'), r);
      const owners = new Set();
      for (const c of un) {
        if (locked.length >= K || owners.has(c.o)) continue;
        const dom = st.beds.filter(b => Core.evalCond(c, { [c.o]: b }, st)).length;
        if (dom >= 2 && dom <= Math.ceil(st.beds.length / 2)) { locked.push(c); owners.add(c.o); }
      }
      if (locked.length < K) continue;
    }
    const set = minimize(st, cands, r, prof.w, locked);
    if (!set) continue;
    const per = st.cats.map(k => set.filter(c => c.o === k).length);
    if (Math.max(...per) > 3) continue;
    const a = Core.analyze(st, set);
    if (!prof.ok(a, set, st)) continue;
    const score = -set.length + (def.diff === '高難易度' ? 0 : 0);
    if (!best || score > best.score) best = { score, set, sol, a, seed: s, bedIdx };
    if (best) break;
  }
  return best && { st, ...best };
}

module.exports = { generate, candidates, PROFILES };

if (require.main === module) {
  const stages = require('./layouts.js').filter(d => !process.argv[2] || process.argv[2].split(',').includes(String(d.id)));
  const out = [];
  for (const def of stages) {
    const t = Date.now();
    const g = generate(def, def.tries || 300, def.seed || 1);
    if (!g) { console.log('FAILED', def.name); continue; }
    const conds = {};
    for (const k of def.cats) conds[k] = g.set.filter(c => c.o === k).map(c => { const x = Object.assign({}, c); delete x.o; return x; });
    const solution = {}; def.cats.forEach((k, i) => (solution[k] = g.bedIdx[i]));
    console.log(`\n== ${def.name} [${def.diff}] seed=${g.seed} conds=${g.set.length} level=${g.a.level} unaryFixed=${g.a.unaryFixed} rounds=${g.a.rounds} (${Date.now() - t}ms)`);
    for (const k of def.cats) console.log('  ', Core.CATS[k].name, '@', g.sol[k].join(','), ':', conds[k].map(Core.condText).join(' / '));
    out.push(Object.assign({}, def, { conds, solution }));
  }
  require('fs').writeFileSync(__dirname + '/gen_' + (process.argv[2] || 'all') + '.json', JSON.stringify(out, null, 1));
}
