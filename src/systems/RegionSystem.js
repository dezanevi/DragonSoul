import { FROST_ERRAND_FLAGS, AZURE_ERRAND_FLAGS, REGION_TEXTS } from '../data/actTwoQuests.js';
// Regiony Aurie. grid = [sloupec, řada] na mapě světa: každý region má 114 × 122 polí a sousedé
// v mřížce na sebe navazují okraji (karta Mapa, map-editor.html). mapX / mapY = poloha
// odvozená z mřížky (směr bran automaticky generovaných map, data/maps/auria.js).
//        sl. 0          sl. 1          sl. 2           sl. 3
// ř. 0   Greenvale      Frostlands
// ř. 1   Verdant F.     Stonehelm      Skyreach        Shadow Realm
// ř. 2   Sandwraith     Mystic Isles   Dragon's Nest
// ř. 3   Azure Coast
export const REGIONS = [
  {
    id: 'Greenvale',
    grid: [0, 0],
    mapX: 0.1,
    mapY: 0.1,
    connections: ['Verdant Forest']
  },
  {
    id: 'Verdant Forest',
    grid: [0, 1],
    mapX: 0.1,
    mapY: 0.35,
    connections: ['Greenvale', 'Stonehelm Range', 'Sandwraith Wastes']
  },
  {
    id: 'Frostlands',
    grid: [1, 0],
    mapX: 0.35,
    mapY: 0.1,
    connections: ['Stonehelm Range', 'Skyreach Citadel']
  },
  {
    id: 'Shadow Realm',
    grid: [3, 1],
    mapX: 0.85,
    mapY: 0.35,
    connections: ['Skyreach Citadel', "Dragon's Nest"]
  },
  {
    id: 'Skyreach Citadel',
    grid: [2, 1],
    mapX: 0.6,
    mapY: 0.35,
    connections: ['Stonehelm Range', 'Frostlands', 'Shadow Realm']
  },
  {
    id: "Dragon's Nest",
    grid: [2, 2],
    mapX: 0.6,
    mapY: 0.6,
    connections: ['Shadow Realm', 'Mystic Isles']
  },
  {
    id: 'Stonehelm Range',
    grid: [1, 1],
    mapX: 0.35,
    mapY: 0.35,
    connections: [
      'Verdant Forest',
      'Frostlands',
      'Skyreach Citadel',
      'Sandwraith Wastes'
    ]
  },
  {
    id: 'Sandwraith Wastes',
    grid: [0, 2],
    mapX: 0.1,
    mapY: 0.6,
    connections: ['Verdant Forest', 'Stonehelm Range', 'Azure Coast']
  },
  {
    id: 'Azure Coast',
    grid: [0, 3],
    mapX: 0.1,
    mapY: 0.85,
    connections: ['Sandwraith Wastes', 'Mystic Isles']
  },
  {
    id: 'Mystic Isles',
    grid: [1, 2],
    mapX: 0.35,
    mapY: 0.6,
    connections: ['Azure Coast', "Dragon's Nest"]
  }
];

const REGION_IDS = new Set(REGIONS.map((region) => region.id));

export function createInitialUnlockedRegions() {
  return ['Greenvale'];
}

export function normalizeUnlockedRegions(
  unlockedRegions,
  currentRegion = 'Greenvale'
) {
  const result = [];

  if (Array.isArray(unlockedRegions)) {
    for (const regionId of unlockedRegions) {
      if (REGION_IDS.has(regionId) && !result.includes(regionId)) {
        result.push(regionId);
      }
    }
  }

  if (!result.includes('Greenvale')) {
    result.unshift('Greenvale');
  }

  if (
    REGION_IDS.has(currentRegion) &&
    !result.includes(currentRegion)
  ) {
    result.push(currentRegion);
  }

  return result;
}

export function getRegion(regionId) {
  return REGIONS.find((region) => region.id === regionId) ?? null;
}

export function isRegionUnlocked(state, regionId) {
  const unlocked = normalizeUnlockedRegions(
    state?.unlockedRegions,
    state?.region
  );

  return unlocked.includes(regionId);
}

export function unlockRegion(state, regionId) {
  if (!state || !REGION_IDS.has(regionId)) {
    return false;
  }

  state.unlockedRegions = normalizeUnlockedRegions(
    state.unlockedRegions,
    state.region
  );

  if (state.unlockedRegions.includes(regionId)) {
    return false;
  }

  state.unlockedRegions.push(regionId);
  return true;
}

// Testování světa: všechny regiony průchozí bez ohledu na odemčení (vypnout = false).
export const ALL_REGIONS_OPEN_FOR_TESTING = true;

// Podmínky vstupu do oblasti, které platí vždy (i při ALL_REGIONS_OPEN_FOR_TESTING). Oblasti se
// otevírají postupně po poražení stoupenců temného draka v předchozí oblasti:
//   Verdant Forest – Orčí válečník v jeskyni Greenvale (+ rozhovor s Mágem),
//   Stonehelm – tábor stoupenců ve Verdant Forest (úkol verdant_follower_camp),
//   Sandwraith – stoupenci v Opuštěném dole ve Stonehelmu (úkol stonehelm_old_mine).
// Oblasti bez stoupenců a úkolů jsou zatím zavřené úplně (closed).
// quest: úkol, jehož souboj se stoupenci musí být vyhraný (stav „ready“ nebo „done“).
export const REGION_REQUIREMENTS = {
  // seenFlag: hráč hlášku viděl – starosta pak mluví o povolení (InteriorScene.talkToMayorQuest).
  // then: po porážce orka ještě rozhovor s Mágem (úkol Slova umírajícího) – platí, jen když je úkol přijatý.
  'Verdant Forest': { flag: 'greenvaleCaveBossDefeated', seenFlag: 'verdantGateClosedSeen', text: 'Starosta uzavřel oblast, zajdi na radnici a zařiď si povolení.',
    then: { flag: 'mageHistoryDone', ifFlag: 'mageHistoryAccepted', text: 'Starosta tě z Greenvale nepustí, dokud nepromluvíš s Mágem v Hvězdárně.' } },
  'Stonehelm Range': { quest: 'verdant_follower_camp', text: 'Horské stezky hlídají stoupenci temného draka. Nejdřív poraz jejich tábor ve Verdant Forest.' },
  'Sandwraith Wastes': { quest: 'stonehelm_old_mine', text: 'Cesty do pouště ovládají stoupenci z Opuštěného dolu ve Stonehelmu. Nejdřív je poraz.' },
  // Příběh úr. 40–70 (data/actTwoQuests.js): anyFlag = stačí kterýkoli příznak (přijatá pochůzka).
  'Frostlands': { anyFlag: FROST_ERRAND_FLAGS, text: REGION_TEXTS.frost },
  'Azure Coast': { anyFlag: AZURE_ERRAND_FLAGS, text: REGION_TEXTS.azure },
  'Skyreach Citadel': { flag: 'scMageAccepted', text: REGION_TEXTS.skyreach },
  'Mystic Isles': { flag: 'scToMysticAccepted', text: REGION_TEXTS.mystic },
  'Shadow Realm': { flag: 'srGateAccepted', text: REGION_TEXTS.shadow },
  "Dragon's Nest": { closed: true, text: 'Tato oblast je zatím uzavřená.' }
};

// Stav úkolu dodá QuestSystem (setQuestDefeatedCheck) – RegionSystem ho neimportuje (kruh importů).
let questDefeated = () => false;
export const setQuestDefeatedCheck = (fn) => { questDefeated = fn; };

export const regionRequirementMissing = (state, regionId) => {
  const req = REGION_REQUIREMENTS[regionId];
  const flags = state?.flags ?? {};
  if (!req) return null;
  if (req.closed) return req;
  if (req.quest) return questDefeated(state, req.quest) ? null : req;
  if (req.anyFlag) return req.anyFlag.some((f) => flags[f]) ? null : req;
  if (!flags[req.flag]) return req;
  if (req.then && flags[req.then.ifFlag] && !flags[req.then.flag]) return req.then;
  return null;
};

// Oblast je přístupná (bez ohledu na sousedství) – mapa světa, teleport.
export const regionOpen = (state, regionId) => !regionRequirementMissing(state, regionId)
  && (ALL_REGIONS_OPEN_FOR_TESTING || isRegionUnlocked(state, regionId));

export function canTravelToRegion(state, destinationId) {
  if (regionRequirementMissing(state, destinationId)) return false;
  if (!ALL_REGIONS_OPEN_FOR_TESTING && !isRegionUnlocked(state, destinationId)) {
    return false;
  }

  const currentRegion = getRegion(state?.region);

  return currentRegion?.connections.includes(destinationId) ?? false;
}
