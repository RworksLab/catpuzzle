// ねむねむ仕分け — パズルコア（ブラウザ/Node 共用）
(function (root) {
  const FURN_CODE = { W: 'window', F: 'fireplace', C: 'clock', S: 'shelf', L: 'lamp', P: 'plant', H: 'heater' };
  const FNAME = { window: '窓', fireplace: '暖炉', clock: '時計', shelf: '本棚', lamp: 'ランプ', plant: '観葉植物', heater: 'ヒーター' };
  const CATS = {
    milk:     { name: 'みるく',   body: '#fffaf3', ear: '#f9c9d6', line: '#d9b8c4' },
    cocoa:    { name: 'ここあ',   body: '#d8b49c', ear: '#f2c4c4', line: '#a9806a' },
    monaka:   { name: 'もなか',   body: '#f7cf9e', ear: '#f6b3a8', line: '#d39b63' },
    shiratama:{ name: 'わたあめ', body: '#e6e4f0', ear: '#f5c8dc', line: '#b4afc9' },
    kinako:   { name: 'みかん',   body: '#efdca6', ear: '#f3c1b0', line: '#c7aa64' },
    azuki:    { name: 'のり',   body: '#c9b3dc', ear: '#f2c2da', line: '#9a82b3' },
    purin:    { name: 'あられ',   body: '#ffe7a0', ear: '#f6b98a', line: '#d9b153' },
    omochi:   { name: 'ごま',   body: '#f9d0dc', ear: '#f4a9bf', line: '#d995ab' },
  };

  function parseStage(def) {
    const rows = def.map.map(r => r.trim().split(/\s+/));
    const h = rows.length, w = rows[0].length;
    const furn = [], beds = [];
    rows.forEach((r, y) => r.forEach((ch, x) => {
      if (ch === 'B') beds.push([x, y]);
      else if (FURN_CODE[ch]) furn.push({ t: FURN_CODE[ch], x, y });
    }));
    return Object.assign({}, def, { w, h, furn, beds });
  }

  const md = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  function fDist(st, p, f) {
    let m = Infinity;
    for (const o of st.furn) if (o.t === f) m = Math.min(m, md(p, [o.x, o.y]));
    return m;
  }
  function bedsExtreme(st, f, far) {
    const ds = st.beds.map(b => fDist(st, b, f));
    const best = far ? Math.max(...ds) : Math.min(...ds);
    return st.beds.filter((b, i) => ds[i] === best).map(b => b.join(','));
  }
  const isCorner = (st, p) => (p[0] === 0 || p[0] === st.w - 1) && (p[1] === 0 || p[1] === st.h - 1);
  const isEdge = (st, p) => p[0] === 0 || p[1] === 0 || p[0] === st.w - 1 || p[1] === st.h - 1;

  function involved(c) {
    const s = [c.o];
    if (c.c) s.push(c.c);
    if (c.a) s.push(c.a, c.b);
    return s;
  }

  // pos: { catId: [x,y] }。関係する猫が未配置なら null を返す
  function evalCond(c, pos, st) {
    for (const k of involved(c)) if (!pos[k]) return null;
    const p = pos[c.o], q = c.c ? pos[c.c] : null;
    switch (c.t) {
      case 'fAdj': return fDist(st, p, c.f) === 1;
      case 'fNotAdj': return fDist(st, p, c.f) !== 1;
      case 'fWithin': return fDist(st, p, c.f) <= c.d;
      case 'fFar': return fDist(st, p, c.f) >= c.d;
      case 'fFarthest': return bedsExtreme(st, c.f, true).includes(p.join(','));
      case 'fNearest': return bedsExtreme(st, c.f, false).includes(p.join(','));
      case 'corner': return isCorner(st, p);
      case 'edge': return isEdge(st, p);
      case 'notEdge': return !isEdge(st, p);
      case 'cAdj': return md(p, q) === 1;
      case 'cNotAdj': return md(p, q) !== 1;
      case 'cFar': return md(p, q) >= c.d;
      case 'cSameRow': return p[1] === q[1];
      case 'cNotSameRow': return p[1] !== q[1];
      case 'cSameCol': return p[0] === q[0];
      case 'cNotSameCol': return p[0] !== q[0];
      case 'cAbove': return p[1] < q[1];
      case 'cBelow': return p[1] > q[1];
      case 'cLeft': return p[0] < q[0];
      case 'cRight': return p[0] > q[0];
      case 'pair': {
        const A = pos[c.a], B = pos[c.b];
        if (md(A, B) !== 1) return true;
        return md(p, A) !== 1 && md(p, B) !== 1;
      }
    }
    throw new Error('unknown cond ' + c.t);
  }

  function condText(c) {
    const n = id => CATS[id].name;
    const f = c.f ? FNAME[c.f] : '';
    switch (c.t) {
      case 'fAdj': return `${f}のとなりで眠りたい`;
      case 'fNotAdj': return `${f}のとなりはいや`;
      case 'fWithin': return `${f}から${c.d}マス以内がいい`;
      case 'fFar': return `${f}から${c.d}マス以上はなれたい`;
      case 'fFarthest': return `${f}からいちばん遠い寝床がいい`;
      case 'fNearest': return `${f}にいちばん近い寝床がいい`;
      case 'corner': return 'お部屋のすみっこで眠りたい';
      case 'edge': return '壁ぎわの寝床がいい';
      case 'notEdge': return '壁ぎわはいや。まんなか寄りがいい';
      case 'cAdj': return `${n(c.c)}のとなりで眠りたい`;
      case 'cNotAdj': return `${n(c.c)}のとなりはいや`;
      case 'cFar': return `${n(c.c)}から${c.d}マス以上はなれたい`;
      case 'cSameRow': return `${n(c.c)}と同じ横の列がいい`;
      case 'cNotSameRow': return `${n(c.c)}と同じ横の列はいや`;
      case 'cSameCol': return `${n(c.c)}と同じたての列がいい`;
      case 'cNotSameCol': return `${n(c.c)}と同じたての列はいや`;
      case 'cAbove': return `${n(c.c)}より上の段がいい`;
      case 'cBelow': return `${n(c.c)}より下の段がいい`;
      case 'cLeft': return `${n(c.c)}より左がいい`;
      case 'cRight': return `${n(c.c)}より右がいい`;
      case 'pair': return `${n(c.a)}と${n(c.b)}がとなり同士なら、そのどちらのとなりもいや`;
    }
  }

  function allConds(st) {
    const out = [];
    for (const id of st.cats) for (const c of (st.conds[id] || [])) out.push(Object.assign({ o: id }, c));
    return out;
  }

  // 解の列挙（limit 個まで）
  function solve(st, conds, limit, domains) {
    const cats = st.cats;
    const byLast = cats.map(() => []);
    const order = cats.slice();
    const idx = Object.fromEntries(order.map((c, i) => [c, i]));
    for (const c of conds) {
      const m = Math.max(...involved(c).map(k => idx[k]));
      byLast[m].push(c);
    }
    const used = new Array(st.beds.length).fill(false);
    const pos = {}, sols = [];
    (function rec(i) {
      if (sols.length >= limit) return;
      if (i === order.length) { sols.push(Object.assign({}, pos)); return; }
      const cat = order[i];
      const dom = domains ? domains[cat] : st.beds.map((_, j) => j);
      for (const j of dom) {
        if (used[j]) continue;
        used[j] = true; pos[cat] = st.beds[j];
        let ok = true;
        for (const c of byLast[i]) if (!evalCond(c, pos, st)) { ok = false; break; }
        if (ok) rec(i + 1);
        used[j] = false; delete pos[cat];
        if (sols.length >= limit) return;
      }
    })(0);
    return sols;
  }

  // 制約伝播。fixedBy に「どの条件で確定したか」を記録
  function propagate(st, conds, domains, log) {
    const D = {};
    for (const k in domains) D[k] = domains[k].slice();
    let changed = true, rounds = 0;
    const setDom = (k, nd, why) => {
      if (nd.length !== D[k].length) {
        D[k] = nd; changed = true;
        if (log && nd.length === 1 && !log[k]) log[k] = { why, round: rounds };
      }
    };
    while (changed) {
      changed = false; rounds++;
      for (const c of conds) {
        const inv = involved(c);
        for (const k of inv) {
          const others = inv.filter(x => x !== k);
          const nd = D[k].filter(v => {
            const pos = { [k]: st.beds[v] };
            const rec = (i, usedB) => {
              if (i === others.length) return evalCond(c, pos, st);
              const o = others[i];
              for (const w of D[o]) {
                if (usedB.includes(w)) continue;
                pos[o] = st.beds[w];
                if (rec(i + 1, usedB.concat(w))) { delete pos[o]; return true; }
              }
              delete pos[o];
              return false;
            };
            return rec(0, [v]);
          });
          if (nd.length === 0) return { D, contradiction: true, rounds };
          setDom(k, nd, c);
        }
      }
      // all-different（確定した寝床をほかの猫から除く）
      for (const k in D) if (D[k].length === 1) {
        for (const o in D) if (o !== k && D[o].includes(D[k][0])) {
          const nd = D[o].filter(v => v !== D[k][0]);
          if (nd.length === 0) return { D, contradiction: true, rounds };
          setDom(o, nd, { t: 'taken', o, c: k });
        }
      }
    }
    return { D, contradiction: false, rounds };
  }

  function initialDomains(st) {
    const D = {};
    for (const k of st.cats) D[k] = st.beds.map((_, j) => j);
    return D;
  }

  // 難しさの分析：0=条件をそのまま読むだけ, 1=伝播で解ける, 2=仮置きが必要
  function analyze(st, conds) {
    const unary = conds.filter(c => involved(c).length === 1);
    const u = propagate(st, unary, initialDomains(st));
    const unaryFixed = st.cats.filter(k => u.D[k].length === 1).length;
    const log = {};
    const p = propagate(st, conds, initialDomains(st), log);
    const solvedProp = st.cats.every(k => p.D[k].length === 1);
    let level = solvedProp ? 1 : 2, sacSolved = false;
    if (!solvedProp) {
      // 仮置き（1段の背理法）
      let D = p.D, progress = true;
      while (progress) {
        progress = false;
        for (const k of st.cats) {
          if (D[k].length <= 1) continue;
          for (const v of D[k].slice()) {
            const T = Object.assign({}, D, { [k]: [v] });
            if (propagate(st, conds, T).contradiction) {
              D = Object.assign({}, D, { [k]: D[k].filter(x => x !== v) });
              D = propagate(st, conds, D).D; progress = true;
            }
          }
        }
      }
      sacSolved = st.cats.every(k => D[k].length === 1);
      if (!sacSolved) level = 3;
    }
    return { unaryFixed, level, rounds: p.rounds, sacSolved, log };
  }

  const API = { FURN_CODE, FNAME, CATS, parseStage, evalCond, condText, allConds, solve, propagate, initialDomains, analyze, involved, md, fDist, bedsExtreme, isCorner, isEdge };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.Core = API;
})(this);
