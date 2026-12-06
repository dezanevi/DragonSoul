// Prvky rozhraní souboje ve stylu zbytku hry (okno Setkání, karty, okna profesí): panely
// a tlačítka z nové sady UI (modrý podklad, zlatý rám; 9-slice nu-*), písmo karet.
// Bez WebGL / textur náhradní kreslené panely. Plovoucí čísla, tooltip, efekty zásahů.

import Phaser from 'phaser';
import { CARD_FONT, nineImage, ACTIVE_ROW_TINT } from '../ui/fantasyCard.js';
import { LOOK } from '../ui/craftLook.js';

export const UI_FONT = CARD_FONT;

export const UI_COLORS = {
  panel: 0x08111d,
  panelEdge: 0x8a6a30,
  text: '#f3e4bd',
  muted: '#cdbd9a',
  gold: '#ffd76a',
  title: '#ffe7ae',
  player: 0x52e0ff,
  enemy: 0xff5468,
  move: 0x3fe0c5,
  inRangeAll: 0xff4d5e,
  inRangeSome: 0xffb340,
  skillRange: 0x9b7bff,
  support: 0x6dffa8,
  physical: 0xff9b4a,
  magical: 0xa98bff,
  healing: 0x5fe39a,
  buff: 0x59b8ff
};

export function uiText(scene, x, y, text, options = {}) {
  return scene.add
    .text(x, y, text, {
      fontFamily: UI_FONT,
      fontSize: `${options.size ?? 20}px`,
      fontStyle: options.bold ? 'bold' : 'normal',
      color: options.color ?? UI_COLORS.text,
      align: options.align ?? 'left',
      wordWrap: options.wrap ? { width: options.wrap } : undefined,
      lineSpacing: options.lineSpacing ?? 2,
      // Tmavý obrys jako u textů karet (čitelné i přes bojiště).
      stroke: options.stroke ?? '#0a0603',
      strokeThickness: options.strokeThickness ?? (options.stroke ? 4 : 3)
    })
    .setOrigin(options.originX ?? 0, options.originY ?? 0)
    .setResolution(2);
}

// Náhradní kreslený panel (bez WebGL / textury nové sady): tmavá plocha, zlatavý okraj
// a jemná vnitřní linka; options.edge = barevný akcent vnitřní linky.
export function drawGlass(g, x, y, w, h, options = {}) {
  const radius = options.radius ?? 12;
  g.fillStyle(0x000000, 0.3).fillRoundedRect(x + 3, y + 5, w, h, radius);
  g.fillStyle(options.fill ?? 0x0d1d33, Math.max(0.86, options.alpha ?? 0.94)).fillRoundedRect(x, y, w, h, radius);
  g.lineStyle(options.edgeWidth ?? 3, 0xd6a23a, 1).strokeRoundedRect(x, y, w, h, radius);
  const inner = options.edge && options.edge !== UI_COLORS.panelEdge ? options.edge : 0xffe3a0;
  const innerAlpha = options.edge && options.edge !== UI_COLORS.panelEdge ? Math.min(0.75, (options.edgeAlpha ?? 0.6) + 0.1) : 0.4;
  if (w > 16 && h > 16) g.lineStyle(1, inner, innerAlpha).strokeRoundedRect(x + 6, y + 6, w - 12, h - 12, Math.max(4, radius - 3));
}

// Původní tmavý panel souboje (tabulka útoků po kliku na nepřítele zůstává v tomto vzhledu).
export function drawClassicGlass(g, x, y, w, h, options = {}) {
  const radius = options.radius ?? 12;
  g.fillStyle(0x000000, 0.3).fillRoundedRect(x + 3, y + 5, w, h, radius);
  g.fillStyle(options.fill ?? UI_COLORS.panel, Math.max(0.86, options.alpha ?? 0.9)).fillRoundedRect(x, y, w, h, radius);
  g.lineStyle(options.edgeWidth ?? 2, UI_COLORS.panelEdge, 0.95).strokeRoundedRect(x, y, w, h, radius);
  const inner = options.edge && options.edge !== UI_COLORS.panelEdge ? options.edge : LOOK.gold;
  const innerAlpha = options.edge && options.edge !== UI_COLORS.panelEdge ? Math.min(0.75, (options.edgeAlpha ?? 0.6) + 0.1) : 0.16;
  if (w > 16 && h > 16) g.lineStyle(1, inner, innerAlpha).strokeRoundedRect(x + 5, y + 5, w - 10, h - 10, Math.max(4, radius - 3));
}

export function glassPanel(scene, x, y, w, h, options) {
  const g = scene.add.graphics();
  drawGlass(g, x, y, w, h, options);
  return g;
}

// Panel z nové sady UI (stejný jako okno Setkání a okna profesí); bez textury kreslený.
// scale = měřítko zlatého rámu (menší = jemnější okraj u malých panelů).
export function kitPanel(scene, x, y, w, h, { scale = 0.55, accent = null } = {}) {
  const panel = nineImage(scene, 'nu-panel', x, y, w, h, scale);
  if (panel) return panel;
  const g = scene.add.graphics();
  drawGlass(g, x, y, w, h, { edge: accent ?? undefined, radius: 16 });
  return g;
}

// Zlatá ozdobná linka (pod nadpis panelu): uprostřed plná, ke koncům se ztrácí.
export function drawRule(g, x, y, w, color = LOOK.gold, alpha = 0.7) {
  const steps = 14;
  const seg = w / steps;
  for (let i = 0; i < steps; i++) {
    const t = 1 - Math.abs((i + 0.5) / steps - 0.5) * 2;
    g.fillStyle(color, alpha * t).fillRect(x + i * seg, y, seg + 0.5, 2);
  }
  g.fillStyle(color, alpha).fillCircle(x + w / 2, y + 1, 3);
}

// Ukazatel (HP, MP): drážka s tmavým a zlatavým okrajem, výplň s odleskem, volitelně
// „stopa“ – světlý pruh právě ztraceného zdraví, který dobíhá za výplní.
export function drawMeter(g, x, y, w, h, ratio, color, { trail = null, edge = UI_COLORS.panelEdge } = {}) {
  const r = Math.min(h / 2, 6);
  const fill = Phaser.Math.Clamp(ratio, 0, 1);
  g.fillStyle(0x000000, 0.45).fillRoundedRect(x - 3, y - 2, w + 6, h + 6, r + 2);
  g.fillStyle(0x0a0f16, 1).fillRoundedRect(x - 2, y - 2, w + 4, h + 4, r + 1);
  g.lineStyle(1.5, edge, 0.95).strokeRoundedRect(x - 2, y - 2, w + 4, h + 4, r + 1);
  g.fillStyle(0x1a232c, 1).fillRoundedRect(x, y, w, h, r);
  if (trail !== null && trail > fill) g.fillStyle(0xfff1c4, 0.85).fillRoundedRect(x, y, Math.max(h, w * Math.min(1, trail)), h, r);
  if (fill > 0) {
    const fw = Math.max(h, w * fill);
    g.fillStyle(color, 1).fillRoundedRect(x, y, fw, h, r);
    g.fillStyle(0xffffff, 0.3).fillRoundedRect(x + 2, y + 1, Math.max(0, fw - 4), Math.max(2, h * 0.35), Math.min(r, 2));
  }
}

// Tlačítko z nové sady UI: modré, pod myší světle modré, vybrané zlaté (ztmavené pod text),
// nedostupné šedé. Titulek a podtitulek (bez drahokamů a kláves – souboj se ovládá myší). Bez textur kreslené tmavé tlačítko se zlatým okrajem.
// options.classic = původní tmavá dlaždice s barevným proužkem (tabulka útoků).
export class BattleButton {
  constructor(scene, x, y, w, h, options = {}) {
    this.scene = scene;
    this.w = w;
    this.h = h;
    this.accent = options.accent ?? LOOK.gold;
    this.onClick = options.onClick ?? (() => {});
    this.onHover = options.onHover ?? null;
    this.onOut = options.onOut ?? null;
    this.selected = false;
    this.disabled = false;
    this.hovered = false;

    this.classic = Boolean(options.classic);
    this.container = scene.add.container(x, y);
    this.frame = this.classic ? null : nineImage(scene, 'nu-btn', 0, 0, w, h, options.frameScale ?? 0.3);
    this.bg = scene.add.graphics();
    const textX = this.classic ? 20 : 16;
    this.textX = textX;
    this.title = uiText(scene, textX, options.sub ? 9 : h / 2, options.label ?? '', {
      size: options.titleSize ?? (this.classic ? 19 : 20),
      bold: true,
      originY: options.sub ? 0 : 0.5
    });
    this.sub = uiText(scene, textX, h - 9, options.sub ?? '', { size: this.classic ? 14 : 16, color: this.classic ? '#b8a890' : UI_COLORS.muted, originY: 1 });
    this.hit = scene.add.zone(0, 0, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
    this.container.add([this.frame, this.bg, this.title, this.sub, this.hit].filter(Boolean));

    this.hit.on('pointerover', () => { this.hovered = true; this.redraw(); this.onHover?.(this); });
    this.hit.on('pointerout', () => { this.hovered = false; this.redraw(); this.onOut?.(this); });
    this.hit.on('pointerdown', (pointer, lx, ly, event) => {
      event?.stopPropagation?.();
      if (this.disabled) return;
      // Krátké „promáčknutí“ tlačítka.
      scene.tweens.add({ targets: this.container, y: this.container.y + 2, duration: 60, yoyo: true });
      this.onClick(this);
    });

    this.fitText();
    this.redraw();
  }

  // Písmo karet je širší – dlouhý text se zmenší, aby se vešel do tlačítka.
  fitText() {
    const room = this.w - this.textX - 14;
    this.title.setScale(1);
    if (this.title.width > room) this.title.setScale(room / this.title.width);
    this.sub.setScale(1);
    if (this.sub.width > this.w - this.textX - 14) this.sub.setScale((this.w - this.textX - 14) / this.sub.width);
  }

  setContent(label, sub = '') {
    this.title.setText(label);
    this.sub.setText(sub);
    this.title.setY(sub ? 9 : this.h / 2).setOrigin(0, sub ? 0 : 0.5);
    this.fitText();
    return this;
  }

  setAccent(color) { this.accent = color; this.redraw(); return this; }
  setSelected(value) { this.selected = Boolean(value); this.redraw(); return this; }
  setDisabled(value) {
    this.disabled = Boolean(value);
    this.hit.input.cursor = this.disabled ? 'not-allowed' : 'pointer';
    this.redraw();
    return this;
  }
  setVisible(value) { this.container.setVisible(value); return this; }

  redraw() {
    const g = this.bg;
    const { w, h } = this;
    g.clear();
    const active = this.selected && !this.disabled;
    const hover = this.hovered && !this.disabled;
    if (this.classic) {
      const fill = this.disabled ? 0x121820 : active ? LOOK.activeFill : hover ? LOOK.hoverFill : LOOK.fill;
      g.fillStyle(0x000000, 0.3).fillRoundedRect(2, 4, w, h, 10);
      g.fillStyle(fill, this.disabled ? 0.8 : 0.94).fillRoundedRect(0, 0, w, h, 10);
      g.lineStyle(active ? 2.5 : 1.5, active ? LOOK.gold : hover ? LOOK.hoverLine : LOOK.line, this.disabled ? 0.5 : 1).strokeRoundedRect(0, 0, w, h, 10);
      if (active) g.lineStyle(6, LOOK.gold, 0.14).strokeRoundedRect(-3, -3, w + 6, h + 6, 12);
      g.fillStyle(this.accent, this.disabled ? 0.25 : 1).fillRoundedRect(6, 9, 5, h - 18, 2);
      this.title.setAlpha(this.disabled ? 0.4 : 1).setColor(active ? '#ffe7ae' : UI_COLORS.text);
      this.sub.setAlpha(this.disabled ? 0.4 : 1);
      return;
    }
    if (this.frame) {
      this.frame.setTexture(this.disabled ? 'nu-btnDisabled' : active ? 'nu-btnActive' : hover ? 'nu-btnHover' : 'nu-btn');
      this.frame.setTint(active ? ACTIVE_ROW_TINT : 0xffffff);
      this.frame.setAlpha(this.disabled ? 0.75 : 1);
      if (active) g.lineStyle(6, LOOK.gold, 0.18).strokeRoundedRect(-3, -3, w + 6, h + 6, 12);
    } else {
      const fill = this.disabled ? 0x121820 : active ? LOOK.activeFill : hover ? 0x22406a : 0x14294a;
      g.fillStyle(0x000000, 0.3).fillRoundedRect(2, 4, w, h, 10);
      g.fillStyle(fill, this.disabled ? 0.85 : 0.97).fillRoundedRect(0, 0, w, h, 10);
      g.lineStyle(active ? 3 : 2, this.disabled ? 0x4a5058 : active || hover ? LOOK.gold : 0xd6a23a, 1).strokeRoundedRect(0, 0, w, h, 10);
    }
    this.title.setAlpha(this.disabled ? 0.45 : 1).setColor(active ? '#fff1c8' : UI_COLORS.text);
    this.sub.setAlpha(this.disabled ? 0.45 : 1).setColor(active ? '#f0dcb0' : UI_COLORS.muted);
  }
}

// Číslo poškození / léčení, které vyskočí nad jednotkou, mírně se odkloní a zmizí.
// big = kritický / účinný zásah (větší, delší výskok).
export function floatingText(scene, x, y, text, color = '#ffffff', size = 34, { big = false } = {}) {
  const label = uiText(scene, x, y, text, {
    size: Math.round(size * (big ? 1.25 : 1.1)),
    bold: true,
    color,
    originX: 0.5,
    originY: 1,
    stroke: '#05080c',
    strokeThickness: big ? 8 : 6
  }).setDepth(7000).setScale(0.3); // pod rozhraním a oknem výsledku

  const drift = Phaser.Math.Between(-18, 18);
  scene.tweens.add({ targets: label, scale: big ? 1.25 : 1.1, duration: 150, ease: 'Back.easeOut',
    onComplete: () => scene.tweens.add({ targets: label, scale: 1, duration: 120 }) });
  scene.tweens.add({
    targets: label,
    x: x + drift,
    y: y - (big ? 90 : 70),
    alpha: 0,
    delay: big ? 650 : 480,
    duration: 700,
    ease: 'Cubic.easeIn',
    onComplete: () => label.destroy()
  });
  return label;
}

// Plovoucí karta s informacemi (jednotka, schopnost) – panel nové sady, barevná linka pod
// nadpisem podle druhu (accent).
export class Tooltip {
  constructor(scene) {
    this.scene = scene;
    this.container = scene.add.container(0, 0).setDepth(9500).setVisible(false);
    this.panel = null;
    this.rule = scene.add.graphics();
    this.title = uiText(scene, 22, 16, '', { size: 20, bold: true, color: UI_COLORS.title });
    this.body = uiText(scene, 22, 52, '', { size: 17, color: UI_COLORS.text, wrap: 320, lineSpacing: 4 });
    this.container.add([this.rule, this.title, this.body]);
  }

  layout(title, lines, accent) {
    this.title.setText(title);
    this.body.setText(lines.join('\n'));
    const w = Math.max(this.title.width, this.body.width) + 44;
    const h = 52 + this.body.height + 22;
    this.panel?.destroy();
    this.panel = kitPanel(this.scene, 0, 0, w, h, { scale: 0.4, accent });
    this.container.addAt(this.panel, 0);
    this.rule.clear();
    drawRule(this.rule, 18, 44, w - 36, accent && accent !== UI_COLORS.panelEdge ? accent : LOOK.gold, 0.85);
    return { w, h };
  }

  // Nad bodem (x = střed, y = horní okraj prvku).
  show(x, y, title, lines, accent = UI_COLORS.panelEdge) {
    const { w, h } = this.layout(title, lines, accent);
    const px = Math.min(Math.max(12, x - w / 2), 1920 - w - 12);
    const py = Math.max(12, y - h - 12);
    this.container.setPosition(px, py).setVisible(true);
  }

  // Vedle prvku (vpravo od něj, jinak vlevo) – nezakryje sousední tlačítka v nabídce.
  showBeside(left, top, right, title, lines, accent = UI_COLORS.panelEdge) {
    const { w, h } = this.layout(title, lines, accent);
    const px = right + 12 + w <= 1908 ? right + 12 : Math.max(12, left - w - 12);
    const py = Math.min(Math.max(12, top), 1080 - h - 12);
    this.container.setPosition(px, py).setVisible(true);
  }

  hide() {
    this.container.setVisible(false);
  }
}

// ---------------------------------------------------------------- efekty

// Měkká jiskra pro částice efektů (vytvoří se jednou).
export function ensureSparkTexture(scene) {
  if (scene.textures.exists('battle-spark')) return 'battle-spark';
  const g = scene.make.graphics({ add: false });
  for (let i = 8; i > 0; i--) g.fillStyle(0xffffff, 0.06 + (8 - i) * 0.03).fillCircle(16, 16, i * 2);
  g.fillStyle(0xffffff, 1).fillCircle(16, 16, 3);
  g.generateTexture('battle-spark', 32, 32);
  g.destroy();
  return 'battle-spark';
}

// Výbuch jisker do stran (zásah, kouzlo). Emitor se po doběhnutí sám zničí.
export function sparkBurst(scene, x, y, color, { count = 14, speed = 220, scale = 0.7, life = 520, depth = 5000, gravity = 160 } = {}) {
  const key = ensureSparkTexture(scene);
  const emitter = scene.add.particles(x, y, key, {
    speed: { min: speed * 0.35, max: speed },
    angle: { min: 0, max: 360 },
    scale: { start: scale, end: 0 },
    alpha: { start: 1, end: 0 },
    lifespan: { min: life * 0.6, max: life },
    gravityY: gravity,
    tint: [color, 0xffffff, color],
    blendMode: 'ADD',
    emitting: false
  }).setDepth(depth);
  emitter.explode(count);
  scene.time.delayedCall(life + 80, () => emitter.destroy());
  return emitter;
}

// Šmouha za letící střelou kouzla (vrací emitor; zničit po dopadu přes stopTrail).
export function sparkTrail(scene, follow, color, depth = 5000) {
  const key = ensureSparkTexture(scene);
  return scene.add.particles(0, 0, key, {
    follow,
    speed: { min: 6, max: 40 },
    scale: { start: 0.65, end: 0 },
    alpha: { start: 0.9, end: 0 },
    lifespan: 340,
    frequency: 16,
    tint: [color, 0xffffff],
    blendMode: 'ADD'
  }).setDepth(depth - 1);
}

export function stopTrail(scene, emitter) {
  if (!emitter) return;
  emitter.stop();
  scene.time.delayedCall(380, () => emitter.destroy());
}

// Seknutí přes cíl (útok zblízka): světlý oblouk, který rychle zmizí.
export function slashArc(scene, x, y, color = 0xffffff, size = 70, flip = false) {
  const g = scene.add.graphics().setDepth(5000).setBlendMode(Phaser.BlendModes.ADD);
  const start = flip ? Phaser.Math.DegToRad(200) : Phaser.Math.DegToRad(-20);
  const end = flip ? Phaser.Math.DegToRad(320) : Phaser.Math.DegToRad(100);
  g.lineStyle(10, color, 0.35).beginPath().arc(0, 0, size, start, end, false).strokePath();
  g.lineStyle(4, 0xffffff, 0.95).beginPath().arc(0, 0, size, start, end, false).strokePath();
  g.setPosition(x, y).setRotation(flip ? 0.3 : -0.3).setScale(0.6);
  scene.tweens.add({ targets: g, scale: 1.15, alpha: 0, duration: 260, ease: 'Cubic.easeOut', onComplete: () => g.destroy() });
}

// Magický kruh (pod sesílajícím / pod cílem kouzla): dva otáčející se prstence s runami.
export function magicCircle(scene, x, y, color, radius = 60, duration = 700, depth = 5000) {
  const g = scene.add.graphics().setDepth(depth).setBlendMode(Phaser.BlendModes.ADD);
  g.lineStyle(3, color, 0.9).strokeCircle(0, 0, radius);
  g.lineStyle(1.5, color, 0.7).strokeCircle(0, 0, radius * 0.78);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.fillStyle(color, 0.9).fillCircle(Math.cos(a) * radius * 0.89, Math.sin(a) * radius * 0.89, 3);
  }
  const star = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    star.push({ x: Math.cos(a) * radius * 0.74, y: Math.sin(a) * radius * 0.74 });
  }
  g.lineStyle(1.5, 0xffffff, 0.55);
  for (let i = 0; i < 6; i++) g.lineBetween(star[i].x, star[i].y, star[(i + 2) % 6].x, star[(i + 2) % 6].y);
  // Kruh leží na zemi: otáčí se uvnitř kontejneru, který ho stlačí do elipsy (perspektiva).
  const ground = scene.add.container(x, y, [g]).setDepth(depth).setScale(0.3, 0.12).setAlpha(0);
  scene.tweens.add({ targets: ground, scaleX: 1, scaleY: 0.4, alpha: 1, duration: 180, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: g, rotation: Math.PI * 0.6, duration });
  scene.tweens.add({ targets: ground, alpha: 0, delay: duration - 220, duration: 220, onComplete: () => ground.destroy() });
  return ground;
}
