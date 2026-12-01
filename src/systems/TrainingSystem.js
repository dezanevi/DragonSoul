import {
  calculateStats,
  getMonsterSpecies
} from './MonsterSystem.js';
import { tr } from '../i18n/lang.js';

// Česky do historie monstra (dřív se psalo id statistiky, např. „force“).
const TRAINING_STAT_LABELS = { vitality: 'Vitalita', force: 'Síla', armor: 'Zbroj', aether: 'Magická síla', resolve: 'Magická obrana', tempo: 'Rychlost', precision: 'Přesnost' };

const STAT_NAMES = [
  'vitality',
  'force',
  'armor',
  'aether',
  'resolve',
  'tempo',
  'precision'
];

const MAX_PER_STAT = 255;
// Celkový strop 510 zrušen: bodů je tolik, kolik úrovní monstrum získalo (+ Výcvikové závaží).
const MAX_TOTAL = Infinity;

export function getTotalTrainingPoints(monster) {
  if (!monster?.trainingPoints) return 0;

  return STAT_NAMES.reduce(
    (total, stat) =>
      total + (Number(monster.trainingPoints[stat]) || 0),
    0
  );
}

// Přesnost má strop 98 (MonsterSystem.calculateStats) – na něm se už body do Přesnosti nepřidávají.
export const PRECISION_MAX = 98;
export function precisionMaxed(monster, stat = 'precision') {
  return stat === 'precision' && (Number(monster?.stats?.precision) || 0) >= PRECISION_MAX;
}

export function addTrainingPoints(monster, stat, amount = 1) {
  if (!monster || !STAT_NAMES.includes(stat)) {
    return { added: 0, total: getTotalTrainingPoints(monster) };
  }
  if (precisionMaxed(monster, stat)) {
    return { added: 0, total: getTotalTrainingPoints(monster), capped: true };
  }

  monster.trainingPoints ??= {};

  for (const name of STAT_NAMES) {
    monster.trainingPoints[name] ??= 0;
  }

  const requested = Math.max(0, Math.floor(Number(amount) || 0));
  const currentForStat = monster.trainingPoints[stat];
  const currentTotal = getTotalTrainingPoints(monster);

  const allowed = Math.max(
    0,
    Math.min(
      requested,
      MAX_PER_STAT - currentForStat,
      MAX_TOTAL - currentTotal
    )
  );

  if (allowed === 0) {
    return { added: 0, total: currentTotal };
  }

  const species = getMonsterSpecies(monster.speciesId);

  if (!species) {
    return { added: 0, total: currentTotal };
  }

  const oldMaxHp = Number(
    monster.stats?.vitality ?? monster.stats?.hp
  ) || 1;

  const oldCurrentHp = Number(monster.currentHp) || 0;

  monster.trainingPoints[stat] += allowed;

  monster.stats = calculateStats(
    species,
    monster.level,
    monster.geneticPotential,
    monster.trainingPoints
  );

  const hpIncrease = monster.stats.vitality - oldMaxHp;

  monster.currentHp =
    oldCurrentHp <= 0
      ? 0
      : Math.min(monster.stats.vitality, oldCurrentHp + hpIncrease);

  monster.history ??= [];
  monster.history.push(
    tr("Získalo {allowed} {v} do statistiky {v2}.", { allowed: tr(allowed), v: tr(allowed === 1 ? 'tréninkový bod' : allowed < 5 ? 'tréninkové body' : 'tréninkových bodů'), v2: tr(TRAINING_STAT_LABELS[stat] ?? stat) })
  );

  if (monster.history.length > 50) {
    monster.history.shift();
  }

  return {
    added: allowed,
    total: getTotalTrainingPoints(monster)
  };
}
