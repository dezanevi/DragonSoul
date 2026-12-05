// Teleport (dokument Kouzla, Kniha kouzel → Teleport):
// - Všeobecný teleport k nejbližšímu aktivovanému magickému kameni se odemkne aktivací prvního
//   kamene. Stojí 1 Basic Soul Crystal (talent Úspora pro cestovatele dává šanci, že se krystal
//   neztratí).
// - Talent Přemístění (stone_paths): každá hodnost = 1 vlastní kámen. Hrdina ho postaví tam, kde
//   stojí (10× Křišťálový střep – surovina Soul Crystalu), pojmenuje a pak se k němu přenese.
import { getTalentRank, getTalentBonuses } from './TalentSystem.js';
import { getItemCount, removeItem } from './InventorySystem.js';
import { regionOpen } from './RegionSystem.js';

// Do zamčené oblasti (stoupenci ještě nejsou poražení) se teleportovat nedá; z vlastní oblasti vždy.
export const stoneReachable = (state, stone) => stone.region === (state?.region || 'Greenvale') || regionOpen(state, stone.region);

export const TELEPORT_COST = { item: 'basic_crystal', qty: 1 };
export const CUSTOM_STONE_COST = { item: 'mat_kristalovy_strep', qty: 10 };

// Šance, že teleport krystal nespotřebuje (Úspora pro cestovatele, 10 % za hodnost, nejvýš 50 %).
export const teleportSaveChance = (state) => Math.min(0.5, getTalentBonuses(state).utilityCostReduction || 0);
export const hasTeleport = (state) => (state?.magicStoneSites ?? []).length > 0;
export const customStoneLimit = (state) => getTalentRank(state, 'stone_paths');
export const customStones = (state) => (state.customStones ??= []);

// Nejbližší aktivovaný kámen v oblasti hrdiny; v oblasti bez kamene naposledy aktivovaný.
export function nearestStone(state, region, tileX, tileY) {
  const sites = (state?.magicStoneSites ?? []).filter((s) => stoneReachable(state, s));
  const here = sites.filter((s) => s.region === region);
  if (here.length) {
    return here.reduce((best, s) => (Math.hypot(s.x - tileX, s.y - tileY) < Math.hypot(best.x - tileX, best.y - tileY) ? s : best));
  }
  return sites[sites.length - 1] ?? null;
}

export function canPayTeleport(state) {
  return getItemCount(state, TELEPORT_COST.item) >= TELEPORT_COST.qty;
}

// Zaplatí teleport. Vrací true, když se krystal díky talentu neztratil.
export function payTeleport(state) {
  if (Math.random() < teleportSaveChance(state)) return true;
  removeItem(state, TELEPORT_COST.item, TELEPORT_COST.qty);
  return false;
}

export function canBuildStone(state) {
  if (customStones(state).length >= customStoneLimit(state)) return { ok: false, reason: 'limit' };
  if (getItemCount(state, CUSTOM_STONE_COST.item) < CUSTOM_STONE_COST.qty) return { ok: false, reason: 'items' };
  return { ok: true };
}

export function buildStone(state, { region, x, y, name }) {
  if (!canBuildStone(state).ok) return null;
  removeItem(state, CUSTOM_STONE_COST.item, CUSTOM_STONE_COST.qty);
  const stone = { id: `stone_${Date.now().toString(36)}`, name, region, x, y, label: `${name} (${region})` };
  customStones(state).push(stone);
  return stone;
}

export function removeStone(state, id) {
  state.customStones = customStones(state).filter((s) => s.id !== id);
}
