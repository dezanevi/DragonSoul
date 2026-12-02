// Úpravy mapy ve hře z editoru (map-editor.html, region „ve hře“) → přímo do terénu herní mapy.
// Úpravy jsou závazné (pole „x,y“ → znak). Ostatní obsah mapy (brány, louky, naleziště, rybolov,
// ruční doplňky) zůstává; skript vypíše prvky, které po úpravě stojí na jiném druhu pole.
// Spuštění: node tools/apply-game-edits.mjs <soubor mapy v src/data/maps> <tools/…-edits.json>
import fs from 'node:fs';

const [mapFile, editsFile] = process.argv.slice(2);
const path = new URL(`../src/data/maps/${mapFile}`, import.meta.url);
let src = fs.readFileSync(path, 'utf8');
const crlf = src.includes('\r\n');
src = src.replace(/\r\n/g, '\n');
const m = src.match(/\n  ground: \[\n([\s\S]*?)\n  \],\n/);
if (!m) throw new Error('ground nenalezen');
const rows = m[1].split('\n').map((l) => l.trim().replace(/^'|',?$/g, '').split(''));
const before = rows.map((r) => r.slice());
const edits = JSON.parse(fs.readFileSync(new URL(`../${editsFile}`, import.meta.url), 'utf8')).edits;
let n = 0;
for (const [key, c] of Object.entries(edits)) {
  const [x, y] = key.split(',').map(Number);
  if (rows[y]?.[x] === undefined) continue;
  if (rows[y][x] !== c) n++;
  rows[y][x] = c;
}
const ground = rows.map((r) => `    '${r.join('')}'`).join(',\n');
src = src.replace(m[0], `\n  ground: [\n${ground}\n  ],\n`);
if (crlf) src = src.replace(/\n/g, '\r\n');
fs.writeFileSync(path, src);
console.log(`${mapFile}: změněno ${n} polí`);

// Kontrola prvků s polohou (x, y): změnil se pod nimi znak?
const changed = [];
for (const mm of src.replace(/\r/g, '').matchAll(/^.*\bx: (\d+), y: (\d+).*$/gm)) {
  const x = +mm[1], y = +mm[2];
  if (before[y]?.[x] !== rows[y]?.[x]) changed.push(`${before[y][x]}→${rows[y][x]}  ${mm[0].trim().slice(0, 110)}`);
}
for (const mm of src.replace(/\r/g, '').matchAll(/\['\w+', (\d+), (\d+)/g)) {
  const x = +mm[1], y = +mm[2];
  if (before[y]?.[x] !== rows[y]?.[x]) changed.push(`${before[y][x]}→${rows[y][x]}  ${mm[0]}`);
}
console.log(changed.length ? 'prvky na změněných polích:\n  ' + changed.join('\n  ') : 'žádný prvek nestojí na změněném poli');
