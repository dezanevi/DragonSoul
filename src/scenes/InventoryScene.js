import Phaser from 'phaser';
import { SaveSystem } from '../systems/SaveSystem.js';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { ITEM_CATEGORIES, getItem } from '../data/items.js';
import { itemValue, sellPrice } from '../systems/ItemValueSystem.js';
import { goldText } from '../ui/goldText.js';
import {
  INVENTORY_PAGE_SIZE,
  INVENTORY_PAGES,
  normalizeInventory,
  moveSlot,
  splitSlot,
  splitToSlot,
  unequipToSlot,
  dropSlot,
  useSlot,
  itemRestoreEffect,
  equipSlot,
  canUse,
  canEquip,
  sortInventory,
  INVENTORY_CHANGED
} from '../systems/InventorySystem.js';
import { EQUIPMENT_SLOT_IDS, RARITIES, normalizeEquipment } from '../systems/EquipmentSystem.js';
import { openEquipPicker } from '../ui/heroCard/equipPicker.js';
import { cardText, cardButton, openCardModal, drawCardFrame, nineImage, CARD_FIT, CARD_PANEL, COIN_KEY, uiTitle } from '../ui/fantasyCard.js';
import { TOOL_SLOTS, isTool, equipTool, unequipTool, normalizeTools, toolSlotFor, toolDurability, TOOL_WARN_RATIO, toolDurabilityText } from '../systems/InventorySystem.js';
import { openHeroPicker } from '../ui/heroCard/heroPicker.js';
import { darkPanel, roundBox } from '../ui/craftLook.js';
import { COOKING_BY_ID, hasLastingEffect } from '../data/cooking.js';
import { activeMeal } from '../systems/CookingSystem.js';
import { reinforceTargets, applyReinforcement } from '../systems/SmithingSystem.js';
import { SLOT_LABELS } from '../data/smithing.js';
import { openListModal } from '../ui/skillChoice.js';
import { createCardTabBar, slideCardIn, slideCardOut } from '../ui/cardTabBar.js';
import { closeStateKey } from '../ui/heroCard/tabSprites.js';
import {
  INVENTORY_CARD,
  MENU_BOX,
  MENU_ROWS,
  MENU_ROW_X,
  MENU_ACTIONS,
  MENU_KEY,
  menuRowKey,
  equipKey,
  slotKey,
  arrowKey,
  itemIconKey
} from '../ui/inventorySprites.js';
import { tr } from '../i18n/lang.js';

// Karta Inventář (klávesa I nebo záložka Inventář). Podklad inventory.png, stavy z hoover-icon.png
// (tmavá = výchozí, modrá = pod myší). Levé tlačítko vybere předmět (detail vlevo dole), tažením
// se předmět přesune (se Shiftem rozdělí – okno pro počet kusů, na slot výbavy vybaví, ze slotu sundá),
// dvojklik vybaví / použije / sundá, pravé tlačítko otevře nabídku Použít / Vybavit / Přesunout / Rozdělit / Zahodit.

const CARD_W = 1536;
const CARD_H = 1024;
// Obsah karty zmenšený do panelu karty Mapa (ui/fantasyCard.js CARD_FIT). Karta je posunutá
// doleva, vpravo vedle ní je sekce Nástroje – obojí dohromady je v panelu vystředěné.
// Trochu menší a níž než ostatní karty: nad štítkem Vybavení musí být místo pro jednotnou hlavičku karty.
const SCALE = CARD_FIT.SCALE * 0.95;
const OFFSET_Y = CARD_FIT.OFFSET_Y + 24;
const TOOLS_W = 262; // s odstupem od pravého rámu karty
const TOOLS_GAP = 16;
const OFFSET_X = CARD_PANEL.x + (CARD_PANEL.w - (CARD_W * SCALE + TOOLS_GAP + TOOLS_W)) / 2;
const TOOLS = { x: OFFSET_X + CARD_W * SCALE + TOOLS_GAP, y: OFFSET_Y + 132 * SCALE, w: TOOLS_W, h: 760 * SCALE };
const CLOSE_AREA = { x: 628, y: 914, w: 275, h: 78 };
const CLOSE_IMAGE_WIDTH = 310;
// Lišta zlata a Seřadit (souřadnice podkladu; karta je na obrazovce zmenšená, 64 px → ~60 px).
// GOLD_COVER zakryje širokou lištu z obrázku podkladu, GOLD_BAR je nová kratší lišta.
const GOLD_COVER = { x: 690, y: 786, w: 762, h: 68 };
const GOLD_BAR = { x: 697, y: 790, w: 290, h: 60 };
const SORT_AREA = { x: 1005, y: 787, w: 250, h: 66 };
const CLEAR_FILTERS = { x: 1268, y: 787, w: 200, h: 66 }; // pod posledními dvěma filtry

// Rozložení podkladu (souřadnice obrázku 1536 × 1024).
const GRID = { cols: [674, 775, 875, 974, 1073, 1173, 1274, 1374], rows: [143, 246, 349, 452, 556], w: 93, h: 96 };
const EQUIP_SLOTS = {
  weapon: { x: 84, y: 170, w: 101, h: 81 },
  shield: { x: 84, y: 264, w: 101, h: 82 },
  ring: { x: 84, y: 357, w: 101, h: 82 },
  amulet: { x: 84, y: 451, w: 101, h: 82 },
  helmet: { x: 504, y: 170, w: 101, h: 81 },
  armor: { x: 504, y: 264, w: 101, h: 82 },
  legs: { x: 504, y: 357, w: 101, h: 82 },
  boots: { x: 504, y: 451, w: 101, h: 82 }
};
// Filtry inventáře: popisek a ikona (jednotně, viz customCategoryButton).
const CATEGORY_LABELS = { armor: 'Vybavení', materials: 'Materiály', potions: 'Potiony', food: 'Jídlo', keys: 'Klíče', other: 'Ostatní' };
const CATEGORY_ICON_KEYS = { armor: 'armor', materials: 'crystal', potions: 'potion', food: 'item:meal_V001', keys: 'key', other: 'chest' };
const CATEGORY_RECTS = [939, 1028, 1118, 1207, 1296, 1385].map((x) => ({ x, y: 678, w: 83, h: 89 }));
const ARROW_RECTS = { left: { x: 677, y: 688, w: 38, h: 66 }, right: { x: 868, y: 688, w: 38, h: 66 } };
const PAGE_TEXT = { x: 791, y: 721, plate: { x: 728, y: 696, w: 128, h: 50 } };
const INFO = { x: 57, y: 637, w: 569, h: 241 };
const MENU_SCALE = 0.32;

const toScreen = (x, y) => ({ x: OFFSET_X + x * SCALE, y: OFFSET_Y + y * SCALE });
const toCard = (sx, sy) => ({ x: (sx - OFFSET_X) / SCALE, y: (sy - OFFSET_Y) / SCALE });

// Záře za ikonou podle vzácnosti (barvy z RARITIES): kruhový přechod, textura jednou za hru.
// Běžné předměty mají jen slabou šedou záři, ať vynikne vzácnost ostatních.
const GLOW_ALPHA = { common: 0.28, uncommon: 0.6, rare: 0.7, epic: 0.78, legendary: 0.9 };
function rarityGlowKey(scene, rarityId) {
  const id = RARITIES[rarityId] ? rarityId : 'common';
  const key = `inv-glow-${id}`;
  if (scene.textures.exists(key)) return key;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const legendary = id === 'legendary';
  // Legendární: syté zlato, silnější střed a zlatý prstenec, aby byly vidět na první pohled.
  const c = legendary ? 0xffc21a : RARITIES[id].color;
  const rgb = `${(c >> 16) & 255}, ${(c >> 8) & 255}, ${c & 255}`;
  const a = GLOW_ALPHA[id];
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, legendary ? 'rgba(255, 236, 150, 1)' : `rgba(${rgb}, ${a})`);
  gradient.addColorStop(legendary ? 0.55 : 0.45, `rgba(${rgb}, ${legendary ? 0.85 : a * 0.6})`);
  gradient.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  if (legendary) {
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255, 214, 90, 0.95)';
    ctx.shadowColor = 'rgba(255, 190, 40, 1)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  scene.textures.addCanvas(key, canvas);
  return key;
}

export default class InventoryScene extends Phaser.Scene {
  constructor() {
    super('Inventory');
  }

  create(data) {
    this.state = data?.state ?? SaveSystem.load();
    this.returnScene = data?.returnScene ?? 'World';
    this.storageAccess = Boolean(data?.storageAccess);
    this.closing = false;
    this.modal = null;
    this.menu = null;
    this.moving = null;
    this.selected = null;
    this.filters = new Set(); // zapnuté filtry kategorií (víc najednou = předměty kterékoli z nich)
    this.page = 0;

    if (!this.state) {
      this.scene.start('Menu');
      return;
    }
    normalizeInventory(this.state);
    normalizeEquipment(this.state);
    this.input.mouse?.disableContextMenu();

    // Bez ztmavení okolí; průhledná plocha chytá kliknutí mimo kartu (zavře nabídku).
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0).setOrigin(0).setInteractive()
      .on('pointerdown', () => this.closeMenu());
    drawCardFrame(this, undefined, { blocker: false });
    this.card = this.add.container(OFFSET_X, OFFSET_Y).setScale(SCALE);
    this.card.add(this.add.image(0, 0, INVENTORY_CARD).setOrigin(0));
    // Jednotná hlavička karet (stejně jako Dovednosti, Bestiář, Úkoly, Mapa).
    uiTitle(this, CARD_PANEL.x + 150, CARD_PANEL.y + 38, 'Inventář', { icon: 'bag', size: 34 });
    // Klik na podklad karty zavře nabídku.
    this.card.add(this.add.zone(0, 0, CARD_W, CARD_H).setOrigin(0).setInteractive().on('pointerdown', () => this.closeMenu()));

    // Namalované „1/1“ překryje vlastní číslo stránky.
    const plate = this.add.graphics();
    const p = PAGE_TEXT.plate;
    plate.fillStyle(0x0a1628, 1).fillRect(p.x, p.y, p.w, p.h);
    this.card.add(plate);

    // Sekce Nástroje vpravo od karty (souřadnice obrazovky).
    normalizeTools(this.state);
    // Stejný zlatý rámeček jako ostatní sekce (panel nové sady UI); bez textury tmavý panel.
    if (!nineImage(this, 'nu-panel', TOOLS.x, TOOLS.y, TOOLS.w, TOOLS.h, 0.45)) darkPanel(this, TOOLS.x, TOOLS.y, TOOLS.w, TOOLS.h);
    cardText(this, TOOLS.x + TOOLS.w / 2, TOOLS.y + 14, 'Nástroje', { size: 24, bold: true, color: '#ffe7ae', originX: 0.5 });
    this.toolsLayer = this.add.container(0, 0);

    this.equipLayer = this.add.container(0, 0);
    this.card.add(this.equipLayer);
    this.layer = this.add.container(0, 0);
    this.card.add(this.layer);

    // Tažení myší: přesun (se Shiftem rozdělení), dvojklik = použít / vybavit / sundat.
    this.press = null;
    this.drag = null;
    this.lastClick = null;
    this.shiftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT, false);
    const onMove = (pointer) => this.onPointerMove(pointer);
    const onUp = (pointer) => this.onPointerUp(pointer);
    this.input.on('pointermove', onMove);
    this.input.on('pointerup', onUp);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointermove', onMove);
      this.input.off('pointerup', onUp);
      this.endDrag();
    });

    this.createStatic();
    this.createCloseButton();
    const tabBar = createCardTabBar(this, 'inventory', {
      onClose: () => this.closeCard(),
      state: this.state,
      returnScene: this.returnScene,
      storageAccess: this.storageAccess,
      beforeLeave: () => SaveSystem.save(this.state)
    });
    this.tabBar = tabBar;
    // Otevřeno ze světa / interiéru: karta vyjede zpod lišty.
    if (data?.animateIn) slideCardIn(this, { hide: tabBar.objects });
    this.render();

    if (this.onKey) this.input.keyboard.off('keydown', this.onKey);
    this.onKey = (event) => {
      if (event.repeat) return;
      if (event.code === 'Escape') {
        if (this.heroPicker) this.heroPicker.close();
        else if (this.modal) this.closeModal();
        else if (this.menu) this.closeMenu();
        else if (this.moving !== null) { this.moving = null; this.render(); this.flash('Přesun zrušen.', '#c9d3dd'); }
        else this.closeCard();
      } else if (event.code === 'KeyI' && !this.modal) {
        this.closeCard();
      }
    };
    this.input.keyboard.on('keydown', this.onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.off('keydown', this.onKey));
  }

  // ---------------------------------------------------------- pevné prvky

  createStatic() {
    // Filtry kategorií: modrá pod myší, zapnutý filtr zůstane modrý.
    this.categoryImages = ITEM_CATEGORIES.map((category, i) => {
      const r = CATEGORY_RECTS[i];
      // Všechna tlačítka filtrů kreslí karta stejně (rámeček, ikona, popisek uvnitř) – namalovaná
      // v podkladu měla různé písmo a oříznuté popisky.
      const image = this.customCategoryButton(r, CATEGORY_LABELS[category.id] ?? category.label, CATEGORY_ICON_KEYS[category.id]);
      const zone = this.add.zone(r.x, r.y, r.w, r.h).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => image?.setVisible(true));
      zone.on('pointerout', () => image?.setVisible(this.filters.has(category.id)));
      zone.on('pointerdown', () => {
        // Klik filtr přidá / odebere (víc filtrů najednou); křížek vedle zruší všechny.
        if (this.filters.has(category.id)) this.filters.delete(category.id);
        else this.filters.add(category.id);
        this.applyFilters();
      });
      this.card.add(zone);
      return image;
    });

    // Šipky stránek.
    this.arrowImages = {};
    for (const dir of ['left', 'right']) {
      const r = ARROW_RECTS[dir];
      const image = this.textures.exists(arrowKey(dir, 'hover'))
        ? this.add.image(r.x + r.w / 2, r.y + r.h / 2, arrowKey(dir, 'hover')).setDisplaySize(r.w, r.h).setVisible(false)
        : null;
      if (image) this.card.add(image);
      const zone = this.add.zone(r.x, r.y, r.w, r.h).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => image?.setVisible(true));
      zone.on('pointerout', () => image?.setVisible(false));
      zone.on('pointerdown', () => this.turnPage(dir === 'left' ? -1 : 1));
      this.card.add(zone);
    }

    this.pageText = cardText(this, PAGE_TEXT.x, PAGE_TEXT.y, '', { size: 36, bold: true, color: '#f3e4bd', originX: 0.5, originY: 0.5, strokeThickness: 5 });
    // Lišta zlata: široká lišta z podkladu se zakryje a místo ní je kratší lišta (jen na částku),
    // hned za ní tlačítko Seřadit (souřadnice karty).
    const goldCover = this.add.graphics();
    goldCover.fillStyle(0x001a33, 1).fillRect(GOLD_COVER.x, GOLD_COVER.y, GOLD_COVER.w, GOLD_COVER.h);
    this.card.add(goldCover);
    const goldBar = nineImage(this, 'nu-slot', GOLD_BAR.x, GOLD_BAR.y, GOLD_BAR.w, GOLD_BAR.h, 0.5);
    if (goldBar) this.card.add(goldBar);
    if (this.textures.exists(COIN_KEY)) {
      const coin = this.add.image(GOLD_BAR.x + 34, GOLD_BAR.y + GOLD_BAR.h / 2, COIN_KEY);
      coin.setScale(44 / Math.max(coin.width, coin.height));
      this.card.add(coin);
    }
    this.goldText = cardText(this, GOLD_BAR.x + 66, GOLD_BAR.y + GOLD_BAR.h / 2, '', { size: 32, bold: true, color: '#ffd76a', originY: 0.5, strokeThickness: 5 });
    this.card.add([this.pageText, this.goldText]);

    this.info = this.add.container(0, 0);
    this.card.add(this.info);
  }

  // Po změně filtrů: první stránka, výběr skrytého předmětu zrušit, hláška se zapnutými filtry.
  applyFilters() {
    this.closeMenu();
    this.page = 0;
    const picked = this.selected !== null ? getItem(this.state.inventory.slots[this.selected]?.id) : null;
    if (picked && !this.passesFilter(picked)) this.selected = null;
    this.moving = null;
    this.render();
    const labels = ITEM_CATEGORIES.filter((c) => this.filters.has(c.id)).map((c) => tr(c.label));
    this.flash(labels.length ? tr('Filtr: {label}', { label: labels.join(', ') }) : 'Filtr vypnut – všechny předměty.', '#8fd3ff');
  }

  passesFilter(item) {
    return !this.filters.size || this.filters.has(item?.category);
  }

  // Vlastní tlačítko kategorie přes namalované (ikona předmětu + popisek). Vrací objekt
  // s setVisible(zvýraznění), stejně jako obrázek „hover“ u ostatních tlačítek.
  customCategoryButton(r, label, iconSource) {
    // Podklad zakryje namalované tlačítko, rám = stejný díl jako políčka (nu-slot), zvýraznění modře.
    const cover = this.add.graphics();
    cover.fillStyle(0x0a1a30, 1).fillRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
    const g = this.add.graphics();
    const frame = nineImage(this, 'nu-slot', r.x - 2, r.y - 2, r.w + 4, r.h + 4, 0.42);
    // Ikona: díl nové sady (nu-icon-…), jinak ikona předmětu (item:…).
    const key = iconSource?.startsWith('item:') ? itemIconKey(getItem(iconSource.slice(5))?.icon) : `nu-icon-${iconSource}`;
    const icon = this.textures.exists(key) ? this.add.image(r.x + r.w / 2, r.y + 34, key) : null;
    icon?.setScale(40 / Math.max(icon.width, icon.height));
    const text = cardText(this, r.x + r.w / 2, r.y + r.h - 20, label, { size: 14, bold: true, color: '#f3e4bd', originX: 0.5, originY: 0.5 });
    if (text.width > r.w - 16) text.setScale((r.w - 16) / text.width);
    const draw = (on) => {
      g.clear();
      if (on) g.fillStyle(0x1b5aa0, 0.85).fillRoundedRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8, 8);
      if (!frame) g.lineStyle(4, on ? 0x8fd3ff : 0xd6a23a, 1).strokeRoundedRect(r.x, r.y, r.w, r.h, 9);
    };
    draw(false);
    this.card.add([cover, g, frame, icon, text].filter(Boolean));
    return { setVisible: (on) => { draw(on); return this; } };
  }

  // ---------------------------------------------------------------- mřížka

  // Políčka zobrazená na stránce: skutečné indexy (s filtrem jen odpovídající předměty).
  visibleIndices() {
    const slots = this.state.inventory.slots;
    const all = slots.map((_, i) => i);
    const list = this.filters.size ? all.filter((i) => slots[i] && this.passesFilter(getItem(slots[i].id))) : all;
    return list.slice(this.page * INVENTORY_PAGE_SIZE, (this.page + 1) * INVENTORY_PAGE_SIZE);
  }

  pageCount() {
    // Bez filtru podle počtu políček (testovací hra má větší inventář).
    if (!this.filters.size) return Math.max(INVENTORY_PAGES, Math.ceil(this.state.inventory.slots.length / INVENTORY_PAGE_SIZE));
    const count = this.state.inventory.slots.filter((s) => s && this.passesFilter(getItem(s.id))).length;
    return Math.max(1, Math.ceil(count / INVENTORY_PAGE_SIZE));
  }

  turnPage(step) {
    this.closeMenu();
    const pages = this.pageCount();
    const next = Phaser.Math.Clamp(this.page + step, 0, pages - 1);
    if (next === this.page) {
      this.flash(pages === 1 ? 'Inventář má zatím jednu stránku.' : 'Další stránka už není.', '#c9d3dd');
      return;
    }
    this.page = next;
    this.render();
  }

  // Sloty výbavy. Prázdný slot: namalovaná ikona, pod myší modrá verze z hoover-icon.png.
  // Vybavený slot: namalovanou ikonu překryje prázdné políčko s ikonou předmětu a pod myší
  // se ukáže modré prázdné políčko (ne namalovaná ikona) – ikona předmětu zůstane nahoře.
  renderEquipment() {
    this.equipLayer.removeAll(true);
    EQUIPMENT_SLOT_IDS.forEach((slot) => {
      const r = EQUIP_SLOTS[slot];
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      const item = getItem(this.state.equipment?.[slot]?.id);
      const frame = (key) => (this.textures.exists(key) ? this.add.image(cx, cy, key).setDisplaySize(r.w + 6, r.h + 6) : null);
      let hover;
      if (item) {
        const base = frame(slotKey('normal'));
        if (base) this.equipLayer.add(base);
        hover = frame(slotKey('hover'));
      } else {
        hover = frame(equipKey(slot, 'hover'));
      }
      if (hover) this.equipLayer.add(hover.setVisible(false));
      if (item) this.equipLayer.add(this.add.image(cx, cy, rarityGlowKey(this, item.rarity)).setDisplaySize(r.w - 6, r.h - 6));
      if (item?.icon && this.textures.exists(itemIconKey(item.icon))) {
        const icon = this.add.image(cx, cy, itemIconKey(item.icon));
        icon.setScale(64 / Math.max(icon.width, icon.height));
        this.equipLayer.add(icon);
      }
      const zone = this.add.zone(r.x, r.y, r.w, r.h).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => { hover?.setVisible(true); this.showEquipInfo(slot); });
      zone.on('pointerout', () => { hover?.setVisible(false); this.renderInfo(); });
      zone.on('pointerdown', (pointer) => {
        if (this.modal) return;
        // Pravý klik: okno s předměty pro tento slot (stejné jako v kartě Hrdina).
        if (pointer.rightButtonDown()) {
          this.closeMenu();
          const at = toScreen(r.x + r.w + 10, r.y);
          openEquipPicker(this, this.state, slot, at.x, at.y, (result) => {
            if (result.ok) this.changed();
            this.render();
            this.flash(result.message, result.ok ? '#ffd76a' : '#ffb3a0');
          });
          return;
        }
        this.closeMenu();
        this.press = { type: 'equip', slot, x: pointer.x, y: pointer.y };
      });
      this.equipLayer.add(zone);
    });
  }

  // Sloty nástrojů: 2 sloupce, pod slotem název druhu. Klik = výběr nástroje z inventáře
  // (nebo Sundat), najetí myší = popis vlevo dole.
  renderTools() {
    this.toolsLayer.removeAll(true);
    this.toolRects = []; // pro přetažení nástroje z mřížky do slotu (hitTest)
    const cols = 2;
    const cellW = (TOOLS.w - 36) / cols;
    // Okraj uvnitř zlatého rámečku: nahoře nadpis, dole místo, aby popisek nesedl na rám.
    const cellH = (TOOLS.h - 78) / Math.ceil(TOOL_SLOTS.length / cols);
    // Slot + popisek (~20 px) se musí vejít do buňky – jinak popisek leží přes slot pod ním.
    const size = Math.min(74, Math.floor(cellH - 24));
    TOOL_SLOTS.forEach((slot, i) => {
      const cx = TOOLS.x + 18 + (i % cols) * cellW + cellW / 2;
      const top = TOOLS.y + 50 + Math.floor(i / cols) * cellH;
      const x = cx - size / 2;
      const id = this.state.tools?.[slot.id];
      const item = getItem(id);
      const g = this.add.graphics();
      const draw = (hover) => {
        g.clear();
        roundBox(g, x, top, size, size, 0x05080c, 0.85, hover ? 0xffd76a : item ? 0x8a6a30 : 0x3a4654, hover ? 1 : 0.9, hover ? 2.5 : 1.5, 10);
      };
      draw(false);
      this.toolsLayer.add(g);
      if (item) {
        this.toolsLayer.add(this.add.image(cx, top + size / 2, rarityGlowKey(this, item.rarity)).setDisplaySize(size - 8, size - 8));
        if (item.icon && this.textures.exists(itemIconKey(item.icon))) {
          const icon = this.add.image(cx, top + size / 2, itemIconKey(item.icon));
          icon.setScale((size - 18) / Math.max(icon.width, icon.height));
          this.toolsLayer.add(icon);
        }
      }
      const mod = item?.toolMod ? ` +${item.toolMod}` : '';
      const label = cardText(this, cx, top + size + 3, `${slot.label}${mod}`, { size: 14, color: mod ? '#8fe08a' : item ? '#dbe6f3' : '#7f8a96', originX: 0.5 });
      if (label.width > cellW - 6) label.setScale((cellW - 6) / label.width);
      this.toolsLayer.add(label);
      // Výdrž: proužek dole ve slotu (zelená → žlutá → červená pod 20 %).
      const dur = item ? toolDurability(this.state, item.id) : null;
      if (dur?.max) {
        const ratio = dur.left / dur.max;
        const bar = this.add.graphics();
        bar.fillStyle(0x000000, 0.7).fillRect(x + 7, top + size - 11, size - 14, 6);
        bar.fillStyle(ratio <= TOOL_WARN_RATIO ? 0xff5a4a : ratio <= 0.5 ? 0xffc23a : 0x5fd46a, 1).fillRect(x + 7, top + size - 11, Math.max(2, (size - 14) * ratio), 6);
        this.toolsLayer.add(bar);
      }
      this.toolRects.push({ slotId: slot.id, x, y: top, w: size, h: size });
      const zone = this.add.zone(x, top, size, size).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => {
        draw(true);
        if (this.menu || this.modal) return;
        this.clearInfo();
        if (item) this.describe(item, 1, tr('Výdrž {left} / {max} · klik = vyměnit, tažení do inventáře = sundat', { left: dur.left, max: dur.max }));
        else this.info.add(cardText(this, INFO.x + 30, INFO.y + 28, tr('{label}: prázdný slot', { label: tr(slot.label) }), { size: 24, bold: true, color: '#ffe7ae' }));
      });
      zone.on('pointerout', () => { draw(false); if (!this.menu && !this.modal) this.renderInfo(); });
      // Klik = výběr nástroje; tažení = sundat do inventáře (press / drag jako u výbavy).
      zone.on('pointerdown', (pointer) => {
        if (this.modal) return;
        this.closeMenu();
        this.press = { type: 'tool', slotId: slot.id, x: pointer.x, y: pointer.y, at: { x: x + size + 8, y: top } };
      });
      this.toolsLayer.add(zone);
    });
  }

  // Výběr nástroje pro slot: nástroje téhož druhu z inventáře, u obsazeného slotu Sundat.
  openToolPicker(slot, x, y) {
    this.closeMenu();
    const rows = [];
    this.state.inventory.slots.forEach((entry, index) => {
      const item = getItem(entry?.id);
      if (!item || !slot.accepts(item) || rows.some((r) => r.itemId === item.id)) return;
      rows.push({
        itemId: item.id, title: item.name, sub: item.description ?? '', color: RARITIES[item.rarity]?.color,
        onClick: () => this.afterTool(equipTool(this.state, index))
      });
    });
    const current = getItem(this.state.tools?.[slot.id]);
    openHeroPicker(this, {
      x: Math.min(x, GAME_WIDTH - 560), y,
      title: tr('{label} – nástroj', { label: tr(slot.label) }),
      rows,
      emptyText: 'V inventáři nemáš jiný nástroj tohoto druhu.',
      footer: current ? { label: `Sundat: ${current.name}`, danger: true, onClick: () => this.afterTool(unequipTool(this.state, slot.id)) } : null
    });
  }

  afterTool(result) {
    if (result.ok) this.changed();
    this.render();
    this.flash(result.message, result.ok ? '#ffd76a' : '#ffb3a0');
  }

  render() {
    this.renderTools();
    this.renderEquipment();
    this.layer.removeAll(true);
    const slots = this.state.inventory.slots;
    const visible = this.visibleIndices();

    for (let k = 0; k < INVENTORY_PAGE_SIZE; k++) {
      const col = k % GRID.cols.length;
      const row = Math.floor(k / GRID.cols.length);
      const rect = { x: GRID.cols[col], y: GRID.rows[row], w: GRID.w, h: GRID.h };
      const index = visible[k];
      const slot = index === undefined ? null : slots[index];
      this.renderSlot(rect, index, slot);
    }

    this.categoryImages.forEach((image, i) => image?.setVisible(this.filters.has(ITEM_CATEGORIES[i].id)));
    this.clearFilterButton?.setVisible(this.filters.size > 0);
    this.pageText.setText(`${this.page + 1}/${this.pageCount()}`);
    this.goldText.setText(String(Math.max(0, Number(this.state.gold) || 0)));
    this.renderInfo();
  }

  renderSlot(rect, index, slot) {
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const hover = this.textures.exists(slotKey('hover'))
      ? this.add.image(cx, cy, slotKey('hover')).setDisplaySize(rect.w + 8, rect.h + 8).setVisible(false)
      : null;
    if (hover) this.layer.add(hover);

    const g = this.add.graphics();
    this.layer.add(g);
    if (index !== undefined && index === this.selected) {
      // Vybraný předmět (ten v náhledu vlevo dole): zlaté podkreslení pod ikonou + rámeček.
      g.fillStyle(0xffd76a, 0.28).fillRoundedRect(rect.x + 4, rect.y + 4, rect.w - 8, rect.h - 8, 8);
      g.lineStyle(4, 0xffd76a, 1).strokeRoundedRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 8);
    }
    if (index !== undefined && index === this.moving) {
      g.lineStyle(4, 0x6fc8ff, 1).strokeRoundedRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 8);
    }

    const item = getItem(slot?.id);
    if (item) {
      this.layer.add(this.add.image(cx, cy - 2, rarityGlowKey(this, item.rarity)).setDisplaySize(rect.w - 6, rect.h - 6));
      if (item.icon && this.textures.exists(itemIconKey(item.icon))) {
        const icon = this.add.image(cx, cy - 2, itemIconKey(item.icon));
        const fit = 70 / Math.max(icon.width, icon.height);
        icon.setScale(fit);
        this.layer.add(icon);
      } else {
        this.layer.add(cardText(this, cx, cy, item.name.slice(0, 2), { size: 24, originX: 0.5, originY: 0.5 }));
      }
      if (slot.qty > 1) {
        this.layer.add(cardText(this, rect.x + rect.w - 8, rect.y + rect.h - 6, String(slot.qty), {
          size: 20, bold: true, color: '#ffffff', originX: 1, originY: 1, strokeThickness: 4
        }));
      }
    }

    if (index === undefined) return;
    const zone = this.add.zone(rect.x, rect.y, rect.w, rect.h).setOrigin(0).setInteractive({ useHandCursor: Boolean(item) || this.moving !== null });
    // Náhled a popis předmětu už při najetí myší (vlevo dole); po odjetí zase vybraný předmět.
    zone.on('pointerover', () => {
      hover?.setVisible(true);
      if (item && !this.menu && !this.modal) {
        this.clearInfo();
        this.describe(item, slot.qty, `Mana ${this.state.mp ?? 0} / ${this.state.maxMp ?? 0}`);
      }
    });
    zone.on('pointerout', () => {
      hover?.setVisible(false);
      if (item && !this.menu && !this.modal) this.renderInfo();
    });
    zone.on('pointerdown', (pointer) => {
      if (this.modal) return;
      if (pointer.rightButtonDown()) {
        if (item) this.openMenu(index, pointer);
        return;
      }
      this.closeMenu();
      // Klik / tažení / dvojklik se vyhodnotí při puštění tlačítka (onPointerUp).
      this.press = { type: 'grid', index, x: pointer.x, y: pointer.y };
    });
    this.layer.add(zone);
  }

  clickGrid(index) {
    const slot = this.state.inventory.slots[index];
    const item = getItem(slot?.id);
    if (this.moving !== null) {
      const result = moveSlot(this.state, this.moving, index);
      this.moving = null;
      this.selected = index;
      if (result.ok) { this.changed(); this.flash('Předmět přesunut.', '#8fd3ff'); } else this.flash(result.reason);
      this.render();
      return;
    }
    // Dvojklik levým tlačítkem: vybavit (výbava) nebo použít (spotřební předmět).
    const now = this.time.now;
    const double = item && this.lastClick?.index === index && now - this.lastClick.time < 350;
    this.lastClick = double ? null : { index, time: now };
    if (double) {
      if (isTool(item)) this.afterTool(equipTool(this.state, index)); // nástroj do jeho slotu
      else if (canEquip(item)) this.runAction('equip', index);
      else if (canUse(item)) this.runAction('use', index);
      else this.flash('Tento předmět nejde použít ani vybavit.');
      return;
    }
    this.selected = item ? index : null;
    this.render();
  }

  clickEquip(slot) {
    const now = this.time.now;
    const double = this.lastClick?.slot === slot && now - this.lastClick.time < 350;
    this.lastClick = double ? null : { slot, time: now };
    if (double && this.state.equipment?.[slot]) this.unequip(slot, null);
  }

  unequip(slot, toIndex) {
    const result = unequipToSlot(this.state, slot, toIndex, this.game.events);
    if (result.ok) { this.selected = result.index; this.changed(); }
    this.render();
    this.flash(result.message, result.ok ? '#ffd76a' : '#ffb3a0');
  }

  // Co je pod kurzorem: políčko inventáře nebo slot výbavy (souřadnice podkladu karty).
  hitTest(pointer) {
    const p = toCard(pointer.x, pointer.y);
    const inside = (r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
    for (const slot of EQUIPMENT_SLOT_IDS) if (inside(EQUIP_SLOTS[slot])) return { type: 'equip', slot };
    // Sloty nástrojů leží mimo kartu (souřadnice obrazovky).
    for (const r of this.toolRects ?? []) {
      if (pointer.x >= r.x && pointer.x <= r.x + r.w && pointer.y >= r.y && pointer.y <= r.y + r.h) return { type: 'tool', slotId: r.slotId };
    }
    const visible = this.visibleIndices();
    for (let k = 0; k < INVENTORY_PAGE_SIZE; k++) {
      const r = { x: GRID.cols[k % GRID.cols.length], y: GRID.rows[Math.floor(k / GRID.cols.length)], w: GRID.w, h: GRID.h };
      if (inside(r)) return visible[k] === undefined ? null : { type: 'grid', index: visible[k] };
    }
    return null;
  }

  pressedItem(press) {
    if (press.type === 'grid') return getItem(this.state.inventory.slots[press.index]?.id);
    if (press.type === 'tool') return getItem(this.state.tools?.[press.slotId]);
    return getItem(this.state.equipment?.[press.slot]?.id);
  }

  onPointerMove(pointer) {
    if (!this.press || this.modal) return;
    if (!this.drag) {
      if (Phaser.Math.Distance.Between(pointer.x, pointer.y, this.press.x, this.press.y) < 10) return;
      const item = this.pressedItem(this.press);
      if (!item) { this.press = null; return; }
      const ghost = item.icon && this.textures.exists(itemIconKey(item.icon))
        ? this.add.image(pointer.x, pointer.y, itemIconKey(item.icon)).setAlpha(0.85).setDepth(300)
        : cardText(this, pointer.x, pointer.y, item.name, { size: 18, bold: true, originX: 0.5, originY: 0.5 }).setDepth(300);
      if (ghost.type === 'Image') ghost.setScale((76 * SCALE) / Math.max(ghost.width, ghost.height));
      this.drag = { ghost };
      this.moving = null;
    }
    this.drag.ghost.setPosition(pointer.x, pointer.y);
  }

  endDrag() {
    this.drag?.ghost.destroy();
    this.drag = null;
  }

  onPointerUp(pointer) {
    const press = this.press;
    this.press = null;
    if (!press || this.modal) { this.endDrag(); return; }
    if (!this.drag) {
      if (press.type === 'grid') this.clickGrid(press.index);
      else if (press.type === 'tool') this.openToolPicker(TOOL_SLOTS.find((s) => s.id === press.slotId), press.at.x, press.at.y);
      else this.clickEquip(press.slot);
      return;
    }
    this.endDrag();
    this.dropOn(press, this.hitTest(pointer), this.shiftKey.isDown || Boolean(pointer.event?.shiftKey));
  }

  // Puštění taženého předmětu.
  dropOn(press, target, shift) {
    if (!target || (target.type === press.type && (target.index ?? target.slot) === (press.index ?? press.slot))) {
      this.render();
      return;
    }
    if (press.type === 'grid' && target.type === 'grid') {
      if (shift) {
        // Se Shiftem: okno pro výběr počtu kusů, které se dají do cílového políčka.
        this.render();
        this.openSplit(press.index, target.index);
        return;
      } else {
        const result = moveSlot(this.state, press.index, target.index);
        if (result.ok) { this.selected = target.index; this.changed(); this.flash('Předmět přesunut.', '#8fd3ff'); } else this.flash(result.reason);
      }
      this.render();
      return;
    }
    if (press.type === 'grid' && target.type === 'equip') {
      const item = getItem(this.state.inventory.slots[press.index]?.id);
      if (item?.slot !== target.slot) { this.flash(canEquip(item) ? 'Tento předmět patří do jiného slotu.' : 'Tento předmět nejde vybavit.'); this.render(); return; }
      this.runAction('equip', press.index);
      return;
    }
    if (press.type === 'equip' && target.type === 'grid') {
      this.unequip(press.slot, target.index);
      return;
    }
    // Nástroj z mřížky do slotu nástrojů (jen do slotu svého druhu) a zpět.
    if (press.type === 'grid' && target.type === 'tool') {
      const item = getItem(this.state.inventory.slots[press.index]?.id);
      const slot = toolSlotFor(item);
      if (!slot) { this.flash('Tohle není nástroj.'); this.render(); return; }
      if (slot.id !== target.slotId) { this.flash(tr('Tento nástroj patří do slotu {label}.', { label: tr(slot.label) })); this.render(); return; }
      this.afterTool(equipTool(this.state, press.index));
      return;
    }
    if (press.type === 'tool' && target.type === 'grid') {
      this.afterTool(unequipTool(this.state, press.slotId));
      return;
    }
    this.render();
  }

  // ------------------------------------------------------------ detail

  clearInfo() {
    this.closeDescExpand(true);
    this.info.removeAll(true);
  }

  // Celý popis: šedý poloprůhledný rámeček se rozvine od místa popisu dolů přes kartu a doplní
  // zbytek textu. Stávající popis zůstane na místě (rozvinutý text začíná na stejném řádku).
  // Klik na rámeček nebo znovu na „Celý popis“ ho sbalí.
  openDescExpand(desc, fullText, toggle) {
    if (this.descExpand) { this.closeDescExpand(); return; }
    const pad = 10;
    const x = desc.x - pad;
    const y = desc.y - pad;
    const w = INFO.w - 180 + pad * 2;
    const layer = this.add.container(0, 0);
    this.card.add(layer);
    this.card.bringToTop(layer);
    const box = this.add.graphics();
    const text = cardText(this, desc.x, desc.y, fullText, { size: 18, color: '#e8eef5', wrap: INFO.w - 180 });
    const fullH = text.height + pad * 2;
    layer.add([box, text]);
    const startH = Math.min(fullH, desc.height + pad * 2);
    // Text se doplňuje po celých řádcích, jak se rámeček rozvíjí (setCrop u textu s vyšším
    // rozlišením v Phaseru text zvětší).
    const lines = text.getWrappedText(fullText);
    const lineH = text.height / Math.max(1, lines.length);
    let shown = -1;
    const draw = (h) => {
      box.clear();
      box.fillStyle(0x2a2f36, 0.94).fillRoundedRect(x, y, w, h, 10);
      box.lineStyle(2, 0x8a93a0, 0.9).strokeRoundedRect(x, y, w, h, 10);
      const n = Math.max(1, Math.min(lines.length, Math.floor((h - pad) / lineH + 0.15)));
      if (n !== shown) { shown = n; text.setText(lines.slice(0, n).join('\n')); }
    };
    draw(startH);
    const zone = this.add.zone(x, y, w, fullH).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.closeDescExpand());
    layer.add(zone);
    const anim = { h: startH };
    this.descExpand = { layer, draw, anim, startH, toggle };
    toggle?.setText(tr('Skrýt popis ▴'));
    this.tweens.add({ targets: anim, h: fullH, duration: 220, ease: 'Sine.easeOut', onUpdate: () => draw(anim.h) });
  }

  closeDescExpand(instant = false) {
    const open = this.descExpand;
    if (!open) return;
    this.descExpand = null;
    if (open.toggle?.active) open.toggle.setText(tr('Celý popis ▸'));
    this.tweens.killTweensOf(open.anim);
    if (instant) { open.layer.destroy(); return; }
    this.tweens.add({ targets: open.anim, h: open.startH, duration: 160, ease: 'Sine.easeIn', onUpdate: () => open.draw(open.anim.h), onComplete: () => open.layer.destroy() });
  }

  renderInfo() {
    this.clearInfo();
    const slot = this.selected !== null ? this.state.inventory.slots[this.selected] : null;
    const item = getItem(slot?.id);
    const mana = `Mana ${this.state.mp ?? 0} / ${this.state.maxMp ?? 0}`;
    if (!item) {
      this.info.add(cardText(this, INFO.x + 30, INFO.y + 28, 'Vyber předmět', { size: 26, bold: true, color: '#ffe7ae' }));
      this.info.add(cardText(this, INFO.x + 30, INFO.y + 72,
        this.moving !== null ? 'Klikni na políčko, kam se má předmět přesunout (Esc zruší).' : 'Klik = detail, tažení = přesun (se Shiftem rozdělení – zvolíš počet), dvojklik = vybavit / použít, pravé tlačítko = nabídka.',
        { size: 17, color: '#c9d3dd', wrap: INFO.w - 60 }));
      this.info.add(cardText(this, INFO.x + 30, INFO.y + INFO.h - 30, mana, { size: 18, color: '#8fd3ff', originY: 1 }));
      return;
    }
    this.describe(item, slot.qty, mana);
  }

  describe(item, qty, footer) {
    const rarity = RARITIES[item.rarity] ?? RARITIES.common;
    if (item.icon && this.textures.exists(itemIconKey(item.icon))) {
      const icon = this.add.image(INFO.x + 80, INFO.y + 90, itemIconKey(item.icon));
      icon.setScale(110 / Math.max(icon.width, icon.height));
      this.info.add(icon);
    }
    const category = ITEM_CATEGORIES.find((c) => c.id === item.category)?.label ?? '';
    this.info.add(cardText(this, INFO.x + 150, INFO.y + 26, item.name, { size: 26, bold: true, color: rarity.css }));
    this.info.add(cardText(this, INFO.x + 150, INFO.y + 62, `${rarity.label} · ${category}${qty ? ` · ${qty} ks` : ''}`, { size: 16, color: '#c9b98f' }));
    // Cena předmětu (hodnota za kus) a výkup u obchodníka (polovina) – řádek pod vzácností.
    const value = itemValue(item.id);
    const priceLine = value
      ? `Cena: ${goldText(value)}${qty > 1 ? ' / ks' : ''} · výkup ${goldText(sellPrice(item.id))}`
      : 'Nedá se prodat';
    this.info.add(cardText(this, INFO.x + 150, INFO.y + 84, priceLine, { size: 16, bold: true, color: value ? '#ffd76a' : '#8f9aa6' }));
    // Nástroj: výdrž jako první řádek popisu.
    const durability = isTool(item) ? toolDurabilityText(this.state, item.id) : '';
    const fullText = [durability, tr(item.description ?? '')].filter(Boolean).join('\n');
    const desc = cardText(this, INFO.x + 150, INFO.y + 110, fullText, { size: 18, color: '#e8eef5', wrap: INFO.w - 180 });
    this.info.add(desc);
    // Spodní řádek (nápověda) se zalomí uvnitř rámečku. Popis se nezmenšuje: co se nevejde, se
    // zkrátí na celé řádky s „…“ a klik na popis (nebo „Celý popis“) ho ukáže celý v okně.
    let bottom = INFO.y + INFO.h - 22;
    let footShort = !footer;
    if (footer) {
      const foot = cardText(this, INFO.x + 30, bottom, footer, { size: 17, color: '#8fd3ff', originY: 1, wrap: INFO.w - 60 });
      this.info.add(foot);
      footShort = foot.height < 30 && foot.width < INFO.w - 260; // krátká nápověda (mana): „Celý popis“ vedle ní
      bottom -= foot.height + 6;
    }
    const room = bottom - desc.y;
    if (desc.height > room && room > 20) {
      const lines = desc.getWrappedText(fullText);
      const lineH = desc.height / Math.max(1, lines.length);
      const keep = Math.max(1, Math.floor((room - (footShort ? 0 : 26)) / lineH));
      desc.setText(`${lines.slice(0, keep).join('\n').replace(/[\s.,;:]+$/, '')}…`);
      const more = footShort
        ? cardText(this, INFO.x + INFO.w - 30, INFO.y + INFO.h - 22, 'Celý popis ▸', { size: 18, bold: true, color: '#ffd76a', originX: 1, originY: 1 })
        : cardText(this, desc.x, desc.y + desc.height + 2, 'Celý popis ▸', { size: 18, bold: true, color: '#ffd76a' });
      this.info.add(more);
      const open = () => this.openDescExpand(desc, fullText, more);
      for (const t of [desc, more]) t.setInteractive({ useHandCursor: true }).on('pointerup', open);
    }
  }

  showEquipInfo(slot) {
    if (this.menu) return;
    this.clearInfo();
    const labels = { weapon: 'Zbraň', shield: 'Štít', ring: 'Prsten', amulet: 'Amulet', helmet: 'Helma', armor: 'Zbroj', legs: 'Nohy', boots: 'Boty' };
    const equipped = this.state.equipment?.[slot];
    if (equipped) {
      this.describe({ ...getItem(equipped.id), ...equipped }, 0, tr('Vybaveno: {slot} · dvojklik nebo tažení do inventáře = sundat', { slot: tr(labels[slot]) }));
    } else {
      this.info.add(cardText(this, INFO.x + 30, INFO.y + 28, labels[slot], { size: 26, bold: true, color: '#ffe7ae' }));
      this.info.add(cardText(this, INFO.x + 30, INFO.y + 72, 'Prázdný slot. Přetáhni sem předmět, dej na něm dvojklik, nebo použij pravé tlačítko → Vybavit.', { size: 17, color: '#c9d3dd', wrap: INFO.w - 60 }));
    }
  }

  // ------------------------------------------------------------ nabídka

  openMenu(index, pointer) {
    this.closeMenu();
    this.selected = index;
    this.render();
    const slot = this.state.inventory.slots[index];
    const item = getItem(slot.id);
    const enabled = {
      use: canUse(item),
      equip: canEquip(item) || isTool(item), // nástroj: Vybavit = do jeho slotu v Nástrojích
      move: !this.filters.size,
      split: slot.qty > 1,
      drop: true,
      uses: true
    };

    const w = MENU_BOX.w * MENU_SCALE;
    const h = MENU_BOX.h * MENU_SCALE;
    const at = toCard(pointer.x, pointer.y);
    const x = Phaser.Math.Clamp(at.x + 6, 20, CARD_W - w - 20);
    const y = Phaser.Math.Clamp(at.y - 30, 90, CARD_H - h - 20);

    const menu = this.add.container(x, y);
    this.card.add(menu);
    menu.add(this.add.image(0, 0, MENU_KEY).setOrigin(0).setScale(MENU_SCALE));

    MENU_ROWS.forEach(([y0, y1], i) => {
      const action = MENU_ACTIONS[i];
      const rx = (MENU_ROW_X[0] - MENU_BOX.x) * MENU_SCALE;
      const ry = (y0 - MENU_BOX.y) * MENU_SCALE;
      const rw = (MENU_ROW_X[1] - MENU_ROW_X[0]) * MENU_SCALE;
      const rh = (y1 - y0) * MENU_SCALE;
      const hover = this.add.image(rx, ry, menuRowKey(i)).setOrigin(0).setScale(MENU_SCALE).setVisible(false);
      menu.add(hover);
      if (!enabled[action]) {
        const shade = this.add.graphics();
        shade.fillStyle(0x05080c, 0.62).fillRect(rx + 4, ry + 3, rw - 8, rh - 6);
        menu.add(shade);
      }
      const zone = this.add.zone(rx, ry, rw, rh).setOrigin(0).setInteractive({ useHandCursor: enabled[action] });
      zone.on('pointerover', () => hover.setVisible(enabled[action]));
      zone.on('pointerout', () => hover.setVisible(false));
      zone.on('pointerdown', (p) => {
        p.event?.stopPropagation?.();
        if (!enabled[action]) {
          this.flash({ use: 'Tento předmět nejde použít.', equip: 'Tento předmět nejde vybavit.', move: 'Při zapnutém filtru nejde přesouvat.', split: 'Hromádku s jedním kusem nejde rozdělit.' }[action] ?? '');
          return;
        }
        this.closeMenu();
        this.runAction(action, index);
      });
      menu.add(zone);
    });
    this.menu = menu;
  }

  openDatabase(itemId) {
    SaveSystem.save(this.state);
    this.closing = true;
    this.scene.stop();
    this.scene.launch('Professions', { state: this.state, returnScene: this.returnScene, storageAccess: this.storageAccess, item: itemId });
    this.scene.bringToTop('Professions');
  }

  closeMenu() {
    this.menu?.destroy();
    this.menu = null;
  }

  runAction(action, index) {
    const slot = this.state.inventory.slots[index];
    const item = getItem(slot?.id);
    if (!item) return;

    if (action === 'use') {
      // Jen jeden pokrm s trvajícím účinkem: nový nahradí starý – zeptat se.
      const recipe = item.use?.type === 'meal' ? COOKING_BY_ID[item.use.recipe] : null;
      const current = recipe && hasLastingEffect(recipe.effect) ? activeMeal(this.state) : null;
      if (current && !this.confirmedMeal) {
        this.modal = openCardModal(this, 'Nahradit pokrm?', [`Pořád působí: ${current.name}.`, `${item.name} jeho účinek nahradí.`], [
          { label: 'Sníst', onClick: () => { this.closeModal(); this.confirmedMeal = true; this.runAction('use', index); this.confirmedMeal = false; } },
          { label: 'Zpět', onClick: () => this.closeModal() }
        ]);
        return;
      }
      // Výztuha (Kovářství): trvale na vybraný kus výbavy (nasazený nebo v inventáři).
      if (item.use?.type === 'reinforce') { this.openReinforcePicker(item); return; }
      // Léčení jednoho monstra: výběr, které monstrum, s náhledem HP po vyléčení.
      const effect = itemRestoreEffect(this.state, item);
      const injured = (this.state.party ?? []).filter((m) => m.stats && m.currentHp > 0 && m.currentHp < m.stats.vitality);
      if (effect?.heal > 0 && injured.length) { this.openHealPicker(index, item, effect); return; }
      this.useItem(index, null);
    } else if (action === 'equip') {
      if (isTool(item)) { this.afterTool(equipTool(this.state, index)); return; }
      const result = equipSlot(this.state, index, this.game.events);
      if (result.ok) this.changed();
      this.render();
      this.flash(result.message, result.ok ? '#ffd76a' : '#ffb3a0');
    } else if (action === 'move') {
      this.moving = index;
      this.render();
      this.flash('Klikni na políčko, kam se má předmět přesunout.', '#8fd3ff');
    } else if (action === 'uses') {
      // Databáze v kartě Řemesla: odkud se předmět získá a kde se používá.
      this.openDatabase(slot.id);
    } else if (action === 'split') {
      this.openSplit(index);
    } else if (action === 'drop') {
      this.modal = openCardModal(this, `Zahodit ${item.name}?`, [`Zahodí se celá hromádka (${slot.qty} ks). Tuto akci nejde vrátit.`], [
        { label: 'Zahodit', danger: true, onClick: () => {
          this.closeModal();
          dropSlot(this.state, index);
          this.selected = null;
          this.changed();
          this.render();
          this.flash(`${item.name} zahozeno.`, '#ffd76a');
        } },
        { label: 'Zpět', onClick: () => this.closeModal() }
      ]);
    }
  }

  // Rozdělení: výběr počtu kusů do nové hromádky (z nabídky do prvního volného políčka,
  // při tažení se Shiftem do cílového políčka targetIndex).
  openSplit(index, targetIndex = null) {
    const slot = this.state.inventory.slots[index];
    const item = getItem(slot?.id);
    if (!item) return;
    const target = targetIndex === null ? null : this.state.inventory.slots[targetIndex];
    if (slot.qty < 2) { this.flash('Hromádku s jedním kusem nejde rozdělit.'); return; }
    if (target && target.id !== slot.id) { this.flash('Rozdělit jde jen do prázdného políčka nebo na stejný předmět.'); return; }
    const max = target ? Math.min(slot.qty - 1, item.stack - target.qty) : slot.qty - 1;
    if (max < 1) { this.flash('Cílová hromádka je plná.'); return; }
    let amount = Math.min(max, Math.max(1, Math.floor(slot.qty / 2)));
    const w = 640;
    const h = 330;
    const x = (GAME_WIDTH - w) / 2;
    const y = (GAME_HEIGHT - h) / 2;
    const c = this.add.container(0, 0).setDepth(200);
    const shade = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.55).setOrigin(0).setInteractive();
    const g = this.add.graphics();
    g.fillStyle(0x0d1d33, 0.98).fillRoundedRect(x, y, w, h, 18);
    g.lineStyle(4, 0xd6a23a, 1).strokeRoundedRect(x, y, w, h, 18);
    c.add([shade, g]);
    c.add(cardText(this, x + w / 2, y + 26, `Rozdělit: ${item.name}`, { size: 28, bold: true, color: '#ffe7ae', originX: 0.5 }));
    c.add(cardText(this, x + w / 2, y + 72, `Kolik kusů oddělit ${target ? 'do cílové hromádky' : targetIndex !== null ? 'do zvoleného políčka' : 'do nového políčka'}? (celkem ${slot.qty})`, { size: 17, color: '#dbe6f3', originX: 0.5 }));
    const value = cardText(this, x + w / 2, y + 140, '', { size: 44, bold: true, color: '#ffd76a', originX: 0.5, originY: 0.5, strokeThickness: 5 });
    c.add(value);
    const refresh = () => value.setText(`${amount}  |  ${slot.qty - amount}`);
    refresh();
    const change = (d) => { amount = Phaser.Math.Clamp(amount + d, 1, max); refresh(); };
    [[-10, '−10'], [-1, '−1'], [1, '+1'], [10, '+10']].forEach(([d, label], i) => {
      cardButton(this, c, x + 70 + i * 128, y + 190, 112, 46, label, () => change(d), { size: 20 });
    });
    cardButton(this, c, x + w / 2 - 236, y + h - 70, 220, 50, 'Rozdělit', () => {
      const result = targetIndex === null ? splitSlot(this.state, index, amount) : splitToSlot(this.state, index, targetIndex, amount);
      this.closeModal();
      if (!result.ok) { this.flash(result.reason); return; }
      this.selected = targetIndex ?? result.index;
      this.changed();
      this.render();
      this.flash(`Rozděleno: ${result.count ?? amount} ks.`, '#8fd3ff');
    });
    cardButton(this, c, x + w / 2 + 16, y + h - 70, 220, 50, 'Zpět', () => this.closeModal());
    this.modal = c;
  }

  closeModal() {
    this.modal?.destroy();
    this.modal = null;
  }

  // Použití předmětu (targetIndex = monstrum v partě pro léčení). Hláška ukáže i stav po použití:
  // HP vyléčeného monstra a manu hrdiny (kolik ještě chybí do plna).
  useItem(index, targetIndex) {
    const item = getItem(this.state.inventory.slots[index]?.id);
    const effect = itemRestoreEffect(this.state, item);
    const party = this.state.party ?? [];
    const hpBefore = party.map((m) => m.currentHp);
    const result = useSlot(this.state, index, targetIndex);
    let message = result.message;
    if (result.ok) {
      this.changed();
      const extra = [];
      party.forEach((m, i) => {
        if (!m.stats || m.currentHp === hpBefore[i] || effect?.healAll) return;
        const left = m.stats.vitality - m.currentHp;
        extra.push(tr('{name} {hp}/{max} HP', { name: m.name, hp: m.currentHp, max: m.stats.vitality }) + (left > 0 ? tr(' (chybí {left})', { left }) : tr(' (plné)')));
      });
      if (effect?.mana > 0 && item?.use?.type !== 'restoreMana') { // lektvar many hlásí manu sám
        const left = Math.max(0, (Number(this.state.maxMp) || 0) - (Number(this.state.mp) || 0));
        extra.push(tr('Mana {mp}/{max}', { mp: this.state.mp ?? 0, max: this.state.maxMp ?? 0 }) + (left > 0 ? tr(' (chybí {left})', { left }) : tr(' (plné)')));
      }
      if (extra.length) message = `${tr(message)} ${extra.join(' · ')}`;
    }
    if (!this.state.inventory.slots[index]) this.selected = null;
    this.render();
    this.flash(message, result.ok ? '#8fd3ff' : '#ffb3a0');
  }

  // Které monstrum vyléčit: řádek na každé monstrum v partě – HP teď → po vyléčení a kolik ještě
  // chybí do plna. Zdravé a monstra bez vědomí vybrat nejde. Nahoře mana hrdiny (u jídla s manou).
  openHealPicker(index, item, effect) {
    const party = this.state.party ?? [];
    const rows = party.map((m, i) => {
      if (!m.stats) return null;
      const max = m.stats.vitality;
      const hp = m.currentHp;
      if (hp <= 0) return { label: tr('{name}: bez vědomí – vyléčí léčitelka nebo odpočinek', { name: m.name }), disabled: true, run: () => {} };
      if (hp >= max) return { label: tr('{name}: {hp}/{max} HP – plné zdraví', { name: m.name, hp, max }), disabled: true, run: () => {} };
      const after = Math.min(max, hp + effect.heal);
      const left = max - after;
      return {
        label: tr('{name}: {hp}/{max} HP → {after}/{max} (+{gain})', { name: m.name, hp, max, after, gain: after - hp })
          + (left > 0 ? tr(' · chybí ještě {left}', { left }) : tr(' · plné')),
        // Po vyléčení se výběr otevře znovu (s novými HP), dokud je co léčit a z čeho.
        run: (close) => {
          close();
          this.useItem(index, i);
          const stillThere = this.state.inventory.slots[index]?.id === item.id;
          const injured = party.some((p) => p.stats && p.currentHp > 0 && p.currentHp < p.stats.vitality);
          if (stillThere && injured) this.openHealPicker(index, item, itemRestoreEffect(this.state, item));
        }
      };
    }).filter(Boolean);
    const mp = Number(this.state.mp) || 0;
    const maxMp = Number(this.state.maxMp) || 0;
    const manaAfter = Math.min(maxMp, mp + (effect.mana || 0));
    const subtitle = effect.mana > 0
      ? tr('Mana hrdiny: {mp}/{max} → {after}/{max} · chybí ještě {left}. Vyber monstrum, které vyléčíš.', { mp, max: maxMp, after: manaAfter, left: maxMp - manaAfter })
      : tr('Vyber monstrum, které {item} vyléčí (+{heal} HP).', { item: tr(item.name), heal: effect.heal });
    const list = openListModal(this, {
      title: tr('{name} – koho vyléčit?', { name: tr(item.name) }),
      subtitle,
      empty: tr('V partě nemáš žádné monstrum.'),
      rows,
      onClose: () => { this.modal = null; }
    });
    this.modal = { destroy: () => list.close() };
  }

  // Výběr kusu výbavy pro výztuhu: nasazené kusy první. Kus s jinou výztuhou ji vymění.
  openReinforcePicker(item) {
    const recipeId = item.use.recipe;
    const rows = reinforceTargets(this.state, recipeId).map((target) => {
      const old = target.item.reinforcement ? tr(' – nahradí: {name}', { name: tr(getItem(target.item.reinforcement.itemId)?.name ?? '') }) : '';
      const where = target.where === 'equip' ? tr('nasazeno') : tr('inventář');
      return {
        label: `${tr(SLOT_LABELS[target.item.slot] ?? '')}: ${tr(target.item.name)} (${where})${old}`,
        run: (close) => {
          close();
          const result = applyReinforcement(this.state, target, recipeId);
          if (result.ok) this.changed();
          // Poslední kus výztuhy spotřebován: výběr na prázdném políčku zrušit.
          if (this.selected != null && this.state.inventory.slots[this.selected]?.id !== item.id) this.selected = null;
          this.render();
          this.flash(result.ok ? tr('Vyztuženo: {msg}', { msg: tr(result.message) }) : tr(result.message), result.ok ? '#ffd76a' : '#ffb3a0');
        }
      };
    });
    const list = openListModal(this, {
      title: tr('{name} – na který kus?', { name: tr(item.name) }),
      subtitle: tr('Výztuha platí natrvalo. Jeden kus unese jednu výztuhu (a k tomu jedno očarování); jinou výztuhu nahradí.'),
      empty: tr('Nemáš kus výbavy, na který tato výztuha jde.'),
      rows,
      onClose: () => { this.modal = null; }
    });
    this.modal = { destroy: () => list.close() };
  }

  // -------------------------------------------------------------- ostatní

  changed() {
    SaveSystem.save(this.state);
    this.game.events.emit(INVENTORY_CHANGED, { state: this.state });
  }

  // Hláška vlevo dole na kartě (nad krajinou, vedle tlačítka Zavřít).
  flash(message, color = '#ffb3a0') {
    if (!message) return;
    this.flashText?.destroy();
    const at = toScreen(60, 905);
    this.flashText = cardText(this, at.x, at.y, message, { size: 22, bold: true, color, strokeThickness: 5, wrap: 560 }).setDepth(160);
    this.tweens.add({ targets: this.flashText, alpha: 0, delay: 2600, duration: 500 });
  }

  createCloseButton() {
    const zone = this.add.zone(CLOSE_AREA.x, CLOSE_AREA.y, CLOSE_AREA.w, CLOSE_AREA.h).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.closeCard());
    if (this.textures.exists(closeStateKey('normal'))) {
      const image = this.add.image(CLOSE_AREA.x + CLOSE_AREA.w / 2, CLOSE_AREA.y + CLOSE_AREA.h / 2, closeStateKey('normal'));
      const show = (state) => { image.setTexture(closeStateKey(state)); image.setScale(CLOSE_IMAGE_WIDTH / image.width); };
      show('normal');
      this.card.add(image);
      zone.on('pointerover', () => show('hover'));
      zone.on('pointerout', () => show('normal'));
      zone.on('pointerdown', () => show('active'));
    }
    this.card.add(zone);

    // Seřadit (hned za lištou zlata): v pořadí filtrů, sloučí neúplné hromádky.
    this.sortButton = cardButton(this, this.card, SORT_AREA.x, SORT_AREA.y, SORT_AREA.w, SORT_AREA.h, 'Seřadit', () => this.sortItems(), { size: 28 });
    // Křížek pod filtry: zruší všechny zapnuté filtry (vidět jen se zapnutým filtrem).
    const clear = cardButton(this, this.card, CLEAR_FILTERS.x, CLEAR_FILTERS.y, CLEAR_FILTERS.w, CLEAR_FILTERS.h, '✕ Zrušit filtry', () => {
      this.filters.clear();
      this.applyFilters();
    }, { size: 26 });
    this.clearFilterButton = { setVisible: (on) => clear.objects.forEach((o) => o.setVisible(on)) };
    this.clearFilterButton.setVisible(this.filters.size > 0);
  }

  sortItems() {
    if (this.modal) return;
    this.closeMenu();
    this.moving = null;
    this.selected = null;
    const used = sortInventory(this.state);
    this.page = 0;
    this.changed();
    this.render();
    this.flash(`Seřazeno: ${used} políček (Zbroj, Materiály, Potiony, Doplňky, Klíče, Ostatní).`, '#8fd3ff');
  }

  closeCard() {
    if (this.closing) return;
    this.closing = true;
    SaveSystem.save(this.state);
    // Karta zajede pod lištu, pak se vrátí scéna pod ní.
    slideCardOut(this, () => {
      this.scene.stop();
      this.scene.resume(this.returnScene);
    }, { hide: this.tabBar?.objects });
  }
}
