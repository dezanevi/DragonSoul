// Herní mapa regionu z ručně nakreslené kostry (map-editor.html, uložená v tools/<id>-sketch.txt).
// Kostra je závazná (terén, voda, louky, cesty, skály, brány); skript jen doladí:
//   1) zkulturnění cest: přerušované tahy spojí, doplní rohy a zuby, cesta přes vodu = most,
//   2) jeskyně: z bloku zůstane jeden vchod (pravé dolní pole), za ním skalní stěna,
//   3) lomy: místa uvnitř ohrady ze skal (R) = zahloubený lom (map.quarries), sjezd z cesty,
//      v každém lomu dvě skupiny žil (QUARRY_DEPOSITS),
//   4) brány: podle okraje mapy k sousedovi v mřížce mapy světa (RegionSystem.grid).
// Stromy nepřidává (na rozdíl od tools/verdant-forest.mjs).
// Spuštění: node tools/region-from-sketch.mjs frostlands | stonehelm
import fs from 'node:fs';

const CONFIG = {
  frostlands: {
    id: 'Frostlands', exportName: 'FROSTLANDS_MAP', file: 'frostlands.js',
    quarryDeposits: [],
    zoneNoun: 'sněžná pláň', rareZoneName: 'Zamrzlá pláň',
    note: 'Sněžná pláň (*), ledové moře, skalní okraj (R).'
  },
  stonehelm: {
    id: 'Stonehelm Range', exportName: 'STONEHELM_MAP', file: 'stonehelm.js',
    // Lom blíž k bráně z Verdant Forest: Stříbrná žíla (20), Krystalová štěrbina (24);
    // druhý lom: Horská žíla (32), Jádrová krystalová dutina (38).
    quarryDeposits: [['N04', 'N29'], ['N06', 'N28']],
    quarryNames: ['Stříbrný lom', 'Horský lom'],
    interiorCliffsToRocks: true,
    zoneNoun: 'horská pastvina', rareZoneName: 'Pastvina obrů',
    note: 'Kamenitá suť (g), útesy (^), skalní hřbety (R), jezera na jihu.'
  },
  // Kostry z editoru (2. 12.): základ = automaticky vygenerovaná kostra + kresba z map-editor.html.
  'sandwraith-wastes': {
    id: 'Sandwraith Wastes', exportName: 'SANDWRAITH_WASTES_MAP', file: 'sandwraithWastes.js',
    quarryDeposits: [],
    zoneNoun: 'oáza', rareZoneName: 'Ztracená oáza',
    note: 'Poušť (s), kamenitá suť (g), oázy s loukami (,), dlážděné město uprostřed (#), útesy po okraji (^).'
  },
  'azure-coast': {
    id: 'Azure Coast', exportName: 'AZURE_COAST_MAP', file: 'azureCoast.js',
    quarryDeposits: [],
    // Brána na molu na jihovýchodě = plavba lodí na Mystic Isles (směrem by vyšla Sandwraith Wastes).
    gateTargets: [{ x: 93, y: 83, to: 'Mystic Isles' }],
    zoneNoun: 'pobřežní louka', rareZoneName: 'Louka ztroskotanců',
    note: 'Pobřeží: písečné pláže (s), moře (~), louky (,), přístavní město (#), mola (D).'
  },
  'skyreach-citadel': {
    id: 'Skyreach Citadel', exportName: 'SKYREACH_CITADEL_MAP', file: 'skyreachCitadel.js',
    quarryDeposits: [],
    zoneNoun: 'nebeská louka', rareZoneName: 'Louka gryfů',
    note: 'Náhorní louky (,), citadela z dlažby (#), řeka k jižnímu moři (~), útesy po okraji (^).'
  }
};
const key = process.argv[2];
const cfg = CONFIG[key];
if (!cfg) throw new Error(`Neznámý region "${key}" – možnosti: ${Object.keys(CONFIG).join(', ')}`);

// Mřížka mapy světa a propojení (bez importu z src – package.json ve src neumí node).
const regionSrc = fs.readFileSync(new URL('../src/systems/RegionSystem.js', import.meta.url), 'utf8');
const WORLD = [...regionSrc.matchAll(/id: (['"])(.+?)\1,\s*\n\s*grid: \[(\d+), (\d+)\],[\s\S]*?connections: \[([^\]]*)\]/g)]
  .map((m) => ({ id: m[2], grid: [+m[3], +m[4]], connections: [...m[5].matchAll(/(['"])(.+?)\1/g)].map((c) => c[2]) }));
const me = WORLD.find((w) => w.id === cfg.id);
if (!me) throw new Error('Region není v RegionSystem.js: ' + cfg.id);

const sketch = fs.readFileSync(new URL(`./${key}-sketch.txt`, import.meta.url), 'utf8').replace(/\r/g, '').trim().split('\n').map((r) => r.split(''));
const H = sketch.length;
const W = sketch[0].length;
if (sketch.some((r) => r.length !== W)) throw new Error('Kostra nemá všechny řádky stejně dlouhé.');
const rows = sketch.map((r) => r.slice());
const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? '~' : rows[y][x]);
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const set = (x, y, c) => { if (inside(x, y)) rows[y][x] = c; };
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const SOLID = '~^TSRFL';
const walkable = (c) => !SOLID.includes(c);
const isPath = (c) => ':#='.includes(c);
const LAND = '.,*gsadcTS';
const log = (...a) => console.log(...a);

const cellsOf = (pred) => { const out = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (pred(at(x, y), x, y)) out.push({ x, y }); return out; };
const clusters = (cells, n = N8) => {
  const k = (p) => `${p.x},${p.y}`;
  const left = new Map(cells.map((p) => [k(p), p]));
  const out = [];
  for (const p of cells) {
    if (!left.has(k(p))) continue;
    const group = [];
    const stack = [p];
    left.delete(k(p));
    while (stack.length) {
      const q = stack.pop();
      group.push(q);
      for (const [dx, dy] of n) { const kk = `${q.x + dx},${q.y + dy}`; if (left.has(kk)) { stack.push(left.get(kk)); left.delete(kk); } }
    }
    out.push(group);
  }
  return out;
};
const bbox = (g) => ({ x0: Math.min(...g.map((p) => p.x)), x1: Math.max(...g.map((p) => p.x)), y0: Math.min(...g.map((p) => p.y)), y1: Math.max(...g.map((p) => p.y)) });

// ------------------------------------------------------------------ 2) jeskyně
const caveTiles = [];
for (const g of clusters(cellsOf((c) => c === 'C'))) {
  const ex = Math.max(...g.map((p) => p.x)), ey = Math.max(...g.map((p) => p.y));
  for (const p of g) set(p.x, p.y, at(ex + 1, ey + 1) === '~' ? '^' : '.');
  // Pole bloku nahradí okolní terén (sníh, suť…), vchod je pravé dolní pole.
  const ground = [[1, 0], [0, 1], [1, 1]].map(([dx, dy]) => at(ex + dx, ey + dy)).find((c) => LAND.includes(c) && !'TS'.includes(c)) ?? '.';
  for (const p of g) set(p.x, p.y, ground);
  set(ex, ey, 'C');
  caveTiles.push({ x: ex, y: ey });
  for (let dy = -4; dy <= 0; dy++) for (let dx = -4; dx <= 0; dx++) {
    if (dx + dy > -2 || Math.hypot(dx, dy) > 3.6) continue;
    if (LAND.includes(at(ex + dx, ey + dy)) && !isPath(at(ex + dx, ey + dy))) set(ex + dx, ey + dy, '^');
  }
}
log('jeskyně:', caveTiles.map((c) => `${c.x},${c.y}`).join(' '));

// ------------------------------------------------------------------ 1) cesty
const pathLike = (c) => isPath(c) || c === 'C' || c === 'G';
const line = (a, b) => {
  const out = [];
  let x = a.x, y = a.y;
  while (x !== b.x || y !== b.y) {
    const dx = b.x - x, dy = b.y - y;
    if (Math.abs(dx) >= Math.abs(dy)) x += Math.sign(dx); else y += Math.sign(dy);
    out.push({ x, y });
  }
  return out;
};
let joined = 0;
const blockedPairs = new Set(); // dvojice, mezi kterými by spojka vedla přes skálu / útes
for (let guard = 0; guard < 400; guard++) {
  const groups = clusters(cellsOf(pathLike));
  let best = null;
  for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
    for (const a of groups[i]) for (const b of groups[j]) {
      const d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
      if (d < 7 && (!best || d < best.d) && !blockedPairs.has(`${a.x},${a.y}|${b.x},${b.y}`)) best = { d, a, b };
    }
  }
  if (!best) break;
  // Spojka nesmí vést přes skálu / útes (to jsou záměrné zdi).
  const route = line(best.a, best.b);
  if (route.some((p) => '^R'.includes(at(p.x, p.y)))) { blockedPairs.add(`${best.a.x},${best.a.y}|${best.b.x},${best.b.y}`); continue; }
  for (const p of route) { const c = at(p.x, p.y); if (!pathLike(c)) set(p.x, p.y, c === '~' ? '=' : ':'); }
  joined++;
}
let corners = 0;
for (let y = 0; y < H - 1; y++) for (let x = 0; x < W; x++) for (const sx of [1, -1]) {
  if (!isPath(at(x, y)) || !isPath(at(x + sx, y + 1)) || isPath(at(x + sx, y)) || isPath(at(x, y + 1))) continue;
  const [fx, fy] = at(x + sx, y) === '~' || '^R'.includes(at(x + sx, y)) ? [x, y + 1] : [x + sx, y];
  if ('^R'.includes(at(fx, fy))) continue;
  set(fx, fy, at(fx, fy) === '~' ? '=' : at(x, y) === '#' ? '#' : ':');
  corners++;
}
let teeth = 0;
for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
  const c = at(x, y);
  const paths = N4.map(([dx, dy]) => at(x + dx, y + dy)).filter(isPath);
  if (!isPath(c) && LAND.includes(c) && !'TS'.includes(c) && paths.length >= 3) { set(x, y, paths.filter((p) => p === '#').length >= 2 ? '#' : ':'); teeth++; }
}
let bridges = 0;
for (const [dx, dy] of [[0, 1], [1, 0]]) {
  const [px, py] = [dy, dx];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (at(x - dx, y - dy) !== '~' || !isPath(at(x, y))) continue;
    let len = 0;
    while (len < 4 && isPath(at(x + dx * len, y + dy * len))) len++;
    if (len > 3) continue;
    const ex = x + dx * len, ey = y + dy * len;
    if (![-1, 0, 1].some((k) => at(ex + px * k, ey + py * k) === '~')) continue;
    for (let i = 0; i < len; i++) { set(x + dx * i, y + dy * i, '='); bridges++; }
  }
}
log('cesty: spojek', joined, 'rohů', corners, 'zubů', teeth, 'mostů', bridges);

// ------------------------------------------------------------------ 3) lomy
// Ohrada = shluk skal (R) mimo okraj mapy, aspoň 20 polí; dno = suť uvnitř obdélníku ohrady
// dosažitelná ze středu (bez přechodu přes skály a cesty).
const quarries = [];
for (const g of clusters(cellsOf((c) => c === 'R'))) {
  const b = bbox(g);
  if (g.length < 20 || b.x0 <= 1 || b.y0 <= 1 || b.x1 >= W - 2 || b.y1 >= H - 2 || b.x1 - b.x0 < 5 || b.y1 - b.y0 < 5) continue;
  const seed = { x: Math.round((b.x0 + b.x1) / 2), y: Math.round((b.y0 + b.y1) / 2) };
  if (at(seed.x, seed.y) !== 'g') continue;
  const floor = [];
  const seen = new Set([`${seed.x},${seed.y}`]);
  const stack = [seed];
  while (stack.length) {
    const p = stack.pop();
    floor.push(p);
    for (const [dx, dy] of N4) {
      const x = p.x + dx, y = p.y + dy, k = `${x},${y}`;
      if (seen.has(k) || x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1 || at(x, y) !== 'g') continue;
      seen.add(k);
      stack.push({ x, y });
    }
  }
  if (floor.length < 20) continue;
  quarries.push({ cells: floor, set: seen, bbox: b });
}
// Sjezd: pole cesty u dna; když žádné není, poslední pole suti u dlážděné cesty = cesta (schody).
for (const q of quarries) {
  const touchesPath = q.cells.some((p) => N4.some(([dx, dy]) => at(p.x + dx, p.y + dy) === ':'));
  if (touchesPath) continue;
  const edge = q.cells.filter((p) => N4.some(([dx, dy]) => at(p.x + dx, p.y + dy) === '#'))
    .sort((a, b) => Math.abs(a.y - (q.bbox.y0 + q.bbox.y1) / 2) - Math.abs(b.y - (q.bbox.y0 + q.bbox.y1) / 2));
  const ramp = edge[0];
  if (ramp) {
    set(ramp.x, ramp.y, ':');
    q.cells = q.cells.filter((p) => p !== ramp);
    q.set.delete(`${ramp.x},${ramp.y}`);
  }
}

// Útesy ve vnitrozemí → skály (cfg.interiorCliffsToRocks): útes zůstane jen u vody (do 2 polí),
// u jeskyní a na okraji mapy. Až po vyhledání lomů, aby nové skály nevytvořily falešnou ohradu.
if (cfg.interiorCliffsToRocks) {
  const caveNear = (x, y) => caveTiles.some((c) => Math.abs(c.x - x) <= 4 && Math.abs(c.y - y) <= 4);
  const nearWater = (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inside(x + dx, y + dy) && at(x + dx, y + dy) === '~') return true; return false; };
  let n = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (at(x, y) === '^' && !nearWater(x, y) && !caveNear(x, y)) { set(x, y, 'R'); n++; }
  }
  log('útesy ve vnitrozemí → skály:', n);
}

// ------------------------------------------------------------------ 4) brány
// Shluk bran → soused v mřížce ve směru od středu mapy (i šikmo) mezi propojenými regiony.
const gates = clusters(cellsOf((c) => c === 'G'));
const exits = [];
for (const g of gates) {
  const cx = g.reduce((s, p) => s + p.x, 0) / g.length, cy = g.reduce((s, p) => s + p.y, 0) / g.length;
  const dx = Math.sign(Math.round((cx - (W - 1) / 2) / ((W - 1) / 2) * 1.4)), dy = Math.sign(Math.round((cy - (H - 1) / 2) / ((H - 1) / 2) * 1.4));
  const options = me.connections.map((id) => WORLD.find((w) => w.id === id)).filter(Boolean)
    .map((w) => ({ w, ox: w.grid[0] - me.grid[0], oy: w.grid[1] - me.grid[1] }));
  // Ruční přiřazení (cfg.gateTargets: pole brány → soused) má přednost před směrem.
  const forced = cfg.gateTargets?.find((t) => g.some((p) => p.x === t.x && p.y === t.y));
  const target = (forced && options.find((o) => o.w.id === forced.to)) ?? options.find((o) => o.ox === dx && o.oy === dy)
    ?? options.sort((a, b) => Math.hypot(a.ox - dx, a.oy - dy) - Math.hypot(b.ox - dx, b.oy - dy))[0];
  if (!target) { console.warn('brána bez souseda', g); continue; }
  // Brána na molu / u vody = plavba lodí (WorldScene – výzva „plout lodí“).
  const boat = g.some((p) => N8.some(([dx, dy]) => inside(p.x + dx, p.y + dy) && 'D~'.includes(at(p.x + dx, p.y + dy))));
  for (const p of g) exits.push({ x: p.x, y: p.y, to: target.w.id, ...(boat ? { boat: true } : {}) });
}
log('brány:', [...new Set(exits.map((e) => e.to))].map((to) => `${to} (${exits.filter((e) => e.to === to).map((e) => `${e.x},${e.y}`).join(' ')})`).join(' · '));

// Lomy od nejbližšího k bráně z prvního propojeného regionu (vstup do oblasti).
const entry = exits.find((e) => e.to === me.connections[0]) ?? exits[0];
quarries.sort((a, b) => Math.hypot(a.bbox.x0 - entry.x, a.bbox.y0 - entry.y) - Math.hypot(b.bbox.x0 - entry.x, b.bbox.y0 - entry.y));
const oreGroups = [];
quarries.forEach((q, qi) => {
  const [d1, d2] = cfg.quarryDeposits[qi] ?? [];
  if (!d1) return;
  const cx = q.cells.reduce((s, p) => s + p.x, 0) / q.cells.length, cy = q.cells.reduce((s, p) => s + p.y, 0) / q.cells.length;
  const centers = q.cells.filter((p) => N4.every(([dx, dy]) => q.set.has(`${p.x + dx},${p.y + dy}`)));
  let best = null;
  for (let i = 0; i < centers.length; i++) for (let j = i + 1; j < centers.length; j++) {
    const a = centers[i], b = centers[j];
    const gap = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    if (gap < 3) continue;
    const score = Math.min(gap, 5) * 100 - Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy);
    if (!best || score > best.score) best = { a, b, score };
  }
  if (!best) throw new Error(`V lomu ${qi} není místo pro dvě skupiny žil.`);
  oreGroups.push({ deposit: d1, x: best.a.x, y: best.a.y }, { deposit: d2, x: best.b.x, y: best.b.y });
});
log('lomy:', quarries.map((q, i) => `${cfg.quarryNames?.[i] ?? 'lom'} ${q.cells.length} polí (${q.bbox.x0}–${q.bbox.x1}, ${q.bbox.y0}–${q.bbox.y1})`).join(' · '));
log('žíly:', oreGroups.map((o) => `${o.deposit} ${o.x},${o.y}`).join(' · '));

// ------------------------------------------------------------------ louky setkání
// Podle plánu výskytu (src/data/regionEncounters.json): úroveň roste s cestou od vstupní brány,
// druhy podle vzdálenosti (blízko / středně / daleko), nejodlehlejší louka je vzácná.
const plan = JSON.parse(fs.readFileSync(new URL('../src/data/regionEncounters.json', import.meta.url), 'utf8'))[cfg.id];
const DIST = new Int32Array(W * H).fill(-1);
{
  const q = [[entry.x, entry.y]];
  DIST[entry.y * W + entry.x] = 0;
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy;
      if (!inside(nx, ny) || DIST[ny * W + nx] >= 0 || !walkable(at(nx, ny))) continue;
      DIST[ny * W + nx] = DIST[y * W + x] + 1;
      q.push([nx, ny]);
    }
  }
}
let meadows = clusters(cellsOf((c) => c === ',')).filter((g) => g.length >= 6).map((cells) => ({ cells, ...bbox(cells) }));
for (let merged = true; merged;) {
  merged = false;
  outer: for (let i = 0; i < meadows.length; i++) for (let j = i + 1; j < meadows.length; j++) {
    const a = meadows[i], b = meadows[j];
    if (a.x0 <= b.x1 && b.x0 <= a.x1 && a.y0 <= b.y1 && b.y0 <= a.y1) {
      meadows[i] = { cells: [...a.cells, ...b.cells], x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1) };
      meadows.splice(j, 1);
      merged = true;
      break outer;
    }
  }
}
for (const m of meadows) {
  const ds = m.cells.map((c) => DIST[c.y * W + c.x]).filter((v) => v >= 0);
  m.d = ds.length ? Math.min(...ds) : Infinity;
  m.cx = m.cells.reduce((s, c) => s + c.x, 0) / m.cells.length;
  m.cy = m.cells.reduce((s, c) => s + c.y, 0) / m.cells.length;
}
meadows = meadows.filter((m) => Number.isFinite(m.d)).sort((a, b) => a.d - b.d);
const compass = (m) => {
  const ns = m.cy < H * 0.36 ? 'Severo' : m.cy > H * 0.64 ? 'Jiho' : '';
  const ew = m.cx < W * 0.36 ? 'západní' : m.cx > W * 0.64 ? 'východní' : '';
  if (ns && ew) return ns + ew;
  if (ns) return ns === 'Severo' ? 'Severní' : 'Jižní';
  return ew ? ew[0].toUpperCase() + ew.slice(1) : 'Prostřední';
};
const zones = [];
if (plan?.tiers && meadows.length) {
  const dMin = meadows[0].d, dMax = meadows[meadows.length - 1].d;
  const [L0, L1] = plan.levels;
  const used = new Map();
  meadows.forEach((m, i) => {
    const t = (m.d - dMin) / Math.max(1, dMax - dMin);
    const lo = L0 + Math.round((L1 - 2 - L0) * t);
    const rare = meadows.length > 1 && i === meadows.length - 1;
    let name = rare ? cfg.rareZoneName : `${compass(m)} ${cfg.zoneNoun}`;
    const n = (used.get(name) ?? 0) + 1;
    used.set(name, n);
    if (n > 1) name += ` ${['', '', 'II', 'III', 'IV', 'V'][n] ?? n}`;
    const tier = plan.tiers[t < 0.34 ? 0 : t < 0.67 ? 1 : 2];
    zones.push({ id: `${key}_meadow_${i + 1}`, name, x0: m.x0, y0: m.y0, x1: m.x1, y1: m.y1, level: [lo, lo + 2], species: rare ? plan.rare : tier, rare, cells: m.cells, d: m.d });
  });
  // Pole louky patří do první zóny, jejíž obdélník ho obsahuje – kontrola překryvů.
  let wrong = 0;
  for (const z of zones) for (const c of z.cells) if (zones.find((q) => c.x >= q.x0 && c.x <= q.x1 && c.y >= q.y0 && c.y <= q.y1) !== z) wrong++;
  if (wrong) console.warn('polí louky v cizí zóně:', wrong);
}
log('louky:', zones.map((z) => `${z.name} ${z.level.join('–')} d${z.d}${z.rare ? ' vzácná' : ''}`).join(' · '));

// ------------------------------------------------------------------ dosažitelnost
const spawnGate = entry;
const dirIn = { x: Math.sign((W - 1) / 2 - spawnGate.x), y: Math.sign((H - 1) / 2 - spawnGate.y) };
let spawn = { x: spawnGate.x, y: spawnGate.y };
for (let i = 1; i <= 3; i++) { const p = { x: spawnGate.x + dirIn.x * i, y: spawnGate.y + dirIn.y * i }; if (walkable(at(p.x, p.y))) spawn = p; }
const seen = new Uint8Array(W * H);
{
  const q = [[spawn.x, spawn.y]];
  seen[spawn.y * W + spawn.x] = 1;
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy;
      if (!inside(nx, ny) || seen[ny * W + nx] || !walkable(at(nx, ny))) continue;
      seen[ny * W + nx] = 1;
      q.push([nx, ny]);
    }
  }
}
const targets = [
  ...exits.map((e) => ({ ...e, what: `brána ${e.to}` })),
  ...caveTiles.map((c) => ({ ...c, what: 'jeskyně' })),
  ...oreGroups.map((o) => ({ x: o.x, y: o.y - 1, what: o.deposit })),
  ...clusters(cellsOf((c) => c === ',')).filter((g) => g.length >= 6).map((g) => ({ ...g[0], what: 'louka' }))
];
const unreachable = targets.filter((t) => !seen[t.y * W + t.x]);
log('nedosažitelné:', unreachable.length ? unreachable.map((t) => `${t.what} ${t.x},${t.y}`).join(' · ') : 'nic');

// ------------------------------------------------------------------ zápis
const mask = (q) => {
  const b = bbox(q.cells);
  const lines = [];
  for (let y = b.y0; y <= b.y1; y++) {
    let s = '';
    for (let x = b.x0; x <= b.x1; x++) s += q.set.has(`${x},${y}`) ? 'q' : '.';
    lines.push(s);
  }
  return { x0: b.x0, y0: b.y0, rows: lines };
};
const areas = quarries.map((q, i) => ({ name: cfg.quarryNames?.[i] ?? 'Lom', ...q.bbox }));
const out = `// Mapa regionu ${cfg.id}: ${W} × ${H} polí, logická mřížka (ve hře izometricky).
// ${cfg.note}
//
// Vygenerováno skriptem tools/region-from-sketch.mjs ${key} z ručně nakreslené kostry
// (tools/${key}-sketch.txt, editor map-editor.html). Neupravovat ručně – změny dělat v editoru
// a skript spustit znovu.
//
// Znaky viz src/data/tiles.js (* sníh, g kamenitá suť, ^ útes, R skála, ~ voda, , louka,
// : cesta, # dlažba, = most, C jeskyně, G brána).

// Skupina v lomu: skála na poli (x, y) a kolem ní 4 naleziště téhož druhu (S, J, Z, V).
const oreGroup = (deposit, x, y) => [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => ({ deposit, x: x + dx, y: y + dy }));

export const ${cfg.exportName} = {
  id: '${cfg.id}',
  name: '${cfg.id}',
  // Kultivace cest při načtení (data/maps/index.js): stromy u cesty pryč, mezi cestou a loukou tráva.
  cultivatePaths: true,
  ground: [
${rows.map((r) => `    '${r.join('')}'`).join(',\n')}
  ],
  spawn: { x: ${spawn.x}, y: ${spawn.y} },
  exits: [
${exits.map((e) => `    { x: ${e.x}, y: ${e.y}, to: ${e.to.includes("'") ? JSON.stringify(e.to) : `'${e.to}'`}${e.boat ? ', boat: true' : ''} }`).join(',\n')}
  ],
  // Zahloubené lomy: jen tato pole suti jsou dno lomu (q), ostatní suť je rovná (WorldScene.isQuarry).
  quarries: [
${quarries.map((q) => { const m = mask(q); return `    { x0: ${m.x0}, y0: ${m.y0}, rows: [\n${m.rows.map((r) => `      '${r}'`).join(',\n')}\n    ] }`; }).join(',\n')}
  ],
  areas: [
${areas.map((a) => `    { name: '${a.name}', x0: ${a.x0}, y0: ${a.y0}, x1: ${a.x1}, y1: ${a.y1} }`).join(',\n')}
  ],
  buildings: [],
  decor: [
${oreGroups.map((o) => `    ['oreRock', ${o.x}, ${o.y}, '${o.deposit}']`).join(',\n')}
  ],
  points: [],
  // Louky setkání podle plánu výskytu (src/data/regionEncounters.json), úroveň roste od vstupní brány.
  encounterZones: [
${zones.map((z) => `    { id: '${z.id}', name: '${z.name}', x0: ${z.x0}, y0: ${z.y0}, x1: ${z.x1}, y1: ${z.y1}, level: [${z.level.join(', ')}], species: [${z.species.map((s) => `'${s}'`).join(', ')}]${z.rare ? ', rare: true' : ''} }`).join(',\n')}
  ],
  fishingSpots: [],
  miningSpots: [
${oreGroups.map((o) => `    ...oreGroup('${o.deposit}', ${o.x}, ${o.y})`).join(',\n')}
  ],
  herbSpots: []
};
`;
fs.writeFileSync(new URL(`../src/data/maps/${cfg.file}`, import.meta.url), out);
log('zapsáno src/data/maps/' + cfg.file);
