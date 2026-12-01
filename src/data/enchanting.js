// Očarování (talent Kouzelníka, 5 hodností: hodnost N odemkne stupeň N; kouzlo v Knize kouzel). Na jeden kus výbavy jeden enchant:
// jde kdykoli předělat (nahradí předchozí), ale ne odstranit. Očarovaný kus je varianta předmětu
// s id „základ~statistikaStupeň“ (např. cr_b06~intellect2) – getItem (data/items.js) ji složí ze
// základu, takže funguje v inventáři, výbavě, skladu i obchodech bez dalších úprav.
// Tržní hodnota se nemění; zákazníci vlastního obchodu zaplatí o ENCHANT_SHOP_PREMIUM víc.

// hero = ploché body hrdiny (Intelekt, Spell Power, Charisma, Štěstí, Rychlost),
// pct = velitelský bonus všem monstrům v partě v % (Magický útok, Magická odolnost).
export const ENCHANT_STATS = [
  // Intelekt (přičítá se do Spell Power 1 : 1) jen na prsten, helmu a zbroj, Spell Power jen na zbraň,
  // štít a amulet (vyvážení: na všech 8 kusech by daly až +40 SP a kouzlo hrdiny ×2).
  { id: 'intellect', label: 'Intelekt', values: [1, 2, 3, 4, 5], slots: ['ring', 'helmet', 'armor'] },
  { id: 'spellPower', label: 'Spell Power', values: [1, 2, 3, 4, 5], slots: ['weapon', 'shield', 'amulet'] },
  { id: 'aether', label: 'Magický útok', values: [2, 4, 6, 8, 10], pct: true },
  { id: 'resolve', label: 'Magická odolnost', values: [2, 4, 6, 8, 10], pct: true },
  { id: 'charisma', label: 'Charisma', values: [1, 2, 3, 4, 5] },
  { id: 'luck', label: 'Štěstí', values: [1, 2, 3, 4, 5] },
  { id: 'heroSpeed', label: 'Rychlost', values: [1, 2, 3, 4, 5] }
];
export const ENCHANT_STAT_BY_ID = Object.fromEntries(ENCHANT_STATS.map((s) => [s.id, s]));

// Stupně I–V: hodnost talentu (= číslo stupně), úroveň hrdiny, mana a jádra elementů (+ dosud
// nevyužité dropy). Zemní jádro: Earth Elemental (Greenvale od úr. 11); Kyklopí oko: Cyclops
// (Stonehelm od úr. 33); Vodní / Ledové jádro: Water Elemental / Ice Golem (Frostlands od 35 / 38).
export const ENCHANT_TIERS = [
  { tier: 1, roman: 'I', level: 10, mana: 10, cost: { mat_zemni_jadro: 1 } },
  { tier: 2, roman: 'II', level: 20, mana: 15, cost: { mat_zemni_jadro: 2 } },
  { tier: 3, roman: 'III', level: 30, mana: 20, cost: { mat_zemni_jadro: 2, mat_kyklopi_oko: 1 } },
  { tier: 4, roman: 'IV', level: 40, mana: 30, cost: { mat_vodni_jadro: 2, mat_ledove_jadro: 1 } },
  { tier: 5, roman: 'V', level: 50, mana: 40, cost: { mat_vodni_jadro: 3, mat_ledove_jadro: 2, mat_kyklopi_oko: 2 } }
];

export const ENCHANT_SHOP_PREMIUM = 1.25;
export const ENCHANTABLE_SLOTS = ['weapon', 'shield', 'ring', 'amulet', 'helmet', 'armor', 'legs', 'boots'];

export const enchantedId = (baseId, stat, tier) => `${baseId}~${stat}${tier}`;
export function parseEnchantedId(id) {
  const m = /^(.+)~([A-Za-z]+)(\d)$/.exec(String(id ?? ''));
  if (!m) return null;
  const stat = ENCHANT_STAT_BY_ID[m[2]];
  const tier = ENCHANT_TIERS[Number(m[3]) - 1];
  return stat && tier ? { baseId: m[1], stat, tier } : null;
}
export const baseItemId = (id) => parseEnchantedId(id)?.baseId ?? id;
export const enchantText = (stat, tier) => `${stat.label} +${stat.values[tier.tier - 1]}${stat.pct ? ' %' : ''}`;
