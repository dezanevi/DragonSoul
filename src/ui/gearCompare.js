// Porovnání předmětu (v obchodě / ve výrobě) s tím, co má hrdina vybavené ve stejném slotu.
// Zobrazí se při držení Shiftu: panel s oběma předměty a rozdílem bonusů (zelená +, červená −).
import { getItem } from '../data/items.js';
import { GEAR_STAT_LABELS, ELEMENT_NAMES } from '../data/smithing.js';
import { HERO_STAT_LABELS } from '../data/heroStatLabels.js';
import { RARITY } from '../data/fishing.js';
import { cardText } from './fantasyCard.js';
import { tr } from '../i18n/lang.js';

export const COMPARE_HINT = 'Shift = porovnat s vybaveným';

const SLOT_NAMES = { weapon: 'Zbraň', shield: 'Štít', ring: 'Prsten', amulet: 'Amulet', helmet: 'Přilba', armor: 'Zbroj', legs: 'Holenice', boots: 'Boty' };
// Doplňky bez výbavových bonusů mají jen „effect“ (ploché body).
const EFFECT_LABELS = {
  physicalAttack: 'Fyzický útok', magicAttack: 'Magický útok', defense: 'Obrana', magicResistance: 'Magická odolnost',
  speed: 'Rychlost', intellect: 'Intelekt', spellPower: 'Spell Power', maxMana: 'Max. mana', luck: 'Štěstí', charisma: 'Charisma'
};

// Má předmět slot výbavy (dá se s něčím porovnat)?
export const canCompare = (itemId) => Boolean(getItem(itemId)?.slot && SLOT_NAMES[getItem(itemId).slot]);

// Bonusy předmětu jako { klíč: { label, value, unit } }.
function itemStats(item) {
  const out = {};
  if (!item) return out;
  const gear = item.gear;
  if (gear) {
    for (const [k, v] of Object.entries(gear.bonus ?? {})) {
      out[`b:${k}`] = HERO_STAT_LABELS[k] ? { label: HERO_STAT_LABELS[k], value: v, unit: '' } : { label: GEAR_STAT_LABELS[k] ?? k, value: v, unit: ' %' };
    }
    for (const [el, v] of Object.entries(gear.resist ?? {})) out[`r:${el}`] = { label: tr('Odolnost: {el}', { el: tr(ELEMENT_NAMES[el] ?? el) }), value: v, unit: ' %' };
    for (const [el, v] of Object.entries(gear.elementDamage ?? {})) out[`e:${el}`] = { label: tr('Útoky – {el}', { el: tr(ELEMENT_NAMES[el] ?? el) }), value: v, unit: ' %' };
  } else {
    for (const [k, v] of Object.entries(item.effect ?? {})) out[`f:${k}`] = { label: EFFECT_LABELS[k] ?? k, value: v, unit: '' };
  }
  return out;
}

const fmt = (v) => `${v > 0 ? '+' : ''}${Math.round(v * 10) / 10}`;

// Panel porovnání (kontejner s výškou panelH) nebo null, když předmět nemá slot.
export function buildComparePanel(scene, state, itemId, x = 0, y = 0, width = 420) {
  const item = getItem(itemId);
  if (!canCompare(itemId)) return null;
  const equippedId = state?.equipment?.[item.slot]?.id;
  const equipped = getItem(equippedId);
  const panel = scene.add.container(x, y).setDepth(9450);
  const parts = [];
  let ty = 12;
  const line = (text, opts, dx = 16) => {
    const t = cardText(scene, dx, ty, text, { wrap: width - dx - 16, ...opts });
    parts.push(t);
    return t;
  };
  const head = line(tr('Porovnání – {slot}', { slot: tr(SLOT_NAMES[item.slot]) }), { size: 20, bold: true, color: '#ffe7ae' });
  ty += head.height + 6;
  const now = line(tr('Vybaveno: {name}', { name: equipped ? tr(equipped.name) : tr('nic') }), { size: 17, color: equipped ? (RARITY[equipped.rarity]?.color ?? '#dbe6f3') : '#8f9aa6' });
  ty += now.height + 4;
  const next = line(tr('Nový: {name}', { name: tr(item.name) }), { size: 17, color: RARITY[item.rarity]?.color ?? '#dbe6f3' });
  ty += next.height + 8;

  const a = itemStats(item);
  const b = itemStats(equipped);
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  if (!keys.length) {
    const t = line(tr('Žádné bonusy k porovnání.'), { size: 17, color: '#8f9aa6' });
    ty += t.height + 4;
  }
  for (const key of keys) {
    const s = a[key] ?? b[key];
    const nv = a[key]?.value ?? 0;
    const ov = b[key]?.value ?? 0;
    const diff = nv - ov;
    const label = cardText(scene, 16, ty, tr(s.label), { size: 17, color: '#dbe6f3', wrap: width - 200 });
    const vals = cardText(scene, width - 96, ty, `${fmt(ov)} → ${fmt(nv)}`, { size: 17, color: '#cfe2f5', originX: 1 });
    const d = cardText(scene, width - 16, ty, diff ? `${fmt(diff)}${s.unit}` : '=', { size: 17, bold: true, color: diff > 0 ? '#7fe08a' : diff < 0 ? '#ff8a7a' : '#8f9aa6', originX: 1 });
    parts.push(label, vals, d);
    ty += Math.max(label.height, 22) + 4;
  }
  const h = ty + 10;
  const g = scene.add.graphics();
  g.fillStyle(0x08111d, 0.97).fillRoundedRect(0, 0, width, h, 10).lineStyle(2, 0x7cc4ff, 0.9).strokeRoundedRect(0, 0, width, h, 10);
  panel.add([g, ...parts]);
  panel.panelH = h;
  panel.panelW = width;
  return panel;
}

// Sleduje Shift ve scéně: onChange(true/false) při stisku a puštění (jednou na scénu).
export function watchShift(scene, onChange) {
  const kb = scene.input.keyboard;
  if (!kb) return;
  const down = () => onChange(true);
  const up = () => onChange(false);
  kb.on('keydown-SHIFT', down);
  kb.on('keyup-SHIFT', up);
  // Při ztrátě okna by keyup nedorazil – panel schovat.
  const blur = () => onChange(false);
  window.addEventListener('blur', blur);
  scene.events.once('shutdown', () => { kb.off('keydown-SHIFT', down); kb.off('keyup-SHIFT', up); window.removeEventListener('blur', blur); });
}
