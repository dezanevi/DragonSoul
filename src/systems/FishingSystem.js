// ======================================================================
// Rybolov (bez minihry): kontrola náčiní, doba čekání podle úrovně (waitRange), výběr úlovku
// z tabulky lokality, zkušenosti a úrovně, deník úlovků, denní poptávka.
//
// Uložení:
//   state.professions.fishing = { level, exp, next }  (karta hrdiny, záložka dovedností)
//   state.fishing = { log: { id: počet }, legendaryUntil: { id: čas }, demand: { day, id, sold } }
// ======================================================================

import { tr } from '../i18n/lang.js';
import Phaser from 'phaser';
import { skillXpBefore, reportSkillXp } from './SkillXpEvents.js';
import { countQuestEvent } from './QuestCounters.js';
import { luckGatherBonus } from './HeroStatsSystem.js';
import {
  CATCHES, LOCATION_BY_ID, LOCATIONS, METAL_PARTS, METAL_REQUIREMENT, RODS, BAIT_BY_ID, BAIT_XP_BONUS,
  SEA_WATERS, FISHING_RULES, FISH, isRareOrBetter, xpToNextFishingLevel, SPOT_CATCHES, SPOT_RESPAWN_MS, QUEST_FISH_FINDS
} from '../data/fishing.js';
import { getItem, TOOL_MOD, toolModOf } from '../data/items.js';
import { gameNow, normalizeTime, formatGameDuration, isSleepTime } from './TimeSystem.js';
import { getItemCount, removeItem, addItem, equippedToolId, wearTool, wearMessage } from './InventorySystem.js';
import { getTalentBonuses } from './TalentSystem.js';
import { exploreBonus, professionXpMultiplier } from './AlchemySystem.js';

export function normalizeFishing(state) {
  state.professions ??= {};
  const prof = state.professions.fishing ?? {};
  const level = Math.max(1, Math.min(FISHING_RULES.maxLevel, Math.floor(Number(prof.level) || 1)));
  state.professions.fishing = {
    ...prof,
    level,
    exp: Math.max(0, Math.floor(Number(prof.exp) || 0)),
    next: xpToNextFishingLevel(level)
  };
  state.fishing ??= {};
  state.fishing.log ??= {};
  state.fishing.legendaryUntil ??= {};
  state.fishing.spots ??= {}; // { [spotKey]: { caught, until } } – vylovená místa
  return state.fishing;
}

// Rybářské místo na mapě: klíč podle lokality a pole, po SPOT_CATCHES úlovcích vylovené na
// SPOT_RESPAWN_MS. Vrací { ready, left, until }.
export const formatSpotWait = (ms) => formatGameDuration(ms);
export const fishingSpotKey = (spot) => (spot ? `${spot.location}@${spot.x},${spot.y}` : null);
export function spotStatus(state, spotKey, now = gameNow(state)) {
  if (!spotKey) return { ready: true, left: SPOT_CATCHES, until: 0 };
  const rec = normalizeFishing(state).spots[spotKey];
  if (rec?.until && rec.until > now) return { ready: false, left: 0, until: rec.until };
  const caught = rec?.until ? 0 : (rec?.caught ?? 0); // po obnově zase plné
  return { ready: true, left: Math.max(0, SPOT_CATCHES - caught), until: 0 };
}
function recordSpotCatch(state, spotKey, now = gameNow(state)) {
  if (!spotKey) return null;
  const spots = normalizeFishing(state).spots;
  const rec = spots[spotKey];
  const caught = (rec?.until && rec.until <= now ? 0 : rec?.caught ?? 0) + 1;
  spots[spotKey] = caught >= SPOT_CATCHES ? { caught, until: now + SPOT_RESPAWN_MS } : { caught, until: 0 };
  return spotStatus(state, spotKey, now);
}

export const fishingLevel = (state) => normalizeFishing(state) && state.professions.fishing.level;

// Nejlepší vlastněný prut a kovová část.
// Jen vybavené (sloty Prut a Háček / naviják v kartě Inventář).
export function bestRod(state) {
  return RODS.find((rod) => rod.id === equippedToolId(state, 'rod')) ?? null;
}
export function bestMetal(state) {
  return METAL_PARTS.find((part) => part.id === equippedToolId(state, 'tackle')) ?? null;
}

// Může hráč v lokalitě rybařit? { ok, reason }
export function checkLocation(state, location) {
  const level = fishingLevel(state);
  if (level < location.minLevel) return { ok: false, reason: tr("Potřebuješ Rybolov na úrovni {minLevel} (máš {level}).", { minLevel: tr(location.minLevel), level: tr(level) }) };
  if (!bestRod(state)) {
    const bag = [...RODS].reverse().find((rod) => getItemCount(state, rod.id) > 0);
    return { ok: false, reason: bag ? tr('Prut ({name}) máš v inventáři – vybav ho do slotu Nástroje (karta Inventář).', { name: tr(bag.name) }) : 'Potřebuješ rybářský prut (koupíš v Rybářské chatě v Greenvale).' };
  }
  const metal = bestMetal(state);
  const need = METAL_REQUIREMENT[location.metal] ?? METAL_REQUIREMENT.hook;
  if (!metal || metal.tier < need.tier) return { ok: false, reason: tr("Potřebuješ {label}.", { label: tr(need.label) }) };
  return { ok: true, reason: '' };
}

const isSea = (location) => SEA_WATERS.has(location.water);
const baitAppliesToWater = (bait, location) =>
  !bait?.waters || bait.waters === 'all' || (bait.waters === 'sea') === isSea(location);

// Rozmezí čekání [min, max] v sekundách pro úroveň Rybolovu (plynule mezi úrovní 1 a 100).
export function waitRange(level) {
  const t = Phaser.Math.Clamp((level - 1) / (FISHING_RULES.maxLevel - 1), 0, 1);
  const [min1, max1] = FISHING_RULES.waitAtLevel1;
  const [minMax, maxMax] = FISHING_RULES.waitAtMaxLevel;
  return [min1 + (minMax - min1) * t, max1 + (maxMax - max1) * t];
}

// Záběr: jak dlouho (s) má hráč na zaseknutí po záběru – úr. 1: 1,2 s, úr. 100: 1,8 s.
export function strikeWindow(state) {
  const t = Phaser.Math.Clamp((fishingLevel(state) - 1) / (FISHING_RULES.maxLevel - 1), 0, 1);
  return 1.2 + 0.6 * t;
}

// Nepovedené zaseknutí (brzy nebo pozdě): nic se nechytí, návnadu ryba sežere.
export function missCast(state, baitId = null) {
  if (baitId && getItemCount(state, baitId) > 0) removeItem(state, baitId, 1);
}

// Doba čekání v sekundách: náhodně v rozmezí podle úrovně (waitRange), × prut × návnada × olej.
export function waitSeconds(state, location, baitId = null, random = Math.random) {
  const [min, max] = waitRange(fishingLevel(state));
  let wait = min + random() * (max - min);
  wait *= bestRod(state)?.wait ?? 1;
  const bait = BAIT_BY_ID[baitId];
  if (bait?.wait && baitAppliesToWater(bait, location)) wait *= bait.wait;
  wait *= exploreBonus(state, 'fishWait', 1); // Návnadový olej
  // Modifikátor prutu a háčku / navijáku: čekání −3 % za bod.
  wait *= Math.max(0.5, 1 - TOOL_MOD.timePerPoint * (toolModOf(bestRod(state)?.id) + toolModOf(bestMetal(state)?.id)));
  return Phaser.Math.Clamp(wait, FISHING_RULES.minWait, FISHING_RULES.maxWait);
}

// Násobek váhy úlovku podle návnady (skupiny viz BAITS v data/fishing.js).
function baitMultiplier(bait, entry, location) {
  if (!bait?.boost) return 1;
  const tags = entry.tags ?? [];
  const fresh = tags.includes('fresh');
  const sea = tags.includes('sea');
  const elemental = entry.id === 'fish_elemental';
  const checks = {
    commonFresh: entry.kind === 'fish' && fresh && entry.rarity === 'common',
    uncommonFresh: fresh && entry.rarity === 'uncommon',
    uncommonSea: sea && entry.rarity === 'uncommon',
    predator: tags.includes('predator'),
    ice: tags.includes('ice'),
    elementalIce: elemental && location.element === 'led',
    elementalFire: elemental && location.element === 'oheň',
    deep: entry.kind === 'fish' && tags.includes('deep'),
    deepPearlCoral: entry.id === 'deep_pearl' || entry.id === 'deep_coral',
    moonFish: entry.id === 'fish_moon',
    magicPearl: entry.id === 'magic_pearl',
    legendary: entry.rarity === 'legendary'
  };
  let mult = 1;
  for (const [group, value] of Object.entries(bait.boost)) if (checks[group]) mult *= value;
  return mult;
}

// Tabulka úlovků po všech úpravách (v %, součet 100) – pro výběr i pro zobrazení.
export function catchTable(state, location, baitId = null, now = gameNow(state)) {
  const level = fishingLevel(state);
  const bait = BAIT_BY_ID[baitId];
  const metal = bestMetal(state);
  const cooldown = state.fishing?.legendaryUntil ?? {};
  const rows = [];
  for (const [id, base] of Object.entries(location.table)) {
    const entry = CATCHES[id];
    if (!entry || base <= 0) continue;
    if (entry.minLevel > level) continue; // ryba nad úroveň hráče se vyřadí
    if (entry.rarity === 'legendary' && (cooldown[id] ?? 0) > now) continue;
    let weight = base * baitMultiplier(bait, entry, location);
    if (metal && isRareOrBetter(entry.rarity)) weight *= metal.rareBonus ?? 1;
    // Alchymie: lektvar hlubinného dechu a zraku.
    if ((entry.tags ?? []).includes('deep')) weight *= exploreBonus(state, 'fishDeep', 1);
    if (isRareOrBetter(entry.rarity)) weight *= exploreBonus(state, 'fishRare', 1);
    rows.push({ id, entry, weight });
  }
  const normalize = () => {
    const total = rows.reduce((sum, row) => sum + row.weight, 0) || 1;
    for (const row of rows) row.percent = (row.weight / total) * 100;
  };
  normalize();
  // Legendární úlovek nikdy nepřekročí 1 %.
  const legendary = rows.filter((row) => row.entry.rarity === 'legendary' && row.percent > FISHING_RULES.legendaryCap);
  if (legendary.length) {
    const capped = legendary.length * FISHING_RULES.legendaryCap;
    const rest = rows.filter((row) => !legendary.includes(row));
    const restTotal = rest.reduce((sum, row) => sum + row.percent, 0) || 1;
    for (const row of legendary) row.percent = FISHING_RULES.legendaryCap;
    for (const row of rest) row.percent = (row.percent / restTotal) * (100 - capped);
  }
  return rows;
}

export function rollCatch(state, location, baitId = null, random = Math.random) {
  const rows = catchTable(state, location, baitId);
  let roll = random() * 100;
  for (const row of rows) {
    roll -= row.percent;
    if (roll <= 0) return row.entry;
  }
  return rows[rows.length - 1]?.entry ?? null;
}

// Zkušenosti podle místa: do 5 úrovní nad minimem místa plné, pak −4 % za každou úroveň navíc
// (nejméně 10 %) – na nízkém místě vysoká úroveň už skoro nic nenaučí.
export function spotXpFactor(state, location) {
  const over = fishingLevel(state) - (location?.minLevel ?? 1) - 5;
  return over <= 0 ? 1 : Math.max(0.1, 1 - 0.04 * over);
}

// Zkušenosti z úlovku: podle místa (spotXpFactor), první úlovek druhu ×2, s návnadou ×1,2.
export function catchXp(state, entry, location = null, baitId = null) {
  let xp = entry.xp * spotXpFactor(state, location);
  if (!(state.fishing.log[entry.id] > 0)) xp *= 2;
  if (baitId && BAIT_BY_ID[baitId]) xp *= BAIT_XP_BONUS;
  return Math.max(1, Math.round(xp));
}

// Dokončí nahození: spotřebuje návnadu, zapíše deník, přidá zkušenosti.
// Úlovek do inventáře nedává – to potvrdí hráč v okně kořisti.
// Vrací { entry, qty, xp, newSpecies, levelsGained, level }.
export function completeCast(state, location, baitId = null, random = Math.random, spotKey = null) {
  normalizeFishing(state);
  const entry = rollCatch(state, location, baitId, random);
  if (!entry) return null;
  const usedBait = baitId && getItemCount(state, baitId) > 0 ? baitId : null;
  if (usedBait) removeItem(state, usedBait, 1);

  const newSpecies = !(state.fishing.log[entry.id] > 0);
  const xp = Math.round(catchXp(state, entry, location, usedBait) * professionXpMultiplier(state));
  state.fishing.log[entry.id] = (state.fishing.log[entry.id] ?? 0) + 1;
  // Úkoly (Rybolov I a III): chycené ryby, neobvyklé a lepší zvlášť.
  if (entry.kind === 'fish') {
    countQuestEvent(state, 'fish');
    if (entry.rarity !== 'common') countQuestEvent(state, 'fish:better');
    // Úkoly s konkrétní lokalitou (Loďka bez světla – v noci v Zátoce u mola).
    countQuestEvent(state, `fish:at:${location.id}`);
    if (isSleepTime(state)) countQuestEvent(state, `fish:night:${location.id}`);
  }
  const questNote = questFishFind(state, location, random);
  if (entry.rarity === 'legendary') state.fishing.legendaryUntil[entry.id] = gameNow(state) + FISHING_RULES.legendaryCooldownMs;

  // Talent Rybářská trpělivost: šance na bonusový kus (ne u legendárních).
  const bonusChance = Math.min(0.2, getTalentBonuses(state).fishingBonusChance ?? 0) + luckGatherBonus(state); // + Štěstí
  const qty = entry.rarity !== 'legendary' && random() < bonusChance ? 2 : 1;

  const levelsGained = addFishingXp(state, xp);
  const label = entry.id === 'fish_elemental' && location.element ? `${entry.name} (${location.element})` : entry.name;
  const wear = wearMessage([wearTool(state, 'rod'), wearTool(state, 'tackle')]); // výdrž prutu a háčku
  const spot = recordSpotCatch(state, spotKey); // po 5 úlovcích se místo vyloví
  return { spot, entry, label, qty, xp, newSpecies, levelsGained, level: state.professions.fishing.level, wear, questNote };
}

// Příběhové nálezy při rybaření (data/fishing.js – QUEST_FISH_FINDS): s přijatým, nedokončeným
// úkolem a bez předmětu v inventáři se na dané lokalitě s danou šancí vyloví předmět úkolu.
function questFishFind(state, location, random) {
  const flags = state.flags ?? {};
  for (const find of QUEST_FISH_FINDS) {
    if (find.location !== location.id || !flags[find.accepted] || flags[find.completed]) continue;
    if (getItemCount(state, find.item) > 0 || random() >= find.chance) continue;
    addItem(state, find.item, 1);
    return find.note;
  }
  return null;
}

function addFishingXpRaw(state, amount) {
  const prof = state.professions.fishing;
  prof.exp += amount;
  let gained = 0;
  while (prof.level < FISHING_RULES.maxLevel && prof.exp >= xpToNextFishingLevel(prof.level)) {
    prof.exp -= xpToNextFishingLevel(prof.level);
    prof.level += 1;
    gained += 1;
  }
  if (prof.level >= FISHING_RULES.maxLevel) prof.exp = 0;
  prof.next = xpToNextFishingLevel(prof.level);
  return gained;
}

// Denní poptávka v Rybářské chatě: jeden druh ryby za 150 % (nejvýš 10 kusů za den).
export function dailyDemand(state, today = new Date()) {
  normalizeFishing(state);
  const day = today.toISOString().slice(0, 10);
  if (state.fishing.demand?.day !== day) {
    const pool = FISH.filter((fish) => fish.rarity !== 'legendary');
    const seed = [...day].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7);
    state.fishing.demand = { day, id: pool[Math.abs(seed) % pool.length].id, sold: 0 };
  }
  return state.fishing.demand;
}

// Výkupní cena kusu (chata = plná cena, denní poptávka ×1,5 do limitu).
export function sellPrice(state, itemId, demandAware = true) {
  const price = getItem(itemId)?.price ?? 0;
  if (!demandAware) return price;
  const demand = dailyDemand(state);
  if (demand.id === itemId && demand.sold < FISHING_RULES.dailyDemandLimit) return Math.round(price * FISHING_RULES.dailyDemandBonus);
  return price;
}

export const locationById = (id) => LOCATION_BY_ID[id] ?? null;
export const allLocations = () => LOCATIONS;

// Zisk XP → vyskakovací okno dovednosti (SkillXpEvents).
export function addFishingXp(state, amount, ...rest) {
  const before = skillXpBefore(state, 'fishing');
  const result = addFishingXpRaw(state, amount, ...rest);
  reportSkillXp(state, 'fishing', before, amount);
  return result;
}
