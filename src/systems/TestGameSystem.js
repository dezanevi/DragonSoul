// ======================================================================
// Testovací nová hra: hrdina na úrovni 100 se všemi magickými školami na nejvyšší úrovni
// a všemi kouzly, výrobní a sběrné profese na 100, suroviny a mezivýrobky na výrobu
// každého předmětu (Vaření, Alchymie, Kovářství), všechno náčiní a nástroje a Dire Wolf
// na úrovni 100 s 510 volnými tréninkovými body. Spouští se z obrazovky tvorby postavy.
// ======================================================================

import speciesRows from '../data/monsters.json';
import spellRows from '../data/spells.json';
import { SaveSystem } from './SaveSystem.js';
import { applyHeroLevelUp } from './HeroProgressionSystem.js';
import { normalizeTalentProgress } from './TalentSystem.js';
import { MAGIC_SCHOOLS, MAX_MASTERY_LEVEL } from './MagicMasterySystem.js';
import { createMonster } from './MonsterSystem.js';
import { addItem, getItemCount, INVENTORY_PAGE_SIZE } from './InventorySystem.js';
import { ALL_COOKING } from '../data/cooking.js';
import { ALL_ALCHEMY } from '../data/alchemy.js';
import { ALL_SMITHING } from '../data/smithing.js';
import { ALL_CRAFTING } from '../data/crafting.js';
import { RODS, METAL_PARTS, BAITS, xpToNextFishingLevel } from '../data/fishing.js';
import { PICKAXES, MINING_TOOLS } from '../data/mining.js';
import { SICKLES, HERB_CATALOG, HERB_RARE_FINDS } from '../data/herbalism.js';
import { getItem, ITEMS } from '../data/items.js';
import { QUESTS } from './QuestSystem.js';

export const TEST_HERO_LEVEL = 100;
// MAX_MASTERY_LEVEL z MagicMasterySystem (6).
const PROFESSION_LEVEL = 100;
const PROFESSIONS = ['herbalism', 'alchemy', 'mining', 'fishing', 'cooking', 'smithing', 'crafting', 'diplomacy'];
const STACK_QTY = 99;

export function createTestGame(playerName = 'Tester', gender = 'male') {
  const state = SaveSystem.createNew(playerName);
  state.gender = gender;
  state.testGame = true;

  // Hrdina: postupné zvyšování úrovní (stejné přírůstky jako ve hře), plné HP a mana.
  while (state.level < TEST_HERO_LEVEL) {
    state.level += 1;
    applyHeroLevelUp(state);
  }
  state.exp = 0;
  state.hp = state.maxHp;
  state.mp = state.maxMp;
  state.gold = 100000;
  normalizeTalentProgress(state);

  // Všechny magické školy na nejvyšší úrovni a všechna kouzla.
  state.magicMastery = Object.fromEntries(MAGIC_SCHOOLS.map((school) => [school, { level: MAX_MASTERY_LEVEL, exp: 0, unlocked: true }]));
  state.spellbook = spellRows.map((spell) => spell.id);

  // Profese na 100.
  state.professions = Object.fromEntries(PROFESSIONS.map((id) => [id, { level: PROFESSION_LEVEL, exp: 0, next: xpToNextFishingLevel(PROFESSION_LEVEL) }]));

  // Dire Wolf 100 s 99 tréninkovými body k rozdělení (1 za každou úroveň).
  const wolf = createMonster('dire_wolf', 100, { own: true });
  wolf.history = ['Testovací hra: Dire Wolf na úrovni 100 s 99 tréninkovými body.'];
  state.party = [wolf];

  // Suroviny a mezivýrobky všech receptů (u „a|b“ první možnost), náčiní a nástroje.
  const ids = new Set();
  for (const recipe of [...ALL_COOKING, ...ALL_ALCHEMY, ...ALL_SMITHING, ...ALL_CRAFTING]) {
    for (const key of Object.keys(recipe.ingredients ?? {})) ids.add(key.split('|')[0]);
  }
  const gear = [...RODS, ...METAL_PARTS, ...PICKAXES, ...MINING_TOOLS, ...SICKLES].map((entry) => entry.id);
  const baits = BAITS.map((bait) => bait.id);
  const wanted = [...ids].filter((id) => getItem(id));
  const total = wanted.length + gear.length + baits.length + HERB_CATALOG.length + HERB_RARE_FINDS.length + 2;
  const pages = Math.ceil(total / INVENTORY_PAGE_SIZE) + 1;
  state.inventory = { slots: new Array(pages * INVENTORY_PAGE_SIZE).fill(null) };
  addItem(state, 'mana_potion', 50);
  addItem(state, 'basic_crystal', 20);
  for (const id of gear) addItem(state, id, id === 'tool_support' ? STACK_QTY : 1);
  for (const id of baits) addItem(state, id, 50);
  for (const id of wanted) addItem(state, id, STACK_QTY);
  // Sběr bylin: všech 16 rostlin a vzácné nálezy.
  for (const herb of HERB_CATALOG) if (getItemCount(state, herb.id) === 0) addItem(state, herb.id, STACK_QTY);
  for (const find of HERB_RARE_FINDS) addItem(state, find.id, 10);
  // Řemeslnictví: příběhová Dračí pečeť pro dračí recepty a všechny Soul Crystaly.
  addItem(state, 'dragon_seal', 1);
  for (const id of ['greater_crystal', 'elemental_crystal', 'ancient_crystal', 'dragon_crystal']) addItem(state, id, 5);
  state.flags = { ...state.flags, starterManaPotions: true, fishingStarterGiven: true, miningStarterGiven: true, herbStarterGiven: true };
  // Kompletní Bestiář: všechny druhy pozorované (obrázek, schopnosti, kořist).
  state.bestiary ??= {};
  for (const species of speciesRows) {
    const record = state.bestiary[species.id] ?? { seen: 0, caught: 0, defeated: 0 };
    state.bestiary[species.id] = { ...record, seen: Math.max(1, Number(record.seen) || 0) };
  }
  fillTestGame(state);
  return state;
}

// Doplnění testovací hry (nová i dříve uložená, WorldScene při načtení): všechny materiály
// (každý předmět kategorie Suroviny a všechny náhrady „a|b“ v receptech) do 99 ks a všechny
// úkoly (hlavní, profesní, řemeslné linie) splněné – bez odměn. Jednou za verzi doplnění.
export const TEST_FILL_VERSION = 1;
export function fillTestGame(state) {
  if (!state?.testGame || (state.testFillVersion ?? 0) >= TEST_FILL_VERSION) return false;
  const ids = new Set(Object.values(ITEMS).filter((item) => item.category === 'materials').map((item) => item.id));
  for (const recipe of [...ALL_COOKING, ...ALL_ALCHEMY, ...ALL_SMITHING, ...ALL_CRAFTING]) {
    for (const key of Object.keys(recipe.ingredients ?? {})) for (const id of key.split('|')) ids.add(id);
  }
  const wanted = [...ids].filter((id) => getItem(id) && getItemCount(state, id) < STACK_QTY);
  // Inventář zvětšit o celé stránky, aby se všechno vešlo (každá surovina na jedno políčko).
  const slots = state.inventory.slots;
  const free = slots.filter((slot) => !slot).length;
  const pages = Math.ceil(Math.max(0, wanted.length - free + 10) / INVENTORY_PAGE_SIZE);
  for (let i = 0; i < pages * INVENTORY_PAGE_SIZE; i++) slots.push(null);
  for (const id of wanted) addItem(state, id, STACK_QTY - getItemCount(state, id));
  // Všechny úkoly splněné (přijatý, cíl hotový, odevzdaný).
  state.flags ??= {};
  for (const quest of Object.values(QUESTS)) {
    for (const key of ['accepted', 'objective', 'completed']) if (quest.flags?.[key]) state.flags[quest.flags[key]] = true;
  }
  state.testFillVersion = TEST_FILL_VERSION;
  return true;
}
