// Přehledné okno úschovny monster (klik na nápis „Úschovna“ v kartě Party).
// Původní malý seznam v kartě zůstává; tady jsou velké karty monster (hlava, jméno, druh, živel,
// úroveň, HP), řazení, filtr podle živlu a stránky. U úschovny (storageAccess) jde vybrané
// monstrum rovnou přesunout do party; „Detail v kartě Party“ okno zavře a monstrum vybere.
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { cardText, cardButton, nineImage, uiTitle } from './fantasyCard.js';
import { getMonsterSpecies } from '../systems/MonsterSystem.js';
import { elementName, normalizeElement } from '../systems/ElementSystem.js';
import { elementColor } from '../battle/monsterModels.js';
import { monsterHeadKey, monsterStillKey } from '../battle/monsterAnimations.js';
import { tr } from '../i18n/lang.js';

const PANEL = { x: 150, y: 70, w: 1620, h: 940 };
const COLUMNS = 4;
const ROWS = 3;
const PER_PAGE = COLUMNS * ROWS;
const CARD_GAP = 18;
const GRID_Y = PANEL.y + 236;
const CARD_W = (PANEL.w - 80 - (COLUMNS - 1) * CARD_GAP) / COLUMNS;
const CARD_H = 178;
const BUTTON_H = 56;
const ELEMENT_ORDER = ['fire', 'water', 'earth', 'air', 'verdant', 'light', 'dark', 'neutral'];

const SORTS = {
  level: { label: 'Úroveň', compare: (a, b) => (b.level ?? 0) - (a.level ?? 0) || String(a.name).localeCompare(String(b.name), 'cs') },
  name: { label: 'Jméno', compare: (a, b) => String(a.name).localeCompare(String(b.name), 'cs') },
  element: { label: 'Živel', compare: (a, b) => ELEMENT_ORDER.indexOf(normalizeElement(a.element)) - ELEMENT_ORDER.indexOf(normalizeElement(b.element)) || (b.level ?? 0) - (a.level ?? 0) },
  species: { label: 'Druh', compare: (a, b) => speciesName(a).localeCompare(speciesName(b), 'cs') || (b.level ?? 0) - (a.level ?? 0) }
};

const speciesName = (monster) => tr(getMonsterSpecies(monster.speciesId)?.name ?? monster.speciesId ?? '?');

// options: { state, storageAccess, partyLimit, readiness(monster), onDetail(index), onToParty(index) }
// Vrací kontejner (zavření = destroy()); okno se samo překresluje.
export function openStorageWindow(scene, options) {
  const { state, storageAccess, partyLimit } = options;
  const view = scene.registry.get('storageView') ?? { sort: 'level', element: 'all', page: 0 };
  let selectedMonster = null; // objekt monstra (ne index – řazení a přesuny indexy mění)
  const c = scene.add.container(0, 0).setDepth(200);

  const save = () => scene.registry.set('storageView', { ...view });
  const entries = () => {
    const list = (state.monsterStorage ?? []).map((monster, index) => ({ monster, index }));
    const filtered = view.element === 'all' ? list : list.filter((e) => normalizeElement(e.monster.element) === view.element);
    return filtered.sort((a, b) => SORTS[view.sort].compare(a.monster, b.monster));
  };
  const add = (obj) => { c.add(obj); return obj; };
  const text = (x, y, value, opts) => add(cardText(scene, x, y, value, opts));
  const button = (x, y, w, label, onClick, opts = {}) => cardButton(scene, c, x, y, w, BUTTON_H, label, onClick, { size: 20, ...opts });

  function render() {
    c.removeAll(true);
    const storage = state.monsterStorage ?? [];
    // Filtr živlu jen podle živlů, které v úschovně jsou (po přesunu posledního zpět na Vše).
    const present = ELEMENT_ORDER.filter((el) => storage.some((m) => normalizeElement(m.element) === el));
    if (view.element !== 'all' && !present.includes(view.element)) view.element = 'all';
    const list = entries();
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    view.page = Math.min(view.page, pages - 1);
    if (!list.some((e) => e.monster === selectedMonster)) selectedMonster = null;

    add(scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.6).setOrigin(0).setInteractive());
    const bg = nineImage(scene, 'nu-panel', PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    if (bg) add(bg);
    else add(scene.add.graphics().fillStyle(0x0d1d33, 0.98).fillRoundedRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 18).lineStyle(4, 0xd6a23a, 1).strokeRoundedRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 18));
    const title = uiTitle(scene, PANEL.x + 44, PANEL.y + 28, 'Úschovna monster', { icon: 'paw', size: 34 });
    // uiTitle přidá ikonu přímo do scény – přesunout obě do kontejneru okna.
    for (const obj of scene.children.list.slice(-2)) if (obj === title || obj.type === 'Image') add(obj);
    text(PANEL.x + PANEL.w - 44, PANEL.y + 46, tr('V úschovně {n} · aktivní parta {p}/{max}', { n: storage.length, p: (state.party ?? []).length, max: partyLimit }),
      { size: 22, color: '#f3e4bd', originX: 1, originY: 0.5, strokeThickness: 3 });

    // Řazení
    const rowY1 = PANEL.y + 100;
    text(PANEL.x + 44, rowY1 + BUTTON_H / 2, 'Řadit podle:', { size: 22, bold: true, color: '#ffe7ae', originY: 0.5 });
    Object.entries(SORTS).forEach(([key, sort], i) => {
      button(PANEL.x + 230 + i * 170, rowY1, 158, sort.label, () => { view.sort = key; view.page = 0; save(); render(); }, { active: view.sort === key });
    });
    // Filtr podle živlu (jen živly, které v úschovně jsou)
    const rowY2 = PANEL.y + 166;
    text(PANEL.x + 44, rowY2 + BUTTON_H / 2, 'Živel:', { size: 22, bold: true, color: '#ffe7ae', originY: 0.5 });
    ['all', ...present].forEach((el, i) => {
      const label = el === 'all' ? 'Vše' : elementName(el);
      button(PANEL.x + 230 + i * 150, rowY2, 140, label, () => { view.element = el; view.page = 0; save(); render(); }, { active: view.element === el });
    });

    // Karty monster
    if (!list.length) {
      text(GAME_WIDTH / 2, GRID_Y + 240, storage.length ? 'Žádné monstrum tohoto živlu.' : 'Úschovna je prázdná.', { size: 26, color: '#8f9aa6', originX: 0.5, originY: 0.5 });
    }
    list.slice(view.page * PER_PAGE, (view.page + 1) * PER_PAGE).forEach((entry, k) => {
      const x = PANEL.x + 40 + (k % COLUMNS) * (CARD_W + CARD_GAP);
      const y = GRID_Y + Math.floor(k / COLUMNS) * (CARD_H + CARD_GAP);
      drawCard(entry, x, y);
    });

    // Spodní lišta: stránky, akce
    const barY = PANEL.y + PANEL.h - 92;
    button(PANEL.x + 44, barY, 80, '◀', () => { view.page = Math.max(0, view.page - 1); save(); render(); }, { disabled: view.page === 0 });
    text(PANEL.x + 44 + 80 + 90, barY + BUTTON_H / 2, tr('Strana {a} / {b}', { a: view.page + 1, b: pages }), { size: 22, color: '#f3e4bd', originX: 0.5, originY: 0.5 });
    button(PANEL.x + 44 + 80 + 180, barY, 80, '▶', () => { view.page = Math.min(pages - 1, view.page + 1); save(); render(); }, { disabled: view.page >= pages - 1 });

    const selected = list.find((e) => e.monster === selectedMonster) ?? null;
    const partyFull = (state.party ?? []).length >= partyLimit;
    const right = PANEL.x + PANEL.w - 44;
    button(right - 200, barY, 200, 'Zavřít', () => options.onClose());
    button(right - 200 - 16 - 300, barY, 300, 'Detail v kartě Party', () => options.onDetail(selected.index), { disabled: !selected });
    if (storageAccess) {
      button(right - 200 - 16 - 300 - 16 - 220, barY, 220, 'Do party', () => {
        options.onToParty(selected.index);
        render();
      }, { disabled: !selected || partyFull });
    }
    const hint = !storageAccess
      ? 'Přesouvat monstra do party jde jen u úschovny: u léčitele nebo u sudu ve sklepě hostince.'
      : partyFull ? 'Aktivní parta je plná (4). Nejdřív jedno monstrum ulož do úschovny.' : selected ? '' : 'Klikni na monstrum a pak vyber akci.';
    if (hint) text(GAME_WIDTH / 2 + 40, barY - 24, hint, { size: 19, color: '#9fb4c8', originX: 0.5, originY: 0.5, strokeThickness: 3 });
  }

  function drawCard({ monster }, x, y) {
    const selected = monster === selectedMonster;
    const g = add(scene.add.graphics());
    const draw = (hover) => {
      g.clear();
      g.fillStyle(selected ? 0x2a2410 : hover ? 0x16304f : 0x0d1d33, 0.95).fillRoundedRect(x, y, CARD_W, CARD_H, 12);
      g.lineStyle(selected ? 4 : 2, selected ? 0xffd76a : hover ? 0x6fc8ff : 0xd6a23a, selected ? 1 : 0.7).strokeRoundedRect(x, y, CARD_W, CARD_H, 12);
    };
    draw(false);
    // Hlava monstra (první snímek animace), jinak celé monstrum.
    const key = monsterHeadKey(scene, monster.speciesId) ?? monsterStillKey(scene, monster.speciesId);
    if (key) {
      const img = add(scene.add.image(x + 66, y + 74, key));
      img.setScale(Math.min(100 / img.width, 100 / img.height));
    }
    const color = elementColor(monster.element);
    add(scene.add.circle(x + 66, y + 140, 9, color, 1).setStrokeStyle(2, 0x000000, 0.6));
    text(x + 84, y + 140, elementName(monster.element), { size: 17, color: '#dbe6f3', originY: 0.5, strokeThickness: 2 });

    const name = text(x + 130, y + 16, monster.name, { size: 24, bold: true, color: '#ffe7ae', strokeThickness: 3 });
    const maxName = CARD_W - 130 - 14;
    if (name.width > maxName) name.setScale(maxName / name.width);
    text(x + 130, y + 50, speciesName(monster), { size: 18, color: '#c9b98f', strokeThickness: 2 });
    text(x + 130, y + 78, tr('Úroveň {level}', { level: monster.level ?? 1 }), { size: 20, bold: true, color: '#f3e4bd', strokeThickness: 2 });
    const ready = options.readiness(monster);
    text(x + CARD_W - 14, y + 90, ready.label, { size: 16, bold: true, color: ready.color, originX: 1, originY: 0.5, strokeThickness: 2 });

    // HP
    const maxHp = Number(monster.stats?.vitality) || 1;
    const hp = Math.max(0, Number(monster.currentHp) || 0);
    const ratio = Math.min(1, hp / maxHp);
    const bar = { x: x + 130, y: y + 116, w: CARD_W - 144, h: 16 };
    g.fillStyle(0x05080c, 1).fillRoundedRect(bar.x, bar.y, bar.w, bar.h, 8);
    if (ratio > 0) g.fillStyle(ratio > 0.5 ? 0x4ee35a : ratio > 0.25 ? 0xffc14a : 0xff5a5a, 1).fillRoundedRect(bar.x + 2, bar.y + 2, Math.max(12, (bar.w - 4) * ratio), bar.h - 4, 6);
    text(x + CARD_W - 14, y + 150, `${hp} / ${maxHp} HP`, { size: 17, color: '#dbe6f3', originX: 1, originY: 0.5, strokeThickness: 2 });

    const zone = add(scene.add.zone(x, y, CARD_W, CARD_H).setOrigin(0).setInteractive({ useHandCursor: true }));
    zone.on('pointerover', () => { if (!selected) draw(true); });
    zone.on('pointerout', () => draw(false));
    zone.on('pointerdown', () => { selectedMonster = monster; render(); });
  }

  render();
  c.refresh = render;
  return c;
}
