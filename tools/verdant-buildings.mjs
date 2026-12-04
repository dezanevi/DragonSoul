// Verdant Forest – budovy z editoru terénu do mapy hry a les v dokreslené oblasti.
//   1) Budovy z tools/verdant-terrain-editor.json (editor terénu, Alt+F8) → map.buildings
//      s půdorysem a obrázkem přesně na místě z editoru (sprite.offsetX/Y, viz tools/skyreach-city.mjs).
//      Kolizi spočítá hra z obrázku. Bez dveří – interiéry zatím nejsou.
//   2) Pod budovami žádné stromy; kolem rybářského domu paseka (CLEAR_FISHING polí),
//      les kolem lovecké chaty zůstává (smaže se jen to, co stojí přímo na půdorysu).
//   3) Les (T, S) v oblasti dokreslené v editoru map 2. 12. (tools/verdant-forest-game-edits.json),
//      jen na trávě: louky, cesty, voda, okolí budov a míst (brány, rybolov, byliny) zůstávají volné.
// Spuštění: node tools/verdant-buildings.mjs   (jednou, na mapu před úpravou – přepíše ground a buildings)
import fs from 'node:fs';

const MAP_FILE = new URL('../src/data/maps/verdantForest.js', import.meta.url);
const PLACEMENTS = JSON.parse(fs.readFileSync(new URL('./verdant-terrain-editor.json', import.meta.url), 'utf8'))['Verdant Forest'];
const DRAWN = Object.keys(JSON.parse(fs.readFileSync(new URL('./verdant-forest-game-edits.json', import.meta.url), 'utf8')).edits);
const TILE = 64;
const V2_OFFSET_Y = 10;
const CLEAR_FISHING = 4; // paseka kolem rybářského domu (pole od půdorysu)
const CLEAR_HOUSE = 2; // volno kolem ostatních budov v dokreslené oblasti

const FOOTPRINT = {
  tavern: [5, 4, 2], 'fishing-hut': [5, 4, 1.88], 'hunter-lodge': [4, 4, 2], 'house-red': [4, 4, 2],
  'house-thatch': [4, 4, 2], 'stall-pots': [2, 3, 1.32]
};
const NAMES = {
  tavern: 'Hostinec', 'fishing-hut': 'Rybářský dům', 'hunter-lodge': 'Lovecká chata', 'house-red': 'Dům',
  'house-thatch': 'Dům', 'stall-pots': 'Stánek se zbožím'
};

let src = fs.readFileSync(MAP_FILE, 'utf8');
const crlf = src.includes('\r\n');
src = src.replace(/\r\n/g, '\n');
const gm = src.match(/\n  ground: \[\n([\s\S]*?)\n  \],\n/);
const rows = gm[1].split('\n').map((l) => l.trim().replace(/^'|',?$/g, '').split(''));
const H = rows.length, W = rows[0].length;
const originX = H * TILE;
const toScreen = (lx, ly) => ({ x: originX + (lx - ly), y: (lx + ly) * 0.5 });
const toLogical = (sx, sy) => { const a = sx - originX, b = sy / 0.5; return { x: (a + b) / 2, y: (b - a) / 2 }; };

// ------------------------------------------------------------------ 1) budovy
const counts = {};
const buildings = PLACEMENTS.map((p) => {
  const [fw, fh, ref] = FOOTPRINT[p.b];
  const f = p.sc / ref;
  let w = Math.max(1, Math.round(fw * f)), h = Math.max(1, Math.round(fh * f));
  const flipX = p.door === 'JZ';
  if (flipX) [w, h] = [h, w];
  const south = toLogical(p.x, p.y - V2_OFFSET_Y);
  const bx = Math.round(south.x / TILE - w), by = Math.round(south.y / TILE - h);
  const sw = toScreen(bx * TILE, (by + h) * TILE), ne = toScreen((bx + w) * TILE, by * TILE);
  const s = toScreen((bx + w) * TILE, (by + h) * TILE);
  counts[p.b] = (counts[p.b] ?? 0) + 1;
  return {
    id: `verdant_${p.b.replace(/-/g, '_')}_${counts[p.b]}`, name: NAMES[p.b], x: bx, y: by, width: w, height: h,
    sprite: { file: p.b, scale: p.sc, flipX, offsetX: Math.round(p.x - (sw.x + ne.x) / 2), offsetY: Math.round(p.y - s.y) }
  };
});
const distTo = (b, x, y) => Math.max(Math.max(b.x - x, 0, x - (b.x + b.width - 1)), Math.max(b.y - y, 0, y - (b.y + b.height - 1)));
const distB = (x, y) => Math.min(...buildings.map((b) => distTo(b, x, y)));

// ------------------------------------------------------------------ 2) volno pod budovami a u rybářského domu
const isTree = (c) => c === 'T' || c === 'S';
let cleared = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (!isTree(rows[y][x]) && rows[y][x] !== 'R') continue;
  const near = buildings.some((b) => {
    const d = distTo(b, x, y);
    if (b.sprite.file === 'fishing-hut') return d <= CLEAR_FISHING;
    return d === 0; // ostatní budovy: jen přímo na půdorysu (les u lovecké chaty zůstává)
  });
  if (near) { rows[y][x] = '.'; cleared++; }
}

// ------------------------------------------------------------------ 3) les v dokreslené oblasti
const h2 = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 1442695041) ^ 0x2545f491; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const smooth = (x, y, c, s = 0) => { const gx = Math.floor(x / c), gy = Math.floor(y / c), fx = x / c - gx, fy = y / c - gy; const a = h2(gx, gy, s), b = h2(gx + 1, gy, s), cc = h2(gx, gy + 1, s), d = h2(gx + 1, gy + 1, s); return (a + (b - a) * fx) * (1 - fy) + (cc + (d - cc) * fx) * fy; };
const near = (x, y, r, test) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (test(rows[y + dy]?.[x + dx])) return true; return false; };
// Místa, kolem kterých nesmí růst strom (brány, rybolov, byliny, naleziště, jeskyně).
const keep = [...src.matchAll(/\bx: (\d+), y: (\d+)/g)].map((m) => [+m[1], +m[2]]);
const nearKeep = (x, y) => keep.some(([kx, ky]) => Math.max(Math.abs(kx - x), Math.abs(ky - y)) <= 2);
let planted = 0;
for (const key of DRAWN) {
  const [x, y] = key.split(',').map(Number);
  if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || rows[y][x] !== '.') continue;
  if (near(x, y, 1, (c) => c === ':' || c === '#' || c === '=' || c === 'D' || c === 'C' || c === 'G')) continue; // u cest volno
  if (distB(x, y) <= CLEAR_HOUSE || nearKeep(x, y)) continue;
  // Les s mýtinami: hustě tam, kde je šum vysoký, jinde jen řídké stromy.
  const n = smooth(x, y, 7, 1);
  const dense = n > 0.38 ? 0.85 : n > 0.25 ? 0.3 : 0;
  if (h2(x, y, 2) >= dense) continue;
  rows[y][x] = smooth(x, y, 9, 3) > 0.55 ? 'S' : 'T';
  planted++;
}

// ------------------------------------------------------------------ zápis
const ground = rows.map((r) => `    '${r.join('')}'`).join(',\n');
src = src.replace(gm[0], `\n  ground: [\n${ground}\n  ],\n`);
const fmt = (b) => `    { id: '${b.id}', name: '${b.name}', x: ${b.x}, y: ${b.y}, width: ${b.width}, height: ${b.height}, sprite: { file: '${b.sprite.file}', scale: ${b.sprite.scale}, flipX: ${b.sprite.flipX}, offsetX: ${b.sprite.offsetX}, offsetY: ${b.sprite.offsetY} } }`;
src = src.replace(/\n  buildings: \[\],\n/, `\n  // Budovy z editoru terénu (tools/verdant-buildings.mjs): sada v2, zatím bez interiérů (bez dveří).\n  buildings: [\n${buildings.map(fmt).join(',\n')}\n  ],\n`);
if (crlf) src = src.replace(/\n/g, '\r\n');
fs.writeFileSync(MAP_FILE, src);
console.log(`budovy ${buildings.length}: ${buildings.map((b) => `${b.id} ${b.x},${b.y} ${b.width}×${b.height}`).join('; ')}`);
console.log(`smazáno stromů/skal ${cleared}, nových stromů ${planted}`);
