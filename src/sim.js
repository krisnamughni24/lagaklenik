// ---------- Battle simulation (pure logic, no DOM) ----------
// LANE stretches the field, MUL multiplies every summon; gold values below stay per card
const LANE = 4, MUL = 4, SEG = 1200, WORLD = SEG * LANE, DEPTH = 120, STEP = 1 / 30, CAP = 85 * MUL, BASE_X = 62, BASE_HP = 2600 * MUL, MARCH = 1.5;

// tag = what the spirit counts as; vs = damage multipliers against tags; el = element
const U = {
  tuyul:    {n:'Tuyul', cost:25, count:6, hp:30, dmg:5, cd:.7, range:15, spd:66, r:7, tag:'kecil', steal:1, vs:{jauh:1.3}, asal:'Jawa', note:'Gerombolan bocah botak. Tiap pukulan mencuri 1 emas lawan.', lore:'Makhluk kecil berkepala gundul yang konon dipelihara orang untuk mencuri uang tetangga.'},
  jenglot:  {n:'Jenglot', cost:45, count:4, hp:44, dmg:8, cd:.6, range:14, spd:58, r:6, tag:'kecil', leech:.5, vs:{besar:1.9}, asal:'Jawa, Bali, Kalimantan', note:'Kecil dan haus darah. Gigitannya memulihkan diri dan menyiksa yang besar.', lore:'Sosok mungil mirip boneka kering berambut panjang, dipercaya menyimpan daya gaib.'},
  pocong:   {n:'Pocong', cost:45, count:3, hp:92, dmg:10, cd:1, range:18, spd:40, r:9, tag:'arwah', rise:.5, vs:{kecil:1.2}, asal:'Jawa', note:'Garis depan murah. Sekali roboh, ia bangkit lagi dengan separuh nyawa.', lore:'Arwah berkain kafan yang melompat karena ikatannya belum dilepas.'},
  api:      {n:'Banaspati', cost:60, count:2, hp:46, dmg:58, cd:1, range:16, spd:84, r:9, tag:'kecil', boom:52, el:'api', vs:{besar:.7, pusaka:1.2}, asal:'Jawa, Kalimantan', note:'Kepala api yang meledak di tengah kerumunan.', lore:'Bola api berwajah yang melayang di tempat sunyi dan mengejar orang lewat.'},
  kunti:    {n:'Kuntilanak', cost:70, count:2, hp:50, dmg:13, cd:1.3, range:200, spd:46, r:8, tag:'jauh', air:1, shot:'jerit', slow:1.3, vs:{terbang:2}, asal:'Jawa, Sumatra, Kalimantan', note:'Tawanya menyerang dari jauh, melambatkan, dan menjangkau yang terbang.', lore:'Perempuan bergaun putih berambut panjang. Makin pelan tawanya, konon makin dekat ia berada.'},
  sundel:   {n:'Sundel Bolong', cost:80, count:1, hp:215, dmg:24, cd:.55, range:20, spd:78, r:9, tag:'arwah', hunt:1, dodge:.25, vs:{jauh:2, arwah:1.1}, asal:'Jawa', note:'Menyelinap memburu penyerang jauh. Seperempat serangan lewat begitu saja di lubang punggungnya.', lore:'Arwah perempuan dengan lubang di punggung yang ditutupi rambut panjang.'},
  jelang:   {n:'Jelangkung', cost:85, count:1, hp:120, dmg:0, cd:1, range:0, spd:40, r:9, tag:'jauh', summon:4.2, vs:{}, asal:'Jawa', note:'Tidak menyerang. Terus memanggil arwah liar selama masih berdiri.', lore:'Boneka batok kelapa dan bambu untuk permainan memanggil arwah.'},
  santet:   {n:'Dukun Santet', cost:90, count:1, hp:78, dmg:6, cd:1.7, range:235, spd:36, r:9, tag:'jauh', air:1, shot:'jarum', dot:17, vs:{}, asal:'Jawa', note:'Jarum kirimannya menggerogoti nyawa pelan-pelan. Ampuh untuk raksasa.', lore:'Orang berilmu hitam yang mengirim sakit dari jauh lewat boneka dan benda tajam.'},
  kunci:    {n:'Juru Kunci', cost:85, count:1, hp:100, dmg:21, cd:1, range:150, spd:42, r:8, tag:'jauh', heal:1, vs:{}, asal:'Jawa', note:'Tidak menyerang. Asap kemenyannya memulihkan kawan di sekitarnya.', lore:'Penjaga makam keramat. Dialah manusia yang paling paham adat para penunggu.'},
  babi:     {n:'Babi Ngepet', cost:95, count:2, hp:165, dmg:17, cd:.9, range:22, spd:90, r:13, tag:'besar', charge:1, loot:2, vs:{jauh:1.4, kecil:1.2}, asal:'Jawa', note:'Menyeruduk sampai terpental. Tiap serangan membawa pulang 2 emas.', lore:'Manusia yang berubah menjadi babi hutan demi pesugihan, sementara kawannya menjaga nyala lilin.'},
  parakang: {n:'Parakang', cost:105, count:1, hp:320, dmg:27, cd:.85, range:20, spd:58, r:13, tag:'arwah', leech:.45, vs:{arwah:1.25}, asal:'Sulawesi Selatan', note:'Petarung ulet. Separuh luka yang ia buat kembali menjadi nyawanya.', lore:'Dalam cerita Bugis dan Makassar, manusia berilmu yang malamnya berganti wujud dan menghisap daya hidup.'},
  wewe:     {n:'Wewe Gombel', cost:115, count:1, hp:290, dmg:20, cd:1.1, range:26, spd:40, r:13, tag:'arwah', hook:5, vs:{kecil:1.3}, asal:'Semarang, Jawa Tengah', note:'Menculik satu lawan dari barisan belakang ke hadapannya.', lore:'Arwah perempuan tua yang konon membawa anak terlantar, lalu merawatnya sampai orang tuanya sadar.'},
  cindaku:  {n:'Cindaku', cost:125, count:1, hp:330, dmg:33, cd:.7, range:22, spd:88, r:13, tag:'besar', charge:1, vs:{jauh:1.5, arwah:1.1}, asal:'Kerinci, Jambi', note:'Manusia harimau. Terkaman pertamanya tiga kali lipat.', lore:'Manusia setengah harimau dari Kerinci yang menjaga janji antara manusia dan rimba.'},
  kuyang:   {n:'Kuyang', cost:140, count:1, hp:178, dmg:25, cd:1, range:26, spd:92, r:12, tag:'terbang', air:1, fly:1, leech:.35, splash:18, vs:{jauh:.9}, asal:'Kalimantan', note:'Kepala terbang. Hanya bisa dikenai serangan jauh dan sesama yang terbang.', lore:'Perempuan berilmu yang kepalanya lepas dan terbang pada malam hari.'},
  leak:     {n:'Leak', cost:145, count:1, hp:100, dmg:27, cd:1.75, range:190, spd:38, r:10, tag:'jauh', air:1, shot:'api', splash:44, el:'api', vs:{kecil:1.5, arwah:1.1}, asal:'Bali', note:'Melempar bola api yang membakar kerumunan.', lore:'Orang berilmu yang malamnya berubah rupa, sering terlihat sebagai nyala api.'},
  suanggi:  {n:'Suanggi', cost:175, count:1, hp:135, dmg:15, cd:1.4, range:180, spd:38, r:10, tag:'jauh', air:1, shot:'mata', possess:7.5, vs:{}, asal:'Maluku, NTT, Papua', note:'Merasuki satu lawan sehingga berbalik membelamu selama 7 detik.', lore:'Sosok pembawa celaka dalam cerita Indonesia timur, kadang berwujud burung hantu.'},
  gender:   {n:'Genderuwo', cost:225, count:1, hp:800, dmg:46, cd:1.5, range:34, spd:33, r:21, tag:'besar', splash:34, stun:.45, vs:{pusaka:1.3}, asal:'Jawa', note:'Raksasa berbulu. Hantamannya kena beberapa lawan dan membuat pusing.', lore:'Makhluk besar berbulu hitam penunggu pohon rindang dan bangunan tua.'},
  begu:     {n:'Begu Ganjang', cost:240, count:1, hp:470, dmg:30, cd:1.15, range:44, spd:34, r:14, tag:'besar', grow:1, splash:26, vs:{}, asal:'Tanah Batak, Sumatra Utara', note:'Terus meninggi selama hidup. Makin lama dibiarkan, makin kuat.', lore:'Hantu panjang yang makin dilihat makin tinggi.'},
  ijo:      {n:'Buto Ijo', cost:330, count:1, hp:1380, dmg:70, cd:1.7, range:40, spd:30, r:27, tag:'besar', splash:46, knock:130, vs:{pusaka:1.9}, asal:'Jawa', note:'Raksasa hijau perobohan gunungan. Tinjunya mementalkan barisan.', lore:'Raksasa hijau bertaring yang dalam cerita rakyat menagih janji orang serakah.'},
  andong:   {n:'Andong Pocong', cost:400, count:1, hp:1250, dmg:52, cd:1.3, range:42, spd:48, r:30, tag:'besar', splash:48, cargo:5, knock:90, vs:{pusaka:1.5, kecil:1.2}, asal:'Jawa Timur', note:'Kereta hantu. Saat hancur, lima pocong melompat keluar.', lore:'Andong tanpa kusir yang datang bersama bunyi lonceng, ramai diceritakan di Sidoarjo sekitar 2007.'},
  glundung: {n:'Glundung Pringis', cost:40, count:2, hp:105, dmg:17, cd:1, range:8, spd:74, r:10, tag:'kecil', roll:1, vs:{kecil:1.5, pusaka:2}, asal:'Jawa', note:'Menggelinding menembus barisan, melukai semua yang dilewati, lalu menabrak gunungan.', lore:'Kepala tanpa badan yang menggelinding di kebun sambil meringis lebar.'},
  ebu:      {n:'Ebu Gogo', cost:55, count:4, hp:58, dmg:8.5, cd:.75, range:15, spd:60, r:8, tag:'kecil', eat:1, vs:{arwah:1.2}, asal:'Flores, NTT', note:'Gerombolan rakus. Tiap kali menjatuhkan lawan, ia pulih penuh dan makin kuat.', lore:'Orang kecil berbulu dari cerita Nage di Flores. Namanya berarti nenek pemakan segala.'},
  memedi:   {n:'Memedi Sawah', cost:60, count:1, hp:430, dmg:5, cd:1.2, range:20, spd:40, r:12, tag:'arwah', taunt:150, vs:{}, asal:'Jawa', note:'Memancing semua lawan di dekatnya untuk menyerang dirinya.', lore:'Orang-orangan sawah yang konon dihuni penunggu saat malam turun.'},
  bunian:   {n:'Orang Bunian', cost:75, count:2, hp:92, dmg:19, cd:.8, range:18, spd:62, r:8, tag:'arwah', stealth:1, vs:{jauh:1.4}, asal:'Sumatra', note:'Tak terlihat sampai menyerang. Pukulan pertamanya tiga kali lipat.', lore:'Penghuni halus rimba yang rupanya seperti manusia dan hidup di kampung yang tak tampak.'},
  samak:    {n:'Lulun Samak', cost:85, count:1, hp:270, dmg:15, cd:1, range:24, spd:46, r:14, tag:'arwah', snare:5.5, vs:{}, asal:'Jawa Barat', note:'Menggulung satu lawan sampai tak berkutik selama 2,5 detik.', lore:'Tikar yang mengambang di air, lalu menggulung anak yang terlalu lama bermain.'},
  aul:      {n:'Aul', cost:100, count:1, hp:250, dmg:22, cd:.8, range:20, spd:66, r:12, tag:'arwah', howl:6, vs:{kecil:1.3}, asal:'Jawa Barat', note:'Lolongannya membuat kawan di sekitarnya menyerang dan bergerak lebih cepat.', lore:'Perpaduan manusia dan ajag, anjing hutan, dalam cerita Sunda.'},
  banyu:    {n:'Antu Banyu', cost:110, count:1, hp:400, dmg:20, cd:1, range:24, spd:42, r:14, tag:'arwah', chill:85, regen:9, vs:{}, asal:'Sumatra Selatan', note:'Hawa airnya melambatkan semua lawan di dekatnya, dan lukanya pulih sendiri.', lore:'Penghuni Sungai Musi yang menyeret orang dari tepian.'},
  ular:     {n:'Siluman Ular', cost:120, count:1, hp:355, dmg:16, cd:.9, range:34, spd:60, r:13, tag:'arwah', dot:16, vs:{}, asal:'Jawa', note:'Gigitan berbisa yang terus menggerogoti, paling ampuh untuk yang besar.', lore:'Perempuan setengah ular penunggu sendang, sering muncul dalam kisah pesugihan.'},
  ahool:    {n:'Ahool', cost:135, count:1, hp:150, dmg:15, cd:1.35, range:120, spd:74, r:13, tag:'terbang', air:1, fly:1, shot:'jerit', splash:38, slow:.9, vs:{}, asal:'Jawa Barat', note:'Terbang dan menjerit dari udara, melukai serta melambatkan kerumunan.', lore:'Kelelawar raksasa dari hutan Gunung Salak, dinamai dari bunyi suaranya.'},
  celuluk:  {n:'Celuluk', cost:130, count:1, hp:385, dmg:24, cd:1, range:24, spd:46, r:13, tag:'arwah', fear:6.5, vs:{}, asal:'Bali', note:'Tawanya membuat lawan di dekatnya lari ketakutan.', lore:'Leak berkepala botak dengan tawa menyeramkan. Konon ia sendiri sebenarnya penakut.'},
  lampor:   {n:'Lampor', cost:215, count:1, hp:430, dmg:20, cd:1.2, range:30, spd:50, r:20, tag:'terbang', air:1, fly:1, splash:26, drop:4.5, vs:{}, asal:'Jawa', note:'Keranda terbang yang terus menjatuhkan arwah ke barisan lawan.', lore:'Keranda yang melayang di atas kampung. Orang dulu dilarang keluar saat ia lewat.'},
  gerasi:   {n:'Antu Gerasi', cost:300, count:1, hp:690, dmg:66, cd:1.9, range:185, spd:30, r:24, tag:'besar', air:1, shot:'lembing', vs:{besar:1.5, terbang:1.4}, asal:'Kalimantan (Iban)', note:'Raksasa pemburu. Lembingnya menembus yang besar dan yang terbang dari jauh.', lore:'Raksasa berbulu bermata besar dalam cerita Iban, dikenal sebagai pemburu.'},
  arwah:    {n:'Arwah Liar', cost:14, count:1, hp:30, dmg:6.5, cd:.8, range:16, spd:60, r:7, tag:'arwah', hidden:1, vs:{}, asal:'', note:'', lore:''}
};
const size = d => d.count * MUL, unitCost = d => d.cost / (d.count * MUL);   // one figure's share of its card
const KINDS = Object.keys(U).filter(k => !U[k].hidden).sort((a, b) => U[a].cost - U[b].cost);
const DECK = ['tuyul', 'pocong', 'api', 'kunti', 'sundel', 'santet', 'kunci', 'babi', 'kuyang', 'leak', 'gender', 'andong'];
const byCost = d => d.slice().sort((a, b) => U[a].cost - U[b].cost);

// Spells: every player brings two
const AJI = {
  ngampar:  {n:'Gelap Ngampar', s:'Ngampar', cd:45, note:'Bentakan yang menghempaskan semua lawan di dekat gununganmu.'},
  sekilan:  {n:'Lembu Sekilan', s:'Sekilan', cd:55, note:'Selama 7 detik pasukanmu hanya menerima sepertiga luka.'},
  rontek:   {n:'Rawarontek', s:'Rontek', cd:60, note:'Selama 8 detik pasukanmu yang gugur langsung bangkit sekali lagi.'},
  teluh:    {n:'Teluh', s:'Teluh', cd:50, note:'Kirim sakit ke 32 lawan terkuat di panggung.'},
  sirep:    {n:'Sirep', s:'Sirep', cd:60, note:'Tidurkan semua lawan 3 detik. Raksasa hanya setengahnya.'},
  kesurupan:{n:'Kesurupan', s:'Kesurupan', cd:55, note:'Selama 7 detik pasukanmu menyerang dan bergerak jauh lebih cepat.'},
  halimun:  {n:'Halimunan', s:'Halimun', cd:60, note:'Selama 4 detik pasukanmu tak bisa dijadikan sasaran.'},
  kemenyan: {n:'Asap Kemenyan', s:'Kemenyan', cd:50, note:'Semua pasukanmu pulih sepertiga nyawa.'},
  sajen:    {n:'Sesajen', s:'Sesajen', cd:50, note:'Dapat 80 emas seketika, makin banyak di babak berikutnya.'},
  pelet:    {n:'Pelet', s:'Pelet', cd:65, note:'Dua belas lawan terdepan jatuh hati dan membelamu 10 detik.'}
};
// Charms: one passive blessing per player
const JIMAT = {
  akik:  {n:'Batu Akik', note:'Mulai dengan 90 emas lebih banyak.'},
  keris: {n:'Keris Luk Tujuh', note:'Semua serangan pasukanmu 10 persen lebih sakit.'},
  mori:  {n:'Kain Mori', note:'Semua pasukanmu bernyawa 12 persen lebih banyak.'},
  lilin: {n:'Lilin Pesugihan', note:'Emas dari lawan yang gugur menjadi dua kali lipat.'},
  susuk: {n:'Susuk', note:'Sekitar satu dari dua belas serangan ke pasukanmu meleset.'},
  kendi: {n:'Kendi Tirta', note:'Ajianmu pulih 25 persen lebih cepat.'},
  bunga: {n:'Kembang Setaman', note:'Gununganmu memulihkan diri pelan-pelan.'},
  paku:  {n:'Paku Emas', note:'Gununganmu menembak hampir dua kali lebih cepat dan lebih jauh.'}
};
// Ready-made line-ups for people who do not want to build one
const PRESET = {
  seimbang:{n:'Seimbang', d:DECK, a:['ngampar', 'rontek'], j:'akik'},
  kilat:   {n:'Serbu cepat', d:['tuyul', 'glundung', 'jenglot', 'pocong', 'api', 'ebu', 'bunian', 'sundel', 'babi', 'aul', 'cindaku', 'kuyang'], a:['kesurupan', 'halimun'], j:'keris'},
  raksasa: {n:'Serba raksasa', d:['tuyul', 'pocong', 'memedi', 'kunci', 'santet', 'kunti', 'banyu', 'gender', 'begu', 'gerasi', 'ijo', 'andong'], a:['sekilan', 'kemenyan'], j:'mori'},
  jauh:    {n:'Serang dari jauh', d:['pocong', 'memedi', 'kunti', 'santet', 'kunci', 'samak', 'banyu', 'leak', 'ahool', 'celuluk', 'suanggi', 'gerasi'], a:['sirep', 'teluh'], j:'paku'},
  langit:  {n:'Penguasa langit', d:['tuyul', 'pocong', 'api', 'memedi', 'kunti', 'kunci', 'aul', 'ular', 'ahool', 'kuyang', 'lampor', 'begu'], a:['rontek', 'kemenyan'], j:'kendi'},
  culas:   {n:'Serba licik', d:['tuyul', 'jenglot', 'pocong', 'bunian', 'jelang', 'santet', 'babi', 'samak', 'wewe', 'celuluk', 'suanggi', 'lampor'], a:['pelet', 'sajen'], j:'lilin'}
};
// The five-day market week colours each night
const PASARAN = [
  {n:'Legi',   arah:'timur, putih',   note:'Rezeki manis: emas mengalir 20 persen lebih deras.', mod:{inc:1.2}},
  {n:'Pahing', arah:'selatan, merah', note:'Malam panas: serangan api 40 persen lebih sakit.', mod:{fire:1.4}},
  {n:'Pon',    arah:'barat, kuning',  note:'Malam teduh: pemulihan dua kali lipat.', mod:{heal:2}},
  {n:'Wage',   arah:'utara, hitam',   note:'Malam gelap: jarak serangan jauh berkurang seperempat.', mod:{range:.75}},
  {n:'Kliwon', arah:'tengah, aneka warna', note:'Malam keramat: ajian pulih 40 persen lebih cepat dan semua bergerak lebih gesit.', mod:{pcd:1.4, spd:1.12}}
];
// The three traditional parts of an all-night wayang show drive the economy.
const PATHET = [{n:'Pathet Nem', t:0, inc:1}, {n:'Pathet Sanga', t:120, inc:1.55}, {n:'Pathet Manyura', t:260, inc:2.3}];
const LUMBUNG = [50, 80, 120, 170, 230, 300], PANDAI = [90, 150, 220, 300, 400];
const BASE_INC = 6.5, LUM_INC = 1.9, REACH = 380, DAWN = 480;
const LEVELS = {
  mudah:  {n:'Mudah',  think:2.6, noise:1.1, inc:.78, power:.35},
  sedang: {n:'Sedang', think:1.5, noise:.5,  inc:1,   power:.7},
  sulit:  {n:'Sulit',  think:.8,  noise:.2,  inc:1.2, power:1},
  angker: {n:'Angker', think:.45, noise:.08, inc:1.42, power:1}
};
const FREE = ['tuyul', 'pocong', 'api', 'kunti', 'sundel', 'kunci', 'babi', 'gender'];
// Story mode. unlock = spirit that joins after the win
const L = (think, noise, inc, power) => ({think, noise, inc, power});
const LAKON = [
  {n:'Kebon Pisang', scene:'kebon', ai:L(2.8, 1.1, .68, .2), deck:['tuyul', 'pocong', 'api'], aj:['ngampar'], hp:.85, unlock:['jelang', 'glundung'], cerita:'Sudah tujuh malam ada yang mengetuk pintu dapur. Jejak kecilnya berakhir di kebon pisang belakang rumah.'},
  {n:'Perempatan Sepi', scene:'omah', ai:L(2.5, 1, .74, .3), deck:['pocong', 'kunti', 'tuyul', 'glundung', 'sundel'], aj:['sirep'], hp:.8, unlock:['jenglot', 'memedi'], cerita:'Di perempatan ini sesajen tak pernah utuh sampai pagi. Malam ini kamu menunggu siapa yang mengambilnya.'},
  {n:'Beringin Kembar', scene:'ringin', ai:L(2.3, .9, .8, .4), deck:['kunti', 'pocong', 'memedi', 'babi', 'jenglot', 'gender'], aj:['ngampar'], hp:.85, unlock:['santet', 'ebu'], mod:{range:.85}, aturan:'Daun rimbun menghalangi: jarak serangan jauh berkurang sedikit.', cerita:'Dua beringin itu ditanam pada hari yang sama. Yang satu sudah lama mati, tetapi daunnya tetap hijau.'},
  {n:'Kuburan Keramat', scene:'kubur', ai:L(2.1, .8, .85, .5), deck:['pocong', 'jelang', 'kunti', 'sundel', 'bunian', 'gender'], aj:['rontek'], hp:.9, unlock:['wewe', 'bunian'], boss:{k:'gender', n:'Mbah Genderuwo', hp:2}, cerita:'Juru kunci lama berpesan satu hal: jangan pulang sebelum yang paling besar ikut pulang.'},
  {n:'Malam Tanpa Bulan', scene:'kubur', ai:L(2, .75, .92, .55), deck:['tuyul', 'jenglot', 'santet', 'sundel', 'aul', 'wewe', 'babi'], aj:['sajen'], hp:.95, unlock:['parakang', 'aul'], mod:{inc:1.35}, aturan:'Malam pesugihan: emas kedua kubu lebih deras.', cerita:'Lampu minyak padam serentak satu kampung. Yang masih menyala hanya sebatang lilin di rumah juragan.'},
  {n:'Rawa Lepas', scene:'rawa', ai:L(1.8, .65, .98, .6), deck:['kuyang', 'banyu', 'kunti', 'jenglot', 'api', 'pocong', 'santet'], aj:['sirep'], hp:1, unlock:['kuyang', 'banyu'], cerita:'Penduduk rumah panggung menaruh duri di bawah lantai. Sesuatu suka terbang rendah di atas air.'},
  {n:'Rimba Kerinci', scene:'rimba', ai:L(1.8, .65, .95, .6), deck:['cindaku', 'bunian', 'samak', 'babi', 'kunti', 'pocong', 'wewe'], aj:['halimun'], hp:1, unlock:['cindaku', 'samak'], mod:{spd:1.12}, aturan:'Bau darah di udara: semua bergerak lebih gesit.', cerita:'Ada janji lama antara kampung dan rimba. Seseorang melanggarnya, dan jejak di tanah basah itu setengah manusia.'},
  {n:'Pohon Enau Tua', scene:'rimba', ai:L(2.1, .8, .72, .5), deck:['begu', 'memedi', 'jenglot', 'santet', 'pocong', 'cindaku', 'kunti'], aj:['teluh'], hp:.95, unlock:['begu', 'ahool'], boss:{k:'begu', n:'Begu Tertua', hp:1}, cerita:'Jangan mendongak, kata mereka. Semakin tinggi kamu melihat, semakin tinggi ia berdiri.'},
  {n:'Setra Malam', scene:'setra', ai:L(1.7, .6, .86, .6), deck:['leak', 'celuluk', 'api', 'sundel', 'kuyang', 'kunci', 'pocong'], aj:['pelet'], hp:1.05, unlock:['leak', 'celuluk'], mod:{fire:1.2}, aturan:'Malam penuh nyala: serangan api lebih sakit.', cerita:'Api kecil menari di batas desa tanpa kayu dan tanpa asap. Satu per satu, mereka mulai berwajah.'},
  {n:'Pesisir Timur', scene:'pesisir', ai:L(1.6, .55, .89, .65), deck:['suanggi', 'ebu', 'parakang', 'wewe', 'kunti', 'ular', 'pocong'], aj:['pelet', 'sirep'], hp:1.1, unlock:['suanggi', 'ular'], cerita:'Burung hantu memanggil tiga kali dari arah laut. Kawanmu yang berdiri di sebelah tiba-tiba menatapmu dengan mata lain.'},
  {n:'Andong Jam Dua', scene:'omah', ai:L(1.3, .45, .95, .75), deck:['andong', 'lampor', 'pocong', 'jelang', 'santet', 'kunci', 'sundel'], aj:['rontek', 'ngampar'], hp:1.15, unlock:['andong', 'lampor'], cerita:'Mula-mula loncengnya, lalu derap kaki kuda, lalu sunyi. Kusirnya tidak pernah ada.'},
  {n:'Puncak Pesugihan', scene:'kawah', ai:L(1.4, .5, .8, .65), deck:['ijo', 'gerasi', 'tuyul', 'babi', 'leak', 'kuyang', 'santet', 'pocong', 'kunti'], aj:['teluh', 'kesurupan'], hp:1.15, unlock:['ijo', 'gerasi'], boss:{k:'ijo', n:'Raja Pesugihan', hp:1}, cerita:'Semua lilin, semua emas, semua janji berujung di kawah ini. Malam ini sang penagih turun sendiri.'}
];

function randomDeck(r, n = 12) {
  const must = [['pocong', 'parakang', 'memedi', 'banyu', 'samak'], ['kunti', 'leak', 'ahool'], ['gender', 'begu', 'ijo', 'andong', 'gerasi'], ['santet', 'jenglot', 'ular'], ['tuyul', 'api', 'ebu', 'glundung']], d = new Set();
  for (const m of must) d.add(m[Math.floor(r() * m.length)]);
  while (d.size < n) d.add(KINDS[Math.floor(r() * KINDS.length)]);
  return byCost([...d]);
}
const randomJimat = r => Object.keys(JIMAT)[Math.floor(r() * Object.keys(JIMAT).length)];
function randomAji(r) { const k = Object.keys(AJI), a = Math.floor(r() * k.length), b = (a + 1 + Math.floor(r() * (k.length - 1))) % k.length; return [k[a], k[b]]; }

// o: {mode, level, deck, aj, mod, lakon}
function newGame(o, rnd = Math.random) {
  const G = {mode:o.mode, level:o.level, t:0, id:1, units:[], shots:[], ev:[], over:-1, players:[], rnd, lakon:o.lakon,
    mod:{inc:1, fire:1, heal:1, range:1, pcd:1, spd:1, ...(o.mod || {})}, boss:null, bossed:false,
    base:[0, 1].map(s => ({s, x:s ? WORLD - BASE_X : BASE_X, y:DEPTH / 2, r:30, hp:BASE_HP, m:BASE_HP, cd:0}))};
  const add = (s, ai, deck, aj, jim = '') => G.players.push({i:G.players.length, s, ai, deck:byCost(deck), aj, jim, gold:110 + (jim === 'akik' ? 90 : 0), haste:0, veil:0, lum:0, pan:0, cds:aj.map((_, i) => 18 + i * 10), ward:0, again:0, think:1 + rnd(), plan:null, sent:0, kills:0, spent:0, stolen:0});
  const bot = (s, lv) => add(s, {...LEVELS[lv]}, randomDeck(rnd), randomAji(rnd), randomJimat(rnd)), deck = o.deck || DECK, aj = o.aj || ['ngampar', 'rontek'], jim = o.jim || '';
  if (o.mode === 'demo') { bot(0, 'sedang'); bot(1, 'sedang'); }
  else if (o.mode === 'lakon') { const q = LAKON[o.lakon]; add(0, null, deck, aj, jim); add(1, {...q.ai}, q.deck, q.aj); G.base[1].hp = G.base[1].m = BASE_HP * q.hp; G.boss = q.boss || null; Object.assign(G.mod, q.mod || {}); }
  else if (o.mode === 'dua') { add(0, null, deck, aj, jim); add(1, null, deck, aj, jim); }
  else if (o.mode === 'tim') { add(0, null, deck, aj, jim); bot(1, o.level); bot(0, 'sedang'); bot(1, o.level); for (const b of G.base) b.hp = b.m = 4200 * MUL; }
  else { add(0, null, deck, aj, jim); bot(1, o.level); }
  if (o.mode === 'suntuk') { G.players[1].ai.inc *= .7; G.players[1].deck = KINDS.slice(); }
  return G;
}
const pathetOf = G => G.t >= PATHET[2].t ? 2 : G.t >= PATHET[1].t ? 1 : 0;
function income(G, p) {
  const night = G.mode === 'suntuk' && p.ai ? 1 + G.t / 300 : 1;
  return (BASE_INC + p.lum * LUM_INC) * PATHET[pathetOf(G)].inc * (p.ai ? p.ai.inc : 1) * G.mod.inc * night;
}
const popOf = (G, s) => { let n = 0; for (const u of G.units) if (u.s === s) n++; return n; };
const foeBase = (G, s) => G.base[1 - s];
const rOf = u => U[u.k].r * (u.g || 1);
const any = (G, s, f) => G.players.some(p => p.s === s && p[f] > 0), hasJim = (G, s, j) => G.players.some(p => p.s === s && p.jim === j), unseen = (G, v) => v.k && (v.hid > 0 || any(G, v.s, 'veil'));

function make(G, p, k, x, y, o = {}) {
  const d = U[k], hp = d.hp * (1 + p.pan * .08) * (p.jim === 'mori' ? 1.12 : 1) * (o.hp || 1);
  const u = {id:G.id++, k, s:p.s, o:p.i, x, y, hp, m:hp, cd:.2 + G.rnd() * .3, t:null, rt:G.rnd() * .2, a:0, w:0, f:0, st:0, kx:0, run:0, ph:G.rnd() * 6.28, age:0,
    g:o.g || 1, rose:0, dot:0, dt:0, dp:0, sl:0, sp:d.summon ? 1.5 : d.hook || d.snare || d.howl || d.fear ? 1 : d.possess || d.drop ? 2.5 : 0, hid:d.stealth ? 999 : 0, hs:0, fr:0, hits:d.roll ? [] : undefined, ps:0, boss:o.boss || 0, amp:o.amp || 1};
  G.units.push(u); return u;
}
function buy(G, p, k) {
  const d = U[k];
  if (G.over >= 0 || p.gold < d.cost) return 'emas';
  const n = size(d);
  if (popOf(G, p.s) + n > CAP) return 'penuh';
  p.gold -= d.cost; p.spent += d.cost; p.sent += n;
  // the whole band walks out of the gunungan in ranks: rows across the depth, columns along the lane
  const dir = p.s ? -1 : 1, x0 = G.base[p.s].x + dir * 34, gapR = d.r * 2.1, rows = Math.max(1, Math.min(n, Math.floor((DEPTH - 12) / gapR)));
  for (let i = 0; i < n; i++) { const col = Math.floor(i / rows), row = i % rows, inCol = Math.min(rows, n - col * rows);
    make(G, p, k, x0 + dir * (col * gapR + G.rnd() * 6), DEPTH / 2 + (row - (inCol - 1) / 2) * (DEPTH - 12) / Math.max(inCol, 2) * (inCol > 1 ? 1 : 0) + (G.rnd() - .5) * 6); }
  G.ev.push({e:'spawn', s:p.s, k, x:x0});
  return '';
}
function upgrade(G, p, which) {
  const list = which === 'lum' ? LUMBUNG : PANDAI, lv = p[which];
  if (lv >= list.length) return 'maks';
  if (G.over >= 0 || p.gold < list[lv]) return 'emas';
  p.gold -= list[lv]; p[which]++;
  G.ev.push({e:'up', s:p.s, which});
  return '';
}
function turn(G, u, p, T) {                           // u fights for player p for T seconds
  if (u.boss || u.ps > 0) return false;
  u.os = u.s; u.oo = u.o; u.s = p.s; u.o = p.i; u.ps = T; u.t = null; u.rt = 0; u.w = 0; u.run = 0;
  for (const w of G.units) if (w.t === u) { w.t = null; w.rt = 0; }
  G.ev.push({e:'rasuk', x:u.x, y:u.y, s:p.s}); return true;
}
function cast(G, p, i) {
  const k = p.aj[i]; if (!k) return 'kosong';
  if (G.over >= 0 || p.cds[i] > 0) return 'tunggu';
  const b = G.base[p.s], dir = p.s ? -1 : 1, foes = G.units.filter(u => u.s !== p.s && u.hp > 0);
  if (k === 'pelet' && !foes.some(u => !u.boss && u.ps <= 0)) return 'sasaran';
  if ((k === 'teluh' || k === 'sirep') && !foes.length) return 'sasaran';
  p.cds[i] = AJI[k].cd;
  if (k === 'ngampar') for (const u of foes) { if (Math.abs(u.x - b.x) < REACH) { u.kx = dir * (rOf(u) > 20 ? 260 : 430); u.st = Math.max(u.st, 1); u.run = 0; hurt(G, u, 55, p.i); } }
  if (k === 'sekilan') p.ward = 7;
  if (k === 'rontek') p.again = 8;
  if (k === 'kesurupan') p.haste = 7;
  if (k === 'halimun') p.veil = 4;
  if (k === 'sajen') p.gold = Math.min(999, p.gold + 80 * PATHET[pathetOf(G)].inc);
  if (k === 'kemenyan') for (const u of G.units) if (u.s === p.s && u.hp > 0) { u.hp = Math.min(u.m, u.hp + u.m * .34 * (G.mod.heal > 1 ? 1.5 : 1)); G.ev.push({e:'heal', x:u.x, y:u.y}); }
  if (k === 'teluh') foes.sort((a, c) => c.hp - a.hp).slice(0, 8 * MUL).forEach(u => { u.dot = Math.max(u.dot, 30); u.dt = 6; u.dp = p.i; G.ev.push({e:'kutuk', x:u.x, y:u.y}); });
  if (k === 'sirep') foes.forEach(u => { u.st = Math.max(u.st, rOf(u) > 20 ? 1.5 : 3); u.run = 0; });
  if (k === 'pelet') foes.filter(u => !u.boss && u.ps <= 0).sort((a, c) => (a.x - c.x) * dir).slice(0, 3 * MUL).forEach(u => turn(G, u, p, 10));
  G.ev.push({e:'aji', s:p.s, k, x:b.x});
  return '';
}

function flare(G, b) {                                // survival: the rival gunungan rekindles and throws everyone back
  b.hp = b.m; G.flares = (G.flares || 0) + 1; G.players[1].gold += 90 + G.flares * 25; G.players[0].gold += 40; G.calm = G.t + 18;
  for (const u of G.units) if (u.s === 0 && u.x > WORLD - 620) { u.kx = -(rOf(u) > 20 ? 420 : 620); u.st = Math.max(u.st, 1.4); u.run = 0; }
  G.ev.push({e:'nyala', x:b.x, s:1});
}
function hurt(G, v, dmg, owner) {
  if (v.hp <= 0) return;
  if (!v.k && G.mode === 'suntuk' && v.s === 1 && (G.calm > G.t || v.hp - dmg < 1)) { if (!(G.calm > G.t)) flare(G, v); return; }
  if (v.k && any(G, v.s, 'ward')) dmg *= .34;
  if (v.hid > 0 && dmg > 1) v.hid = 0;
  v.hp -= dmg; v.f = .12;
  if (v.hp > 0) return;
  if (!v.k) { if (G.over < 0) { v.hp = 0; G.over = 1 - v.s; G.ev.push({e:'fall', s:v.s}); } return; }
  const d = U[v.k], again = G.players.some(p => p.s === v.s && p.again > 0);
  if ((d.rise && !v.rose) || (again && v.rose < 2 && !d.boom)) {     // pocong, or anyone under Rawarontek
    v.hp = v.m * (d.rise || .5); v.rose = again && !d.rise ? 2 : v.rose + 1; v.st = .7; v.dot = v.dt = 0; G.ev.push({e:'rise', x:v.x, y:v.y}); return;
  }
  const p = G.players[owner];
  if (p) { p.kills++; p.gold += (v.boss ? d.cost / d.count * .8 : unitCost(d) * .14) * (p.jim === 'lilin' ? 2 : 1); }
  G.ev.push({e:'die', x:v.x, y:v.y, k:v.k, s:v.s, g:v.g, boss:v.boss});
  if (d.cargo && !v.cargo) { v.cargo = 1; const q = G.players[v.o]; for (let i = 0; i < d.cargo; i++) make(G, q, 'pocong', v.x + (G.rnd() - .5) * 60, (i + .5) * DEPTH / d.cargo); }
}
function strike(G, u, v) {
  const d = U[u.k], p = G.players[u.o], late = G.t > 480 ? 2.5 : pathetOf(G) === 2 ? 1.5 : 1, rush = (d.charge && u.run > .9) || u.hid > 0; u.hid = 0;
  const amp = (1 + p.pan * .12) * (rush ? 3 : 1) * (d.grow ? u.g : 1) * u.amp * (d.el === 'api' ? G.mod.fire : 1) * (p.jim === 'keris' ? 1.1 : 1);
  let done = 0;
  const one = (w, part) => {
    const wd = w.k ? U[w.k] : null, tag = wd ? wd.tag : 'pusaka';
    if (wd && G.rnd() < (wd.dodge || 0) + (hasJim(G, w.s, 'susuk') ? .08 : 0)) { G.ev.push({e:'luput', x:w.x, y:w.y}); return; }
    let m = d.dmg * amp * (d.vs[tag] || 1) * part;
    if (!wd) m *= late;
    if (wd && d.stun && !w.boss) w.st = Math.max(w.st, wd.r > 15 ? d.stun * .4 : d.stun);
    if (wd && d.slow) w.sl = Math.max(w.sl, d.slow);
    if (d.dot) { if (wd) { w.dot = Math.max(w.dot, d.dot * (1 + p.pan * .12) * (tag === 'besar' ? 1.6 : 1)); w.dt = 4; w.dp = u.o; } else m += d.dot * 1.5; }
    const kn = d.knock || (rush && d.charge ? 190 : 0);
    if (wd && kn && !w.boss) w.kx = (u.s ? -1 : 1) * kn * (wd.r > 20 ? .3 : 1);
    done += Math.min(m, Math.max(0, w.hp)); hurt(G, w, m, u.o);
    if (d.eat && wd && w.hp <= 0) { u.m *= 1.08; u.hp = u.m; u.amp = Math.min(1.8, u.amp * 1.14); u.g = Math.min(1.35, u.g * 1.06); G.ev.push({e:'lahap', x:u.x, y:u.y}); }
  };
  const area = d.boom || d.splash;
  if (area) {
    const cx = v.x, cy = v.y;
    for (const w of G.units.slice()) if (w.s !== u.s && w.hp > 0 && (d.air || d.boom || !U[w.k].fly)) {
      const q = Math.hypot(w.x - cx, w.y - cy) - rOf(w);
      if (w === v || q < area) one(w, w === v ? 1 : .55);
    }
    if (!v.k) one(v, 1);
    else { const b = foeBase(G, u.s); if (Math.hypot(b.x - cx, b.y - cy) < area + b.r) one(b, .5); }
  } else one(v, 1);
  if (d.leech && u.hp > 0 && done) u.hp = Math.min(u.m, u.hp + done * d.leech);
  if (d.loot) { p.gold += d.loot; p.stolen += d.loot; G.ev.push({e:'steal', x:u.x, y:u.y, n:d.loot}); }
  if (d.steal && v.k) { const q = G.players[v.o], g = Math.min(1, Math.max(0, q.gold)); q.gold -= g; p.gold += g; p.stolen += g; if (g) G.ev.push({e:'steal', x:v.x, y:v.y, n:1}); }
  G.ev.push({e:'hit', x:v.x, y:v.y, k:u.k, big:!!area});
  u.run = 0;
}
const canHit = (d, v) => !v.k || !U[v.k].fly || d.air;
const gap = (u, v) => Math.hypot(u.x - v.x, (u.y - v.y) * (v.k ? 1 : .35)) - rOf(u) - (v.k ? rOf(v) : v.r);
const reach = (G, d, u) => d.shot || d.heal ? d.range * G.mod.range : d.range * (u.g || 1);

// G.units is kept sorted along the lane, so a target search only walks the figures within reach
function span(G, x, w) { const a = G.units; let lo = 0, hi = a.length; while (lo < hi) { const m = lo + hi >> 1; if (a[m].x < x - w) lo = m + 1; else hi = m; } let e = lo; while (e < a.length && a[e].x <= x + w) e++; return a.slice(lo, e); }
function pick(G, u) {
  const d = U[u.k];
  if (d.summon) return null;
  if (d.heal) {
    let best = null, bs = .995;
    for (const v of span(G, u.x, 240)) if (v.s === u.s && v !== u && v.hp > 0 && v.hp < v.m) {
      const q = v.hp / v.m + Math.abs(v.x - u.x) / 900; if (q < bs) { bs = q; best = v; }
    }
    return best;
  }
  const sight = Math.max(170, reach(G, d, u) + 70) + (d.hunt ? 120 : 0), b = foeBase(G, u.s);
  let best = null, bs = 1e9;
  for (const v of span(G, u.x, sight + 80)) if (v.s !== u.s && v.hp > 0 && canHit(d, v) && !unseen(G, v)) {
    let q = gap(u, v); if (q > sight) continue;
    const vd = U[v.k]; if (vd.taunt && q < vd.taunt) q = q * .2 - 400;
    const tag = U[v.k].tag;
    if (d.hunt && tag === 'jauh') q *= .35;
    else if (d.dot && d.shot) q = (q + 80) * (v.dt > 0 ? 2.2 : 1) * (tag === 'besar' ? .5 : 1);
    else if (d.shot || d.fly) q /= Math.sqrt(d.vs[tag] || 1);
    if (q < bs) { bs = q; best = v; }
  }
  if (bs < -100) return best;
  if (gap(u, b) < Math.min(bs, sight) || (gap(u, b) < reach(G, d, u) && d.vs.pusaka)) return b;
  return best;
}
function trick(G, u, d, dir) {                        // timed signature moves
  if (d.summon) { u.sp = d.summon; if (popOf(G, u.s) < CAP) { const w = make(G, G.players[u.o], 'arwah', u.x + dir * 14, Math.max(6, Math.min(DEPTH - 6, u.y + (G.rnd() - .5) * 50))); u.a = 1; G.ev.push({e:'panggil', x:w.x, y:w.y}); } return; }
  if (d.drop) { u.sp = d.drop; if (popOf(G, u.s) < CAP) { make(G, G.players[u.o], 'arwah', u.x - dir * 6, u.y); G.ev.push({e:'panggil', x:u.x, y:u.y}); } return; }
  const foes = q => G.units.filter(v => v.s !== u.s && v.hp > 0 && Math.abs(v.x - u.x) < q);
  if (d.howl) { const pals = G.units.filter(v => v.s === u.s && Math.abs(v.x - u.x) < 160); if (!foes(260).length || pals.length < 2) { u.sp = .6; return; } u.sp = d.howl; u.a = 1; pals.forEach(v => v.hs = 3.6); G.ev.push({e:'lolong', x:u.x, y:u.y}); return; }
  if (d.fear) { const f = foes(115).filter(v => !v.boss); if (!f.length) { u.sp = .4; return; } u.sp = d.fear; u.a = 1; f.forEach(v => { v.fr = rOf(v) > 20 ? .7 : 1.5; v.w = 0; v.run = 0; }); G.ev.push({e:'takut', x:u.x, y:u.y}); return; }
  if (d.snare) { const f = foes(62).filter(v => !v.boss && !U[v.k].fly && rOf(v) < 26).sort((a, b) => b.hp - a.hp)[0]; if (!f) { u.sp = .4; return; } u.sp = d.snare; u.a = 1; f.st = Math.max(f.st, 2.5); f.w = 0; f.dot = Math.max(f.dot, 22); f.dt = Math.max(f.dt, 2.5); f.dp = u.o; f.wrap = 2.5; G.ev.push({e:'gulung', x:f.x, y:f.y}); return; }
  let best = null, bs = -1;
  for (const v of G.units) if (v.s !== u.s && v.hp > 0 && !v.boss && v.ps <= 0 && !unseen(G, v)) {
    const q = Math.abs(v.x - u.x), vd = U[v.k]; if (q > (d.hook ? 270 : 210)) continue;
    const sc = d.hook ? (vd.r > 18 || vd.fly || q < 50 ? -1 : q + (vd.tag === 'jauh' ? 200 : 0)) : (vd.r > 18 ? -1 : unitCost(vd) * v.hp / v.m);
    if (sc > bs) { bs = sc; best = v; }
  }
  if (!best || bs < 0) { u.sp = .5; return; }
  u.sp = d.hook || d.possess; u.a = 1;
  if (d.hook) { G.ev.push({e:'culik', x:best.x, y:best.y, fx:u.x, fy:u.y}); best.x = u.x + dir * 30; best.y = u.y; best.st = Math.max(best.st, 1.1); best.w = 0; best.run = 0; hurt(G, best, 18, u.o); }
  else turn(G, best, G.players[u.o], 7);
}

function step(G, dt = STEP) {
  G.t += dt;
  for (const p of G.players) {
    p.gold = Math.min(999, p.gold + income(G, p) * dt); p.ward = Math.max(0, p.ward - dt); p.again = Math.max(0, p.again - dt); p.haste = Math.max(0, p.haste - dt); p.veil = Math.max(0, p.veil - dt);
    for (let i = 0; i < p.cds.length; i++) p.cds[i] = Math.max(0, p.cds[i] - dt * G.mod.pcd * (p.jim === 'kendi' ? 1.25 : 1));
    if (p.ai && G.over < 0) think(G, p, dt);
  }
  if (G.boss && !G.bossed && G.over < 0 && (G.t > 150 || G.base[1].hp < G.base[1].m * .6)) {
    G.bossed = true; make(G, G.players[1], G.boss.k, G.base[1].x - 50, DEPTH / 2, {g:1.35, hp:(G.boss.hp || 1.4) * MUL, amp:1.5, boss:1}); G.ev.push({e:'bos', n:G.boss.n});
  }
  if (G.mode === 'suntuk') {
    if (G.over < 0 && G.t >= DAWN) { G.over = 0; G.dawn = 1; G.ev.push({e:'subuh'}); }
    const jam = Math.floor(G.t / 40);                  // every hour of the night sends an extra wave
    if (G.over < 0 && jam > (G.jam || 0)) { G.jam = jam; const q = G.players[1]; let v = 35 + jam * 22 * (q.ai ? q.ai.inc : 1); while (v > 20) { const k = KINDS[Math.floor(G.rnd() * KINDS.length)], d = U[k]; if (d.cost > v && v > 45) continue; const kk = d.cost > v ? 'tuyul' : k; v -= U[kk].cost; if (popOf(G, 1) > CAP - 8 * MUL) break; for (let i = 0; i < size(U[kk]); i++) make(G, q, kk, G.base[1].x - 40 - G.rnd() * 60, G.rnd() * DEPTH); } G.ev.push({e:'jam', n:jam}); }
  }
  for (const b of G.base) if (G.over < 0 && b.hp > 0 && hasJim(G, b.s, 'bunga')) b.hp = Math.min(b.m, b.hp + 9 * dt);
  G.units.sort((a, b) => a.x - b.x);
  const us = G.units.slice(), fast = [any(G, 0, 'haste'), any(G, 1, 'haste')];
  for (const u of us) {
    if (u.hp <= 0) continue;
    const d = U[u.k], hs = u.hs > 0 || fast[u.s];
    u.hs = Math.max(0, u.hs - dt); if (u.wrap > 0) u.wrap -= dt; if (d.regen) u.hp = Math.min(u.m, u.hp + d.regen * G.mod.heal * dt);
    if (d.chill) for (const v of us) if (v.s !== u.s && Math.abs(v.x - u.x) < d.chill && Math.abs(v.y - u.y) < 80) v.sl = Math.max(v.sl, .25);
    u.age += dt; u.cd -= dt * (u.sl > 0 ? .65 : 1) * (hs ? 1.65 : 1); u.rt -= dt; u.f = Math.max(0, u.f - dt); u.a = Math.max(0, u.a - dt * 2.6); u.sl = Math.max(0, u.sl - dt);
    if (u.dt > 0) { u.dt -= dt; hurt(G, u, u.dot * dt, u.dp); u.f = 0; if (u.dt <= 0) u.dot = 0; if (u.hp <= 0) continue; }
    if (u.ps > 0) { u.ps -= dt; if (u.ps <= 0) { u.ps = 0; u.s = u.os; u.o = u.oo; u.t = null; u.w = 0; for (const w of us) if (w.t === u) { w.t = null; w.rt = 0; } G.ev.push({e:'sadar', x:u.x, y:u.y}); } }
    if (d.grow && u.g < (u.boss ? 1.9 : 2)) { const g = u.g + dt / 58, k = g / u.g; u.g = g; u.hp *= 1 + (k - 1) * 1.3; u.m *= 1 + (k - 1) * 1.3; }
    const dir = u.s ? -1 : 1, spd = d.spd * G.mod.spd * (u.sl > 0 ? .55 : 1) * (hs ? 1.3 : 1);
    if (u.kx) { u.x += u.kx * dt; u.kx *= .86; if (Math.abs(u.kx) < 6) u.kx = 0; }
    u.mv = 0;
    if (u.st > 0) { u.st -= dt; u.w = 0; continue; }
    if (u.fr > 0) { u.fr -= dt; u.x -= dir * spd * 1.15 * dt; u.mv = 1; u.t = null; continue; }
    if (d.roll) {                                    // rolls straight through, hurting each enemy once
      u.x += dir * spd * dt; u.mv = 1; const p = G.players[u.o], am = (1 + p.pan * .12) * (p.jim === 'keris' ? 1.1 : 1);
      for (const v of us) if (v.s !== u.s && v.hp > 0 && !U[v.k].fly && !u.hits.includes(v.id) && gap(u, v) < 5) { u.hits.push(v.id); hurt(G, v, d.dmg * am * (d.vs[U[v.k].tag] || 1), u.o); if (rOf(v) < 16) v.st = Math.max(v.st, .25); G.ev.push({e:'hit', x:v.x, y:v.y, k:u.k}); }
      const b = foeBase(G, u.s); if (gap(u, b) < 6) { strike(G, u, b); u.hp = 0; G.ev.push({e:'die', x:u.x, y:u.y, k:u.k, s:u.s, g:1}); } continue;
    }
    if (u.sp > 0) { u.sp -= dt; if (u.sp <= 0) trick(G, u, d, dir); }
    if (u.w > 0) {                                   // wind-up before the blow lands
      u.w -= dt;
      if (u.w <= 0 && u.t && u.t.hp > 0) {
        if (d.heal) { const q = d.dmg * (1 + G.players[u.o].pan * .12) * G.mod.heal; for (const v of us) if (v.s === u.s && v !== u && v.hp > 0 && Math.abs(v.x - u.t.x) < 60) v.hp = Math.min(v.m, v.hp + (v === u.t ? q : q * .4)); G.ev.push({e:'heal', x:u.t.x, y:u.t.y}); }
        else if (d.shot) {
          const T = Math.max(.18, Math.hypot(u.t.x - u.x, u.t.y - u.y) / (d.shot === 'api' ? 300 : 440));
          G.shots.push({k:d.shot, u, s:u.s, t:u.t, x0:u.x + dir * 12, y0:u.y, q:0, T, tx:u.t.x, ty:u.t.y});
        } else { strike(G, u, u.t); if (d.boom) u.hp = 0; }
      }
      continue;
    }
    if (u.rt <= 0 || !u.t || u.t.hp <= 0 || u.t.hid > 0) { u.t = pick(G, u); u.rt = .3; }
    const v = u.t;
    if (v && v.hp > 0) {
      const g = gap(u, v);
      if (g <= reach(G, d, u)) {
        if (u.cd <= 0) { u.cd = d.cd; u.a = 1; u.w = d.boom ? .05 : .16; } else if (u.cd < d.cd - .35 && !d.charge) u.run = 0;
        continue;
      }
      const dx = v.x - u.x, dy = v.y - u.y, len = Math.hypot(dx, dy) || 1;
      u.x += dx / len * spd * dt; u.y += dy / len * spd * dt * .8; u.mv = 1; u.run += dt;
      continue;
    }
    if (d.heal || d.summon) {                        // stay behind the front line
      let front = -1e9; for (const w of us) if (w.s === u.s && w.hp > 0 && !U[w.k].heal && !U[w.k].summon) front = Math.max(front, w.x * dir);
      if (d.summon) front = Math.min(front, (u.s ? -WORLD : 0) + 1100);
      if (u.x * dir > front - 55) { if (front < -1e8 && !d.summon) continue; if (u.x * dir > front - 30) u.x -= dir * spd * .3 * dt; continue; }
    }
    const b = foeBase(G, u.s), R = reach(G, d, u);
    if (gap(u, b) > (R < 60 ? R : R - 10)) { u.x += dir * spd * (gap(u, b) > 400 ? MARCH : 1) * dt; u.mv = 1; u.run += dt; }
  }
  // soft separation keeps the crowd readable
  const q = G.units; q.sort((a, b) => a.x - b.x);
  for (let i = 0; i < q.length; i++) {
    const a = q[i], A = U[a.k], ar = rOf(a);
    for (let j = i + 1; j < q.length; j++) {
      const b = q[j], B = U[b.k], dx = b.x - a.x;
      if (dx > 80) break;
      if (!A.fly !== !B.fly || A.roll || B.roll) continue;
      const br = rOf(b), dy = b.y - a.y, R = (ar + br) * .82, qq = dx * dx + dy * dy;
      if (qq >= R * R) continue;
      const len = Math.sqrt(qq) || .01, m = (R - len) * .22, wa = br / (ar + br);
      const nx = qq ? dx / len : 1, ny = qq ? dy / len : (i % 2 ? 1 : -1);
      a.x -= nx * m * wa; a.y -= ny * m * wa; b.x += nx * m * (1 - wa); b.y += ny * m * (1 - wa);
    }
  }
  for (const u of q) { u.y = Math.max(4, Math.min(DEPTH - 2, u.y)); u.x = Math.max(16, Math.min(WORLD - 16, u.x)); }
  for (const s of G.shots) {
    s.q += dt / s.T;
    if (s.t && s.t.hp > 0) { s.tx = s.t.x; s.ty = s.t.y; }
    if (s.q >= 1) {
      if (s.base != null) { if (s.t.s !== s.s) hurt(G, s.t, 24, G.players.findIndex(p => p.s === s.s)); }
      else if (s.t.hp > 0 && s.u.s !== s.t.s) strike(G, s.u, s.t);
      else if (U[s.u.k].splash) strike(G, s.u, {x:s.tx, y:s.ty, hp:0, k:'arwah', o:s.u.o, g:1});
    }
  }
  G.shots = G.shots.filter(s => s.q < 1);
  for (const b of G.base) {
    b.f = Math.max(0, (b.f || 0) - dt); b.cd -= dt;
    if (b.cd <= 0 && b.hp > 0) {
      const nail = hasJim(G, b.s, 'paku'), R = nail ? 250 : 190, near = [];
      for (const v of q) if (v.s !== b.s && v.hp > 0 && !unseen(G, v)) { const g = Math.abs(v.x - b.x) - rOf(v); if (g < R) near.push([g, v]); }
      near.sort((x, y) => x[0] - y[0]);
      for (const [, v] of near.slice(0, MUL)) G.shots.push({k:'cahaya', base:b.s, t:v, x0:b.x, y0:b.y, q:0, T:.3, tx:v.x, ty:v.y, s:b.s});
      if (near.length) b.cd = nail ? .5 : .9;
    }
  }
  if (G.units.some(u => u.hp <= 0)) G.units = G.units.filter(u => u.hp > 0);
}

// ---------- Computer player ----------
const COUNTER = {
  glundung:{kecil:1.7, arwah:1, jauh:1.3, besar:.4, terbang:0}, ebu:{arwah:1.2, kecil:1.2, jauh:1.1, besar:.8, terbang:0}, memedi:{besar:1.2, arwah:1.1, jauh:1.2, kecil:1, terbang:.3}, bunian:{jauh:1.7, arwah:1, kecil:.7, besar:1, terbang:0},
  samak:{arwah:1.4, besar:1, jauh:1, kecil:.7, terbang:0}, aul:{arwah:1.1, jauh:1.1, kecil:1.2, besar:.9, terbang:.2}, banyu:{arwah:1.4, kecil:1.2, besar:1.2, jauh:.8, terbang:0}, ular:{besar:1.8, arwah:1.2, jauh:.9, kecil:.6, terbang:0},
  ahool:{arwah:1.3, kecil:1.4, besar:1, jauh:.5, terbang:1.3}, celuluk:{arwah:1.3, kecil:1.3, besar:1, jauh:1, terbang:.2}, lampor:{arwah:1.2, besar:1.3, kecil:1, jauh:.6, terbang:1}, gerasi:{besar:1.9, terbang:1.5, arwah:1, jauh:.9, kecil:.4},                                    // how well each spirit answers an enemy tag
  tuyul:{jauh:1.2, arwah:.6, besar:.6, kecil:.8, terbang:0}, jenglot:{besar:1.9, arwah:.8, jauh:.9, kecil:.8, terbang:0}, pocong:{jauh:1.1, kecil:1.4, arwah:1.1, besar:.9, terbang:0},
  api:{kecil:1.5, arwah:1.4, jauh:1.1, besar:.5, terbang:0}, kunti:{terbang:2.6, arwah:1.1, kecil:1, jauh:1, besar:.8}, sundel:{jauh:1.8, arwah:.9, kecil:.5, besar:.7, terbang:0},
  jelang:{arwah:1.1, jauh:1, besar:1, kecil:.8, terbang:.6}, santet:{besar:1.9, arwah:1, terbang:1.3, jauh:.8, kecil:.4}, babi:{jauh:1.5, kecil:1.1, arwah:.9, besar:.7, terbang:0},
  parakang:{arwah:1.6, kecil:1.1, jauh:1, besar:1, terbang:0}, wewe:{jauh:1.5, kecil:1.3, arwah:1.1, besar:.8, terbang:0}, cindaku:{jauh:1.7, arwah:1.3, kecil:.9, besar:1, terbang:0},
  kuyang:{arwah:1.3, besar:1.3, kecil:1.1, jauh:.4, terbang:1}, leak:{kecil:2, arwah:1.5, jauh:1.1, besar:.7, terbang:1.1}, suanggi:{arwah:1.4, jauh:1.4, besar:.7, kecil:.6, terbang:1.2},
  gender:{arwah:1.4, kecil:1.3, jauh:1, besar:1, terbang:0}, begu:{arwah:1.3, kecil:1.2, jauh:.9, besar:1.2, terbang:0}, ijo:{arwah:1.3, kecil:1.2, jauh:1.1, besar:1.1, terbang:0}, andong:{arwah:1.3, kecil:1.4, jauh:1.2, besar:1, terbang:0}
};
function think(G, p, dt) {
  p.think -= dt; if (p.think > 0) return;
  const A = p.ai, r = G.rnd, b = G.base[p.s], dir = p.s ? -1 : 1;
  p.think = A.think * (.6 + r() * .8);
  const foe = {}; let total = 0, near = 0, nearN = 0, guard = 0, mine = 0, support = 0, front = 0, fx = -1e9, ex = 1e9;
  for (const u of G.units) {
    const d = U[u.k], val = unitCost(d) * u.hp / u.m, q = Math.abs(u.x - b.x);
    if (u.s !== p.s) { foe[d.tag] = (foe[d.tag] || 0) + val; total += val; ex = Math.min(ex, u.x * dir); if (q < 360) { near += val; nearN++; } }
    else { mine += val; fx = Math.max(fx, u.x * dir); if (q < 420) guard += val; if (d.heal || d.summon) support++; if (d.tag !== 'jauh' && d.tag !== 'terbang' && d.hp * d.count > 180) front += val; }
  }
  let sore = 0; for (const u of G.units) if (u.s === p.s) sore += unitCost(U[u.k]) * (1 - u.hp / u.m);
  const danger = near > guard * 1.1 + 30, clash = total > 110 && mine > 90 && ex - fx < 70;
  p.aj.forEach((k, i) => {
    if (p.cds[i] > 0 || r() > A.power * .6) return;
    const go = k === 'ngampar' ? danger && (nearN >= 5 || near > 170) : k === 'sekilan' || k === 'rontek' || k === 'kesurupan' || k === 'halimun' ? clash && mine > 170 : k === 'kemenyan' ? sore > 90 : k === 'sajen' ? true : k === 'teluh' ? total > 230 : k === 'sirep' ? (clash && total > 200) || (danger && near > 150) : total > 200 && (clash || danger);
    if (go) cast(G, p, i);
  });
  if (danger) p.plan = null;
  if (!p.plan) {
    const wantLum = p.lum < LUMBUNG.length && !danger && G.t > 6 && p.lum < 1 + G.t / 38, wantPan = p.pan < PANDAI.length && !danger && mine > 120 && p.pan < G.t / 75;
    if (wantLum && r() < .5) p.plan = 'lum';
    else if (wantPan && r() < .35) p.plan = 'pan';
    else {
      let best = null, bs = -9; const rate = income(G, p);
      for (const k of p.deck) {
        const d = U[k], wait = Math.max(0, d.cost - p.gold) / rate;
        if (danger && wait > 1.5) continue;
        let sc = .35; for (const tag in foe) sc += (COUNTER[k] ? COUNTER[k][tag] || 0 : .8) * foe[tag] / (total || 1);
        if (!total) sc = d.tag === 'arwah' ? 1.4 : .8;
        if (k === 'kunci') sc = mine > 160 && support < 1 + mine / 500 ? 1.5 : 0;
        if (k === 'jelang') sc = danger || support > 1 ? .2 : 1.2;
        if (d.tag === 'jauh' && !d.heal && !d.summon && front < 60) sc *= .55;
        if (k === 'api' && total < 120) sc *= .4;
        if (d.cost >= 200) sc *= G.t < 45 ? .3 : G.t > 120 ? 1.35 : 1;
        const own = G.units.reduce((n, u) => n + (u.s === p.s && u.k === k ? unitCost(U[k]) : 0), 0);
        sc *= 1 / (1 + own / (110 + mine * .25)) * (p.last === k ? .75 : 1);   // prefer a mixed army
        sc *= 1 / (1 + wait * .035); sc += (r() - .5) * 2 * A.noise;
        if (sc > bs) { bs = sc; best = k; }
      }
      p.plan = best;
    }
  }
  if (!p.plan) return;
  const isUp = p.plan === 'lum' || p.plan === 'pan', cost = isUp ? (p.plan === 'lum' ? LUMBUNG : PANDAI)[p[p.plan]] : U[p.plan].cost;
  if (p.gold >= cost) {
    if (isUp) upgrade(G, p, p.plan); else { buy(G, p, p.plan); p.last = p.plan; }
    p.plan = null;
    if (p.gold > 80) p.think = Math.min(p.think, .35);
  }
}
// ---------- end of simulation ----------
