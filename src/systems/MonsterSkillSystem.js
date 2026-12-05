import skillRows from '../data/skills.json';
import { normalizeElement as normalizeElementName } from './ElementSystem.js';
import speciesSkillProfiles from '../data/monsterSkillProfiles.json';
import speciesSkillData from '../data/speciesSkills.json';
import { tr } from '../i18n/lang.js';

const SKILLS_BY_ID = new Map(
  [...skillRows, ...speciesSkillData.skills].map((skill) => [skill.id, skill])
);

// ------------------------------------------------------------ schopnosti druhů (vlastní monstra)
// Divoká monstra mají schopnosti podle elementu / typu (níže). Monstrum hráče (choicesOpen) má
// místo obecné výchozí schopnosti vlastní schopnost druhu a na úrovních CHOICE_LEVELS si vybere
// 1 ze 4 schopností druhu (data/speciesSkills.json, generuje tools/gen-species-skills.cjs).
// Chycené monstrum přijde s divokými schopnostmi; výběr se mu otevře, až u hráče postoupí o úroveň.
// Volby: monster.skillChoices = { 10: skillId, … }. Přeučení u strážného na radnici (RESPEC_COST).
// Učení a přeučování (schválený návrh):
// • Tabulka je základ: podpisová od startu, úroveň 10 podle tabulky (i divoká monstra).
// • Milníky 20/40/80 dosažené u hráče = výběr 1 ze 4 místo pevné schopnosti. Chycené monstrum si
//   nechá, co mělo; vybírá jen milníky, kterých dosáhne u hráče (monster.choiceFrom = úroveň, od které).
// • Přeučení milníku 10/20/40/80 u strážného na radnici za RESPEC_COST.
// • Knihy schopností (vzácná kořist) naučí schopnost elementu; plné místo se uvolní zapomenutím jiné.
//   Zapomenutou schopnost z tabulky / výběru vrátí strážný za polovinu ceny milníku.
// • Bond schopnost se nepřeučuje ani nezapomíná.
export const SKILL_CHOICES_ENABLED = true;
export const CHOICE_LEVELS = [20, 40, 80];
export const RESPEC_LEVELS = [10, 20, 40, 80];
export const RESPEC_COST = { 1: 50, 10: 50, 20: 100, 40: 200, 80: 400 };
export const restoreCost = (level) => Math.round((RESPEC_COST[level] ?? 50) / 2);
export const getSpeciesStarterId = (speciesId) => speciesSkillData.starters[normalizeSpeciesId(speciesId)] ?? null;
export const getSkillChoiceIds = (speciesId, level) => speciesSkillData.choices[normalizeSpeciesId(speciesId)]?.[level] ?? [];

// Úrovně, na kterých si monstrum může vybrat schopnost a ještě nevybralo.
export function pendingSkillChoices(monster) {
  if (!SKILL_CHOICES_ENABLED || !monster || monster.choiceFrom == null) return [];
  const level = Number(monster.level) || 1;
  return CHOICE_LEVELS.filter((l) => level >= l && l > monster.choiceFrom && !monster.skillChoices?.[l] && getSkillChoiceIds(monster.speciesId, l).length);
}

// Monstrum hráče: od této úrovně si milníky vybírá (chycené / starší uložené hry – od současné).
export function openSkillChoices(monster) {
  if (!monster || monster.choiceFrom != null) return false;
  monster.choiceFrom = Number(monster.level) || 1;
  monster.choicesOpen = true;
  monster.skillChoices ??= {};
  return true;
}

// Milník s výběrem: pevná schopnost tabulky se na něm neučí (hráč vybírá 1 ze 4).
export const isChoiceMilestone = (monster, level) =>
  SKILL_CHOICES_ENABLED && monster?.choiceFrom != null && CHOICE_LEVELS.includes(level) && level > monster.choiceFrom;

// Schopnost milníku (úroveň 1 = podpisová, 10/20/40/80): vybraná, jinak z tabulky.
export function milestoneSkillId(monster, level) {
  if (monster?.skillChoices?.[level]) return monster.skillChoices[level];
  return getSkillsLearnedAtLevel(monster?.speciesId, level, monster?.element)[0] ?? null;
}

const regularSkills = (monster) => (monster?.skills ?? []).filter((id) => !getSkill(id)?.bondOnly);
export const hasFreeSkillSlot = (monster) => regularSkills(monster).length < MAX_REGULAR_SKILLS;

// Přidá schopnost před Bond schopnost (ta je vždy poslední).
function insertSkill(monster, skillId) {
  monster.skills ??= [];
  const bondIndex = monster.skills.findIndex((id) => getSkill(id)?.bondOnly);
  if (bondIndex >= 0) monster.skills.splice(bondIndex, 0, skillId); else monster.skills.push(skillId);
  monster.skillUses ??= {};
  monster.skillUses[skillId] = getSkill(skillId)?.maxUses ?? 20;
}

// Odkud schopnost je: { source: 'milestone', level } | { source: 'book' } | null (Bond / neznámá).
export function skillOrigin(monster, skillId) {
  if (getSkill(skillId)?.bondOnly) return null;
  if ((monster?.bookSkills ?? []).includes(skillId)) return { source: 'book' };
  for (const level of [1, ...RESPEC_LEVELS]) if (milestoneSkillId(monster, level) === skillId) return { source: 'milestone', level };
  return { source: 'milestone', level: 1 };
}

// Zapomene schopnost (kvůli knize). Z milníku se zapíše do monster.forgottenSkills – strážný ji
// vrátí za polovinu; schopnost z knihy se ztratí. replacedBy = schopnost, která místo zabrala.
export function forgetForReplacement(monster, skillId, replacedBy = null) {
  const origin = skillOrigin(monster, skillId);
  if (!origin || !forgetSkill(monster, skillId)) return false;
  if (origin.source === 'book') monster.bookSkills = (monster.bookSkills ?? []).filter((id) => id !== skillId);
  else {
    monster.forgottenSkills = (monster.forgottenSkills ?? []).filter((f) => f.id !== skillId);
    monster.forgottenSkills.push({ id: skillId, level: origin.level, replacedBy });
  }
  return true;
}

// ------------------------------------------------------------ knihy schopností
// Kniha elementu naučí monstrum toho elementu jednu ze schopností elementu (tabulka 10/20/40/80),
// kterou ještě nezná a na kterou má úroveň.
export const SKILL_BOOK_ELEMENTS = ['fire', 'water', 'earth', 'air', 'verdant', 'dark', 'light'];
export const skillBookId = (element) => `skill_book_${element}`;
export function bookSkillOptions(monster, element) {
  if (!monster || normalizeElement(monster.element) !== element) return [];
  const table = LEVEL_SKILLS_BY_ELEMENT[element] ?? {};
  return Object.entries(table)
    .filter(([level, id]) => (Number(monster.level) || 1) >= Number(level) && SKILLS_BY_ID.has(id) && !(monster.skills ?? []).includes(id))
    .map(([, id]) => id)
    .filter((id, i, list) => list.indexOf(id) === i);
}

// Kniha jako kořist z poraženého monstra (jeho element): boss jistě, vzácné noční monstrum 20 %,
// ostatní od úrovně 10 šance 0,5 %. Vrací id knihy nebo null.
export const SKILL_BOOK_CHANCE = { boss: 1, rare: 0.2, common: 0.005, minLevel: 10 };
export function rollSkillBook(wild, { boss = false, random = Math.random } = {}) {
  const element = normalizeElement(wild?.element);
  if (!SKILL_BOOK_ELEMENTS.includes(element)) return null;
  const chance = boss ? SKILL_BOOK_CHANCE.boss : wild.nightRare ? SKILL_BOOK_CHANCE.rare
    : (Number(wild.level) || 1) >= SKILL_BOOK_CHANCE.minLevel ? SKILL_BOOK_CHANCE.common : 0;
  return random() < chance ? skillBookId(element) : null;
}

// Naučí schopnost z knihy (forgetId = schopnost, která uvolní místo, když je plno).
export function learnFromBook(monster, skillId, forgetId = null) {
  const skill = getSkill(skillId);
  if (!monster || !skill) return { success: false, reason: 'Schopnost nebyla nalezena.' };
  if ((monster.skills ?? []).includes(skillId)) return { success: false, reason: 'Monstrum tuto schopnost už zná.' };
  if (!hasFreeSkillSlot(monster)) {
    if (!forgetId) return { success: false, reason: 'Monstrum má plno schopností – vyber, kterou zapomene.' };
    if (!forgetForReplacement(monster, forgetId, skillId)) return { success: false, reason: 'Tuto schopnost zapomenout nejde.' };
  }
  insertSkill(monster, skillId);
  monster.bookSkills = [...(monster.bookSkills ?? []), skillId];
  monster.history ??= [];
  monster.history.push(tr('Z knihy se naučilo schopnost {name}.', { name: tr(skill.name) }));
  return { success: true, skill };
}

// Strážný: vrátí zapomenutou schopnost milníku. Místo uvolní schopnost, která ji nahradila
// (z knihy – ta se ztratí), jinak volné místo.
export function restoreForgottenSkill(monster, skillId) {
  const record = (monster?.forgottenSkills ?? []).find((f) => f.id === skillId);
  if (!record) return { success: false, reason: 'Tuto schopnost monstrum nezapomnělo.' };
  if (!hasFreeSkillSlot(monster)) {
    const replacer = record.replacedBy && monster.skills.includes(record.replacedBy) ? record.replacedBy : null;
    if (!replacer) return { success: false, reason: 'Monstrum nemá volné místo pro schopnost.' };
    forgetSkill(monster, replacer);
    monster.bookSkills = (monster.bookSkills ?? []).filter((id) => id !== replacer);
  }
  insertSkill(monster, skillId);
  monster.forgottenSkills = monster.forgottenSkills.filter((f) => f.id !== skillId);
  const skill = getSkill(skillId);
  monster.history ??= [];
  monster.history.push(tr('Znovu se naučilo schopnost {name}.', { name: tr(skill?.name ?? skillId) }));
  return { success: true, skill };
}

// Vybere (nebo přeučí) schopnost na úrovni level. Nahradí předchozí volbu té úrovně, jinak divokou
// schopnost, kterou se monstrum na té úrovni naučilo. Vrací { success, skill, replaced, reason }.
export function chooseSkill(monster, level, skillId) {
  const options = getSkillChoiceIds(monster?.speciesId, level);
  if (!monster || !options.includes(skillId)) return { success: false, reason: 'Tuto schopnost si na této úrovni vybrat nejde.' };
  if ((Number(monster.level) || 1) < level) return { success: false, reason: tr('Výběr se otevře na úrovni {level}.', { level }) };
  openSkillChoices(monster);
  monster.skillChoices ??= {};
  monster.skills ??= [];
  const current = milestoneSkillId(monster, level);
  if (current === skillId && monster.skills.includes(skillId)) return { success: false, reason: 'Tuto schopnost už má vybranou.' };
  if (monster.skills.includes(skillId)) return { success: false, reason: 'Monstrum tuto schopnost už zná.' };
  // Zapomenutý milník se přeučením vrací rovnou (záznam o zapomenutí zmizí).
  const forgotten = (monster.forgottenSkills ?? []).find((f) => f.level === level);
  const replaced = current && monster.skills.includes(current) ? current : null;
  if (!replaced && !hasFreeSkillSlot(monster)) return { success: false, reason: 'Monstrum nemá volné místo – nejdřív u strážného vrať zapomenutou schopnost.' };
  const index = replaced ? monster.skills.indexOf(replaced) : -1;
  if (index >= 0) monster.skills[index] = skillId;
  else insertSkill(monster, skillId);
  if (forgotten) monster.forgottenSkills = monster.forgottenSkills.filter((f) => f !== forgotten);
  if (replaced && monster.skillUses) delete monster.skillUses[replaced];
  monster.skillUses ??= {};
  monster.skillUses[skillId] = getSkill(skillId)?.maxUses ?? 20;
  monster.skillChoices[level] = skillId;
  const skill = getSkill(skillId);
  monster.history ??= [];
  monster.history.push(tr('Na úrovni {level} si vybralo schopnost {name}.', { level, name: tr(skill.name) }));
  return { success: true, skill, replaced };
}

// Podpisová + 4 milníky (10/20/40/80) + 1 z knihy = 6 běžných, + Bond = 7.
export const MAX_ACTIVE_SKILLS = 7;
export const MAX_REGULAR_SKILLS = 6;

// Podpisová schopnost druhu = startovní schopnost každého monstra (divokého i vlastního).
// 16 druhů má svou dosavadní (monsterSkillProfiles.signatures), ostatní schopnost druhu
// z data/speciesSkills.json (označená jako podpisová). Obecné Kousnutí, Klovnutí… se už neučí.
export const SIGNATURE_LEVEL = 1;
export function getSignatureSkillId(speciesId) {
  const id = speciesSkillProfiles.signatures?.[normalizeSpeciesId(speciesId)] ?? speciesSkillData.starters[normalizeSpeciesId(speciesId)];
  return id && SKILLS_BY_ID.has(id) ? id : null;
}
// Úrovně, na kterých se druh učí další schopnosti (podle tabulky elementu / typu).
export function skillUnlockLevels() {
  return [10, 20, 40, 80];
}

const STARTER_SKILLS_BY_ELEMENT = {
  fire: 'ember_breath',
  water: 'water_jet',
  earth: 'stone_fist',
  air: 'spark',
  verdant: 'vine_whip',
  dark: 'quick_claw',
  light: 'spark'
};

const LEVEL_SKILLS_BY_ELEMENT = {
  fire: {
    10: 'howl',
    20: 'cinder_maw',
    40: 'ember_claw',
    80: 'volcanic_breath'
  },
  water: {
    10: 'healing_pulse',
    20: 'undertow_fang',
    40: 'tentacle_crush',
    80: 'rime_lance'
  },
  earth: {
    10: 'stone_skin',
    20: 'faultbreaker',
    40: 'crushing_slam',
    80: 'horn_charge'
  },
  air: {
    10: 'howl',
    20: 'gale_pounce',
    40: 'wing_cleave',
    80: 'pounce'
  },
  verdant: {
    10: 'healing_pulse',
    20: 'briar_rend',
    40: 'spore_burst',
    80: 'web_snare'
  },
  dark: {
    10: 'howl',
    20: 'gloomfang',
    40: 'spirit_drain',
    80: 'venom_spit'
  },
  light: {
    10: 'healing_pulse',
    20: 'starwake_lance',
    40: 'crystal_shard',
    80: 'mystic_burst'
  }
};

const BOND_SKILLS_BY_ELEMENT = {
  fire: 'caldera_heart',
  water: 'abyssal_current',
  earth: 'mountain_verdict',
  air: 'tempest_crown',
  verdant: 'elderbloom_aegis',
  dark: 'abyssal_eclipse',
  light: 'celestial_convergence'
};

// Element se převádí stejně jako v ElementSystem (Flame → fire, Stone → earth…).
function normalizeElement(element) {
  return normalizeElementName(element);
}

function normalizeSpeciesId(speciesId) {
  return String(speciesId ?? '').trim().toLowerCase();
}

const SPECIES_ARCHETYPE_BY_ID = new Map();

for (const [archetype, speciesIds] of Object.entries(
  speciesSkillProfiles.speciesArchetypes ?? {}
)) {
  for (const speciesId of speciesIds) {
    SPECIES_ARCHETYPE_BY_ID.set(
      normalizeSpeciesId(speciesId),
      archetype
    );
  }
}

function getSpeciesProfile(speciesId) {
  const normalizedId = normalizeSpeciesId(speciesId);

  // Podporujeme profil přímo u kořene i nový zápis uvnitř "profiles".
  const individualProfile =
    speciesSkillProfiles.profiles?.[normalizedId] ??
    speciesSkillProfiles[normalizedId];

  if (individualProfile) {
    return individualProfile;
  }

  const archetype = SPECIES_ARCHETYPE_BY_ID.get(normalizedId);

  return archetype
    ? speciesSkillProfiles.archetypes?.[archetype] ?? null
    : null;
}


// Léčivá schopnost: síla schopnosti + polovina Magické síly (aether), stejně jako u magických útoků.
export function skillHealAmount(skill, aether) {
  return Math.max(1, Math.floor((Number(skill?.power) || 0) + (Number(aether) || 0) * 0.5));
}

export function getSkill(skillId) {
  return SKILLS_BY_ID.get(skillId) ?? null;
}

// Startovní schopnost = podpisová; bez ní (neznámý druh) obecná podle typu / elementu.
export function getStarterSkillId(speciesId, elementFallback = null) {
  return getSignatureSkillId(speciesId) ?? getGenericStarterSkillId(speciesId, elementFallback);
}

// Obecná startovní schopnost (Kousnutí, Klovnutí…) – dřívější start; převod uložených her.
export function getGenericStarterSkillId(speciesId, elementFallback = null) {
  const speciesProfile = getSpeciesProfile(speciesId);

  if (
    speciesProfile?.starter &&
    SKILLS_BY_ID.has(speciesProfile.starter)
  ) {
    return speciesProfile.starter;
  }

  const element = elementFallback ?? speciesId;
  return STARTER_SKILLS_BY_ELEMENT[normalizeElement(element)] ?? 'tackle';
}

export function getSkillsLearnedAtLevel(
  speciesId,
  level,
  elementFallback = null
) {
  const speciesProfile = getSpeciesProfile(speciesId);
  const element = normalizeElement(elementFallback ?? speciesId);

  const signature = level === SIGNATURE_LEVEL ? getSignatureSkillId(speciesId) : null;
  if (signature) return [signature];

  const profileSkillId =
    speciesProfile?.levels?.[String(level)];

  if (profileSkillId && SKILLS_BY_ID.has(profileSkillId)) {
    return [profileSkillId];
  }

  const fallbackSkillId = LEVEL_SKILLS_BY_ELEMENT[element]?.[level];

  return fallbackSkillId && SKILLS_BY_ID.has(fallbackSkillId)
    ? [fallbackSkillId]
    : [];
}

// Schopnosti podle tabulky (uložené hry, verze 3): podpisová + schopnosti úrovní do úrovně
// monstra; Bond schopnost zůstane. Zruší dřívější výběr 1 ze 4 (zatím vypnutý).
export const SKILLS_VERSION = 3;
export function rebuildTableSkills(monster) {
  if (!monster || monster.skillsVersion === SKILLS_VERSION) return false;
  const bond = (monster.skills ?? []).filter((id) => getSkill(id)?.bondOnly);
  const skills = [];
  const start = getStarterSkillId(monster.speciesId, monster.element);
  if (start) skills.push(start);
  for (const level of skillUnlockLevels(monster.speciesId)) {
    if ((Number(monster.level) || 1) < level) continue;
    for (const id of getSkillsLearnedAtLevel(monster.speciesId, level, monster.element)) if (!skills.includes(id)) skills.push(id);
  }
  monster.skills = [...skills.slice(0, MAX_REGULAR_SKILLS), ...bond];
  monster.skillUses = Object.fromEntries(monster.skills.map((id) => [id, getSkill(id)?.maxUses ?? 20]));
  delete monster.choicesOpen;
  delete monster.skillChoices;
  monster.skillsVersion = SKILLS_VERSION;
  return true;
}

export function getBondSkillId(speciesId, elementFallback = null) {
  const speciesProfile = getSpeciesProfile(speciesId);

  if (
    speciesProfile?.bondSkill &&
    SKILLS_BY_ID.has(speciesProfile.bondSkill)
  ) {
    return speciesProfile.bondSkill;
  }

  const element = elementFallback ?? speciesId;
  const skillId = BOND_SKILLS_BY_ELEMENT[normalizeElement(element)];

  return skillId && SKILLS_BY_ID.has(skillId) ? skillId : null;
}

export function learnBondSkill(monster) {
  if (!monster || (Number(monster.bond) || 0) < 100) {
    return {
      success: false,
      reason: 'Bond schopnost vyžaduje Bond 100.'
    };
  }

  const skillId = getBondSkillId(monster.speciesId, monster.element);

  if (!skillId) {
    return {
      success: false,
      reason: 'Pro tento element není Bond schopnost nastavena.'
    };
  }

  return learnSkill(monster, skillId);
}

// Pouto kleslo pod 100 (Temná magie rozbila Soulbound): monstrum ztratí Bond schopnost.
// Vrací id zapomenutých schopností.
export function forgetBondSkills(monster) {
  if (!monster || !Array.isArray(monster.skills)) return [];
  const lost = monster.skills.filter((id) => getSkill(id)?.bondOnly);
  if (lost.length) monster.skills = monster.skills.filter((id) => !lost.includes(id));
  return lost;
}

export function getMonsterSkills(monster) {
  if (!monster || !Array.isArray(monster.skills)) {
    return [];
  }

  return monster.skills
    .map((skillId) => {
      const skill = getSkill(skillId);
      if (!skill) return null;

      // Schopnosti nemají omezený počet použití (pravidlo zrušeno) – vždy plné.
      return {
        ...skill,
        remainingUses: skill.maxUses
      };
    })
    .filter(Boolean);
}

export function learnSkill(monster, skillId) {
  const skill = getSkill(skillId);

  if (!monster || !skill) {
    return { success: false, reason: 'Schopnost nebyla nalezena.' };
  }

  monster.skills ??= [];
  monster.skillUses ??= {};

  if (monster.skills.includes(skillId)) {
    return { success: false, reason: 'Monstrum tuto schopnost už zná.' };
  }

  const bondSkillCount = monster.skills.filter(
    (knownSkillId) => getSkill(knownSkillId)?.bondOnly
  ).length;

  const regularSkillCount = monster.skills.length - bondSkillCount;

  if (skill.bondOnly) {
    if ((Number(monster.bond) || 0) < 100) {
      return {
        success: false,
        reason: 'Tato schopnost vyžaduje Bond 100.'
      };
    }

    if (bondSkillCount >= 1) {
      return {
        success: false,
        reason: 'Monstrum už má svou Bond schopnost.'
      };
    }
  } else if (regularSkillCount >= MAX_REGULAR_SKILLS) {
    return {
      success: false,
      reason: 'Monstrum už má pět běžných schopností.'
    };
  }

  if (monster.skills.length >= MAX_ACTIVE_SKILLS) {
    return {
      success: false,
      reason: 'Monstrum už má všech šest míst pro schopnosti obsazených.'
    };
  }

  monster.skills.push(skillId);
  monster.skillUses[skillId] = skill.maxUses;

  monster.history ??= [];
  monster.history.push(tr("Naučilo se schopnost {name}.", { name: tr(skill.name) }));

  return { success: true, skill };
}

export function forgetSkill(monster, skillId) {
  if (!monster || !Array.isArray(monster.skills)) {
    return false;
  }

  const index = monster.skills.indexOf(skillId);
  if (index === -1) return false;

  monster.skills.splice(index, 1);

  if (monster.skillUses) {
    delete monster.skillUses[skillId];
  }

  const skill = getSkill(skillId);

  monster.history ??= [];
  monster.history.push(
    tr("Zapomnělo na schopnost {v}.", { v: tr(skill?.name ?? skillId) })
  );

  return true;
}

export function canUseSkill(monster, skillId) {
  if (!monster?.skills?.includes(skillId)) return false;

  const skill = getSkill(skillId);
  if (!skill) return false;

  if (skill.bondOnly && (Number(monster.bond) || 0) < 100) {
    return false;
  }

  return true;
}

// Použití schopnosti se neodečítá (omezený počet použití byl zrušen); jen ověří, že ji
// monstrum zná. Staré záznamy skillUses v uložených hrách se ignorují.
export function consumeSkillUse(monster, skillId) {
  return canUseSkill(monster, skillId);
}
