const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../src/sim.js', 'utf8');
const S = new Function(src + ';return {U,KINDS,DECK,FREE,LAKON,LEVELS,newGame,step,buy,WORLD,DEPTH,popOf,MUL,unitCost,randomDeck,randomAji,byCost}')();
function rng(a) { a = a * 2654435761 >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const worth = (G, s) => G.units.filter(u => u.s === s).reduce((n, u) => n + S.unitCost(S.U[u.k]) * u.hp / u.m, 0);
function duel(a, b, gold, seed) {
  const G = S.newGame({mode:'dua', aj:[]}, rng(seed));
  G.base.forEach(x => { x.hp = x.m = 1e9; x.cd = 1e9; });
  for (const [s, k] of [[0, a], [1, b]]) { const p = G.players[s]; for (let i = 0; i < Math.round(gold / S.U[k].cost); i++) { p.gold = 1e4; S.buy(G, p, k); } }
  const r = rng(seed + 5); for (const u of G.units) u.x = (u.s ? 780 + r() * 40 : 420 - r() * 40) + 1800;
  for (let i = 0; i < 30 * 60; i++) { S.step(G); G.ev.length = 0; if (!S.popOf(G, 0) || !S.popOf(G, 1)) break; }
  return Math.max(-1, Math.min(1, (worth(G, 0) - worth(G, 1)) / gold));
}
const want = process.argv[2] || 'all';
const SLIM = process.argv[3];
if (want === 'all' || want === 'duel') {
  const K = S.KINDS.filter(k => k !== 'kunci'), COL = ['tuyul', 'pocong', 'kunti', 'santet', 'parakang', 'cindaku', 'kuyang', 'leak', 'gender', 'ijo'];
  console.log('          ' + COL.map(k => k.slice(0, 5).padStart(6)).join(''));
  for (const a of K) { let sum = 0; const row = COL.map(b => { let m = 0; for (let i = 0; i < 2; i++) m += duel(a, b, 800, 77 + i * 31); m /= 2; sum += m; return m.toFixed(1).padStart(6); }); console.log(a.padEnd(10) + row.join('') + '  avg ' + (sum / COL.length).toFixed(2)); }
}
function run(G, cap = 1800) { const use = {}; let peak = 0; while (G.over < 0 && G.t < cap) { S.step(G); for (const e of G.ev) if (e.e === 'spawn') use[e.k] = (use[e.k] || 0) + 1; G.ev.length = 0; peak = Math.max(peak, G.units.length); for (const u of G.units) if (!(u.x > 0 && u.hp > 0)) throw Error('bad unit ' + JSON.stringify({...u, t:0})); } return {w:G.over, t:G.t, use, peak}; }
if (want === 'all' || want === 'ai') for (const [a, b] of SLIM ? [['sedang', 'sedang']] : [['sedang', 'sedang'], ['mudah', 'sedang'], ['sulit', 'sedang'], ['angker', 'sulit']]) {
  const R = [], use = {}, win = {}, aw = {}, n = +SLIM || 60;
  for (let i = 0; i < n; i++) { const G = S.newGame({mode:'demo'}, rng(1000 + i * 97)); G.players[0].ai = {...S.LEVELS[a]}; G.players[1].ai = {...S.LEVELS[b]}; const r = run(G); R.push(r);
    for (const p of G.players) for (const k of [...p.aj, 'J:' + p.jim]) { aw[k] = aw[k] || [0, 0]; aw[k][1]++; if (p.s === r.w) aw[k][0]++; } for (const p of G.players) for (const k of p.deck) { win[k] = win[k] || [0, 0]; win[k][1]++; if (p.s === r.w) win[k][0]++; } for (const k in r.use) use[k] = (use[k] || 0) + r.use[k]; }
  const ts = R.map(r => r.t).sort((x, y) => x - y);
  console.log(a, 'vs', b, 'left wins', R.filter(r => r.w === 0).length + '/' + n, 'time', ts[0] | 0, ts[n >> 1] | 0, ts[n - 1] | 0, 'peak', Math.max(...R.map(r => r.peak)));
  if (a === b) { console.log('  use', JSON.stringify(use)); console.log('  deck winrate', Object.entries(win).sort((x, y) => y[1][0] / y[1][1] - x[1][0] / x[1][1]).map(([k, v]) => k + ' ' + Math.round(v[0] / v[1] * 100)).join(', ')); console.log('  aji+jimat', Object.entries(aw).sort((x, y) => y[1][0] / y[1][1] - x[1][0] / x[1][1]).map(([k, v]) => k + ' ' + Math.round(v[0] / v[1] * 100) + '/' + v[1]).join(', ')); }
}
if (want === 'all' || want === 'lakon') {           // a medium bot stands in for the player
  const have = S.FREE.slice();
  const ONLY = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null;
  S.LAKON.forEach((q, i) => {
    if (ONLY && !ONLY.includes(i + 1)) { have.push(...q.unlock); return; }
    for (const lv of ['mudah', 'sedang']) { let w = 0, t = 0; const n = +SLIM || 14; for (let j = 0; j < n; j++) { const r = rng(500 + i * 41 + j * 13), deck = have.length > 12 ? S.byCost(have.slice().sort(() => r() - .5).slice(0, 12)) : have, G = S.newGame({mode:'lakon', lakon:i, deck, aj:['ngampar', 'rontek']}, r); G.players[0].ai = {...S.LEVELS[lv], inc:1}; const x = run(G, 1500); if (x.w === 0) w++; t += x.t; } process.stdout.write(`${lv === 'mudah' ? (i + 1 + ' ' + q.n).padEnd(22) : '   '} ${lv} ${w}/${n} ${t / n | 0}s`); } console.log(); have.push(...q.unlock);
  });
}
if (want === 'all' || want === 'suntuk') for (const lv of ['mudah', 'sedang', 'sulit']) { let w = 0, t = 0; for (let j = 0; j < 14; j++) { const G = S.newGame({mode:'suntuk', level:lv}, rng(900 + j * 17)); G.players[0].ai = {...S.LEVELS.sedang, inc:1}; const x = run(G, 1500); if (x.w === 0) w++; t += x.t; } console.log('suntuk', lv, w + '/14', t / 14 | 0); }
