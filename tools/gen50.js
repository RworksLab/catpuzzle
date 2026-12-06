const fs = require('fs'); const Core = require('../src/core.js');
const { generate } = require('./gen.js'); const M = require('./make50.js');
const part = +process.argv[2], parts = +process.argv[3];
const out = {};
const outFile = `${__dirname}/g50_${part}.json`;
if (fs.existsSync(outFile)) Object.assign(out, JSON.parse(fs.readFileSync(outFile)));
for (const d of M.defs) {
  if (d.oldId || d.id % parts !== part || out[d.id]) continue;
  const t0 = Date.now(); let g = null, def = d;
  for (let k = 0; k < 8 && !g; k++) {
    if (k > 0) { // レイアウトを作り直す
      const r = M.rng(d.id * 7907 + k * 31);
      const st = Core.parseStage(d); const types = [...new Set(st.furn.map(f => f.t))];
      def = Object.assign({}, d, { map: M.layout(st.w, st.h, st.beds.length, types, r) });
    }
    g = generate(def, d.diff === '高難易度' ? 60 : 120, 1 + k * 1000);
  }
  if (!g) { console.log('FAIL', d.id); continue; }
  const conds = {}; for (const k of d.cats) conds[k] = g.set.filter(c => c.o === k).map(c => { const x = Object.assign({}, c); delete x.o; return x; });
  const solution = {}; d.cats.forEach((k, i) => (solution[k] = g.bedIdx[i]));
  out[d.id] = Object.assign({}, def, { conds, solution });
  fs.writeFileSync(outFile, JSON.stringify(out));
  console.log(d.id, d.diff, 'conds', g.set.length, 'lvl', g.a.level, 'rounds', g.a.rounds, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
console.log('DONE');
