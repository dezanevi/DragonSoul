import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { cardText, cardButton, nineImage } from './fantasyCard.js';
import { goldText } from './goldText.js';
import { getSkill, getSkillChoiceIds, RESPEC_COST, RESPEC_LEVELS, milestoneSkillId, skillOrigin, restoreCost, skillHealAmount } from '../systems/MonsterSkillSystem.js';
import { elementName } from '../systems/ElementSystem.js';
import { tr } from '../i18n/lang.js';

// Okno výběru schopnosti druhu (1 ze 4) – karta Parta (nová schopnost) a strážný na radnici
// (přeučení za zlato). Pořadí voleb odpovídá generátoru (tools/gen-species-skills.cjs).
const ROLES = ['Schopnost druhu', 'Útok elementu', 'Technika', 'Podpora'];
const CATEGORY = { physical: 'Fyzický útok', magical: 'Magický útok', healing: 'Léčení', buff: 'Posílení' };

// Odhad účinku mimo souboj (bez cíle): útok = síla + ½ Útoku / Magické síly × zásahy.
export function skillEffectText(monster, skill) {
  if (!skill) return '';
  if (skill.category === 'healing') return tr('léčí {v} HP', { v: tr(skillHealAmount(skill, monster?.stats?.aether)) });
  if (skill.category === 'buff') {
    const amount = Number(skill.effect?.amount) || 0;
    return amount ? tr('posílení +{v} na {d} tahy', { v: tr(amount), d: tr(Math.max(1, Math.floor(Number(skill.effect?.duration) || 1))) }) : tr('posílení');
  }
  const stat = skill.category === 'magical' ? monster?.stats?.aether : monster?.stats?.force;
  const hits = Math.max(1, Math.floor(Number(skill.hits) || 1));
  return tr('≈{v} poškození', { v: tr(Math.max(1, Math.floor((Number(skill.power) || 0) + (Number(stat) || 1) * 0.5)) * hits) });
}

// Společný podklad okna: ztmavení, panel, titulek, Esc / Zavřít. Vrací { layer, x, y, w, h, close }.
function modalFrame(scene, { w, h, title, subtitle, onClose, depth = 9500 }) {
  const x = Math.round((GAME_WIDTH - w) / 2);
  const y = Math.round((GAME_HEIGHT - h) / 2);
  const layer = scene.add.container(0, 0).setDepth(depth);
  const shade = scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x02060a, 0.62).setOrigin(0).setInteractive();
  const panel = nineImage(scene, 'nu-panel', x, y, w, h);
  if (panel) layer.add([shade, panel]);
  else {
    const g = scene.add.graphics();
    g.fillStyle(0x0d1d33, 0.98).fillRoundedRect(x, y, w, h, 18).lineStyle(4, 0xd6a23a, 1).strokeRoundedRect(x, y, w, h, 18);
    layer.add([shade, g]);
  }
  layer.add(cardText(scene, x + w / 2, y + 30, title, { size: 30, bold: true, color: '#ffe7ae', originX: 0.5, wrap: w - 80 }).setOrigin(0.5, 0));
  if (subtitle) layer.add(cardText(scene, x + w / 2, y + 76, subtitle, { size: 20, color: '#cfe2f5', wrap: w - 120, align: 'center' }).setOrigin(0.5, 0));
  let closed = false;
  // Esc v potvrzení platby (nad oknem) zavře jen potvrzení.
  const onKey = (event) => { if (event.key === 'Escape' && !scene.spendConfirmOpen) { event.preventDefault?.(); event.stopPropagation?.(); close(); } };
  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    layer.destroy();
    onClose?.();
  };
  window.addEventListener('keydown', onKey, true);
  scene.events.once('shutdown', () => window.removeEventListener('keydown', onKey, true));
  for (const o of cardButton(scene, null, x + w / 2 - 130, y + h - 82, 260, 58, 'Zavřít (Esc)', close, { size: 20, danger: true }).objects) layer.add(o);
  return { layer, x, y, w, h, close };
}

// Karty schopností vedle sebe (1–4) s tlačítkem. labels[i] = popisek nad názvem (role / úroveň).
// current = označená a nevybratelná schopnost. onPick(skillId, close).
export function openSkillPick(scene, { monster, ids, labels = [], current = null, title, subtitle, pickLabel = 'Vybrat', onPick, onClose }) {
  const modal = modalFrame(scene, { w: 1560, h: 580, onClose, title, subtitle });
  const { layer, x, y, w } = modal;
  const gap = 24;
  const cw = Math.floor((w - gap * 5) / 4);
  const ch = 350;
  const top = y + 126;
  const left = x + Math.round((w - (ids.length * cw + (ids.length - 1) * gap)) / 2);
  ids.forEach((id, i) => {
    const skill = getSkill(id);
    if (!skill) return;
    const cx = left + i * (cw + gap);
    const isCurrent = id === current;
    const g = scene.add.graphics();
    g.fillStyle(0x0b1a2e, 0.96).fillRoundedRect(cx, top, cw, ch, 14)
      .lineStyle(isCurrent ? 4 : 2, isCurrent ? 0xffd76a : 0x6f8fb3, 1).strokeRoundedRect(cx, top, cw, ch, 14);
    layer.add(g);
    let ty = top + 16;
    const put = (text, options) => {
      const t = cardText(scene, cx + 18, ty, text, { wrap: cw - 36, ...options });
      layer.add(t);
      ty += t.height + 8;
      return t;
    };
    if (labels[i]) put(labels[i], { size: 17, color: '#9fc4e6' });
    put(skill.name, { size: 24, bold: true, color: '#ffe7ae' });
    put(`${tr(CATEGORY[skill.category] ?? skill.category)} · ${tr(elementName(skill.element))}${skill.range ? ` · ${tr('dosah {v}', { v: skill.range })}` : ''}`, { size: 17, color: '#cfe2f5' });
    put(skillEffectText(monster, skill), { size: 20, bold: true, color: '#9fe3a0' });
    put(skill.description ?? '', { size: 17, color: '#e8eef5' });
    const button = cardButton(scene, null, cx + 18, top + ch - 74, cw - 36, 58, isCurrent ? 'Současná volba' : pickLabel,
      () => onPick?.(id, modal.close), { size: 20, disabled: isCurrent });
    for (const o of button.objects) layer.add(o);
  });
  return modal;
}

// Výběr 1 ze 4 na milníku level. respec = přeučení u strážného (současná schopnost je označená).
export function openSkillChoice(scene, { monster, level, respec = false, onPick, onClose }) {
  return openSkillPick(scene, {
    monster, ids: getSkillChoiceIds(monster.speciesId, level), labels: ROLES, onPick, onClose,
    current: respec ? milestoneSkillId(monster, level) : null,
    pickLabel: respec ? 'Přeučit' : 'Vybrat',
    title: tr(respec ? 'Přeučit schopnost – {name}, úroveň {level}' : 'Nová schopnost – {name}, úroveň {level}', { name: tr(monster.name), level }),
    subtitle: respec
      ? tr('Přeučení stojí {gold}. Vybraná schopnost nahradí současnou schopnost této úrovně.', { gold: goldText(RESPEC_COST[level] ?? 0) })
      : 'Vyber 1 ze 4 schopností. Volbu jde později změnit u strážného na radnici v Greenvale.'
  });
}

// Seznam tlačítek (nejvýš 8 na stranu, šipky). rows: [{ label, run }] – run(close).
export function openListModal(scene, { title, subtitle, empty, rows, onClose, w = 1100 }) {
  const per = 8;
  let page = 0;
  let modal = null;
  const draw = () => {
    const shown = rows.slice(page * per, (page + 1) * per);
    const pages = Math.max(1, Math.ceil(rows.length / per));
    const h = 220 + Math.max(1, shown.length) * 66 + (pages > 1 ? 70 : 0);
    modal = modalFrame(scene, { w, h, onClose: () => { if (!modal?.switching) onClose?.(); }, title, subtitle: rows.length ? subtitle : empty });
    const { layer, x, y } = modal;
    shown.forEach((row, i) => {
      const button = cardButton(scene, null, x + 50, y + 130 + i * 66, w - 100, 58, row.label, () => row.run(modal.close), { size: 20, disabled: row.disabled });
      for (const o of button.objects) layer.add(o);
    });
    if (pages > 1) {
      const py = y + 130 + shown.length * 66 + 6;
      const flip = (step) => () => { modal.switching = true; modal.close(); page = (page + step + pages) % pages; draw(); };
      for (const o of cardButton(scene, null, x + w / 2 - 250, py, 160, 56, '◀', flip(-1), { size: 22 }).objects) layer.add(o);
      layer.add(cardText(scene, x + w / 2, py + 28, `${page + 1} / ${pages}`, { size: 20, color: '#cfe2f5', originX: 0.5, originY: 0.5 }));
      for (const o of cardButton(scene, null, x + w / 2 + 90, py, 160, 56, '▶', flip(1), { size: 22 }).objects) layer.add(o);
    }
  };
  draw();
  return { close: () => modal?.close() };
}

// Kterou schopnost zapomenout (místo pro novou): běžné schopnosti, Bond ne. onPick(skillId, close).
export function openForgetPicker(scene, { monster, newSkill, onPick, onClose }) {
  const rows = (monster.skills ?? []).map((id) => getSkill(id)).filter((s) => s && !s.bondOnly).map((skill) => {
    const origin = skillOrigin(monster, skill.id);
    const note = origin?.source === 'book' ? tr('z knihy – ztratí se') : tr('úroveň {level} – strážný ji vrátí za {gold}', { level: origin?.level ?? 1, gold: goldText(restoreCost(origin?.level ?? 1)) });
    return { label: `${tr(skill.name)} (${note})`, run: (close) => onPick?.(skill.id, close) };
  });
  return openListModal(scene, {
    title: tr('{name} má plno schopností', { name: tr(monster.name) }),
    subtitle: tr('Kterou schopnost zapomene, aby se naučilo {skill}?', { skill: tr(newSkill?.name ?? '') }),
    rows, onClose
  });
}

const ownedMonsters = (state) => [...(state.party ?? []), ...(state.monsterStorage ?? [])];

// Přeučení u strážného: jen monstrum z aktivní party (úroveň 10+), ne z úschovny → milník 10/20/40/80 → okno 1 ze 4.
// onPick(monster, level, skillId, close).
export function openRespecPicker(scene, { state, onPick, onClose }) {
  const rows = (state.party ?? []).filter((m) => (Number(m.level) || 1) >= 10).map((monster) => ({
    label: tr('{name} (úr. {level})', { name: tr(monster.name), level: monster.level }),
    run: (close) => {
      close();
      const levels = RESPEC_LEVELS.filter((l) => (Number(monster.level) || 1) >= l && getSkillChoiceIds(monster.speciesId, l).length);
      openListModal(scene, {
        title: tr('Přeučit – {name}', { name: tr(monster.name) }),
        subtitle: 'Vyber úroveň, jejíž schopnost chceš změnit.',
        rows: levels.map((level) => ({
          label: tr('Úroveň {level}: {skill} · {gold}', { level, skill: tr(getSkill(milestoneSkillId(monster, level))?.name ?? '—'), gold: goldText(RESPEC_COST[level] ?? 0) }),
          run: (close2) => {
            close2();
            openSkillChoice(scene, { monster, level, respec: true, onPick: (skillId, close3) => onPick?.(monster, level, skillId, close3) });
          }
        }))
      });
    }
  }));
  return openListModal(scene, {
    title: 'Přeučit schopnost monstra',
    subtitle: 'Vyber monstrum z aktivní party. Přeučit jde schopnost úrovně 10, 20, 40 a 80 (50 / 100 / 200 / 400 zlata).',
    empty: 'Žádné monstrum v aktivní partě zatím nemá úroveň 10. Monstra z úschovny přeučit nejde.',
    rows, onClose, w: 1280
  });
}

// Vrácení zapomenuté schopnosti (strážný, polovina ceny milníku). onPick(monster, record, close).
export function openRestorePicker(scene, { state, onPick, onClose }) {
  const rows = [];
  for (const monster of ownedMonsters(state)) {
    for (const record of monster.forgottenSkills ?? []) {
      rows.push({
        label: tr('{name}: {skill} (úroveň {level}) · {gold}', { name: tr(monster.name), skill: tr(getSkill(record.id)?.name ?? record.id), level: record.level, gold: goldText(restoreCost(record.level)) }),
        run: (close) => onPick?.(monster, record, close)
      });
    }
  }
  return openListModal(scene, {
    title: 'Vrátit zapomenutou schopnost',
    subtitle: 'Schopnost z tabulky nebo výběru se vrátí za polovinu ceny přeučení. Místo uvolní schopnost z knihy, která ji nahradila.',
    empty: 'Žádné monstrum nezapomnělo schopnost z tabulky ani z výběru.',
    rows, onClose
  });
}
