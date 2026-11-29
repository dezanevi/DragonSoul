// Intelekt hrdiny: základ 5, +1 každou 5. úroveň, + body z nasazené výbavy (gear.bonus.intellect).
// Každý bod nad základ dá +2 maximální many a +1 Spell Power (TalentSystem.getEffectiveSpellPower).
// Samostatný modul jen s daty předmětů – EquipmentSystem a postup úrovně ho importují bez kruhových závislostí.
import { getItem } from '../data/items.js';

export const INTELLECT_BASE = 5;
export const MANA_PER_INTELLECT = 2;

const num = (value, fallback) => (Number.isFinite(Number(value)) ? Number(value) : fallback);

export function gearIntellect(state) {
  let total = 0;
  for (const equipped of Object.values(state?.equipment ?? {})) total += Number(getItem(equipped?.id)?.gear?.bonus?.intellect) || 0;
  return total;
}

export const getHeroIntellect = (state) => num(state?.intellect, INTELLECT_BASE) + gearIntellect(state);
export const intellectBonusPoints = (state) => Math.max(0, getHeroIntellect(state) - INTELLECT_BASE);

// Mana z Intelektu je součástí state.maxMp; state.intellectMana pamatuje, kolik už je připočteno,
// takže nasazení / sundání výbavy a postup úrovně přičtou jen rozdíl.
export function syncIntellectMana(state) {
  if (!state) return;
  // Starší uložené hry: každý bod Intelektu z úrovní už přidal +1 many.
  if (state.intellectMana == null) state.intellectMana = Math.max(0, num(state.intellect, INTELLECT_BASE) - INTELLECT_BASE);
  const target = intellectBonusPoints(state) * MANA_PER_INTELLECT;
  const diff = target - (Number(state.intellectMana) || 0);
  if (!diff) return;
  state.maxMp = Math.max(0, (Number(state.maxMp) || 0) + diff);
  state.mp = Math.min(state.maxMp, Number(state.mp) || 0);
  state.intellectMana = target;
}
