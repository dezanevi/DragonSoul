// Regiony Aurie. grid = [sloupec, řada] na mapě světa: každý region má 114 × 122 polí a sousedé
// v mřížce na sebe navazují okraji (karta Mapa, map-editor.html). mapX / mapY = poloha
// odvozená z mřížky (směr bran automaticky generovaných map, data/maps/auria.js).
//        sl. 0          sl. 1          sl. 2           sl. 3
// ř. 0   Greenvale      Frostlands
// ř. 1   Verdant F.     Stonehelm      Skyreach        Shadow Realm
// ř. 2   Sandwraith                    Mystic Isles    Dragon's Nest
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
    grid: [3, 2],
    mapX: 0.85,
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
    grid: [2, 2],
    mapX: 0.6,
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

// Podmínky vstupu do oblasti, které platí vždy (i při ALL_REGIONS_OPEN_FOR_TESTING):
// Verdant Forest se otevře až po poražení Orčího válečníka v jeskyni Greenvale.
export const REGION_REQUIREMENTS = {
  // seenFlag: hráč hlášku viděl – starosta pak mluví o povolení (InteriorScene.talkToMayorQuest).
  // then: po porážce orka ještě rozhovor s Mágem (úkol Slova umírajícího) – platí, jen když je úkol přijatý.
  'Verdant Forest': { flag: 'greenvaleCaveBossDefeated', seenFlag: 'verdantGateClosedSeen', text: 'Starosta uzavřel oblast, zajdi na radnici a zařiď si povolení.',
    then: { flag: 'mageHistoryDone', ifFlag: 'mageHistoryAccepted', text: 'Starosta tě z Greenvale nepustí, dokud nepromluvíš s Mágem v Hvězdárně.' } }
};
export const regionRequirementMissing = (state, regionId) => {
  const req = REGION_REQUIREMENTS[regionId];
  const flags = state?.flags ?? {};
  if (!req) return null;
  if (!flags[req.flag]) return req;
  if (req.then && flags[req.then.ifFlag] && !flags[req.then.flag]) return req.then;
  return null;
};

export function canTravelToRegion(state, destinationId) {
  if (regionRequirementMissing(state, destinationId)) return false;
  if (!ALL_REGIONS_OPEN_FOR_TESTING && !isRegionUnlocked(state, destinationId)) {
    return false;
  }

  const currentRegion = getRegion(state?.region);

  return currentRegion?.connections.includes(destinationId) ?? false;
}
