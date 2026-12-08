import Phaser from 'phaser';
import { SaveSystem } from '../systems/SaveSystem.js';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { REGIONS, regionOpen } from '../systems/RegionSystem.js';
import { loadWorldMap } from '../data/maps/index.js';
import { TILE_SIZE, TILE_BY_CHAR } from '../data/tiles.js';
import { CARD_PANEL, cardText, cardButton, drawCardFrame, cardCloseButton, uiTitle } from '../ui/fantasyCard.js';
import { currentMeteor, specialization, depositById } from '../systems/MiningSystem.js';
import { herbSiteById } from '../systems/HerbalismSystem.js';
import { locationById } from '../systems/FishingSystem.js';
import { HERB_BY_ID } from '../data/herbalism.js';
import { createCardTabBar, slideCardIn, slideCardOut } from '../ui/cardTabBar.js';
import { tr } from '../i18n/lang.js';
import { QUESTS, QUEST_STATUS, getQuestStatus, questTarget, questStep } from '../systems/QuestSystem.js';

// Místa probíhajících úkolů v oblasti: cíl (modrý „?“) nebo zadavatel, když je úkol splněný
// (zlatý „?“) – stejně jako značky ve světě. Vrací [{ x, y, ready, text }] v polích mapy.
function questSpots(state, regionId, map) {
  const out = [];
  const center = (z) => ({ x: Math.round((z.x0 + z.x1) / 2), y: Math.round((z.y0 + z.y1) / 2) });
  for (const quest of Object.values(QUESTS)) {
    const status = getQuestStatus(state, quest.id);
    if (status !== QUEST_STATUS.active && status !== QUEST_STATUS.ready) continue;
    const target = questTarget(state, quest.id);
    if (!target || target.region !== regionId) continue;
    let cells = [];
    if (target.type === 'building') {
      const b = (map.buildings ?? []).find((item) => item.id === target.id);
      if (b) cells = [b.door ?? { x: b.x + Math.floor(b.width / 2), y: b.y + b.height }];
    } else if (target.type === 'herbSite') cells = (map.herbSpots ?? []).filter((p) => p.site === target.site).slice(0, 1);
    else if (target.type === 'fishingSpot') cells = (map.fishingSpots ?? []).filter((p) => p.location === target.location).slice(0, 1);
    else if (target.type === 'miningSpot') cells = (map.miningSpots ?? []).filter((p) => p.deposit === target.deposit).slice(0, 1);
    else if (target.type === 'meadow') {
      const zones = (map.encounterZones ?? []).filter((z) => (target.zone ? z.id === target.zone : target.species ? z.species?.includes(target.species) : false));
      cells = zones.map(center);
    } else if (target.type === 'cave' && target.x != null) cells = [{ x: target.x, y: target.y }];
    const ready = status === QUEST_STATUS.ready;
    const text = [tr('Úkol: {title}', { title: tr(quest.title) }), questStep(state, quest.id)].join('\n');
    for (const c of cells) {
      // Víc úkolů na jednom místě: jedna značka, popisy pod sebou (zlatá, když je některý splněný).
      const same = out.find((o) => o.x === c.x && o.y === c.y);
      if (same) { same.text += `\n\n${text}`; same.ready ||= ready; } else out.push({ x: c.x, y: c.y, ready, text });
    }
  }
  return out;
}

// Karta Mapa (klávesa M, záložka Mapa). Po otevření náhled oblasti, kde hrdina je: terén z dlaždic,
// brány, sběrná místa (byliny, těžba, rybolov – popis při najetí myší) a šipka hrdiny podle směru,
// která se pohybuje v reálném čase (hrdina chodí i pod otevřenou kartou). Tlačítko „Mapa světa“
// přepne na mapu celé Aurie (a zpět „Oblast“).
//
// Mapa světa: všech deset regionů Aurie ze skutečného terénu.
// Každý region je vykreslený z dlaždic své mapy (barva dlaždice = pixel) a umístěný
// v mřížce mapy světa (RegionSystem.grid, layoutRegions). Spojnice = propojení regionů,
// zlaté body = brány, bílý rámeček = město, tečky = připravená místa NPC, modrá = hráč.
// Pozadí mapy světa je moře (barva vodní dlaždice). Klik na region = jeho náhled (jako náhled
// aktuální oblasti, jen bez šipky hrdiny); „◂ Oblast“ vrátí náhled oblasti, kde hrdina je.

// Mapa pod jednotnou hlavičkou karty (nadpis s ikonou nesmí zasahovat do rámečku mapy).
const AREA = { x: CARD_PANEL.x + 60, y: CARD_PANEL.y + 96, w: CARD_PANEL.w - 120, h: CARD_PANEL.h - 196 };
const MAX_PX_PER_TILE = 3;
// Směr hrdiny (WorldHero.facing) jako vektor na obrazovce (x doprava, y dolů; úhlopříčky 2 : 1).
const FACING_VECTOR = {
  north: [0, -1], northeast: [2, -1], east: [1, 0], southeast: [2, 1],
  south: [0, 1], southwest: [-2, 1], west: [-1, 0], northwest: [-2, -1]
};
const SEA = 0x0d2a44;
const WATER = TILE_BY_CHAR.get('~')?.color ?? 0x3a6f9a;

// Okraj mapy, u kterého brána leží (nejbližší ze čtyř).
function gateSide(map, exit) {
  const d = { top: exit.y, bottom: map.height - 1 - exit.y, left: exit.x, right: map.width - 1 - exit.x };
  return Object.entries(d).sort((a, b) => a[1] - b[1])[0][0];
}

// Rozložení regionů na mapě světa (v polích): od Greenvale se sousedé přikládají k okraji,
// na kterém leží brána, a posunou se tak, aby jejich brána zpět ležela přesně naproti
// (Greenvale x 98 dole → Verdant Forest x 98 nahoře). Soused, který by se překryl s už
// umístěným regionem, se zkusí přiložit přes jiného souseda; když nejde nikde, posouvá se
// podél okraje, dokud nenajde volné místo.
export function layoutRegions(regions) {
  const maps = Object.fromEntries(regions.map((r) => [r.id, loadWorldMap(r.id)]));
  // Pevná mřížka (RegionSystem.grid): buňka = největší region, regiony na sebe navazují okraji.
  if (regions.every((r) => r.grid)) {
    const cellW = Math.max(...regions.map((r) => maps[r.id].width));
    const cellH = Math.max(...regions.map((r) => maps[r.id].height));
    return regions.map((region) => ({ region, map: maps[region.id], tx: region.grid[0] * cellW, ty: region.grid[1] * cellH }));
  }
  const pos = {};
  const overlaps = (id, x, y) => Object.entries(pos).some(([other, p]) => {
    const a = maps[id], b = maps[other];
    return x < p.x + b.width && p.x < x + a.width && y < p.y + b.height && p.y < y + a.height;
  });
  // Kam přiložit region `to` k umístěnému `from` (bez posunu podél okraje = shift 0).
  const attach = (from, to, shift = 0) => {
    const a = maps[from], b = maps[to], pa = pos[from];
    const e = (a.exits ?? []).find((x) => x.to === to);
    const f = (b.exits ?? []).find((x) => x.to === from);
    const rf = regions.find((r) => r.id === from), rt = regions.find((r) => r.id === to);
    const side = e ? gateSide(a, e)
      : Math.abs(rt.mapX - rf.mapX) > Math.abs(rt.mapY - rf.mapY) ? (rt.mapX > rf.mapX ? 'right' : 'left') : (rt.mapY > rf.mapY ? 'bottom' : 'top');
    const ex = e ? e.x : a.width / 2, ey = e ? e.y : a.height / 2;
    const fx = f ? f.x : b.width / 2, fy = f ? f.y : b.height / 2;
    if (side === 'bottom') return { x: Math.round(pa.x + ex - fx + shift), y: pa.y + a.height };
    if (side === 'top') return { x: Math.round(pa.x + ex - fx + shift), y: pa.y - b.height };
    if (side === 'right') return { x: pa.x + a.width, y: Math.round(pa.y + ey - fy + shift) };
    return { x: pa.x - b.width, y: Math.round(pa.y + ey - fy + shift) };
  };
  pos[regions[0].id] = { x: 0, y: 0 };
  for (let changed = true; changed;) {
    changed = false;
    for (const r of regions) {
      if (!pos[r.id]) continue;
      for (const to of r.connections) {
        if (pos[to] || !maps[to]) continue;
        const p = attach(r.id, to);
        if (overlaps(to, p.x, p.y)) continue;
        pos[to] = p;
        changed = true;
      }
    }
  }
  // Zbylé regiony: posun podél okraje souseda (střídavě na obě strany).
  for (let guard = 0; guard < regions.length && regions.some((r) => !pos[r.id]); guard++) {
    for (const r of regions.filter((q) => !pos[q.id])) {
      const from = r.connections.find((c) => pos[c]) ?? regions[0].id;
      for (let step = 1; step < 400 && !pos[r.id]; step++) {
        const shift = (step % 2 ? 1 : -1) * Math.ceil(step / 2) * 4;
        const p = attach(from, r.id, shift);
        if (!overlaps(r.id, p.x, p.y)) pos[r.id] = p;
      }
    }
  }
  return regions.map((region) => ({ region, map: maps[region.id], tx: pos[region.id]?.x ?? 0, ty: pos[region.id]?.y ?? 0 }));
}

// Rozsah úrovní monster v regionu (louky setkání, map.encounterZones); null = žádné louky.
export function regionMonsterLevels(map) {
  const levels = (map.encounterZones ?? []).flatMap((z) => z.level ?? []).filter(Number.isFinite);
  return levels.length ? [Math.min(...levels), Math.max(...levels)] : null;
}

// Textura regionu: 1 pixel = 1 dlaždice (vytvoří se jednou za hru).
export function regionTexture(scene, map) {
  const key = `worldmap-${map.id}`;
  if (scene.textures.exists(key)) return key;
  const canvas = document.createElement('canvas');
  canvas.width = map.width;
  canvas.height = map.height;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(map.width, map.height);
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const color = map.tiles[y][x].color;
      const i = (y * map.width + x) * 4;
      image.data[i] = (color >> 16) & 255;
      image.data[i + 1] = (color >> 8) & 255;
      image.data[i + 2] = color & 255;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  scene.textures.addCanvas(key, canvas);
  scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}

// Ostrůvky v moři mapy světa (jen kulisa, nejde na ně): 1 pixel = 1 dlaždice jako u regionů.
// Tvar z hladkého šumu se stálým semínkem (stejné při každém otevření), aspoň ISLAND_GAP polí
// od regionů a od okraje mapy. Pobřeží písek a mělčina, uvnitř louka, les a skály.
// Hranice nejsou ostré: práh pevniny plynule roste u regionů (do ISLAND_GAP + 8 polí), daleko od nich
// (za ISLAND_REACH polí) i u okraje mapy, takže se ostrůvky ztenčí a zmizí, místo aby byly useknuté.
const ISLAND_GAP = 5;
const ISLAND_REACH = 14;
function islandHash(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function islandNoise(x, y, cell) {
  const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
  const fx = x / cell - gx, fy = y / cell - gy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = islandHash(gx, gy), b = islandHash(gx + 1, gy), c = islandHash(gx, gy + 1), d = islandHash(gx + 1, gy + 1);
  return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
}
export function islandsTexture(scene, cols, rows, rects) {
  const key = `worldmap-islands-${cols}x${rows}-${rects.map((r) => [r.x, r.y, r.w, r.h].join(',')).join(';')}`;
  if (scene.textures.exists(key)) return key;
  const color = (ch, fallback) => TILE_BY_CHAR.get(ch)?.color ?? fallback;
  const SAND = color('s', 0xd8bd7a), GRASS = color('.', 0x6a9a50), FOREST = color('S', 0x4e7f3c), ROCK = color('^', 0x76695c);
  const SHALLOW = 0x4a7fa8;
  const land = new Uint8Array(cols * rows);
  // Práh pevniny v poli (Infinity = nikdy): základ + plynulé přirážky u regionů, daleko od nich a u okraje.
  const threshold = (x, y) => {
    let nearest = Infinity;
    for (const r of rects) {
      const dx = Math.max(r.x - x, 0, x - (r.x + r.w - 1));
      const dy = Math.max(r.y - y, 0, y - (r.y + r.h - 1));
      nearest = Math.min(nearest, Math.hypot(dx, dy));
    }
    if (nearest < ISLAND_GAP) return Infinity;
    const edge = Math.min(x, y, cols - 1 - x, rows - 1 - y);
    return 0.68
      + Math.max(0, ISLAND_GAP + 8 - nearest) * 0.03
      + Math.max(0, nearest - ISLAND_REACH) * 0.012
      + Math.max(0, 10 - edge) * 0.04;
  };
  const height = (x, y) => islandNoise(x, y, 34) * 0.65 + islandNoise(x + 911, y + 377, 11) * 0.35;
  // Výška nad prahem: podle ní louka / les / skály, aby i malý ostrůvek měl zelený střed.
  const above = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const a = height(x, y) - threshold(x, y);
    if (a > 0) { land[y * cols + x] = 1; above[y * cols + x] = a; }
  }
  // Drobné tečky (méně než 25 polí) pryč – jen skutečné ostrůvky.
  const seen = new Uint8Array(cols * rows);
  for (let start = 0; start < land.length; start++) {
    if (!land[start] || seen[start]) continue;
    const stack = [start];
    const part = [];
    seen[start] = 1;
    while (stack.length) {
      const i = stack.pop();
      part.push(i);
      const x = i % cols, y = (i - x) / cols;
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        const j = ny * cols + nx;
        if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && land[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
      }
    }
    if (part.length < 25) for (const i of part) land[i] = 0;
  }
  const isLand = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && land[y * cols + x] === 1;
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(cols, rows);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let c = null;
    if (isLand(x, y)) {
      const coast = !isLand(x - 1, y) || !isLand(x + 1, y) || !isLand(x, y - 1) || !isLand(x, y + 1);
      const a = above[y * cols + x];
      c = coast ? SAND : a > 0.12 ? ROCK : a > 0.06 || islandHash(x * 3, y * 7) > 0.92 ? FOREST : GRASS;
    } else if (isLand(x - 1, y) || isLand(x + 1, y) || isLand(x, y - 1) || isLand(x, y + 1)) {
      c = SHALLOW;
    }
    if (c === null) continue;
    const i = (y * cols + x) * 4;
    image.data[i] = (c >> 16) & 255;
    image.data[i + 1] = (c >> 8) & 255;
    image.data[i + 2] = c & 255;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  scene.textures.addCanvas(key, canvas);
  scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}

export default class WorldMapScene extends Phaser.Scene {
  constructor() {
    super('WorldMap');
  }

  create(data) {
    this.state = data?.state ?? SaveSystem.load();
    this.returnScene = data?.returnScene ?? 'World';
    this.storageAccess = Boolean(data?.storageAccess);
    this.closing = false;
    if (!this.state) {
      this.scene.start('Menu');
      return;
    }

    drawCardFrame(this);
    const g = this.add.graphics();
    g.fillStyle(SEA, 1).fillRoundedRect(AREA.x, AREA.y, AREA.w, AREA.h, 14);
    g.lineStyle(2, 0x3b6e96, 0.8).strokeRoundedRect(AREA.x, AREA.y, AREA.w, AREA.h, 14);

    const current = this.state.region || 'Greenvale';
    // Nadpis vlevo, vpravo přepínač Oblast / Mapa světa (mimo zlaté rohy rámu).
    uiTitle(this, CARD_PANEL.x + 150, CARD_PANEL.y + 38, 'Mapa Aurie', { icon: 'map', size: 34 });
    this.modeButton = cardButton(this, null, CARD_PANEL.x + CARD_PANEL.w - 150 - 280, CARD_PANEL.y + 14, 280, 56, 'Mapa světa ▸',
      () => {
        if (this.mode === 'region') { this.setMode('world'); return; }
        this.drawRegion(current);
        this.setMode('region');
      }, { size: 22 });
    this.markers = [];
    this.regionArrow = null;
    this.worldDot = null;

    const before = new Set(this.children.list);
    // Pozadí mapy světa: moře (mezi regiony i kolem nich).
    const sea = this.add.graphics();
    sea.fillStyle(WATER, 1).fillRoundedRect(AREA.x, AREA.y, AREA.w, AREA.h, 14);
    sea.lineStyle(2, 0x3b6e96, 0.8).strokeRoundedRect(AREA.x, AREA.y, AREA.w, AREA.h, 14);

    // Regiony poskládané k sobě podle bran (layoutRegions, v polích), celé zmenšené do rámečku.
    const layout = layoutRegions(REGIONS);
    const minX = Math.min(...layout.map((l) => l.tx));
    const minY = Math.min(...layout.map((l) => l.ty));
    const spanW = Math.max(...layout.map((l) => l.tx + l.map.width)) - minX;
    const spanH = Math.max(...layout.map((l) => l.ty + l.map.height)) - minY;
    const PX_PER_TILE = Math.min(MAX_PX_PER_TILE, (AREA.w - 24) / spanW, (AREA.h - 24) / spanH);
    const ox = AREA.x + (AREA.w - spanW * PX_PER_TILE) / 2;
    const oy = AREA.y + (AREA.h - spanH * PX_PER_TILE) / 2;
    const placed = layout.map(({ region, map, tx, ty }) => ({
      region, map,
      x: ox + (tx - minX) * PX_PER_TILE,
      y: oy + (ty - minY) * PX_PER_TILE,
      w: map.width * PX_PER_TILE,
      h: map.height * PX_PER_TILE
    }));
    const byId = Object.fromEntries(placed.map((p) => [p.region.id, p]));

    // Ostrůvky v moři kolem regionů (kulisa, ať mapa světa nepůsobí prázdně).
    const cols = Math.floor(AREA.w / PX_PER_TILE);
    const rows = Math.floor(AREA.h / PX_PER_TILE);
    const rects = placed.map((p) => ({
      x: Math.round((p.x - AREA.x) / PX_PER_TILE), y: Math.round((p.y - AREA.y) / PX_PER_TILE), w: p.map.width, h: p.map.height
    }));
    this.add.image(AREA.x, AREA.y, islandsTexture(this, cols, rows, rects)).setOrigin(0).setScale(PX_PER_TILE);

    // Spojnice mezi branami sousedních regionů.
    const lines = this.add.graphics();
    const gatePoint = (p, to) => {
      const exit = (p.map.exits ?? []).find((e) => e.to === to);
      return exit
        ? { x: p.x + (exit.x + 0.5) * PX_PER_TILE, y: p.y + (exit.y + 0.5) * PX_PER_TILE }
        : { x: p.x + p.w / 2, y: p.y + p.h / 2 };
    };
    const drawn = new Set();
    for (const p of placed) {
      for (const to of p.region.connections) {
        const key = [p.region.id, to].sort().join('|');
        if (drawn.has(key) || !byId[to]) continue;
        drawn.add(key);
        const a = gatePoint(p, to);
        const b = gatePoint(byId[to], p.region.id);
        lines.lineStyle(6, 0x000000, 0.35).lineBetween(a.x, a.y, b.x, b.y);
        lines.lineStyle(3, 0xffd76a, 0.9).lineBetween(a.x, a.y, b.x, b.y);
      }
    }

    const meteor = specialization(this.state) === 'explorer' ? currentMeteor(this.state) : null;
    // Regiony z dlaždic.
    const labels = [];
    for (const p of placed) {
      const id = p.region.id;
      const unlocked = regionOpen(this.state, id) || id === current;
      const image = this.add.image(p.x, p.y, regionTexture(this, p.map)).setOrigin(0).setScale(PX_PER_TILE);
      if (!unlocked) image.setTint(0x777777);
      const isHere = id === current;
      // Bez rámečku regionu – ohraničení ukáže jen najetí myší (hover níž).

      // Brány, město a místa NPC.
      const marks = this.add.graphics();
      for (const exit of p.map.exits ?? []) {
        marks.fillStyle(0xffd76a, 1).fillCircle(p.x + (exit.x + 0.5) * PX_PER_TILE, p.y + (exit.y + 0.5) * PX_PER_TILE, 4);
      }
      for (const town of p.map.towns ?? []) {
        marks.lineStyle(2, 0xffffff, 0.9).strokeRect(p.x + town.x * PX_PER_TILE, p.y + town.y * PX_PER_TILE, town.width * PX_PER_TILE, town.height * PX_PER_TILE);
      }
      for (const npc of p.map.npcs ?? []) {
        marks.fillStyle(0xff8fd0, 1).fillCircle(p.x + (npc.x + 0.5) * PX_PER_TILE, p.y + (npc.y + 0.5) * PX_PER_TILE, 2.5);
      }
      // Průzkumník nalezišť vidí, kam dopadl Hvězdný meteorit.
      if (meteor?.region === id && p.map.meteorSpot) {
        const mx = p.x + (p.map.meteorSpot.x + 0.5) * PX_PER_TILE;
        const my = p.y + (p.map.meteorSpot.y + 0.5) * PX_PER_TILE;
        marks.fillStyle(0x2a1d05, 1).fillCircle(mx, my, 7);
        marks.fillStyle(0xffcf5a, 1).fillCircle(mx, my, 5);
      }

      labels.push([p, unlocked, isHere]);
    }
    // Názvy až nad všemi regiony (uvnitř regionu nahoře, s obrysem), aby je soused nepřekryl.
    for (const [p, unlocked, isHere] of labels) {
      const id = p.region.id;
      (cardText(this, p.x + p.w / 2, p.y + 6, unlocked ? id : tr("{id} (zamčeno)", { id: tr(id) }), {
        size: 17, bold: true, color: isHere ? '#8fd3ff' : unlocked ? '#ffe7ae' : '#9aa4ae', originX: 0.5, strokeThickness: 4
      }));
    }

    // Regiony jsou klikací: najetí zvýrazní rámeček, klik otevře náhled oblasti.
    this.worldRegions = placed;
    const hover = this.add.graphics();
    this.worldHover = hover;
    for (const p of placed) {
      const zone = this.add.zone(p.x, p.y, p.w, p.h).setOrigin(0).setInteractive({ useHandCursor: true });
      // Popisek u myši: název regionu a úrovně monster na jeho loukách (updateTooltip).
      const levels = regionMonsterLevels(p.map);
      const info = levels
        ? tr('{region}: monstra úr. {min}–{max}', { region: tr(p.region.id), min: levels[0], max: levels[1] })
        : tr('{region}: bez divokých monster', { region: tr(p.region.id) });
      zone.on('pointerover', (pointer) => {
        hover.clear().lineStyle(4, 0xfff2c8, 1).strokeRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
        this.worldHoverInfo = info;
        this.updateTooltip(pointer);
      });
      zone.on('pointerout', () => {
        hover.clear();
        if (this.worldHoverInfo === info) this.worldHoverInfo = null;
        this.tooltip?.setVisible(false);
      });
      zone.on('pointerdown', (pointer) => {
        if (this.mode !== 'world' || pointer.rightButtonDown()) return;
        hover.clear();
        this.worldHoverInfo = null;
        this.drawRegion(p.region.id);
        this.setMode('region');
      });
    }

    // Hráč na mapě světa: modrý bod, posouvá se v reálném čase (update).
    if (byId[current]) {
      const p = byId[current];
      const dot = this.add.graphics();
      dot.fillStyle(0x0b1a2e, 1).fillCircle(0, 0, 8);
      dot.fillStyle(0x6fc8ff, 1).fillCircle(0, 0, 6);
      this.tweens.add({ targets: dot, alpha: 0.75, duration: 700, yoyo: true, repeat: -1 });
      this.worldDot = { g: dot, x: p.x, y: p.y, scale: PX_PER_TILE };
    }

    // Legenda.
    const ly = AREA.y + AREA.h + 18;
    const legend = this.add.graphics();
    const items = [
      [0x6fc8ff, 'Tvoje poloha'], [0xffd76a, 'Brána / cesta mezi regiony'], [0xffffff, 'Město (připravené)'], [0xff8fd0, 'Místo pro NPC'],
      ...(meteor ? [[0xffcf5a, 'Hvězdný meteorit']] : [])
    ];
    items.forEach(([color, label], i) => {
      const x = AREA.x + 110 + i * (items.length > 4 ? 270 : 330); // vlevo místo pro zlatý roh rámu
      legend.fillStyle(color, 1).fillCircle(x, ly + 12, 7);
      (cardText(this, x + 16, ly + 2, label, { size: 17, color: '#dbe6f3' }));
    });
    cardText(this, AREA.x + 24, AREA.y + AREA.h - 14, 'Najeď na oblast – úrovně monster. Klikni – náhled oblasti.', { size: 18, color: '#fff2c8', originY: 1, strokeThickness: 4 });
    this.worldLayer = this.add.container(0, 0, this.children.list.filter((o) => !before.has(o)));

    // Náhled oblasti (výchozí pohled).
    this.regionLayer = this.add.container(0, 0);
    this.drawRegion(current);
    this.tooltip = cardText(this, 0, 0, '', { size: 19, bold: true, color: '#fff2c8', strokeThickness: 5, originX: 0.5, originY: 1 }).setDepth(50).setVisible(false);
    this.input.on('pointermove', (pointer) => this.updateTooltip(pointer));
    // Pravé tlačítko v náhledu oblasti = zpět na mapu světa.
    this.input.mouse?.disableContextMenu();
    this.input.on('pointerdown', (pointer) => {
      if (pointer.rightButtonDown() && this.mode === 'region') this.setMode('world');
    });
    this.setMode('region');
    this.update();

    cardCloseButton(this, () => this.closeCard());
    const tabBar = createCardTabBar(this, 'map', {
      onClose: () => this.closeCard(),
      state: this.state,
      returnScene: this.returnScene,
      storageAccess: this.storageAccess,
      beforeLeave: () => SaveSystem.save(this.state)
    });
    this.tabBar = tabBar;
    // Otevřeno ze světa / interiéru: karta vyjede zpod lišty.
    if (data?.animateIn) slideCardIn(this, { hide: tabBar.objects });

    if (this.onKey) this.input.keyboard.off('keydown', this.onKey);
    this.onKey = (event) => {
      if (event.repeat) return;
      if (event.code === 'Escape' || event.code === 'KeyM') this.closeCard();
    };
    this.input.keyboard.on('keydown', this.onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.off('keydown', this.onKey));
  }

  // Náhled oblasti: terén z dlaždic přes celý rámeček, brány, sběrná místa a šipka hrdiny
  // (šipka jen v oblasti, kde hrdina je). Volá se znovu při kliknutí na region v mapě světa.
  drawRegion(regionId) {
    const map = loadWorldMap(regionId);
    const layer = this.regionLayer;
    layer.removeAll(true);
    this.markers = [];
    this.regionArrow = null;
    const isHere = regionId === (this.state.region || 'Greenvale');
    const scale = Math.min((AREA.w - 24) / map.width, (AREA.h - 24) / map.height);
    const x0 = AREA.x + (AREA.w - map.width * scale) / 2;
    const y0 = AREA.y + (AREA.h - map.height * scale) / 2;
    const at = (tx, ty) => ({ x: x0 + (tx + 0.5) * scale, y: y0 + (ty + 0.5) * scale });
    layer.add(this.add.image(x0, y0, regionTexture(this, map)).setOrigin(0).setScale(scale));
    const frame = this.add.graphics();
    frame.lineStyle(3, 0x6fc8ff, 1).strokeRect(x0 + 1, y0 + 1, map.width * scale - 2, map.height * scale - 2);
    layer.add(frame);
    layer.add(cardText(this, x0 + (map.width * scale) / 2, y0 + 8, isHere ? tr(regionId) : tr('{id} – náhled', { id: tr(regionId) }), { size: 22, bold: true, color: isHere ? '#8fd3ff' : '#ffe7ae', originX: 0.5, strokeThickness: 5 }));

    const g = this.add.graphics();
    layer.add(g);
    const r = Math.max(5, Math.min(8, scale * 1.1));
    // Sběrná místa jen ta, která hráč už viděl na obrazovce (WorldScene.discoverMapSpots).
    const seen = this.state.mapSeen?.[regionId] ?? {};
    const known = (prefix, spot) => Boolean(seen[`${prefix}:${spot.x},${spot.y}`]);
    let hidden = 0;
    const mark = (tx, ty, fill, text, shape = 'circle') => {
      const p = at(tx, ty);
      g.fillStyle(0x05080c, 0.9);
      if (shape === 'square') g.fillRect(p.x - r - 2, p.y - r - 2, (r + 2) * 2, (r + 2) * 2);
      else if (shape === 'diamond') g.fillPoints([{ x: p.x, y: p.y - r - 3 }, { x: p.x + r + 3, y: p.y }, { x: p.x, y: p.y + r + 3 }, { x: p.x - r - 3, y: p.y }], true);
      else g.fillCircle(p.x, p.y, r + 2);
      g.fillStyle(fill, 1);
      if (shape === 'square') g.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      else if (shape === 'diamond') g.fillPoints([{ x: p.x, y: p.y - r - 1 }, { x: p.x + r + 1, y: p.y }, { x: p.x, y: p.y + r + 1 }, { x: p.x - r - 1, y: p.y }], true);
      else g.fillCircle(p.x, p.y, r);
      this.markers.push({ x: p.x, y: p.y, text });
    };
    for (const exit of map.exits ?? []) mark(exit.x, exit.y, 0xffd76a, tr('Cesta do oblasti {to}', { to: tr(exit.to) }));
    for (const spot of map.herbSpots ?? []) {
      const info = herbSiteById(spot.site);
      if (!info || info.special === 'hidden') continue;
      if (!known('h', spot)) { hidden += 1; continue; }
      const herb = HERB_BY_ID[info.main];
      mark(spot.x, spot.y, 0x6fdc6a, tr('Byliny: {name} – {herb} (úr. {level})', { name: tr(info.name), herb: tr(herb?.name ?? ''), level: info.minLevel ?? 1 }));
    }
    for (const spot of map.miningSpots ?? []) {
      const info = depositById(spot.deposit);
      if (!info) continue;
      if (!known('m', spot)) { hidden += 1; continue; }
      mark(spot.x, spot.y, 0xd8925a, tr('Těžba: {name} (úr. {level})', { name: tr(info.name), level: info.minLevel ?? 1 }), 'diamond');
    }
    for (const spot of map.fishingSpots ?? []) {
      const info = locationById(spot.location);
      if (!info) continue;
      if (!known('f', spot)) { hidden += 1; continue; }
      mark(spot.x, spot.y, 0x4fa8ff, tr('Rybolov: {name} (úr. {level})', { name: tr(info.name), level: info.minLevel ?? 1 }), 'square');
    }

    // Místa úkolů: kruh se „?“ (modrý cíl, zlatý = splněno, vrať se k zadavateli).
    for (const spot of questSpots(this.state, regionId, map)) {
      const p = at(spot.x, spot.y);
      const qr = r + 5;
      g.fillStyle(0x05080c, 0.95).fillCircle(p.x, p.y, qr + 2);
      g.fillStyle(spot.ready ? 0xffd23a : 0x5ab8ff, 1).fillCircle(p.x, p.y, qr);
      layer.add(cardText(this, p.x, p.y, '?', { size: Math.round(qr * 1.7), bold: true, color: '#10161e', originX: 0.5, originY: 0.5, strokeThickness: 0 }));
      this.markers.push({ x: p.x, y: p.y, text: spot.text });
    }

    // Šipka hrdiny (míří doprava, otáčí se podle směru chůze; update ji posouvá).
    if (isHere) {
      const arrow = this.add.graphics();
      const s = Math.max(11, Math.min(16, scale * 2.2));
      arrow.fillStyle(0x05080c, 1).fillTriangle(s + 4, 0, -s * 0.7 - 3, -s * 0.8 - 3, -s * 0.7 - 3, s * 0.8 + 3);
      arrow.fillStyle(0x6fc8ff, 1).fillTriangle(s, 0, -s * 0.7, -s * 0.8, -s * 0.7, s * 0.8);
      layer.add(arrow);
      this.regionArrow = { g: arrow, x0, y0, scale };
    }

    // Legenda náhledu.
    const ly = AREA.y + AREA.h + 18;
    const legend = this.add.graphics();
    layer.add(legend);
    [...(isHere ? [[0x6fc8ff, 'Ty (šipka = směr)']] : []), [0xffd76a, 'Cesta do jiné oblasti'], [0x6fdc6a, 'Byliny'], [0xd8925a, 'Těžba'], [0x4fa8ff, 'Rybolov'], [0x5ab8ff, 'Úkol (?)']].forEach(([color, label], i) => {
      const x = AREA.x + 90 + i * 225;
      legend.fillStyle(color, 1).fillCircle(x, ly + 12, label === 'Úkol (?)' ? 9 : 7);
      if (label === 'Úkol (?)') layer.add(cardText(this, x, ly + 12, '?', { size: 14, bold: true, color: '#10161e', originX: 0.5, originY: 0.5, strokeThickness: 0 }));
      layer.add(cardText(this, x + 16, ly + 2, label, { size: 17, color: '#dbe6f3' }));
    });
    layer.add(cardText(this, AREA.x + AREA.w - 24, AREA.y + AREA.h - 38, 'Najeď myší na značku – ukáže se popis.', { size: 18, color: '#c9d3dd', originX: 1, originY: 1, strokeThickness: 4 }));
    layer.add(cardText(this, AREA.x + AREA.w - 24, AREA.y + AREA.h - 14, 'Pravé tlačítko: zpět na mapu světa.', { size: 18, color: '#c9d3dd', originX: 1, originY: 1, strokeThickness: 4 }));
    // Kolik sběrných míst v oblasti hráč ještě neobjevil (na mapu se zapíšou, až je uvidí).
    if (hidden > 0) {
      layer.add(cardText(this, AREA.x + 24, AREA.y + AREA.h - 14, tr('Neobjevená sběrná místa: {n}', { n: hidden }), { size: 18, color: '#c9d3dd', originY: 1, strokeThickness: 4 }));
    }
  }

  setMode(mode) {
    this.mode = mode;
    this.regionLayer?.setVisible(mode === 'region');
    this.worldLayer?.setVisible(mode === 'world');
    this.modeButton?.setLabel?.(mode === 'region' ? 'Mapa světa ▸' : '◂ Oblast');
    this.tooltip?.setVisible(false);
  }

  // Popis značky pod myší (náhled oblasti), na mapě světa úrovně monster regionu pod myší.
  updateTooltip(pointer) {
    if (!this.tooltip) return;
    if (this.mode === 'world') {
      if (!this.worldHoverInfo) { this.tooltip.setVisible(false); return; }
      this.tooltip.setText(this.worldHoverInfo);
      const half = this.tooltip.width / 2;
      this.tooltip.setPosition(Phaser.Math.Clamp(pointer.x, AREA.x + half + 10, AREA.x + AREA.w - half - 10), Math.max(AREA.y + 40, pointer.y - 18)).setVisible(true);
      return;
    }
    let best = null;
    if (this.mode === 'region') {
      for (const m of this.markers) {
        const d = Math.hypot(m.x - pointer.x, m.y - pointer.y);
        if (d < 14 && (!best || d < best.d)) best = { ...m, d };
      }
    }
    if (!best) {
      this.tooltip.setVisible(false);
      return;
    }
    this.tooltip.setText(best.text);
    const half = this.tooltip.width / 2;
    this.tooltip.setPosition(Phaser.Math.Clamp(best.x, AREA.x + half + 10, AREA.x + AREA.w - half - 10), best.y - 14).setVisible(true);
  }

  // Poloha a směr hrdiny v reálném čase (state.x / state.y mění chůze i pod kartou).
  update() {
    const x = Number(this.state?.x);
    const y = Number(this.state?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const tx = x / TILE_SIZE;
    const ty = y / TILE_SIZE;
    if (this.regionArrow) {
      const a = this.regionArrow;
      a.g.setPosition(a.x0 + tx * a.scale, a.y0 + ty * a.scale);
      // Směr na obrazovce (izometrie, pole 2 : 1) → směr v mapě shora (x doprava, y dolů).
      const facing = this.scene.get(this.returnScene)?.player?.facing ?? 'south';
      const [sx, sy] = FACING_VECTOR[facing] ?? FACING_VECTOR.south;
      a.g.setRotation(Math.atan2(sy - sx / 2, sy + sx / 2));
    }
    if (this.worldDot) this.worldDot.g.setPosition(this.worldDot.x + tx * this.worldDot.scale, this.worldDot.y + ty * this.worldDot.scale);
  }

  closeCard() {
    if (this.closing) return;
    this.closing = true;
    // Karta zajede pod lištu, pak se vrátí scéna pod ní.
    slideCardOut(this, () => {
      this.scene.stop();
      this.scene.resume(this.returnScene);
    }, { hide: this.tabBar?.objects });
  }
}
