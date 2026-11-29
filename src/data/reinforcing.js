// Výztuhy Kovářství jako trvalé vylepšení výbavy (dřív spotřební výztuha celé party na pár soubojů).
// Vyztužený kus je varianta předmětu s id „základ+Dnn“ (Dnn = recept výztuhy v data/smithing.js),
// s očarováním „základ+Dnn~statistikaStupeň“. getItem (data/items.js) variantu složí ze základu,
// takže funguje v inventáři, výbavě, skladu i obchodech. Na kus jde jedna výztuha a jedno
// očarování; výztuhu jde vyměnit za jinou, odstranit ne.

// Zbroj: štít, přilba, zbroj, holenice, boty. Kalení, brousek a runy útoku jdou na zbraň.
export const REINFORCE_ARMOR_SLOTS = ['shield', 'helmet', 'armor', 'legs', 'boots'];
export const REINFORCE_WEAPON_SLOTS = ['weapon'];
export const reinforceSlots = (effect) => (effect?.target === 'weapon' ? REINFORCE_WEAPON_SLOTS : REINFORCE_ARMOR_SLOTS);

// Rozložení id: „základ[+Dnn][~statistikaN]“ → { base, reinforce, enchant }.
export function splitItemId(id) {
  let rest = String(id ?? '');
  let enchant = null;
  let reinforce = null;
  const e = /~([A-Za-z]+\d)$/.exec(rest);
  if (e) { enchant = e[1]; rest = rest.slice(0, e.index); }
  const r = /\+(D\d\d)$/.exec(rest);
  if (r) { reinforce = r[1]; rest = rest.slice(0, r.index); }
  return { base: rest, reinforce, enchant };
}
export const joinItemId = ({ base, reinforce, enchant }) => `${base}${reinforce ? `+${reinforce}` : ''}${enchant ? `~${enchant}` : ''}`;
// Stejný kus s jinou výztuhou (očarování zůstane).
export const withReinforcement = (id, recipeId) => joinItemId({ ...splitItemId(id), reinforce: recipeId });
