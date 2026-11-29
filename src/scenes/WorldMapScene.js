import Phaser from 'phaser';
import { SaveSystem } from '../systems/SaveSystem.js';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { REGIONS, isRegionUnlocked, ALL_REGIONS_OPEN_FOR_TESTING } from '../systems/RegionSystem.js';
import { loadWorldMap } from '../data/maps/index.js';
import { TILE_SIZE } from '../data/tiles.js';
import { CARD_PANEL, cardText, drawCardFrame, cardCloseButton, uiTitle } from '../ui/fantasyCard.js';
import { currentMeteor, specialization } from '../systems/MiningSystem.js';
import { createCardTabBar, slideCardIn, slideCardOut } from '../ui/cardTabBar.js';
import { tr } from '../i18n/lang.js';

// Karta Mapa (klávesa M, záložka Mapa): všech deset regionů Aurie ze skutečného terénu.
// Každý region je vykreslený z dlaždic své mapy (barva dlaždice = pixel) a umístěný
// v mřížce mapy světa (RegionSystem.grid, layoutRegions). Spojnice = propojení regionů,
// zlaté body = brány, bílý rámeček = město, tečky = připravená místa NPC, modrá = hráč.

// Mapa pod jednotnou hlavičkou karty (nadpis s ikonou nesmí zasahovat do rámečku mapy).
const AREA = { x: CARD_PANEL.x + 60, y: CARD_PANEL.y + 96, w: CARD_PANEL.w - 120, h: CARD_PANEL.h - 196 };
const MAX_PX_PER_TILE = 3;
const SEA = 0x0d2a44;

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
    // Nadpis a text vpravo mimo zlaté rohy rámu (jako ostatní karty).
    uiTitle(this, CARD_PANEL.x + 150, CARD_PANEL.y + 38, 'Mapa Aurie', { icon: 'map', size: 34 });
    (cardText(this, CARD_PANEL.x + CARD_PANEL.w - 150, CARD_PANEL.y + 36,
      tr("Jsi v oblasti {current}{v}", { current: tr(current), v: tr(ALL_REGIONS_OPEN_FOR_TESTING ? ' · test: všechny regiony průchozí' : '') }),
      { size: 18, color: '#c9d3dd', originX: 1 }));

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
      const unlocked = ALL_REGIONS_OPEN_FOR_TESTING || isRegionUnlocked(this.state, id);
      const image = this.add.image(p.x, p.y, regionTexture(this, p.map)).setOrigin(0).setScale(PX_PER_TILE);
      if (!unlocked) image.setTint(0x777777);
      const frame = this.add.graphics();
      const isHere = id === current;
      // Regiony na sebe navazují – tenký rámeček uvnitř, aktuální region výrazněji.
      frame.lineStyle(isHere ? 3 : 1, isHere ? 0x6fc8ff : 0xd6a23a, isHere ? 1 : 0.7).strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);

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
      if (isHere && Number.isFinite(this.state.x) && Number.isFinite(this.state.y)) {
        const px = p.x + (this.state.x / TILE_SIZE) * PX_PER_TILE;
        const py = p.y + (this.state.y / TILE_SIZE) * PX_PER_TILE;
        marks.fillStyle(0x0b1a2e, 1).fillCircle(px, py, 8);
        marks.fillStyle(0x6fc8ff, 1).fillCircle(px, py, 6);
        this.tweens.add({ targets: marks, alpha: 0.75, duration: 700, yoyo: true, repeat: -1 });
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
