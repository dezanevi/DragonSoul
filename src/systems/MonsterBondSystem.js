import { learnBondSkill } from './MonsterSkillSystem.js';
import { tr } from '../i18n/lang.js';

const BOND_LEVELS = [
  { minimum: 0, name: 'Cizinec' },
  { minimum: 20, name: 'Známý' },
  { minimum: 40, name: 'Přítel' },
  { minimum: 60, name: 'Věrný' },
  { minimum: 80, name: 'Oddaný' },
  { minimum: 100, name: 'Soulbound' }
];

export function getBondLevel(value) {
  const bond = Math.max(0, Math.min(100, Number(value) || 0));

  for (let index = BOND_LEVELS.length - 1; index >= 0; index--) {
    if (bond >= BOND_LEVELS[index].minimum) {
      return BOND_LEVELS[index].name;
    }
  }

  return BOND_LEVELS[0].name;
}

// options.breakSoulbound: pokles platí i pro Soulbound (Temná magie) – monstrum pak ztratí
// Bond schopnost, ale až po souboji (BattleScene → forgetBondSkills).
export function changeMonsterBond(monster, amount, reason = '', { breakSoulbound = false } = {}) {
  if (!monster) {
    return {
      oldValue: 0,
      newValue: 0,
      levelUp: false,
      bondSkillResult: null
    };
  }

  const oldValue = Math.max(0, Math.min(100, Number(monster.bond) || 0));
  const oldLevel = getBondLevel(oldValue);

  // Soulbound (100) je trvalý: prohra, omdlení ani Temná magie (karma) důvěru už nesníží.
  if (oldValue >= 100 && !(breakSoulbound && amount < 0)) {
    monster.bond = 100;
    return { oldValue, newValue: 100, oldLevel, newLevel: oldLevel, levelUp: false, bondSkillResult: null };
  }

  monster.bond = Math.max(
    0,
    Math.min(100, oldValue + Math.floor(amount))
  );

  const newLevel = getBondLevel(monster.bond);

  monster.history ??= [];

  if (monster.bond !== oldValue && reason) {
    monster.history.push(
      tr("{reason}: důvěra {oldValue} → {bond}.", { reason: tr(reason), oldValue: tr(oldValue), bond: tr(monster.bond) })
    );

    if (monster.history.length > 50) {
      monster.history.shift();
    }
  }

  let bondSkillResult = null;

  if (oldValue < 100 && monster.bond >= 100) {
    bondSkillResult = learnBondSkill(monster);
  }

  return {
    oldValue,
    newValue: monster.bond,
    oldLevel,
    newLevel,
    levelUp: oldLevel !== newLevel,
    bondSkillResult
  };
}

export function rewardBondForVictory(monster) {
  // Důvěra: +1 za vyhraný souboj, −2 za prohraný, −1 za omdlení (BattleScene).
  return changeMonsterBond(
    monster,
    1,
    'Společné vítězství po boku svého lovce'
);
}

export function getMonsterBondBonuses(monster) {
  const bond = Math.max(
    0,
    Math.min(100, Number(monster?.bond) || 0)
  );

  return {
    attack: Math.floor(bond / 20),
    defense: Math.floor(bond / 40),
    speed: bond >= 80 ? 1 : 0
  };
}
