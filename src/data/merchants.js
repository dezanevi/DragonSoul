// Zboží obchodníků v Greenvale (kromě Hornického mistra a Bylinkářky, kteří mají vlastní obchody).
// price = cena balení, qty = kusů v balení.
import { STAPLES } from './cooking.js';

// Rybář (Rybářská chata): návnady z Řemeslnictví a lepší pruty (doplněk k základnímu zboží).
export const FISHER_EXTRA_GOODS = [
  { id: 'herbal_bait', price: 5, qty: 5 },
  { id: 'spiced_bait', price: 8, qty: 5 },
  { id: 'ice_bait', price: 10, qty: 5 },
  { id: 'sea_bait', price: 12, qty: 5 },
  { id: 'fire_bait', price: 15, qty: 5 },
  { id: 'glow_bait', price: 25, qty: 5 },
  { id: 'moon_bait', price: 40, qty: 5 },
  { id: 'astral_bait', price: 80, qty: 5 },
  { id: 'flexible_rod', price: 120, qty: 1 },
  { id: 'master_rod', price: 400, qty: 1 }
];

// Suroviny na Cestovní jídlo (mouka, sůl, zelenina): Trhovkyně jich prodá za den nejvýš
// TRAVEL_FOOD_DAILY_LIMIT kusů od každé (obnoví se o půlnoci, MerchantShopScene).
export const TRAVEL_FOOD_DAILY_LIMIT = 12;
const TRAVEL_FOOD_INGREDIENTS = new Set(['flour', 'salt', 'vegetables']);

// Tržiště – potraviny (Trhovkyně).
export const MARKET_FOOD_GOODS = [
  ...STAPLES.map((s) => ({ id: s.id, price: s.price * 3, qty: 3, ...(TRAVEL_FOOD_INGREDIENTS.has(s.id) ? { dailyLimit: TRAVEL_FOOD_DAILY_LIMIT } : {}) })),
  { id: 'clean_water', price: 3, qty: 3 },
  { id: 'forest_mushrooms', price: 4, qty: 2 },
  { id: 'fish_roach', price: 6, qty: 1 }, // konkrétní ryba (dřív obecné „Ryby“); dráž než výkup u Rybáře
  { id: 'wood', price: 2, qty: 1 }
];

// Tržiště – zboží (Obchodník se zbožím).
export const MARKET_WARES_GOODS = [
  { id: 'fiber', price: 4, qty: 2 },
  { id: 'leather', price: 6, qty: 1 }, // úkol Kožený řemínek (řemínek z ní na Koželužském stole – koupit nejde)
  { id: 'wax', price: 3, qty: 1 },
  { id: 'hunting_fang', price: 40, qty: 1 }
];

// Hostinec – Výčepní: základní jídla a suroviny na všechny recepty Vaření do úrovně 10.
// Ceny nad výkupem (nákup nejde výhodně přeprodat); mouka, sůl a zelenina mají stejný denní
// limit jako u Trhovkyně (state.marketDaily je společný podle předmětu).
export const TAVERN_GOODS = [
  ...STAPLES.map((s) => ({ id: s.id, price: s.price * 3, qty: 3, dailyLimit: TRAVEL_FOOD_DAILY_LIMIT })),
  // Všechny suroviny s denním limitem (kusů za den, společný s ostatními obchodníky, obnova o půlnoci).
  { id: 'clean_water', price: 3, qty: 3, dailyLimit: 12 },
  { id: 'wood', price: 3, qty: 1, dailyLimit: 8 },
  { id: 'forest_mushrooms', price: 5, qty: 2, dailyLimit: 8 },
  { id: 'healing_herbs', price: 3, qty: 1, dailyLimit: 6 },
  { id: 'blue_herbs', price: 4, qty: 1, dailyLimit: 6 },
  { id: 'forest_sage', price: 6, qty: 1, dailyLimit: 4 },
  { id: 'wayfarer_thyme', price: 8, qty: 1, dailyLimit: 4 },
  { id: 'fish_roach', price: 7, qty: 1, dailyLimit: 4 },
  { id: 'fish_perch', price: 9, qty: 1, dailyLimit: 4 },
  { id: 'fish_carp', price: 12, qty: 1, dailyLimit: 3 },
  { id: 'fish_tench', price: 15, qty: 1, dailyLimit: 3 },
  { id: 'meat_wolf', price: 8, qty: 1, dailyLimit: 4 },
  { id: 'meat_boar', price: 9, qty: 1, dailyLimit: 4 },
  { id: 'meat_venison', price: 12, qty: 1, dailyLimit: 3 },
  // Základní jídla (hotová)
  { id: 'meal_V001', price: 15, qty: 1 }, // Opečené vlčí maso
  { id: 'meal_V013', price: 10, qty: 1 }, // Pečená plotice (suroviny: plotice 6 + léčivé byliny 3)
  { id: 'meal_V039', price: 18, qty: 1 }, // Jednoduchý rybí vývar
  { id: 'meal_V040', price: 20, qty: 1 } // Bylinková polévka
];

// Verdant Forest – Stánek se zbožím (Kramář): zásoby na cestu lesem a suroviny pro řemesla.
export const VERDANT_STALL_GOODS = [
  ...STAPLES.map((s) => ({ id: s.id, price: s.price * 3, qty: 3, dailyLimit: TRAVEL_FOOD_DAILY_LIMIT })),
  { id: 'clean_water', price: 3, qty: 3, dailyLimit: 12 },
  { id: 'forest_mushrooms', price: 4, qty: 2, dailyLimit: 8 },
  { id: 'wood', price: 2, qty: 1, dailyLimit: 8 },
  { id: 'fiber', price: 4, qty: 2 },
  { id: 'leather', price: 6, qty: 1 },
  { id: 'wax', price: 3, qty: 1 }
];

// Vesnice na dlažbě v dalších regionech (tools/region-villages.mjs): stánky se zásobami na cestu
// a místními surovinami (ryby a maso dráž než výkup, aby se nákup nedal přeprodat).
const travelStaples = () => [
  ...STAPLES.map((s) => ({ id: s.id, price: s.price * 3, qty: 3, dailyLimit: TRAVEL_FOOD_DAILY_LIMIT })),
  { id: 'clean_water', price: 3, qty: 3, dailyLimit: 12 },
  { id: 'wood', price: 3, qty: 1, dailyLimit: 8 }
];
export const STONEHELM_STALL_GOODS = [
  ...travelStaples(),
  { id: 'meat_boar', price: 9, qty: 1, dailyLimit: 4 },
  { id: 'meat_beast', price: 10, qty: 1, dailyLimit: 4 },
  { id: 'fish_trout', price: 32, qty: 1, dailyLimit: 3 },
  { id: 'leather', price: 6, qty: 1 },
  { id: 'wax', price: 3, qty: 1 }
];
export const SANDWRAITH_STALL_GOODS = [
  ...travelStaples(),
  { id: 'meat_bird', price: 10, qty: 1, dailyLimit: 4 },
  { id: 'meat_reptile', price: 16, qty: 1, dailyLimit: 3 },
  { id: 'fish_oasis_carp', price: 105, qty: 1, dailyLimit: 2 },
  { id: 'fiber', price: 4, qty: 2 }
];
export const FROSTLANDS_STALL_GOODS = [
  ...travelStaples(),
  { id: 'meat_bear', price: 16, qty: 1, dailyLimit: 3 },
  { id: 'meat_venison', price: 12, qty: 1, dailyLimit: 4 },
  { id: 'fish_ice_char', price: 80, qty: 1, dailyLimit: 2 },
  { id: 'leather', price: 6, qty: 1 }
];
export const AZURE_STALL_GOODS = [
  ...travelStaples(),
  { id: 'fish_sardine', price: 45, qty: 1, dailyLimit: 4 },
  { id: 'fish_mackerel', price: 45, qty: 1, dailyLimit: 4 },
  { id: 'fish_cod', price: 95, qty: 1, dailyLimit: 2 },
  { id: 'meat_aquatic', price: 18, qty: 1, dailyLimit: 3 }
];

export const MERCHANTS = {
  tavern: { name: 'Výčepní', title: 'Hostinec – jídlo a suroviny', goods: TAVERN_GOODS },
  marketFood: { name: 'Trhovkyně', title: 'Tržiště – potraviny', goods: MARKET_FOOD_GOODS },
  marketWares: { name: 'Obchodník se zbožím', title: 'Tržiště – zboží', goods: MARKET_WARES_GOODS },
  verdantStall: { name: 'Kramář', title: 'Stánek se zbožím', goods: VERDANT_STALL_GOODS },
  stonehelmStall: { name: 'Trhovec Hadrian', title: 'Stánek s výstrojí', goods: STONEHELM_STALL_GOODS },
  sandwraithStall: { name: 'Trhovkyně Zahra', title: 'Stánek s ovocem z oázy', goods: SANDWRAITH_STALL_GOODS },
  frostlandsStall: { name: 'Kožešník Ivar', title: 'Stánek s kožešinami', goods: FROSTLANDS_STALL_GOODS },
  azureStall: { name: 'Rybářka Mirela', title: 'Stánek s rybami', goods: AZURE_STALL_GOODS }
};
