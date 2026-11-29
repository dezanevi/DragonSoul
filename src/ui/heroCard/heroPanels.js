import { cardText, drawBarFill } from './cardText.js';
import { FIELDS, MAGIC_SCHOOLS } from './cardLayout.js';
import FantasyButton from './FantasyButton.js';
import { getItemCount } from '../../systems/InventorySystem.js';
import { magicStateKey, spriteState } from './heroButtonSprites.js';
import { tr } from '../../i18n/lang.js';
import { heroXpToNext } from '../../systems/HeroProgressionSystem.js';

// Karty magických škol: plocha karty, velikost obrázku stavu a ukazatel zkušeností v něm.
const MAGIC_CARD = { y: 437, h: 136, spriteW: 104, spriteH: 122, barY: 547, barW: 66, barH: 12 };
import { getHeroSpeed, getHeroLuck, getHeroCharisma, getHeroIntellect, intellectBonusPoints, MANA_PER_INTELLECT } from '../../systems/HeroStatsSystem.js';
import { getEffectiveSpellPower, getTalentBonuses } from '../../systems/TalentSystem.js';
import {
  getMovementMultiplier, normalizeCharisma, heroStatSources, HERO_STAT_MAX, CHARISMA_MAX_LEVEL, critChance, lootMultiplier,
  luckGatherBonus, luckRareBonus, luckChanceBonus, npcBuyMultiplier, npcSellMultiplier, ownShopMultiplier, charismaTameBonus
} from '../../systems/HeroStatsSystem.js';
import { gearBonus, gearBreakdown } from '../../systems/SmithingSystem.js';

// Panely záložky Hrdina, které jen zobrazují data ze stavu hry.
// Nic nepočítají – hodnoty berou tak, jak je uložily herní systémy.

// Bonus výbavy (% z SmithingSystem) k řádkům: hrdina (jen Rychlost) a velitelské statistiky.
const HERO_GEAR = [null, null, 'speed', null, null];
const COMMANDER_GEAR = ['attack', 'aether', 'defense', 'resolve'];

const number = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};


// Jméno, úroveň, zkušenosti a mana.
export class HeroOverview {
  constructor(scene, parent) {
    this.bars = scene.add.graphics();
    parent.add(this.bars);

    this.name = cardText(scene, parent, FIELDS.name.x, FIELDS.name.y, '', { size: 34 });
    this.level = cardText(scene, parent, FIELDS.level.x, FIELDS.level.y, '', { size: 32 });
    this.exp = cardText(scene, parent, FIELDS.expText.x, FIELDS.expText.y, '', {
      size: 22,
      originX: 1
    });
    this.mana = cardText(scene, parent, FIELDS.manaText.x, FIELDS.manaText.y, '', {
      size: 22,
      originX: 1,
      color: '#bfe6ff'
    });
  }

  refresh(state) {
    const level = Math.max(1, number(state.level, 1));
    const exp = Math.max(0, number(state.exp));
    const expNeeded = heroXpToNext(level); // stejné pravidlo jako postup po boji (HeroProgressionSystem)
    const mp = Math.max(0, number(state.mp));
    const maxMp = Math.max(0, number(state.maxMp));

    this.name.setText(state.playerName || 'Arion');
    this.level.setText(level);
    this.exp.setText(`${exp} / ${expNeeded}`);
    this.mana.setText(`${mp} / ${maxMp}`);

    this.bars.clear();
    drawBarFill(this.bars, FIELDS.expBar, exp / Math.max(1, expNeeded), 0xd99a22, 0xffe08a);
    drawBarFill(this.bars, FIELDS.manaBar, maxMp > 0 ? mp / maxMp : 0, 0x1f7fe0, 0x8fd2ff);
  }
}

// Statistiky hrdiny a velitelské statistiky.
export class HeroStats {
  constructor(scene, parent, tooltip = null) {
    const style = { size: 28, originX: 1, color: '#fff2c4' };
    this.tooltip = tooltip;
    this.state = null;
    // Najetí na řádek statistiky ukáže, co dělá (zóny přes celý řádek panelu).
    const HERO_ROW = { x: 712, w: 340 };
    const COMMANDER_ROW = { x: 1116, w: 368 };
    const addZones = (rows, area, kind) => rows.forEach((y, index) => {
      const rectArea = { x: area.x, y: y - 20, w: area.w, h: 40 };
      const zone = scene.add.zone(rectArea.x, rectArea.y, rectArea.w, rectArea.h).setOrigin(0).setInteractive();
      zone.on('pointerover', () => this.showTip(kind, index, rectArea));
      zone.on('pointerout', () => this.tooltip?.hide());
      parent.add(zone);
    });
    addZones(FIELDS.heroStats.rows, HERO_ROW, 'hero');
    addZones(FIELDS.commanderStats.rows, COMMANDER_ROW, 'commander');

    this.heroValues = FIELDS.heroStats.rows.map((y) =>
      cardText(scene, parent, FIELDS.heroStats.x, y, '', style)
    );
    this.commanderValues = FIELDS.commanderStats.rows.map((y) =>
      cardText(scene, parent, FIELDS.commanderStats.x, y, '', style)
    );
    // Zelené „+N“ z výbavy vpravo od hodnoty (hodnota se posune doleva).
    const bonusStyle = { size: 24, originX: 1, color: '#7fe08a' };
    this.heroBonus = FIELDS.heroStats.rows.map((y) => cardText(scene, parent, FIELDS.heroStats.x, y, '', bonusStyle));
    this.commanderBonus = FIELDS.commanderStats.rows.map((y) => cardText(scene, parent, FIELDS.commanderStats.x, y, '', bonusStyle));
  }

  // Bonus z výbavy: % a z toho číslo (hodnota × %).
  gearPart(stat, value) {
    const pctValue = gearBonus(this.state, stat);
    return { pct: pctValue, plus: Math.round((Math.max(0, value) * pctValue) / 100), rows: gearBreakdown(this.state, stat) };
  }

  gearLines(stat, value) {
    const g = this.gearPart(stat, value);
    if (!g.pct) return ['Výbava: žádný bonus.'];
    const fmt = (v) => `${v}`.replace('.', ',');
    return [tr("Výbava: +{fmt} % → +{plus} (zelené číslo).", { fmt: tr(fmt(g.pct)), plus: tr(g.plus) }), ...g.rows.map((r) => `  • ${r.name}: +${fmt(r.value)} %`)];
  }

  // Tooltip statistiky: aktuální účinek v boji / ve hře, účinek po zlepšení o 1 bod a strop.
  showTip(kind, index, area) {
    const state = this.state;
    if (!this.tooltip || !state) return;
    const pct = (value) => `${Math.round(value * 10) / 10}`.replace('.', ',');
    const capped = (perPoint, cap) => (points) => Math.min(cap, Math.max(0, points - 1) * perPoint);
    if (kind === 'hero') {
      const sp = getEffectiveSpellPower(state);
      const speed = number(state.speed, 1);
      const luck = getHeroLuck(state);
      const charisma = getHeroCharisma(state);
      const cha = normalizeCharisma(state);
      const sources = (stat) => {
        const rows = heroStatSources(state, stat).filter((r) => r.value);
        return rows.length ? ['Zdroje:', ...rows.map((r) => `  • ${r.label}: +${r.value}`)] : ['Zdroje: zatím žádné.'];
      };
      const speedOf = capped(2, 50);
      const next = (now, after, cap, unit) => (now >= cap
        ? tr("Maximum: {pct} {unit} je dosažené, další body už nic nepřidají.", { pct: tr(pct(cap)), unit: tr(unit) })
        : tr("Po +1 bodu: {pct} {unit}{v}.", { pct: tr(pct(after)), unit: tr(unit), v: tr(after >= cap ? ' (maximum)' : '') }));
      const tips = [
        ['Intelekt', [
          tr("Hodnota {number}.", { number: tr(getHeroIntellect(state)) }),
          tr("Teď: +{mana} max. many a +{sp} Spell Power (každý bod nad 5: +{per} many, +1 Spell Power).", { mana: tr(intellectBonusPoints(state) * MANA_PER_INTELLECT), sp: tr(intellectBonusPoints(state)), per: tr(MANA_PER_INTELLECT) }),
          tr("Po +1 bodu: +{per} max. many a +1 Spell Power. Bez stropu.", { per: tr(MANA_PER_INTELLECT) }),
          ...sources('intellect')
        ]],
        ['Spell Power', [
          tr("Hodnota {sp}.", { sp: tr(sp) }),
          tr("Teď: kouzla hrdiny +{v} k poškození každého kouzla (polovina Spell Power).", { v: tr(Math.floor(sp / 2)) }),
          tr("Po +1 bodu: +{v} k poškození{v2}. Bez stropu.", { v: tr(Math.floor((sp + 1) / 2)), v2: tr(Math.floor((sp + 1) / 2) === Math.floor(sp / 2) ? ' (zvýší se až každý druhý bod)' : '') }),
          ...sources('spellPower')
        ]],
        ['Rychlost', [
          tr("Hodnota {speed}.", { speed: tr(speed) }),
          tr("Teď: chůze po mapě o {pct} % rychleji (2 % za bod nad 1; jídlo a lektvary navíc – celkem {pct2} %).", { pct: tr(pct(speedOf(speed))), pct2: tr(pct(getMovementMultiplier(state) * 100 - 100)) }),
          next(speedOf(speed), speedOf(speed + 1), 50, '%')
        ]],
        ['Štěstí', [
          tr("Hodnota {luck} / {HERO_STAT_MAX} (maximum). Jen z amuletů, prstenů a pár vzácných předmětů, z jídla a lektvarů – bez úrovní.", { luck: tr(luck), HERO_STAT_MAX: tr(HERO_STAT_MAX) }),
          'Kde se uplatní (za bod):',
          tr("  • kritický zásah monster v souboji: {pct} % (základ 5 % + 1 %, poškození ×1,5)", { pct: tr(pct(critChance(state) * 100)) }),
          tr("  • kořist z monster: +{pct} % (2,5 %)", { pct: tr(pct((lootMultiplier(state) - 1) * 100)) }),
          tr("  • kus navíc při sběru bylin, těžbě a rybolovu: +{pct} % (0,5 %)", { pct: tr(pct(luckGatherBonus(state) * 100)) }),
          tr("  • vzácné noční monstrum: +{pct} % (0,5 %)", { pct: tr(pct(luckRareBonus(state) * 100)) }),
          tr("  • útěk a ochočení v souboji: +{pct} % (1 %, nejvýš 95 %)", { pct: tr(pct(luckChanceBonus(state) * 100)) }),
          ...sources('luck')
        ]],
        ['Charisma', [
          tr("Hodnota {charisma} / {HERO_STAT_MAX} (maximum). Úroveň {level} / {CHARISMA_MAX_LEVEL}{v} – roste s XP Diplomacie, 15. úrovně dosáhneš s Diplomacií 100. Zbytek do 20 dorovnají předměty, jídlo a lektvary.", { charisma: tr(charisma), HERO_STAT_MAX: tr(HERO_STAT_MAX), level: tr(cha.level), CHARISMA_MAX_LEVEL: tr(CHARISMA_MAX_LEVEL), v: tr(cha.level < CHARISMA_MAX_LEVEL ? ` (XP ${Math.floor(cha.exp)} / ${cha.next})` : '') }),
          'Kde se uplatní (za bod):',
          tr("  • nákup u obchodníků: −{pct} % (1 %), výkup +{pct2} % (1 %)", { pct: tr(pct((1 - npcBuyMultiplier(state)) * 100)), pct2: tr(pct((npcSellMultiplier(state) - 1) * 100)) }),
          tr("  • vlastní obchod – zákazníci a šance na prodej: +{pct} % (1,5 %)", { pct: tr(pct((ownShopMultiplier(state) - 1) * 100)) }),
          tr("  • ochočení monster: +{pct} % (0,5 %)", { pct: tr(pct(charismaTameBonus(state) * 100)) }),
          ...sources('charisma')
        ]]
      ];
      const [title, lines] = tips[index];
      const value = [getHeroIntellect(state), sp, getHeroSpeed(state), luck, charisma][index];
      this.tooltip.show(area, title, HERO_GEAR[index] ? [...lines, ...this.gearLines(HERO_GEAR[index], value)] : lines);
      return;
    }
    const talents = getTalentBonuses(state);
    const rows = [
      ['Fyzický útok', number(state.attack), talents.commanderAttack, 'Síle', 'fyzické útoky'],
      ['Magický útok', number(state.magicAttack), talents.commanderMagicAttack, 'Magické síle', 'magické útoky'],
      ['Obrana', number(state.defense), talents.commanderDefense, 'Zbroji', 'obranu proti fyzickým útokům'],
      ['Magická odolnost', number(state.magicResistance), talents.commanderMagicResistance, 'Magické obraně', 'obranu proti magii']
    ];
    const [title, value, talent, stat, what] = rows[index];
    const base = Math.floor(Math.max(0, value) / 5);
    const after = Math.floor(Math.max(0, value + 1) / 5);
    const nextAt = (base + 1) * 5;
    this.tooltip.show(area, title, [
      tr("Hodnota {value} (÷ 5 = {base}{v}).", { value: tr(value), base: tr(base), v: tr(talent ? tr(", talenty +{talent}", { talent: tr(talent) }) : '') }),
      tr("Teď: +{v} k {stat} každého monstra v boji (posílí {what}).", { v: tr(base + talent), stat: tr(stat), what: tr(what) }),
      after > base
        ? tr("Po +1 bodu: +{v} k {stat}.", { v: tr(after + talent), stat: tr(stat) })
        : tr("Po +1 bodu: beze změny – další +1 přidá až hodnota {nextAt}. Bez stropu.", { nextAt: tr(nextAt) }),
      ...this.gearLines(COMMANDER_GEAR[index], value)
    ]);
  }

  refresh(state) {
    this.state = state;
    const hero = [
      getHeroIntellect(state), // včetně výbavy
      getEffectiveSpellPower(state), // včetně talentů Kouzelníka a výbavy
      getHeroSpeed(state), // včetně pasivního bonusu monster v partě
      getHeroLuck(state),
      getHeroCharisma(state)
    ];
    const commander = [
      number(state.attack),
      number(state.magicAttack),
      number(state.defense),
      number(state.magicResistance)
    ];

    // Hodnota + zelené „+N“ z výbavy (rychlost a velitelské statistiky).
    const show = (valueText, bonusText, value, stat, x) => {
      const plus = stat ? this.gearPart(stat, value).plus : 0;
      bonusText.setText(plus ? `+${plus}` : '');
      valueText.setText(value).setX(plus ? x - bonusText.width - 8 : x);
    };
    hero.forEach((value, index) => show(this.heroValues[index], this.heroBonus[index], value, HERO_GEAR[index], FIELDS.heroStats.x));
    commander.forEach((value, index) => show(this.commanderValues[index], this.commanderBonus[index], value, COMMANDER_GEAR[index], FIELDS.commanderStats.x));
  }
}

// Šest magických škol: úroveň v rohu karty a postup v prázdném ukazateli.
// Zamčené školy (odemykají se postupně během hry) jsou ztmavené s nápisem Zamčeno.
export class MagicSchoolsPanel {
  // onSelect(school, info) – klik na školu (zlatý výběr); info = { level, exp, needed, unlocked }.
  constructor(scene, parent, onSelect = null) {
    this.onSelect = onSelect;
    this.selectedId = null;
    this.mastery = {};

    // Výchozí podklad karet škol je namalovaný vysoký, obrázky stavů jsou čtvercové –
    // namalovanou kartu překryje tmavý podklad a přes něj obrázek ve správném stavu.
    const hasSprites = MAGIC_SCHOOLS.every((school) => scene.textures.exists(magicStateKey(school.id, 'normal')));
    this.plates = scene.add.graphics();
    parent.add(this.plates);
    this.sprites = MAGIC_SCHOOLS.map((school) => {
      if (!hasSprites) return null;
      const sprite = scene.add.image(school.x, MAGIC_CARD.y + MAGIC_CARD.h / 2, magicStateKey(school.id, 'normal'));
      sprite.setDisplaySize(MAGIC_CARD.spriteW, MAGIC_CARD.spriteH);
      parent.add(sprite);
      return sprite;
    });

    this.bars = scene.add.graphics();
    this.locks = scene.add.graphics();
    parent.add([this.bars, this.locks]);

    this.buttons = MAGIC_SCHOOLS.map((school, index) =>
      new FantasyButton(scene, parent, { x: school.x - 48, y: MAGIC_CARD.y, w: 96, h: MAGIC_CARD.h }, {
        label: school.label,
        radius: 10,
        drawHover: !hasSprites,
        drawActive: !hasSprites,
        onClick: () => this.select(school.id),
        onStateChange: (button) => this.updateSprite(index, button)
      })
    );

    this.levels = MAGIC_SCHOOLS.map((school) =>
      cardText(scene, parent, school.x, MAGIC_CARD.barY + MAGIC_CARD.barH / 2, '', {
        size: 13,
        originX: 0.5,
        color: '#ffffff',
        strokeThickness: 4
      })
    );
    this.lockLabels = MAGIC_SCHOOLS.map((school) =>
      cardText(scene, parent, school.x, MAGIC_CARD.barY + MAGIC_CARD.barH / 2, 'Zamčeno', {
        size: 13,
        originX: 0.5,
        color: '#c9d3dd',
        strokeThickness: 4
      })
    );
  }

  info(id) {
    const data = this.mastery[id] ?? {};
    const level = Math.max(0, number(data.level));
    return {
      level,
      exp: Math.max(0, number(data.exp)),
      needed: 20 * (level + 1), // pravidlo z MagicMasterySystem
      unlocked: data.unlocked ?? level > 0
    };
  }

  updateSprite(index, button) {
    const sprite = this.sprites?.[index];
    if (!sprite) return;
    const school = MAGIC_SCHOOLS[index];
    const state = spriteState(button, { locked: !this.info(school.id).unlocked, selected: this.selectedId === school.id });
    sprite.setTexture(magicStateKey(school.id, state)).setDisplaySize(MAGIC_CARD.spriteW, MAGIC_CARD.spriteH);
  }

  select(id) {
    this.selectedId = id;
    this.buttons.forEach((button, index) => {
      button.setActive(MAGIC_SCHOOLS[index].id === id);
      this.updateSprite(index, button);
    });
    const school = MAGIC_SCHOOLS.find((s) => s.id === id);
    this.onSelect?.(school, this.info(id));
  }

  refresh(state) {
    this.mastery = state.magicMastery ?? {};

    this.bars.clear();
    this.locks.clear();
    const hasSprites = this.sprites.every(Boolean);

    MAGIC_SCHOOLS.forEach((school, index) => {
      const { level, exp, needed, unlocked } = this.info(school.id);
      this.updateSprite(index, this.buttons[index]);

      this.lockLabels[index].setVisible(!unlocked);
      this.levels[index].setVisible(unlocked);
      if (!unlocked) {
        if (!hasSprites) {
          this.locks.fillStyle(0x04070d, 0.72).fillRoundedRect(school.x - 47, 437, 94, 136, 8);
        }
        return;
      }

      this.levels[index].setText(tr("Úr. {level}", { level: tr(level) }));
      drawBarFill(
        this.bars,
        {
          x: school.x - MAGIC_CARD.barW / 2,
          y: MAGIC_CARD.barY,
          w: MAGIC_CARD.barW,
          h: MAGIC_CARD.barH
        },
        exp / needed,
        0x7a5cff,
        0xd6c8ff
      );
    });
  }
}

// Zlato, oblast a magické kameny.
export class GameInfoPanel {
  constructor(scene, parent) {
    this.gold = cardText(scene, parent, FIELDS.gold.x, FIELDS.gold.y, '', {
      size: 32,
      originX: 1,
      color: '#ffd76a'
    });
    this.region = cardText(scene, parent, FIELDS.region.x, FIELDS.region.y, '', {
      size: 26,
      color: '#ffffff'
    });
    this.stones = cardText(scene, parent, FIELDS.magicStones.x, FIELDS.magicStones.y, '', {
      size: 32,
      originX: 1,
      color: '#bfe6ff'
    });
    this.stonesDetail = cardText(
      scene,
      parent,
      FIELDS.magicStonesDetail.x,
      FIELDS.magicStonesDetail.y,
      '',
      { size: 20, color: '#d8e7f5', bold: false }
    );
  }

  refresh(state) {
    const crystals = getItemCount(state, 'basic_crystal');
    // Počet aktivovaných magických kamenů (teleport, WorldScene).
    const stones = (state.magicStoneSites ?? []).length;

    this.gold.setText(Math.max(0, number(state.gold)));
    this.region.setText(state.region || 'Greenvale');
    this.stones.setText(number(stones));
    this.stonesDetail.setText(tr("Základní krystaly: {crystals}", { crystals: tr(crystals) }));
  }
}
