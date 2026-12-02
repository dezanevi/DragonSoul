import {
  createMonster,
  migrateMonsterStats,
  calculateStats,
  getMonsterSpecies
} from './MonsterSystem.js';
import {
  createInitialUnlockedRegions,
  normalizeUnlockedRegions
} from './RegionSystem.js';
import { normalizeHeroStats } from './HeroProgressionSystem.js';
import spellRows from '../data/spells.json';
import { normalizeMagicSchools, unlockMagicSchool } from './MagicMasterySystem.js';
import { HERO_ATTRIBUTE_DEFAULTS, normalizeHeroAttributes, syncIntellectMana } from './HeroStatsSystem.js';
import {
  createInitialTalentProgress,
  normalizeTalentProgress
} from './TalentSystem.js';
import { INVENTORY_SIZE, normalizeInventory } from './InventorySystem.js';
import { getItem } from '../data/items.js';
import { normalizeFishing } from './FishingSystem.js';
import { normalizeTime } from './TimeSystem.js';
import { normalizeCooking } from './CookingSystem.js';
import { normalizeAlchemy } from './AlchemySystem.js';
import { normalizeMining } from './MiningSystem.js';
import { normalizeHerbalism } from './HerbalismSystem.js';
import { normalizeCrafting } from './CraftingSystem.js';
import { normalizeSmithing } from './SmithingSystem.js';
import { backupKey } from './saveBackup.js';
import { rebuildTableSkills, openSkillChoices } from './MonsterSkillSystem.js';




const SAVE_KEY = 'dragon-souls-save';
const SAVE_VERSION = 2;
// Sloty pro ruční uložení a nahrání (menu). Každý slot: { state, preview, savedAt }.
export const SAVE_SLOT_COUNT = 5;
const slotKey = (index) => `dragon-souls-slot-${index}`;
// Poslední náhled hry (zmenšený snímek obrazovky při odchodu do menu).
const PREVIEW_KEY = 'dragon-souls-preview';
const PREVIEW_SIZE = { w: 320, h: 180 };

// Školy magie se odemykají postupně (MagicMasterySystem.unlockMagicSchool);
// na začátku je odemčená jen Air.
function createStartingMagicMastery() {
  return {
    fire: { level: 0, exp: 0, unlocked: false },
    water: { level: 0, exp: 0, unlocked: false },
    earth: { level: 0, exp: 0, unlocked: false },
    air: { level: 0, exp: 0, unlocked: false }, // odemkne úkol Píseň větrů (Mág v Hvězdárně)
    light: { level: 0, exp: 0, unlocked: false },
    dark: { level: 0, exp: 0, unlocked: false }
  };
}
function normalizePlayerName(value) {
  const name = Array.from(
    String(value ?? '').normalize('NFC').trim()
  )
    .slice(0, 20)
    .join('');

  return name || 'Arion';
}

// Tréninkové body verze 2 (1 bod = +1, 1 bod za úroveň, bez stropu 510): přidělené body se vydělí
// 5 (statistiky zůstanou stejné, dřív 5 bodů = +1) a volných bodů je tolik, kolik chybí do
// „úroveň − 1“ (nejméně 0).
function migrateTrainingPoints(monster) {
  if (!monster || monster.trainingVersion === 2) return false;
  monster.trainingPoints ??= {};
  let spent = 0;
  for (const stat of Object.keys(monster.trainingPoints)) {
    monster.trainingPoints[stat] = Math.floor((Number(monster.trainingPoints[stat]) || 0) / 5);
    spent += monster.trainingPoints[stat];
  }
  monster.unspentTrainingPoints = Math.max(0, Math.max(1, Number(monster.level) || 1) - 1 - spent);
  monster.trainingVersion = 2;
  const species = getMonsterSpecies(monster.speciesId);
  if (species) {
    const ratio = monster.stats?.vitality ? (Number(monster.currentHp) || 0) / monster.stats.vitality : 1;
    monster.stats = calculateStats(species, monster.level, monster.geneticPotential, monster.trainingPoints);
    monster.currentHp = (Number(monster.currentHp) || 0) <= 0 ? 0 : Math.max(1, Math.round(monster.stats.vitality * ratio));
  }
  monster.history ??= [];
  monster.history.push('Tréninkové body převedeny: 1 bod = +1, nový bod za každou úroveň.');
  return true;
}

// První lovecký společník nové hry: Dire Wolf 5. úrovně, důvěra (bond) 0.
function createStarterDireWolf() {
  const monster = createMonster('dire_wolf', 5, { own: true });
  monster.bond = 0;
  return monster;
}


// Počáteční inventář: 5 krystalů ochočení a 50 lektvarů many.
function createStartingInventory() {
  // Nová hra začíná s prázdným inventářem (předměty hráč získá od postav, obchodníků a za úkoly).
  const slots = new Array(INVENTORY_SIZE).fill(null);
  return { slots };
}

export const SaveSystem = {
 createNew(playerName = 'Arion') {
  const normalizedPlayerName = normalizePlayerName(playerName);
    const state = {
      version: SAVE_VERSION,
      chapter: 1,
      playerName: normalizedPlayerName,
      // Nová hra začíná v Hvězdárně u Mága (úvodní úkol Krotitelova zkouška); po odchodu
      // svět postaví hráče před její dveře.
      interiorId: 'greenvale_observatory',
      exitDoor: 'greenvale_observatory',
     unlockedRegions: createInitialUnlockedRegions(),
      x: 320,
      y: 415,
      level: 1,
      exp: 0,
      hp: 30,
      maxHp: 30,
      mp: 12,
      maxMp: 12,
      attack: 7,
defense: 3,
magicAttack: 7,
magicResistance: 3,
intellect: 5,
magicPower: 0,
      intellectMana: 0,
      spellPowerFromIntellect: true,
      // Rychlost, Štěstí, Charisma – viz HeroStatsSystem.js.
      ...HERO_ATTRIBUTE_DEFAULTS,
gold: 25,
      time: { day: 1, minute: 5 * 60 }, // nová hra začíná úsvitem (TimeSystem.js)

      // starterManaPotions: 50 lektvarů many je už v počátečním inventáři.
      // introPending: Mág v Hvězdárně sám zadá úvodní úkol.
      flags: { starterManaPotions: true, introPending: true, questsV2: true },
talentProgress: createInitialTalentProgress(1),

      party: [createStarterDireWolf()],
      monsterStorage: [],
      bestiary: {},
      inventory: createStartingInventory(),
      // Vybavení hrdiny – sloty viz EquipmentSystem.js (zatím prázdné).
      equipment: {
        weapon: null,
        shield: null,
        ring: null,
        amulet: null,
        helmet: null,
        armor: null,
        legs: null,
        boots: null
      },

      spellbook: [], // kouzla přidá odemčení školy
      magicMastery: createStartingMagicMastery()
    };
    // První kouzlo (magie Vzduchu) hned od začátku hry – Mág ho ukáže v tutoriálu souboje.
    unlockMagicSchool(state, 'air');
    return state;
  },

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return this.restore(JSON.parse(raw));
    } catch (error) {
      console.error('Uloženou hru se nepodařilo načíst:', error);
      return null;
    }
  },

  // Převod uložených dat na stav hry (migrace a doplnění chybějících údajů).
  restore(data) {
    try {
      if (!data) return null;

      // Staré uložené hry verze 1 se pro tento test nepoužijí.
      if (data.version !== SAVE_VERSION) return null;
      data.playerName = normalizePlayerName(data.playerName);
      normalizeHeroStats(data);
      normalizeTalentProgress(data);
      data.party ??= [];
      data.monsterStorage ??= [];
      data.bestiary ??= {};
      normalizeInventory(data);
      // Nasazená výbava, která ve hře už není (např. staré kovářské zbroje B01–B28), se sundá.
      for (const [slot, equipped] of Object.entries(data.equipment ?? {})) {
        if (equipped && !getItem(equipped.id)) data.equipment[slot] = null;
      }
      normalizeFishing(data);
      normalizeTime(data);
      normalizeCooking(data);
      normalizeAlchemy(data);
      normalizeMining(data);
      normalizeHerbalism(data);
      normalizeCrafting(data);
      normalizeSmithing(data);
      data.region ??= 'Greenvale';
data.unlockedRegions = normalizeUnlockedRegions(
  data.unlockedRegions,
  data.region
);
      // Úkoly v2 (Demo): talenty odemyká 4. úroveň hrdiny, ne Orčí hrozba. Starší hry, kde je
      // orc už poražený, si talenty nechají (jednorázový převod při prvním načtení).
      data.flags ??= {};
      if (!data.flags.questsV2) {
        if (data.flags.greenvaleHunterPermitGranted) data.flags.talentTreesUnlocked = true;
        data.flags.questsV2 = true;
      }
      // Verdant Forest otevírá úkol Orčí hrozba – starší hry s poraženým orkem ho mají dál.
      if (data.flags?.greenvaleHunterPermitGranted && !data.unlockedRegions.includes('Verdant Forest')) data.unlockedRegions.push('Verdant Forest');


      if (data.party.length > 4) {
        const extraMonsters = data.party.splice(4);
        data.monsterStorage.push(...extraMonsters);
      }

      let trainingMigrated = false;
      for (const monster of [...data.party, ...data.monsterStorage]) {
        migrateMonsterStats(monster);
        // Schopnosti podle tabulky: podpisová od startu (verze 3), bez dřívějšího výběru 1 ze 4.
        rebuildTableSkills(monster);
        // Výběr milníků 20/40/80 od současné úrovně (dřívější milníky zůstávají podle tabulky).
        openSkillChoices(monster);

        if (migrateTrainingPoints(monster)) trainingMigrated = true;
        // Stavy ze soubojů mimo souboj nepřetrvávají (starší hry: zaseknuté omráčení / otrava).
        if (monster.statusEffects?.length) monster.statusEffects = [];
      }
      // Rozpracovaný úkol Trénink (přidělit bod): výchozí stav podle převedených bodů.
      if (trainingMigrated && data.flags?.trainingAccepted && !data.flags?.trainingDone && !data.flags?.trainingSpent) {
        data.questBase ??= {};
        data.questBase.greenvale_training = [...data.party, ...data.monsterStorage]
          .reduce((sum, m) => sum + Object.values(m?.trainingPoints ?? {}).reduce((a, v) => a + (Number(v) || 0), 0), 0);
      }

      if (!Array.isArray(data.spellbook)) {
        data.spellbook = [];
      }


      data.magicMastery ??= {};

      const defaultMastery = createStartingMagicMastery();

      for (const school of Object.keys(defaultMastery)) {
        data.magicMastery[school] ??= {
          level: 0,
          exp: 0
        };
      }

      // Starší hry (před úkolem Píseň větrů) začínaly se vzduchem – ty ho mají dál.
      if (data.magicMastery.air.unlocked) {
        data.magicMastery.air.level = Math.max(1, Number(data.magicMastery.air.level) || 0);
      }

      data.magicMastery.air.exp ??= 0;
      normalizeMagicSchools(data);
      normalizeHeroAttributes(data);
      // Spell Power teď roste s Intelektem: dřívější +1 Spell Power za každou 5. úroveň
      // (state.magicPower) se odečte, aby se nepočítal dvakrát. Mana z Intelektu se dorovná.
      if (!data.spellPowerFromIntellect) {
        data.magicPower = Math.max(0, (Number(data.magicPower) || 0) - Math.max(0, (Number(data.intellect) || 5) - 5));
        data.spellPowerFromIntellect = true;
      }
      syncIntellectMana(data);

      // Kouzla, na která už hrdina má mistrovství (např. nově přidaná
      // podpůrná kouzla), patří do Spellbooku – stejně jako při postupu školy.
      for (const spell of spellRows) {
        if (!data.magicMastery[spell.school]?.unlocked) continue;
        const level = Number(data.magicMastery[spell.school]?.level) || 0;
        if ((Number(spell.requiredMastery) || 0) <= level && !data.spellbook.includes(spell.id)) {
          data.spellbook.push(spell.id);
        }
      }

      return data;
    } catch (error) {
      console.error('Uloženou hru se nepodařilo načíst:', error);
      return null;
    }
  },

  save(state) {
    try {
      const payload = {
        ...state,
        version: SAVE_VERSION,
        savedAt: new Date().toISOString()
      };

      const raw = JSON.stringify(payload);
      localStorage.setItem(SAVE_KEY, raw);
      backupKey(SAVE_KEY, raw); // kopie na disk (saves/, jen při vývoji)
      return true;
    } catch (error) {
      console.error('Hru se nepodařilo uložit:', error);
      return false;
    }
  },

  clear() {
    localStorage.removeItem(SAVE_KEY);
  },

  // ---------------------------------------------------------------- sloty

  saveToSlot(index, state) {
    try {
      const savedAt = new Date().toISOString();
      const entry = {
        state: { ...state, version: SAVE_VERSION, savedAt },
        preview: localStorage.getItem(PREVIEW_KEY),
        savedAt
      };
      const raw = JSON.stringify(entry);
      localStorage.setItem(slotKey(index), raw);
      backupKey(slotKey(index), raw);
      return true;
    } catch (error) {
      console.error('Hru se nepodařilo uložit do slotu:', error);
      return false;
    }
  },

  loadSlot(index) {
    try {
      const raw = localStorage.getItem(slotKey(index));
      if (!raw) return null;
      return this.restore(JSON.parse(raw).state);
    } catch (error) {
      console.error('Slot se nepodařilo načíst:', error);
      return null;
    }
  },

  // Přehled slotů pro menu: jméno, úroveň, oblast, čas uložení, náhled (data URL).
  listSlots() {
    return Array.from({ length: SAVE_SLOT_COUNT }, (_, i) => {
      const index = i + 1;
      try {
        const raw = localStorage.getItem(slotKey(index));
        if (!raw) return { index, empty: true };
        const { state, preview, savedAt } = JSON.parse(raw);
        return { index, empty: false, playerName: state?.playerName ?? 'Arion', level: state?.level ?? 1,
          gold: state?.gold ?? 0, region: state?.region ?? 'Greenvale', savedAt, preview: preview ?? null };
      } catch {
        return { index, empty: true };
      }
    });
  },

  // Zmenšený snímek hry jako „poslední náhled“ (volá se při odchodu do menu), pak done().
  capturePreview(game, done) {
    const finish = () => done?.();
    try {
      game.renderer.snapshot((image) => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = PREVIEW_SIZE.w;
          canvas.height = PREVIEW_SIZE.h;
          canvas.getContext('2d').drawImage(image, 0, 0, PREVIEW_SIZE.w, PREVIEW_SIZE.h);
          const preview = canvas.toDataURL('image/jpeg', 0.72);
          localStorage.setItem(PREVIEW_KEY, preview);
          backupKey(PREVIEW_KEY, preview);
        } catch (error) {
          console.warn('Náhled hry se nepodařilo uložit:', error);
        }
        finish();
      });
    } catch {
      finish();
    }
  }
};
