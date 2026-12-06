import { normalizeTalentProgress } from './TalentSystem.js';
import { syncIntellectMana, MANA_PER_INTELLECT } from './IntellectSystem.js';

const HERO_STAT_DEFAULTS = {
  attack: 7,
  defense: 3,
  magicAttack: 7,
  magicResistance: 3,
  intellect: 5,
  magicPower: 0
};

export function normalizeHeroStats(state) {
  if (!state) return state;

  for (const [stat, defaultValue] of Object.entries(HERO_STAT_DEFAULTS)) {
    const value = Number(state[stat]);

    state[stat] = Number.isFinite(value)
      ? Math.max(0, value)
      : defaultValue;
  }

  return state;
}

export function applyHeroLevelUp(state) {
  if (!state) return;

  normalizeHeroStats(state);
  syncIntellectMana(state);

  state.maxHp = (Number(state.maxHp) || 0) + 5;
  state.maxMp = (Number(state.maxMp) || 0) + 2;
  state.attack += 1;
  state.defense += 1;
  state.magicAttack += 1;
  state.magicResistance += 1;

  let extraManaFromIntellect = 0;

  // Každá pátá úroveň zvyšuje Intelekt – a s ním manu (+2) a Spell Power (+1).
  if ((Number(state.level) || 1) % 5 === 0) {
    state.intellect += 1;
    syncIntellectMana(state);
    extraManaFromIntellect = MANA_PER_INTELLECT;
  }

  state.hp = Math.min(
    state.maxHp,
    (Number(state.hp) || 0) + 5
  );

  state.mp = Math.min(
    state.maxMp,
    (Number(state.mp) || 0) + 2 + extraManaFromIntellect
  );

  // Body se automaticky dopočítají z aktuální úrovně:
  // jedna za každou sudou úroveň.
  normalizeTalentProgress(state);
}

// Hrdina: nejvýš úroveň 100, křivka jako u monster (MonsterSystem): do úrovně 19 úroveň × 20 EXP,
// od 20 úroveň × 40 (vyvážení 6. 12., dřív × 60 – hlavní linka do úr. 70 ≈ 15 h). Od úrovně 20 dostává za souboj i menší bonus za skupinu (BattleScene).
export const HERO_MAX_LEVEL = 100;
export const HERO_SLOW_LEVEL = 20;
export const heroXpToNext = (level) => (level >= HERO_MAX_LEVEL ? 0 : level * (level >= HERO_SLOW_LEVEL ? 40 : 20));

// Zkušenosti hrdiny (souboj i odměny úkolů). Vrací počet získaných úrovní.
export function addHeroExp(state, amount) {
  if (!state) return 0;
  state.level = Math.min(HERO_MAX_LEVEL, Math.max(1, Number(state.level) || 1));
  state.exp = (Number(state.exp) || 0) + Math.max(0, Math.round(Number(amount) || 0));
  let gained = 0;
  while (state.level < HERO_MAX_LEVEL && state.exp >= heroXpToNext(state.level)) {
    state.exp -= heroXpToNext(state.level);
    state.level += 1;
    applyHeroLevelUp(state);
    gained += 1;
  }
  if (state.level >= HERO_MAX_LEVEL) state.exp = 0;
  return gained;
}
