// Verdant Forest – herní mapa z ručně nakreslené kostry (map-editor.html?region=verdant,
// uložená v tools/verdant-forest-sketch.txt). Kostra (voda, louky, cesty, dlažba, lomy, molo,
// jeskyně, brány) je závazná, skript doplní:
//   1) zkulturnění cest: přerušované a kostrbaté tahy se spojí v souvislé cesty, výčnělky
//      a zuby se zarovnají, cesta přes řeku = most, cesty dovedou k jeskyním,
//   2) jeskyně: z bloku 2 × 2 zůstane jeden vchod, za ním skalní stěna (útes),
//   3) útesy podél moře a okraje mapy (u řeky ne – břehy zůstávají přístupné),
//   4) les na trávě (listnáče, ostrůvky smrků, balvany) s mýtinami,
//   5) průchody lesem ke všem loukám, lomům, jeskyním, molu a branám.
// Zapisuje src/data/maps/verdantForest.js. Spuštění: node tools/verdant-forest.mjs
import fs from 'node:fs';

const SKETCH = new URL('./verdant-forest-sketch.txt', import.meta.url);
const OUT = new URL('../src/data/maps/verdantForest.js', import.meta.url);
const sketch = fs.readFileSync(SKETCH, 'utf8').replace(/\r/g, '').trim().split('\n').map((r) => r.split(''));
const H = sketch.length;
const W = sketch[0].length;
if (sketch.some((r) => r.length !== W)) throw new Error('Kostra nemá všechny řádky stejně dlouhé.');
const rows = sketch.map((r) => r.slice());
const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? '~' : rows[y][x]);
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const set = (x, y, c) => { if (inside(x, y)) rows[y][x] = c; };
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
// Vyhlazený šum (shluky smrků, mýtiny).
const smooth = (x, y, cell, salt) => {
  const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
  const fx = x / cell - gx, fy = y / cell - gy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hash(a + salt * 31, b - salt * 17);
  const a = h(gx, gy), b = h(gx + 1, gy), c = h(gx, gy + 1), d = h(gx + 1, gy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
};
const SOLID = '~^TSRF';
const walkable = (c) => !SOLID.includes(c);
const isPath = (c) => ':#='.includes(c);
const log = (...a) => console.log(...a);

// ------------------------------------------------------------------ pevné body z kostry
const cellsOf = (ch) => { const out = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === ch) out.push({ x, y }); return out; };
const clusters = (cells) => {
  const key = (p) => `${p.x},${p.y}`;
  const left = new Map(cells.map((p) => [key(p), p]));
  const out = [];
  for (const p of cells) {
    if (!left.has(key(p))) continue;
    const group = [];
    const stack = [p];
    left.delete(key(p));
    while (stack.length) {
      const q = stack.pop();
      group.push(q);
      for (const [dx, dy] of N8) { const k = `${q.x + dx},${q.y + dy}`; if (left.has(k)) { stack.push(left.get(k)); left.delete(k); } }
    }
    out.push(group);
  }
  return out;
};
// Brána do Stonehelm Range: konec dlážděné cesty na východním okraji mapy (Stonehelm leží
// na mapě světa na východ až severovýchod).
for (let y = 0; y < H; y++) if (isPath(at(W - 1, y))) set(W - 1, y, 'G');
const gates = clusters(cellsOf('G'));
const caves = clusters(cellsOf('C'));
const docks = cellsOf('D');
const quarries = clusters(cellsOf('g'));
log('brány:', gates.map((g) => g.map((p) => `${p.x},${p.y}`).join(' ')));
log('jeskyně:', caves.length, 'lomy:', quarries.length, 'molo polí:', docks.length);

// ------------------------------------------------------------------ 2) jeskyně
// Vchod = pravé dolní pole bloku (ústí k jihovýchodu, ke kameře). Levé horní pole bloku
// a pole šikmo za vchodem jsou skalní stěna; zbylá pole bloku tráva.
const caveTiles = [];
for (const g of caves) {
  const ex = Math.max(...g.map((p) => p.x)), ey = Math.max(...g.map((p) => p.y));
  for (const p of g) set(p.x, p.y, '.');
  set(ex, ey, 'C');
  caveTiles.push({ x: ex, y: ey });
  for (let dy = -4; dy <= 0; dy++) for (let dx = -4; dx <= 0; dx++) {
    const x = ex + dx, y = ey + dy;
    if (dx + dy > -2 || Math.hypot(dx, dy) > 3.6) continue;
    if ('.,TSR'.includes(at(x, y))) set(x, y, '^');
  }
}

// ------------------------------------------------------------------ 1) zkulturnění cest
// a) Spojit přerušované tahy: dvě skupiny cesty blíž než 6 polí → rovná spojka (cesta přes
//    trávu a louku, přes vodu most). Vchod do jeskyně se počítá jako cesta, aby k němu vedla.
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
for (let guard = 0; guard < 400; guard++) {
  const groups = clusters((() => { const o = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (pathLike(at(x, y))) o.push({ x, y }); return o; })());
  let best = null;
  for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
    for (const a of groups[i]) for (const b of groups[j]) {
      const d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
      if (d < 7 && (!best || d < best.d)) best = { d, a, b };
    }
  }
  if (!best) break;
  for (const p of line(best.a, best.b)) {
    const c = at(p.x, p.y);
    if (pathLike(c)) continue;
    set(p.x, p.y, c === '~' ? '=' : c === '^' ? ':' : ':');
  }
  joined++;
}
log('spojené úseky cest:', joined);

// b) Cesta šikmo přes roh (jen diagonální dotyk) → doplnit roh, aby byla souvislá.
let corners = 0;
for (let y = 0; y < H - 1; y++) for (let x = 0; x < W; x++) {
  for (const sx of [1, -1]) {
    if (!isPath(at(x, y)) || !isPath(at(x + sx, y + 1))) continue;
    if (isPath(at(x + sx, y)) || isPath(at(x, y + 1))) continue;
    const fill = at(x + sx, y) === '~' ? [x, y + 1] : [x + sx, y];
    set(fill[0], fill[1], at(fill[0], fill[1]) === '~' ? '=' : at(x, y) === '#' ? '#' : ':');
    corners++;
  }
}
log('doplněné rohy cest:', corners);

// c) Zarovnání okrajů: zub (pole mimo cestu s cestou z ≥ 3 stran ze 4) se zaplní,
//    výčnělek (pole cesty, které má jen 1 souseda cesty a vedle něj širší cestu) zmizí.
let teeth = 0, spurs = 0;
for (let pass = 0; pass < 2; pass++) {
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const c = at(x, y);
    const around = N4.map(([dx, dy]) => at(x + dx, y + dy));
    const paths = around.filter(isPath);
    if (!isPath(c) && '.,'.includes(c) && paths.length >= 3) {
      set(x, y, paths.filter((p) => p === '#').length >= 2 ? '#' : ':');
      teeth++;
    }
  }
}
for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
  const c = at(x, y);
  if (c !== ':') continue;
  const n4 = N4.filter(([dx, dy]) => pathLike(at(x + dx, y + dy)));
  const n8 = N8.filter(([dx, dy]) => pathLike(at(x + dx, y + dy)));
  // Osamocený bod (žádný soused) nebo jednopolový výčnělek u široké cesty.
  if (n8.length === 0 || (n4.length === 1 && n8.length === 1 && pathLike(at(x + n4[0][0] * 2, y + n4[0][1] * 2)) && pathLike(at(x + n4[0][0] + n4[0][1], y + n4[0][1] + n4[0][0])))) {
    set(x, y, '.');
    spurs++;
  }
}
log('zaplněné zuby:', teeth, 'odstraněné výčnělky:', spurs);

// d) Cesta k řece: voda mezi dvěma poli cesty (přes 1–3 pole) → most.
let bridges = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (at(x, y) !== '~') continue;
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    for (let span = 1; span <= 3; span++) {
      const a = { x: x - dx, y: y - dy };
      const b = { x: x + dx * span, y: y + dy * span };
      const water = Array.from({ length: span }, (_, i) => at(x + dx * i, y + dy * i));
      if (isPath(at(a.x, a.y)) && isPath(at(b.x, b.y)) && water.every((w) => w === '~' || w === '=')) {
        for (let i = 0; i < span; i++) { if (at(x + dx * i, y + dy * i) === '~') { set(x + dx * i, y + dy * i, '='); bridges++; } }
        break;
      }
    }
  }
}
// e) Cesta nakreslená přes řeku (řeka pod cestou přerušená): krátký úsek cesty (1–3 pole)
//    s vodou před ním a vodou za ním (i šikmo) → most.
for (const [dx, dy] of [[0, 1], [1, 0]]) {
  const [px, py] = [dy, dx]; // kolmý směr pro šikmé navázání řeky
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
log('pole mostů:', bridges);

// ------------------------------------------------------------------ 3) útesy
// Jen u širé vody (moře, velká zátoka): v okně 7 × 7 kolem pole aspoň 17 polí vody. Řeka
// (1–2 pole široká) útesy nemá. Okraj mapy = útes. Volno zůstává u cest, mola, bran a jeskyní.
const keepClear = new Set();
const markClear = (x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) keepClear.add(`${x + dx},${y + dy}`); };
for (const g of gates) for (const p of g) markClear(p.x, p.y, 3);
for (const d of docks) markClear(d.x, d.y, 2);
for (const c of caveTiles) markClear(c.x + 1, c.y + 1, 1);
const waterAround = (x, y, r) => { let n = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (at(x + dx, y + dy) === '~') n++; return n; };
const toCliff = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const c = at(x, y);
  if (!'.,TSRg'.includes(c) || keepClear.has(`${x},${y}`)) continue;
  const border = x === 0 || y === 0 || x === W - 1 || y === H - 1;
  const touch = N8.some(([dx, dy]) => at(x + dx, y + dy) === '~');
  const touch2 = !touch && N8.some(([dx, dy]) => at(x + dx * 2, y + dy * 2) === '~');
  const sea = waterAround(x, y, 3) >= 17;
  // Druhá řada útesů jen místy (vlnitá skalní hrana).
  if (border || (touch && sea) || (touch2 && sea && smooth(x, y, 5, 3) > 0.62)) toCliff.push([x, y]);
}
for (const [x, y] of toCliff) set(x, y, '^');
log('útesů:', toCliff.length);

// ------------------------------------------------------------------ 4) les
// Tráva → les mimo okolí cest (1 pole; zbytek doladí kultivace při načtení), bran, mola
// a jeskyní. Mýtiny podle šumu. Druhy: listnáče, smrky ve shlucích, občas balvan.
const keepTree = new Set(keepClear);
const markTree = (x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) keepTree.add(`${x + dx},${y + dy}`); };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (':#=DCGg'.includes(at(x, y))) markTree(x, y, 1);
for (const c of caveTiles) markTree(c.x + 1, c.y + 1, 2);
let trees = 0, glades = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (at(x, y) !== '.' || keepTree.has(`${x},${y}`)) continue;
  if (smooth(x, y, 7, 1) < 0.2) { glades++; continue; } // mýtina
  const spruce = smooth(x, y, 6, 2) > 0.62;
  const r = hash(x, y);
  set(x, y, r < 0.025 ? 'R' : spruce ? (r < 0.8 ? 'S' : 'T') : (r < 0.88 ? 'T' : 'S'));
  trees++;
}
log('stromů:', trees, 'polí mýtin:', glades);

// ------------------------------------------------------------------ 6) naleziště, louky setkání
const topGate = gates.reduce((a, g) => (Math.min(...g.map((p) => p.y)) < Math.min(...a.map((p) => p.y)) ? g : a));
// Vzdálenost chůze od brány z Greenvale (přes les, ne přes vodu a útesy) – podle ní rostou úrovně.
const DIST = new Int32Array(W * H).fill(-1);
{
  const q = topGate.map((p) => [p.x, p.y]);
  for (const [x, y] of q) DIST[y * W + x] = 0;
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy;
      if (!inside(nx, ny) || DIST[ny * W + nx] >= 0 || '~^F'.includes(at(nx, ny))) continue;
      DIST[ny * W + nx] = DIST[y * W + x] + 1;
      q.push([nx, ny]);
    }
  }
}
const dist = (x, y) => DIST[y * W + x];
const near = (x, y, r, chars) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (chars.includes(at(x + dx, y + dy))) return true; return false; };
const clearAround = (x, y) => { for (const [dx, dy] of [[0, 0], ...N8]) if ('TSR'.includes(at(x + dx, y + dy))) set(x + dx, y + dy, '.'); };

// a) Lomy: skupiny žil (skála uprostřed + 4 naleziště). Bližší lom úr. 1–10 (uhlí, krystaly),
//    vzdálenější úr. 18–20. Uhelná sloj N33, Krystalová puklina N27, Ametystová dutina N16,
//    Stříbrná žíla N04.
const QUARRY_DEPOSITS = [['N33', 'N27'], ['N16', 'N04']];
const oreGroups = [];
const quarryAreas = [];
quarries.slice().sort((a, b) => dist(a[0].x, a[0].y) - dist(b[0].x, b[0].y)).forEach((q, qi) => {
  const xs = q.map((p) => p.x), ys = q.map((p) => p.y);
  quarryAreas.push({ name: qi === 0 ? 'Severní lom' : 'Jižní lom', x0: Math.min(...xs) - 1, y0: Math.min(...ys) - 1, x1: Math.max(...xs) + 1, y1: Math.max(...ys) + 1 });
  const cx = xs.reduce((s, v) => s + v, 0) / q.length, cy = ys.reduce((s, v) => s + v, 0) / q.length;
  const centers = q.filter((p) => [[0, 0], ...N4].every(([dx, dy]) => at(p.x + dx, p.y + dy) === 'g'))
    .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
  // Dvě skupiny co nejdál od sebe (aspoň 3 pole), při shodě blíž ke středu lomu.
  const [d1, d2] = QUARRY_DEPOSITS[qi] ?? [];
  let best = null;
  for (let i = 0; i < centers.length; i++) for (let j = i + 1; j < centers.length; j++) {
    const a = centers[i], b = centers[j];
    const gap = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    if (gap < 3) continue;
    const score = Math.min(gap, 4) * 100 - Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy);
    if (!best || score > best.score) best = { a, b, score };
  }
  if (!best) throw new Error(`V lomu ${qi} není místo pro dvě skupiny žil.`);
  oreGroups.push({ deposit: d1, x: best.a.x, y: best.a.y }, { deposit: d2, x: best.b.x, y: best.b.y });
});
log('žíly:', oreGroups.map((o) => `${o.deposit} ${o.x},${o.y}`).join(' · '));

// b) Rybářská a bylinkářská místa: pole vybraná podle prostředí a vzdálenosti od brány,
//    rozprostřená po mapě (od místa jiného druhu aspoň 8 polí, od stejného 14).
const spots = [];
const ranked = (filter) => {
  const out = [];
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) if (dist(x, y) >= 0 && filter(x, y)) out.push({ x, y });
  return out.sort((a, b) => hash(a.x * 3, a.y * 7) - hash(b.x * 3, b.y * 7));
};
const place = (kind, key, id, count, filter) => {
  let n = 0;
  for (const p of ranked(filter)) {
    if (n >= count) break;
    if (!spots.every((s) => Math.abs(s.x - p.x) + Math.abs(s.y - p.y) >= (s.id === id ? 14 : 8))) continue;
    if (oreGroups.some((o) => Math.abs(o.x - p.x) + Math.abs(o.y - p.y) < 4)) continue;
    spots.push({ kind, key, id, x: p.x, y: p.y });
    n++;
  }
  if (n < count) console.warn(`${id}: umístěno jen ${n} z ${count}`);
};
const shoreLand = (x, y) => ('.,:TSR'.includes(at(x, y)) || at(x, y) === 'D') && N4.some(([dx, dy]) => at(x + dx, y + dy) === '~');
const river = (x, y) => waterAround(x, y, 3) < 15;
// Rybolov úr. 10–25: Lesní řeka (10) u řek blízko brány, Horské jezero (20) u zátok
// uprostřed mapy, Ledové jezero (25) u moře na odlehlém jihu.
place('fishing', 'location', 'verdant_river', 4, (x, y) => shoreLand(x, y) && river(x, y) && dist(x, y) < 110);
place('fishing', 'location', 'stonehelm_lake', 3, (x, y) => shoreLand(x, y) && !river(x, y) && dist(x, y) >= 45 && dist(x, y) < 130);
place('fishing', 'location', 'frost_lake', 2, (x, y) => shoreLand(x, y) && !river(x, y) && dist(x, y) >= 150);
// Byliny: Lesní cesta H08 (8) a Hluboký les H09 (8) blízko brány, Hustý porost SH1 (10)
// na louce, Štíty H12 (16) pod útesy, Slunná louka H10 (22) na vzdálených loukách.
place('herb', 'site', 'H08', 2, (x, y) => at(x, y) === '.' && near(x, y, 1, ':') && dist(x, y) < 80);
place('herb', 'site', 'H09', 2, (x, y) => 'TS'.includes(at(x, y)) && !near(x, y, 2, ':#,~^') && dist(x, y) < 100);
place('herb', 'site', 'SH1', 1, (x, y) => at(x, y) === ',' && !near(x, y, 1, ':#') && dist(x, y) >= 40 && dist(x, y) < 110);
place('herb', 'site', 'H12', 2, (x, y) => '.TS'.includes(at(x, y)) && near(x, y, 1, '^') && !near(x, y, 2, '~') && dist(x, y) >= 70 && dist(x, y) < 150);
place('herb', 'site', 'H10', 2, (x, y) => at(x, y) === ',' && !near(x, y, 1, ':#') && dist(x, y) >= 120);
for (const s of spots) clearAround(s.x, s.y);
for (const o of oreGroups) for (const [dx, dy] of N8) if ('TSR'.includes(at(o.x + dx, o.y + dy))) set(o.x + dx, o.y + dy, '.');
log('místa:', spots.map((s) => `${s.id} ${s.x},${s.y} (${dist(s.x, s.y)})`).join(' · '));

// c) Louky setkání úr. 17–25 podle vzdálenosti od brány z Greenvale. Louka rozdělená stezkou
//    je jedna zóna (překrývající se obdélníky se slučují). Nejodlehlejší louka je vzácná.
const ZONE_NAMES = [
  [95, 12, 'verdant_gate_meadow', 'Louka u brány'],
  [105, 35, 'verdant_east_clearing', 'Východní mýtina'],
  [60, 21, 'verdant_lake_meadow', 'Louka u Lesního jezera'],
  [64, 74, 'verdant_cave_meadow', 'Louka pod jeskyní'],
  [26, 49, 'verdant_west_glade', 'Západní paseka'],
  [28, 28, 'verdant_bay_meadow', 'Louka u zátoky'],
  [37, 73, 'verdant_fern_meadow', 'Kapradinová louka'],
  [60, 116, 'verdant_south_plain', 'Jižní pláň'],
  [8, 99, 'verdant_forgotten_meadow', 'Zapomenutá louka']
];
const SPECIES = [
  [18, ['forest_sprite', 'giant_spider', 'sporeback_toad']],
  [20, ['briarbound_wisp', 'mossveil_lynx', 'galecrest_lynx', 'sporeback_toad']],
  [22, ['dryad', 'barkplate_pangolin', 'mossveil_lynx', 'galecrest_lynx']],
  [99, ['treant', 'forest_troll', 'barkplate_pangolin', 'dryad']]
];
const RARE_SPECIES = ['thornroot_stag', 'pollen_oracle', 'treant'];
let meadows = clusters(cellsOf(',')).filter((c) => c.length >= 6).map((cells) => {
  const xs = cells.map((c) => c.x), ys = cells.map((c) => c.y);
  return { cells, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
});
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
  m.d = Math.min(...m.cells.map((c) => dist(c.x, c.y)).filter((v) => v >= 0));
  m.cx = m.cells.reduce((s, c) => s + c.x, 0) / m.cells.length;
  m.cy = m.cells.reduce((s, c) => s + c.y, 0) / m.cells.length;
}
meadows.sort((a, b) => a.d - b.d);
const dMin = meadows[0].d, dMax = meadows[meadows.length - 1].d;
const usedNames = new Set();
const zones = meadows.map((m, i) => {
  const lo = 17 + Math.round((6 * (m.d - dMin)) / Math.max(1, dMax - dMin));
  const [, , id, name] = ZONE_NAMES.filter((n) => !usedNames.has(n[2])).map((n) => [Math.hypot(n[0] - m.cx, n[1] - m.cy), ...n])
    .sort((a, b) => a[0] - b[0])[0].slice(1);
  usedNames.add(id);
  const rare = i === meadows.length - 1;
  return { id, name, x0: m.x0, y0: m.y0, x1: m.x1, y1: m.y1, level: [lo, lo + 2], species: rare ? RARE_SPECIES : SPECIES.find(([max]) => lo <= max)[1], rare, cells: m.cells, d: m.d };
});
let wrongZone = 0;
for (const z of zones) for (const c of z.cells) if (zones.find((q) => c.x >= q.x0 && c.x <= q.x1 && c.y >= q.y0 && c.y <= q.y1) !== z) wrongZone++;
log('zóny:', zones.map((z) => `${z.name} ${z.level.join('–')} d${z.d}${z.rare ? ' vzácná' : ''}`).join(' · '));
if (wrongZone) throw new Error(`Polí louky v cizí zóně: ${wrongZone}`);

// ------------------------------------------------------------------ 5) průchody lesem
const spawn = { x: topGate[0].x, y: topGate[0].y + 3 };
if (!walkable(at(spawn.x, spawn.y))) throw new Error(`Spawn ${spawn.x},${spawn.y} není průchozí (${at(spawn.x, spawn.y)}).`);
const reach = () => {
  const seen = new Uint8Array(W * H);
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
  return seen;
};
// Nejkratší cesta z cíle přes průchozí pole a stromy k dosažitelné oblasti; stromy → tráva.
const carve = (t, seen) => {
  const prev = new Int32Array(W * H).fill(-1);
  const start = t.y * W + t.x;
  prev[start] = start;
  const q = [start];
  let hit = -1;
  for (let i = 0; i < q.length && hit < 0; i++) {
    const p = q[i];
    const x = p % W, y = (p - x) / W;
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy;
      if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1) continue;
      const n = ny * W + nx;
      if (prev[n] >= 0) continue;
      const c = at(nx, ny);
      if (!walkable(c) && !'TSR'.includes(c)) continue;
      prev[n] = p;
      if (seen[n]) { hit = n; break; }
      q.push(n);
    }
  }
  if (hit < 0) return false;
  for (let p = hit; p !== start; p = prev[p]) { const x = p % W, y = (p - x) / W; if ('TSR'.includes(at(x, y))) set(x, y, '.'); }
  return true;
};
const targets = [];
for (const g of clusters(cellsOf(','))) targets.push({ ...g[Math.floor(g.length / 2)], what: 'louka' });
for (const g of quarries) targets.push({ ...g[0], what: 'lom' });
for (const c of caveTiles) targets.push({ x: c.x, y: c.y, what: 'jeskyně' });
for (const g of gates) targets.push({ ...g[0], what: 'brána' });
if (docks.length) targets.push({ ...docks[0], what: 'molo' });
for (const s of spots) targets.push({ x: s.x, y: s.y, what: s.id });
for (const o of oreGroups) targets.push({ x: o.x, y: o.y - 1, what: o.deposit });
let carved = 0;
for (const t of targets) {
  const seen = reach();
  if (seen[t.y * W + t.x]) continue;
  if (carve(t, seen)) carved++;
}
const finalSeen = reach();
const unreachable = targets.filter((t) => !finalSeen[t.y * W + t.x]);
log('prokopané průchody:', carved, 'nedosažitelné:', unreachable.map((t) => `${t.what} ${t.x},${t.y}`));

// ------------------------------------------------------------------ zápis
// Cíl brány podle okraje mapy: sever Greenvale, východ Stonehelm Range, jih Sandwraith Wastes.
const exitsTo = (g) => (g === topGate ? 'Greenvale' : g.every((p) => p.x === W - 1) ? 'Stonehelm Range' : 'Sandwraith Wastes');
// Jeskynní úkryt = jeskyně nejblíž k bráně z Greenvale (severovýchod, x 109 y 24).
const hideout = caveTiles.slice().sort((a, b) => Math.hypot(a.x - topGate[0].x, a.y - topGate[0].y) - Math.hypot(b.x - topGate[0].x, b.y - topGate[0].y))[0];
const areas = [
  ...quarryAreas,
  { name: 'Jeskynní úkryt', x0: hideout.x - 3, y0: hideout.y - 3, x1: hideout.x + 2, y1: hideout.y + 2 }
];
const exits = gates.flatMap((g) => g.map((p) => ({ x: p.x, y: p.y, to: exitsTo(g) })));
const ground = rows.map((r) => `    '${r.join('')}'`).join(',\n');
const out = `// Mapa regionu Verdant Forest: ${W} × ${H} polí (stejně jako Greenvale), logická mřížka.
// Ve hře se vykresluje izometricky (kamera z jihovýchodu, pole 128 × 64 px).
//
// Vygenerováno skriptem tools/verdant-forest.mjs z ručně nakreslené kostry
// (tools/verdant-forest-sketch.txt, editor map-editor.html?region=verdant). Neupravovat ručně –
// změny kostry dělat v editoru a skript spustit znovu.
//
// Znaky viz src/data/tiles.js (. tráva, , louka setkání, : cesta, # dlažba, = most, ~ voda,
// ^ útes, T strom, S smrk, R skála, g lom, D molo, C jeskyně, G brána).
// Horní okraj navazuje na spodní okraj Greenvale (stejné sloupce x, brána x ${topGate[0].x}).

// Skupina v lomu: skála na poli (x, y) a kolem ní 4 naleziště téhož druhu (S, J, Z, V).
const oreGroup = (deposit, x, y) => [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => ({ deposit, x: x + dx, y: y + dy }));

export const VERDANT_FOREST_MAP = {
  id: 'Verdant Forest',
  name: 'Verdant Forest',
  // Kultivace cest při načtení (data/maps/index.js): stromy u cesty pryč, mezi cestou a loukou tráva.
  cultivatePaths: true,
  // Jemné zatmavení celé oblasti (hustý les): tmavě zelený závoj přes svět (WorldScene).
  shade: { color: 0x06140a, alpha: 0.32 },
  ground: [
${ground}
  ],
  spawn: { x: ${spawn.x}, y: ${spawn.y} },
  exits: [
${exits.map((e) => `    { x: ${e.x}, y: ${e.y}, to: '${e.to}' }`).join(',\n')}
  ],
  // Pojmenovaná místa (HUD „Verdant Forest – název“).
  areas: [
${areas.map((a) => `    { name: '${a.name}', x0: ${a.x0}, y0: ${a.y0}, x1: ${a.x1}, y1: ${a.y1} }`).join(',\n')}
  ],
  buildings: [],
  // Skály žil v lomech: ['oreRock', x, y, naleziště] – kolem každé 4 naleziště téhož druhu.
  decor: [
${oreGroups.map((o) => `    ['oreRock', ${o.x}, ${o.y}, '${o.deposit}']`).join(',\n')}
  ],
  points: [],
  // Louky setkání úr. 17–25: úroveň roste se vzdáleností od brány z Greenvale.
  encounterZones: [
${zones.map((z) => `    { id: '${z.id}', name: '${z.name}', x0: ${z.x0}, y0: ${z.y0}, x1: ${z.x1}, y1: ${z.y1}, level: [${z.level.join(', ')}], species: [${z.species.map((s) => `'${s}'`).join(', ')}]${z.rare ? ', rare: true' : ''} }`).join(',\n')}
  ],
  // Rybolov úr. 10–25: Lesní řeka (10), Horské jezero (20), Ledové jezero (25).
  fishingSpots: [
${spots.filter((s) => s.kind === 'fishing').map((s) => `    { location: '${s.id}', x: ${s.x}, y: ${s.y} }`).join(',\n')}
  ],
  // Těžba: bližší lom Uhelná sloj (1) a Krystalová puklina (10), vzdálenější Ametystová
  // dutina (18) a Stříbrná žíla (20).
  miningSpots: [
${oreGroups.map((o) => `    ...oreGroup('${o.deposit}', ${o.x}, ${o.y})`).join(',\n')}
  ],
  // Byliny: Lesní cesta (8), Hluboký les (8), Hustý bylinný porost (10), Štíty (16), Slunná louka (22).
  herbSpots: [
${spots.filter((s) => s.kind === 'herb').map((s) => `    { site: '${s.id}', x: ${s.x}, y: ${s.y} }`).join(',\n')}
  ],
  // Jeskyně s jednorázovým nálezem (WorldScene – exploreCave): text a předměty do okna kořisti.
  caveFinds: [
    { id: 'verdant_hideout', x: ${hideout.x}, y: ${hideout.y}, title: 'Jeskynní úkryt',
      lines: ['Prozkoumal jsi jeskyni, zdá se, že sloužila jako úkryt.', 'Našel jsi Loveckou brašnu a grilovanou sardinku.'],
      items: [{ id: 'cr_d05', qty: 1 }, { id: 'meal_V027', qty: 1 }],
      empty: 'Úkryt už jsi prohledal, nic dalšího tu není.' }
  ]
};
`;
fs.writeFileSync(OUT, out);
log('zapsáno', OUT.pathname);
