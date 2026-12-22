// ---------- HUD ----------
const KEYS = [['Q', 'W', 'E', 'R', 'T', 'Y', 'A', 'S', 'D', 'F', 'G', 'H', 'Z', 'X', 'C', 'V'], ['U', 'I', 'O', 'P', '[', ']', 'J', 'K', 'L', ';', "'", '\\', 'N', 'M', ',', '.']];
const CODES = [['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyZ', 'KeyX', 'KeyC', 'KeyV'], ['KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Backslash', 'KeyN', 'KeyM', 'Comma', 'Period']];
const COIN = '<svg class="coin" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><rect x="7" y="7" width="6" height="6"/></svg>';
const UP = {lum:['Pesugihan', 'Menambah emas tiap detik.'], pan:['Tirakat', 'Serangan semua pasukan +12 persen, nyawa pasukan baru +8 persen.']};
const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), num = n => String(n).replace('.', ',');
const colsOf = n => Math.max(4, Math.ceil(n / 2)), slotKey = (i, n) => i < colsOf(n) ? i : 6 + i - colsOf(n);
let pads = [], msgT = 0, keymap = [{}, {}];
function buildPads() {
  const two = mode === 'dua', who = two ? [0, 1] : [0]; keymap = [{}, {}];
  $('#panel').className = two ? 'two' : 'one';
  $('#panel').innerHTML = who.map(s => { const p = G.players[s], d = p.deck, n = d.length; d.forEach((k, i) => keymap[s][CODES[s][slotKey(i, n)]] = k); ['lum', 'pan', 'a0', 'a1'].forEach((a, i) => keymap[s][CODES[s][12 + i]] = a);
    return `<section class="pad t${s}" data-s="${s}" aria-label="Pasukan ${TEAM[s]}"><div class="purse"><p class="gold">${COIN}<b>0</b><span>+0/dtk</span></p>
    ${['lum', 'pan', 'a0', 'a1'].map((u, i) => `<button class="up ${i > 1 ? 'aji' : ''}" id="u${s}-${u}" data-a="${u}"><i></i><span class="nm">${UP[u] ? UP[u][0] : AJI[p.aj[i - 2]].s}</span><span class="pr"></span><kbd>${KEYS[s][12 + i]}</kbd></button>`).join('')}</div>
    <div class="cards" style="--n:${colsOf(n)}">${d.map((k, i) => `<button class="card" id="c${s}-${k}" data-a="${k}" aria-label="${U[k].n}, jumlah ${size(U[k])}, harga ${U[k].cost} emas"><canvas data-k="${k}" data-s="${s}"></canvas><span class="nm">${U[k].n}</span><span class="pr">${COIN}${U[k].cost}<small>${size(U[k])}×</small></span><kbd>${KEYS[s][slotKey(i, n)]}</kbd><i></i></button>`).join('')}</div></section>`; }).join('');
  pads = who.map(s => { const el = document.querySelector(`.pad[data-s="${s}"]`); return {p:G.players[s], gold:el.querySelector('.gold b'), rate:el.querySelector('.gold span'), btn:[...el.querySelectorAll('button')]}; });
  document.querySelectorAll('.pad button').forEach(b => {
    const s = +b.closest('.pad').dataset.s; b.addEventListener('click', () => act(s, b.dataset.a));
    const tell = () => { if (msgT <= 0) info(s, b.dataset.a); }; b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && tell()); b.addEventListener('focus', tell);
  });
  paintCards();
}
const tagName = {kecil:'gerombolan kecil', arwah:'arwah darat', jauh:'penyerang jauh', besar:'yang bertubuh besar', terbang:'yang terbang', pusaka:'gunungan'};
const strong = k => [...Object.entries(U[k].vs).filter(e => e[1] >= 1.3).map(e => tagName[e[0]]), ...(U[k].dot ? [tagName.besar] : [])].join(', ');
const ajiOf = (s, a) => G.players[s].aj[+a[1]];
function info(s, a) { const d = U[a], j = !d && !UP[a] && AJI[ajiOf(s, a)]; $('#info').textContent = d ? `${d.n}: ${d.note}${strong(a) ? ' Unggul atas ' + strong(a) + '.' : ''}` : j ? `${j.n}: ${j.note}` : `${UP[a][0]}: ${UP[a][1]}`; }
function say(s, T = 1.8) { $('#info').textContent = s; msgT = T; }
function act(s, a) {
  if (screen !== 'play' || paused || G.over >= 0) return; const p = G.players[s], aji = a === 'a0' || a === 'a1';
  const r = aji ? cast(G, p, +a[1]) : UP[a] ? upgrade(G, p, a) : buy(G, p, a), b = document.getElementById((U[a] ? 'c' : 'u') + s + '-' + a);
  if (r) { sfx('no'); say(r === 'emas' ? 'Emas belum cukup. Tunggu sebentar.' : r === 'penuh' ? 'Panggung penuh. Tunggu ada pasukan yang gugur.' : r === 'maks' ? 'Sudah tingkat tertinggi.' : r === 'sasaran' ? 'Belum ada lawan yang bisa dikenai.' : `${AJI[ajiOf(s, a)].n} siap dalam ${Math.ceil(p.cds[+a[1]] / G.mod.pcd)} detik.`); }
  else if (b && b.animate && !calm.matches) b.animate([{transform:'translateY(3px) scale(.97)'}, {transform:'none'}], 160);
}
const TIPS = [[2.6, 'Kirim Pocong dulu sebagai garis depan. Ia bangkit sekali setelah roboh.'], [8, 'Lintasannya panjang. Geser panggung, gulir roda tetikus, atau ketuk peta kecil di bawah panggung untuk melihat ke depan.'], [20, 'Naikkan Pesugihan lebih awal supaya emasmu cepat bertambah.'], [28, 'Lihat siapa yang datang, lalu kirim penangkalnya. Kuntilanak menjangkau yang terbang.'], [44, 'Ajian sudah pulih? Simpan untuk saat barisan bertemu atau saat kamu terdesak.']];
let tip = 0, lastPh = 0, hudT = 0;
function hud() {
  if (screen !== 'play') return; if (msgT > 0) msgT -= 1 / 60; if (performance.now() - hudT < 70) return; hudT = performance.now(); const night = G.mode === 'suntuk';
  for (const b of G.base) { const el = $('#hp' + b.s), dawn = night && b.s, f = dawn ? Math.floor(Math.min(1, G.t / DAWN) * 100) : Math.ceil(b.hp / b.m * 100); el.style.setProperty('--p', f / 100); el.setAttribute('aria-valuenow', f); $('#hn' + b.s).textContent = f + '%'; }
  $('#time').textContent = night ? jamOf(G.t) : mmss(G.t); const ph = pathetOf(G); $('#pathet').textContent = G.t > 480 && !night ? 'Tancep kayon' : PATHET[ph].n;
  if (ph !== lastPh) { lastPh = ph; say(`${PATHET[ph].n} dimulai. Emas mengalir ${ph === 1 ? 'satu setengah' : 'lebih dari dua'} kali lebih deras.`, 4); if (snd.ac && snd.on) gong(snd.ac.currentTime, .5); }
  if (tip < TIPS.length && G.t > TIPS[tip][0] && msgT <= 0) { if (mode !== 'dua' && (saved.games || 0) < 3) say(TIPS[tip][1], 5); tip++; }
  for (const d of pads) {
    const p = d.p; d.gold.textContent = Math.floor(p.gold); d.rate.textContent = '+' + num(income(G, p).toFixed(1)) + '/dtk';
    for (const b of d.btn) {
      const a = b.dataset.a, txt = s => { const q = b.children[2]; if (q.textContent !== s) q.textContent = s; }; let f;
      if (a === 'a0' || a === 'a1') { const i = +a[1], cd = p.cds[i]; f = 1 - cd / AJI[p.aj[i]].cd; txt(cd > 0 ? Math.ceil(cd / G.mod.pcd) + ' dtk' : 'Siap'); }
      else if (UP[a]) { const c = (a === 'lum' ? LUMBUNG : PANDAI)[p[a]]; f = c ? p.gold / c : 0; txt(c ? `Tk ${p[a]}, ${c}` : `Tk ${p[a]}, maks`); }
      else f = p.gold / U[a].cost;
      f = Math.max(0, Math.min(1, f)); b.style.setProperty('--p', f.toFixed(2)); b.classList.toggle('ok', f >= 1);
    }
  }
}

// ---------- Screens ----------
const ICON = {pause:'<path d="M7 5h4v14H7zM14 5h4v14h-4z"/>', on:'<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8c2 2 2 6 0 8M18.500 5.500c4 4 4 9 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', off:'<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l6 6M22 9l-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', side:'<path d="M12 3a9 9 0 0 1 0 18z"/><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/>'};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
// Reward mark: a frangipani flower, up to three per story night
const bunga = n => `<span class="fl" role="img" aria-label="${n} dari 3 kembang">${[0, 1, 2].map(i => `<svg viewBox="-12 -12 24 24" class="${i < n ? 'on' : ''}" aria-hidden="true">${[0, 72, 144, 216, 288].map(a => `<path d="M0 0C-5-3-5-10 0-11C5-10 5-3 0 0Z" transform="rotate(${a})"/>`).join('')}<circle r="2.6"/></svg>`).join('')}</span>`;
const seg = (id, label, cur, list) => `<div class="seg" id="${id}" role="radiogroup" aria-label="${label}">${list.map(([v, l, x]) => `<button role="radio" aria-checked="${String(v) === String(cur)}" data-v="${v}"${x ? ' disabled' : ''}>${l}</button>`).join('')}</div>`;
function bindSeg(id, fn) {
  const bs = [...$(id).querySelectorAll('[role=radio]')], set1 = b => { bs.forEach(x => { x.setAttribute('aria-checked', x === b); x.tabIndex = x === b ? 0 : -1; }); fn(b.dataset.v); };
  bs.forEach(b => { b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1; b.onclick = () => set1(b); b.onkeydown = e => { const d = {ArrowRight:1, ArrowLeft:-1}[e.key]; if (!d) return; const live = bs.filter(x => !x.disabled), q = live[(live.indexOf(b) + d + live.length) % live.length]; q.focus(); set1(q); e.preventDefault(); }; });
}
function demo() {
  for (let n = 0; n < 12; n++) {
    G = newGame({mode:'demo'}, seeded(4242 + Math.floor(Math.random() * 400) * 13)); const want = W > 600 ? 70 : 50;
    for (let i = 0; i < 30 * 220 && G.over < 0; i++) { step(G); G.ev.length = 0; if (G.t > 50 && G.units.length >= want && G.base.every(b => b.hp > b.m * .3)) { let x0 = 0, x1 = WORLD; for (const u of G.units) if (u.s) x1 = Math.min(x1, u.x); else x0 = Math.max(x0, u.x); if (x1 - x0 < 30) break; } }
    if (G.over < 0) break;
  }
  endT = 0; fallen = []; parts = []; flash = null; for (const u of G.units) { u.px = u.x; u.py = u.y; }
}
const repaint = () => { if (bg) { paintStage(); } };
function menu(keep) {
  screen = 'menu'; paused = false; document.body.className = 'menu'; if (!keep) demo(); const tn = tonight();
  $('#panel').className = 'start'; $('#panel').innerHTML = `<div class="intro"><h1>Laga Klenik</h1><p class="lead">Dua kubu demit berebut satu panggung wayang. Susun pasukanmu, rapal ajian, dan bakar habis gunungan lawan.</p><p class="rec">${tn.malam ? 'Malam ini malam' : 'Hari ini'} ${tn.hari} ${PASARAN[tn.p].n}. ${PASARAN[tn.p].note}</p></div>
    <div class="pick">${seg('rmode', 'Jenis laga', mode, Object.entries(MODES))}<div id="sub"></div>
    <div class="go"><button class="main" id="play">Mulai</button><button class="sub" id="army">Susun pasukan</button><button class="sub" id="how">Kitab demit</button></div></div>`;
  const body = () => {
    const el = $('#sub');
    if (mode === 'lakon') {
      el.innerHTML = `<div class="strip" id="rlak" role="radiogroup" aria-label="Pilih lakon">${LAKON.map((q, i) => `<button role="radio" aria-checked="${i === lakon}" data-v="${i}"${open(i) ? '' : ' disabled'}><b>${i + 1}</b><canvas data-k="${q.unlock[0]}" data-s="1"></canvas><span>${open(i) ? q.n : 'Terkunci'}</span>${done[i] ? bunga(done[i]) : `<em>${open(i) ? 'Belum dimainkan' : 'Menangkan lakon ' + i}</em>`}</button>`).join('')}</div>`;
      bindSeg('#rlak', v => { lakon = +v; repaint(); }); const cur = $('#rlak [aria-checked=true]'); if (cur) $('#rlak').scrollLeft = cur.offsetLeft - $('#rlak').offsetLeft - 60; paintCards();
    } else {
      el.innerHTML = `${mode === 'dua' ? '' : `<div class="row"><span>Lawan</span>${seg('rlevel', 'Tingkat lawan', level, Object.entries(LEVELS).map(([k, v]) => [k, v.n]))}</div>`}<div class="row"><span>Malam</span>${seg('rpas', 'Pasaran', pas, PASARAN.map((p, i) => [i, p.n]))}</div><div class="row"><span>Tempat</span>${seg('rtem', 'Tempat laga', tempat, Object.entries(TEMPAT))}</div><p class="hint" id="mhint"></p>`;
      const best = saved.malam && saved.malam[level], hint = () => { $('#mhint').textContent = (mode === 'suntuk' ? `Bertahan sampai subuh, sekitar 8 menit.${best ? ` Terbaikmu: ${best >= DAWN ? 'selamat sampai subuh' : 'jam ' + jamOf(best)}.` : ''} ` : mode === 'dua' ? 'Satu papan ketik: kiri Q sampai H, kanan U sampai \\. ' : mode === 'tim' ? 'Kamu dan sekutu komputer melawan dua lawan. ' : '') + PASARAN[pas].note; };
      if (mode !== 'dua') bindSeg('#rlevel', v => { level = v; store.set({level}); if (mode === 'suntuk') body(); }); bindSeg('#rpas', v => { pas = +v; hint(); repaint(); }); bindSeg('#rtem', v => { tempat = v; store.set({tempat}); repaint(); }); hint(); const ct = $('#rtem [aria-checked=true]'); if (ct) $('#rtem').scrollLeft = ct.offsetLeft - $('#rtem').offsetLeft - 60;
    }
  };
  bindSeg('#rmode', v => { mode = v; store.set({mode}); body(); repaint(); }); body();
  $('#play').onclick = () => mode === 'lakon' ? tale() : begin(); $('#how').onclick = () => kitab(); $('#army').onclick = () => susun();
}
function tale() {
  wake(); const q = LAKON[lakon];
  openOv(`<p class="no">Lakon ${lakon + 1} dari ${LAKON.length}</p><h2 id="dt">${q.n}</h2><p class="tale">${q.cerita}</p>${q.aturan ? `<p><b>Aturan malam ini.</b> ${q.aturan}</p>` : ''}
    <h3>Yang menunggu di sana</h3><div class="faces">${q.deck.map(k => `<figure><canvas data-k="${k}" data-s="1"></canvas><figcaption>${U[k].n}</figcaption></figure>`).join('')}${q.boss ? `<figure class="bos"><canvas data-k="${q.boss.k}" data-s="1"></canvas><figcaption>${q.boss.n}</figcaption></figure>` : ''}</div>
    <div class="col"><button class="main" id="go">Masuk panggung</button><button class="sub" id="arm">Susun pasukan</button><button class="sub" id="ok">Nanti dulu</button></div>`, '#go');
  $('#go').onclick = begin; $('#arm').onclick = () => susun(tale); $('#ok').onclick = leave;
}
function begin() {
  wake(); closeOv(); place = sceneNow(); G = newGame({mode, level, lakon, deck:myDeck(), aj, jim, mod:mode === 'lakon' ? null : PASARAN[pas].mod}); screen = 'play'; paused = false; endT = acc = tip = lastPh = msgT = tintA = 0; parts = []; fallen = []; flash = null; cam = 0; camHold = 0; document.body.className = 'play';
  $('#tn0').textContent = mode === 'dua' ? 'Pemain 1' : mode === 'tim' ? 'Kubumu' : 'Kamu'; $('#tn1').textContent = mode === 'dua' ? 'Pemain 2' : mode === 'lakon' ? 'Penunggu' : mode === 'suntuk' ? 'Subuh' : 'Lawan'; $('#hp1').setAttribute('aria-label', mode === 'suntuk' ? 'Menuju subuh' : 'Gunungan biru'); document.body.classList.toggle('night', mode === 'suntuk');
  buildPads(); say(mode === 'lakon' ? `${LAKON[lakon].n}. Kirim pasukan pertamamu.` : G.players[1].jim && mode !== 'dua' ? `Malam ${PASARAN[pas].n}. Lawan membawa jimat ${JIMAT[G.players[1].jim].n}.` : `Malam ${PASARAN[pas].n}. ${PASARAN[pas].note}`, 2.6); if (snd.ac && snd.on) { snd.beat = 0; gong(snd.ac.currentTime + .05, .5); } if (document.activeElement) document.activeElement.blur(); if (bg) rebuild();
}
let back = null;
function openOv(html, first) { if ($('#ov').hidden) back = document.activeElement; $('#ov').innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="dt">${html}</div>`; $('#ov').hidden = false; paintCards(); const f = $(first || '#ov button'); f && f.focus({preventScroll:true}); $('.sheet').scrollTop = 0; }
function closeOv() { $('#ov').hidden = true; $('#ov').innerHTML = ''; }
function leave() { closeOv(); if (screen === 'play' && paused) pause(); else if (back && back.isConnected) back.focus(); }
const toMenu = () => { closeOv(); menu(); repaint(); };
function toggles() { return `<button class="sub" data-do="speed">Kecepatan: ${speed}×</button><button class="sub" data-do="sound">Suara: ${snd.on ? 'nyala' : 'mati'}</button><button class="sub" data-do="side">Pindah ke ${dark ? 'sisi dalang (terang)' : 'sisi bayangan (gelap)'}</button>`; }
function pause() { if (screen !== 'play' || G.over >= 0) return; paused = true; openOv(`<h2 id="dt">Laga dijeda</h2><div class="col"><button class="main" id="res">Lanjutkan</button>${toggles()}<button class="sub" id="hlp">Kitab demit</button><button class="sub" id="again">Ulangi laga</button><button class="sub" id="quit">Kembali ke menu</button></div>`, '#res'); $('#res').onclick = resume; $('#hlp').onclick = () => kitab('demit'); $('#again').onclick = begin; $('#quit').onclick = toMenu; }
function resume() { paused = false; closeOv(); wake(); }
function kitab(tab = 'main') {
  const list = {main:`<ul><li>Emas bertambah terus. Pakai untuk mengirim demit; mereka maju dan bertarung sendiri.</li><li>Laga selesai saat salah satu gunungan habis terbakar. Gunungan bisa menembak, jadi jangan maju sendirian.</li><li>Pesugihan menambah emas. Tirakat menguatkan pasukan. Dua ajian pilihanmu gratis, tetapi perlu waktu untuk pulih. Satu jimat memberi berkah sepanjang laga.</li><li>Tiap laga punya tiga babak seperti pertunjukan wayang: Pathet Nem, Sanga (2:00), dan Manyura (4:20). Emas makin deras di tiap babak. Lewat 8:00, gunungan makin mudah roboh.</li><li><b>Lakon</b> berisi 12 malam. Tiap kemenangan membuka dua demit baru. Sisa gununganmu menentukan jumlah kembang: tiga kembang butuh 70 persen.</li><li><b>Semalam suntuk</b>: bertahan dari jam 18.00 sampai subuh. Gunungan lawan selalu menyala lagi, dan tiap jam datang gelombang baru.</li><li>Papan ketik: Q sampai Y dan A sampai H untuk pasukan, Z X C V untuk peningkatan dan ajian, Esc untuk jeda. Lintasannya panjang: geser panggung, gulir roda tetikus, tekan panah kiri dan kanan, atau ketuk peta kecil di bawah panggung untuk melihat bagian lain. Home dan End melompat ke gununganmu dan gunungan lawan.</li></ul>`,
    demit:`<div class="list">${KINDS.map(k => { const d = U[k]; return `<article><canvas data-k="${k}" data-s="0"></canvas><div><h4>${d.n}</h4><p class="from">${d.asal}</p><p>${d.lore}</p><p><b>${d.note}</b></p><p class="st">${d.cost} emas, ${size(d)} sosok. Nyawa ${d.hp}.${d.dmg ? ` ${d.heal ? 'Pulih' : 'Serang'} ${num(d.dmg)}.` : ''}${strong(k) ? ' Unggul atas ' + strong(k) + '.' : ''}</p></div></article>`; }).join('')}</div><p class="foot">Kisah singkat di atas dirangkum dari cerita rakyat; tiap daerah punya versinya sendiri. Kemampuan di game adalah rekaan.</p>`,
    malam:`<h3>Sepuluh ajian</h3><dl>${Object.values(AJI).map(a => `<dt>${a.n}</dt><dd>${a.note} Pulih ${a.cd} detik.</dd>`).join('')}</dl><h3>Delapan jimat</h3><dl>${Object.values(JIMAT).map(a => `<dt>${a.n}</dt><dd>${a.note}</dd>`).join('')}</dl><h3>Lima malam pasaran</h3><dl>${PASARAN.map(p => `<dt>${p.n}</dt><dd>${p.note} Arahnya ${p.arah}.</dd>`).join('')}</dl><p class="foot">Pasaran dihitung dari tanggal di perangkatmu, dan hari Jawa berganti saat matahari terbenam. Pengaruh ajian, jimat, dan pasaran di laga adalah rekaan.</p>`}[tab];
  openOv(`<h2 id="dt">Kitab demit</h2>${seg('rkit', 'Bagian kitab', tab, [['main', 'Cara main'], ['demit', 'Demit'], ['malam', 'Ajian, jimat, malam']])}${list}<div class="col"><button class="main" id="ok">Tutup</button></div>`, '#rkit [aria-checked=true]');
  bindSeg('#rkit', v => kitab(v)); $('#ok').onclick = leave;
}
function susun(then) {
  const story = mode === 'lakon', own = story ? owned() : KINDS, pickd = new Set(myDeck()), max = Math.min(12, own.length); let pair = aj.slice(), charm = jim;
  const tok = k => { const has = own.includes(k); return `<button class="tok" data-k2="${k}" aria-pressed="${pickd.has(k)}"${has ? '' : ' disabled'} title="${U[k].note}"><canvas data-k="${k}" data-s="0"></canvas><span class="nm">${U[k].n}</span><span class="pr">${has ? U[k].cost + ' emas' : 'Lakon ' + (LAKON.findIndex(q => q.unlock.includes(k)) + 1)}</span></button>`; };
  const tier = (n, lo, hi) => `<h3>${n}</h3><div class="pool">${KINDS.filter(k => U[k].cost >= lo && U[k].cost < hi).map(tok).join('')}</div>`;
  openOv(`<h2 id="dt">Susun pasukan</h2><p>Pakai susunan siap jadi, atau racik sendiri di bawahnya.</p><div class="chips">${Object.entries(PRESET).map(([k, p]) => `<button class="chip" data-p="${k}">${p.n}</button>`).join('')}<button class="chip" id="acak">Acak</button></div>
    ${tier('Murah', 0, 80)}${tier('Menengah', 80, 180)}${tier('Besar', 180, 999)}
    <h3>Dua ajian</h3><div class="spells">${Object.entries(AJI).map(([k, a]) => `<button class="tok sp" data-j="${k}"><span class="nm">${a.n}</span><span>${a.note}</span></button>`).join('')}</div>
    <h3>Satu jimat</h3><div class="spells">${Object.entries(JIMAT).map(([k, a]) => `<button class="tok sp" data-m="${k}"><span class="nm">${a.n}</span><span>${a.note}</span></button>`).join('')}</div>
    <div class="dock"><p id="cnt" role="status"></p><button class="main" id="ok">Simpan</button></div>`, '#ok');
  const press = (a, f) => document.querySelectorAll(`[data-${a}]`).forEach(b => b.setAttribute('aria-pressed', f(b.getAttribute('data-' + a))));
  const show = m => { $('#cnt').textContent = m || `${pickd.size} dari ${max} demit. ${pair.map(x => AJI[x].n).join(' dan ')}, jimat ${JIMAT[charm].n}.`; press('k2', k => pickd.has(k)); press('j', k => pair.includes(k)); press('m', k => k === charm); };
  const fill = d => { const L = [...d.filter(k => own.includes(k)), ...basic(own)]; pickd.clear(); for (const k of L) if (pickd.size < max) pickd.add(k); };
  document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const p = PRESET[b.dataset.p]; fill(p.d); pair = p.a.slice(); charm = p.j; show(); });
  document.querySelectorAll('[data-k2]').forEach(b => b.onclick = () => { const k = b.dataset.k2; if (pickd.has(k)) { if (pickd.size <= 4) return show('Sisakan paling sedikit empat demit.'); pickd.delete(k); show(`${pickd.size} dari ${max} demit. ${U[k].n} keluar.`); } else if (pickd.size >= max) show('Sudah penuh. Keluarkan satu dulu, lalu pilih penggantinya.'); else { pickd.add(k); show(`${pickd.size} dari ${max} demit. ${U[k].n}: ${U[k].note}`); } });
  document.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { const k = b.dataset.j; if (!pair.includes(k)) pair = [pair[1], k]; show(); });
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { charm = b.dataset.m; show(); });
  $('#acak').onclick = () => { fill(story ? own.slice().sort(() => Math.random() - .5) : randomDeck(Math.random)); pair = randomAji(Math.random); charm = randomJimat(Math.random); show(); };
  $('#ok').onclick = () => { const d = byCost([...pickd]); aj = pair; jim = charm; if (story) cdeck = d; else deck = d; store.set({...(story ? {cdeck} : {deck}), aj, jim}); if (typeof then === 'function') then(); else leave(); }; show();
}
function finish() {
  const win = G.over, solo = mode !== 'dua', me = win === 0, left = G.base[0].hp / G.base[0].m, sum = (s, f) => Math.round(G.players.filter(p => p.s === s).reduce((n, p) => n + p[f], 0)); let extra = '', title = solo ? (me ? 'Kamu menang' : 'Gununganmu roboh') : 'Pemain ' + (win + 1) + ' menang', line = solo && !me ? 'Lihat siapa yang paling merepotkan, lalu siapkan penangkalnya.' : 'Kayon ditancapkan, pertunjukan selesai.', next = false;
  if (solo) { saved.games = (saved.games || 0) + 1; if (me) saved.wins = (saved.wins || 0) + 1; store.set({games:saved.games, wins:saved.wins || 0}); }
  if (mode === 'suntuk') { const m = saved.malam = {...(saved.malam || {})}; m[level] = Math.max(m[level] || 0, Math.min(DAWN, G.t)); store.set({malam:m}); title = me ? 'Selamat sampai subuh' : `Roboh jam ${jamOf(G.t)}`; line = me ? `Ayam berkokok dan semua demit bubar. Gunungan lawan sempat kamu robohkan ${G.flares || 0} kali.` : 'Subuh belum datang. Coba lagi dengan susunan lain.'; }
  if (mode === 'lakon' && me) {
    const n = left >= .7 ? 3 : left >= .35 ? 2 : 1, q = LAKON[lakon], fresh = !done[lakon]; done[lakon] = Math.max(done[lakon] || 0, n); if (fresh) for (const k of q.unlock) if (!cdeck.includes(k) && cdeck.length < 12) cdeck = byCost([...cdeck, k]); store.set({done, cdeck}); next = lakon < LAKON.length - 1;
    title = lakon === LAKON.length - 1 ? 'Lakon tamat' : 'Penunggu menyerah'; line = lakon === LAKON.length - 1 ? 'Kawah kembali sunyi. Semua janji sudah dilunasi.' : `${q.n} aman sampai malam berikutnya.`;
    extra = `<div class="won">${bunga(n)}${fresh ? q.unlock.map(k => `<figure><canvas data-k="${k}" data-s="0"></canvas><figcaption><b>${U[k].n} ikut denganmu.</b> ${U[k].note}</figcaption></figure>`).join('') : ''}</div>`;
  }
  sfx(!solo || me ? 'win' : 'lose');
  openOv(`<h2 id="dt">${title}</h2><p>${line} Laga berlangsung ${mmss(G.t)}.</p>${extra}
    <table><thead><tr><th></th><th>${$('#tn0').textContent}</th><th>${mode === 'suntuk' ? 'Lawan' : $('#tn1').textContent}</th></tr></thead><tbody>${[['Sosok dikirim', 'sent'], ['Lawan gugur', 'kills'], ['Emas untuk pasukan', 'spent'], ['Emas hasil curian', 'stolen']].map(([l, f]) => `<tr><td>${l}</td><td>${sum(0, f)}</td><td>${sum(1, f)}</td></tr>`).join('')}</tbody></table>
    <div class="col">${next ? '<button class="main" id="next">Lakon berikutnya</button>' : ''}<button class="${next ? 'sub' : 'main'}" id="again">Main lagi</button><button class="sub" id="arm">Susun pasukan</button><button class="sub" id="quit">Kembali ke menu</button></div>`, next ? '#next' : '#again');
  $('#again').onclick = begin; $('#quit').onclick = toMenu; $('#arm').onclick = () => { toMenu(); susun(mode === 'lakon' ? tale : 0); }; if (next) $('#next').onclick = () => { lakon++; toMenu(); tale(); };
}
function setBtns() { $('#bspeed').textContent = speed + '×'; $('#bsound').innerHTML = svg(snd.on ? 'on' : 'off'); $('#bsound').setAttribute('aria-label', snd.on ? 'Matikan suara' : 'Nyalakan suara'); $('#bside').setAttribute('aria-label', dark ? 'Pindah ke sisi dalang, terang' : 'Pindah ke sisi bayangan, gelap'); }
const DO = {
  speed() { speed = speed === 1 ? 2 : 1; }, sound() { snd.on = !snd.on; store.set({sound:snd.on}); if (snd.on) wake(); else if (snd.ac) snd.ac.suspend().catch(() => {}); },
  side() { root.dataset.side = dark ? 'dalang' : 'bayangan'; rebuild(); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b) return; DO[b.dataset.do](); setBtns(); if (b.closest('.sheet')) { const k = b.dataset.do; pause(); const q = $(`.sheet [data-do="${k}"]`); q && q.focus(); } });
$('#bpause').innerHTML = svg('pause'); $('#bside').innerHTML = svg('side'); $('#bpause').onclick = pause;
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const shown = !$('#ov').hidden;
  if (e.key === 'Escape') { if (shown) { if ($('#ok')) leave(); else if (paused) resume(); } else pause(); e.preventDefault(); return; }
  if (shown) { if (e.key === 'Tab') { const f = [...$('#ov').querySelectorAll('button:not([disabled]):not([tabindex="-1"])')], a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { z.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); } } return; }
  if (screen !== 'play' || e.repeat) return;
  for (const s of mode === 'dua' ? [0, 1] : [0]) { const a = keymap[s][e.code]; if (a) { act(s, a); e.preventDefault(); } }
});
let drag = null;
const pan = dx => { cam = Math.max(0, Math.min(WORLD - W / Z, cam + dx)); camHold = 4; };
cv.addEventListener('wheel', e => { if (!G) return; const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; pan(d * (e.deltaMode ? 30 : 1) / Z); e.preventDefault(); }, {passive:false});
addEventListener('keydown', e => { if (!$('#ov').hidden || e.ctrlKey || e.metaKey || e.altKey || !G) return; const vw = W / Z, k = {ArrowLeft:-vw * .4, ArrowRight:vw * .4, Home:-WORLD, End:WORLD}[e.key]; if (k) { pan(k); e.preventDefault(); } });
cv.addEventListener('pointerdown', e => { const y = e.offsetY; if (W / Z >= WORLD - 4) return; if (y > H - 28) { cam = Math.max(0, Math.min(WORLD - W / Z, (e.offsetX - 12) / (W - 24) * WORLD - W / Z / 2)); camHold = 4; drag = {mini:1}; } else drag = {x:e.clientX, c:cam}; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (!drag) return; if (drag.mini) cam = Math.max(0, Math.min(WORLD - W / Z, (e.offsetX - 12) / (W - 24) * WORLD - W / Z / 2)); else cam = Math.max(0, Math.min(WORLD - W / Z, drag.c - (e.clientX - drag.x) / Z)); camHold = 4; });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => drag = null);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if ($('#ov').hidden) pause(); if (snd.ac) snd.ac.suspend().catch(() => {}); } else if (snd.on && snd.ac) wake(); });
let rz; const sizer = new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(rebuild, bg ? 80 : 0); }); sizer.observe(cv.parentElement);
const themer = new MutationObserver(() => { if (themeDark() !== dark) { rebuild(); setBtns(); } }); themer.observe(root, {attributes:true, attributeFilter:['data-theme']});
darkMq.addEventListener('change', () => { rebuild(); setBtns(); });

// ---------- Boot; keep a running match across a page refresh by the host ----------
const hot = window.claude && window.claude.hot;
function boot(s) {
  if (s && s.v === 3 && s.G && s.G.units && s.screen === 'play' && s.G.over < 0 && MODES[s.mode]) {
    mode = s.mode; level = s.level; lakon = s.lakon; pas = s.pas; begin(); Object.assign(G, s.G, {shots:[], ev:[], rnd:Math.random}); for (const u of G.units) { u.t = null; u.px = u.x; u.py = u.y; } buildPads(); lastPh = pathetOf(G); tip = TIPS.length; rebuild(); pause();
  } else { menu(); rebuild(); }
  setBtns(); requestAnimationFrame(frame);
}
try { if (hot && hot.snapshot) hot.snapshot(() => { const {units, shots, ev, rnd, ...rest} = G; return {v:3, screen, mode, level, lakon, pas, G:{...rest, units:units.map(u => ({...u, t:null}))}}; }); } catch {}
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
