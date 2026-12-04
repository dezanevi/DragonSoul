// ======================================================================
// Denní lovecké úkoly Lovce v Lovecké chatě (Greenvale).
//
// Jednou za herní den (state.time.day) dá Lovec jeden úkol: ulovit několik monster jednoho
// druhu z luk Greenvale, každé aspoň na zadané úrovni. Úroveň se odvíjí od průměrné úrovně
// party (průměr − HUNT_LEVEL_MARGIN). Když je tým silnější, než co Greenvale nabízí, Lovec
// hráče pošle do Verdant Forest. Vzácně (HUNT_STAG_CHANCE) chce Thornroot Staga – jen jednoho
// a poradí noční lov (vzácná setkání jsou v noci častější).
//
// Denní úkoly Lovec dává až po úkolu První lov (lovecká zkouška, flags.firstHuntDone).
// Úkol platí do konce herního dne; splněný, ale nevyzvednutý zůstává, dokud si hráč nepřijde
// pro odměnu. Přijatý úkol sleduje HUD v panelu s objednávkami obchodu (ui/questTracker.js).
// Odměna: zlato, EXP hrdiny a HUNT_DIPLOMACY_XP do Diplomacie.
//
// Stav: state.hunterDaily = { day, species, qty, minLevel, progress, status: 'active' | 'claimed' }
// Úlovek se počítá v BattleScene.faintUnit (poražené, ne ochočené monstrum, i v simulaci).
// ======================================================================

import { SKILL_XP_RATE } from '../data/skillXp.js';
import { GREENVALE_MAP } from '../data/maps/greenvale.js';
import { getMonsterSpecies } from './MonsterSystem.js';
import { addHeroExp } from './HeroProgressionSystem.js';
import { normalizeTime } from './TimeSystem.js';
import { tr } from '../i18n/lang.js';
import { addDiplomacyXp } from './DiplomacySystem.js';

export const HUNT_REGION = 'Greenvale';
export const HUNT_LODGE = 'greenvale_hunter_lodge'; // Lovecká chata (budova i interiér)
export const HUNT_STAG = 'thornroot_stag';
export const HUNT_LEVEL_MARGIN = 3; // lovec chce úlovky aspoň na úrovni (průměr party − 3)
export const HUNT_STAG_CHANCE = 0.15;
export const HUNT_DIPLOMACY_XP = 25;

// Denní úkoly až po Prvním lovu (lovecké zkoušce).
export const huntUnlocked = (state) => Boolean(state?.flags?.firstHuntDone);
const isDone = (quest) => quest.progress >= quest.qty;

// Druhy luk Greenvale a nejvyšší úroveň, na které se dají potkat (vzácný jelen = louka + 1).
function huntPool() {
  const pool = new Map();
  for (const zone of GREENVALE_MAP.encounterZones ?? []) {
    const top = zone.level?.[1] ?? 1;
    for (const id of zone.species ?? []) {
      const max = id === HUNT_STAG ? top + 1 : top;
      pool.set(id, Math.max(pool.get(id) ?? 0, max));
    }
  }
  return pool;
}

export function partyAverageLevel(state) {
  const party = (state?.party ?? []).filter((m) => m);
  if (!party.length) return 1;
  return Math.round(party.reduce((sum, m) => sum + (Number(m.level) || 1), 0) / party.length);
}

export const huntMinLevel = (state) => Math.max(1, partyAverageLevel(state) - HUNT_LEVEL_MARGIN);

// Náhoda podle dne (stejný den = stejný úkol, i po znovunačtení hry).
// Promíchání (murmur3 finalizer), ať se sousední dny liší (jinak by jelen vyšel několik dní po sobě).
function daySeed(day, salt) {
  let h = Math.imul((Number(day) || 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt + 1, 0xc2b2ae35);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}

// Nový úkol pro daný den (stav hry nemění). null = tým je na Greenvale silný.
function pickHunt(state, day) {
  const minLevel = huntMinLevel(state);
  const pool = huntPool();
  const normal = [...pool].filter(([id, max]) => id !== HUNT_STAG && max >= minLevel).map(([id]) => id);
  const stagOk = (pool.get(HUNT_STAG) ?? 0) >= minLevel;
  if (!normal.length && !stagOk) return null;
  const stag = stagOk && (!normal.length || (daySeed(day, 1) % 1000) / 1000 < HUNT_STAG_CHANCE);
  const species = stag ? HUNT_STAG : normal[daySeed(day, 2) % normal.length];
  return { day, species, qty: stag ? 1 : 3 + (daySeed(day, 3) % 3), minLevel, progress: 0, status: 'active' };
}

// Úkol na dnešek: vytvoří nový (nový den) nebo vrátí dnešní. null = tým je na Greenvale silný.
export function hunterDaily(state) {
  const day = normalizeTime(state).day;
  const current = state.hunterDaily;
  if (current?.day === day) return current;
  // Splněný úkol z dřívějška čeká na vyzvednutí odměny (nepropadá).
  if (current?.status === 'active' && isDone(current)) return current;
  const next = pickHunt(state, day);
  if (next) state.hunterDaily = next;
  return next;
}

// Značka nad Lovcem (v chatě i nad budovou): '!' = dnes má nový úkol, '?' = splněný úkol čeká
// na odměnu, null = nic (úkol běží, dnešní je hotový, nebo tým je na Greenvale silný).
export function huntMark(state) {
  if (!huntUnlocked(state)) return null;
  const quest = state.hunterDaily;
  if (quest?.status === 'active' && isDone(quest)) return '?';
  const day = normalizeTime(state).day;
  if (quest?.day === day) return null;
  return pickHunt(state, day) ? '!' : null;
}

export function huntReward(quest) {
  const stag = quest.species === HUNT_STAG;
  return {
    gold: stag ? 60 + quest.minLevel * 6 : quest.qty * (8 + quest.minLevel * 2),
    exp: stag ? 40 + quest.minLevel * 10 : quest.qty * (10 + quest.minLevel * 3)
  };
}

export const huntSpeciesName = (quest) => getMonsterSpecies(quest.species)?.name ?? quest.species;

// Úlovek z BattleScene.faintUnit. Vrací text do přehledu po boji, nebo null.
export function recordHuntKill(state, monster) {
  const quest = state?.hunterDaily;
  if (!quest || quest.status !== 'active' || quest.progress >= quest.qty) return null;
  if (quest.day !== normalizeTime(state).day) return null; // úkol z minulého dne propadl
  if ((state.region || HUNT_REGION) !== HUNT_REGION) return null;
  if (monster?.speciesId !== quest.species || (Number(monster.level) || 0) < quest.minLevel) return null;
  quest.progress += 1;
  return quest.progress >= quest.qty
    ? tr('Lovecký úkol splněn ({progress}/{qty}) – vrať se za Lovcem do Lovecké chaty.', { progress: quest.progress, qty: quest.qty })
    : tr('Lovecký úkol: {name} {progress}/{qty}.', { name: tr(huntSpeciesName(quest)), progress: quest.progress, qty: quest.qty });
}

// Denní úkol pro HUD (panel vedle objednávek): { quest, name, ready } nebo null.
// Ukazuje se přijatý úkol dneška a splněný nevyzvednutý. Stav hry nemění.
export function trackedHunt(state) {
  const quest = state?.hunterDaily;
  if (!huntUnlocked(state) || !quest || quest.status !== 'active') return null;
  const ready = isDone(quest);
  if (!ready && quest.day !== normalizeTime(state).day) return null;
  return { quest, name: huntSpeciesName(quest), ready };
}

// Rozhovor s Lovcem: vrací řádky dialogu (a případně vyplatí odměnu).
export function hunterTalk(state) {
  const quest = hunterDaily(state);
  if (!quest) {
    return [
      tr('Tvoje monstra jsou na zdejší louky už moc silná – průměr úrovně {level}.', { level: partyAverageLevel(state) }),
      'Pro takového lovce tu práci nemám. Zkus to ve Verdant Forest, tam se loví větší zvěř.'
    ];
  }
  const name = tr(huntSpeciesName(quest));
  if (quest.status === 'claimed') return ['Dnešní lov je hotový. Přijď zítra, něco pro tebe najdu.'];
  if (quest.progress >= quest.qty) {
    const reward = huntReward(quest);
    state.gold = (Math.floor(Number(state.gold) || 0)) + reward.gold;
    addHeroExp(state, reward.exp);
    addDiplomacyXp(state, HUNT_DIPLOMACY_XP, 'Lovecký úkol');
    quest.status = 'claimed';
    return [
      tr('Výborně, {name} {qty}× – přesně, co jsem potřeboval.', { name, qty: quest.qty }),
      tr('Tady máš odměnu: {gold} zlata, {exp} EXP a {xp} XP Diplomacie. Zítra budu mít další práci.', { gold: reward.gold, exp: reward.exp, xp: HUNT_DIPLOMACY_XP * SKILL_XP_RATE })
    ];
  }
  if (quest.species === HUNT_STAG) {
    return [
      tr('Dneska mám vzácnou zakázku: jednoho Thornroot Staga, aspoň úrovně {level}.', { level: quest.minLevel }),
      'Jeleni se ukazují málokdy a nejčastěji v noci. Vyraz po setmění na louky, kde se pasou – na Útesu ztracených je šance největší.',
      tr('Zatím: {progress}/{qty}.', { progress: quest.progress, qty: quest.qty })
    ];
  }
  return [
    tr('Na loukách se přemnožil {name}. Ulov jich {qty}, každého aspoň úrovně {level}.', { name, qty: quest.qty, level: quest.minLevel }),
    tr('Zatím: {progress}/{qty}. Ochočené se nepočítají – lovec potřebuje úlovek.', { progress: quest.progress, qty: quest.qty }),
    'Platí do půlnoci. Postup uvidíš vpravo nahoře u objednávek.'
  ];
}
