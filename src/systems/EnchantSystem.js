// Očarování výbavy (talent Kouzelníka „Očarování“, kouzlo v Knize kouzel).
// Data a stupně: data/enchanting.js. Očarovaný kus = předmět s id „základ~statistikaStupeň“.
import { getItem } from '../data/items.js';
import { ENCHANT_TIERS, ENCHANT_STAT_BY_ID, ENCHANTABLE_SLOTS, enchantedId, baseItemId } from '../data/enchanting.js';
import { getTalentRank } from './TalentSystem.js';
import { getItemCount, removeItem, addItem } from './InventorySystem.js';
import { tr } from '../i18n/lang.js';
import { syncIntellectMana } from './IntellectSystem.js';

export const enchantingRank = (state) => getTalentRank(state, 'enchanting');
// Statistiky omezené na některé kusy výbavy (ENCHANT_STATS.slots).
export const SLOT_LIMIT_REASON = {
  spellPower: 'Spell Power jde očarovat jen na zbraň, štít nebo amulet.',
  intellect: 'Intelekt jde očarovat jen na prsten, helmu nebo zbroj.'
};
// 1. hodnost talentu odemkne Očarování (stupeň I), každá další hodnost další stupeň (až V).
export const ENCHANTING_RANKS = 5;
export const hasEnchanting = (state) => enchantingRank(state) > 0;

const enchantable = (item) => Boolean(item?.gear && ENCHANTABLE_SLOTS.includes(item.slot));

// Co jde očarovat: nasazená výbava a výbava v inventáři.
// [{ where: 'equip', slot, id, item } | { where: 'inv', index, id, item, qty }]
export function enchantTargets(state) {
  const list = [];
  for (const [slot, equipped] of Object.entries(state?.equipment ?? {})) {
    const item = getItem(equipped?.id);
    if (enchantable(item)) list.push({ where: 'equip', slot, id: item.id, item });
  }
  (state?.inventory?.slots ?? []).forEach((s, index) => {
    const item = getItem(s?.id);
    if (enchantable(item)) list.push({ where: 'inv', index, id: item.id, item, qty: s.qty });
  });
  return list;
}

// Chybějící suroviny stupně: [{ id, need, have }].
export function missingMaterials(state, tier) {
  return Object.entries(tier.cost).map(([id, need]) => ({ id, need, have: getItemCount(state, id) })).filter((m) => m.have < m.need);
}

export function canEnchant(state, statId, tierNo, target = null) {
  const tier = ENCHANT_TIERS[tierNo - 1];
  const stat = ENCHANT_STAT_BY_ID[statId];
  if (!tier || !stat) return { ok: false, reason: 'Neznámé očarování.' };
  if (!hasEnchanting(state)) return { ok: false, reason: 'Očarování odemkne talent Kouzelníka Očarování.' };
  if (enchantingRank(state) < tier.tier) return { ok: false, reason: tr('Stupeň {roman} odemkne {rank}. hodnost talentu Očarování.', { roman: tier.roman, rank: tier.tier }) };
  if ((Number(state.level) || 1) < tier.level) return { ok: false, reason: tr('Stupeň {roman} je od úrovně hrdiny {level}.', { roman: tier.roman, level: tier.level }) };
  if ((Number(state.mp) || 0) < tier.mana) return { ok: false, reason: tr('Očarování stojí {mana} many.', { mana: tier.mana }) };
  if (missingMaterials(state, tier).length) return { ok: false, reason: 'Chybí suroviny na očarování.' };
  if (target && stat.slots && !stat.slots.includes(target.item?.slot ?? getItem(target.id)?.slot)) return { ok: false, reason: SLOT_LIMIT_REASON[statId] ?? 'Tuto statistiku na tento kus očarovat nejde.' };
  if (target && target.id === enchantedId(baseItemId(target.id), statId, tierNo)) return { ok: false, reason: 'Předmět už má toto očarování.' };
  return { ok: true, tier, stat };
}

// Očaruje předmět (nahradí případné dřívější očarování). Vrací { ok, item, reason }.
export function applyEnchant(state, target, statId, tierNo) {
  const check = canEnchant(state, statId, tierNo, target);
  if (!check.ok) return check;
  const newId = enchantedId(baseItemId(target.id), statId, tierNo);
  const item = getItem(newId);
  if (!item) return { ok: false, reason: 'Tento předmět očarovat nejde.' };
  if (target.where === 'equip') {
    const equipped = state.equipment?.[target.slot];
    if (!equipped || equipped.id !== target.id) return { ok: false, reason: 'Předmět už není nasazený.' };
    state.equipment[target.slot] = { id: item.id, name: item.name, rarity: item.rarity, description: item.description };
  } else {
    const slot = state.inventory?.slots?.[target.index];
    if (!slot || slot.id !== target.id) return { ok: false, reason: 'Předmět už v inventáři není.' };
    if (slot.qty > 1) {
      // Z balíku se očaruje jeden kus (nový kus jde do volného místa).
      if (addItem(state, newId, 1, { toTools: false }) > 0) return { ok: false, reason: 'Inventář je plný.' };
      slot.qty -= 1;
    } else {
      state.inventory.slots[target.index] = { ...slot, id: newId, qty: 1 };
    }
  }
  state.mp = (Number(state.mp) || 0) - check.tier.mana;
  for (const [id, qty] of Object.entries(check.tier.cost)) removeItem(state, id, qty);
  // Intelekt z nasazeného kusu mění maximální manu.
  syncIntellectMana(state);
  return { ok: true, item };
}
