import Phaser from 'phaser';
import spellRows from '../data/spells.json';
import { SaveSystem } from '../systems/SaveSystem.js';
import { applyKarmaShade } from '../systems/KarmaShade.js';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { getSpellManaCost, getEffectiveSpellPower, getSpellDamageMultiplier, spellHealAmount } from '../systems/TalentSystem.js';
import { cardText, cardButton, uiWindow, uiTitle, uiSection } from '../ui/fantasyCard.js';
import { tr } from '../i18n/lang.js';
import { getItem } from '../data/items.js';
import { ENCHANT_STATS, ENCHANT_TIERS } from '../data/enchanting.js';
import { hasEnchanting, enchantingRank, enchantTargets, canEnchant, applyEnchant, SLOT_LIMIT_REASON } from '../systems/EnchantSystem.js';
import { getItemCount } from '../systems/InventorySystem.js';
import { MAX_MASTERY_LEVEL, EVENT_SCHOOLS, schoolTeacher, spellLessonPrice } from '../systems/MagicMasterySystem.js';
import { changeMonsterBond } from '../systems/MonsterBondSystem.js';
import { askName } from '../ui/nameInput.js';
import { TILE_SIZE } from '../data/tiles.js';
import { hasTeleport, nearestStone, TELEPORT_COST, canPayTeleport, payTeleport, customStoneLimit, customStones, canBuildStone, buildStone, removeStone, CUSTOM_STONE_COST, stoneReachable } from '../systems/TeleportSystem.js';

// Kniha kouzel (karta hrdiny → tlačítko Kniha kouzel, nebo klik na školu magie): kouzla školy
// seřazená jako v souboji – útočná podle úrovně školy, potom podpůrná. U každého cena many,
// síla, cíle (jeden / více / plocha / všichni / celá parta), živelný efekt a popis.

const W = 1640;
const H = 920;
const X = GAME_WIDTH / 2 - W / 2;
const Y = GAME_HEIGHT / 2 - H / 2;

export const SPELL_SCHOOLS = [
  { id: 'fire', name: 'Oheň', role: 'silné útoky', color: '#ff9a5a', locked: 'Naučí tě starý Kasim v karavanním hostinci (Sandwraith).' },
  { id: 'water', name: 'Voda', role: 'léčení a oslabení', color: '#7fc8ff', locked: 'Naučí tě rybář Ota ve Verdant Forest (za Běžnou perlu).' },
  { id: 'earth', name: 'Země', role: 'zbroj pro partu', color: '#d8b46a', locked: 'Naučí tě poustevník ve Stonehelmu (za Zemní jádro).' },
  { id: 'air', name: 'Vzduch', role: 'rychlost a tahy', color: '#bff0e8', locked: 'Vzduch tě naučí Mág.' },
  { id: 'light', name: 'Světlo', role: 'záře a posílení', color: '#ffe38a', locked: 'Probudí se v tobě během příběhu.' },
  { id: 'dark', name: 'Temná magie', role: 'síla za cenu duše', color: '#c9a6ff', locked: 'Probudí se v tobě během příběhu.' }
];
const STATUS_NAMES = { burn: 'spálení', freeze: 'zmrazení', stun: 'omráčení', paralysis: 'paralýza', curse: 'prokletí', poison: 'otrava' };
const STAT_NAMES = { defense: 'Zbroj', armor: 'Zbroj', speed: 'Tempo', attack: 'Síla', range: 'dosah', all: 'všechny statistiky' };

export default class SpellbookScene extends Phaser.Scene {
  constructor() {
    super('Spellbook');
  }

  create(data) {
    this.state = data?.state ?? SaveSystem.load();
    this.returnScene = data?.returnScene ?? null;
    this.closing = false;
    if (!this.state) {
      this.close();
      return;
    }
    this.state.spellbook ??= [];
    this.state.magicMastery ??= {};
    this.school = SPELL_SCHOOLS.some((s) => s.id === data?.school) || data?.school === 'enchant' || data?.school === 'teleport' ? data.school : this.firstOpenSchool();
    this.message = '';
    // Očarování: vybraný stupeň, statistika, strana seznamu a poslední hláška.
    this.enchant = { tier: 1, stat: 'intellect', page: 0, message: '', color: '#dbe6f3' };

    uiWindow(this, X, Y, W, H, { shade: 0.6 });
    uiTitle(this, X + 36, Y + 22, 'Kniha kouzel', { icon: 'book', size: 34 });
    this.layer = this.add.container(0, 0);
    cardButton(this, null, X + W - 36 - 220, Y + H - 82, 220, 58, 'Zavřít (ESC)', () => this.close(), { danger: true, size: 22 });

    this.onKey = (event) => {
      if (event.repeat) return;
      if (event.code === 'Escape' || event.code === 'KeyK') this.close();
      // Šipky nahoru / dolů = další škola.
      const index = SPELL_SCHOOLS.findIndex((s) => s.id === this.school);
      if (event.code === 'ArrowDown' || event.code === 'ArrowUp') {
        const next = (index + (event.code === 'ArrowDown' ? 1 : SPELL_SCHOOLS.length - 1)) % SPELL_SCHOOLS.length;
        this.school = SPELL_SCHOOLS[next].id;
        this.refresh();
      }
    };
    this.time.delayedCall(200, () => this.input.keyboard.on('keydown', this.onKey));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.off('keydown', this.onKey));
    this.refresh();
  }

  mastery(school) {
    const m = this.state.magicMastery?.[school] ?? {};
    return { level: Number(m.level) || 0, unlocked: m.unlocked !== false && (Number(m.level) || 0) > 0 };
  }

  firstOpenSchool() {
    return SPELL_SCHOOLS.find((s) => this.mastery(s.id).unlocked)?.id ?? 'air';
  }

  text(x, y, value, opts = {}) {
    const t = cardText(this, x, y, value, { size: 20, ...opts });
    if (opts.maxWidth && t.width > opts.maxWidth) t.setScale(opts.maxWidth / t.width);
    this.layer.add(t);
    return t;
  }

  refresh() {
    this.layer.removeAll(true);
    this.text(X + W - 280, Y + 32, tr("Mana {v} / {v2}", { v: tr(this.state.mp ?? 0), v2: tr(this.state.maxMp ?? 0) }), { size: 22, bold: true, color: '#8fd3ff', originX: 1 });

    // Školy vlevo, pod nimi Teleport a Očarování.
    this.layer.add(uiSection(this, X + 20, Y + 84, 330, H - 188));
    const STEP = 88;
    SPELL_SCHOOLS.forEach((school, i) => {
      const m = this.mastery(school.id);
      const label = `${tr(school.name)}\n${m.unlocked ? tr("úroveň {level} / {max}", { level: tr(m.level), max: MAX_MASTERY_LEVEL }) : tr('zamčená škola')}`;
      const b = cardButton(this, null, X + 40, Y + 100 + i * STEP, 290, 80, label, () => { this.school = school.id; this.message = ''; this.refresh(); },
        { size: 20, active: this.school === school.id });
      for (const o of b.objects) this.layer.add(o);
    });
    const extra = [
      { id: 'teleport', label: `${tr('Teleport')}\n${hasTeleport(this.state) ? tr('magické kameny') : tr('aktivuj magický kámen')}` },
      { id: 'enchant', label: `${tr('Očarování')}\n${hasEnchanting(this.state) ? tr('výbava a zbraně') : tr('talent Kouzelníka')}` }
    ];
    extra.forEach((entry, i) => {
      const b = cardButton(this, null, X + 40, Y + 100 + (SPELL_SCHOOLS.length + i) * STEP, 290, 80, entry.label, () => { this.school = entry.id; this.message = ''; this.refresh(); },
        { size: 20, active: this.school === entry.id });
      for (const o of b.objects) this.layer.add(o);
    });
    if (this.school === 'enchant') { this.renderEnchant(); return; }
    if (this.school === 'teleport') { this.renderTeleport(); return; }

    // Kouzla vybrané školy vpravo, podle úrovně.
    const school = SPELL_SCHOOLS.find((s) => s.id === this.school);
    const m = this.mastery(school.id);
    const left = X + 380;
    const width = W - 400;
    this.layer.add(uiSection(this, X + 370, Y + 84, W - 390, H - 188));
    this.text(left + 10, Y + 98, `${tr(school.name)} – ${tr(school.role)}`, { size: 28, bold: true, color: school.color });
    const story = EVENT_SCHOOLS.includes(school.id);
    const levelText = !m.unlocked ? tr(school.locked) : story ? tr('Úroveň {level} / {max} – roste s příběhem', { level: m.level, max: MAX_MASTERY_LEVEL }) : tr('Úroveň školy {level} / {max} – roste sesíláním', { level: m.level, max: MAX_MASTERY_LEVEL });
    this.text(left + width - 20, Y + 104, levelText, { size: 20, color: '#dbe6f3', originX: 1, maxWidth: width - 460 });

    const spells = spellRows.filter((s) => s.school === school.id).sort((a, b) => a.requiredMastery - b.requiredMastery);
    let y = Y + 146;
    this.text(left + 10, y, tr('Útočná kouzla: v souboji Kouzla → škola → cíl. Podpůrná: v souboji z Knihy kouzel nebo klikem na své monstrum. Léčivá kouzla jdou seslat i tady.'), { size: 18, color: '#c6d4e3', maxWidth: width - 30 });
    y += 36;
    for (const spell of spells) {
      this.spellRow(spell, left + 10, y, width - 30, m);
      y += 74;
    }
    if (story) this.text(left + 10, y + 4, tr('Poslední kouzlo dostaneš na úrovni 70 – jen jedno z nich podle toho, jak se rozhodneš.'), { size: 18, color: '#c9b98f', maxWidth: width - 30 });
    if (this.message) this.text(left + 10, Y + H - 140, this.message, { size: 20, bold: true, color: this.messageColor ?? '#7fd67a', maxWidth: width - 300 });
  }

  // Léčivé kouzlo jde seslat i mimo souboj (na monstra v partě).
  healEffect(spell) {
    return (spell.effects ?? []).find((e) => e.type === 'heal') ?? null;
  }

  spellRow(spell, x, y, w, m) {
    const need = Number(spell.requiredMastery) || 0;
    const known = this.state.spellbook.includes(spell.id);
    const ready = m.unlocked && known && m.level >= need;
    // Úroveň školy už stačí, ale kouzlo se musí naučit u učitele školy (za zlato).
    const teacher = m.unlocked && !known && !spell.final && need >= 2 && m.level >= need ? schoolTeacher(this.state, spell.school) : null;
    const state = ready ? 'umíš' : spell.final ? tr('úroveň 70') : !m.unlocked ? 'zamčená škola'
      : teacher ? tr('k naučení · {price} zl.', { price: spellLessonPrice(spell) }) : tr("od úrovně {need}", { need: tr(need) });

    const g = this.add.graphics();
    g.fillStyle(ready ? 0x13233a : 0x0c141e, 0.9).fillRoundedRect(x, y, w, 66, 10);
    g.lineStyle(2, ready ? 0x6b5233 : 0x3a3f46, 1).strokeRoundedRect(x, y, w, 66, 10);
    this.layer.add(g);

    const heal = ready && this.healEffect(spell);
    const right = heal ? 330 : 170;
    this.text(x + 16, y + 6, `${need}. ${tr(spell.name)}`, { size: 21, bold: true, color: ready ? '#f3e4bd' : '#a7b1bb', maxWidth: 300 });
    this.text(x + 330, y + 9, this.describe(spell), { size: 18, color: ready ? '#dbe6f3' : '#a7b1bb', maxWidth: w - 330 - right });
    if (teacher) this.text(x + 16, y + 36, tr('Nauč se ho u: {teacher}', { teacher: tr(teacher) }), { size: 17, bold: true, color: '#ffd76a', maxWidth: w - right - 30 });
    else this.text(x + 16, y + 36, spell.description, { size: 17, color: ready ? '#c6d4e3' : '#8f99a3', maxWidth: w - right - 30 });
    this.text(x + w - 16, y + 22, state, { size: 19, bold: true, color: ready ? '#7fd67a' : teacher ? '#ffd76a' : '#c9b98f', originX: 1 });
    if (heal) {
      const cost = getSpellManaCost(this.state, spell);
      const b = cardButton(this, null, x + w - 300, y + 6, 190, 54, tr('Seslat ({mp} MP)', { mp: cost }), () => this.castOutside(spell), { size: 20, disabled: (this.state.mp ?? 0) < cost });
      for (const o of b.objects) this.layer.add(o);
    }
  }

  // Léčení mimo souboj: na celou partu hned, na jedno monstrum přes výběr.
  castOutside(spell) {
    const cost = getSpellManaCost(this.state, spell);
    if ((this.state.mp ?? 0) < cost) return;
    const heal = this.healEffect(spell);
    const party = (this.state.party ?? []).filter((mon) => mon.stats);
    const apply = (monsters) => {
      const amount = spellHealAmount(this.state, heal);
      const healed = [];
      for (const mon of monsters) {
        const max = Number(mon.stats.vitality) || 1;
        const before = Math.max(0, Number(mon.currentHp) || 0);
        mon.currentHp = Math.min(max, before + amount);
        if (mon.currentHp > before) healed.push(`${mon.name} +${mon.currentHp - before} HP`);
      }
      this.state.mp -= cost;
      if (spell.school === 'light') {
        this.state.karma = (Number(this.state.karma) || 0) + 1;
        applyKarmaShade(this.game, this.state);
        for (const mon of this.state.party ?? []) changeMonsterBond(mon, 1, 'magie Světla');
      }
      SaveSystem.save(this.state);
      this.message = healed.length ? tr('{name}: {list}.', { name: tr(spell.name), list: healed.join(', ') }) : tr('{name}: monstra už jsou zdravá.', { name: tr(spell.name) });
      this.messageColor = '#7fd67a';
      this.refresh();
    };
    if (heal.who === 'allies') { apply(party); return; }
    this.pickMonster(tr('{name} – koho vyléčit?', { name: tr(spell.name) }), party, (mon) => apply([mon]));
  }

  // Jednoduchý výběr monstra z party (překryv nad knihou).
  pickMonster(title, monsters, onPick) {
    const objects = [];
    const close = () => { objects.forEach((o) => o.destroy()); this.picker = null; };
    const w = 640;
    const h = 150 + monsters.length * 66 + 70;
    const px = GAME_WIDTH / 2 - w / 2;
    const py = GAME_HEIGHT / 2 - h / 2;
    const shade = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x02060a, 0.55).setOrigin(0).setInteractive().setDepth(50);
    const g = this.add.graphics().setDepth(51);
    g.fillStyle(0x0d1d33, 0.97).fillRoundedRect(px, py, w, h, 16).lineStyle(3, 0x7fc8ff, 1).strokeRoundedRect(px, py, w, h, 16);
    objects.push(shade, g, cardText(this, px + w / 2, py + 26, title, { size: 26, bold: true, color: '#bfe6ff', originX: 0.5 }).setDepth(52));
    monsters.forEach((mon, i) => {
      const label = `${mon.name} – ${Math.max(0, Number(mon.currentHp) || 0)} / ${mon.stats.vitality} HP`;
      const b = cardButton(this, null, px + 40, py + 84 + i * 66, w - 80, 56, label, () => { close(); onPick(mon); }, { size: 21 });
      b.objects.forEach((o) => { o.setDepth?.(53); objects.push(o); });
    });
    const cancel = cardButton(this, null, px + w / 2 - 110, py + h - 74, 220, 56, 'Zrušit', close, { size: 21, danger: true });
    cancel.objects.forEach((o) => { o.setDepth?.(53); objects.push(o); });
    this.picker = objects;
  }

  // ------------------------------------------------------------ Teleport
  // Hrdina musí stát venku ve světě (Kniha kouzel otevřená z karty hrdiny nad světem).
  worldScene() {
    const hero = this.scene.get(this.returnScene);
    const fromWorld = this.returnScene === 'World' || hero?.returnScene === 'World';
    const world = this.scene.get('World');
    return fromWorld && world?.player ? world : null;
  }

  renderTeleport() {
    const left = X + 380;
    const width = W - 400;
    this.layer.add(uiSection(this, X + 370, Y + 84, W - 390, H - 188));
    this.text(left + 10, Y + 98, tr('Teleport'), { size: 28, bold: true, color: '#9fe6ff' });
    const world = this.worldScene();
    const region = this.state.region || 'Greenvale';
    const tile = world ? { x: Math.floor(world.player.x / TILE_SIZE), y: Math.floor(world.player.y / TILE_SIZE) } : null;
    const crystals = getItemCount(this.state, TELEPORT_COST.item);
    const crystalName = tr(getItem(TELEPORT_COST.item)?.name ?? TELEPORT_COST.item);
    const enoughMana = canPayTeleport(this.state);
    this.text(left + width - 20, Y + 104, tr('Cena teleportu: {qty}× {item} (máš {have})', { qty: TELEPORT_COST.qty, item: crystalName, have: crystals }), { size: 20, color: enoughMana ? '#dbe6f3' : '#ffb3a0', originX: 1 });
    let y = Y + 146;

    // Všeobecný teleport.
    this.text(left + 10, y, tr('K nejbližšímu magickému kameni'), { size: 22, bold: true, color: '#ffe7ae' });
    y += 34;
    const nearest = tile ? nearestStone(this.state, region, tile.x, tile.y) : null;
    const info = !hasTeleport(this.state) ? tr('Odemkne se, až aktivuješ první magický kámen.')
      : !world ? tr('Teleport funguje jen venku ve světě.')
      : nearest ? tr('Cíl: {label}.', { label: tr(nearest.label ?? nearest.region) }) : '';
    this.text(left + 10, y, info, { size: 19, color: '#dbe6f3', maxWidth: width - 300 });
    const go = cardButton(this, null, left + width - 270, y - 12, 240, 56, 'Přenést se', () => this.teleportTo(nearest), { size: 20, disabled: !nearest || !world || !enoughMana });
    for (const o of go.objects) this.layer.add(o);
    y += 70;

    // Přemístění – vlastní kameny.
    const limit = customStoneLimit(this.state);
    const stones = customStones(this.state);
    this.text(left + 10, y, tr('Přemístění – vlastní kameny ({n} / {limit})', { n: stones.length, limit }), { size: 22, bold: true, color: '#ffe7ae' });
    y += 34;
    if (!limit) {
      this.text(left + 10, y, tr('Vlastní kameny odemkne talent Kouzelníka Přemístění (stupeň Užitková magie). Každá hodnost = 1 kámen.'), { size: 19, color: '#dbe6f3', maxWidth: width - 40 });
    } else {
      for (const stone of stones) {
        const g = this.add.graphics();
        g.fillStyle(0x13233a, 0.9).fillRoundedRect(left + 10, y, width - 30, 66, 10).lineStyle(2, 0x6b5233, 1).strokeRoundedRect(left + 10, y, width - 30, 66, 10);
        this.layer.add(g);
        this.text(left + 26, y + 8, stone.name, { size: 21, bold: true, color: '#ffd76a', maxWidth: width - 560 });
        this.text(left + 26, y + 38, tr('{region} ({x}, {y})', { region: tr(stone.region), x: stone.x, y: stone.y }), { size: 17, color: '#9fb3c8' });
        const tp = cardButton(this, null, left + width - 470, y + 6, 240, 54, 'Přenést se', () => this.teleportTo(stone), { size: 20, disabled: !world || !enoughMana || !stoneReachable(this.state, stone) });
        const rm = cardButton(this, null, left + width - 220, y + 6, 190, 54, 'Zbourat', () => { removeStone(this.state, stone.id); SaveSystem.save(this.state); this.message = tr('Kámen {name} je zbouraný.', { name: stone.name }); this.messageColor = '#ffb3a0'; this.refresh(); }, { size: 20, danger: true });
        for (const o of [...tp.objects, ...rm.objects]) this.layer.add(o);
        y += 74;
      }
      const check = canBuildStone(this.state);
      const have = getItemCount(this.state, CUSTOM_STONE_COST.item);
      const costText = tr('{qty}× {item} (máš {have})', { qty: CUSTOM_STONE_COST.qty, item: tr(getItem(CUSTOM_STONE_COST.item)?.name ?? CUSTOM_STONE_COST.item), have });
      const why = !world ? tr('Kámen jde postavit jen venku ve světě.') : check.reason === 'limit' ? tr('Máš všechny kameny – další hodnost talentu přidá další, nebo jeden zbourej.') : check.reason === 'items' ? tr('Chybí suroviny: {cost}.', { cost: costText }) : tr('Cena: {cost}.', { cost: costText });
      this.text(left + 10, y + 16, why, { size: 19, color: check.ok && world ? '#dbe6f3' : '#ffb3a0', maxWidth: width - 340 });
      const build = cardButton(this, null, left + width - 310, y + 4, 280, 56, 'Postavit kámen tady', () => this.buildStoneHere(world, region, tile), { size: 20, disabled: !check.ok || !world });
      for (const o of build.objects) this.layer.add(o);
    }
    if (this.message) this.text(left + 10, Y + H - 140, this.message, { size: 20, bold: true, color: this.messageColor ?? '#7fd67a', maxWidth: width - 300 });
  }

  buildStoneHere(world, region, tile) {
    if (!world || !tile) return;
    askName(this, {
      title: 'Pojmenuj magický kámen',
      current: '',
      fallback: tr('Kámen {n}', { n: customStones(this.state).length + 1 }),
      fallbackLabel: 'Výchozí jméno',
      maxLength: 20,
      onDone: (name) => {
        const stone = buildStone(this.state, { region, x: tile.x, y: tile.y, name: name || tr('Kámen {n}', { n: customStones(this.state).length + 1 }) });
        if (!stone) return;
        SaveSystem.save(this.state);
        world.refreshCustomStones?.();
        this.message = tr('Magický kámen {name} stojí. Přeneseš se k němu odkudkoli venku.', { name: stone.name });
        this.messageColor = '#7fd67a';
        this.refresh();
      }
    });
  }

  teleportTo(target) {
    const world = this.worldScene();
    if (!target || !world || !canPayTeleport(this.state)) return;
    payTeleport(this.state);
    SaveSystem.save(this.state);
    this.closing = true;
    this.scene.stop();
    if (this.returnScene && this.returnScene !== 'World') this.scene.stop(this.returnScene);
    this.scene.resume('World');
    world.teleportToStone({ region: target.region, x: target.x, y: target.y });
  }

  // ------------------------------------------------------------ Očarování
  renderEnchant() {
    const e = this.enchant;
    const left = X + 380;
    const width = W - 400;
    this.layer.add(uiSection(this, X + 370, Y + 84, W - 390, H - 188));
    this.text(left + 10, Y + 98, tr('Očarování – zbraně a výbava'), { size: 28, bold: true, color: '#c9a6ff' });
    if (!hasEnchanting(this.state)) {
      this.text(left + 10, Y + 150, tr('Očarování odemkne talent Kouzelníka Očarování (stupeň Mistrovské sesílání, jen hlavní specializace Kouzelník). Každá hodnost odemkne další stupeň I–V.'), { size: 21, color: '#dbe6f3', wrap: width - 40 });
      return;
    }
    this.text(left + 10, Y + 136, tr('Jeden enchant na kus. Nový enchant nahradí starý, odstranit nejde. Tržní cena se nemění, zákazníci tvého obchodu zaplatí o 25 % víc.'), { size: 18, color: '#c6d4e3', wrap: width - 40 });

    // Stupně I–V: hodnost talentu N odemkne stupeň N, navíc úroveň hrdiny (zamčené jdou prohlédnout).
    const level = Number(this.state.level) || 1;
    const rank = enchantingRank(this.state);
    const tw = Math.floor((width - 20 - 4 * 12) / 5);
    ENCHANT_TIERS.forEach((tier, i) => {
      const label = rank >= tier.tier && level >= tier.level ? tr('Stupeň {roman}', { roman: tier.roman }) : tr('Stupeň {roman} 🔒', { roman: tier.roman });
      const b = cardButton(this, null, left + 10 + i * (tw + 12), Y + 180, tw, 56, label, () => { e.tier = tier.tier; e.message = ''; this.refresh(); },
        { size: 20, active: e.tier === tier.tier });
      for (const o of b.objects) this.layer.add(o);
    });
    const tier = ENCHANT_TIERS[e.tier - 1];
    const mats = Object.entries(tier.cost).map(([id, need]) => {
      const have = getItemCount(this.state, id);
      return `${tr(getItem(id)?.name ?? id)} ${have}/${need}`;
    }).join(', ');
    const ok = (cond) => (cond ? '#7fd67a' : '#ff9a8a');
    this.text(left + 10, Y + 246, tr('Hodnost talentu {need} (máš {rank})', { need: tier.tier, rank }), { size: 18, color: ok(rank >= tier.tier) });
    this.text(left + 290, Y + 246, tr('Úroveň hrdiny {need} (máš {level})', { need: tier.level, level }), { size: 18, color: ok(level >= tier.level) });
    this.text(left + 590, Y + 246, tr('Mana {mana} · {mats}', { mana: tier.mana, mats }), { size: 18, color: '#dbe6f3', maxWidth: width - 610 });

    // Statistiky.
    // Dvě řady (4 + 3), písmo 20.
    const sw = Math.floor((width - 20 - 3 * 12) / 4);
    ENCHANT_STATS.forEach((stat, i) => {
      const b = cardButton(this, null, left + 10 + (i % 4) * (sw + 12), Y + 280 + Math.floor(i / 4) * 64, sw, 56, `${tr(stat.label)} +${stat.values[tier.tier - 1]}${stat.pct ? ' %' : ''}`, () => { e.stat = stat.id; e.message = ''; this.refresh(); },
        { size: 20, active: e.stat === stat.id });
      for (const o of b.objects) this.layer.add(o);
    });

    // Předměty: nasazená výbava a výbava v inventáři.
    const targets = enchantTargets(this.state);
    const per = 4;
    const pages = Math.max(1, Math.ceil(targets.length / per));
    e.page = Math.min(e.page, pages - 1);
    let y = Y + 418;
    if (!targets.length) this.text(left + 10, y, tr('Nemáš žádnou výbavu, kterou jde očarovat.'), { size: 20, color: '#a7b1bb' });
    for (const target of targets.slice(e.page * per, (e.page + 1) * per)) {
      const g = this.add.graphics();
      g.fillStyle(0x13233a, 0.9).fillRoundedRect(left + 10, y, width - 30, 62, 10).lineStyle(2, 0x6b5233, 1).strokeRoundedRect(left + 10, y, width - 30, 62, 10);
      this.layer.add(g);
      const where = target.where === 'equip' ? tr('nasazeno') : target.qty > 1 ? tr('inventář ({n} ks)', { n: target.qty }) : tr('inventář');
      this.text(left + 26, y + 8, target.item.name, { size: 20, bold: true, color: target.item.enchant ? '#c9a6ff' : '#f3e4bd', maxWidth: width - 300 });
      this.text(left + 26, y + 36, `${where}${target.item.enchant ? ` · ${tr('očarováno')}` : ''}`, { size: 16, color: '#9fb3c8' });
      const check = canEnchant(this.state, e.stat, e.tier, target);
      const b = cardButton(this, null, left + width - 230, y + 4, 200, 54, target.item.enchant ? 'Předělat' : 'Očarovat', () => this.castEnchant(target), { size: 20, disabled: !check.ok });
      for (const o of b.objects) this.layer.add(o);
      y += 70;
    }
    if (pages > 1) {
      const py = Y + 418 + per * 70;
      for (const o of cardButton(this, null, left + width / 2 - 200, py, 120, 54, '◀', () => { e.page = (e.page + pages - 1) % pages; this.refresh(); }, { size: 22 }).objects) this.layer.add(o);
      this.text(left + width / 2, py + 27, `${e.page + 1} / ${pages}`, { size: 20, color: '#cfe2f5', originX: 0.5, originY: 0.5 });
      for (const o of cardButton(this, null, left + width / 2 + 80, py, 120, 54, '▶', () => { e.page = (e.page + 1) % pages; this.refresh(); }, { size: 22 }).objects) this.layer.add(o);
    }
    // Proč nejde očarovat / výsledek.
    const reason = e.message || (targets.length ? canEnchant(this.state, e.stat, e.tier).reason ?? SLOT_LIMIT_REASON[e.stat] ?? '' : '');
    if (reason) this.text(left + 10, Y + H - 140, tr(reason), { size: 19, bold: Boolean(e.message), color: e.message ? e.color : '#ffb3a0', maxWidth: width - 300 });
  }

  castEnchant(target) {
    const e = this.enchant;
    const result = applyEnchant(this.state, target, e.stat, e.tier);
    if (!result.ok) { e.message = result.reason; e.color = '#ffb3a0'; this.refresh(); return; }
    SaveSystem.save(this.state);
    e.message = tr('Očarováno: {name}.', { name: tr(result.item.name) });
    e.color = '#c9a6ff';
    this.refresh();
  }

  // Krátký přehled: MP · síla · cíle · efekty.
  describe(spell) {
    const parts = [`${getSpellManaCost(this.state, spell)} MP`];
    const sp = getEffectiveSpellPower(this.state);
    const who = spell.targets === 'all' ? (spell.targetType === 'ally' ? tr('celá parta') : tr('všichni nepřátelé'))
      : spell.random ? tr('{n} náhodní nepřátelé', { n: spell.targets }) : spell.targets > 1 ? tr('{n} cíle', { n: spell.targets })
      : spell.targetType === 'ally' ? tr('1 monstrum') : tr('1 cíl');
    parts.push(who);
    if (spell.damage > 0) {
      const power = Math.max(1, Math.floor((spell.damage + sp / 2) * getSpellDamageMultiplier(this.state, spell.school)));
      parts.push(tr("poškození {damage} (teď ~{power})", { damage: tr(spell.damage), power: tr(power) }));
    }
    if (spell.statusEffect) {
      const e = spell.statusEffect;
      parts.push(e.damage ? tr('{status} {n} tahy, {damage}/tah', { status: tr(STATUS_NAMES[e.id] ?? e.id), n: e.duration, damage: e.damage }) : `${tr(STATUS_NAMES[e.id] ?? e.id)} ${Math.round(e.chance * 100)} %`);
    }
    for (const e of spell.effects ?? []) {
      if (e.type === 'heal') parts.push(`+${e.amount} HP${tr(' (teď ~{v})', { v: tr(spellHealAmount(this.state, e)) })}`);
      else if (e.type === 'mod') parts.push(`${e.who === 'enemies' ? tr('nepřátelé') + ' ' : ''}${e.amount > 0 ? '+' : '−'}${Math.abs(e.amount)} ${tr(STAT_NAMES[e.stat] ?? e.stat)}`);
      else if (e.type === 'hurt') parts.push(tr('tvoje monstra −{n} HP', { n: e.amount }));
      else if (e.type === 'extraTurn') parts.push(tr('tah navíc'));
    }
    return parts.join(' · ');
  }

  close() {
    if (this.closing) return;
    this.closing = true;
    if (this.state) SaveSystem.save(this.state);
    this.scene.stop();
    if (this.returnScene) this.scene.resume(this.returnScene);
  }
}
