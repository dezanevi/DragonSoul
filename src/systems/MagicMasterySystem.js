import spellRows from '../data/spells.json';

// Živly (Vzduch, Voda, Země, Oheň) rostou sesíláním kouzel až na úroveň 6; s každou úrovní
// přibude kouzlo. Světlo a Temná magie zkušenosti ze sesílání nezískávají – jejich úroveň
// posouvají příběhové události (EVENT_SCHOOLS, lightDarkLevelFromStory).
export const MAX_MASTERY_LEVEL = 6;
export const EVENT_SCHOOLS = ['light', 'dark'];

function experienceNeededForNextLevel(currentLevel) {
  return 20 * (currentLevel + 1);
}

// Kouzla školy do dané úrovně. Poslední kouzla Světla a Temné magie (final) se neučí úrovní –
// hrdina dostane jen jedno z nich podle volby na úrovni 70 (grantFinalSpell).
function unlockSpellsForMastery(save, school, level) {
  save.spellbook ??= [];
  const unlockedSpellIds = [];

  for (const spell of spellRows) {
    const requiredLevel = Number(spell.requiredMastery) || 0;
    if (spell.final) continue;

    if (
      spell.school === school &&
      requiredLevel <= level &&
      !save.spellbook.includes(spell.id)
    ) {
      save.spellbook.push(spell.id);
      unlockedSpellIds.push(spell.id);
    }
  }

  return unlockedSpellIds;
}

// Šest škol magie. Vzduch má hrdina od začátku (Mág), Vodu, Zemi a Oheň ho naučí učitelé
// (data/magicTeachers.js), Světlo a Temnou magii probudí příběh.
export const MAGIC_SCHOOLS = ['air', 'water', 'fire', 'earth', 'light', 'dark'];
export const STARTING_SCHOOLS = [];
export const MAGIC_SCHOOL_UNLOCKED = 'magic-school-unlocked';

export function isMagicSchoolUnlocked(save, school) {
  return Boolean(save?.magicMastery?.[school]?.unlocked);
}

// Doplní příznak odemčení starším uloženým hrám: odemčená je startovní
// škola a každá, ve které už hrdina má mistrovství.
export function normalizeMagicSchools(save) {
  if (!save) return save;
  save.magicMastery ??= {};
  for (const school of MAGIC_SCHOOLS) {
    const mastery = (save.magicMastery[school] ??= { level: 0, exp: 0 });
    mastery.unlocked ??= STARTING_SCHOOLS.includes(school) || (Number(mastery.level) || 0) > 0;
  }
  return save;
}

// Odemkne školu (učitel, příběh…): dostane úroveň 1 a s ní kouzla první úrovně.
// Vrací seznam nově odemčených kouzel.
export function unlockMagicSchool(save, school, events = null) {
  if (!save || !MAGIC_SCHOOLS.includes(school)) return null;
  normalizeMagicSchools(save);
  save.spellbook ??= [];

  const mastery = save.magicMastery[school];
  if (mastery.unlocked) return { school, alreadyUnlocked: true, unlockedSpellIds: [] };

  mastery.unlocked = true;
  mastery.level = Math.max(1, Number(mastery.level) || 0);
  mastery.exp = Math.max(0, Number(mastery.exp) || 0);

  const unlockedSpellIds = unlockSpellsForMastery(save, school, mastery.level);
  events?.emit(MAGIC_SCHOOL_UNLOCKED, { school, unlockedSpellIds });
  return { school, alreadyUnlocked: false, unlockedSpellIds };
}

// Příběhová úroveň Světla a Temné magie: každá událost posune obě školy o úroveň.
// 1 orčí válečník (Greenvale), 2 tábor stoupenců (Verdant Forest), 3 Opuštěný důl (Stonehelm),
// 4 Rytíř smrti (Sandwraith). Úroveň 5 zatím nemá událost, 6 = volba u Mága na úrovni 70.
export const LIGHT_DARK_EVENTS = [
  { level: 1, done: (save) => Boolean(save?.flags?.greenvaleCaveBossDefeated) },
  { level: 2, quest: 'verdant_follower_camp' },
  { level: 3, quest: 'stonehelm_old_mine' },
  { level: 4, quest: 'sandwraith_black_knight' }
];

export function lightDarkLevelFromStory(save, questDone) {
  let level = 0;
  for (const event of LIGHT_DARK_EVENTS) {
    const done = event.done ? event.done(save) : questDone(event.quest);
    if (done) level = Math.max(level, event.level);
  }
  return level;
}

// Nastaví Světlu a Temné magii úroveň a přidá kouzla. Vrací nová kouzla.
// exact: úroveň přesně podle příběhu – obě školy stejně, starší hry (úroveň Světla ze sesílání)
// se srovnají a kouzla nad úrovní se odeberou. Bez exact se úroveň nikdy nesníží.
export function raiseLightDark(save, level, { exact = false } = {}) {
  if (!save || level <= 0) return [];
  normalizeMagicSchools(save);
  const added = [];
  const finalGranted = (save.spellbook ?? []).some((id) => spellRows.find((s) => s.id === id)?.final);
  for (const school of EVENT_SCHOOLS) {
    const mastery = save.magicMastery[school];
    mastery.unlocked = true;
    const target = exact && !finalGranted ? level : Math.max(Number(mastery.level) || 0, level);
    mastery.level = Math.min(MAX_MASTERY_LEVEL, target);
    if (exact && !finalGranted) {
      save.spellbook = (save.spellbook ?? []).filter((id) => {
        const spell = spellRows.find((s) => s.id === id);
        return !spell || spell.school !== school || (Number(spell.requiredMastery) || 0) <= mastery.level;
      });
    }
    mastery.exp = 0;
    added.push(...unlockSpellsForMastery(save, school, mastery.level));
  }
  return added;
}

// Poslední kouzlo Světla (Mág ušetřen) nebo Temné magie (Mág zabit) – úroveň 70.
export function grantFinalSpell(save, school) {
  if (!save || !EVENT_SCHOOLS.includes(school)) return null;
  const spell = spellRows.find((s) => s.school === school && s.final);
  if (!spell) return null;
  raiseLightDark(save, MAX_MASTERY_LEVEL);
  save.spellbook ??= [];
  if (!save.spellbook.includes(spell.id)) save.spellbook.push(spell.id);
  return spell;
}

// Kouzla do spellbooku podle aktuálních úrovní (starší hry, nová kouzla); kouzla, která už ve
// hře nejsou, se odeberou.
export function syncSpellbook(save) {
  if (!save) return save;
  normalizeMagicSchools(save);
  const known = new Set(spellRows.map((s) => s.id));
  save.spellbook = (save.spellbook ?? []).filter((id) => known.has(id));
  for (const school of MAGIC_SCHOOLS) {
    const mastery = save.magicMastery[school];
    if (!mastery.unlocked) continue;
    mastery.level = Math.min(MAX_MASTERY_LEVEL, Number(mastery.level) || 0);
    unlockSpellsForMastery(save, school, mastery.level);
  }
  return save;
}

const NO_GAIN = { gained: 0, levelsGained: 0, level: 0, experience: 0, experienceToNext: 0, unlockedSpellIds: [] };

export function gainMagicExperience(save, school, amount = 5) {
  // Zamčená škola ani Světlo / Temná magie zkušenosti nezískávají.
  if (!save || !school || save?.magicMastery?.[school]?.unlocked === false) return { ...NO_GAIN };
  if (EVENT_SCHOOLS.includes(school)) return { ...NO_GAIN, level: Number(save.magicMastery?.[school]?.level) || 0 };

  save.magicMastery ??= {};
  save.spellbook ??= [];

  save.magicMastery[school] ??= {
    level: 0,
    exp: 0
  };

  const mastery = save.magicMastery[school];

  mastery.level = Math.max(
    0,
    Math.min(MAX_MASTERY_LEVEL, Number(mastery.level) || 0)
  );

  mastery.exp = Math.max(0, Number(mastery.exp) || 0);

  if (mastery.level >= MAX_MASTERY_LEVEL) {
    mastery.exp = 0;

    return {
      gained: 0,
      levelsGained: 0,
      level: mastery.level,
      experience: mastery.exp,
      experienceToNext: 0,
      unlockedSpellIds: []
    };
  }

  const gained = Math.max(0, Math.floor(Number(amount) || 0));
  mastery.exp += gained;

  let levelsGained = 0;

  while (mastery.level < MAX_MASTERY_LEVEL) {
    const needed = experienceNeededForNextLevel(mastery.level);

    if (mastery.exp < needed) break;

    mastery.exp -= needed;
    mastery.level += 1;
    levelsGained += 1;
  }

  if (mastery.level >= MAX_MASTERY_LEVEL) {
    mastery.exp = 0;
  }

  const unlockedSpellIds = unlockSpellsForMastery(
    save,
    school,
    mastery.level
  );

  const experienceToNext =
    mastery.level >= MAX_MASTERY_LEVEL
      ? 0
      : experienceNeededForNextLevel(mastery.level) - mastery.exp;

  return {
    gained,
    levelsGained,
    level: mastery.level,
    experience: mastery.exp,
    experienceToNext,
    unlockedSpellIds
  };
}
