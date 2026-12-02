import Phaser from 'phaser';
import spellRows from '../data/spells.json';
import { SaveSystem } from '../systems/SaveSystem.js';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { getSpellManaCost, getEffectiveSpellPower, getSpellDamageMultiplier, spellHealAmount } from '../systems/TalentSystem.js';
import { cardText, cardButton, uiWindow, uiTitle, uiSection } from '../ui/fantasyCard.js';
import { tr } from '../i18n/lang.js';
import { getItem } from '../data/items.js';
import { ENCHANT_STATS, ENCHANT_TIERS } from '../data/enchanting.js';
import { hasEnchanting, enchantingRank, enchantTargets, canEnchant, applyEnchant, SLOT_LIMIT_REASON } from '../systems/EnchantSystem.js';
import { getItemCount } from '../systems/InventorySystem.js';

// Kniha kouzel (karta hrdiny → tlačítko Kniha kouzel, nebo klik na školu magie): kouzla školy
// seřazená jako v souboji – útočná podle úrovně školy, potom podpůrná. U každého cena many,
// síla, cíle (jeden / více / plocha / všichni / celá parta), živelný efekt a popis.

const W = 1640;
const H = 920;
const X = GAME_WIDTH / 2 - W / 2;
const Y = GAME_HEIGHT / 2 - H / 2;

export const SPELL_SCHOOLS = [
  { id: 'fire', name: 'Oheň', role: 'silné útoky', color: '#ff9a5a' },
  { id: 'water', name: 'Voda', role: 'léčení', color: '#7fc8ff' },
  { id: 'earth', name: 'Země', role: 'obrana spojenců', color: '#d8b46a' },
  { id: 'air', name: 'Vzduch', role: 'rychlost', color: '#bff0e8' },
  { id: 'light', name: 'Světlo', role: 'síla a záře', color: '#ffe38a' },
  { id: 'dark', name: 'Temnota', role: 'prokletí', color: '#c9a6ff' }
];
const STATUS_NAMES = { burn: 'spálení', freeze: 'zmrazení', stun: 'omráčení', paralysis: 'paralýza', curse: 'prokletí', poison: 'otrava' };
const STAT_NAMES = { defense: 'Zbroj', speed: 'Tempo', attack: 'Síla' };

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
    this.school = SPELL_SCHOOLS.some((s) => s.id === data?.school) || data?.school === 'enchant' ? data.school : this.firstOpenSchool();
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

    // Školy vlevo.
    this.layer.add(uiSection(this, X + 20, Y + 84, 330, H - 188));
    SPELL_SCHOOLS.forEach((school, i) => {
      const m = this.mastery(school.id);
      const count = spellRows.filter((s) => s.school === school.id).length;
      const label = `${school.name}\n${m.unlocked ? tr("úroveň {level} · {count} kouzel", { level: tr(m.level), count: tr(count) }) : tr('zamčená škola')}`;
      const b = cardButton(this, null, X + 40, Y + 100 + i * 98, 290, 88, label, () => { this.school = school.id; this.refresh(); },
        { size: 21, active: this.school === school.id });
      for (const o of b.objects) this.layer.add(o);
    });
    // Očarování (talent Kouzelníka) pod školami.
    {
      const label = `${tr('Očarování')}\n${hasEnchanting(this.state) ? tr('výbava a zbraně') : tr('talent Kouzelníka')}`;
      const b = cardButton(this, null, X + 40, Y + 100 + SPELL_SCHOOLS.length * 98, 290, 88, label, () => { this.school = 'enchant'; this.refresh(); },
        { size: 21, active: this.school === 'enchant' });
      for (const o of b.objects) this.layer.add(o);
    }
    if (this.school === 'enchant') { this.renderEnchant(); return; }

    // Kouzla vybrané školy vpravo.
    const school = SPELL_SCHOOLS.find((s) => s.id === this.school);
    const m = this.mastery(school.id);
    const left = X + 380;
    const width = W - 400;
    this.layer.add(uiSection(this, X + 370, Y + 84, W - 390, H - 188));
    this.text(left + 10, Y + 98, `${tr(school.name)} – ${tr(school.role)}`, { size: 28, bold: true, color: school.color });
    this.text(left + width - 20, Y + 104, m.unlocked ? tr("Úroveň školy {level} / 4", { level: tr(m.level) }) : 'Škola je zamčená – odemkne se v průběhu hry.', { size: 20, color: '#dbe6f3', originX: 1 });

    const spells = spellRows.filter((s) => s.school === school.id);
    const attack = spells.filter((s) => (s.targetType ?? 'enemy') === 'enemy');
    const support = spells.filter((s) => s.targetType === 'ally');
    let y = Y + 146;
    const rowH = 70;
    const section = (title, list) => {
      if (!list.length) return;
      this.text(left + 10, y, title, { size: 21, bold: true, color: '#ffe7ae' });
      y += 34;
      for (const spell of list) {
        this.spellRow(spell, left + 10, y, width - 30, m);
        y += rowH;
      }
      y += 8;
    };
    section('Útočná kouzla (v souboji: Kouzla → škola → cíl)', attack);
    section('Podpůrná kouzla (v souboji: klik na své monstrum)', support);
  }

  spellRow(spell, x, y, w, m) {
    const need = Number(spell.requiredMastery) || 0;
    const known = this.state.spellbook.includes(spell.id);
    const ready = m.unlocked && known && m.level >= need;
    const state = !m.unlocked ? 'zamčená škola' : !known || m.level < need ? tr("od úrovně {need}", { need: tr(need) }) : 'umíš';

    const g = this.add.graphics();
    g.fillStyle(ready ? 0x13233a : 0x0c141e, 0.9).fillRoundedRect(x, y, w, 62, 10);
    g.lineStyle(2, ready ? 0x6b5233 : 0x3a3f46, 1).strokeRoundedRect(x, y, w, 62, 10);
    this.layer.add(g);

    this.text(x + 16, y + 6, spell.name, { size: 21, bold: true, color: ready ? '#f3e4bd' : '#a7b1bb', maxWidth: 300 });
    this.text(x + 330, y + 9, this.describe(spell), { size: 18, color: ready ? '#dbe6f3' : '#a7b1bb', maxWidth: w - 520 });
    this.text(x + 16, y + 34, spell.description, { size: 17, color: ready ? '#c6d4e3' : '#8f99a3', maxWidth: w - 200 });
    this.text(x + w - 16, y + 19, state, { size: 19, bold: true, color: ready ? '#7fd67a' : '#c9b98f', originX: 1 });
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
    if (reason) this.text(left + 10, Y + H - 116, tr(reason), { size: 19, bold: Boolean(e.message), color: e.message ? e.color : '#ffb3a0', maxWidth: width - 300 });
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

  // Krátký přehled: MP · síla · cíle · efekt.
  describe(spell) {
    const parts = [`${getSpellManaCost(this.state, spell)} MP`];
    if ((spell.targetType ?? 'enemy') === 'enemy') {
      const power = Math.max(1, Math.floor((spell.damage + getEffectiveSpellPower(this.state) / 2) * getSpellDamageMultiplier(this.state, spell.school)));
      parts.push(tr("poškození {damage} (teď ~{power})", { damage: tr(spell.damage), power: tr(power) }));
      const area = Number(spell.area) || 0;
      parts.push(area > 0 ? tr("plocha {v}×{v2}", { v: tr(area * 2 + 1), v2: tr(area * 2 + 1) }) : spell.targets === 'all' ? tr('všichni nepřátelé') : spell.targets > 1 ? tr("{targets} cíle", { targets: tr(spell.targets) }) : tr('1 cíl'));
      if (spell.statusEffect) parts.push(`${tr(STATUS_NAMES[spell.statusEffect.id] ?? spell.statusEffect.id)} ${Math.round(spell.statusEffect.chance * 100)} %`);
    } else {
      const e = spell.effect ?? {};
      const who = spell.allies === 'all' ? 'celá parta' : '1 spojenec';
      parts.push(e.type === 'heal' ? `+${e.amount} HP${tr(' (teď ~{v})', { v: tr(spellHealAmount(this.state, e)) })}${e.cleanse ? tr(' a odstraní efekty') : ''}` : tr("+{amount} {v} na {duration} tahy", { amount: tr(e.amount), v: tr(STAT_NAMES[e.stat] ?? e.stat), duration: tr(e.duration) }));
      parts.push(who);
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
