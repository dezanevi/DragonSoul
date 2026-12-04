// Mapa Mystic Isles z kostry nakreslené v editoru map (map-editor.html, uloženo 3. 12.:
// saves/mystic-isles-map-editor.json nad automaticky vygenerovaným základem → tools/mystic-isles-sketch.txt).
//
// Kostra: písečný břeh na západě se dvěma moly (lodí na Azure Coast) a 8 ostrůvků z krystalické půdy.
// Skript doplní:
//   1) úklid: osamělé stromy / skály ve vodě a brána ve vodě na východním okraji → voda,
//   2) ostrovní portály (P): jeden na břehu u jižního mola, jeden uprostřed každého ostrůvku –
//      z kteréhokoli portálu se jde přenést na jiný (WorldScene, ostrovní portály),
//   3) louky setkání: každý ostrůvek = jedna zóna (krystalická půda je pole setkání),
//      úroveň 55–70 roste se vzdáleností od břehu, nejvzdálenější ostrůvek je vzácný,
//   4) naleziště (Astrální sutiny, Astrální krystalová žíla), byliny a rybářská místa.
// Spuštění: node tools/mystic-isles.mjs   (přepíše src/data/maps/mysticIsles.js)
import fs from 'node:fs';

const sketch = fs.readFileSync(new URL('./mystic-isles-sketch.txt', import.meta.url), 'utf8').replace(/\r/g, '').trim().split('\n');
const rows = sketch.map((r) => r.split(''));
const H = rows.length, W = rows[0].length;
const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? '~' : rows[y][x]);
const set = (x, y, c) => { rows[y][x] = c; };
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const noEncounter = new Set(JSON.parse(fs.readFileSync(new URL('../src/data/monsters.json', import.meta.url), 'utf8')).filter((m) => m.encounterable === false).map((m) => m.id));
const plan = JSON.parse(fs.readFileSync(new URL('../src/data/regionEncounters.json', import.meta.url), 'utf8'))['Mystic Isles'];

// ------------------------------------------------------------------ 1) úklid
let cleaned = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const c = at(x, y);
  const stray = 'TR'.includes(c) && N8.every(([dx, dy]) => at(x + dx, y + dy) === '~');
  const waterGate = c === 'G' && !N8.some(([dx, dy]) => 'sD'.includes(at(x + dx, y + dy)));
  if (stray || waterGate) { set(x, y, '~'); cleaned++; }
}

// ------------------------------------------------------------------ ostrůvky
const clusters = (pred) => {
  const seen = new Set();
  const out = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!pred(at(x, y)) || seen.has(`${x},${y}`)) continue;
    const group = [];
    const stack = [[x, y]];
    seen.add(`${x},${y}`);
    while (stack.length) {
      const [a, b] = stack.pop();
      group.push({ x: a, y: b });
      for (const [dx, dy] of N4) {
        const k = `${a + dx},${b + dy}`;
        if (pred(at(a + dx, b + dy)) && !seen.has(k)) { seen.add(k); stack.push([a + dx, b + dy]); }
      }
    }
    out.push(group);
  }
  return out;
};
// Vzdálenost pole od vody (čím víc, tím víc uvnitř ostrova).
const inland = (x, y) => {
  for (let r = 1; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) === r && at(x + dx, y + dy) === '~') return r;
  }
  return 12;
};

// Portál na břehu: písek u jižního mola, kolem samý písek.
const gates = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === 'G') gates.push({ x, y });
const southGate = gates.reduce((a, b) => (b.y > a.y ? b : a));
const shoreCells = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === 's' && N8.every(([dx, dy]) => at(x + dx, y + dy) === 's')) shoreCells.push({ x, y });
const shorePortal = shoreCells.reduce((a, b) => (Math.hypot(b.x - (southGate.x + 2), b.y - (southGate.y - 7)) < Math.hypot(a.x - (southGate.x + 2), a.y - (southGate.y - 7)) ? b : a));
set(shorePortal.x, shorePortal.y, 'P');
const spawn = { x: southGate.x - 3, y: southGate.y - 3 };
if (at(spawn.x, spawn.y) !== 's') throw new Error('spawn není na písku');

const NAMES = ['Mlžný ostrůvek', 'Ostrov Svítících listů', 'Měsíční ostrov', 'Krystalový ostrov', 'Ostrov Hvězdného prachu', 'Snový ostrov', 'Astrální ostrov'];
const RARE_NAME = 'Hvězdná zahrada';
const islands = clusters((c) => c === 'c').filter((g) => g.length >= 40).map((cells) => {
  const cx = cells.reduce((s, p) => s + p.x, 0) / cells.length, cy = cells.reduce((s, p) => s + p.y, 0) / cells.length;
  return { cells, cx, cy, x0: Math.min(...cells.map((p) => p.x)), x1: Math.max(...cells.map((p) => p.x)), y0: Math.min(...cells.map((p) => p.y)), y1: Math.max(...cells.map((p) => p.y)), d: Math.hypot(cx - shorePortal.x, cy - shorePortal.y) };
}).sort((a, b) => a.d - b.d);
const [L0, L1] = plan.levels;
islands.forEach((isl, i) => {
  const t = i / Math.max(1, islands.length - 1);
  isl.rare = i === islands.length - 1;
  isl.name = isl.rare ? RARE_NAME : NAMES[i];
  isl.id = `mystic_isle_${i + 1}`;
  const lo = L0 + Math.round((L1 - 2 - L0) * t);
  isl.level = [lo, lo + 2];
  // Prastaří draci (encounterable: false, např. Aurelion) se na loukách nepotkávají.
  isl.species = (isl.rare ? plan.rare : plan.tiers[t < 0.34 ? 0 : t < 0.67 ? 1 : 2]).filter((id) => !noEncounter.has(id));
  // Portál: nejvnitřnější pole blízko středu.
  const best = isl.cells.reduce((a, b) => {
    const sa = inland(a.x, a.y) * 3 - Math.hypot(a.x - isl.cx, a.y - isl.cy);
    const sb = inland(b.x, b.y) * 3 - Math.hypot(b.x - isl.cx, b.y - isl.cy);
    return sb > sa ? b : a;
  });
  isl.portal = best;
  set(best.x, best.y, 'P');
});

// ------------------------------------------------------------------ 4) naleziště, byliny, rybolov
const taken = []; // obsazená pole (portál, skály, byliny, rybolov) – odstup aspoň 3 pole
const free = (x, y, gap = 3) => taken.every((p) => Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) >= gap)
  && islands.every((i) => Math.max(Math.abs(i.portal.x - x), Math.abs(i.portal.y - y)) >= 3);
const pick = (isl, test, prefer) => {
  const options = isl.cells.filter((p) => at(p.x, p.y) === 'c' && test(p)).sort((a, b) => prefer(b) - prefer(a));
  return options[0] ?? null;
};
const islandOf = (name) => islands.find((i) => i.name === name);
const byIndex = (i) => islands[Math.min(i, islands.length - 1)];

// Skupiny žil: skála uprostřed, 4 naleziště kolem (jako v lomech jiných oblastí).
const oreGroups = [];
const placeOre = (isl, deposit) => {
  const p = pick(isl, (q) => inland(q.x, q.y) >= 3 && free(q.x, q.y, 4) && N8.every(([dx, dy]) => at(q.x + dx, q.y + dy) === 'c'),
    (q) => -Math.abs(Math.hypot(q.x - isl.cx, q.y - isl.cy) - 4));
  if (!p) throw new Error(`Na ostrově ${isl.name} není místo pro žílu ${deposit}`);
  oreGroups.push({ deposit, x: p.x, y: p.y, island: isl.name });
  taken.push(p);
};
// Astrální sutiny (Těžba 60) na středních ostrovech, Astrální krystalová žíla (82) na nejvzdálenějších.
[2, 3, 4].forEach((i) => placeOre(byIndex(i), 'N30'));
[5, 7].forEach((i) => placeOre(byIndex(i), 'N26'));

const herbs = [];
const placeHerb = (isl, site) => {
  const p = pick(isl, (q) => inland(q.x, q.y) >= 2 && free(q.x, q.y), (q) => Math.hypot(q.x - isl.portal.x, q.y - isl.portal.y) * (0.6 + ((q.x * 7 + q.y * 13) % 10) / 25));
  if (!p) throw new Error(`Na ostrově ${isl.name} není místo pro bylinu ${site}`);
  herbs.push({ site, x: p.x, y: p.y, island: isl.name });
  taken.push(p);
};
// Noční mýtina (Měsíční květ 40) blízko břehu, Mlžná louka (Snový mák 65) uprostřed,
// Hvězdná zahrada (Astrální orchidej 82) daleko; speciální Magická a Prastará zahrada.
[0, 0, 1, 1, 2].forEach((i) => placeHerb(byIndex(i), 'H17'));
[3, 3, 4, 5, 6].forEach((i) => placeHerb(byIndex(i), 'H31'));
[6, 7, 7].forEach((i) => placeHerb(byIndex(i), 'H34'));
placeHerb(byIndex(2), 'SH3');
placeHerb(byIndex(7), 'SH4');

const fishing = [];
// Hluboké moře (Rybolov 50): konce obou mol.
for (const g of gates) {
  const dock = N4.map(([dx, dy]) => ({ x: g.x + dx, y: g.y + dy })).find((p) => at(p.x, p.y) === 'D');
  if (dock && !fishing.some((f) => f.x === dock.x && f.y === dock.y)) fishing.push({ location: 'mystic_deep_sea', x: dock.x, y: dock.y });
}
// Mlžná laguna (Rybolov 70): břehy vzdálenějších ostrovů (pole u vody).
for (const i of [4, 5, 6, 7]) {
  const isl = byIndex(i);
  for (let n = 0; n < 2; n++) {
    const p = pick(isl, (q) => N4.some(([dx, dy]) => at(q.x + dx, q.y + dy) === '~') && free(q.x, q.y, 4), (q) => (n ? -1 : 1) * (q.x - isl.cx) + ((q.x * 5 + q.y * 3) % 7) / 10);
    if (!p) continue;
    fishing.push({ location: 'mystic_lagoon', x: p.x, y: p.y, island: isl.name });
    taken.push(p);
  }
}

// ------------------------------------------------------------------ zápis
const exits = gates.map((g) => ({ x: g.x, y: g.y, to: 'Azure Coast' }));
const portals = [
  { x: shorePortal.x, y: shorePortal.y, name: 'Přístavní břeh' },
  ...islands.map((i) => ({ x: i.portal.x, y: i.portal.y, name: i.name, zone: i.id }))
];
const out = `// Mapa regionu Mystic Isles: ${W} × ${H} polí, logická mřížka (ve hře izometricky).
// Písečný břeh na západě se dvěma moly (loď na Azure Coast) a ${islands.length} ostrůvků z krystalické půdy.
//
// Vygenerováno skriptem tools/mystic-isles.mjs z ručně nakreslené kostry (tools/mystic-isles-sketch.txt,
// editor map-editor.html). Změny terénu dělat v editoru a skript spustit znovu.
//
// Znaky viz src/data/tiles.js (s písek, c krystalická půda – pole setkání, ~ voda, D molo, G brána,
// P ostrovní portál).
// Ostrůvky spojují ostrovní portály (islandPortals): z kteréhokoli portálu se jde přenést na jiný.

// Skupina žil: skála na poli (x, y) a kolem ní 4 naleziště téhož druhu (S, J, Z, V).
const oreGroup = (deposit, x, y) => [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => ({ deposit, x: x + dx, y: y + dy }));

export const MYSTIC_ISLES_MAP = {
  id: 'Mystic Isles',
  name: 'Mystic Isles',
  ground: [
${rows.map((r) => `    '${r.join('')}'`).join(',\n')}
  ],
  spawn: { x: ${spawn.x}, y: ${spawn.y} },
  exits: [
${exits.map((e) => `    { x: ${e.x}, y: ${e.y}, to: '${e.to}', boat: true }`).join(',\n')}
  ],
  // Ostrovní portály: pole P. zone = louka setkání ostrůvku (úrovně v nabídce portálu).
  islandPortals: [
${portals.map((p) => `    { x: ${p.x}, y: ${p.y}, name: '${p.name}'${p.zone ? `, zone: '${p.zone}'` : ''} }`).join(',\n')}
  ],
  buildings: [],
  decor: [
${oreGroups.map((o) => `    ['oreRock', ${o.x}, ${o.y}, '${o.deposit}']`).join(',\n')}
  ],
  points: [],
  // Každý ostrůvek je louka setkání (krystalická půda), úroveň roste se vzdáleností od břehu.
  encounterZones: [
${islands.map((z) => `    { id: '${z.id}', name: '${z.name}', x0: ${z.x0}, y0: ${z.y0}, x1: ${z.x1}, y1: ${z.y1}, level: [${z.level.join(', ')}], species: [${z.species.map((s) => `'${s}'`).join(', ')}]${z.rare ? ', rare: true' : ''} }`).join(',\n')}
  ],
  fishingSpots: [
${fishing.map((f, i) => `    { location: '${f.location}', x: ${f.x}, y: ${f.y} }${i < fishing.length - 1 ? ',' : ''}${f.island ? ` // ${f.island}` : ''}`).join('\n')}
  ],
  miningSpots: [
${oreGroups.map((o, i) => `    ...oreGroup('${o.deposit}', ${o.x}, ${o.y})${i < oreGroups.length - 1 ? ',' : ''} // ${o.island}`).join('\n')}
  ],
  herbSpots: [
${herbs.map((h, i) => `    { site: '${h.site}', x: ${h.x}, y: ${h.y} }${i < herbs.length - 1 ? ',' : ''} // ${h.island}`).join('\n')}
  ]
};
`;
fs.writeFileSync(new URL('../src/data/maps/mysticIsles.js', import.meta.url), out.replace(/\n/g, '\r\n'));
console.log(`úklid ${cleaned} polí; spawn ${spawn.x},${spawn.y}; brány ${gates.map((g) => `${g.x},${g.y}`).join(' ')}`);
console.log('ostrůvky:', islands.map((i) => `${i.name} ${i.level.join('–')} (${i.cells.length} polí, portál ${i.portal.x},${i.portal.y})`).join(' · '));
console.log('žíly:', oreGroups.map((o) => `${o.deposit} ${o.x},${o.y}`).join(' · '));
console.log('byliny:', herbs.map((h) => `${h.site} ${h.x},${h.y}`).join(' · '));
console.log('rybolov:', fishing.map((f) => `${f.location} ${f.x},${f.y}`).join(' · '));
