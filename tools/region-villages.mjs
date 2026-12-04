// Vesnice na dlážděných plochách regionů (Stonehelm, Sandwraith Wastes, Frostlands, Azure Coast).
// Spuštění: node tools/region-villages.mjs [--dry]
//
// Každá budova = v2 sprite (public/assets/buildings/greenvale/v2) na půdorysu x, y, w, h.
// Dveře se počítají z nakreslených dveří ve spritu (DOOR_ANCHORS: spodní střed dveří v oříznuté
// textuře) – dveřní pole leží přímo před nimi a obrázek se posune (offsetX/Y) tak, aby spodek
// dveří seděl přesně na hraně pole. Nerozbitné: skript přepíše jen pole `buildings: [...]` v mapě.
import fs from 'node:fs';

const TILE = 64;
// [šířka, výška oříznuté textury, x a y spodku dveří, stěna s dveřmi bez zrcadlení: x = JV, y = JZ]
export const DOOR_ANCHORS = {
  tavern: [294, 246, 210, 232, 'x'], 'house-red': [258, 214, 179, 201, 'x'], 'house-thatch': [258, 211, 191, 199, 'x'],
  'hunter-lodge': [239, 223, 156, 211, 'x'], 'fishing-hut': [255, 216, 81, 205, 'y'], 'house-blue': [248, 213, 183, 202, 'x'],
  'house-green': [252, 213, 194, 201, 'x'], smithy: [292, 278, 192, 253, 'x'], alchemist: [274, 221, 213, 196, 'x'],
  'stall-pots': [179, 169, 48, 159, 'y'], 'stall-fish': [171, 168, 44, 157, 'y'], 'stall-fruit': [187, 168, 133, 150, 'x'],
  church: [247, 234, 48, 229, 'y'], warehouse: [284, 223, 82, 219, 'y']
};

const scr = (lx, ly) => ({ x: (lx - ly) * TILE, y: (lx + ly) * TILE / 2 });

// Posun obrázku a dveřní pole pro budovu; dveře na stěně `face` (x = JV, y = JZ), pole `at` podél stěny.
function placeDoor(b, at) {
  const [W, H, dx, dy, face0] = DOOR_ANCHORS[b.file];
  const face = b.flip ? (face0 === 'x' ? 'y' : 'x') : face0;
  const west = scr(b.x, b.y + b.h), east = scr(b.x + b.w, b.y), south = scr(b.x + b.w, b.y + b.h);
  const cx = (west.x + east.x) / 2;
  const fx = b.flip ? (W - dx) / W : dx / W;
  const px = cx + (fx - 0.5) * W * b.scale, py = south.y - (H - dy) * b.scale; // dveře při posunu 0
  const door = face === 'x' ? { x: b.x + b.w, y: b.y + at } : { x: b.x + at, y: b.y + b.h };
  const edge = face === 'x' ? scr(door.x, door.y + 0.5) : scr(door.x + 0.5, door.y);
  return { door, face, offsetX: Math.round(edge.x - px), offsetY: Math.round(edge.y - py) };
}

// Dveře podél stěny tak, aby byl posun obrázku co nejmenší (obrázek sedí na půdorysu).
function bestDoor(b) {
  const [, , , , face0] = DOOR_ANCHORS[b.file];
  const face = b.flip ? (face0 === 'x' ? 'y' : 'x') : face0;
  const len = face === 'x' ? b.h : b.w;
  let best = null;
  for (let at = 0; at < len; at++) {
    const p = placeDoor(b, at);
    const cost = Math.hypot(p.offsetX, p.offsetY * 2);
    if (!best || cost < best.cost) best = { ...p, cost };
  }
  return best;
}

// ---------------------------------------------------------------- vesnice
// [id, název, sprite, x, y, w, h, zrcadlit (dveře na JZ), měřítko, 'wild' = mimo dlažbu (na suti / louce)]
const VILLAGES = {
  stonehelm: {
    file: 'src/data/maps/stonehelm.js',
    buildings: [
      ['stonehelm_tavern', 'Hostinec U Krumpáče', 'tavern', 52, 53, 4, 3, false, 1.5],
      ['stonehelm_smithy', 'Kovárna Kamenné osady', 'smithy', 57, 56, 3, 3, false, 1.3],
      ['stonehelm_stall', 'Stánek s výstrojí', 'stall-pots', 60, 62, 3, 2, true, 1.3],
      ['stonehelm_healer', 'Dům ranhojičky', 'house-green', 49, 61, 3, 3, false, 1.5],
      ['stonehelm_warehouse', 'Řemeslná dílna', 'warehouse', 60, 66, 4, 3, true, 1.5],
      ['stonehelm_house', 'Dům starého horníka', 'house-red', 66, 67, 3, 3, true, 1.5],
      // Opuštěná chata v divočině (příběh úr. 32–35) – mimo dlažbu, na suti (wild).
      ['stonehelm_hut', 'Opuštěná chata', 'house-thatch', 101, 73, 3, 3, false, 1.5, 'wild']
    ]
  },
  sandwraith: {
    file: 'src/data/maps/sandwraithWastes.js',
    buildings: [
      ['sandwraith_tavern', 'Karavanní hostinec', 'tavern', 48, 52, 4, 3, false, 1.5],
      ['sandwraith_stall', 'Stánek s ovocem z oázy', 'stall-fruit', 63, 52, 3, 2, false, 1.3],
      ['sandwraith_healer', 'Dům léčitelky z oázy', 'house-thatch', 48, 62, 3, 3, false, 1.5],
      ['sandwraith_smithy', 'Pouštní kovárna', 'smithy', 62, 58, 4, 4, true, 1.4],
      ['sandwraith_alchemist', 'Alchymistova karavana', 'alchemist', 53, 66, 3, 3, false, 1.4],
      ['sandwraith_house', 'Dům karavaníka', 'house-red', 63, 66, 3, 3, true, 1.5]
    ]
  },
  frostlands: {
    file: 'src/data/maps/frostlands.js',
    buildings: [
      ['frostlands_tavern', 'Hostinec U Zamrzlého potoka', 'tavern', 54, 49, 4, 3, false, 1.5],
      ['frostlands_stall', 'Stánek s kožešinami', 'stall-pots', 63, 49, 3, 2, true, 1.3],
      ['frostlands_healer', 'Dům léčitelky', 'house-blue', 54, 54, 3, 3, false, 1.5],
      ['frostlands_lodge', 'Chata lovce kožešin', 'hunter-lodge', 61, 53, 3, 3, true, 1.5],
      ['frostlands_smithy', 'Severní kovárna', 'smithy', 65, 52, 3, 3, false, 1.3]
    ]
  },
  azure: {
    file: 'src/data/maps/azureCoast.js',
    buildings: [
      ['azure_tavern', 'Přístavní hostinec', 'tavern', 50, 53, 4, 3, false, 1.5],
      ['azure_stall', 'Stánek s rybami', 'stall-fish', 60, 54, 3, 2, true, 1.3],
      ['azure_fishing_hut', 'Přístavní rybárna', 'fishing-hut', 62, 59, 3, 4, true, 1.5],
      ['azure_healer', 'Dům léčitelky', 'house-blue', 50, 62, 3, 3, false, 1.5],
      ['azure_smithy', 'Lodní kovárna', 'smithy', 57, 64, 4, 4, false, 1.4],
      ['azure_warehouse', 'Přístavní dílna', 'warehouse', 56, 72, 4, 3, true, 1.5],
      ['azure_house', 'Dům starého kapitána', 'house-green', 50, 69, 3, 3, false, 1.5]
    ]
  }
};

const dry = process.argv.includes('--dry');
const show = process.argv.includes('--show');
let problems = 0;
for (const [key, village] of Object.entries(VILLAGES)) {
  let src = fs.readFileSync(village.file, 'utf8');
  const crlf = src.includes('\r\n');
  src = src.replace(/\r\n/g, '\n');
  const ground = src.match(/\n  ground: \[\n([\s\S]*?)\n  \],?\n/)[1].split('\n').map((l) => l.trim().replace(/^'|',?$/g, ''));
  const occupied = new Map();
  const out = [];
  for (const [id, name, file, x, y, w, h, flip, scale, wild] of village.buildings) {
    const b = { id, name, file, x, y, w, h, flip, scale };
    const okGround = (c) => c === '#' || (wild === 'wild' && (c === 'g' || c === ','));
    const p = bestDoor(b);
    // Půdorys + 1 pole okolo nesmí zasahovat do jiné budovy; půdorys i dveře na dlažbě.
    for (let ty = y; ty < y + h; ty++) for (let tx = x; tx < x + w; tx++) {
      if (!okGround(ground[ty][tx])) { problems++; console.log(`${id}: půdorys (${tx},${ty}) není dlažba (${ground[ty][tx]})`); }
      if (occupied.has(`${tx},${ty}`)) { problems++; console.log(`${id}: překryv s ${occupied.get(`${tx},${ty}`)}`); }
    }
    for (let ty = y - 1; ty <= y + h; ty++) for (let tx = x - 1; tx <= x + w; tx++) occupied.set(`${tx},${ty}`, id);
    if (!okGround(ground[p.door.y][p.door.x])) { problems++; console.log(`${id}: dveře (${p.door.x},${p.door.y}) nejsou na dlažbě`); }
    if (Math.abs(p.offsetX) > 90 || Math.abs(p.offsetY) > 60) console.log(`${id}: velký posun obrázku ${p.offsetX}/${p.offsetY}`);
    out.push({ ...b, ...p });
  }
  if (show) {
    const grid = ground.map((r) => r.split(''));
    for (const b of out) {
      for (let ty = b.y; ty < b.y + b.h; ty++) for (let tx = b.x; tx < b.x + b.w; tx++) grid[ty][tx] = 'B';
      grid[b.door.y][b.door.x] = 'D';
    }
    const xs = out.flatMap((b) => [b.x, b.x + b.w]), ys = out.flatMap((b) => [b.y, b.y + b.h]);
    const x0 = Math.min(...xs) - 4, x1 = Math.max(...xs) + 4, y0 = Math.min(...ys) - 3, y1 = Math.max(...ys) + 3;
    console.log(`== ${key}`);
    for (let ty = y0; ty <= y1; ty++) console.log(String(ty).padStart(3), grid[ty].slice(x0, x1 + 1).join(''), ty === y0 ? `  (x od ${x0})` : '');
  }
  const lines = out.map((b) => `    { id: '${b.id}', name: '${b.name}', x: ${b.x}, y: ${b.y}, width: ${b.w}, height: ${b.h}, door: { x: ${b.door.x}, y: ${b.door.y} }, sprite: { file: '${b.file}', scale: ${b.scale}, flipX: ${b.flip}, offsetX: ${b.offsetX}, offsetY: ${b.offsetY} } }`);
  const block = `  buildings: [\n    // Vesnice na dlažbě – generuje tools/region-villages.mjs (dveře podle nakreslených dveří ve spritu).\n${lines.join(',\n')}\n  ],`;
  src = src.replace(/\n  buildings: \[[\s\S]*?\n?  \],|\n  buildings: \[\],/, `\n${block}`);
  if (!dry) fs.writeFileSync(village.file, crlf ? src.replace(/\n/g, '\r\n') : src);
}
console.log(problems ? `Problémy: ${problems}` : 'OK');
