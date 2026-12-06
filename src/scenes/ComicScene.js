import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { COMICS } from '../data/comics.js';
import { CARD_FONT, cardText, cardButton } from '../ui/fantasyCard.js';
import { tr } from '../i18n/lang.js';

// Komiksová cutscéna: stránka komiksu (obrázek z dokumentu Příběh), panely se odkrývají postupně
// a v každém naskakují bubliny jedna po druhé. Klik / mezerník / Enter / E = další bublina, Esc
// nebo tlačítko Přeskočit = konec. Bez kliknutí se po chvíli posune samo.
//
// Spuštění: playComic(scene, id, onDone) – volající scéna se pozastaví a po konci zase rozběhne.

export function playComic(scene, comicId, onDone) {
  if (!COMICS[comicId]) { onDone?.(); return; }
  scene.scene.pause();
  scene.scene.launch('Comic', { comicId, returnScene: scene.scene.key, onDone });
  scene.scene.bringToTop('Comic');
}

const PAGE_TOP = 34;
const PAGE_MAX_W = GAME_WIDTH - 120;
const PAGE_MAX_H = GAME_HEIGHT - 150;
const INK = 0x14100a;
const AUTO_BASE = 2600; // ms do automatického posunu (+ podle délky textu)
const AUTO_PER_CHAR = 45;

export default class ComicScene extends Phaser.Scene {
  constructor() {
    super('Comic');
  }

  create(data) {
    this.comic = COMICS[data.comicId];
    this.returnScene = data.returnScene;
    this.onDone = data.onDone;
    this.closing = false;
    this.ended = false; // instance scény se znovu používá – druhý komiks za hru musí začít od začátku
    // Vyskakovací okna XP (SkillToast) se přes komiks nekreslí.
    this.scene.setVisible(false, 'SkillToast');
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x020203, 0.96).setOrigin(0).setInteractive();
    const key = `comic-${data.comicId}`;
    if (this.textures.exists(key)) this.build(key);
    else {
      this.load.image(key, this.comic.image);
      this.load.once('complete', () => this.build(key));
      this.load.start();
    }
  }

  build(key) {
    const [srcW, srcH] = this.comic.size;
    const s = Math.min(PAGE_MAX_W / srcW, PAGE_MAX_H / srcH);
    this.pageScale = s;
    this.pageX = (GAME_WIDTH - srcW * s) / 2;
    this.pageY = PAGE_TOP;
    this.add.image(this.pageX, this.pageY, key).setOrigin(0).setDisplaySize(srcW * s, srcH * s);
    // Zakryté panely (černě), odkryté a už přečtené mírně ztlumené.
    this.covers = this.comic.panels.map((panel) => {
      const r = this.panelRect(panel);
      return this.add.rectangle(r.x - 1, r.y - 1, r.w + 2, r.h + 2, 0x020203, 1).setOrigin(0);
    });
    // Kroky: odkrytí panelu, pak jeho bubliny jedna po druhé.
    this.steps = [];
    this.comic.panels.forEach((panel, index) => {
      if (!panel.bubbles?.length) this.steps.push({ panel: index, bubble: null });
      panel.bubbles?.forEach((bubble, b) => this.steps.push({ panel: index, bubble, first: b === 0 }));
    });
    this.stepIndex = -1;

    this.hint = cardText(this, GAME_WIDTH / 2, GAME_HEIGHT - 52, 'Klikni nebo stiskni mezerník – další bublina', {
      size: 22, color: '#e8dcc0', originX: 0.5, originY: 0.5, strokeThickness: 4
    });
    this.skipButton = cardButton(this, null, GAME_WIDTH - 300, GAME_HEIGHT - 86, 250, 60, 'Přeskočit (Esc)', () => this.finish(), { size: 22 });

    this.input.on('pointerdown', (pointer, over) => {
      if (over?.some((obj) => obj !== this.children.list[0])) return; // klik na tlačítko
      this.advance();
    });
    this.input.keyboard.on('keydown', (event) => {
      if (event.code === 'Escape') this.finish();
      else if (['Space', 'Enter', 'NumpadEnter', 'KeyE'].includes(event.code)) this.advance();
    });
    this.advance();
  }

  panelRect(panel) {
    const [x, y, w, h] = panel.rect;
    const s = this.pageScale;
    return { x: this.pageX + x * s, y: this.pageY + y * s, w: w * s, h: h * s };
  }

  advance() {
    if (this.closing) return;
    this.autoTimer?.remove();
    if (this.stepIndex >= this.steps.length - 1) {
      if (this.ended) this.finish();
      else this.showEnd();
      return;
    }
    this.stepIndex += 1;
    const step = this.steps[this.stepIndex];
    const newPanel = step.bubble === null || step.first;
    let delay = 0;
    if (newPanel) {
      // Předchozí panely ztlumit, nový odkrýt.
      this.covers.forEach((cover, i) => {
        if (i < step.panel) this.tweens.add({ targets: cover, alpha: 0.42, duration: 300 });
      });
      this.tweens.add({ targets: this.covers[step.panel], alpha: 0, duration: 450, ease: 'Sine.easeOut' });
      delay = 380;
    }
    const text = step.bubble ? tr(step.bubble.text) : '';
    if (step.bubble) this.time.delayedCall(delay, () => this.drawBubble(this.comic.panels[step.panel], step.bubble, text));
    this.autoTimer = this.time.delayedCall(delay + AUTO_BASE + text.length * AUTO_PER_CHAR, () => this.advance());
  }

  // Konec: všechny panely naplno, tlačítko Pokračovat.
  showEnd() {
    this.ended = true;
    this.covers.forEach((cover) => this.tweens.add({ targets: cover, alpha: 0, duration: 400 }));
    this.hint.setText('Klikni nebo stiskni mezerník – pokračovat');
    this.skipButton?.setLabel?.('Pokračovat');
  }

  drawBubble(panel, bubble, text) {
    const r = this.panelRect(panel);
    const wrap = Phaser.Math.Clamp(r.w * 0.5, 190, 380);
    const label = this.add.text(0, 0, text, {
      fontFamily: CARD_FONT, fontSize: '24px', fontStyle: bubble.kind === 'think' ? 'italic' : 'bold',
      color: '#1b130a', align: 'center', wordWrap: { width: wrap }, lineSpacing: 2
    }).setOrigin(0.5).setResolution(2);
    const padX = bubble.kind === 'think' ? 30 : 22;
    const padY = bubble.kind === 'think' ? 20 : 14;
    const hw = label.width / 2 + padX;
    const hh = label.height / 2 + padY;
    // Bublina celá uvnitř panelu.
    const cx = Phaser.Math.Clamp(r.x + bubble.at[0] * r.w, r.x + hw + 6, r.x + r.w - hw - 6);
    const cy = Phaser.Math.Clamp(r.y + bubble.at[1] * r.h, r.y + hh + 6, r.y + r.h - hh - 6);
    const tx = r.x + bubble.tail[0] * r.w - cx;
    const ty = r.y + bubble.tail[1] * r.h - cy;

    const g = this.add.graphics();
    const fill = bubble.kind === 'roar' ? 0xfff0c2 : 0xfffdf6;
    const line = bubble.kind === 'roar' ? 0x6a3a06 : INK;
    if (bubble.kind === 'think') this.drawThink(g, hw, hh, tx, ty, fill, line);
    else this.drawSpeech(g, hw, hh, tx, ty, fill, line, bubble.kind === 'roar');
    const box = this.add.container(cx, cy, [g, label]).setScale(0.2).setAlpha(0);
    this.tweens.add({ targets: box, scale: 1, alpha: 1, duration: 240, ease: 'Back.easeOut' });
  }

  // Řeč: zaoblený obdélník (drak: zubatý okraj) a ostrý ocásek k mluvčímu.
  drawSpeech(g, hw, hh, tx, ty, fill, line, jagged) {
    const len = Math.hypot(tx, ty) || 1;
    const dx = tx / len, dy = ty / len;
    // Začátek ocásku na okraji bubliny (průsečík směru s obdélníkem), špička až k mluvčímu.
    // Zubatá (dračí) bublina je elipsa – okraj z elipsy.
    const edge = jagged
      ? 0.9 / Math.hypot(dx / (hw + 10), dy / (hh + 8))
      : Math.min(Math.abs(hw / (dx || 1e-6)), Math.abs(hh / (dy || 1e-6))) * 0.82;
    const reach = Math.max(edge + 26, Math.min(len, edge + 150));
    const bx = dx * edge, by = dy * edge;
    const px = -dy * 15, py = dx * 15;
    const tip = { x: dx * reach, y: dy * reach };
    g.lineStyle(3, line, 1);
    const drawTail = () => {
      g.fillStyle(fill, 1).fillTriangle(bx + px, by + py, bx - px, by - py, tip.x, tip.y);
      g.lineBetween(bx + px, by + py, tip.x, tip.y).lineBetween(bx - px, by - py, tip.x, tip.y);
    };
    if (jagged) {
      // Dračí bublina: ocásek pod tělem – zubatý okraj ho překryje, čára nevede přes text.
      drawTail();
      const points = [];
      const spikes = 22;
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const k = i % 2 ? 1.16 : 1;
        points.push(new Phaser.Math.Vector2(Math.cos(a) * (hw + 10) * k, Math.sin(a) * (hh + 8) * k));
      }
      g.fillStyle(fill, 1).fillPoints(points, true).strokePoints(points, true, true);
    } else {
      g.fillStyle(fill, 1).fillRoundedRect(-hw, -hh, hw * 2, hh * 2, Math.min(22, hh)).strokeRoundedRect(-hw, -hh, hw * 2, hh * 2, Math.min(22, hh));
      drawTail();
    }
  }

  // Myšlenka: oblá bublina a tři zmenšující se kolečka směrem k postavě.
  drawThink(g, hw, hh, tx, ty, fill, line) {
    const len = Math.hypot(tx, ty) || 1;
    const dx = tx / len, dy = ty / len;
    const edge = Math.min(Math.abs(hw / (dx || 1e-6)), Math.abs(hh / (dy || 1e-6)));
    const reach = Math.min(len, edge + 120);
    g.lineStyle(3, line, 1).fillStyle(fill, 1);
    g.fillRoundedRect(-hw, -hh, hw * 2, hh * 2, hh).strokeRoundedRect(-hw, -hh, hw * 2, hh * 2, hh);
    [[0.28, 11], [0.6, 8], [0.92, 5]].forEach(([t, radius]) => {
      const d = edge + 6 + (reach - edge - 6) * t;
      g.fillCircle(dx * d, dy * d, radius).strokeCircle(dx * d, dy * d, radius);
    });
  }

  finish() {
    if (this.closing) return;
    this.closing = true;
    this.autoTimer?.remove();
    this.cameras.main.fadeOut(260, 2, 2, 3);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const back = this.scene.get(this.returnScene);
      this.scene.setVisible(true, 'SkillToast');
      this.scene.stop();
      if (back) this.scene.resume(this.returnScene);
      this.onDone?.();
    });
  }
}
