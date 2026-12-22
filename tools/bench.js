const fs = require('fs');
const S = new Function(fs.readFileSync(__dirname + '/../src/sim.js', 'utf8') + ';return {newGame,step,LEVELS,U,unitCost}')();
function rng(a) { a = a * 2654435761 >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
for (let i = 0; i < 4; i++) { const G = S.newGame({mode:'demo'}, rng(50 + i)); let peak = 0, slow = 0; const t0 = Date.now(); let meet = 0;
  while (G.over < 0 && G.t < 1800) { const a = process.hrtime.bigint(); S.step(G); slow = Math.max(slow, Number(process.hrtime.bigint() - a) / 1e6); G.ev.length = 0; peak = Math.max(peak, G.units.length);
    if (!meet) { let x0 = -1, x1 = 1e9; for (const u of G.units) if (u.s) x1 = Math.min(x1, u.x); else x0 = Math.max(x0, u.x); if (x1 - x0 < 60) meet = G.t; } }
  console.log('game', i, 'winner', G.over, 'len', G.t | 0, 's  first contact', meet | 0, 's  peak units', peak, ' worst step ms', slow.toFixed(1), ' wall', Date.now() - t0, 'ms'); }
