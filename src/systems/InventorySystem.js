// ======================================================================
// Inventář hrdiny: state.inventory = { slots: [ { id, qty } | null, … ] }.
// Starší uložené hry měly jen počty (state.inventory.basic_crystal) – převedou se do slotů.
// ======================================================================

import { ITEMS, getItem, SPECIES_DROPS, RENAMED_ITEMS, ITEM_CATEGORIES } from '../data/items.js';
import { tr } from '../i18n/lang.js';
import { PICKAXES, MINING_TOOLS, MINING_MATERIAL_BY_ID, RARE_FINDS as MINING_FINDS } from '../data/mining.js';
import { SICKLES, HERB_BY_ID, HERB_RARE_FINDS } from '../data/herbalism.js';
import { FISH, WATER_MATERIALS } from '../data/fishing.js';
import { countQuestEvent } from './QuestCounters.js';
import { equipItem, unequipItem, normalizeEquipment } from './EquipmentSystem.js';
import { MEATS, MEAT_DROP_CHANCE, WOOD_DROP, COOKING_BY_ID } from '../data/cooking.js';
import { eatMeal } from './CookingSystem.js';
import { useAlchemyOutside, potionEffect } from './AlchemySystem.js';
import { ALCHEMY_BY_ID } from '../data/alchemy.js';
import { useMiningMap, openMinerChest } from './MiningSystem.js';
import { useBotanicalNote } from './HerbalismSystem.js';
import { useCraftedItem } from './CraftingSystem.js';

export const INVENTORY_PAGE_SIZE = 40; // 8 × 5 políček na kartě
export const INVENTORY_PAGES = 1;
export const INVENTORY_SIZE = INVENTORY_PAGE_SIZE * INVENTORY_PAGES;
export const INVENTORY_CHANGED = 'inventory-changed';

// Úkol z dokumentu: hráč dostane 50 lektvarů many (jednou, i do starších uložených her).
const STARTER_MANA_POTIONS = 50;

export function normalizeInventory(state) {
  if (!state) return null;
  const old = state.inventory;
  if (!old || !Array.isArray(old.slots)) {
    const legacy = old && typeof old === 'object' ? old : {};
    state.inventory = { slots: new Array(INVENTORY_SIZE).fill(null) };
    for (const [id, qty] of Object.entries(legacy)) {
      if (getItem(id) && Number(qty) > 0) addItem(state, id, Number(qty));
    }
  }
  const slots = state.inventory.slots;
  // Starší uložené hry: získané předměty doplnit z toho, co hráč právě má.
  if (!state.itemsSeen) {
    state.itemsSeen = {};
    for (const slot of slots) if (slot?.id) state.itemsSeen[slot.id] = 1;
  }
  while (slots.length < INVENTORY_SIZE) slots.push(null);
  // Přejmenované materiály: starý kus → nový předmět.
  for (const slot of slots) if (slot && RENAMED_ITEMS[slot.id]) slot.id = RENAMED_ITEMS[slot.id];
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    if (slot && (!getItem(slot.id) || !(Number(slot.qty) > 0))) slots[i] = null;
  }

  state.flags ??= {};
  if (!state.flags.starterManaPotions) {
    state.flags.starterManaPotions = true;
    addItem(state, 'mana_potion', STARTER_MANA_POTIONS);
  }
  normalizeTools(state);
  return state.inventory;
}

// ------------------------------------------------------------------ nástroje
// Nástroje mají vlastní sloty mimo mřížku inventáře (karta Inventář, sekce Nástroje vpravo):
// state.tools = { [slotId]: itemId | null }. Profese je najdou stejně jako dřív –
// getItemCount počítá i sloty nástrojů. Nový nástroj jde sám do prázdného slotu svého druhu.
const MINING_TOOL_IDS = ['tool_ore_hammer', 'tool_wedge', 'tool_crystal_tongs', 'tool_chisel', 'tool_drill', 'tool_astral_hammer', 'tool_safety_tongs'];
const rankIn = (list) => (item) => list.indexOf(item.id);
const listOf = (flag) => Object.values(ITEMS).filter((it) => it[flag]).map((it) => it.id);
export const TOOL_SLOTS = [
  { id: 'pickaxe', label: 'Krumpáč', accepts: (it) => Boolean(it.pickaxe), rank: (it) => it.pickaxe * 10 - (it.starterTool ? 1 : 0) },
  { id: 'sickle', label: 'Srp', accepts: (it) => Boolean(it.herbTool), rank: (it) => rankIn(listOf('herbTool'))(it) },
  { id: 'rod', label: 'Prut', accepts: (it) => Boolean(it.rod), rank: (it) => rankIn(listOf('rod'))(it) },
  { id: 'tackle', label: 'Háček / naviják', accepts: (it) => Boolean(it.fishingMetal), rank: (it) => rankIn(listOf('fishingMetal'))(it) },
  ...MINING_TOOL_IDS.map((id) => ({ id, label: ITEMS[id]?.name ?? id, accepts: (it) => it.id === id, rank: () => 0 })),
  { id: 'cr_f15', label: ITEMS.cr_f15?.name ?? 'Koželužské nože', accepts: (it) => it.id === 'cr_f15', rank: () => 0 },
  { id: 'cr_f14', label: ITEMS.cr_f14?.name ?? 'Šperkařská lupa', accepts: (it) => it.id === 'cr_f14', rank: () => 0 }
];
export const toolSlotFor = (item) => (item ? TOOL_SLOTS.find((s) => s.accepts(item)) ?? null : null);
export const isTool = (item) => Boolean(toolSlotFor(item));

// Profese používají jen VYBAVENÉ nástroje (sloty nástrojů), ne nástroje v mřížce inventáře.
export const isToolEquipped = (state, id) => Object.values(state?.tools ?? {}).includes(id);
export const equippedToolId = (state, slotId) => state?.tools?.[slotId] ?? null;

// ------------------------------------------------------------------ výdrž nástrojů
// Každé použití ubere 1 bod výdrže (state.toolWear[id] = opotřebení). Opravit jde u Hornického mistra
// (repairTools); když výdrž dojde úplně, nástroj se zničí a je potřeba nový.
export const TOOL_WARN_RATIO = 0.2; // pod 20 % výdrže hláška „brzy se rozbije“
export function toolMaxDurability(id) {
  const item = getItem(id);
  const slot = toolSlotFor(item);
  if (!item || !slot) return 0;
  if (item.starterTool || item.starter) return 40;
  const kinds = Object.values(ITEMS).filter((it) => slot.accepts(it) && !it.starterTool && !it.starter).sort((a, b) => slot.rank(a) - slot.rank(b));
  if (kinds.length <= 1) return 120;
  return Math.min(400, 80 + 40 * Math.max(0, kinds.findIndex((it) => it.id === id)));
}
export function toolDurability(state, id) {
  const max = toolMaxDurability(id);
  return { left: Math.max(0, max - (Number(state?.toolWear?.[id]) || 0)), max };
}
// Rozbití nástroje: posluchači (výrazná hláška ve SkillToastScene). Událost { id, name, slotId }.
const toolBrokenListeners = new Set();
export function onToolBroken(fn) {
  toolBrokenListeners.add(fn);
  return () => toolBrokenListeners.delete(fn);
}

// Řádek výdrže pro náhled předmětu / obchod: vybavený kus ukazuje opotřebení, jinak nový kus.
export function toolDurabilityText(state, id) {
  const max = toolMaxDurability(id);
  if (!max) return '';
  if (isToolEquipped(state, id)) {
    const { left } = toolDurability(state, id);
    return tr('Výdrž {left} / {max} (vybavený; oprava u Hornického mistra)', { left: tr(left), max: tr(max) });
  }
  return tr('Výdrž {max} použití (nový kus)', { max: tr(max) });
}

// Nástroj, který hráč kvůli úrovni dovednosti zatím nepoužije (varování při nákupu), jinak ''.
// Úroveň mají krumpáče a hornické nástroje (Těžba) a srpy (Sběr bylin); pruty a háčky ne.
const TOOL_LEVEL_LISTS = [[PICKAXES, 'mining', 'Těžbu'], [MINING_TOOLS, 'mining', 'Těžbu'], [SICKLES, 'herbalism', 'Sběr bylin']];
export function toolUseProblem(state, id) {
  for (const [list, prof, skill] of TOOL_LEVEL_LISTS) {
    const tool = list.find((t) => t.id === id);
    if (!tool || !tool.level || tool.consumable) continue;
    const have = Math.max(1, Number(state?.professions?.[prof]?.level) || 1);
    if (have < tool.level) {
      return tr('{name} vyžaduje {skill} {need} (máš {have}) – zatím ho nepoužiješ.', { name: tr(getItem(id)?.name ?? tool.name), skill: tr(skill), need: tr(tool.level), have: tr(have) });
    }
  }
  return '';
}

// Nástroje jednotlivých dovedností (sloty) – výdrž v kartě Dovednosti.
const PROFESSION_TOOL_SLOTS = {
  mining: ['pickaxe', ...MINING_TOOL_IDS],
  herbalism: ['sickle'],
  fishing: ['rod', 'tackle'],
  crafting: ['cr_f15', 'cr_f14']
};
export function professionToolsText(state, prof) {
  const slots = PROFESSION_TOOL_SLOTS[prof];
  if (!slots) return '';
  const parts = slots.map((slotId) => state?.tools?.[slotId]).filter(Boolean).map((id) => {
    const { left, max } = toolDurability(state, id);
    return tr('{name} {left} / {max}', { name: tr(getItem(id)?.name ?? id), left: tr(left), max: tr(max) });
  });
  return parts.length ? tr('Výdrž nástrojů: {list}', { list: parts.join(', ') }) : tr('Žádný vybavený nástroj.');
}

// Použití vybaveného nástroje (slot): ubere výdrž. Vrací { id, name, broken, low, left, max } nebo null.
export function wearTool(state, slotId, amount = 1) {
  const id = state?.tools?.[slotId];
  if (!id) return null;
  state.toolWear ??= {};
  state.toolWear[id] = (Number(state.toolWear[id]) || 0) + amount;
  const { left, max } = toolDurability(state, id);
  const name = getItem(id)?.name ?? id;
  if (left <= 0) {
    // Rozbitý nástroj zmizí; další kus téhož druhu z inventáře začne s plnou výdrží.
    state.tools[slotId] = null;
    delete state.toolWear[id];
    for (const fn of toolBrokenListeners) { try { fn({ id, name, slotId }); } catch (error) { console.error(error); } }
    return { id, name, broken: true, low: false, left: 0, max };
  }
  return { id, name, broken: false, low: left <= Math.ceil(max * TOOL_WARN_RATIO), left, max };
}
// Hláška po použití nástrojů (rozbitý / dochází výdrž), prázdná, když je vše v pořádku.
export function wearMessage(results) {
  return (results ?? []).filter(Boolean).map((r) => (r.broken
    ? tr('{name}: nástroj se rozbil – kup nebo vyrob nový.', { name: tr(r.name) })
    : r.low ? tr('{name}: výdrž {left} / {max} – oprav ho u Hornického mistra v kovárně.', { name: tr(r.name), left: r.left, max: r.max }) : '')).filter(Boolean).join(' ');
}
// Oprava u kováře: cena za opotřebení všech vybavených nástrojů (1 zlato za 5 bodů, nejméně 1).
export function repairCost(state) {
  let cost = 0;
  for (const id of Object.values(state?.tools ?? {})) {
    const worn = Number(state?.toolWear?.[id]) || 0;
    if (id && worn > 0) cost += Math.max(1, Math.ceil(worn / 5));
  }
  return cost;
}
export function repairTools(state) {
  const cost = repairCost(state);
  if (cost <= 0) return { ok: false, cost: 0, message: 'Tvoje nástroje jsou v pořádku.' };
  if ((Number(state.gold) || 0) < cost) return { ok: false, cost, message: tr('Oprava stojí {cost} zlata a ty máš jen {gold}.', { cost, gold: Math.floor(Number(state.gold) || 0) }) };
  state.gold -= cost;
  for (const id of Object.values(state.tools ?? {})) if (id) delete state.toolWear?.[id];
  return { ok: true, cost, message: tr('Nástroje opravené za {cost} zlata.', { cost }) };
}

// Prázdné sloty nástrojů se doplní nejlepším nástrojem daného druhu z inventáře – jen jednou
// (starší uložené hry). Potom je slot prázdný, dokud hráč nástroj sám nevybaví.
export function normalizeTools(state) {
  state.tools ??= {};
  state.flags ??= {};
  const fill = !state.flags.toolsFilledOnce;
  state.flags.toolsFilledOnce = true;
  for (const slot of TOOL_SLOTS) {
    const current = state.tools[slot.id];
    if (current && !ITEMS[current]) state.tools[slot.id] = null;
    if (state.tools[slot.id] || !fill) continue;
    let best = null;
    (state.inventory?.slots ?? []).forEach((entry, index) => {
      const item = getItem(entry?.id);
      if (!item || !slot.accepts(item)) return;
      if (!best || slot.rank(item) > slot.rank(best.item)) best = { item, index };
    });
    if (best) {
      state.tools[slot.id] = best.item.id;
      const entry = state.inventory.slots[best.index];
      entry.qty -= 1;
      if (entry.qty <= 0) state.inventory.slots[best.index] = null;
    }
  }
  return state.tools;
}

// Nástroj z políčka inventáře do jeho slotu (obsazený slot si s ním vymění místo).
export function equipTool(state, index) {
  const entry = state.inventory.slots[index];
  const item = getItem(entry?.id);
  const slot = toolSlotFor(item);
  if (!slot) return { ok: false, message: 'Tohle není nástroj.' };
  state.tools ??= {};
  const previous = state.tools[slot.id];
  state.tools[slot.id] = item.id;
  entry.qty -= 1;
  if (entry.qty <= 0) state.inventory.slots[index] = null;
  if (previous) addItem(state, previous, 1, { toTools: false });
  return { ok: true, message: tr('Nástroj {label}: {item}.', { label: tr(slot.label), item: tr(item.name) }) };
}

// Nástroj ze slotu zpět do inventáře.
export function unequipTool(state, slotId) {
  const id = state.tools?.[slotId];
  if (!id) return { ok: false, message: 'Slot je prázdný.' };
  if (!state.inventory.slots.some((s) => !s)) return { ok: false, message: 'Inventář je plný.' };
  state.tools[slotId] = null;
  addItem(state, id, 1, { toTools: false });
  return { ok: true, message: `${getItem(id)?.name ?? id} je zpět v inventáři.` };
}

const toolCount = (state, id) => Object.values(state?.tools ?? {}).filter((t) => t === id).length;

const slotsOf = (state) => (Array.isArray(state.inventory?.slots) ? state.inventory.slots : normalizeInventory(state).slots);

export function getItemCount(state, id) {
  return slotsOf(state).reduce((sum, slot) => sum + (slot?.id === id ? slot.qty : 0), 0) + toolCount(state, id);
}

// Vejde se qty kusů do inventáře tak, jak je teď? (zkouška na kopii; výroba – místo, které by
// uvolnily spotřebované suroviny, se nepočítá)
export const FULL_INVENTORY_REASON = 'Inventář je plný – výrobek se nevejde. Udělej místo (prodej nebo zahoď něco).';
export function canFitItem(state, id, qty = 1) {
  const copy = {
    ...state,
    tools: state.tools ? { ...state.tools } : state.tools,
    inventory: { slots: slotsOf(state).map((slot) => (slot ? { ...slot } : null)) }
  };
  return addItem(copy, id, qty) === 0;
}

// Přidá kusy: nástroj nejdřív do prázdného slotu nástrojů, pak do neplných hromádek a do
// prázdných políček. Vrací, co se nevešlo.
export function addItem(state, id, qty = 1, { toTools = true } = {}) {
  const item = getItem(id);
  if (!item) return qty;
  const slots = state.inventory.slots;
  let left = qty;
  const toolSlot = toTools && state.tools ? toolSlotFor(item) : null;
  if (toolSlot && !state.tools[toolSlot.id] && left > 0) {
    state.tools[toolSlot.id] = id;
    left -= 1;
  }
  for (const slot of slots) {
    if (left <= 0) break;
    if (slot?.id === id && slot.qty < item.stack) {
      const add = Math.min(left, item.stack - slot.qty);
      slot.qty += add;
      left -= add;
    }
  }
  for (let i = 0; i < slots.length && left > 0; i++) {
    if (slots[i]) continue;
    const add = Math.min(left, item.stack);
    slots[i] = { id, qty: add };
    left -= add;
  }
  // Předměty, které hráč kdy získal (objednávky v obchodě chtějí jen takové – Diplomacie).
  if (qty - left > 0) (state.itemsSeen ??= {})[id] = 1;
  return left;
}

// Odebere kusy odkudkoli (od posledních hromádek). Vrací true, když jich bylo dost.
// Seřadí inventář v pořadí filtrů (Zbroj, Materiály, Potiony, Doplňky, Klíče, Ostatní),
// v kategorii od nejvzácnějšího a pak podle názvu. Neúplné hromádky stejného předmětu
// se slijí. Prázdná políčka zůstanou na konci, počet políček se nemění.
const RARITY_ORDER = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
// Skupiny uvnitř kategorie při řazení: věci stejného původu u sebe.
// Materiály: byliny → těžba → z vody → z monster → základní suroviny → mezivýrobky (alchymie,
// kovářství, řemeslnictví). Jídlo: ryby → maso → suroviny → kuchyňské mezivýrobky → pokrmy.
let sortGroups = null;
function sortGroupIndex(item) {
  if (!item) return 99;
  if (!sortGroups) {
    const ids = (list) => new Set(list.map((x) => x.id));
    sortGroups = {
      herb: new Set([...Object.keys(HERB_BY_ID), ...HERB_RARE_FINDS.map((x) => x.id)]),
      mining: new Set([...Object.keys(MINING_MATERIAL_BY_ID), ...MINING_FINDS.map((x) => x.id)]),
      water: ids(WATER_MATERIALS),
      drop: new Set(Object.values(SPECIES_DROPS).flat().map((x) => (typeof x === 'string' ? x : x?.id))),
      fish: ids(FISH),
      meat: ids(MEATS)
    };
  }
  const id = item.id;
  const g = sortGroups;
  if (item.category === 'materials') {
    if (g.herb.has(id)) return 0;
    if (g.mining.has(id)) return 1;
    if (g.water.has(id)) return 2;
    if (g.drop.has(id)) return 3;
    if (/^(am|al|alch)_/.test(id)) return 5;
    if (id.startsWith('sm_')) return 6;
    if (id.startsWith('cr_')) return 7;
    return 4;
  }
  if (item.category === 'food') {
    if (g.fish.has(id)) return 0;
    if (g.meat.has(id)) return 1;
    if (id.startsWith('cm_')) return 3;
    if (id.startsWith('meal_')) return 4;
    return 2;
  }
  return 0;
}

export function sortInventory(state) {
  const slots = state.inventory.slots;
  const totals = new Map();
  for (const slot of slots) if (slot) totals.set(slot.id, (totals.get(slot.id) ?? 0) + slot.qty);
  const categoryIndex = (item) => {
    const i = ITEM_CATEGORIES.findIndex((c) => c.id === item?.category);
    return i < 0 ? ITEM_CATEGORIES.length : i;
  };
  const rarityIndex = (item) => {
    const i = RARITY_ORDER.indexOf(item?.rarity ?? 'common');
    return i < 0 ? RARITY_ORDER.length : i;
  };
  const ids = [...totals.keys()].sort((a, b) => {
    const ia = getItem(a);
    const ib = getItem(b);
    return categoryIndex(ia) - categoryIndex(ib) || sortGroupIndex(ia) - sortGroupIndex(ib) || rarityIndex(ia) - rarityIndex(ib)
      || String(ia?.name ?? a).localeCompare(String(ib?.name ?? b), 'cs');
  });
  const sorted = [];
  for (const id of ids) {
    const stack = Math.max(1, getItem(id)?.stack ?? 1);
    let left = totals.get(id);
    while (left > 0) {
      const qty = Math.min(stack, left);
      sorted.push({ id, qty });
      left -= qty;
    }
  }
  for (let i = 0; i < slots.length; i++) slots[i] = sorted[i] ?? null;
  return sorted.length;
}

export function removeItem(state, id, qty = 1) {
  if (getItemCount(state, id) < qty) return false;
  const slots = slotsOf(state);
  let left = qty;
  for (let i = slots.length - 1; i >= 0 && left > 0; i--) {
    const slot = slots[i];
    if (slot?.id !== id) continue;
    const take = Math.min(left, slot.qty);
    slot.qty -= take;
    left -= take;
    if (slot.qty <= 0) slots[i] = null;
  }
  // Zbytek ze slotů nástrojů (např. výroba, která nástroj spotřebuje).
  for (const [slotId, toolId] of Object.entries(state.tools ?? {})) {
    if (left <= 0) break;
    if (toolId === id) { state.tools[slotId] = null; left -= 1; }
  }
  return true;
}

// Přesun: do prázdného políčka, sloučení stejných předmětů, jinak prohození.
export function moveSlot(state, from, to) {
  const slots = slotsOf(state);
  if (from === to || !slots[from]) return { ok: false, reason: 'Není co přesunout.' };
  const a = slots[from];
  const b = slots[to];
  if (b && b.id === a.id) {
    const stack = getItem(a.id).stack;
    const add = Math.min(a.qty, stack - b.qty);
    if (add <= 0) {
      slots[from] = b;
      slots[to] = a;
    } else {
      b.qty += add;
      a.qty -= add;
      if (a.qty <= 0) slots[from] = null;
    }
  } else {
    slots[from] = b ?? null;
    slots[to] = a;
  }
  return { ok: true };
}

// Rozdělí hromádku: amount kusů do prvního prázdného políčka.
export function splitSlot(state, index, amount) {
  const slots = slotsOf(state);
  const slot = slots[index];
  if (!slot || slot.qty < 2) return { ok: false, reason: 'Hromádku s jedním kusem nejde rozdělit.' };
  const count = Math.floor(amount);
  if (count < 1 || count >= slot.qty) return { ok: false, reason: 'Zvol počet od 1 do ' + (slot.qty - 1) + '.' };
  const empty = slots.findIndex((s) => !s);
  if (empty < 0) return { ok: false, reason: 'V inventáři není volné políčko.' };
  slot.qty -= count;
  slots[empty] = { id: slot.id, qty: count };
  return { ok: true, index: empty };
}

// Rozdělí hromádku do konkrétního políčka (tažení se Shiftem): do prázdného políčka,
// nebo do hromádky stejného předmětu (jen kolik se vejde).
export function splitToSlot(state, from, to, amount) {
  const slots = slotsOf(state);
  const source = slots[from];
  if (!source || from === to) return { ok: false, reason: 'Není co rozdělit.' };
  if (source.qty < 2) return { ok: false, reason: 'Hromádku s jedním kusem nejde rozdělit.' };
  const item = getItem(source.id);
  const target = slots[to];
  let count = Math.max(1, Math.min(Math.floor(amount), source.qty - 1));
  if (!target) {
    slots[to] = { id: source.id, qty: count };
  } else if (target.id === source.id) {
    count = Math.min(count, item.stack - target.qty);
    if (count <= 0) return { ok: false, reason: 'Cílová hromádka je plná.' };
    target.qty += count;
  } else {
    return { ok: false, reason: 'Rozdělit jde jen do prázdného políčka nebo na stejný předmět.' };
  }
  source.qty -= count;
  return { ok: true, count };
}

// Sundá výbavu do inventáře: do zvoleného prázdného políčka, jinak do prvního volného.
export function unequipToSlot(state, slotId, toIndex = null, events = null) {
  normalizeEquipment(state);
  const equipped = state.equipment?.[slotId];
  if (!equipped?.id || !getItem(equipped.id)) return { ok: false, message: 'Slot je prázdný.' };
  const slots = slotsOf(state);
  const target = Number.isInteger(toIndex) && !slots[toIndex] ? toIndex : slots.findIndex((s) => !s);
  if (target < 0) return { ok: false, message: 'V inventáři není volné políčko.' };
  unequipItem(state, slotId, events);
  slots[target] = { id: equipped.id, qty: 1 };
  return { ok: true, index: target, message: `Sundáno: ${getItem(equipped.id).name}.` };
}

export function dropSlot(state, index) {
  const slots = slotsOf(state);
  if (!slots[index]) return { ok: false, reason: 'Políčko je prázdné.' };
  slots[index] = null;
  return { ok: true };
}

// Drop poraženého monstra: 1. materiál 70 %, 2. materiál 35 % (po 1 kusu).
export const DROP_CHANCES = [0.7, 0.35];
export function rollDrops(speciesId, random = Math.random) {
  const list = SPECIES_DROPS[speciesId] ?? [];
  const drops = list.filter((_, i) => random() < (DROP_CHANCES[i] ?? 0.2)).map((id) => ({ id, qty: 1 }));
  // Vaření: maso z vhodných tvorů (50 %) a dřevo z dřevěných monster (60 %).
  const meat = MEATS.find((m) => m.from.includes(speciesId));
  if (meat && random() < MEAT_DROP_CHANCE) drops.push({ id: meat.id, qty: 1 });
  if (WOOD_DROP.from.includes(speciesId) && random() < WOOD_DROP.chance) drops.push({ id: WOOD_DROP.id, qty: 1 });
  return drops;
}

export function canUse(item) {
  return Boolean(item?.use);
}

export function canEquip(item) {
  return Boolean(item?.slot);
}

// Co předmět obnoví: { heal (jednomu monstru), healAll (celé partě), mana }. Pro výběr monstra
// a náhled HP / many v inventáři (InventoryScene).
export function itemRestoreEffect(state, item) {
  const use = item?.use;
  if (!use) return null;
  if (use.type === 'healMonster') return { heal: use.amount ?? 0, healAll: 0, mana: 0 };
  if (use.type === 'food') return { heal: use.heal ?? 0, healAll: 0, mana: use.mana ?? 0 };
  if (use.type === 'restoreMana') return { heal: 0, healAll: 0, mana: use.amount ?? 0 };
  const e = use.type === 'meal' ? COOKING_BY_ID[use.recipe]?.effect
    : use.type === 'alchemy' ? potionEffect(state, ALCHEMY_BY_ID[use.recipe]?.effect) : null;
  return e ? { heal: Number(e.heal) || 0, healAll: Number(e.healAll) || 0, mana: Number(e.mana) || 0 } : null;
}

// Použije jeden kus z políčka. Vrací { ok, message }. targetIndex = monstrum v partě, které se
// má vyléčit (jinak nejvíc zraněné).
export function useSlot(state, index, targetIndex = null) {
  const slots = slotsOf(state);
  const slot = slots[index];
  const item = getItem(slot?.id);
  if (!item?.use) return { ok: false, message: 'Tento předmět nejde použít.' };

  if (item.use.type === 'healMonster' || item.use.type === 'food') {
    const heal = item.use.type === 'food' ? item.use.heal : item.use.amount;
    const mana = item.use.type === 'food' ? item.use.mana : 0;
    // Nejvíc zraněné monstrum v partě (podle chybějících HP).
    const party = state.party ?? [];
    const chosen = targetIndex != null ? party[targetIndex] : null;
    const target = chosen?.stats && chosen.currentHp > 0 && chosen.currentHp < chosen.stats.vitality ? chosen : party
      .filter((m) => m.stats && m.currentHp < m.stats.vitality)
      .sort((a, b) => (b.stats.vitality - b.currentHp) - (a.stats.vitality - a.currentHp))[0];
    const maxMp = Number(state.maxMp) || 0;
    const mp = Number(state.mp) || 0;
    if (!target && (!mana || mp >= maxMp)) return { ok: false, message: 'Monstra v partě jsou zdravá.' };
    const parts = [];
    if (target) {
      const gained = Math.min(heal, target.stats.vitality - target.currentHp);
      target.currentHp += gained;
      parts.push(`${target.name} +${gained} HP`);
    }
    if (mana && mp < maxMp) {
      const gainedMp = Math.min(mana, maxMp - mp);
      state.mp = mp + gainedMp;
      parts.push(`+${gainedMp} many`);
    }
    slot.qty -= 1;
    if (slot.qty <= 0) slots[index] = null;
    return { ok: true, message: `${item.name}: ${parts.join(', ')}.` };
  }

  if (item.use.type === 'alchemy') {
    const result = useAlchemyOutside(state, item.use.recipe, Date.now(), targetIndex);
    if (!result.ok) return result;
    slot.qty -= 1;
    if (slot.qty <= 0) slots[index] = null;
    return result;
  }

  if (item.use.type === 'meal') {
    const result = eatMeal(state, item.use.recipe, Date.now(), targetIndex);
    if (!result.ok) return result;
    slot.qty -= 1;
    if (slot.qty <= 0) slots[index] = null;
    return { ok: true, message: result.replaced ? `${result.message} (nahrazuje: ${result.replaced})` : result.message };
  }

  // Kovářství: výztuha se nasazuje natrvalo na kus výbavy – výběr kusu je v Inventáři
  // (InventoryScene, SmithingSystem.applyReinforcement).
  if (item.use.type === 'reinforce') {
    return { ok: false, message: 'Výztuhu nasadíš v Inventáři: Použít a vyber kus výbavy.' };
  }

  // Těžba: Starodávná důlní mapa a Zapomenutá truhla horníka.
  // Řemeslnictví: brašny, cestovní vybavení, výcvikové závaží, zrcadlo duše.
  if (item.use.type === 'craft') {
    const result = useCraftedItem(state, item.use.recipe);
    if (!result.ok) return result;
    slot.qty -= 1;
    if (slot.qty <= 0) slots[index] = null;
    return result;
  }

  if (item.use.type === 'botanicalNote') {
    // Sběr bylin: Botanický zápis odhalí Skryté lesní naleziště.
    const result = useBotanicalNote(state);
    if (!result.ok) return result;
    slot.qty -= 1;
    if (slot.qty <= 0) slots[index] = null;
    return result;
  }

  if (item.use.type === 'miningMap' || item.use.type === 'minerChest') {
    const result = item.use.type === 'miningMap' ? useMiningMap(state) : openMinerChest(state);
    if (!result.ok) return result;
    slot.qty -= 1;
    if (slot.qty <= 0) slots[index] = null;
    return result;
  }

  // Kniha schopností: učí se v kartě Parta (u konkrétního monstra).
  if (item.use.type === 'skillBook') return { ok: false, message: 'Knihu použij v kartě Parta u monstra stejného elementu (Naučit z knihy).' };

  if (item.use.type === 'restoreMana') {
    const max = Number(state.maxMp) || 0;
    const mp = Number(state.mp) || 0;
    if (mp >= max) return { ok: false, message: 'Mana je plná.' };
    const gained = Math.min(item.use.amount, max - mp);
    state.mp = mp + gained;
    slot.qty -= 1;
    if (slot.qty <= 0) slots[index] = null;
    return { ok: true, message: `${item.name}: +${gained} many (${state.mp}/${max}).` };
  }
  return { ok: false, message: 'Účinek tohoto předmětu zatím není připravený.' };
}

// Vybaví předmět z políčka; dosavadní výbava se vrátí na jeho místo.
export function equipSlot(state, index, events = null) {
  const slots = slotsOf(state);
  const slot = slots[index];
  const item = getItem(slot?.id);
  if (!item?.slot) return { ok: false, message: 'Tento předmět nejde vybavit.' };
  normalizeEquipment(state);
  const previous = equipItem(state, item.slot, { id: item.id, name: item.name, rarity: item.rarity, description: item.description }, events);
  slot.qty -= 1;
  if (slot.qty <= 0) slots[index] = null;
  if (previous?.id && getItem(previous.id)) addItem(state, previous.id, 1);
  countQuestEvent(state, 'equip'); // úkol Do zbroje
  return { ok: true, message: `Vybaveno: ${item.name}.` };
}
