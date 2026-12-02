import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { getItem } from '../data/items.js';
import { RARITY } from '../data/fishing.js';
import { addItem, normalizeInventory, dropSlot } from '../systems/InventorySystem.js';
import { itemIconKey, slotKey } from '../ui/inventorySprites.js';
import { CARD_GOLD, cardText, cardButton, uiWindow, uiTitle, nineImage, ACTIVE_ROW_TINT, openCardModal } from '../ui/fantasyCard.js';
import { tr } from '../i18n/lang.js';

// Okno kořisti (společné pro drop z boje, rybolov i těžbu): všechny získané předměty
// musí hráč potvrdit. Vzít vybrané / Vzít vše / Nevzít nic; předměty, které se do plného
// inventáře nevejdou, jsou označené a předem odškrtnuté. U nich tlačítko Udělat místo otevře
// výběr věci z inventáře – vybraná se zahodí a kořist se vejde na její místo (výměna).
//
// Spuštění: openLoot(scene, { state, title, items: [{ id, qty, label? }], lines, onClose })
//   – volající scéna se pozastaví a po zavření okna se zase rozběhne;
//   onClose({ taken: [{id, qty}], left: [{id, qty}] }) se zavolá po obnovení volající scény.

export function openLoot(scene, data) {
  scene.scene.pause();
  scene.scene.launch('Loot', { ...data, returnScene: scene.scene.key });
  scene.scene.bringToTop('Loot');
}

const PANEL_W = 760;
const ROW_H = 92; // řádek 82 px: název (22) a pod ním poznámka (18) bez překryvu

export default class LootScene extends Phaser.Scene {
  constructor() {
    super('Loot');
  }

  create(data) {
    this.initData = data;
    this.picker = null;
    this.modal = null;
    this.state = data.state;
    this.returnScene = data.returnScene;
    this.onClose = data.onClose;
    this.closing = false;
    normalizeInventory(this.state);

    const items = (data.items ?? []).filter((entry) => getItem(entry.id) && entry.qty > 0);
    this.rows = this.planFit(items).map((row) => ({ ...row, selected: row.fits }));

    const lines = data.lines ?? [];
    const listH = Math.max(1, this.rows.length) * ROW_H;
    const panelH = 150 + lines.length * 28 + listH + 110;
    const x = GAME_WIDTH / 2 - PANEL_W / 2;
    const y = Math.max(40, GAME_HEIGHT / 2 - panelH / 2);

    uiWindow(this, x, y, PANEL_W, panelH, { shade: 0.55 });

    uiTitle(this, GAME_WIDTH / 2, y + 26, data.title ?? 'Kořist', { icon: 'chest', size: 34, center: true });
    lines.forEach((line, index) => {
      cardText(this, GAME_WIDTH / 2, y + 80 + index * 28, line, { size: 19, color: '#cfe2f5', originX: 0.5 });
    });

    const listY = y + 92 + lines.length * 28;
    if (!this.rows.length) {
      cardText(this, GAME_WIDTH / 2, listY + 20, 'Nic k sebrání.', { size: 20, color: '#9aa4ae', originX: 0.5 });
    }
    this.rows.forEach((row, index) => this.createRow(row, x + 30, listY + index * ROW_H, PANEL_W - 60));

    const by = y + panelH - 82;
    const anyFits = this.rows.some((row) => row.fits);
    this.takeButton = cardButton(this, null, x + 30, by, 250, 56, 'Vzít vybrané', () => this.finish('selected'));
    cardButton(this, null, x + 30 + 265, by, 200, 56, 'Vzít vše', () => this.finish('all'), { disabled: !anyFits });
    cardButton(this, null, x + PANEL_W - 30 - 200, by, 200, 56, 'Nevzít nic', () => this.finish('none'), { danger: true });
    this.refreshTakeButton();

    this.onKey = (event) => {
      if (event.repeat) return;
      if (this.picker || this.modal) {
        if (event.code === 'Escape') this.modal ? this.closeModal() : this.closePicker();
        return;
      }
      if (event.code === 'Enter' || event.code === 'KeyE' || event.code === 'Space') this.finish(anyFits ? 'all' : 'none');
      if (event.code === 'Escape') this.finish('none');
    };
    // Klávesa, kterou se okno otevřelo, ho nesmí hned zavřít.
    this.time.delayedCall(250, () => this.input.keyboard.on('keydown', this.onKey));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.off('keydown', this.onKey));
  }

  // Kolik se vejde do inventáře (zkouška na kopii slotů).
  planFit(items) {
    const copy = { ...this.state, inventory: { slots: this.state.inventory.slots.map((slot) => (slot ? { ...slot } : null)) } };
    return items.map((entry) => {
      const left = addItem(copy, entry.id, entry.qty);
      return { ...entry, fits: left < entry.qty, fitQty: entry.qty - left };
    });
  }

  createRow(row, x, y, w) {
    const item = getItem(row.id);
    // Řádek z tlačítka nové sady: zlatý = vybraný, modrý = nevybraný.
    const rowBg = nineImage(this, 'nu-btn', x, y, w, ROW_H - 10, 0.4);
    const g = this.add.graphics();
    const draw = () => {
      g.clear();
      if (rowBg) rowBg.setTexture(row.selected ? 'nu-btnActive' : row.fits ? 'nu-btn' : 'nu-btnDisabled').setTint(row.selected ? ACTIVE_ROW_TINT : 0xffffff);
      else {
        g.fillStyle(row.selected ? 0x1b2f4c : 0x151c25, 1).fillRoundedRect(x, y, w, ROW_H - 10, 10);
        g.lineStyle(2, row.selected ? 0xffd76a : 0x3a4552, 1).strokeRoundedRect(x, y, w, ROW_H - 10, 10);
      }
      // Zaškrtávací políčko.
      const by = y + (ROW_H - 10) / 2 - 12;
      g.lineStyle(2, row.fits ? 0xf3e4bd : 0x5a636e, 1).strokeRect(x + 16, by, 24, 24);
      if (row.selected) g.fillStyle(0xffd76a, 1).fillRect(x + 21, by + 5, 14, 14);
    };
    draw();

    if (item.icon && this.textures.exists(itemIconKey(item.icon))) {
      const icon = this.add.image(x + 84, y + (ROW_H - 10) / 2, itemIconKey(item.icon));
      icon.setScale(58 / Math.max(icon.width, icon.height));
    }
    const rarity = RARITY[item.rarity] ?? RARITY.common;
    const qty = row.qty > 1 ? ` ×${row.qty}` : '';
    cardText(this, x + 124, y + 10, `${row.label ?? item.name}${qty}`, { size: 22, bold: true, color: rarity.color, strokeThickness: 4 });
    const note = !row.fits ? 'Nevejde se – inventář je plný' : row.fitQty < row.qty ? `Vejde se jen ${row.fitQty} ks` : rarity.label;
    cardText(this, x + 124, y + 46, note, { size: 18, bold: !row.fits, color: row.fits ? '#9fb3c8' : '#ffb3a6', strokeThickness: 4 });

    // Nevejde se celé: výměna za věc z inventáře.
    if (row.fitQty < row.qty) {
      cardButton(this, null, x + w - 212, y + (ROW_H - 10) / 2 - 28, 200, 56, 'Udělat místo', () => this.openPicker(row), { size: 20 });
    }
    if (!row.fits) return;
    const zone = this.add.zone(x, y, w - (row.fitQty < row.qty ? 220 : 0), ROW_H - 10).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      row.selected = !row.selected;
      draw();
      this.refreshTakeButton();
    });
  }

  // Výběr věci z inventáře, která se zahodí, aby se kořist vešla – stránky po 40 políčkách
  // (8 × 5 jako v inventáři). Klíčové a úkolové předměty (kategorie keys) zahodit nejde.
  openPicker(row, page = 0) {
    this.closePicker();
    this.pickerPress = null;
    const loot = getItem(row.id);
    const slots = this.state.inventory.slots;
    const cols = 8;
    const perPage = 40;
    const pages = Math.max(1, Math.ceil(slots.length / perPage));
    page = Math.min(Math.max(0, page), pages - 1);
    const cell = 92;
    const w = cols * cell + 80;
    const h = 170 + (perPage / cols) * cell + 100;
    const x = GAME_WIDTH / 2 - w / 2;
    const y = GAME_HEIGHT / 2 - h / 2;
    const c = this.add.container(0, 0).setDepth(100);
    c.add(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.6).setOrigin(0).setInteractive());
    const bg = nineImage(this, 'nu-panel', x, y, w, h) ?? this.add.graphics();
    if (bg.type === 'Graphics') bg.fillStyle(0x0d1d33, 0.98).fillRoundedRect(x, y, w, h, 18).lineStyle(4, CARD_GOLD, 1).strokeRoundedRect(x, y, w, h, 18);
    c.add(bg);
    c.add(cardText(this, GAME_WIDTH / 2, y + 26, 'Udělat místo v inventáři', { size: 30, bold: true, color: '#ffe7ae', originX: 0.5 }));
    c.add(cardText(this, GAME_WIDTH / 2, y + 76, tr('Vyber věc, kterou zahodíš – na její místo přijde {item}.', { item: tr(loot.name) }), { size: 20, color: '#cfe2f5', originX: 0.5 }));
    const hint = cardText(this, GAME_WIDTH / 2, y + 112, 'Najeď myší na věc – ukáže se, co to je.', { size: 19, color: '#c9b98f', originX: 0.5 });
    c.add(hint);
    const gridY = y + 150;
    for (let k = 0; k < perPage; k++) {
      const index = page * perPage + k;
      if (index >= slots.length) break;
      const slot = slots[index];
      const cx = x + 40 + (k % cols) * cell + cell / 2;
      const cy = gridY + Math.floor(k / cols) * cell + cell / 2;
      if (this.textures.exists(slotKey('normal'))) c.add(this.add.image(cx, cy, slotKey('normal')).setDisplaySize(cell - 6, cell - 6));
      else c.add(this.add.rectangle(cx, cy, cell - 6, cell - 6, 0x151c25).setStrokeStyle(2, 0x3a4552));
      const item = getItem(slot?.id);
      if (!item) continue;
      const locked = item.category === 'keys';
      if (item.icon && this.textures.exists(itemIconKey(item.icon))) {
        const icon = this.add.image(cx, cy, itemIconKey(item.icon)).setAlpha(locked ? 0.35 : 1);
        icon.setScale((cell - 26) / Math.max(icon.width, icon.height));
        c.add(icon);
      }
      if (slot.qty > 1) c.add(cardText(this, cx + cell / 2 - 10, cy + cell / 2 - 8, String(slot.qty), { size: 20, bold: true, color: '#ffffff', originX: 1, originY: 1, strokeThickness: 4 }));
      const name = `${tr(item.name)}${slot.qty > 1 ? ` ×${slot.qty}` : ''}`;
      const zone = this.add.zone(cx - cell / 2 + 3, cy - cell / 2 + 3, cell - 6, cell - 6).setOrigin(0).setInteractive({ useHandCursor: !locked });
      zone.on('pointerover', () => hint.setText(locked ? tr('{name} – úkolový předmět, zahodit nejde', { name }) : name).setColor(locked ? '#ff9a8a' : '#f3e4bd'));
      zone.on('pointerout', () => hint.setText(tr('Najeď myší na věc – ukáže se, co to je.')).setColor('#c9b98f'));
      // Výběr jen celým kliknutím na stejné políčko (stisk i puštění). Tlačítka (Udělat místo,
      // ◀ ▶, Zpět v potvrzení) reagují na stisk – puštění téhož kliknutí by jinak vybralo
      // hromádku, která je zrovna pod kurzorem.
      if (!locked) {
        zone.on('pointerdown', () => { this.pickerPress = this.modal ? null : index; });
        zone.on('pointerup', () => {
          const pressed = this.pickerPress === index;
          this.pickerPress = null;
          if (pressed) this.confirmDrop(index, item, slot.qty);
        });
        zone.on('pointerout', () => { if (this.pickerPress === index) this.pickerPress = null; });
      }
      c.add(zone);
    }
    const by = y + h - 82;
    if (pages > 1) {
      cardButton(this, c, x + 40, by, 160, 56, '◀', () => this.openPicker(row, page - 1), { disabled: page === 0, size: 24 });
      cardButton(this, c, x + w - 200, by, 160, 56, '▶', () => this.openPicker(row, page + 1), { disabled: page >= pages - 1, size: 24 });
      c.add(cardText(this, GAME_WIDTH / 2, by - 22, `${page + 1}/${pages}`, { size: 22, bold: true, color: '#f3e4bd', originX: 0.5, originY: 0.5 }));
    }
    cardButton(this, c, GAME_WIDTH / 2 - 110, by, 220, 56, 'Zpět', () => this.closePicker());
    this.picker = c;
  }

  closePicker() {
    this.picker?.destroy();
    this.picker = null;
  }

  confirmDrop(index, item, qty) {
    if (this.modal) return;
    this.modal = openCardModal(this, tr('Zahodit {name}?', { name: tr(item.name) }), [
      tr('Zahodí se celá hromádka ({qty} ks). Tuto akci nejde vrátit.', { qty })
    ], [
      { label: 'Zahodit', danger: true, onClick: () => {
        dropSlot(this.state, index);
        // Okno kořisti znovu: uvolněné místo se započítá (kořist se vejde a je vybraná).
        this.scene.restart(this.initData);
      } },
      { label: 'Zpět', onClick: () => this.closeModal() }
    ]);
    this.modal.setDepth(200);
  }

  closeModal() {
    this.modal?.destroy();
    this.modal = null;
  }

  refreshTakeButton() {
    this.takeButton.setDisabled(!this.rows.some((row) => row.selected));
  }

  finish(mode) {
    if (this.closing) return;
    this.closing = true;
    const taken = [];
    const left = [];
    for (const row of this.rows) {
      const take = mode === 'all' ? row.fits : mode === 'selected' ? row.selected : false;
      if (take) {
        const rest = addItem(this.state, row.id, row.qty);
        if (row.qty - rest > 0) taken.push({ id: row.id, qty: row.qty - rest });
        if (rest > 0) left.push({ id: row.id, qty: rest });
      } else {
        left.push({ id: row.id, qty: row.qty });
      }
    }
    const onClose = this.onClose;
    const returnScene = this.returnScene;
    this.scene.stop();
    if (returnScene) this.scene.resume(returnScene);
    onClose?.({ taken, left });
  }
}
