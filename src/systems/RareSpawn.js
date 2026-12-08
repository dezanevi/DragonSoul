import speciesRows from '../data/monsters.json';
import { handMap, HAND_MAP_IDS } from '../data/maps/index.js';

// Vzácný výskyt druhu na loukách setkání (stejné pravidlo jako BattleScene.createWildMonsters):
// druh vzácnosti „rare“ a vyšší se na louce s běžnými druhy objeví jen jako vzácné setkání
// (2,5–15 % soubojů, častěji v noci). Louka jen ze vzácných druhů je má normálně.
const RANK = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 };
const rarityOf = new Map(speciesRows.map((row) => [row.id, RANK[row.rarity] ?? 0]));
const isRareSpecies = (id) => (rarityOf.get(id) ?? 0) >= RANK.rare;

// true = hráč toho druhu potká jen zřídka. region / zone zúží hledání na louky cíle úkolu.
export function isRareSpawn(speciesId, { region = null, zone = null } = {}) {
  if (!isRareSpecies(speciesId)) return false;
  const regions = region && handMap(region) ? [region] : HAND_MAP_IDS;
  const zones = regions.flatMap((id) => handMap(id)?.encounterZones ?? [])
    .filter((z) => (zone ? z.id === zone : true) && (z.species ?? []).includes(speciesId));
  if (!zones.length) return false; // druh mimo louky (jeskyně, souboje úkolů) – žádné varování
  return zones.every((z) => (z.species ?? []).some((id) => rarityOf.has(id) && !isRareSpecies(id)));
}

export const RARE_SPAWN_NOTE = 'vzácné monstrum, objevuje se jen zřídka (častěji v noci)';
