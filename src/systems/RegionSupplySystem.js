// Co jde v regionu získat (objednávky vlastního obchodu, DiplomacySystem.createOrder).
// Předmět je dosažitelný, když ho v regionu dá rybolov, těžba, sběr bylin, drop monster z luk
// regionu nebo obchod; výrobek, když ho hráč umí vyrobit receptem, jehož všechny suroviny jsou
// v regionu dosažitelné (i přes mezivýrobky).
// pace: 'fast' = rychlý zdroj (ryby, rudy, zboží obchodů bez denního limitu) – plné množství;
//       'slow' = pomalý zdroj (byliny, drop z monster, zboží s denním limitem) – menší zakázka;
//       'craft' = výrobek – zakázka na 2–5 výrob (recipe = recept s nejvyšší výtěžností).
import { RECIPE_BOOKS } from './ProfessionDatabase.js';
import { SPECIES_DROPS } from '../data/items.js';
import { MEATS, WOOD_DROP } from '../data/cooking.js';
import { LOCATIONS } from '../data/fishing.js';
import { DEPOSITS, SPECIAL_DEPOSITS } from '../data/mining.js';
import { HERB_SITES, SPECIAL_HERB_SITES, HERBALIST_STOCK } from '../data/herbalism.js';
import { GOODS as FISHER_GOODS } from '../scenes/FishingShopScene.js';
import { GOODS as MINER_GOODS } from '../scenes/MiningShopScene.js';
import { FISHER_EXTRA_GOODS, MERCHANTS } from '../data/merchants.js';
import { handMap } from '../data/maps/index.js';

// Všechny obchody (Rybář, Hornický mistr, Bylinkářka, Výčepní, tržiště) jsou zatím v Greenvale.
const SHOP_REGION = 'Greenvale';

const rawCache = new Map();

// Suroviny regionu bez výroby: Map itemId → 'fast' | 'slow' (rychlý zdroj má přednost).
function rawSupply(region) {
  if (rawCache.has(region)) return rawCache.get(region);
  const supply = new Map();
  const add = (id, pace) => {
    if (!id) return;
    if (supply.get(id) !== 'fast') supply.set(id, pace);
  };

  // Rybolov: běžný úlovek (aspoň 15 % úlovků místa) rychle, vzácnější (lastury, perly…) pomalu.
  for (const loc of LOCATIONS) {
    if (loc.region !== region) continue;
    const total = Object.values(loc.table).reduce((sum, w) => sum + w, 0);
    for (const [id, weight] of Object.entries(loc.table)) add(id, weight / total >= 0.15 ? 'fast' : 'slow');
  }
  // Těžba: hlavní surovina naleziště rychle, vedlejší nález (12–20 %) pomalu.
  for (const dep of DEPOSITS) {
    if (dep.region !== region) continue;
    add(dep.main, 'fast');
    for (const side of dep.sides ?? []) add(side, 'slow');
  }
  for (const dep of SPECIAL_DEPOSITS) {
    if (dep.region !== region) continue;
    for (const id of [dep.main, ...Object.keys(dep.table ?? {})]) add(id, 'slow');
  }
  for (const site of [...HERB_SITES, ...SPECIAL_HERB_SITES]) {
    if (site.region !== region) continue;
    for (const id of [site.main, site.side, site.guaranteed, ...Object.keys(site.table ?? {})]) add(id, 'slow');
  }

  // Monstra z luk regionu: jejich drop, maso a dřevo.
  const species = new Set((handMap(region)?.encounterZones ?? []).flatMap((zone) => zone.species ?? []));
  for (const s of species) for (const id of SPECIES_DROPS[s] ?? []) add(id, 'slow');
  for (const meat of MEATS) if (meat.from.some((s) => species.has(s))) add(meat.id, 'slow');
  if (WOOD_DROP.from.some((s) => species.has(s))) add(WOOD_DROP.id, 'slow');

  if (region === SHOP_REGION) {
    for (const good of [...FISHER_GOODS, ...FISHER_EXTRA_GOODS, ...MINER_GOODS]) add(good.id, 'fast');
    for (const merchant of Object.values(MERCHANTS)) for (const good of merchant.goods) add(good.id, good.dailyLimit ? 'slow' : 'fast');
    for (const good of HERBALIST_STOCK) add(good.id, 'slow');
  }
  rawCache.set(region, supply);
  return supply;
}

// Dovednost, ze které předmět pochází (XP za objednávky): výrobek receptu → jeho řemeslo,
// ryba → rybolov, ruda/kámen → těžba, bylina → sběr bylin. Jinak (drop monster, zboží obchodů) null.
const professionCache = new Map();
export function itemProfession(itemId) {
  if (professionCache.has(itemId)) return professionCache.get(itemId);
  let prof = null;
  for (const [id, book] of Object.entries(RECIPE_BOOKS)) {
    if (book.all.some((recipe) => book.outputId(recipe) === itemId)) { prof = id; break; }
  }
  if (!prof && LOCATIONS.some((loc) => itemId in (loc.table ?? {}))) prof = 'fishing';
  if (!prof && [...DEPOSITS, ...SPECIAL_DEPOSITS].some((dep) => dep.main === itemId || (dep.sides ?? []).includes(itemId) || itemId in (dep.table ?? {}))) prof = 'mining';
  if (!prof && [...HERB_SITES, ...SPECIAL_HERB_SITES].some((site) => [site.main, site.side, site.guaranteed].includes(itemId) || itemId in (site.table ?? {}))) prof = 'herbalism';
  professionCache.set(itemId, prof);
  return prof;
}

// Vše dosažitelné v regionu pro hráče (výrobky jen ze známých receptů):
// Map itemId → { pace, recipe? } – recipe u výrobku (výtěžnost recipe.qty).
export function regionSupply(state, region) {
  const supply = new Map([...rawSupply(region)].map(([id, pace]) => [id, { pace }]));
  const recipes = Object.values(RECIPE_BOOKS).flatMap((book) =>
    book.all.filter((recipe) => book.known(state, recipe)).map((recipe) => ({ recipe, out: book.outputId(recipe) })));
  // Opakovaně, dokud přibývají výrobky (mezivýrobek → výrobek).
  let changed = true;
  while (changed) {
    changed = false;
    for (const { recipe, out } of recipes) {
      if (!out || supply.get(out)?.pace === 'fast') continue;
      const ready = Object.keys(recipe.ingredients ?? {}).every((key) => key.split('|').some((id) => supply.has(id)));
      if (!ready) continue;
      const known = supply.get(out);
      if (known?.pace === 'slow') continue; // surovina z pomalého zdroje zůstává surovinou
      if (!known || (known.recipe && (Number(recipe.qty) || 1) > (Number(known.recipe.qty) || 1))) {
        if (!known) changed = true;
        supply.set(out, { pace: 'craft', recipe });
      }
    }
  }
  return supply;
}
