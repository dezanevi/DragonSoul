// Násobič všech zkušeností dovedností (sběr, řemesla, rybolov, těžba, Diplomacie, XP dovedností
// z úkolů a objednávek). 4. 12. 2026 zdvojnásobeno. Charisma a zkušenosti hrdiny se nenásobí.
export const SKILL_XP_RATE = 2;

// Násobič zkušeností monster v partě za vítězný souboj (hrdina se nenásobí). 4. 12. 2026 zdvojnásobeno.
export const MONSTER_XP_RATE = 2;

// Zkušenosti na další úroveň dovednosti (Těžba, Sběr bylin, Rybolov, Vaření, Alchymie, Kovářství,
// Řemeslnictví, Diplomacie). Do úrovně 19 beze změny (20 × úroveň^1,5), od 20 roste jen mírně:
// 1 800 + 50 za každou další úroveň (vyvážení 6. 12. – dřív 20 × úroveň^1,5, na úr. 50 teď 3 300 místo 7 071).
export const SKILL_SLOW_LEVEL = 20;
export const skillXpToNext = (level) => {
  const l = Math.max(1, Number(level) || 1);
  return l < SKILL_SLOW_LEVEL ? Math.round(20 * l ** 1.5) : 1800 + 50 * (l - SKILL_SLOW_LEVEL);
};
