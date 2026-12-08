// Učitelé magie (dokument Kouzla): Vzduch má hrdina od začátku (Mág), další živly ho naučí
// postavy ve světě – každá za něco. Učitel odemkne školu na úrovni 1 se základním kouzlem.
// Úroveň školy roste sesíláním; kouzla od úrovně 2 hrdina kupuje u téhož učitele (learnSpell).
import { getItemCount, removeItem } from '../systems/InventorySystem.js';
import { unlockMagicSchool, isMagicSchoolUnlocked } from '../systems/MagicMasterySystem.js';
import { getItem } from './items.js';
import { tr } from '../i18n/lang.js';

export const FIRE_LESSON_PRICE = 1000;

export const MAGIC_TEACHERS = {
  water: {
    school: 'water',
    schoolName: 'Vody',
    npc: 'Rybář Ota',
    building: 'verdant_fishing_hut_1',
    cost: { item: 'common_pearl', qty: 1 },
    offer: [
      'Magie vody? Vodu nespoutáš silou, jen trpělivostí. Kdo ji má, ten jednou vytáhne i perlu.',
      'Přines mi Běžnou perlu – jako důkaz, že umíš čekat. Na mém molu v zátoce se chytají častěji než jinde.'
    ],
    learned: [
      'Perla… Vidíš, umíš čekat. Natáhni ruku nad vodu. Cítíš, jak se k tobě tiskne?',
      'Teď tě poslechne. Začni léčivým pramenem. Až s vodou porosteš, přijď – naučím tě víc.'
    ]
  },
  earth: {
    school: 'earth',
    schoolName: 'Země',
    npc: 'Poustevník Radomír',
    building: 'stonehelm_hermitage',
    cost: { item: 'mat_zemni_jadro', qty: 1 },
    offer: [
      'Hora mluví pomalu. Kdo ji chce slyšet, musí jí něco dát.',
      'Přines mi Zemní jádro – srdce zemního elementála. Jeho sílu do tebe přenesu.'
    ],
    learned: [
      'Polož na jádro dlaň… Tak. Síla země teď proudí tebou.',
      'Až budou tvoje monstra potřebovat oporu, hora jim ji dá. Začni proutěnou zbrojí. Až zesílíš, přijď si ke mně pro kámen.'
    ]
  },
  fire: {
    school: 'fire',
    schoolName: 'Ohně',
    npc: 'Starý Kasim',
    building: 'sandwraith_tavern',
    cost: { gold: FIRE_LESSON_PRICE },
    offer: [
      'Kdysi jsem stál na hradbách jednoho z padlých království. Když přišel konec, utekl jsem. Oheň jsem si odnesl s sebou.',
      `Naučím tě ho – ale zadarmo nic. Za ${FIRE_LESSON_PRICE} zlatých ti ukážu, jak ho zapálit.`
    ],
    learned: [
      'Dobrá. Dívej se do plamene a nemrkej… Cítíš to teplo v dlaních? Je tvoje.',
      'Jen ho nikdy nepoužij tak, jak jsem ho použil já. Některé ohně se nedají uhasit.'
    ]
  }
};

export const teacherAt = (building, npc) => Object.values(MAGIC_TEACHERS).find((t) => t.building === building && t.npc === npc) ?? null;

export function teacherCostText(teacher) {
  if (teacher.cost.gold) return tr('{gold} zlata', { gold: teacher.cost.gold });
  return `${tr(getItem(teacher.cost.item)?.name ?? teacher.cost.item)}${teacher.cost.qty > 1 ? ` ×${teacher.cost.qty}` : ''}`;
}

export function canLearnFrom(state, teacher) {
  if (isMagicSchoolUnlocked(state, teacher.school)) return { ok: false, known: true };
  if (teacher.cost.gold) return { ok: (Number(state.gold) || 0) >= teacher.cost.gold };
  return { ok: getItemCount(state, teacher.cost.item) >= teacher.cost.qty };
}

// Zaplatí a odemkne školu. Vrací výsledek unlockMagicSchool, nebo null.
export function learnFromTeacher(state, teacher) {
  if (!canLearnFrom(state, teacher).ok) return null;
  if (teacher.cost.gold) state.gold = (Number(state.gold) || 0) - teacher.cost.gold;
  else removeItem(state, teacher.cost.item, teacher.cost.qty);
  return unlockMagicSchool(state, teacher.school);
}
