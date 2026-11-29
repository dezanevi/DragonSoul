import { getLang, setLang, tr } from '../i18n/lang.js';
import { buildNewUi } from './newUiKit.js';

// Malé vlajky pro volbu jazyka (čeština / angličtina) – kreslené do plátna, bez obrázků.
// Zvolený jazyk má zlatý rámeček, druhý je ztlumený. Výška 54 px (čitelná klikací plocha).
const W = 81;
const H = 54;

function drawCzech(ctx) {
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H / 2);
  ctx.fillStyle = '#d7141a'; ctx.fillRect(0, H / 2, W, H / 2);
  ctx.fillStyle = '#11457e';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W / 2, H / 2); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
}

function drawUk(ctx) {
  ctx.fillStyle = '#012169'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  ctx.lineCap = 'butt';
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = H * 0.2;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, H); ctx.moveTo(W, 0); ctx.lineTo(0, H); ctx.stroke();
  ctx.strokeStyle = '#c8102e'; ctx.lineWidth = H * 0.07;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, H); ctx.moveTo(W, 0); ctx.lineTo(0, H); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(W / 2 - H * 0.17, 0, H * 0.34, H); ctx.fillRect(0, H / 2 - H * 0.17, W, H * 0.34);
  ctx.fillStyle = '#c8102e';
  ctx.fillRect(W / 2 - H * 0.1, 0, H * 0.2, H); ctx.fillRect(0, H / 2 - H * 0.1, W, H * 0.2);
  ctx.restore();
}

function flagTexture(scene, lang) {
  const key = `flag-${lang}`;
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, W, H);
  const ctx = tex.getContext();
  if (lang === 'cs') drawCzech(ctx); else drawUk(ctx);
  tex.refresh();
  return key;
}

// Vlajky v levém dolním rohu obrazovky; klik přepne jazyk, sestaví znovu podklady karet
// (texty v obrázcích) a znovu spustí scénu, aby se všechny texty vykreslily v novém jazyce.
export function createLanguageFlags(scene, { x = 40, bottom = 1040, depth = 20 } = {}) {
  const current = getLang();
  const objects = [];
  [['cs', 'Čeština'], ['en', 'Angličtina']].forEach(([lang, label], i) => {
    const fx = x + i * (W + 14);
    const fy = bottom - H;
    const active = lang === current;
    const img = scene.add.image(fx, fy, flagTexture(scene, lang)).setOrigin(0).setDepth(depth).setAlpha(active ? 1 : 0.6);
    const frame = scene.add.graphics().setDepth(depth + 1);
    const draw = (hover) => {
      frame.clear();
      frame.lineStyle(active ? 4 : 2, active ? 0xffd76a : hover ? 0xffe7ae : 0x0a0603, active || hover ? 1 : 0.8);
      frame.strokeRect(fx - 2, fy - 2, W + 4, H + 4);
    };
    draw(false);
    img.setInteractive({ useHandCursor: !active });
    img.on('pointerover', () => { draw(true); img.setAlpha(1); });
    img.on('pointerout', () => { draw(false); img.setAlpha(active ? 1 : 0.6); });
    img.on('pointerdown', () => {
      if (active) return;
      setLang(lang);
      buildNewUi(scene); // podklady karet s texty v novém jazyce
      scene.scene.restart(scene.sys.settings.data);
    });
    img.setName(tr(label));
    objects.push(img, frame);
  });
  return objects;
}
