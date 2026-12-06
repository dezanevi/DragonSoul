// Kulisy soubojů malované kódem do plátna (canvas 2D) – bez obrázků.
// Každá lokace má vlastní funkci. Zatím je hotová jedna: louka u jeskyně
// Greenvale (zóna setkání). Další lokace se přidají do BACKDROPS.

import { paintTileGround, paintWorldObjects } from './tileBackdrop.js';

const WIDTH = 1920;
const HEIGHT = 1080;

export const DEFAULT_BACKDROP = 'greenvale_meadow';

export const BACKDROPS = {
  greenvale_meadow: {
    name: 'Louka u jeskyně – Greenvale',
    paint: paintGreenvaleMeadow,
    // Barvy, které ladí s kulisou (mřížka, částice).
    palette: { grid: 0xdff6e4, glow: 0xffd88a, mote: 0xfff2b8 }
  }
};

// Kulisy regionů (paintRegion podle REGION_STYLES níže) se doplní na konci souboru.

export function backdropKey(id) {
  return `battle-backdrop-${id}`;
}

// Vrátí klíč textury kulisy (namaluje ji při prvním použití).
export function ensureBackdrop(scene, id = DEFAULT_BACKDROP) {
  const backdrop = BACKDROPS[id] ?? BACKDROPS[DEFAULT_BACKDROP];
  const key = backdropKey(BACKDROPS[id] ? id : DEFAULT_BACKDROP);
  if (scene.textures.exists(key)) return { key, backdrop };

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  backdrop.paint(canvas.getContext('2d'), WIDTH, HEIGHT, scene);
  scene.textures.addCanvas(key, canvas);
  return { key, backdrop };
}

// ------------------------------------------------------------- pomocníci

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function ridge(ctx, w, baseY, amplitude, roughness, rand, color) {
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT);
  let y = baseY;
  for (let x = 0; x <= w; x += 24) {
    y += (rand() - 0.5) * roughness;
    y = Math.max(baseY - amplitude, Math.min(baseY + amplitude * 0.4, y));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, HEIGHT);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function spruce(ctx, x, baseY, height, color, highlight) {
  const width = height * 0.42;
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const tierTop = baseY - height + height * t * 0.78;
    const tierBottom = tierTop + height * 0.38;
    const tierHalf = width * (0.35 + t * 0.65) * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, tierTop);
    ctx.lineTo(x + tierHalf, tierBottom);
    ctx.lineTo(x - tierHalf, tierBottom);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (highlight) {
      ctx.beginPath();
      ctx.moveTo(x, tierTop);
      ctx.lineTo(x + tierHalf, tierBottom);
      ctx.lineTo(x + tierHalf * 0.2, tierBottom);
      ctx.closePath();
      ctx.fillStyle = highlight;
      ctx.fill();
    }
  }
  ctx.fillStyle = color;
  ctx.fillRect(x - height * 0.025, baseY - height * 0.06, height * 0.05, height * 0.08);
}

// ------------------------------------------- louka u jeskyně Greenvale

function paintGreenvaleMeadow(ctx, w, h) {
  const rand = seeded(7121);

  // Obloha – pozdní odpoledne, teplé světlo zprava.
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.5);
  sky.addColorStop(0, '#16304c');
  sky.addColorStop(0.45, '#3f6f93');
  sky.addColorStop(0.8, '#9fb9b4');
  sky.addColorStop(1, '#f1cf96');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Slunce a jeho záře.
  const sun = ctx.createRadialGradient(w * 0.78, h * 0.3, 10, w * 0.78, h * 0.3, h * 0.55);
  sun.addColorStop(0, 'rgba(255, 240, 200, 0.95)');
  sun.addColorStop(0.08, 'rgba(255, 222, 160, 0.6)');
  sun.addColorStop(0.4, 'rgba(255, 190, 120, 0.12)');
  sun.addColorStop(1, 'rgba(255, 190, 120, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  // Oblaka – měkké vrstvy.
  ctx.save();
  ctx.filter = 'blur(18px)';
  for (let i = 0; i < 9; i++) {
    const cx = rand() * w;
    const cy = 60 + rand() * 200;
    ctx.fillStyle = `rgba(255, 236, 214, ${0.08 + rand() * 0.1})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 160 + rand() * 220, 22 + rand() * 30, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Vzdálené hory (opar).
  ridge(ctx, w, 330, 120, 46, rand, '#6f8ea0');
  ridge(ctx, w, 360, 90, 40, rand, '#56778a');

  // Opar nad horami.
  const haze = ctx.createLinearGradient(0, 260, 0, 430);
  haze.addColorStop(0, 'rgba(241, 207, 150, 0)');
  haze.addColorStop(1, 'rgba(241, 207, 150, 0.45)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 260, w, 170);

  // Vzdálený smrkový les.
  for (let i = 0; i < 70; i++) {
    const x = rand() * w;
    spruce(ctx, x, 420 + rand() * 12, 60 + rand() * 50, '#2f5150', null);
  }
  for (let i = 0; i < 46; i++) {
    const x = rand() * w;
    spruce(ctx, x, 440 + rand() * 16, 90 + rand() * 70, '#223f3a', 'rgba(255, 210, 150, 0.08)');
  }

  // Skalní masiv s jeskyní vlevo.
  paintCave(ctx, rand);

  // Louka – tmavá tráva zóny setkání, blíž světlejší.
  const ground = ctx.createLinearGradient(0, 420, 0, h);
  ground.addColorStop(0, '#2f5a33');
  ground.addColorStop(0.35, '#2b5530');
  ground.addColorStop(1, '#1d3d22');
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(0, 440);
  for (let x = 0; x <= w; x += 40) ctx.lineTo(x, 436 + Math.sin(x * 0.006) * 8 + rand() * 4);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Teplé světlo dopadající na louku zprava.
  const light = ctx.createRadialGradient(w * 0.72, 520, 40, w * 0.72, 560, w * 0.6);
  light.addColorStop(0, 'rgba(255, 214, 140, 0.32)');
  light.addColorStop(1, 'rgba(255, 214, 140, 0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 420, w, h - 420);

  // Stébla trávy – hustší a vyšší směrem k divákovi.
  for (let i = 0; i < 5200; i++) {
    const y = 440 + Math.pow(rand(), 0.8) * (h - 440);
    const x = rand() * w;
    const depth = (y - 440) / (h - 440);
    const len = 4 + depth * 22 * (0.6 + rand() * 0.6);
    const lean = (rand() - 0.5) * len * 0.6;
    const shade = 60 + Math.floor(rand() * 60 + depth * 30);
    ctx.strokeStyle = `rgba(${shade * 0.55 | 0}, ${shade + 40}, ${shade * 0.5 | 0}, ${0.35 + depth * 0.4})`;
    ctx.lineWidth = 1 + depth * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + lean * 0.3, y - len * 0.6, x + lean, y - len);
    ctx.stroke();
  }

  // Drobné kvítí.
  const flowers = ['#f6e27a', '#f4f1e6', '#c9a7f2', '#f2a0b4'];
  for (let i = 0; i < 260; i++) {
    const y = 450 + rand() * (h - 450);
    const depth = (y - 440) / (h - 440);
    ctx.fillStyle = flowers[Math.floor(rand() * flowers.length)];
    ctx.globalAlpha = 0.5 + depth * 0.4;
    ctx.beginPath();
    ctx.arc(rand() * w, y, 1.2 + depth * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Smrky na kraji louky (popředí vpravo a vlevo).
  spruce(ctx, w - 70, 720, 420, '#13281f', 'rgba(255, 210, 150, 0.06)');
  spruce(ctx, w - 190, 600, 300, '#173126', 'rgba(255, 210, 150, 0.07)');
  spruce(ctx, 70, 1010, 520, '#0f2219', null);

  // Paprsky světla.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = w * 0.55 + i * 120 + rand() * 60;
    const grad = ctx.createLinearGradient(x, 0, x - 260, h);
    grad.addColorStop(0, 'rgba(255, 226, 170, 0.10)');
    grad.addColorStop(1, 'rgba(255, 226, 170, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 60 + rand() * 60, 0);
    ctx.lineTo(x - 160, h);
    ctx.lineTo(x - 320, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Vinětace.
  const vignette = ctx.createRadialGradient(w / 2, h * 0.55, h * 0.35, w / 2, h * 0.55, h * 1.05);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(4, 10, 14, 0.7)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
}

function paintCave(ctx, rand) {
  // Skalní masiv.
  ctx.save();
  const rock = ctx.createLinearGradient(0, 180, 0, 520);
  rock.addColorStop(0, '#7d7a72');
  rock.addColorStop(1, '#45453f');
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(-20, 520);
  ctx.lineTo(-20, 230);
  ctx.lineTo(60, 190);
  ctx.lineTo(140, 210);
  ctx.lineTo(210, 160);
  ctx.lineTo(300, 190);
  ctx.lineTo(370, 250);
  ctx.lineTo(450, 300);
  ctx.lineTo(540, 380);
  ctx.lineTo(620, 450);
  ctx.lineTo(660, 520);
  ctx.closePath();
  ctx.fill();

  // Plochy skály (nasvícené a stinné).
  const facets = [
    [[60, 190], [140, 210], [120, 320], [40, 300], '#8d8a80'],
    [[210, 160], [300, 190], [280, 300], [190, 280], '#96928a'],
    [[370, 250], [450, 300], [420, 380], [350, 340], '#6a6860'],
    [[450, 300], [540, 380], [500, 450], [430, 400], '#5c5b54']
  ];
  for (const [a, b, c, d, color] of facets) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.lineTo(...d);
    ctx.closePath();
    ctx.fill();
  }

  // Mech na hřbetu.
  ctx.fillStyle = '#4f7a3a';
  for (let i = 0; i < 40; i++) {
    const t = rand();
    const x = 20 + t * 560;
    const y = 200 + t * 220 + rand() * 30;
    ctx.beginPath();
    ctx.ellipse(x, y, 18 + rand() * 26, 6 + rand() * 8, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ústí jeskyně se slabým teplým světlem uvnitř.
  ctx.fillStyle = '#16120f';
  ctx.beginPath();
  ctx.moveTo(170, 520);
  ctx.quadraticCurveTo(190, 330, 290, 320);
  ctx.quadraticCurveTo(390, 330, 410, 520);
  ctx.closePath();
  ctx.fill();

  const glow = ctx.createRadialGradient(290, 470, 10, 290, 470, 150);
  glow.addColorStop(0, 'rgba(255, 170, 80, 0.55)');
  glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.moveTo(170, 520);
  ctx.quadraticCurveTo(190, 330, 290, 320);
  ctx.quadraticCurveTo(390, 330, 410, 520);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ======================================================= kulisy regionů
// Jedna malovací funkce s parametry pro každou oblast (Greenvale má vlastní louku u jeskyně).
// sky = barvy oblohy shora dolů, light = poloha a barva slunce / záře, ridges = vzdálené hřebeny,
// trees = druh stromů na obzoru, ground = barvy země (horizont → popředí), blades = stébla / zrnka
// země, motes = částice (kvítí, vločky, jiskry…), extra = zvláštnost oblasti.
export const REGION_STYLES = {
  'Verdant Forest': {
    name: 'Lesní mýtina – Verdant Forest', seed: 3301,
    sky: ['#0d2620', '#24503f', '#5f8f6f', '#b9d39a'], light: [0.68, 0.26, '220, 255, 190'],
    ridges: ['#3f6450', '#2c4a3a'], trees: { kind: 'mixed', count: 150, colors: ['#1d3a26', '#14301f'] },
    ground: ['#2a5226', '#20441f', '#122a14'], blades: { kind: 'grass', rgb: [70, 140, 60], count: 6000 },
    motes: { colors: ['#f6f2a0', '#d8ff9a'], count: 200, size: 2.2 }, extra: 'fog',
    palette: { grid: 0xdaf5cf, glow: 0xe4ffb0, mote: 0xf4ffc0 }
  },
  'Stonehelm Range': {
    name: 'Horské sedlo – Stonehelm Range', seed: 4402,
    sky: ['#1d2633', '#47586b', '#8e9aa5', '#d3c9b4'], light: [0.75, 0.24, '255, 236, 200'],
    ridges: ['#6c727a', '#4d535a', '#3a3f45'], peaks: true, trees: { kind: 'spruce', count: 24, colors: ['#2b3b33', '#22312a'] },
    ground: ['#6f675c', '#5a534a', '#3d3832'], blades: { kind: 'stones', rgb: [120, 112, 100], count: 2600 },
    motes: { colors: ['#e8e0d0'], count: 60, size: 1.4 }, extra: 'boulders',
    palette: { grid: 0xeee6d6, glow: 0xffe2b0, mote: 0xf0e8d8 }
  },
  Frostlands: {
    name: 'Zamrzlá pláň – Frostlands', seed: 5503,
    sky: ['#1a2c46', '#4d7299', '#a9c4dc', '#eef4fa'], light: [0.3, 0.22, '230, 245, 255'],
    ridges: ['#c4d4e4', '#9fb4c8', '#7f97ad'], peaks: true, snowCaps: true,
    trees: { kind: 'spruce', count: 60, colors: ['#2d4a4c', '#22393b'], snow: true },
    ground: ['#e9f1f8', '#d6e3ee', '#b8cadb'], blades: { kind: 'snow', rgb: [200, 220, 240], count: 3000 },
    motes: { colors: ['#ffffff', '#e6f2ff'], count: 520, size: 2.4, fall: true },
    palette: { grid: 0x3d6a92, glow: 0xdff2ff, mote: 0xffffff }
  },
  'Skyreach Citadel': {
    name: 'Nebeská plošina – Skyreach Citadel', seed: 6604,
    sky: ['#2a5b9a', '#5f93c9', '#a8cdeb', '#f3f0dc'], light: [0.7, 0.2, '255, 250, 220'],
    ridges: ['#e9eef4', '#d2dce8'], clouds: true, trees: null, extra: 'citadel',
    ground: ['#7aa06a', '#638a56', '#446a3c'], blades: { kind: 'grass', rgb: [110, 160, 90], count: 4200 },
    motes: { colors: ['#ffffff', '#fff6d0'], count: 120, size: 1.8 },
    palette: { grid: 0xf4fbff, glow: 0xfff6c8, mote: 0xffffff }
  },
  'Shadow Realm': {
    name: 'Stínová pustina – Shadow Realm', seed: 7705,
    sky: ['#07040e', '#1d1030', '#3f2357', '#6b3d6e'], light: [0.25, 0.2, '190, 120, 255'],
    ridges: ['#2a1c3a', '#1b1228'], jagged: true, trees: { kind: 'dead', count: 40, colors: ['#120c1a', '#0c0812'] },
    ground: ['#2b2136', '#211a2b', '#140f1b'], blades: { kind: 'grass', rgb: [70, 50, 90], count: 3000 },
    motes: { colors: ['#b48cff', '#7d5cff', '#ff8ad8'], count: 160, size: 2.2, glow: true },
    palette: { grid: 0xd8c4ff, glow: 0xb48cff, mote: 0xd0b4ff }
  },
  "Dragon's Nest": {
    name: "Sopečné hnízdo – Dragon's Nest", seed: 8806,
    sky: ['#1a0806', '#4a1610', '#8a3418', '#d0702c'], light: [0.62, 0.32, '255, 150, 60'],
    ridges: ['#3a1f18', '#28140f'], peaks: true, extra: 'volcano', trees: null,
    ground: ['#3d302b', '#2f2420', '#1c1513'], blades: { kind: 'cracks', rgb: [255, 110, 30], count: 70 },
    motes: { colors: ['#ffb040', '#ff6a20', '#ffd080'], count: 260, size: 2, glow: true, rise: true },
    palette: { grid: 0xffd2a8, glow: 0xff9a3c, mote: 0xffc080 }
  },
  'Sandwraith Wastes': {
    name: 'Duny – Sandwraith Wastes', seed: 9907,
    sky: ['#3f5f8a', '#7fa0bf', '#d8c9a0', '#f4d79a'], light: [0.7, 0.18, '255, 240, 190'],
    ridges: ['#c9a06a', '#b58a55'], dunes: true, trees: null, extra: 'rocks',
    ground: ['#e0bd7e', '#cfa766', '#a97f45'], blades: { kind: 'sand', rgb: [190, 150, 90], count: 4000 },
    motes: { colors: ['#f2dca8'], count: 120, size: 1.6 },
    palette: { grid: 0x6b4a22, glow: 0xffe6a8, mote: 0xfff0c8 }
  },
  'Azure Coast': {
    name: 'Pobřeží – Azure Coast', seed: 1108,
    sky: ['#1f5c96', '#4f92c8', '#9cd0ec', '#f2f0de'], light: [0.75, 0.22, '255, 250, 225'],
    ridges: ['#4c8fa8'], sea: true, trees: { kind: 'palm', count: 6, colors: ['#1f4a32'] },
    ground: ['#e8d4a2', '#7ea862', '#4f7f42'], blades: { kind: 'grass', rgb: [100, 160, 80], count: 3600 },
    motes: { colors: ['#ffffff', '#f6f0c8'], count: 90, size: 1.6 },
    palette: { grid: 0xf2fbff, glow: 0xfff4c8, mote: 0xffffff }
  },
  'Mystic Isles': {
    name: 'Kouzelný ostrov – Mystic Isles', seed: 1209,
    sky: ['#0e1430', '#2a2f6a', '#4f5fa0', '#9a8fc8'], light: [0.5, 0.18, '200, 230, 255'],
    ridges: ['#3a4a7a'], floating: true, trees: { kind: 'mixed', count: 40, colors: ['#1d3550', '#16294a'] },
    ground: ['#2f6366', '#264f55', '#18353b'], blades: { kind: 'grass', rgb: [70, 150, 160], count: 4200 },
    motes: { colors: ['#9ff0ff', '#e0b0ff', '#ffffff'], count: 240, size: 2.2, glow: true }, extra: 'crystals',
    palette: { grid: 0xd8f6ff, glow: 0x9ff0ff, mote: 0xe6fbff }
  }
};

// Varianty kulis oblastí (Greenvale se nemění – má vlastní louku u jeskyně): každá oblast má
// 4 kulisy – jiné rozložení (seed), denní dobu (den / soumrak / noc), zrcadlení a doplněk
// po stranách bojiště (potok, zříceniny). Pro souboj se jedna vybere náhodně.
export const REGION_VARIANTS = [
  { id: 'a', name: 'den', seedAdd: 0, mood: 'day' },
  { id: 'b', name: 'soumrak, potok', seedAdd: 17, mood: 'dusk', mirror: true, feature: 'river' },
  { id: 'c', name: 'noc, zříceniny', seedAdd: 41, mood: 'night', feature: 'ruins' },
  { id: 'd', name: 'den, zříceniny', seedAdd: 73, mood: 'day', mirror: true, feature: 'ruins' }
];

// Barva potoka podle oblasti (láva v Dračím hnízdě, led ve Frostlands…).
const RIVER_COLORS = {
  "Dragon's Nest": ['#ff7a24', '#ffcf6a'],
  Frostlands: ['#a9d4ef', '#eef8ff'],
  'Shadow Realm': ['#3a2459', '#9b6cd8'],
  'Sandwraith Wastes': ['#3f8fb0', '#bde8f2']
};

// Země z dlaždic pro oblasti (tileBackdrop.js): travnaté dlaždice, v oblastech bez trávy přebarvené.
//   filter / colorize = přebarvení dlaždic, kinds = stromy, props = keře a skály, objectFilter = přebarvení objektů
const TILE_GROUND = {
  'Verdant Forest': { mix: { grass: 1 } },
  'Stonehelm Range': {
    mix: { plot: 1 }, filter: 'saturate(0.15) sepia(0.35) brightness(0.8) contrast(1.05)',
    kinds: ['spruce'], props: ['rock'], objectFilter: 'saturate(0.6) brightness(0.9)', horizonCount: 40, sideCount: 8, propCount: 16
  },
  Frostlands: {
    mix: { grass: 1 }, filter: 'grayscale(1) brightness(1.75) contrast(0.75)', colorize: 'rgba(170, 205, 245, 0.22)',
    kinds: ['spruce'], props: ['rock'], objectFilter: 'saturate(0.35) brightness(1.25)', horizonCount: 50, sideCount: 10, propCount: 8
  },
  'Skyreach Citadel': { mix: { grass: 1 }, filter: 'saturate(0.9) brightness(1.1)', kinds: [], props: ['bush', 'rock'], propCount: 12 },
  'Shadow Realm': {
    mix: { meadow: 1 }, filter: 'hue-rotate(190deg) saturate(0.45) brightness(0.45)',
    kinds: ['tree'], props: ['rock'], objectFilter: 'grayscale(1) brightness(0.28) sepia(0.4) hue-rotate(220deg)', horizonCount: 40, sideCount: 10
  },
  "Dragon's Nest": {
    mix: { plot: 1 }, filter: 'grayscale(1) brightness(0.38) sepia(0.5) contrast(1.15)',
    kinds: [], props: ['rock'], objectFilter: 'brightness(0.45) sepia(0.7) saturate(1.4)', propCount: 18
  },
  'Sandwraith Wastes': {
    mix: { grass: 1 }, filter: 'grayscale(1) sepia(1) saturate(2.2) hue-rotate(-6deg) brightness(1.3) contrast(0.85)',
    kinds: [], props: ['rock'], objectFilter: 'sepia(0.7) brightness(1.05)', propCount: 14
  },
  'Azure Coast': { mix: { grass: 1 }, filter: 'saturate(1.1) brightness(1.08)', kinds: ['tree'], props: ['bush', 'rock'], horizonCount: 30, sideCount: 10 },
  'Mystic Isles': {
    mix: { meadow: 1 }, filter: 'hue-rotate(55deg) saturate(0.9) brightness(0.85)',
    kinds: ['tree', 'spruce'], props: ['bush'], objectFilter: 'hue-rotate(60deg) saturate(0.85)', horizonCount: 50
  }
};
// Ztmavení země z dlaždic podle denní doby (malovaná zem se ztmavuje barvami, dlaždice takhle).
const TILE_MOOD_TINT = { day: null, dusk: 'rgba(70, 25, 50, 0.28)', night: 'rgba(6, 14, 40, 0.5)' };

const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mixHex = (a, b, t) => '#' + hexRgb(a).map((v, i) => Math.round(v + (hexRgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const MOOD_SKY = {
  dusk: ['#21142e', '#6a2f52', '#d26a44', '#f2b06a'],
  night: ['#02040b', '#0a1228', '#18254a', '#2b3a62']
};

function variantStyle(region, st, variant) {
  const out = { ...st, seed: st.seed + variant.seedAdd, feature: variant.feature ?? null, mirror: Boolean(variant.mirror), mood: variant.mood };
  out.riverColors = RIVER_COLORS[region] ?? ['#2f7fb8', '#9fd8f0'];
  out.tiles = TILE_GROUND[region] ?? null;
  if (variant.mood === 'day') return out;
  const target = MOOD_SKY[variant.mood];
  const amount = variant.mood === 'dusk' ? 0.55 : 0.72;
  out.sky = st.sky.map((c, i) => mixHex(c, target[Math.round((i / Math.max(1, st.sky.length - 1)) * 3)], amount));
  out.ground = st.ground.map((c) => mixHex(c, variant.mood === 'dusk' ? '#2a1420' : '#050a18', variant.mood === 'dusk' ? 0.3 : 0.55));
  out.ridges = st.ridges.map((c) => mixHex(c, variant.mood === 'dusk' ? '#3a1a34' : '#0a1226', variant.mood === 'dusk' ? 0.4 : 0.6));
  out.light = variant.mood === 'dusk' ? [st.light[0], 0.36, '255, 160, 100'] : [st.light[0], 0.16, '200, 215, 255'];
  out.stars = variant.mood === 'night';
  out.overlay = variant.mood === 'dusk' ? 'rgba(90, 30, 60, 0.12)' : 'rgba(8, 16, 44, 0.3)';
  // V noci svítí jen světlušky / jiskry; částice oblasti jsou tlumenější a září.
  if (variant.mood === 'night') out.motes = { ...st.motes, glow: true, colors: st.motes.fall ? st.motes.colors : [...st.motes.colors, '#d8f080'] };
  return out;
}

const regionKey = (region) => `region_${region.toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_|_$/g, '')}`;
const variantKey = (region, variant) => (variant.id === 'a' ? regionKey(region) : `${regionKey(region)}_${variant.id}`);
for (const [region, style] of Object.entries(REGION_STYLES)) {
  for (const variant of REGION_VARIANTS) {
    const vs = variantStyle(region, style, variant);
    // objectFilter / pondColors: překážky na bojišti (skály, tůňka) v barvách oblasti.
    BACKDROPS[variantKey(region, variant)] = {
      name: `${style.name} (${variant.name})`, paint: (ctx, w, h, scene) => paintRegion(ctx, w, h, vs, scene), palette: style.palette,
      objectFilter: TILE_GROUND[region]?.objectFilter ?? null, pondColors: RIVER_COLORS[region] ?? null
    };
  }
}

// Kulisa souboje pro oblast: náhodná varianta (Greenvale = louka u jeskyně).
export function backdropForRegion(region, roll = Math.random()) {
  if (!REGION_STYLES[region]) return DEFAULT_BACKDROP;
  return variantKey(region, REGION_VARIANTS[Math.min(REGION_VARIANTS.length - 1, Math.floor(roll * REGION_VARIANTS.length))]);
}

function paintRegion(ctx, w, h, st, scene = null) {
  // Země z dlaždic, jen když jsou dlaždice terénu načtené (jinak malovaná zem).
  const tiles = st.tiles && scene?.textures.exists('terrain-grass-0') ? st.tiles : null;
  const rand = seeded(st.seed);
  const horizon = 440;
  const [lx, ly, lrgb] = st.light;

  // Obloha a slunce / záře.
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 40);
  st.sky.forEach((c, i) => sky.addColorStop(i / (st.sky.length - 1), c));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const sun = ctx.createRadialGradient(w * lx, h * ly, 10, w * lx, h * ly, h * 0.55);
  sun.addColorStop(0, `rgba(${lrgb}, 0.9)`);
  sun.addColorStop(0.08, `rgba(${lrgb}, 0.5)`);
  sun.addColorStop(0.4, `rgba(${lrgb}, 0.1)`);
  sun.addColorStop(1, `rgba(${lrgb}, 0)`);
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  // Noc: hvězdy a měsíc.
  if (st.stars) {
    const starRand = seeded(st.seed + 999);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.25 + starRand() * 0.7})`;
      ctx.beginPath();
      ctx.arc(starRand() * w, starRand() * (horizon - 60), 0.6 + starRand() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(235, 242, 255, 0.95)';
    ctx.beginPath();
    ctx.arc(w * lx, h * ly, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(160, 180, 220, 0.25)';
    ctx.beginPath();
    ctx.arc(w * lx - 9, h * ly - 6, 9, 0, Math.PI * 2);
    ctx.arc(w * lx + 12, h * ly + 10, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Oblaka (u Skyreach víc a níž).
  ctx.save();
  ctx.filter = 'blur(18px)';
  for (let i = 0; i < (st.clouds ? 22 : 8); i++) {
    const cy = 60 + rand() * (st.clouds ? 380 : 200);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.06 + rand() * (st.clouds ? 0.22 : 0.1)})`;
    ctx.beginPath();
    ctx.ellipse(rand() * w, cy, 160 + rand() * 240, 20 + rand() * 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Létající ostrovy (Mystic Isles).
  if (st.floating) {
    for (let i = 0; i < 5; i++) {
      const x = 150 + rand() * (w - 300), y = 120 + rand() * 180, s = 40 + rand() * 70;
      ctx.fillStyle = '#2b3566';
      ctx.beginPath();
      ctx.moveTo(x - s, y);
      ctx.lineTo(x + s, y);
      ctx.lineTo(x + s * 0.3, y + s * 0.9);
      ctx.lineTo(x - s * 0.2, y + s * 1.1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3f6a70';
      ctx.fillRect(x - s, y - 6, s * 2, 8);
    }
  }

  // Vzdálené hřebeny (hory se sněhem, duny, zubaté skály).
  st.ridges.forEach((color, i) => {
    const base = 300 + i * 40;
    ctx.fillStyle = color;
    if (st.dunes) {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 20) ctx.lineTo(x, base + 30 + Math.sin(x * 0.004 + i * 2) * 40 + Math.sin(x * 0.011) * 12);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      return;
    }
    if (!st.peaks && !st.jagged) {
      ridge(ctx, w, base + 30, 90, 40, rand, color);
      return;
    }
    const caps = [];
    ctx.beginPath();
    ctx.moveTo(0, h);
    let x = -60;
    while (x <= w + 200) {
      const peakH = (st.jagged ? 140 : 200) * (0.5 + rand() * 0.6) * (1 - i * 0.18);
      const half = (st.jagged ? 50 : 140) + rand() * 120;
      ctx.lineTo(x, base + 60);
      ctx.lineTo(x + half, base + 60 - peakH);
      caps.push([x + half, base + 60 - peakH, half]);
      x += half * 2;
    }
    ctx.lineTo(w, base + 60);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    if (st.snowCaps && i === 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (const [px, py, half] of caps) {
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + half * 0.3, py + half * 0.3);
        ctx.lineTo(px - half * 0.3, py + half * 0.3);
        ctx.closePath();
        ctx.fill();
      }
    }
  });

  // Moře (Azure Coast): pruh vody s vlnkami.
  if (st.sea) {
    const sea = ctx.createLinearGradient(0, 380, 0, horizon + 30);
    sea.addColorStop(0, '#2f7fb8');
    sea.addColorStop(1, '#5fb6d8');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 380, w, horizon - 350);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    for (let i = 0; i < 90; i++) {
      const y = 392 + rand() * 70, x = rand() * w;
      ctx.lineWidth = 1 + rand();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 20 + rand() * 40, y);
      ctx.stroke();
    }
  }

  // Sopka (Dragon's Nest) s lávou a žhavým kouřem.
  if (st.extra === 'volcano') {
    const vx = w * 0.62;
    ctx.fillStyle = '#2a1712';
    ctx.beginPath();
    ctx.moveTo(vx - 420, horizon);
    ctx.lineTo(vx - 70, 170);
    ctx.lineTo(vx + 70, 170);
    ctx.lineTo(vx + 420, horizon);
    ctx.closePath();
    ctx.fill();
    const lava = ctx.createLinearGradient(0, 170, 0, horizon);
    lava.addColorStop(0, 'rgba(255, 170, 60, 0.95)');
    lava.addColorStop(1, 'rgba(255, 80, 20, 0.6)');
    ctx.strokeStyle = lava;
    ctx.lineWidth = 7;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(vx - 40 + i * 40, 175);
      ctx.bezierCurveTo(vx - 80 + i * 60, 260, vx - 140 + i * 110, 340, vx - 200 + i * 170, horizon);
      ctx.stroke();
    }
    const plume = ctx.createRadialGradient(vx, 150, 10, vx, 120, 260);
    plume.addColorStop(0, 'rgba(255, 140, 60, 0.5)');
    plume.addColorStop(1, 'rgba(60, 20, 10, 0)');
    ctx.fillStyle = plume;
    ctx.fillRect(vx - 300, 0, 600, 360);
  }

  // Citadela (Skyreach) – siluety věží.
  if (st.extra === 'citadel') {
    const cx = w * 0.3;
    ctx.fillStyle = '#c8d2de';
    ctx.fillRect(cx - 220, 300, 440, 140);
    for (const [dx, tw, th] of [[-220, 60, 260], [-90, 50, 330], [40, 70, 380], [170, 50, 280]]) {
      ctx.fillStyle = '#c8d2de';
      ctx.fillRect(cx + dx, horizon - th, tw, th);
      ctx.fillStyle = '#8fa4bd';
      ctx.beginPath();
      ctx.moveTo(cx + dx - 8, horizon - th);
      ctx.lineTo(cx + dx + tw / 2, horizon - th - 70);
      ctx.lineTo(cx + dx + tw + 8, horizon - th);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Stromy na obzoru.
  if (st.trees) {
    const [far, nearC] = st.trees.colors;
    for (let i = 0; i < st.trees.count; i++) {
      const x = rand() * w;
      const base = horizon - 10 + rand() * 18;
      const size = 60 + rand() * 80;
      const color = rand() < 0.5 ? far : (nearC ?? far);
      if (st.trees.kind === 'spruce' || (st.trees.kind === 'mixed' && rand() < 0.4)) {
        spruce(ctx, x, base, size, color, st.trees.snow ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 220, 160, 0.06)');
      } else if (st.trees.kind === 'dead') {
        ctx.strokeStyle = color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x, base);
        ctx.lineTo(x + (rand() - 0.5) * 10, base - size);
        for (let b = 0; b < 4; b++) {
          const by = base - size * (0.4 + rand() * 0.5);
          ctx.moveTo(x, by);
          ctx.lineTo(x + (rand() - 0.5) * size * 0.8, by - size * 0.25);
        }
        ctx.stroke();
      } else if (st.trees.kind === 'palm') {
        ctx.strokeStyle = '#5a4630';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(x, base + 40);
        ctx.quadraticCurveTo(x + 20, base - size * 0.6, x + 10, base - size * 1.2);
        ctx.stroke();
        ctx.fillStyle = color;
        for (let l = 0; l < 6; l++) {
          ctx.beginPath();
          ctx.ellipse(x + 10, base - size * 1.2, size * 0.5, 8, (l / 6) * Math.PI * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Listnatý strom: kmen a koruna z několika kruhů.
        ctx.fillStyle = '#3a2a1c';
        ctx.fillRect(x - 4, base - size * 0.4, 8, size * 0.4);
        ctx.fillStyle = color;
        for (let c = 0; c < 4; c++) {
          ctx.beginPath();
          ctx.arc(x + (rand() - 0.5) * size * 0.5, base - size * (0.55 + rand() * 0.3), size * (0.22 + rand() * 0.12), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // Země.
  const ground = ctx.createLinearGradient(0, horizon, 0, h);
  st.ground.forEach((c, i) => ground.addColorStop(i / (st.ground.length - 1), c));
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  for (let x = 0; x <= w; x += 40) ctx.lineTo(x, horizon - 4 + Math.sin(x * 0.006) * 8 + rand() * 4);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  if (tiles) {
    const fogRgb = hexRgb(mixHex(st.sky[st.sky.length - 1], '#ffffff', 0.15)).join(', ');
    paintTileGround(ctx, w, h, scene, { horizon, mix: tiles.mix, seed: st.seed, fog: fogRgb, filter: tiles.filter, colorize: tiles.colorize });
  }

  // Mlha u země (les).
  if (st.extra === 'fog') {
    const fog = ctx.createLinearGradient(0, horizon - 60, 0, horizon + 140);
    fog.addColorStop(0, 'rgba(200, 230, 200, 0)');
    fog.addColorStop(0.5, 'rgba(200, 230, 200, 0.22)');
    fog.addColorStop(1, 'rgba(200, 230, 200, 0)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, horizon - 60, w, 200);
  }

  // Světlo dopadající na zem.
  const light = ctx.createRadialGradient(w * lx, horizon + 120, 40, w * lx, horizon + 160, w * 0.6);
  light.addColorStop(0, `rgba(${lrgb}, 0.22)`);
  light.addColorStop(1, `rgba(${lrgb}, 0)`);
  ctx.fillStyle = light;
  ctx.fillRect(0, horizon, w, h - horizon);

  // Doplněk po stranách bojiště (mimo pole, kde stojí monstra).
  if (st.feature === 'river') paintRiver(ctx, w, h, horizon, st.riverColors, rand);
  if (st.feature === 'ruins') paintRuins(ctx, w, h, horizon, rand, st.mood);
  if (tiles) {
    paintWorldObjects(ctx, w, h, scene, {
      horizon, seed: st.seed + 5, kinds: tiles.kinds ?? ['tree', 'spruce'], props: tiles.props ?? ['bush', 'rock'],
      filter: tiles.objectFilter, horizonCount: tiles.horizonCount, sideCount: tiles.sideCount, propCount: tiles.propCount
    });
    const tint = TILE_MOOD_TINT[st.mood];
    if (tint) {
      const [r, g, b, alpha] = tint.match(/[\d.]+/g).map(Number);
      const shade = ctx.createLinearGradient(0, horizon - 90, 0, horizon + 10);
      shade.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
      shade.addColorStop(1, tint);
      ctx.fillStyle = shade;
      ctx.fillRect(0, horizon - 90, w, 100);
      ctx.fillStyle = tint;
      ctx.fillRect(0, horizon + 10, w, h - horizon - 10);
    }
  }

  // Povrch: stébla, kamínky, sníh, písek nebo žhavé praskliny.
  const [r0, g0, b0] = st.blades.rgb;
  // Na dlaždicích jen žhavé praskliny (tráva, kamínky a písek už jsou v dlaždicích).
  const bladeCount = tiles && st.blades.kind !== 'cracks' ? 0 : st.blades.count;
  for (let i = 0; i < bladeCount; i++) {
    const y = horizon + Math.pow(rand(), 0.8) * (h - horizon);
    const x = rand() * w;
    const depth = (y - horizon) / (h - horizon);
    const k = 0.7 + rand() * 0.5;
    if (st.blades.kind === 'grass') {
      const len = 4 + depth * 22 * (0.6 + rand() * 0.6);
      const lean = (rand() - 0.5) * len * 0.6;
      ctx.strokeStyle = `rgba(${r0 * k | 0}, ${g0 * k | 0}, ${b0 * k | 0}, ${0.35 + depth * 0.4})`;
      ctx.lineWidth = 1 + depth * 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + lean * 0.3, y - len * 0.6, x + lean, y - len);
      ctx.stroke();
    } else if (st.blades.kind === 'cracks') {
      ctx.strokeStyle = `rgba(${r0}, ${g0 * k | 0}, ${b0}, ${0.35 + depth * 0.4})`;
      ctx.lineWidth = 1.5 + depth * 2.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      let cx2 = x, cy2 = y;
      for (let s = 0; s < 5; s++) { cx2 += (rand() - 0.3) * 40 * (0.5 + depth); cy2 += (rand() - 0.5) * 12; ctx.lineTo(cx2, cy2); }
      ctx.stroke();
    } else {
      // Kamínky / zrnka sněhu a písku: oválky, blíž větší.
      const size = (st.blades.kind === 'stones' ? 2 : 1.2) + depth * (st.blades.kind === 'stones' ? 6 : 3) * rand();
      ctx.fillStyle = `rgba(${r0 * k | 0}, ${g0 * k | 0}, ${b0 * k | 0}, ${0.3 + depth * 0.5})`;
      ctx.beginPath();
      ctx.ellipse(x, y, size * 1.4, size, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Balvany (hory, poušť) a krystaly (Mystic Isles) po stranách popředí.
  if (!tiles && (st.extra === 'boulders' || st.extra === 'rocks')) {
    for (const [bx, by, bs] of [[110, 900, 150], [w - 160, 820, 120], [w - 60, 1000, 190], [260, 1010, 90]]) {
      ctx.fillStyle = st.extra === 'rocks' ? '#8a6a44' : '#5b5650';
      ctx.beginPath();
      ctx.ellipse(bx, by, bs, bs * 0.62, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.ellipse(bx - bs * 0.25, by - bs * 0.25, bs * 0.5, bs * 0.25, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (st.extra === 'crystals') {
    for (const [cx, cy, cs] of [[120, 980, 160], [w - 140, 900, 200], [w - 330, 1040, 110]]) {
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.translate(cx + i * 18, cy);
        ctx.rotate(-0.5 + i * 0.32);
        const grad = ctx.createLinearGradient(0, -cs, 0, 0);
        grad.addColorStop(0, 'rgba(190, 250, 255, 0.95)');
        grad.addColorStop(1, 'rgba(120, 90, 220, 0.7)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, -cs * (0.7 + i * 0.1));
        ctx.lineTo(cs * 0.14, -cs * 0.2);
        ctx.lineTo(0, 0);
        ctx.lineTo(-cs * 0.14, -cs * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // Částice: kvítí, vločky, jiskry, světlušky.
  if (st.motes.glow) ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < st.motes.count; i++) {
    const airborne = st.motes.fall || st.motes.rise;
    const y = airborne ? rand() * h : horizon + 10 + rand() * (h - horizon - 10);
    const depth = Math.max(0, (y - horizon) / (h - horizon));
    ctx.fillStyle = st.motes.colors[Math.floor(rand() * st.motes.colors.length)];
    ctx.globalAlpha = 0.45 + (airborne ? rand() * 0.5 : depth * 0.45);
    ctx.beginPath();
    ctx.arc(rand() * w, y, st.motes.size * (0.6 + (airborne ? rand() : depth) * 1.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // Nálada denní doby (soumrak / noc) přes celý obraz.
  if (st.overlay) {
    ctx.fillStyle = st.overlay;
    ctx.fillRect(0, 0, w, h);
  }

  // Vinětace.
  const vignette = ctx.createRadialGradient(w / 2, h * 0.55, h * 0.35, w / 2, h * 0.55, h * 1.05);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(4, 8, 12, 0.65)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  // Zrcadlená varianta: celý obraz převrácený vodorovně.
  if (st.mirror) {
    const copy = document.createElement('canvas');
    copy.width = w;
    copy.height = h;
    copy.getContext('2d').drawImage(ctx.canvas, 0, 0);
    ctx.save();
    ctx.setTransform(-1, 0, 0, 1, w, 0);
    ctx.drawImage(copy, 0, 0);
    ctx.restore();
  }
}

// Potok (láva, led…) od obzoru vlevo do levého dolního rohu – mimo bojiště.
function paintRiver(ctx, w, h, horizon, [deep, light], rand) {
  const path = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const y = horizon + 6 + t * (h - horizon);
    const x = 300 - t * 330 + Math.sin(t * 7 + rand()) * 26;
    path.push([x, y, 10 + t * 90]);
  }
  ctx.save();
  ctx.beginPath();
  path.forEach(([x, y, r], i) => (i ? ctx.lineTo(x + r, y) : ctx.moveTo(x + r, y)));
  [...path].reverse().forEach(([x, y, r]) => ctx.lineTo(x - r, y));
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, horizon, 0, h);
  grad.addColorStop(0, light);
  grad.addColorStop(1, deep);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(40, 30, 20, 0.45)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  for (let i = 0; i < 60; i++) {
    const [x, y, r] = path[Math.floor(rand() * path.length)];
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.6 + rand() * r, y + rand() * 20);
    ctx.lineTo(x - r * 0.2 + rand() * r, y + rand() * 20);
    ctx.stroke();
  }
  ctx.restore();
}

// Zříceniny: rozbité sloupy a zídka u obzoru vpravo a v pravém popředí.
function paintRuins(ctx, w, h, horizon, rand, mood) {
  const stone = mood === 'night' ? ['#3c4252', '#2a2f3c'] : mood === 'dusk' ? ['#7a6260', '#57443f'] : ['#a39a8c', '#7c7366'];
  const pillar = (x, base, pw, ph) => {
    ctx.fillStyle = stone[1];
    ctx.fillRect(x - pw / 2 + 6, base - ph + 6, pw, ph);
    ctx.fillStyle = stone[0];
    ctx.beginPath();
    ctx.moveTo(x - pw / 2, base);
    ctx.lineTo(x - pw / 2, base - ph);
    ctx.lineTo(x - pw * 0.1, base - ph - 10 - rand() * 18);
    ctx.lineTo(x + pw * 0.2, base - ph + 4);
    ctx.lineTo(x + pw / 2, base - ph - 6);
    ctx.lineTo(x + pw / 2, base);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let y = base - ph + 24; y < base; y += 28) ctx.fillRect(x - pw / 2, y, pw, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(x - pw / 2, base - ph, pw * 0.25, ph);
  };
  // Vzdálená zídka a sloupy u obzoru.
  ctx.fillStyle = stone[1];
  ctx.fillRect(w - 520, horizon - 46, 300, 46);
  for (let x = w - 520; x < w - 220; x += 34) ctx.fillRect(x, horizon - 58 - rand() * 14, 22, 20);
  pillar(w - 560, horizon + 4, 34, 150);
  pillar(w - 180, horizon + 4, 30, 110);
  // Velké sloupy v pravém popředí (mimo bojiště) a padlý blok.
  pillar(w - 120, h - 40, 92, 420);
  pillar(w - 250, h + 10, 70, 210);
  ctx.fillStyle = stone[0];
  ctx.beginPath();
  ctx.ellipse(110, h - 60, 120, 44, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.fillRect(40, h - 70, 140, 4);
}
