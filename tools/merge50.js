const fs = require('fs'); const Core = require('../src/core.js'); const M = require('./make50.js');
const oldSt = JSON.parse(fs.readFileSync(__dirname + '/stages8.json'));
const g = Object.assign({}, JSON.parse(fs.readFileSync(__dirname + '/g50_0.json')), JSON.parse(fs.readFileSync(__dirname + '/g50_1.json')));
const all = M.defs.map(d => d.oldId ? Object.assign({}, oldSt.find(s => s.id === d.oldId), { id: d.id, oldId: d.oldId }) : g[d.id]);
let bad = 0;
for (const s of all) {
  const st = Core.parseStage(s), conds = Core.allConds(st);
  const sols = Core.solve(st, conds, 3);
  const solOk = sols.length === 1 && s.cats.every(k => sols[0][k].join() === st.beds[s.solution[k]].join());
  const per = Math.max(...s.cats.map(k => (s.conds[k] || []).length));
  if (!solOk || per > 3) { bad++; console.log('NG', s.id, sols.length, per); }
}
console.log('stages', all.length, 'bad', bad);
fs.writeFileSync(__dirname + '/../data/stages50.json', JSON.stringify(all));
