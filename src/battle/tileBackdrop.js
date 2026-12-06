// Země kulis soubojů poskládaná z izometrických dlaždic terénu (stejné jako ve světě,
// world/terrainTiles.js) místo malované země. Obloha a obzor jsou z malované kulisy oblasti.
// Oblasti bez trávy mají travnaté dlaždice přebarvené filtrem (písek, sníh, spálená zem…).
//
// Postup: dlaždice se poskládají do bezešvého izometrického pole (vzor, který se opakuje),
// to se po řádcích obrazovky převede do perspektivy bojiště (blíž = větší) a nahoře se
// rozplyne v mlze u obzoru. Po stranách a na obzoru stojí stromy a skály z listu objektů světa.

import { TERRAIN_VARIANTS, pickTerrainVariant, terrainPlacement } from '../world/terrainTiles.js';
import { objectTextureKey } from '../entities/objectSprites.js';

const TILE_W = 128;
const TILE_H = 64;
const FIELD_COLS = 12; // šířka vzoru v dlaždicích (vzor se opakuje)
const FIELD_ROWS = 24; // výška vzoru v polovičních řadách izometrie

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Bezešvé izometrické pole z dlaždic daných typů ({ grass: 0.8, meadow: 0.2 }).
// filter = CSS filtr plátna (přebarvení trávy na písek, sníh, spálenou zem…),
// colorize = barva přes dlaždice ('rgba(…)'), jen kde dlaždice jsou.
function buildField(scene, mix, seed, filter = null, colorize = null) {
  const rand = seeded(seed);
  const w = FIELD_COLS * TILE_W;
  const h = (FIELD_ROWS * TILE_H) / 2;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const types = Object.entries(mix);
  const total = types.reduce((sum, [, weight]) => sum + weight, 0);
  const tiles = [];
  for (let row = 0; row < FIELD_ROWS; row++) {
    for (let col = 0; col < FIELD_COLS; col++) {
      let roll = rand() * total;
      const type = types.find(([, weight]) => (roll -= weight) <= 0)?.[0] ?? types[0][0];
      const index = pickTerrainVariant(type, rand());
      tiles.push({ x: col * TILE_W + (row % 2 ? TILE_W / 2 : 0), y: (row * TILE_H) / 2, type, index });
    }
  }
  // Odzadu dopředu, každá dlaždice i s kopiemi přes okraje (vzor navazuje).
  const order = [];
  for (const tile of tiles) {
    for (const dy of [-h, 0, h]) for (const dx of [-w, 0, w]) order.push({ ...tile, x: tile.x + dx, y: tile.y + dy });
  }
  order.sort((a, b) => a.y - b.y);
  if (filter) ctx.filter = filter;
  for (const tile of order) {
    if (tile.x < -TILE_W * 2 || tile.x > w + TILE_W * 2 || tile.y < -TILE_H * 3 || tile.y > h + TILE_H * 3) continue;
    const place = terrainPlacement(tile.type, tile.index, TILE_W);
    if (!scene.textures.exists(place.key)) continue;
    const image = scene.textures.get(place.key).getSourceImage();
    const dw = image.width * place.scale;
    const dh = image.height * place.scale;
    ctx.drawImage(image, tile.x - dw * place.originX, tile.y - dh * place.originY, dw, dh);
  }
  ctx.filter = 'none';
  if (colorize) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = colorize;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }
  return canvas;
}

// Země z dlaždic v perspektivě: řádek obrazovky y ukazuje řadu vzoru ve vzdálenosti ~ 1 / (y − obzor).
export function paintTileGround(ctx, w, h, scene, { horizon = 440, mix = { grass: 1 }, seed = 1, near = 1.55, tint = null, fog: fogRgb = '200, 225, 210', filter = null, colorize = null } = {}) {
  const field = buildField(scene, mix, seed, filter, colorize);
  const pattern = ctx.createPattern(field, 'repeat');
  const c = 34; // posun, aby řada u obzoru nebyla nekonečně daleko
  const span = h - horizon + c;
  const depth = (span * span) / near;
  const start = horizon + 6;
  for (let y = start; y < h; y++) {
    const scale = (near * (y - horizon + c)) / span;
    const v = depth / (y - horizon + c);
    pattern.setTransform(new DOMMatrix([scale, 0, 0, scale, w / 2, y - scale * v]));
    ctx.fillStyle = pattern;
    ctx.fillRect(0, y, w, 1);
  }
  // Barevné sladění s oblastí (soumrak, noc) a mlha u obzoru.
  if (tint) {
    ctx.fillStyle = tint;
    ctx.fillRect(0, start, w, h - start);
  }
  const fog = ctx.createLinearGradient(0, horizon - 20, 0, horizon + 170);
  fog.addColorStop(0, `rgba(${fogRgb}, 0.95)`);
  fog.addColorStop(0.35, `rgba(${fogRgb}, 0.45)`);
  fog.addColorStop(1, `rgba(${fogRgb}, 0)`);
  ctx.fillStyle = fog;
  ctx.fillRect(0, horizon - 20, w, 190);
}

// Stromy a skály z listu objektů světa: řada na obzoru a větší po stranách (mimo bojiště).
// kinds = stromy na obzoru a po stranách (prázdné = žádné), props = keře / skály po stranách,
// filter = přebarvení (sníh, spálené, stínové stromy), horizonCount / sideCount = kolik jich je.
export function paintWorldObjects(ctx, w, h, scene, { horizon = 440, seed = 7, kinds = ['tree', 'spruce'], props = ['bush', 'rock'], filter = null, horizonCount = 70, sideCount = 16, propCount = 10 } = {}) {
  const rand = seeded(seed);
  ctx.save();
  if (filter) ctx.filter = filter;
  const draw = (type, index, x, base, height) => {
    const key = objectTextureKey(type, index);
    if (!scene.textures.exists(key)) return;
    const image = scene.textures.get(key).getSourceImage();
    const k = height / image.height;
    ctx.drawImage(image, x - (image.width * k) / 2, base - image.height * k, image.width * k, image.height * k);
  };
  const count = (type) => ({ tree: 4, spruce: 4, rock: 9, bush: 6 }[type] ?? 1);
  // Obzor: hustá řada menších stromů.
  for (let i = 0; i < (kinds.length ? horizonCount : 0); i++) {
    const type = kinds[Math.floor(rand() * kinds.length)];
    draw(type, Math.floor(rand() * count(type)), rand() * w, horizon + 14 + rand() * 10, 46 + rand() * 30);
  }
  // Po stranách: větší stromy, keře a skály, odzadu dopředu.
  const side = [];
  for (let i = 0; i < (kinds.length ? sideCount : 0); i++) {
    const left = i % 2 === 0;
    const y = horizon + 80 + rand() * (h - horizon - 40);
    const t = (y - horizon) / (h - horizon);
    const edge = 300 * (1 - t) + 40;
    const x = left ? edge * rand() * 0.9 : w - edge * rand() * 0.9;
    side.push({ x, y, t, type: kinds[Math.floor(rand() * kinds.length)] });
  }
  for (let i = 0; i < (props.length ? propCount : 0); i++) {
    const left = rand() < 0.5;
    const y = horizon + 120 + rand() * (h - horizon - 120);
    const t = (y - horizon) / (h - horizon);
    side.push({ x: left ? 30 + rand() * 180 * (1 - t * 0.5) : w - 30 - rand() * 180 * (1 - t * 0.5), y, t, type: props[Math.floor(rand() * props.length)] });
  }
  side.sort((a, b) => a.y - b.y);
  for (const o of side) {
    const big = o.type === 'tree' || o.type === 'spruce';
    draw(o.type, Math.floor(rand() * count(o.type)), o.x, o.y, (big ? 110 : 40) + o.t * (big ? 170 : 60));
  }
  ctx.restore();
}

// Kopie textury přebarvená CSS filtrem (skály na bojišti v barvách oblasti). Bez filtru vrátí původní klíč.
export function filteredTexture(scene, key, filter) {
  if (!filter || !scene.textures.exists(key)) return key;
  const out = `${key}~${filter.replace(/[^a-z0-9.]+/gi, '_')}`;
  if (scene.textures.exists(out)) return out;
  const image = scene.textures.get(key).getSourceImage();
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d');
  ctx.filter = filter;
  ctx.drawImage(image, 0, 0);
  scene.textures.addCanvas(out, canvas);
  return out;
}
