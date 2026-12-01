// ======================================================================
// Drop vybavení z monster (úkol Dropy): ke každé kořisti malá šance na kus výbavy z Kovářství
// nebo Řemeslnictví, který odpovídá úrovni monstra (oblasti), a vzácně kus o až 5 úrovní výš.
//
//   běžná šance GEAR_DROP_CHANCE podle vzácnosti druhu (2 % běžné, 3 % neobvyklé, 5 % vzácné+),
//   úroveň kusu = úroveň monstra − GEAR_LEVEL_BELOW … úroveň monstra,
//   vyšší kus: GEAR_HIGH_CHANCE (0,5 %), úroveň monstra + 1 … + GEAR_HIGH_ABOVE (5).
// Šance zvyšuje Štěstí a lektvary kořisti (random z BattleScene – dropRandom).
// Bez receptů za úkoly a talenty (ty zůstávají odměnou) a bez legendárních kusů.
// ======================================================================

import { SMITHING_RECIPES, smithingOutputId } from '../data/smithing.js';
import { CRAFTING_RECIPES, craftingOutputId } from '../data/crafting.js';
import { getItem } from '../data/items.js';

export const GEAR_DROP_CHANCE = { common: 0.02, uncommon: 0.03, rare: 0.05 };
export const GEAR_HIGH_CHANCE = 0.005;
export const GEAR_LEVEL_BELOW = 6;
export const GEAR_HIGH_ABOVE = 5;
const EXCLUDED_ORIGINS = new Set(['quest', 'talent']);

let pool = null;
// [{ id, level }] – výbava (slot + gear), kterou jde vyrobit.
function gearPool() {
  if (pool) return pool;
  pool = [];
  const add = (recipe, id) => {
    if (EXCLUDED_ORIGINS.has(recipe.origin)) return;
    const item = getItem(id);
    if (!item?.slot || !item.gear || item.rarity === 'legendary') return;
    pool.push({ id, level: Number(recipe.level) || 1 });
  };
  for (const r of SMITHING_RECIPES) if (r.effect?.slot) add(r, smithingOutputId(r));
  for (const r of CRAFTING_RECIPES) if (r.effect?.slot) add(r, craftingOutputId(r));
  return pool;
}

const pick = (list, random) => list[Math.floor(random() * list.length) % list.length];

// Kus výbavy z rozsahu úrovní; když v něm nic není, nejbližší nižší úroveň.
function gearInRange(min, max, random) {
  const all = gearPool();
  let list = all.filter((g) => g.level >= min && g.level <= max);
  if (!list.length) {
    const lower = all.filter((g) => g.level <= max);
    const top = Math.max(...lower.map((g) => g.level));
    list = lower.filter((g) => g.level === top);
  }
  return list.length ? pick(list, random).id : null;
}

// Drop výbavy pro poražené monstrum: id předmětu, nebo null.
// chanceRandom = náhoda kořisti (zohlední Štěstí), random = výběr kusu.
export function rollGearDrop(monster, rarity, chanceRandom = Math.random, random = Math.random) {
  const level = Math.max(1, Number(monster?.level) || 1);
  if (chanceRandom() < GEAR_HIGH_CHANCE) return gearInRange(level + 1, level + GEAR_HIGH_ABOVE, random);
  const chance = GEAR_DROP_CHANCE[rarity] ?? (['epic', 'legendary'].includes(rarity) ? GEAR_DROP_CHANCE.rare : GEAR_DROP_CHANCE.common);
  if (chanceRandom() < chance) return gearInRange(Math.max(1, level - GEAR_LEVEL_BELOW), level, random);
  return null;
}
