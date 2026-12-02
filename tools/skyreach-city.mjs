// Skyreach Citadel – město z editoru terénu do mapy hry.
//   1) Budovy z tools/skyreach-terrain-editor.json (editor terénu, Alt+F8) → map.buildings
//      s půdorysem (hloubka, hledání) a obrázkem přesně na místě z editoru (sprite.offsetX/Y).
//      Kolizi spočítá hra z obrázku (WorldScene.fitBuildingCollision). Bez dveří – interiéry zatím nejsou.
//   2) Méně dlažby: dlažba dál než CITY_KEEP polí od budov (mimo hlavní ulice) → tráva (parky, zahrady).
//   3) Stromy (T) v parcích, keře a květiny podél dlažby a u budov (map.decor).
// Spuštění: node tools/skyreach-city.mjs   (přepíše ground, buildings a decor v src/data/maps/skyreachCitadel.js)
import fs from 'node:fs';

const MAP_FILE = new URL('../src/data/maps/skyreachCitadel.js', import.meta.url);
const PLACEMENTS = JSON.parse(fs.readFileSync(new URL('./skyreach-terrain-editor.json', import.meta.url), 'utf8'))['Skyreach Citadel'];
const TILE = 64;
const CITY_KEEP = 1; // dlažba do 1 pole od budovy zůstane vždy (chodník kolem domu)
// Náměstí před radnicí (stánky, kašna, nástěnky) zůstává celé vydlážděné a bez keřů.
const PLAZA = { x0: 43, y0: 45, x1: 61, y1: 63 };
const inPlaza = (x, y) => x >= PLAZA.x0 && x <= PLAZA.x1 && y >= PLAZA.y0 && y <= PLAZA.y1;
const GARDEN_SHARE = 0.5; // ve 2 polích od budovy se místy (podle šumu) změní na zahradu
const V2_OFFSET_Y = 10;

// Půdorys budov ve vesnici Greenvale (pole) a měřítko obrázku, ke kterému patří.
const FOOTPRINT = {
  'town-hall': [3, 2, 0.88], tavern: [5, 4, 2], smithy: [5, 5, 2], alchemist: [5, 4, 2], church: [5, 5, 2.41],
  observatory: [4, 4, 2], warehouse: [5, 4, 2], stable: [4, 4, 2], windmill: [3, 3, 2], 'fishing-hut': [5, 4, 1.88],
  'hunter-lodge': [4, 4, 2], 'house-red': [4, 4, 2], 'house-blue': [4, 4, 2], 'house-green': [4, 3, 2], 'house-thatch': [4, 4, 2],
  'stall-fruit': [2, 3, 1.42], 'stall-pots': [2, 3, 1.32], 'stall-fish': [2, 2, 1.5], 'stall-flowers': [2, 2, 1.46],
  fountain: [3, 3, 2], well: [2, 1, 1.42], 'notice-board': [1, 1, 1.04]
};
const NAMES = {
  'town-hall': 'Radnice', tavern: 'Hostinec', smithy: 'Kovárna', alchemist: 'Alchymista', church: 'Chrám', observatory: 'Hvězdárna',
  warehouse: 'Sklad', stable: 'Stáj', windmill: 'Větrný mlýn', 'fishing-hut': 'Rybářský dům', 'hunter-lodge': 'Lovecký dům',
  'house-red': 'Dům', 'house-blue': 'Dům', 'house-green': 'Dům', 'house-thatch': 'Dům', 'stall-fruit': 'Stánek s ovocem',
  'stall-pots': 'Stánek se zbožím', 'stall-fish': 'Stánek s rybami', 'stall-flowers': 'Stánek s květinami', fountain: 'Kašna',
  well: 'Studna', 'notice-board': 'Nástěnka'
};

let src = fs.readFileSync(MAP_FILE, 'utf8');
const crlf = src.includes('\r\n');
src = src.replace(/\r\n/g, '\n');
const gm = src.match(/\n  ground: \[\n([\s\S]*?)\n  \],\n/);
const rows = gm[1].split('\n').map((l) => l.trim().replace(/^'|',?$/g, '').split(''));
const H = rows.length, W = rows[0].length;
const originX = H * TILE; // iso.js: originX = mapHeight * TILE_SIZE * KX (KX = 1)
const toScreen = (lx, ly) => ({ x: originX + (lx - ly), y: (lx + ly) * 0.5 });
const toLogical = (sx, sy) => { const a = sx - originX, b = sy / 0.5; return { x: (a + b) / 2, y: (b - a) / 2 }; };

// ------------------------------------------------------------------ 1) budovy
const counts = {};
const buildings = PLACEMENTS.map((p) => {
  const [fw, fh, ref] = FOOTPRINT[p.b];
  const f = p.sc / ref;
  let w = Math.max(1, Math.round(fw * f)), h = Math.max(1, Math.round(fh * f));
  const flipX = p.door === 'JZ';
  if (flipX) [w, h] = [h, w]; // zrcadlení prohodí osy půdorysu
  // Přední (jižní) roh půdorysu leží pod spodním okrajem obrázku (v2: o 10 px výš).
  const south = toLogical(p.x, p.y - V2_OFFSET_Y);
  const bx = Math.round(south.x / TILE - w), by = Math.round(south.y / TILE - h);
  // Obrázek přesně tam, kde byl v editoru: hra ho kreslí na střed (x) a jižní roh (y) půdorysu.
  const sw = toScreen(bx * TILE, (by + h) * TILE), ne = toScreen((bx + w) * TILE, by * TILE);
  const s = toScreen((bx + w) * TILE, (by + h) * TILE);
  const centerX = (sw.x + ne.x) / 2;
  counts[p.b] = (counts[p.b] ?? 0) + 1;
  // Radnice: ruční kolize jako ve vesnici Greenvale (hlavní budova + křídlo), vztažená k bodu obrázku;
  // zrcadlená radnice (dveře JZ) má osy x a y prohozené.
  let collisionRects;
  if (p.b === 'town-hall') {
    const a = toLogical(p.x, p.y), ax = a.x / TILE, ay = a.y / TILE;
    const rel = [[-4.506, -6.106, 4.1, 4.7], [-4.506, -1.406, 3.1, 2.3]];
    collisionRects = rel.map(([rx, ry, rw, rh]) => (flipX ? { x: ax + ry, y: ay + rx, w: rh, h: rw } : { x: ax + rx, y: ay + ry, w: rw, h: rh }))
      .map((r) => ({ x: +r.x.toFixed(2), y: +r.y.toFixed(2), w: r.w, h: r.h }));
  }
  return {
    id: `skyreach_${p.b.replace(/-/g, '_')}_${counts[p.b]}`, name: NAMES[p.b], x: bx, y: by, width: w, height: h,
    sprite: { file: p.b, scale: p.sc, flipX, offsetX: Math.round(p.x - centerX), offsetY: Math.round(p.y - s.y) },
    ...(collisionRects ? { collisionRects } : {})
  };
});

// Vzdálenost pole od nejbližšího půdorysu (Čebyšev, v polích).
const distB = (x, y) => {
  let d = Infinity;
  for (const b of buildings) {
    const dx = Math.max(b.x - x, 0, x - (b.x + b.width - 1));
    const dy = Math.max(b.y - y, 0, y - (b.y + b.height - 1));
    d = Math.min(d, Math.max(dx, dy));
  }
  return d;
};

// ------------------------------------------------------------------ 2) méně dlažby
const h2 = (x, y) => { let h = (x * 374761393 + y * 668265263) ^ 0x2545f491; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const smooth = (x, y, c) => { const gx = Math.floor(x / c), gy = Math.floor(y / c), fx = x / c - gx, fy = y / c - gy; const a = h2(gx, gy), b = h2(gx + 1, gy), cc = h2(gx, gy + 1), d = h2(gx + 1, gy + 1); return (a + (b - a) * fx) * (1 - fy) + (cc + (d - cc) * fx) * fy; };
// Hlavní ulice zůstávají: východ–západ (řada 61 ± 1) a od severozápadního vstupu (39, 37) na náměstí (56, 58).
const onMainStreet = (x, y) => {
  if (Math.abs(y - 61) <= 1) return true;
  const ax = 39, ay = 37, bx = 56, by = 58;
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(x - (ax + t * (bx - ax)), y - (ay + t * (by - ay))) <= 1.6;
};
if (process.argv.includes('--stats')) {
  const hist = {};
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rows[y][x] === '#') { const d = Math.min(distB(x, y), 9); hist[d] = (hist[d] ?? 0) + 1; }
  console.log('dlažba podle vzdálenosti od budov:', JSON.stringify(hist));
  process.exit(0);
}
let paved = 0, unpaved = 0;
const dist = rows.map((r, y) => r.map((c, x) => (c === '#' ? distB(x, y) : Infinity)));
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (rows[y][x] !== '#') continue;
  paved++;
  const d = dist[y][x];
  const garden = d === CITY_KEEP + 1 && smooth(x, y, 6) < GARDEN_SHARE;
  if ((d > CITY_KEEP + 1 || garden) && !onMainStreet(x, y) && !inPlaza(x, y)) { rows[y][x] = '.'; unpaved++; }
}
// Osamělé kousky dlažby (méně než 2 sousedi) pryč, ať okraje nejsou roztřepené.
for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
  if (rows[y][x] !== '#') continue;
  const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => rows[y + dy][x + dx] === '#').length;
  if (n < 2 && distB(x, y) > 0 && !inPlaza(x, y)) { rows[y][x] = '.'; unpaved++; }
}

// ------------------------------------------------------------------ 3) stromy, keře, květiny
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 1442695041) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const isPave = (x, y) => '#:='.includes(rows[y]?.[x] ?? '~');
const pathDist = (x, y, r) => { for (let d = 0; d <= r; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === d && isPave(x + dx, y + dy)) return d; return r + 1; };
const inCity = (x, y) => x >= 26 && x <= 84 && y >= 26 && y <= 80; // okolí bývalé dlažby
const decor = [];
let trees = 0;
for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
  if (!inCity(x, y) || inPlaza(x, y) || rows[y][x] !== '.' || distB(x, y) <= 1) continue;
  const pd = pathDist(x, y, 3);
  // Stromy v parcích: aspoň 3 pole od dlažby (kultivace cest by je u cesty smazala), řídce.
  if (pd >= 3 && hash(x, y, 1) < 0.16) { rows[y][x] = 'T'; trees++; continue; }
  // Keře a květiny na okraji parků u dlažby.
  if (pd === 1 && hash(x, y, 2) < 0.22) decor.push(['bush', +(x + 0.3 + hash(x, y, 3) * 0.4).toFixed(2), +(y + 0.3 + hash(x, y, 4) * 0.4).toFixed(2), Math.floor(hash(x, y, 5) * 6)]);
  else if (pd <= 2 && hash(x, y, 6) < 0.12) decor.push(['plant', +(x + 0.3 + hash(x, y, 7) * 0.4).toFixed(2), +(y + 0.3 + hash(x, y, 8) * 0.4).toFixed(2), Math.floor(hash(x, y, 9) * 4)]);
}
// Keře u budov: u každého domu jeden až dva na dlažbě vedle stěny (ne u stánků, kašny, studny, nástěnky).
const SMALL = /stall|fountain|well|notice/;
for (const b of buildings) {
  if (SMALL.test(b.sprite.file)) continue;
  const spots = [[b.x - 1, b.y + b.height - 1], [b.x + b.width - 1, b.y - 1], [b.x - 1, b.y], [b.x, b.y - 1]];
  let placed = 0;
  for (const [x, y] of spots) {
    if (placed >= 2 || inPlaza(x, y) || distB(x, y) === 0 || !'#.'.includes(rows[y]?.[x])) continue;
    if (hash(x, y, 11) < 0.6) { decor.push(['bush', +(x + 0.5).toFixed(2), +(y + 0.5).toFixed(2), Math.floor(hash(x, y, 12) * 6)]); placed++; }
  }
}

// ------------------------------------------------------------------ zápis
const ground = rows.map((r) => `    '${r.join('')}'`).join(',\n');
src = src.replace(gm[0], `\n  ground: [\n${ground}\n  ],\n`);
const fmt = (b) => `    {id: '${b.id}', name: '${b.name}', x: ${b.x}, y: ${b.y}, width: ${b.width}, height: ${b.height}, sprite: {file: '${b.sprite.file}', scale: ${b.sprite.scale}, flipX: ${b.sprite.flipX}, offsetX: ${b.sprite.offsetX}, offsetY: ${b.sprite.offsetY}}${b.collisionRects ? `, collisionRects: ${JSON.stringify(b.collisionRects).replace(/"/g, '')}` : ''}}`;
src = src.replace(/\n  buildings: \[[\s\S]*?\],\n  decor: \[[\s\S]*?\n  \],\n/, `\n  // Město z editoru terénu (tools/skyreach-city.mjs): budovy sady v2, zatím bez interiérů (bez dveří).\n  buildings: [\n${buildings.map(fmt).join(',\n')}\n  ],\n  decor: [\n${decor.map((d) => `    ${JSON.stringify(d).replace(/"/g, "'")}`).join(',\n')}\n  ],\n`);
if (crlf) src = src.replace(/\n/g, '\r\n');
fs.writeFileSync(MAP_FILE, src);
console.log(`budovy ${buildings.length}, dlažba ${paved} → ${paved - unpaved} (−${unpaved}), stromy ${trees}, doplňky ${decor.length}`);
