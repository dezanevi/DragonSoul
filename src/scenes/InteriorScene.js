import Phaser from 'phaser';
import { goldText } from '../ui/goldText.js';
import { tr } from '../i18n/lang.js';
import { getSkill, chooseSkill, RESPEC_COST, SKILL_CHOICES_ENABLED, milestoneSkillId, restoreCost, restoreForgottenSkill } from '../systems/MonsterSkillSystem.js';
import { openRespecPicker, openRestorePicker } from '../ui/skillChoice.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { hunterTalk, huntMark } from '../systems/HuntingSystem.js';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { unlockRegion } from '../systems/RegionSystem.js';
import { addItem, getItemCount, repairCost, repairTools } from '../systems/InventorySystem.js';
import { eatMeal } from '../systems/CookingSystem.js';
import { confirmSpend, withSpend } from '../ui/spendConfirm.js';
import { karmaNoticeDue, showKarmaNotice } from '../ui/karmaNotice.js';
import { showStoryChoice } from '../ui/storyChoice.js';
import { MAGE_GONE_LINES, MAGE_GONE_SPOT } from '../data/storyChoices.js';
import { askName } from '../ui/nameInput.js';
import { canResetTalents, resetTalents, talentResetCost } from '../systems/TalentSystem.js';
import { COOKING_BY_ID } from '../data/cooking.js';
import { createCardTabBar, CARD_FOR_TAB, slideCardIn, slideCardOut } from '../ui/cardTabBar.js';
import { nineImage, drawCardFrame, cardCloseButton, cardText, cardButton, uiToast, CARD_PANEL } from '../ui/fantasyCard.js';
import {
  bindBusinessState, grantDialogXp, diplomacyLevel, canBuyProperty, buyProperty, getShop,
  PROPERTIES, PROPERTY_TYPES, propertyLevel
} from '../systems/DiplomacySystem.js';
import {
  QUESTS,
  QUEST_STATUS,
  getQuestStatus,
  acceptQuest,
  completeQuest,
  markQuestObjective,
  questMark,
  questStep,
  isQuestAvailable,
  questsBlocking,
  assignFollowUpQuests,
  currentQuestStep,
  currentGoalStep,
  questWantsShop,
  QUEST_MARK_GOLD,
  QUEST_MARK_BLUE,
  goalText } from '../systems/QuestSystem.js';
import { itemSources } from '../systems/ProfessionDatabase.js';
import { MAGIC_TEACHERS, canLearnFrom, learnFromTeacher, teacherCostText } from '../data/magicTeachers.js';
import { isMagicSchoolUnlocked, learnableSpells, learnSpell, spellLessonPrice } from '../systems/MagicMasterySystem.js';
import spellRows from '../data/spells.json';
import { playComic } from './ComicScene.js';
import { SC_NPC, SC_NPC_LINES, SC_QUESTS_BY_NPC, SC_TITLES } from '../data/actTwoQuests.js';
import { karmaRemark } from '../data/karmaRemarks.js';
const HEALER_QUEST = 'greenvale_visit_healer';
const HEALER_HERBS_QUEST = 'greenvale_healer_herbs';
const INTRO_QUEST = 'greenvale_mage_intro';
import skillRowsForInterior from '../data/skills.json';
import { tickTime, isSleepTime, sleepUntilDawn, dayClockLabel } from '../systems/TimeSystem.js';

// Interiér = karta stejné velikosti jako ostatní karty s obrázkem místnosti
// (public/assets/interiors). Postavy a předměty na obrázku jsou klikací místa:
// najetí myší je zvýrazní, kliknutí otevře příslušné menu (obchod, vaření, výheň…).

const CAVE_QUEST = 'greenvale_cave_slime';
const IMAGE_DIR = 'assets/interiors/';
// Souřadnice klikacích míst jsou v náhledu obrázku 1000 × 563 (= celý obrázek).
const SOURCE = { w: 1000, h: 563 };
// Obrázek vyplní vnitřek karty (okraje se ořežou, poměr stran zůstane).
const INNER = { x: CARD_PANEL.x + 24, y: CARD_PANEL.y + 24, w: CARD_PANEL.w - 48, h: CARD_PANEL.h - 48 };

const IMAGES = {
  townHall: 'Fantazijní radnice s úředníky a mapou.png',
  tavern: 'Pohádková krčma u plápolajícího krbu.png',
  hostess: 'Zrzavá hostitelka u krbu-2.png',
  smithy: 'Kovářská dílna plná legendární výbavy.png',
  fishing: 'Rybářská dílna u horského jezera.png',
  cottage: 'Útulná chalupa s poutníkem a krbem-3.png',
  herbalist: 'Útulný domek s bylinkářkou-1.png',
  foodStall: 'Veselý stánek s ovocem na tržišti-2.png',
  clothStall: 'Stánek s látkami a usměvavým obchodníkem-1.png',
  alchemist: 'Alchymistova bylinková dílna.png',
  mage: 'Kouzelnická pracovna plná magie.png',
  tannery: 'Fantasy Koželužnická Dílná s Řemeslnicí.png',
  ownSmallShop: 'Diplomacy/Středověký obchod s kouzelnou atmosférou-1.png',
  ownBigShop: 'Diplomacy/Útulný středověký obchod plný pokladů-2.png',
  provisions: 'Fantasy Pixel-Art Marktstand mit Händler-2.png',
  // Opuštěná chata ve Stonehelmu: úprava chalupy (SpriteCook, spritecook-assets.json) – bez lidí, vyhaslý krb, prach.
  abandonedHut: 'Opuštěná chata.jpg',
  // Hvězdárna po Mágově smrti (rozhodnutí úr. 70): úprava pracovny (SpriteCook) – prázdné křeslo, zhaslá koule.
  observatoryEmpty: 'Opuštěná hvězdárna.jpg'
};

const cottageSpots = (residentLabel) => [
  { label: residentLabel, verb: 'mluvit', rect: [255, 135, 150, 265], action: 'talk',
    lines: ['Vítej. U krbu si můžeš uvařit, co sis přinesl.'] },
  { label: 'Krb – kuchyňský sporák', verb: 'vařit', rect: [428, 150, 285, 290], action: 'kitchen', station: 2 }
];

// Vesnice na dlažbě v dalších regionech: interiéry ze stejných obrázků jako v Greenvale.
// Hostinec: Výčepní (pokoj, odpočinek, obchod), kuchyně, sklep s úschovnou, dva hosté.
const villageTavern = (title, [guest1, guest2]) => ({
  title,
  image: IMAGES.tavern,
  resident: 'Výčepní',
  spots: [
    { label: 'Výčepní', verb: 'pokoj', rect: [185, 140, 120, 165], action: 'innRoom', shop: 'tavern' },
    { label: 'Hostinská kuchyně', verb: 'vařit', rect: [582, 160, 235, 145], action: 'kitchen', station: 4 },
    { label: 'Sklep – úschovna monster', verb: 'otevřít', rect: [0, 170, 140, 135], action: 'card', card: 'Party', storageAccess: true },
    { verb: 'mluvit', rect: [478, 172, 110, 140], action: 'talk', ...guest1 },
    { verb: 'mluvit', rect: [840, 212, 112, 108], action: 'talk', ...guest2 }
  ]
});
// Kovárna: kovář (rozhovor), výheň a kovadlina.
const villageSmithy = (title, smith, lines, quests) => ({
  title,
  image: IMAGES.smithy,
  resident: smith,
  spots: [
    { label: smith, verb: 'mluvit', rect: [490, 118, 150, 350], action: 'talk', lines, ...(quests ? { quests } : {}) },
    { label: 'Výheň (dočasně umí vše)', verb: 'kovat', rect: [690, 110, 290, 300], action: 'forge', station: 4 },
    { label: 'Kovadlina', verb: 'kovat', rect: [443, 310, 165, 80], action: 'forge', station: 4 }
  ]
});
// Stánek: trhovec s obchodem (MERCHANTS[shop]).
const villageStall = (title, seller, shop, image, lines, quests) => ({
  title,
  image,
  spots: [{ label: seller, verb: 'mluvit', rect: image === IMAGES.provisions ? [430, 90, 215, 330] : [445, 65, 250, 330], action: 'talk', shop, lines, ...(quests ? { quests } : {}) }]
});
// Léčitel: vyléčí partu a u něj jde přesouvat monstra mezi partou a úschovnou (jako u Liory).
const villageHealerHouse = (title, healer, lines, quests) => ({
  title,
  image: IMAGES.hostess,
  resident: healer,
  storageAccess: true,
  spots: [
    { label: healer, verb: 'léčit', rect: [300, 115, 170, 300], action: 'villageHealer', lines, ...(quests ? { quests } : {}) },
    { label: 'Krb – kuchyňský sporák', verb: 'vařit', rect: [632, 178, 298, 250], action: 'kitchen', station: 2 }
  ]
});
// Dílna (Řemeslnictví): řemeslník, koželužský a šperkařský stůl.
const villageWorkshop = (title, crafter, lines, quests) => ({
  title,
  image: IMAGES.tannery,
  resident: crafter,
  spots: [
    { label: crafter, verb: 'mluvit', rect: [345, 110, 150, 280], action: 'talk', lines, ...(quests ? { quests } : {}) },
    { label: 'Koželužský stůl', verb: 'vyrábět', rect: [565, 240, 275, 160], action: 'craft', station: 1 },
    { label: 'Šperkařský stůl', verb: 'vyrábět', rect: [110, 365, 280, 110], action: 'craft', station: 2 }
  ]
});
// Obytný dům: obyvatel (rozhovor) a krb na vaření.
const villageCottage = (title, resident, lines, quests) => ({
  title,
  image: IMAGES.cottage,
  resident,
  spots: [{ ...cottageSpots(resident)[0], lines, ...(quests ? { quests } : {}) }, cottageSpots(resident)[1]]
});

// title = název karty; resident = jméno hlavní postavy (dialogy, obchody); spots = klikací místa.
// Plné vyléčení: hrdina (HP, mana), monstra v partě i v úschovně.
export function restoreParty(state) {
  state.hp = state.maxHp;
  state.mp = state.maxMp;
  for (const monster of [...(state.party ?? []), ...(state.monsterStorage ?? [])]) {
    if (monster.stats) monster.currentHp = monster.stats.vitality;
    monster.skillUses ??= {};
    for (const skillId of monster.skills ?? []) {
      const skill = getSkillForInterior(skillId);
      if (skill) monster.skillUses[skillId] = skill.maxUses;
    }
  }
}

// Místa odpočinku: sem se hrdina vrátí po porážce (poslední navštívené). Hodnota = kdo ho přivítá.
export const REST_POINTS = {
  greenvale_tavern: 'Výčepní', greenvale_home_3: 'Liora, léčitelka', verdant_tavern_1: 'Výčepní',
  stonehelm_tavern: 'Výčepní', sandwraith_tavern: 'Výčepní', frostlands_tavern: 'Výčepní', azure_tavern: 'Výčepní'
};
// Obchody nad interiérem (navštívené se značí do flags.visitedShops; sám se po vstupu
// otevře jen obchod na tržišti – autoOpenShop).
const SHOP_SCENES = ['MerchantShop', 'HerbalistShop', 'FishingShop', 'MiningShop'];
// Hostinec podle denní doby (TimeSystem): od 20:00 do 05:00 přenocování do úsvitu se snídaní,
// přes den krátký odpočinek (levnější, bez snídaně, čas se neposune). Obojí vyléčí partu a obnoví manu.
const ROOM_PRICE = 10;
const REST_PRICE = 5;
const REST_MEAL_PRICE = 5; // jídlo k odpočinku přes den (stejný vývar jako snídaně k noclehu)
const ROOM_MEAL = 'V043'; // Masový vývar se zeleninou – snídaně k pokoji

// Liora při odevzdání Léčivých bylin řekne o hostinci (odpočinek přes den, přenocování večer).
const INN_TIP = 'A až budeš unavený, zajdi do hostince: přes den si u výčepní na pár hodin odpočineš, večer tam přespíš i se snídaní.';

// Pracoviště → profese (modrý „?“ nad pracovištěm, když má hráč pro úkol něco vyrobit).
const STATION_PROF = { kitchen: 'cooking', alchemy: 'alchemy', forge: 'smithing', craft: 'crafting' };

// Co má hráč teď vyrobit pro probíhající úkol (aktuální krok = výroba): [{ prof, station }]
// (station = pracoviště receptu; Řemeslnictví potřebuje přesně to, ostatní aspoň takové).
function questCraftNeeds(state) {
  const needs = [];
  for (const quest of Object.values(QUESTS)) {
    if (quest.goals && getQuestStatus(state, quest.id) === QUEST_STATUS.active) {
      const step = currentGoalStep(state, quest.id);
      const item = step?.isNeed ? step.item : step?.craftItem; // i surovina k výrobě (ingot, řemínek…)
      const recipe = item ? itemSources(item).find((source) => source.kind === 'recipe') : null;
      if (recipe) needs.push({ prof: recipe.prof, station: Number(recipe.recipe?.station) || 1 });
      continue;
    }
    if (!quest.deliver || getQuestStatus(state, quest.id) !== QUEST_STATUS.active) continue;
    if (currentQuestStep(state, quest.id)?.kind !== 'craft') continue;
    const recipe = itemSources(quest.deliver.id).find((source) => source.kind === 'recipe');
    if (recipe) needs.push({ prof: recipe.prof, station: Number(recipe.recipe?.station) || 1 });
  }
  return needs;
}

// Úkoly Mága po úvodní zkoušce (nabídka rozhovoru u Mága).
const MAGE_QUESTS = ['greenvale_mage_history', 'verdant_orders_mage',
  // Příběh úr. 25–40 (data/mountainQuests.js): Mág posílá hrdinu do hor a do pouště.
  'stonehelm_trail', 'stonehelm_confession', 'sandwraith_south', 'sandwraith_report',
  // Příběh úr. 40–70 (data/actTwoQuests.js): Mágův strach, zpráva z Mystic Isles.
  'sc_mage_fear', 'sc_arrival', 'mi_mage_report', 'sr_mage_truth',
'greenvale_new_companion', 'greenvale_star_dust'];
// Řemeslné linie (data/craftQuests.js): úkoly postav v pořadí linie.
const FISHER_QUESTS = ['greenvale_fish_dock', 'greenvale_fish_demand', 'greenvale_fish_rare'];
const MINER_QUESTS = ['greenvale_mine_stone', 'greenvale_mine_iron', 'greenvale_mine_tin', 'greenvale_smith_ingot', 'greenvale_smith_weapon'];
const HERBALIST_QUESTS = ['greenvale_herb_farm', 'greenvale_herb_rare'];
const MARKET_QUESTS = ['greenvale_cook_market', 'greenvale_cook_fish'];
const ALCHEMIST_QUESTS = ['greenvale_alch_mana', 'greenvale_alch_repel'];
const CRAFTER_QUESTS = ['greenvale_craft_hide', 'greenvale_craft_jewel', 'greenvale_craft_crystal'];
const giverMarker = ([quest, ...more]) => ({ quest, role: 'giver', more });

// „Promluvit“ v nabídce postavy (InteriorScene.talkOptions): rady bez obchodu a úkolu.
const NPC_TALK = {
  herbalist: [
    'Naleziště bylin poznáš podle zeleného kruhu s lístkem – na louce, u řeky, v lese i u vodopádu.',
    'Záhony za mostem na statku obnovuju každých dvanáct hodin, vzácné byliny dorostou za dva dny. Až budeš mít Sběr bylin na pětadvacítce, přijď si vybrat specializaci.'
  ],
  fisher: [
    'Rybářská místa poznáš podle modrého kruhu u vody – na molu a podél břehu.',
    'Každý den hledám jeden druh ryby a za ten zaplatím víc. Podívej se do obchodu, co to dnes je.'
  ],
  miner: [
    'Naleziště poznáš podle hnědého kruhu s krumpáčem. Lom je za mostem na jihozápadě, u řeky.',
    'Vytěžené místo chvíli odpočívá: běžné žíly dvanáct hodin, vzácné dva dny. Až budeš mít Těžbu na pětadvacítce, přijď si vybrat specializaci.'
  ],
  mayor: [
    'Greenvale je malá vesnice, ale lidi tu drží při sobě. Kdo pomáhá, tomu se pomáhá.',
    'Vyhlášky a práce najdeš na nástěnce vlevo.'
  ]
};

const INTERIOR_DEFINITIONS = {
  greenvale_town_hall: {
    title: 'Radnice Greenvale',
    image: IMAGES.townHall,
    resident: 'Starosta Edric',
    spots: [
      { label: 'Starosta Edric', verb: 'mluvit', rect: [418, 195, 130, 125], action: 'mayor', quests: ['greenvale_own_shop', 'greenvale_road_patrol', 'verdant_smuggler_log'],
        questMarker: { quest: 'greenvale_cave_slime', role: 'giver', more: ['greenvale_own_shop'] } },
      { label: 'Nástěnka úkolů', verb: 'prohlédnout', rect: [22, 88, 212, 232], action: 'board' },
      { label: 'Mapa světa', verb: 'otevřít', rect: [752, 95, 232, 170], action: 'card', card: 'WorldMap' },
      { label: 'Úřednice', verb: 'mluvit', rect: [243, 182, 85, 165], action: 'talk', quests: ['greenvale_ledger'], questMarker: giverMarker(['greenvale_ledger']),
        lines: ['Starosta přijímá lovce každý den. Vyhlášky visí na nástěnce vlevo.'] },
      { label: 'Strážný', verb: 'mluvit', rect: [652, 172, 85, 228], action: 'questGiver', quest: 'greenvale_training', respec: true,
        questMarker: { quest: 'greenvale_training', role: 'giver' },
        lines: ['Na radnici je klid. Ale v jeskyni za vesnicí se něco usadilo – buď opatrný.'] }
    ]
  },
  greenvale_tavern: {
    title: 'Hostinec Greenvale',
    image: IMAGES.tavern,
    resident: 'Výčepní',
    spots: [
      { label: 'Výčepní', verb: 'pokoj', rect: [185, 140, 120, 165], action: 'innRoom', shop: 'tavern', quests: ['greenvale_cook_battle'], questMarker: giverMarker(['greenvale_cook_battle']) },
      { label: 'Hostinská kuchyně', verb: 'vařit', rect: [582, 160, 235, 145], action: 'kitchen', station: 4 },
      // Sud ve sklepě: úschovna monster – přesouvání mezi partou a úschovnou (jako u Liory).
      { label: 'Sklep – úschovna monster', verb: 'otevřít', rect: [0, 170, 140, 135], action: 'card', card: 'Party', storageAccess: true },
      { label: 'Bard', verb: 'mluvit', rect: [478, 172, 110, 140], action: 'talk', quests: ['greenvale_dragon_ballad'],
        lines: ['Zahraju ti starou píseň o proroctví: „Než se temný drak znovu zrodí, přijde člověk, který vyrovná síly světla.“ Pohádka pro děti – ale lidi ji chtějí slyšet pořád.', 'Na louce západně od vesnice se toulají divoká monstra. Kdo je umí zkrotit, nikdy nebude sám.'] },
      { label: 'Lovec u stolu', verb: 'mluvit', rect: [840, 212, 112, 108], action: 'talk', quests: ['greenvale_letter_bram', 'greenvale_east_lynx'],
        lines: ['Práci pro lovce rozdává Lovec v Lovecké chatě na jihu vesnice – já si tu jen odpočívám po lovu.', 'Než vyrazíš na louku, odpočiň si tu na pokoji – ráno k tomu dají masový vývar se zeleninou, ten tě drží po soubojích. Nebo zajdi za Liorou do domu léčitelky.', 'A dobrý pokrm z kuchyně ti v boji přidá sílu – ověřeno.'] }
    ]
  },
  greenvale_smithy: {
    title: 'Kovárna Greenvale',
    image: IMAGES.smithy,
    // Hornický mistr (Těžba): krumpáče, výkup surovin, specializace.
    resident: 'Hornický mistr',
    spots: [
      { label: 'Hornický mistr', verb: 'mluvit', rect: [490, 118, 150, 350], action: 'miner', quests: MINER_QUESTS, questMarker: giverMarker(MINER_QUESTS) },
      { label: 'Výheň (dočasně umí vše)', verb: 'kovat', rect: [690, 110, 290, 300], action: 'forge', station: 4 },
      { label: 'Kovadlina', verb: 'kovat', rect: [443, 310, 165, 80], action: 'forge', station: 4 },
      { label: 'Učednice', verb: 'mluvit', rect: [255, 140, 110, 260], action: 'questGiver', quest: 'greenvale_leather_strap', quests: ['greenvale_smith_blades'], questMarker: { quest: 'greenvale_leather_strap', role: 'giver' },
        lines: ['Mistr ti prodá krumpáč a vykoupí suroviny. U výhně si ukuješ výbavu.'] }
    ]
  },
  greenvale_fishing_hut: {
    title: 'Rybářská chata',
    image: IMAGES.fishing,
    resident: 'Rybář',
    spots: [
      { label: 'Rybář', verb: 'mluvit', rect: [238, 88, 200, 315], action: 'fisher', quests: FISHER_QUESTS, questMarker: giverMarker(FISHER_QUESTS) },
      { label: 'Rybářské náčiní', verb: 'obchod', rect: [600, 82, 180, 250], action: 'fishingShop' }
    ]
  },
  greenvale_market: {
    title: 'Tržiště – potraviny',
    image: IMAGES.foodStall,
    spots: [
      { label: 'Trhovkyně', verb: 'mluvit', rect: [445, 65, 250, 330], action: 'talk',
        lines: ['Čerstvé ovoce, zelenina, houby a čistá voda! Podívej se, co dnes mám.'], shop: 'marketFood', quests: MARKET_QUESTS,
        questMarker: { quest: 'greenvale_clean_water', role: 'objective', more: MARKET_QUESTS } }
    ]
  },
  greenvale_market_wares: {
    title: 'Tržiště – zboží',
    image: IMAGES.clothStall,
    spots: [
      { label: 'Obchodník se zbožím', verb: 'mluvit', rect: [365, 95, 215, 320], action: 'talk',
        lines: ['Látky, vlákno, kůže a vosk – všechno pro řemeslníky.'], shop: 'marketWares', quests: ['greenvale_gear'],
        questMarker: { quest: 'greenvale_leather_strap', role: 'objective', more: ['greenvale_gear'] } }
    ]
  },
  greenvale_alchemist: {
    title: 'Alchymistický obchod',
    image: IMAGES.alchemist,
    spots: [
      { label: 'Alchymista', verb: 'mluvit', rect: [315, 125, 170, 275], action: 'questGiver', quest: 'greenvale_clean_water', quests: ALCHEMIST_QUESTS,
        questMarker: { quest: 'greenvale_clean_water', role: 'giver', more: ALCHEMIST_QUESTS },
        lines: ['Destilační přístroj i hmoždíř jsou ti k dispozici. Zatím umí všechny recepty.'] },
      { label: 'Alchymistický stůl (dočasně umí vše)', verb: 'alchymie', rect: [560, 195, 150, 235], action: 'alchemy', station: 4 },
      { label: 'Alchymistický stůl (dočasně umí vše)', verb: 'alchymie', rect: [200, 340, 330, 120], action: 'alchemy', station: 4 }
    ]
  },
  greenvale_observatory: {
    title: 'Hvězdárna',
    image: IMAGES.mage,
    spots: [
      { label: 'Mág', verb: 'mluvit', rect: [290, 180, 180, 290], action: 'mage', quests: MAGE_QUESTS,
        questMarker: { quest: 'greenvale_mage_intro', role: 'giver', more: MAGE_QUESTS },
        lines: ['Hvězdy prozradí mnohé. Vodu, Zemi a Oheň tě naučí jiní mistři – Vodu starý rybář Ota ve Verdant Forest, Zemi poustevník ve Stonehelmu a Oheň jeden starý muž v karavanním hostinci v Sandwraithu.', 'Kouzla Vzduchu tě naučím já. Až se ve větru zlepšíš, přijď – každé nové kouzlo má svou cenu.', 'Křišťálová koule u mě slouží jako Soul Crystal Workbench – vyrobíš na ní Soul Crystaly.'] },
      { label: 'Soul Crystal Workbench', verb: 'vyrábět', rect: [200, 280, 140, 110], action: 'craft', station: 3 }
    ]
  },
  // Řemeslná dílna (Řemeslnictví): koželužský a šperkařský stůl.
  greenvale_house_e1: {
    title: 'Řemeslná dílna',
    image: IMAGES.tannery,
    spots: [
      { label: 'Řemeslnice', verb: 'mluvit', rect: [345, 110, 150, 280], action: 'talk', quests: CRAFTER_QUESTS, questMarker: giverMarker(CRAFTER_QUESTS),
        lines: ['Kůže, šperky, fokusy, brašny – tady se vyrábí všechno, co není z kovu. Kovové úchyty a dráty ti ukuje kovář.',
          'Drahokamy z Těžby ti tu nabrousíš na šperkařském stole. Soul Crystaly vyrábí mág v Hvězdárně na svém pracovním stole.'] },
      { label: 'Koželužský stůl', verb: 'vyrábět', rect: [565, 240, 275, 160], action: 'craft', station: 1 },
      { label: 'Šicí stroj – koželužský stůl', verb: 'vyrábět', rect: [95, 205, 150, 100], action: 'craft', station: 1 },
      { label: 'Šperkařský stůl', verb: 'vyrábět', rect: [110, 365, 280, 110], action: 'craft', station: 2 }
    ]
  },
  // Lovec: úkol První lov (lovecká zkouška), po něm denní lovecké úkoly (HuntingSystem) – jeden za herní den.
  greenvale_hunter_lodge: { title: 'Lovecká chata', image: IMAGES.cottage, spots: [
    { label: 'Lovec', verb: 'mluvit', rect: [255, 135, 150, 265], action: 'hunter', quest: 'greenvale_first_hunt',
      questMarker: { quest: 'greenvale_first_hunt', role: 'giver', hunt: true } },
    cottageSpots('Lovec')[1]
  ] },
  // Bylinkářka (Sběr bylin): startovní srp, obchod s omezenou zásobou bylin, výkup, specializace.
  greenvale_home_1: {
    title: 'Dům Bylinkářky',
    image: IMAGES.herbalist,
    spots: [
      { label: 'Bylinkářka', verb: 'mluvit', rect: [238, 125, 168, 425], action: 'herbalist', quests: HERBALIST_QUESTS,
        questMarker: { quest: 'greenvale_river_herbs', role: 'giver', more: HERBALIST_QUESTS } },
      { label: 'Sušené byliny a semena', verb: 'obchod', rect: [0, 0, 230, 330], action: 'herbalistShop' },
      { label: 'Krb – kuchyňský sporák', verb: 'vařit', rect: [768, 150, 232, 200], action: 'kitchen', station: 2 }
    ]
  },
  greenvale_home_2: { title: 'Dům v Greenvale', image: IMAGES.cottage, spots: cottageSpots('Obyvatel domu') },
  // Vlastní obchod hráče (Diplomacie): zelený dům u náměstí, koupě u starosty od Diplomacie 10.
  greenvale_house_w1: {
    title: 'Tvůj obchod – Zelený dům',
    image: IMAGES.ownSmallShop,
    ownShop: true,
    spots: [
      { label: 'Prodejní pult', verb: 'prodej a ceny', rect: [0, 300, 470, 175], action: 'ownShop', tab: 'sale' },
      { label: 'Sklad – police a bedny', verb: 'sklad', rect: [805, 90, 175, 300], action: 'ownShop', tab: 'storage' },
      { label: 'Účetní kniha', verb: 'statistiky', rect: [95, 245, 120, 80], action: 'ownShop', tab: 'stats' }
    ]
  },
  // Dům léčitelky Liory: léčí zdarma, u ní jde přesouvat monstra mezi partou a úschovnou.
  greenvale_home_3: {
    title: 'Dům léčitelky',
    image: IMAGES.hostess,
    resident: 'Liora, léčitelka',
    storageAccess: true,
    spots: [
      { label: 'Liora, léčitelka', verb: 'léčit', rect: [300, 115, 170, 300], action: 'healer', quests: ['greenvale_forest_remedy', 'greenvale_pond_elementals'],
        questMarker: { quest: 'greenvale_visit_healer', role: 'objective', alt: 'greenvale_healer_herbs', altRole: 'giver' } },
      { label: 'Krb – kuchyňský sporák', verb: 'vařit', rect: [632, 178, 298, 250], action: 'kitchen', station: 2 }
    ]
  },

  // ------------------------------------------------ Verdant Forest (budovy z editoru terénu)
  // Obrázky jsou společné s Greenvale (klikací místa stejná), postavy a rozhovory vlastní.
  // Rozhovory už napovídají příběh oblasti: v lese mizí lovci, stopy vedou k Jeskynnímu úkrytu.
  verdant_tavern_1: {
    title: 'Hostinec U Zeleného hvozdu',
    image: IMAGES.tavern,
    resident: 'Výčepní',
    spots: [
      { label: 'Výčepní', verb: 'pokoj', rect: [185, 140, 120, 165], action: 'innRoom', shop: 'tavern', quests: ['verdant_greenwood'] },
      { label: 'Hostinská kuchyně', verb: 'vařit', rect: [582, 160, 235, 145], action: 'kitchen', station: 4 },
      { label: 'Sklep – úschovna monster', verb: 'otevřít', rect: [0, 170, 140, 135], action: 'card', card: 'Party', storageAccess: true },
      { label: 'Poutník', verb: 'mluvit', rect: [478, 172, 110, 140], action: 'talk', quests: ['verdant_wanderer_song'],
        lines: ['Prý tu nad korunami stromů viděli stín. Obrovský – jako by nad lesem přeletěla křídla.', 'Já sám nic neviděl. Ale ptáci tu v noci ztichnou. A to se v lese nestává.'] },
      { label: 'Dřevorubec', verb: 'mluvit', rect: [840, 212, 112, 108], action: 'talk', quests: ['verdant_pangolin_bark'],
        lines: ['Lovci nám mizí. Nejdřív Martin muž, pak dva bratři z jižní paseky. Nikdo je nenašel.', 'Bram z Lovecké chaty pořád chodí hledat stopy. Sám. Buď je to blázen, nebo nejstatečnější chlap ve vsi.'] }
    ]
  },
  verdant_house_red_1: {
    title: 'Martin dům',
    image: IMAGES.hostess, // žena u krbu (Marta)
    resident: 'Marta',
    spots: [
      { label: 'Marta', verb: 'mluvit', rect: [300, 115, 170, 300], action: 'talk', quests: ['verdant_marta_bag', 'verdant_last_trace'],
        // Po odevzdání úkolu už neopakuje prosbu: mluví podle posledního hotového úkolu (dialog.done).
        afterQuestLines: true,
        // Po questlině Poslední stopa Marta odjede za sestrou a dům prodá (PROPERTIES.verdant_house_red_1).
        sellsProperty: 'verdant_house_red_1',
        saleLines: ['Tady mě už nic nedrží. Odjedu za sestrou do Greenvale.', 'Dům ale nechci nechat prázdný. Kolem jezdí obchodníci a dobrodruzi – byl by z něj dobrý obchod. Prodám ti ho za 1 500 zlatých.'],
        lines: ['Můj muž odešel před týdnem na lov k severovýchodu a nevrátil se. Bram říká, že jeho stopy končí u skal.', 'Jestli v lese něco najdeš… cokoli… přines mi to, prosím.'] },
      { label: 'Krb – kuchyňský sporák', verb: 'vařit', rect: [632, 178, 298, 250], action: 'kitchen', station: 2 }
    ]
  },
  // Martin dům po koupi: větší obchod hráče (32 slotů), Marta odjela.
  verdant_house_red_1_shop: {
    title: 'Tvůj obchod – Martin dům',
    image: IMAGES.ownBigShop,
    ownShop: true,
    spots: [
      { label: 'Prodejní pult', verb: 'prodej a ceny', rect: [0, 280, 490, 140], action: 'ownShop', tab: 'sale' },
      { label: 'Sklad – police a bedny', verb: 'sklad', rect: [810, 60, 190, 290], action: 'ownShop', tab: 'storage' },
      { label: 'Účetní kniha', verb: 'statistiky', rect: [260, 225, 80, 60], action: 'ownShop', tab: 'stats' }
    ]
  },
  verdant_stall_pots_1: {
    title: 'Stánek se zbožím',
    image: IMAGES.provisions,
    spots: [
      { label: 'Kramář', verb: 'mluvit', rect: [430, 90, 215, 330], action: 'talk', shop: 'verdantStall', quests: ['verdant_supplies', 'verdant_wagon', 'verdant_dryad_sap'],
        lines: ['Co les nedá, to přivezu z Greenvale – mouku, sůl, látky i vosk. Cesta je teď ale nebezpečná, víc vozů nepošlu.'] }
    ]
  },
  verdant_hunter_lodge_1: {
    title: 'Lovecká chata',
    image: IMAGES.cottage,
    resident: 'Lovec Bram',
    spots: [
      { label: 'Lovec Bram', verb: 'mluvit', rect: [255, 135, 150, 265], action: 'talk', talentReset: true, quests: ['verdant_spiders', 'verdant_follower_camp', 'verdant_lynx_pelts', 'verdant_return_followers'],
        lines: ['Za dvacet let v tomhle lese jsem nepotkal tolik pavouků u cest. Něco je vyhání z hlubin.', 'Stopy zmizelých lovců vedou na severovýchod, k Jeskynnímu úkrytu. Bez silné party bych tam nechodil.'] },
      { label: 'Krb – kuchyňský sporák', verb: 'vařit', rect: [428, 150, 285, 290], action: 'kitchen', station: 2 }
    ]
  },
  verdant_house_thatch_1: {
    title: 'Chalupa poustevnice',
    image: IMAGES.herbalist,
    resident: 'Poustevnice Vesna',
    spots: [
      { label: 'Poustevnice Vesna', verb: 'mluvit', rect: [238, 125, 168, 425], action: 'talk', quests: ['verdant_hermit_roots', 'verdant_hermit_brew', 'verdant_star_hollow'],
        lines: ['Les si pamatuje časy, kdy nad ním létali draci. Stromy prý rostou nad jejich kostmi – tak to říkávala moje babička.', 'Monstra tu bývala klidná. Teď jsou neklidná, jako by je někdo volal. A ten hlas nepatří lesu.'] },
      { label: 'Krb – kuchyňský sporák', verb: 'vařit', rect: [768, 150, 232, 200], action: 'kitchen', station: 2 }
    ]
  },
  verdant_fishing_hut_1: {
    title: 'Rybářský dům',
    image: IMAGES.fishing,
    resident: 'Rybář Ota',
    spots: [
      { label: 'Rybář Ota', verb: 'mluvit', rect: [238, 88, 200, 315], action: 'talk', teaches: 'water', quests: ['verdant_dark_boat', 'verdant_sunken_crate'],
        lines: ['Na molu se dobře chytá – řeka se tu v zátoce mísí s mořem. Okouni, úhoři, a kdo je zkušený, vytáhne i makrelu.', 'V noci jsem na zátoce viděl loďku bez světla. Kdo by vesloval potmě, když nemá co skrývat?'] },
      { label: 'Rybářské náčiní', verb: 'obchod', rect: [600, 82, 180, 250], action: 'fishingShop' }
    ]
  },

  // ------------------------------------------------ Vesnice na dlažbě (tools/region-villages.mjs)
  // Stonehelm (úr. 25–35): hornická osada.
  stonehelm_tavern: villageTavern('Hostinec U Krumpáče', [
    { label: 'Horník u krbu', quests: ['stonehelm_ogre_raids'], lines: ['V lomech se teď kope i v noci. Někdo skupuje stříbro a železo – víc, než kolik spotřebují všichni kováři v kraji.', 'Platí zlatem bez smlouvání a ptát se nesmíš. To se mi nelíbí.'] },
    { label: 'Pocestný', lines: ['Na severu za horami leží Frostlands. Tam bez teplého jídla v brašně nechoď.', 'A na východě je cesta k Citadele na skalách. Prý tam stráž nepustí nikoho, kdo nemá jméno.'] }
  ]),
  stonehelm_smithy: villageSmithy('Kovárna Kamenné osady', 'Kovář Torvald',
    ['Ruda z Horského lomu je nejlepší v kraji. Výheň ti půjčím – kov si ukuj sám.', 'Na pastvině obrů na jihovýchodě se toulají kyklopové. Bez dobré výbavy tam nechoď.'], ['stonehelm_ore_worms', 'stonehelm_cyclops_hammer']),
  stonehelm_stall: villageStall('Stánek s výstrojí', 'Trhovec Hadrian', 'stonehelmStall', IMAGES.provisions,
    ['Zásoby na cestu horami: mouka, sůl, maso i kůže. Kdo jde do lomu hladový, vrátí se po čtyřech.'], ['stonehelm_bear_pelts']),
  stonehelm_healer: villageHealerHouse('Dům ranhojičky', 'Ranhojička Bořena',
    ['V lomu se zraní někdo skoro každý den. Tvoje monstra ošetřím stejně rád jako horníky.'], ['stonehelm_lion_vault', 'stonehelm_troll_blood']),
  stonehelm_warehouse: villageWorkshop('Řemeslná dílna', 'Řemeslnice Olga',
    ['Kůže z hor je tuhá, ale vydrží víc než ta z údolí. Stoly ti půjčím.'], ['stonehelm_hut', 'stonehelm_guard_graves']),
  stonehelm_house: villageCottage('Dům starého horníka', 'Starý horník Havel',
    ['Za mých mladých let se v horách zpívalo o drakovi světla. Prý spí pod nejvyšším štítem.', 'Dneska už ty písně nikdo nezná. Jen já a pár starých bláznů.'],
    ['stonehelm_raiders', 'stonehelm_old_mine', 'stonehelm_chronicle']),
  // Poustevna západně od Kamenné osady: poustevník Radomír naučí magii Země (data/magicTeachers.js).
  stonehelm_hermitage: { ...villageCottage('Poustevna', 'Poustevník Radomír',
    ['V horách je ticho, jen když posloucháš. Většina lidí neposlouchá.', 'Kámen nespěchá. Proto přetrvá všechno, co spěchá.']),
    spots: [{ ...cottageSpots('Poustevník Radomír')[0], teaches: 'earth', quests: ['stonehelm_peak_shamans'], lines: ['V horách je ticho, jen když posloucháš. Většina lidí neposlouchá.', 'Kámen nespěchá. Proto přetrvá všechno, co spěchá.'] }, cottageSpots('Poustevník Radomír')[1]] },
  // Opuštěná chata nad Horským lomem (příběh úr. 32–35, úkol Opuštěná chata): tu noc v ní spala
  // královská rodina. Nad krbem vyrytá ukolébavka. Nikdo tu nebydlí.
  stonehelm_hut: {
    title: 'Opuštěná chata',
    image: IMAGES.abandonedHut,
    spots: [
      { label: 'Krb s vyrytým nápisem', verb: 'prohlédnout', rect: [430, 185, 280, 210], action: 'talk',
        lines: ['Do kamene nad krbem je vyrytý nápis, napůl zakrytý sazemi:', '„Spi, maličký, hvězdy bdí, zlatý lev tě ochrání. Až se ráno světlo zrodí, domů tě zas zavolá.“'] },
      { label: 'Stará postel', verb: 'prohlédnout', rect: [880, 250, 120, 140], action: 'talk',
        lines: ['Postel je ustlaná, jako by z ní někdo vstal před chvílí. Jen prach na dece prozrazuje, že je to mnoho let.'] },
      { label: 'Truhla', verb: 'prohlédnout', rect: [685, 395, 175, 100], action: 'talk',
        lines: ['Truhla je prázdná. Jen na dně leží zlatá nit – utržená z drahého pláště.'] },
      { label: 'Stůl', verb: 'prohlédnout', rect: [20, 400, 500, 160], action: 'talk',
        lines: ['Na stole leží kniha se zlatým lvem na hřbetu. Stránky jsou vlhkostí slepené dohromady.'] }
    ]
  },

  // Sandwraith Wastes (úr. 30–40): karavanní stanice u oázy.
  sandwraith_tavern: villageTavern('Karavanní hostinec', [
    { label: 'Karavaník', lines: ['Poušť je klidná ve dne. V noci po dunách chodí cosi v těžkém brnění – písek kolem něj černá.', 'Dva vozy z naší karavany zmizely i s lidmi. Zůstaly jen stopy kopyt a spálený písek.'] },
    { label: 'Starý Kasim', teaches: 'fire', lines: ['Říká se, že ten černý rytíř býval kdysi strážcem králů. Já strážce králů znal – a vím, jak snadno se zlomí.', 'Po setmění ze stanice nevycházím. Stačí mi oheň v krbu.'] }
  ]),
  sandwraith_stall: villageStall('Stánek s ovocem z oázy', 'Trhovkyně Zahra', 'sandwraithStall', IMAGES.foodStall,
    ['Datle, voda z oázy a maso z pouštních ptáků. Bez vody tě poušť nepustí dál než za první dunu.'], ['sandwraith_oasis_beetles']),
  sandwraith_healer: villageHealerHouse('Dům léčitelky z oázy', 'Léčitelka Samira',
    ['Pouštní žár vysává sílu z lidí i z monster. Pojď, ošetřím vás.'], ['sandwraith_bloodline_camp']),
  sandwraith_smithy: villageSmithy('Pouštní kovárna', 'Kovář Rashid',
    ['Písek se dostane do každého pancíře. Dobře udržovaná zbroj je v poušti víc než zlato.', 'Výheň je tvoje, jen ji pak vyčisti.'], ['sandwraith_basilisk_scales']),
  sandwraith_alchemist: {
    title: 'Alchymistova karavana',
    image: IMAGES.alchemist,
    spots: [
      { label: 'Alchymista Faris', verb: 'mluvit', rect: [315, 125, 170, 275], action: 'talk',
        lines: ['Kaktusová šťáva, jed z kokatrice, prach z bazilišků – poušť je lékárna pro toho, kdo ví, kde hledat.', 'Stoly ti půjčím. Jen nic nevylij, některé baňky se nedají uhasit.'] },
      { label: 'Alchymistický stůl (dočasně umí vše)', verb: 'alchymie', rect: [560, 195, 150, 235], action: 'alchemy', station: 4 },
      { label: 'Alchymistický stůl (dočasně umí vše)', verb: 'alchymie', rect: [200, 340, 330, 120], action: 'alchemy', station: 4 }
    ]
  },
  sandwraith_house: villageCottage('Dům karavaníka', 'Starý karavaník Jusuf',
    ['Čtyřicet let vodím karavany přes poušť. Takovou tmu na obzoru jsem ještě neviděl.', 'Na jihu prý leží pobřeží s přístavem. Tam se dá dojít, když se držíš staré cesty.'],
    ['sandwraith_refugee_grave', 'sandwraith_caravans', 'sandwraith_burnt_city', 'sandwraith_wind_shrine', 'sandwraith_black_knight']),

  // Frostlands (úr. 35–40): mrazivá ves.
  frostlands_tavern: villageTavern('Hostinec U Zamrzlého potoka', [
    { label: 'Lovec kožešin', lines: ['Mráz letos přišel o měsíc dřív. Zvěř táhne na jih a něco ji žene.', 'V noci jsem nad ledovcem viděl záři – jako by led svítil zevnitř.'] },
    { label: 'Pocestný z jihu', lines: ['Na jih se jde do Stonehelmu, na jihovýchod ke Skyreach Citadele. Jinde je tu jen led a sníh.', 'Hlavně nechoď na zamrzlé jezero sám. Pod ledem prý něco dýchá.'] }
  ]),
  frostlands_stall: villageStall('Stánek s kožešinami', 'Kožešník Ivar', 'frostlandsStall', IMAGES.provisions,
    ['Medvědí maso zahřeje líp než oheň. A kůže se tu vždycky hodí.']),
  frostlands_healer: villageHealerHouse('Dům léčitelky', 'Léčitelka Runa',
    ['Omrzliny, zlomeniny, vyčerpaná monstra – tady nahoře léčím všechno.']),
  frostlands_lodge: villageCottage('Chata lovce kožešin', 'Lovec Sven',
    ['Stopy na sněhu nelžou. Monstra tu chodí ve skupinách – a to dřív nedělala.', 'Kdo jde do hor bez zásob, tomu zima vezme víc než jen teplo.']),
  frostlands_smithy: villageSmithy('Severní kovárna', 'Kovář Bjorn',
    ['V mrazu kov praská. Kuj pomalu a zbroj chlaď ve sněhu, ne ve vodě.', 'Výheň ti půjčím, oheň tu hoří nepřetržitě.']),

  // Azure Coast (úr. 40–50): přístav.
  azure_tavern: villageTavern('Přístavní hostinec', [
    { label: 'Námořník', lines: ['Vozíme „kameny“ – tak tomu říkají. Bedny těžké jako olovo, zapečetěné černým voskem.', 'Kdo je nakládá, s námi nemluví. A kapitán se v noci modlí, což dřív nedělal.'] },
    { label: 'Přístavní dělník', lines: ['Na ostrovy za mořem jezdí loď z přístaviště na jihovýchodě. Kdo chce na Mystic Isles, musí tam.', 'Ostrovy prý drží pohromadě stará magie. Já bych tam nejel.'] }
  ]),
  azure_stall: villageStall('Stánek s rybami', 'Rybářka Mirela', 'azureStall', IMAGES.foodStall,
    ['Sardinky, makrely a tresky z ranního úlovku. Čerstvější nikde nenajdeš.']),
  azure_fishing_hut: {
    title: 'Přístavní rybárna',
    image: IMAGES.fishing,
    resident: 'Rybář Nerio',
    spots: [
      { label: 'Rybář Nerio', verb: 'mluvit', rect: [238, 88, 200, 315], action: 'talk',
        lines: ['Mořské ryby berou na mořskou návnadu. Na molu chytíš sardinky, hlouběji tresku a s trochou štěstí tuňáka.', 'Náčiní ti prodám támhle u stěny.'] },
      { label: 'Rybářské náčiní', verb: 'obchod', rect: [600, 82, 180, 250], action: 'fishingShop' }
    ]
  },
  azure_healer: villageHealerHouse('Dům léčitelky', 'Léčitelka Marisa',
    ['Mořská sůl hojí rány, ale monstra potřebují víc než sůl. Pojď dál.']),
  azure_smithy: villageSmithy('Lodní kovárna', 'Kovář Ennio',
    ['Kotvy, řetězy, kování na lodě – a když je čas, i zbroj. Výheň ti půjčím.', 'Mořský vzduch kov rychle rozežere. Vyleštěnou zbroj si hlídej.']),
  azure_warehouse: villageWorkshop('Přístavní dílna', 'Plachtářka Tea',
    ['Šijeme plachty, pleteme sítě a spravujeme kůže. Stoly jsou k dispozici.']),
  azure_house: villageCottage('Dům starého kapitána', 'Starý kapitán Albrecht',
    ['Plavil jsem se po všech mořích. Ale lodě s černým voskem na nákladu se bojím víc než bouře.', 'Někdo tu skupuje magické kameny. A kdo skupuje takovou moc, ten ji chce proti někomu použít.']),

  // Skyreach Citadel (úr. 40–58): hlavní město – postavy a úkoly v data/actTwoQuests.js.
  skyreach_town_hall_1: {
    title: SC_TITLES.hall,
    image: IMAGES.townHall,
    resident: SC_NPC.mayor,
    spots: [
      { label: SC_NPC.mayor, verb: 'mluvit', rect: [418, 195, 130, 125], action: 'talk', quests: SC_QUESTS_BY_NPC.mayor, lines: SC_NPC_LINES.mayor },
      { label: 'Nástěnka úkolů', verb: 'prohlédnout', rect: [22, 88, 212, 232], action: 'board' },
      { label: 'Mapa světa', verb: 'otevřít', rect: [752, 95, 232, 170], action: 'card', card: 'WorldMap' }
    ]
  },
  skyreach_tavern_1: villageTavern(SC_TITLES.tavern, [
    { label: SC_NPC.courier, quests: SC_QUESTS_BY_NPC.courier, lines: SC_NPC_LINES.courier },
    { label: SC_NPC.storyteller, lines: SC_NPC_LINES.storyteller }
  ]),
  skyreach_observatory_1: {
    title: SC_TITLES.observatory,
    image: IMAGES.mage,
    resident: SC_NPC.astronomer,
    spots: [{ label: SC_NPC.astronomer, verb: 'mluvit', rect: [290, 180, 180, 290], action: 'talk', quests: SC_QUESTS_BY_NPC.astronomer, lines: SC_NPC_LINES.astronomer }]
  },
  skyreach_smithy_1: villageSmithy(SC_TITLES.smithy, SC_NPC.smith, SC_NPC_LINES.smith, SC_QUESTS_BY_NPC.smith),
  skyreach_alchemist_1: {
    title: SC_TITLES.alchemist,
    image: IMAGES.alchemist,
    resident: SC_NPC.alchemist,
    spots: [
      { label: SC_NPC.alchemist, verb: 'mluvit', rect: [315, 125, 170, 275], action: 'talk', quests: SC_QUESTS_BY_NPC.alchemist, lines: SC_NPC_LINES.alchemist },
      { label: 'Alchymistický stůl (dočasně umí vše)', verb: 'alchymie', rect: [560, 195, 150, 235], action: 'alchemy', station: 4 },
      { label: 'Alchymistický stůl (dočasně umí vše)', verb: 'alchymie', rect: [200, 340, 330, 120], action: 'alchemy', station: 4 }
    ]
  },
  skyreach_hunter_lodge_1: villageCottage(SC_TITLES.lodge, SC_NPC.hunter, SC_NPC_LINES.hunter, SC_QUESTS_BY_NPC.hunter)
};

const imageKey = (file) => `interior:${file}`;

export default class InteriorScene extends Phaser.Scene {
  constructor() {
    super('Interior');
  }

  create(data) {
    this.state = data?.state ?? SaveSystem.load();
    if (!this.state) {
      this.scene.start('Menu');
      return;
    }

    this.interiorId = data?.interiorId ?? this.state.interiorId;
    this.interior = INTERIOR_DEFINITIONS[this.interiorId];
    // Po Mágově smrti (storyChoices – mage_fate) je Hvězdárna prázdná.
    if (this.interiorId === 'greenvale_observatory' && this.state.flags?.mageKilled) this.interior = { ...this.interior, image: IMAGES.observatoryEmpty };
    // Koupená nemovitost s vlastním interiérem obchodu (Martin dům): stejné id budovy, jiná místnost.
    const ownedProperty = PROPERTIES[this.interiorId];
    if (ownedProperty?.shopInterior && getShop(this.state, this.interiorId)) this.interior = INTERIOR_DEFINITIONS[ownedProperty.shopInterior];
    if (!this.interior) {
      console.error(`Neznámý interiér: ${this.interiorId}`);
      this.state.interiorId = null;
      this.scene.start('World', { state: this.state });
      return;
    }

    this.state.interiorId = this.interiorId;
    if (REST_POINTS[this.interiorId]) this.state.lastRestPoint = this.interiorId;
    // Diplomacie: obchody běží se stavem této hry. Zisk XP ukazuje společné okno dovedností
    // (SkillToastScene) – vlastní hláška interiéru se s ním překrývala na stejném místě.
    bindBusinessState(this.state);
    this.fromWorld = Boolean(data?.fromWorld);
    this.dialogLines = null;
    this.karmaRemarked = new Set(); // poznámky o nízké karmě – jednou za návštěvu
    this.dialogIndex = 0;
    this.dialogSpeaker = '';
    this.afterDialog = null;
    this.closing = false;
    // Scéna se používá znovu – odkazy na objekty minulé místnosti zahodit.
    this.questMarkers = [];
    this.choiceObjects = null;
    this.spotLabel = null;
    this.spotPlate = null;

    // Bez světa v pozadí (hra nahraná v interiéru) tmavé pozadí.
    if (!this.fromWorld) this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0b0f14, 1).setOrigin(0);
    drawCardFrame(this);

    this.buildDialog();
    this.tabBar = createCardTabBar(this, null, {
      state: this.state,
      onSelect: (tabId, sceneKey) => {
        if (!this.dialogLines) this.openCard(sceneKey, CARD_FOR_TAB[tabId] ? undefined : tabId);
      }
    });
    this.closeButton = cardCloseButton(this, () => this.leaveInterior());

    // Obrázek se načítá až při prvním vstupu (velké soubory, nepotřebné při startu hry).
    const key = imageKey(this.interior.image);
    if (this.textures.exists(key)) {
      this.buildRoom(key);
    } else {
      const loading = cardText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 'Načítám…', { size: 28, originX: 0.5, originY: 0.5 });
      this.load.image(key, encodeURI(IMAGE_DIR + this.interior.image));
      this.load.once('complete', () => {
        loading.destroy();
        if (this.sys.isActive() || this.sys.isPaused()) this.buildRoom(key);
      });
      this.load.start();
    }

    this.onKeyDown = (event) => {
      if (event.repeat || this.closing || this.sleepAnim) return;
      if (performance.now() < (this.ignoreKeysUntil ?? 0)) return;
      if (this.choiceObjects) {
        const key = event.code === 'NumpadEnter' ? 'Enter' : event.code;
        if (this.choiceKeys?.[key]) this.choiceKeys[key]();
        else if (event.code === 'Escape') this.closeChoice();
        return;
      }
      if (this.dialogLines) {
        if (['KeyE', 'Space', 'Enter'].includes(event.code)) this.advanceDialog();
        else if (event.code === 'Escape') this.closeDialog();
        return;
      }
      // Karty jdou otevřít i v interiéru.
      const cardKeys = { KeyC: 'Hero', KeyT: 'Talents', KeyP: 'Party', KeyI: 'Inventory', KeyM: 'WorldMap', KeyB: 'Bestiary' };
      if (cardKeys[event.code]) {
        this.openCard(cardKeys[event.code]);
        return;
      }
      // Esc / E zavře interiér jako kartu (ven do Greenvale).
      if (event.code === 'Escape' || event.code === 'KeyE') this.leaveInterior();
    };
    this.input.keyboard.on('keydown', this.onKeyDown);

    // Stejné stisknutí, které zavřelo kartu nad interiérem, nesmí hned zavřít i interiér.
    this.onResume = () => {
      this.input.keyboard.resetKeys();
      this.ignoreKeysUntil = performance.now() + 250;
      this.tabBar?.resetHover();
      this.refreshQuestMarker();
    };
    this.events.on(Phaser.Scenes.Events.RESUME, this.onResume);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, this.onResume);
      this.input.keyboard.off('keydown', this.onKeyDown);
    });

    // Navštívené tržiště: obchod se otevře hned (bez vysunutí interiéru, ať neproblikne).
    const shopSpot = this.textures.exists(key) ? this.autoShopSpot() : null;
    if (!shopSpot && data?.animateIn !== false && this.fromWorld) slideCardIn(this, { hide: this.tabBar.objects });
    SaveSystem.save(this.state);
    if (shopSpot) this.openMerchantShop(shopSpot.shop);
    else if (!this.textures.exists(key)) this.load.once('complete', () => this.autoOpenShop());
  }

  // Obchod, který už hráč navštívil, se po vstupu otevře hned (bez rozhovoru). Ne když
  // u postavy v interiéru čeká úkol („!“ / „?“) nebo běží úvodní hláška – to má přednost.
  autoShopSpot() {
    if (!this.state.flags?.visitedShops?.[this.interiorId] || this.dialogLines || this.choiceObjects) return null;
    // Nízká karma: obchodník nejdřív utrousí poznámku (rozhovor), obchod se sám neotevře.
    if (karmaRemark(this.state, 0)) return null;
    if ((this.questMarkers ?? []).some(({ marker }) => marker.text)) return null;
    // Jen tržiště (stánky obchodníků, spot.shop). Bylinkářka, Rybář a Hornický mistr mají
    // úkoly a rozhovory – u nich se obchod sám neotevře (nabídka postavy).
    // Hostinec (Výčepní – nabídka pokoje a obchodu) se po vstupu sám neotevře.
    return (this.interior?.spots ?? []).find((s) => s.shop && s.action !== 'innRoom') ?? null;
  }

  // Náhradní cesta, když se obrázek interiéru teprve načítal (značky úkolů vznikly až po načtení).
  autoOpenShop() {
    const spot = this.autoShopSpot();
    if (!spot) return;
    const open = () => {
      if (this.dialogLines || this.choiceObjects || !this.scene.isActive()) return;
      this.openMerchantShop(spot.shop);
    };
    this.time.delayedCall(this.fromWorld ? 380 : 60, open);
  }

  // ------------------------------------------------------------------ místnost

  // Výměna obrázku místnosti za běhu (Mág zabit přímo v Hvězdárně → prázdná pracovna).
  swapRoomImage(file) {
    this.interior = { ...this.interior, image: file };
    const key = imageKey(file);
    const swap = () => {
      const image = this.roomImage;
      if (!image?.scene) return;
      image.setCrop().setTexture(key);
      // Stejné „cover“ umístění jako v buildRoom (místa ke kliknutí zůstávají).
      const tw = image.width;
      const th = image.height;
      const scale = Math.max(INNER.w / tw, INNER.h / th);
      const cropX = (tw - INNER.w / scale) / 2;
      const cropY = (th - INNER.h / scale) / 2;
      image.setScale(scale).setPosition(INNER.x - cropX * scale, INNER.y - cropY * scale);
      image.setCrop(cropX, cropY, tw - cropX * 2, th - cropY * 2);
    };
    if (this.textures.exists(key)) { swap(); return; }
    this.load.image(key, encodeURI(IMAGE_DIR + file));
    this.load.once('complete', swap);
    this.load.start();
  }

  buildRoom(key) {
    const image = this.add.image(0, 0, key).setOrigin(0);
    this.roomImage = image;
    const tw = image.width;
    const th = image.height;
    // „cover“: vyplnit vnitřek karty, přesah oříznout rovnoměrně.
    const scale = Math.max(INNER.w / tw, INNER.h / th);
    const cropX = (tw - INNER.w / scale) / 2;
    const cropY = (th - INNER.h / scale) / 2;
    image.setScale(scale).setPosition(INNER.x - cropX * scale, INNER.y - cropY * scale);
    image.setCrop(cropX, cropY, tw - cropX * 2, th - cropY * 2);
    // Ztmavený interiér (Opuštěná chata – zatím obrázek obyčejné chalupy, dokud nebude vlastní).
    if (this.interior.tint) image.setTint(this.interior.tint);
    if (this.closeButton?.scene === this) this.children.moveBelow(image, this.closeButton);

    // Převod souřadnic náhledu (1000 × 563) na obrazovku.
    const toScreen = ([x, y, w, h]) => ({
      x: image.x + (x / SOURCE.w) * tw * scale,
      y: image.y + (y / SOURCE.h) * th * scale,
      w: (w / SOURCE.w) * tw * scale,
      h: (h / SOURCE.h) * th * scale
    });

    // Název místnosti nahoře uprostřed na tmavém štítku.
    // Vlastní obchod nese jméno, které mu dal hráč.
    const shopName = this.interior.ownShop ? getShop(this.state, this.interiorId)?.name : null;
    const title = cardText(this, GAME_WIDTH / 2, INNER.y + 34, shopName ? tr('Tvůj obchod – {name}', { name: shopName }) : this.interior.title, {
      size: 36, bold: true, color: '#ffe7ae', originX: 0.5, originY: 0.5, strokeThickness: 5
    });
    const plate = nineImage(this, 'nu-panel', GAME_WIDTH / 2 - title.width / 2 - 40, INNER.y + 6, title.width + 80, 58, 0.5);
    plate?.setAlpha(0.92);
    title.setDepth(11);
    plate?.setDepth(10);

    // Nápověda vlevo dole.
    cardText(this, INNER.x + 24, INNER.y + INNER.h - 30, 'Klikni na postavu nebo předmět · Esc = odejít', {
      size: 20, color: '#f3e4bd', originY: 0.5, strokeThickness: 4
    }).setDepth(11);
    // Hodiny vpravo dole (den, čas, denní doba) – mění se po herních minutách (update).
    this.clockLabel = cardText(this, INNER.x + INNER.w - 24, INNER.y + INNER.h - 30, dayClockLabel(this.state), {
      size: 20, bold: true, color: '#cfe2f5', originX: 1, originY: 0.5, strokeThickness: 4
    }).setDepth(11);

    const highlight = this.add.graphics().setDepth(12);
    this.spotLabel = cardText(this, 0, 0, '', { size: 22, bold: true, color: '#fff2c4', originX: 0.5, originY: 1, strokeThickness: 5 })
      .setDepth(13).setVisible(false);
    this.spotPlate = this.add.graphics().setDepth(12);

    for (const spot of this.interior.spots) {
      const r = toScreen(spot.rect);
      const zone = this.add.zone(r.x, r.y, r.w, r.h).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => {
        if (this.dialogLines || this.choiceObjects) return;
        highlight.clear();
        highlight.fillStyle(0xfff2c4, 0.1).fillRoundedRect(r.x, r.y, r.w, r.h, 14);
        highlight.lineStyle(4, 0xffd76a, 0.95).strokeRoundedRect(r.x, r.y, r.w, r.h, 14);
        // Výčepní: popisek podle denní doby (přenocování / odpočinek).
        const offer = spot.action === 'innRoom' ? this.innOffer()
          : spot.action === 'mage' && this.state.flags?.mageKilled ? MAGE_GONE_SPOT : spot;
        this.showSpotLabel(`${tr(offer.label)} – ${tr(offer.verb)}`, r.x + r.w / 2, r.y - 8);
      });
      zone.on('pointerout', () => {
        highlight.clear();
        this.hideSpotLabel();
      });
      // Klik platí, jen když stisk i puštění byly na postavě / předmětu. Puštění myši po kliknutí
      // na tlačítko nabídky (např. Odejít nad Bylinkářkou) nabídku znovu neotevře.
      zone.on('pointerdown', () => { this.spotPressed = this.dialogLines || this.choiceObjects ? null : spot; });
      zone.on('pointerup', () => {
        const pressed = this.spotPressed === spot;
        this.spotPressed = null;
        if (!pressed || this.dialogLines || this.choiceObjects || this.closing) return;
        highlight.clear();
        this.hideSpotLabel();
        this.useSpot(spot);
      });

      // Pracoviště (výheň, alchymistický stůl, koželužský stůl, kuchyně): modrý „?“, když má hráč
      // pro probíhající úkol něco vyrobit – jen nad prvním pracovištěm dané profese v místnosti.
      if (STATION_PROF[spot.action]) spot.stationMarker = { prof: STATION_PROF[spot.action], rank: Number(spot.station) || 1 };
      // Postava s úkoly (spot.quests) nebo cílem „zajdi za…“ (quest.visit) má značku i bez questMarker.
      const visitNpc = Object.values(QUESTS).some((q) => q.visit?.building === this.interiorId && q.visit.npc === spot.label);
      if (spot.questMarker || spot.stationMarker || spot.quests?.length || visitNpc) {
        const marker = cardText(this, r.x + r.w / 2, r.y - 6, '', {
          size: 54, bold: true, color: '#ffd23a', originX: 0.5, originY: 1, strokeThickness: 7
        }).setDepth(11);
        this.tweens.add({ targets: marker, y: r.y - 18, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.questMarkers.push({ marker, ...(spot.questMarker ?? {}), station: spot.stationMarker, extra: spot.quests ?? [], npc: spot.label });
      }
    }
    this.refreshQuestMarker();

    // Po porážce v souboji: hrdina se probral tady (BattleScene → lastRestPoint).
    if (this.state.flags?.revivedHere) {
      this.state.flags.revivedHere = false;
      const who = REST_POINTS[this.interiorId];
      this.time.delayedCall(450, () => { if (!this.dialogLines && !this.closing) this.showDialog(who, [
        this.interior.image === IMAGES.tavern
          ? 'Našli tě na cestě v bezvědomí a přinesli tě sem. Vyspal ses na pokoji – tentokrát na účet podniku.'
          : 'Přinesli tě ke mně v bezvědomí. Neboj, ty i tvoji společníci jste zase v pořádku.',
        'Tvoje monstra jsou vyléčená. Příště si dej pozor, na co se na loukách pouštíš.'
      ]); });
    }

    // Hvězdárna: Mág promluví sám – na začátku nové hry (úvodní úkol) a po ochočení
    // Air Elementala (hráč se sem přenese ze souboje).
    if (this.interiorId === 'greenvale_observatory') {
      const status = getQuestStatus(this.state, INTRO_QUEST);
      if ((status === QUEST_STATUS.notStarted && this.state.flags?.introPending) || status === QUEST_STATUS.ready) {
        this.time.delayedCall(450, () => { if (!this.dialogLines && !this.closing) this.talkMageIntro(); });
      }
    }
  }

  showSpotLabel(text, x, y) {
    const t = this.spotLabel.setText(text).setVisible(true);
    const minX = INNER.x + t.width / 2 + 16;
    const maxX = INNER.x + INNER.w - t.width / 2 - 16;
    t.setPosition(Phaser.Math.Clamp(x, minX, maxX), Math.max(INNER.y + t.height + 76, y));
    this.spotPlate.clear();
    this.spotPlate.fillStyle(0x05080c, 0.78).fillRoundedRect(t.x - t.width / 2 - 14, t.y - t.height - 6, t.width + 28, t.height + 12, 10);
    this.spotPlate.lineStyle(2, 0xd6a23a, 0.9).strokeRoundedRect(t.x - t.width / 2 - 14, t.y - t.height - 6, t.width + 28, t.height + 12, 10);
  }

  hideSpotLabel() {
    this.spotLabel?.setVisible(false);
    this.spotPlate?.clear();
  }

  useSpot(spot) {
    // Postava s více možnostmi (úkol, obchod, léčení, rozhovor): nabídka, co chce hráč spustit.
    // Cíl „zajdi za…“ (quest.visit) je v nabídce první; bez další nabídky přibude Promluvit.
    const visits = this.visitOptions(spot);
    let options = this.talkOptions(spot);
    if (visits.length) options = [...visits, ...(options ?? [{ label: 'Promluvit', run: () => this.runSpotAction(spot) }])];
    if (options && options.length > 1) {
      this.showTalkMenu(spot.label, options);
      return;
    }
    this.runSpotAction(spot);
  }

  // Úkoly s cílem „zajdi za postavou“ (quest.visit) u této postavy: rozhovor splní cíl.
  visitQuests(npc) {
    return Object.values(QUESTS).filter((q) => q.visit?.building === this.interiorId && q.visit.npc === npc
      && getQuestStatus(this.state, q.id) === QUEST_STATUS.active);
  }

  visitOptions(spot) {
    return this.visitQuests(spot.label).map((quest) => ({
      label: tr('Úkol: {title}', { title: tr(quest.title) }), highlight: true, mark: { char: '?', color: QUEST_MARK_BLUE },
      run: () => {
        markQuestObjective(this.state, quest.id);
        // completeOnVisit: úkol se odevzdá rovnou tady (příběh pokračuje u této postavy / na místě).
        if (quest.completeOnVisit) {
          const trackedBefore = this.state.trackedQuest;
          completeQuest(this.state, quest.id);
          const tail = [tr('Úkol dokončen: {title}. Odměna: {reward}', { title: tr(quest.title), reward: tr(quest.reward) })];
          const next = this.state.trackedQuest;
          if (next && next !== trackedBefore && QUESTS[next]) tail.push(tr('Nový úkol: {title} – {brief}', { title: tr(QUESTS[next].title), brief: tr(QUESTS[next].brief) }));
          SaveSystem.save(this.state);
          this.refreshQuestMarker();
          const speaker = quest.visit.speaker ?? spot.label;
          // visit.comic: po replikách komiksová cutscéna (vzpomínka), pak visit.afterComic a odměna.
          if (quest.visit.comic) {
            this.afterDialog = () => playComic(this, quest.visit.comic, () => this.showDialog(speaker, [...(quest.visit.afterComic ?? []), ...tail]));
            this.showDialog(speaker, quest.visit.lines);
            return;
          }
          this.showDialog(speaker, [...quest.visit.lines, ...tail]);
          return;
        }
        SaveSystem.save(this.state);
        this.refreshQuestMarker();
        this.showDialog(spot.label, [...quest.visit.lines, tr('Cíl splněn: {title}. {next}', { title: tr(quest.title), next: tr(quest.returnTo) })]);
      }
    }));
  }

  // Běžné repliky postavy. afterQuestLines: po odevzdání některého z jejích úkolů mluví podle
  // posledního hotového (dialog.done) místo úvodní prosby.
  spotLines(spot) {
    if (spot.afterQuestLines) {
      const done = [...(spot.quests ?? [])].reverse().map((id) => QUESTS[id])
        .find((q) => q && getQuestStatus(this.state, q.id) === QUEST_STATUS.done && q.dialog?.done?.length);
      if (done) return done.dialog.done;
    }
    return spot.lines ?? ['…'];
  }

  runSpotAction(spot) {
    switch (spot.action) {
      case 'mayor': this.talkToMayor(); break;
      case 'ownShop': this.launchOver('OwnShop', { shopId: this.interiorId, tab: spot.tab, animateIn: true }); break;
      case 'healer': this.talkToHealer(); break;
      case 'villageHealer': this.villageHeal(spot); break;
      case 'innRoom': this.rentRoom(); break;
      case 'fisher': this.talkToFisher(); break;
      case 'fishingShop': this.openFishingShop(); break;
      case 'miner': this.talkToMiner(); break;
      case 'herbalist': this.talkToHerbalist(); break;
      case 'herbalistShop': this.openHerbalistShop(); break;
      case 'kitchen': this.openCooking(spot.station); break;
      case 'forge': this.openCooking(spot.station, 'Smithing', 'Výheň (dočasně umí vše)'); break;
      case 'alchemy': this.openCooking(spot.station, 'Alchemy', 'Alchymistický stůl (dočasně umí vše)'); break;
      case 'craft': this.openCooking(spot.station, 'Crafting', spot.label.replace(' – koželužský stůl', '')); break;
      case 'card': this.openCard(spot.card, undefined, spot.storageAccess); break;
      case 'board': this.showBoard(); break;
      case 'mage': this.talkToMage(spot); break;
      case 'questGiver': this.talkQuestGiver(spot); break;
      case 'bard': this.talkToBard(spot); break;
      case 'hunter': this.talkToHunter(spot); break;
      default:
        // Obchodník: po rozhovoru se otevře jeho obchod (data/merchants.js).
        if (spot.shop) this.afterDialog = () => this.openMerchantShop(spot.shop);
        this.showDialog(spot.label, this.spotLines(spot));
        break;
    }
    // Značky „!“ / „?“ hned podle nového stavu úkolu (přijetí, splnění cíle, odevzdání).
    this.refreshQuestMarker();
  }

  // Nástěnka: nedokončené úkoly oblasti v kartě Úkoly (rozklikávací seznam, Sledovat).
  showBoard() {
    this.openCardWith('Quests', { board: this.state.region || 'Greenvale' });
  }

  // Úvodní úkol Krotitelova zkouška (tutoriál souboje): Mág dá Soul Crystal a pošle hráče
  // na louku k Air Elementalovi; po ochočení se hráč objeví zpět v Hvězdárně.
  talkMageIntro() {
    const speaker = 'Mág';
    const name = this.state.playerName ?? 'Arion';
    const status = getQuestStatus(this.state, INTRO_QUEST);
    if (status === QUEST_STATUS.notStarted) {
      // Úvodní úkol se přijme sám (bez okna Přijmout / Odmítnout) – stejně jako druhý úkol
      // Za léčitelkou. Na výběr má hráč až od třetího úkolu.
      acceptQuest(this.state, INTRO_QUEST);
      addItem(this.state, 'basic_crystal', 1);
      this.state.flags.introPending = false;
      SaveSystem.save(this.state);
      this.refreshQuestMarker();
      // Nejdřív hráč pojmenuje svého Dire Wolfa (stejné okno a pravidla jména jako při ochočení).
      const wolf = (this.state.party ?? []).find((m) => m?.speciesId === 'dire_wolf');
      const rest = () => this.mageIntroLines(speaker, wolf);
      if (!wolf) { rest(); return; }
      this.afterDialog = () => askName(this, {
        title: 'Pojmenuj svého vlka',
        current: wolf.name !== 'Dire Wolf' ? wolf.name : '',
        fallback: 'Dire Wolf',
        fallbackLabel: 'Jméno druhu',
        depth: 9000,
        onDone: (chosen) => {
          if (chosen) wolf.name = chosen;
          SaveSystem.save(this.state);
          this.ignoreKeysUntil = performance.now() + 250;
          rest();
        }
      });
      this.showDialog(speaker, [
        tr('Vítej ve Hvězdárně, {name}. Vítův učeň, lovec z lesů, a jeho věrný Dire Wolf – co mi neseš?', { name }),
        'Jak se tvůj vlk jmenuje?'
      ]);
      return;
    }
    if (status === QUEST_STATUS.active) {
      // Krystal pro jistotu doplnit, aby se úkol nedal zablokovat.
      if (getItemCount(this.state, 'basic_crystal') <= 0) addItem(this.state, 'basic_crystal', 1);
      SaveSystem.save(this.state);
      this.showDialog(speaker, ['Air Elemental čeká na louce za Loveckou chatou. Vlk ho zasáhne, ty vyzkoušej kouzlo a pak ho ochoč Soul Crystalem.']);
      return;
    }
    this.mageIntroDone(speaker);
  }

  // Zbytek úvodního rozhovoru s Mágem (po pojmenování vlka).
  mageIntroLines(speaker, wolf) {
    this.afterDialog = () => this.afterQuestAccepted(INTRO_QUEST);
    this.showDialog(speaker, [
      ...(wolf && wolf.name !== 'Dire Wolf' ? [tr('{wolf} – dobré jméno pro věrného společníka.', { wolf: wolf.name })] : []),
      // Hrdina přinesl střep, který našel při lovu v lese. Mág takový střep už viděl – u babičky
      // hrdiny, kterou kdysi zabil (dokument Příběh). Emoce kurzívou naznačují jeho skrytý záměr.
      'Ukaž mi, co jsi našel v lese…',
      { emote: 'Mág vezme střep do dlaně a dlouho mlčí. Prsty se mu lehce chvějí.' },
      'Odkud ho máš? Z lesa, říkáš…',
      { emote: 'Na okamžik mu ztvrdne tvář. Pak se rychle usměje.', text: 'Ne, to nic. Takový jsem už jednou viděl. Dávno. Myslel jsem, že žádný nezbyl.' },
      'Zkusíme, jestli tě poslechne. Jestli ano, dokážeš s ním ochočit i divokou bytost. Jeho sílu vložíme do Soul Crystalu – tady jeden máš.',
      'Ale pozor – střep ztrácí sílu. Když dojde na nulu, nezničí se, jen ho budeš muset znovu nabít podobnou magií. Ta se vytváří z krystalových střepů – zbytků magie, která se kdysi rozlila do světa.',
      'Cítím v tobě i jiskru magie – vítr tě poslouchá. Kouzla Vzduchu najdeš v souboji pod tlačítkem Kouzla.',
      'Na louce za Loveckou chatou krouží Air Elemental. Vlk ho musí zasáhnout, ty vyzkoušíš kouzlo a oslabený ti pak uvěří – ochočíš ho. V souboji tě povedu krok za krokem.',
      'Mezitím musím nahlédnout do spisů. Něco si potřebuju ověřit.',
      tr('Nový úkol: {title}.', { title: tr(QUESTS[INTRO_QUEST].title) })
    ]);
  }

  // Úvodní úkol splněný (Air Elemental ochočený): odměna a další úkol.
  mageIntroDone(speaker) {
    completeQuest(this.state, INTRO_QUEST); // zadá i další úkol Za léčitelkou (assignFollowUpQuests)
    SaveSystem.save(this.state);
    this.showDialog(speaker, [
      'Vítej zpátky – přenesl jsem tě sem, sotva krystal zazářil. Air Elemental je teď tvůj společník.',
      'Takže tě opravdu poslouchá… Zazářil zlatě, viď?',
      { emote: 'Mág na vteřinu vypadá zděšeně.', text: '…Ne, nic. Starý muž vidí duchy minulosti.' },
      'Víš, existuje staré proroctví. Než se temný drak znovu zrodí, objeví se člověk, který vyrovná síly světla. Bard v hostinci ho zpívá jako pohádku.',
      { emote: 'Mág se usměje.', text: 'Možná jsi to právě ty.' },
      'Dej mi trochu času – potřebuju si ověřit pár věcí. Ty zatím pomoz lidem ve vesnici. A o střepu nikomu neříkej – pro tvoje dobro.',
      'Monstra v partě uvidíš v kartě Party (P). Po souboji jsou ale unavená – zajdi za Liorou do Domu léčitelky u náměstí, vyléčí je.',
      'Ve vesnici tě čekají lidé s prací: Alchymista, Učednice v kovárně a Bylinkářka. Starosta Edric na radnici má vážnější úkol – ale až si získáš důvěru vesnice.',
      'Za odvahu ti dávám pět Soul Crystalů – ať můžeš krotit dál.',
      tr('Úkol dokončen: Krotitelova zkouška. Odměna: {reward}', { reward: tr(QUESTS[INTRO_QUEST].reward) }),
      tr('Nový úkol: {title} – cestu ukazují modré tečky.', { title: tr(QUESTS[HEALER_QUEST].title) })
    ]);
    this.refreshQuestMarker();
  }

  // Mág v Hvězdárně: úvodní úkol, pak už jen rozhovor. (Úkol Píseň větrů je zrušený.)
  talkToMage(spot) {
    if (this.state.flags?.mageKilled) { this.showDialog('Hvězdárna', MAGE_GONE_LINES); return; }
    if (getQuestStatus(this.state, INTRO_QUEST) !== QUEST_STATUS.done) {
      this.talkMageIntro();
      return;
    }
    // Starší uložené hry (úvodní úkol hotový dřív): úkol Za léčitelkou se zadá teď.
    const added = assignFollowUpQuests(this.state);
    if (added.length) {
      SaveSystem.save(this.state);
      this.refreshQuestMarker();
      this.showDialog('Mág', [...(spot.lines ?? []), ...added.map((q) => tr('Nový úkol: {title} – {brief}', { title: tr(q.title), brief: tr(q.brief) }))]);
      return;
    }
    this.showDialog('Mág', spot.lines ?? ['…']);
  }

  // Léčitel ve vesnici (Stonehelm, Sandwraith, Frostlands, Azure): vyléčí partu zdarma.
  villageHeal(spot) {
    restoreParty(this.state);
    SaveSystem.save(this.state);
    this.showDialog(spot.label, [
      'Obnovila jsem ti manu. Tvoji společníci v partě i v úschovně jsou zase v pořádku.',
      'Monstra mezi partou a úschovnou můžeš přesouvat i tady u mě.'
    ]);
  }

  // Liora: léčí zdarma; úkol Za léčitelkou se splní rozhovorem, pak nabídne Léčivé byliny.
  talkToHealer() {
    const lines = this.healAtInn(false);
    let offer = false;
    if (getQuestStatus(this.state, HEALER_QUEST) === QUEST_STATUS.active) {
      markQuestObjective(this.state, HEALER_QUEST);
      completeQuest(this.state, HEALER_QUEST);
      lines.push(tr('Úkol dokončen: {title}.', { title: tr(QUESTS[HEALER_QUEST].title) }));
    }
    const herbs = getQuestStatus(this.state, HEALER_HERBS_QUEST);
    if (getQuestStatus(this.state, HEALER_QUEST) === QUEST_STATUS.done && herbs === QUEST_STATUS.notStarted) {
      lines.push('Mám ale prosbu: docházejí mi léčivé byliny na obvazy. Bylinkářka je prodává – přines mi tři.');
      offer = true;
    } else if (herbs === QUEST_STATUS.active) {
      lines.push(tr('Pořád čekám na léčivé byliny. Teď: {step}', { step: questStep(this.state, HEALER_HERBS_QUEST) }));
    } else if (herbs === QUEST_STATUS.ready) {
      completeQuest(this.state, HEALER_HERBS_QUEST);
      lines.push('Krásné, voňavé byliny – přesně tyhle. Děkuju, tady máš za pomoc.', INN_TIP, tr('Úkol dokončen: {title}. Odměna: {reward}', { title: tr(QUESTS[HEALER_HERBS_QUEST].title), reward: tr(QUESTS[HEALER_HERBS_QUEST].reward) }));
    }
    SaveSystem.save(this.state);
    this.refreshQuestMarker();
    if (offer) this.afterDialog = () => this.showQuestOffer(HEALER_HERBS_QUEST);
    this.showDialog('Liora, léčitelka', lines);
  }

  // Zadavatel úvodního úkolu (Alchymista, Učednice): nabídka → připomínka → odměna.
  // Po přijetí úkolu: když hráč už má vše splněné, hned nabídka postavy s Odevzdat úkol;
  // jinak zpět do světa (hláška o novém úkolu ukáže svět).
  afterQuestAccepted(questId) {
    const quest = QUESTS[questId];
    if (getQuestStatus(this.state, questId) === QUEST_STATUS.ready) {
      const giver = (this.interior?.spots ?? []).find((spot) => spot.quest === questId || spot.quests?.includes(questId)
        || spot.questMarker?.quest === questId || spot.questMarker?.alt === questId);
      if (giver) {
        this.useSpot(giver); // hned, bez mezery (jinak by mezi okny problikl interiér)
        return;
      }
    }
    // Po přijetí hráč zůstane v interiéru (ven odejde sám). Hláška ukáže další krok – je-li tady
    // (např. výroba na stole v této budově), pracoviště má modrý „?“, jinak venku vedou modré tečky.
    const step = getQuestStatus(this.state, questId) === QUEST_STATUS.active ? currentQuestStep(this.state, questId) : null;
    const here = step?.target?.type === 'building' && step.target.id === this.interiorId;
    this.refreshQuestMarker();
    const text = here && step?.text
      ? tr('Nový úkol: {title} – {brief}', { title: tr(quest.title), brief: tr(step.text) })
      : tr('Nový úkol: {title} – cestu ukazují modré tečky.', { title: tr(quest.title) });
    uiToast(this, text, { y: GAME_HEIGHT - 150, depth: 6100 });
  }

  talkQuestGiver(spot, questId = spot.quest) {
    const quest = QUESTS[questId];
    const status = getQuestStatus(this.state, questId);
    let lines;
    if (status === QUEST_STATUS.notStarted) {
      // Nabídka → okno úkolu (Přijmout / Odmítnout); věta „Nový úkol: …“ až v okně.
      lines = quest.dialog.offer.filter((line) => typeof line !== 'string' || !line.startsWith('Nový úkol'));
      this.afterDialog = () => this.showQuestOffer(questId);
    } else if (status === QUEST_STATUS.active) {
      lines = [...quest.dialog.active, tr('Teď: {step}', { step: questStep(this.state, questId) })];
    } else if (status === QUEST_STATUS.ready) {
      const trackedBefore = this.state.trackedQuest;
      completeQuest(this.state, questId);
      lines = [...quest.dialog.ready, tr('Úkol dokončen: {title}. Odměna: {reward}', { title: tr(quest.title), reward: tr(quest.reward) })];
      // Úkol, který se po odevzdání zadal sám (např. Tábor ve Verdant Forest po Mágově vyprávění).
      const next = this.state.trackedQuest;
      if (next && next !== trackedBefore && QUESTS[next]) lines.push(tr('Nový úkol: {title} – {brief}', { title: tr(QUESTS[next].title), brief: tr(QUESTS[next].brief) }));
      // Po Mágově varování o temné magii: okno o karmě, které hráč musí potvrdit (ui/karmaNotice.js).
      if (karmaNoticeDue(this.state)) this.afterDialog = () => showKarmaNotice(this, () => SaveSystem.save(this.state));
      // Příběhové rozhodnutí po odevzdání (Mágovo přiznání – ui/storyChoice.js); zabití Mága = komiks.
      if (quest.readyChoice) this.afterDialog = () => showStoryChoice(this, quest.readyChoice, (option) => {
        SaveSystem.save(this.state);
        this.refreshQuestMarker();
        if (option?.flag === 'mageKilled') this.swapRoomImage(IMAGES.observatoryEmpty);
        if (option?.comic) playComic(this, option.comic, () => this.input.keyboard?.resetKeys?.());
      });
    } else {
      lines = spot.lines ?? quest.dialog.done;
    }
    SaveSystem.save(this.state);
    this.refreshQuestMarker();
    // quest.readyComic: po odevzdání nejdřív komiks (prvních skip replik je v jeho bublinách), pak zbytek.
    if (status === QUEST_STATUS.ready && quest.readyComic) {
      const { id, skip = 0 } = quest.readyComic;
      playComic(this, id, () => this.showDialog(spot.label, lines.slice(skip)));
      return;
    }
    this.showDialog(spot.label, lines);
  }

  // Lovec: nejdřív První lov (lovecká zkouška), po jeho odevzdání denní lovecké úkoly.
  talkToHunter(spot) {
    const status = getQuestStatus(this.state, spot.quest);
    if (status !== QUEST_STATUS.done) {
      const blocking = questsBlocking(this.state, spot.quest);
      if (status === QUEST_STATUS.notStarted && blocking.length) {
        this.showDialog(spot.label, ['Lovecké úkoly dávám jen krotitelům, kteří se v Greenvale trochu rozkoukali.',
          tr('Nejdřív dokonči úkol {title}, pak se vrať.', { title: tr(blocking[0].title) })]);
        return;
      }
      this.talkQuestGiver(spot);
      return;
    }
    this.showDialog(spot.label, hunterTalk(this.state));
    SaveSystem.save(this.state);
    this.refreshQuestMarker();
  }

  talkToBard(spot) {
    this.showDialog('Bard', spot.lines ?? ['…']);
  }

  // ------------------------------------------------------------------ postavy

  // Úkol Orčí hrozba (dřív Jeskynní sliz): starosta ho svěří až po základních úkolech
  // (QUESTS.requires), odměnou je cesta do Verdant Forest (talenty odemkne 4. úroveň hrdiny).
  // Starosta: nejdřív úkoly, potom nabídka domů na prodej (Diplomacie).
  talkToMayor() {
    this.talkToMayorQuest();
    if (this.dialogLines && !this.afterDialog && this.propertyOffer()) this.afterDialog = () => this.offerProperty();
  }

  // Nemovitost, o které má starosta mluvit: nekoupená. Pod Diplomacií 10 se o ní zmíní jen jednou.
  propertyOffer(seller = 'Starosta Edric') {
    const prop = Object.values(PROPERTIES).find((p) => p.seller === seller && !getShop(this.state, p.id)
      && (!p.requiresQuest || getQuestStatus(this.state, p.requiresQuest) === QUEST_STATUS.done));
    if (!prop) return null;
    const needed = propertyLevel(prop);
    if (diplomacyLevel(this.state) < needed && this.state.flags?.[`propertyHint_${prop.id}`]) return null;
    return prop;
  }

  offerProperty(speaker = 'Starosta Edric') {
    const prop = this.propertyOffer(speaker);
    if (!prop) return;
    const type = PROPERTY_TYPES[prop.type];
    const needed = propertyLevel(prop);
    if (diplomacyLevel(this.state) < needed) {
      this.state.flags ??= {};
      this.state.flags[`propertyHint_${prop.id}`] = true;
      this.showDialog(speaker, [
        tr('Ještě něco: {name} je na prodej. Mohl by v něm být pěkný obchod.', { name: tr(prop.name).toLowerCase() }),
        tr('Prodám ho ale jen zkušenému obchodníkovi. Vrať se, až budeš mít Diplomacii {level} (teď máš {now}).', { level: needed, now: diplomacyLevel(this.state) }),
        'Diplomacii zvedneš obchodem, splněnými úkoly a rozhovory s lidmi.'
      ]);
      return;
    }
    const check = canBuyProperty(this.state, prop.id);
    this.showChoice(`${tr(prop.name)} – ${tr(type.name)}`, [
      tr('{slots} prodejních slotů · zhruba {customers} zákazníků za herní den · provoz {cost} / den', { slots: type.slots, customers: type.customers, cost: goldText(type.dailyCost) }),
      ...(prop.extraSlot ? [tr('Nepočítá se do limitu provozoven podle Diplomacie.')] : []),
      `${tr('Cena: {price}', { price: goldText(prop.price) })}${check.ok ? '' : `\n${tr(check.reason)}`}`
    ].join('\n'), [
      { label: 'Koupit dům', disabled: !check.ok, onClick: () => withSpend(this, prop.price, { title: tr('Koupit dům: {name}', { name: tr(prop.name) }), lines: [tr('{type} · provoz {cost} / den', { type: tr(type.name), cost: goldText(type.dailyCost) })] }, () => this.purchaseProperty(prop, speaker)) },
      { label: 'Teď ne', onClick: () => {} }
    ]);
  }

  purchaseProperty(prop, speaker = 'Starosta Edric') {
    const result = buyProperty(this.state, prop.id);
    SaveSystem.save(this.state);
    if (!result.ok) {
      this.showDialog(speaker, [result.reason]);
      return;
    }
    // Prodávající bydlí uvnitř (Marta): předá klíče, odjede a místnost se změní v obchod.
    if (prop.shopInterior && prop.id === this.interiorId) {
      this.afterDialog = () => this.scene.restart({ state: this.state, interiorId: this.interiorId, fromWorld: this.fromWorld });
      this.showDialog(speaker, [
        tr('Tady máš klíče. {name} je od teď tvůj.', { name: tr(prop.name) }),
        'Ať se ti tu daří. Já už mám sbaleno – sbohem.',
        'Uvnitř teď najdeš prodejní pult, sklad a účetní knihu. Zákazníci chodí, i když nejsi uvnitř – jen dokud hraješ.'
      ]);
      return;
    }
    this.showDialog(speaker, [
      tr('Výborně! {name} je od teď tvůj. Tady máš klíče.', { name: tr(prop.name) }),
      'Vstup má teď fialový kruh. Uvnitř najdeš prodejní pult, sklad a účetní knihu.',
      'Zboží dej do skladu, vyber, co se má prodávat, a nastav ceny. Zákazníci chodí, i když nejsi uvnitř – jen dokud hraješ.'
    ]);
  }

  // Volba se dvěma a více tlačítky (např. koupě domu). Tlačítka mají výšku 58 a písmo 22.
  showChoice(title, text, options) {
    this.closeChoice();
    const w = 980;
    const h = 330;
    const x = GAME_WIDTH / 2 - w / 2;
    const y = GAME_HEIGHT / 2 - h / 2;
    const objects = [];
    const blocker = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.45).setOrigin(0).setDepth(6000).setInteractive();
    objects.push(blocker);
    const panel = nineImage(this, 'nu-panel', x, y, w, h, 0.75);
    if (panel) objects.push(panel.setDepth(6001));
    objects.push(cardText(this, x + 40, y + 30, title, { size: 30, bold: true, color: '#ffe7ae' }).setDepth(6002));
    objects.push(cardText(this, x + 40, y + 86, text, { size: 22, color: '#fff2d1', wrap: w - 80, lineSpacing: 6 }).setDepth(6002));
    const bw = 260;
    options.forEach((opt, i) => {
      const bx = x + w - 40 - (options.length - i) * (bw + 20) + 20;
      const btn = cardButton(this, null, bx, y + h - 92, bw, 58, opt.label, () => {
        this.closeChoice();
        opt.onClick();
      }, { size: 22, disabled: opt.disabled, danger: i === options.length - 1 && options.length > 1 });
      for (const o of btn.objects) { o.setDepth?.(6003); objects.push(o); }
    });
    this.choiceObjects = objects;
  }

  closeChoice() {
    if (this.choiceObjects) this.calmUntil = this.time.now + 250;
    for (const o of this.choiceObjects ?? []) o.destroy();
    this.choiceObjects = null;
    this.choiceKeys = null;
  }

  // Nabídka úkolu po rozhovoru se zadavatelem: tabulka (Zadavatel, Náplň, Kroky, Odměna)
  // a tlačítka Přijmout (Enter) / Odmítnout (Esc). Odmítnutý úkol jde přijmout později –
  // u zadavatele zůstává „!“. onAccept = co se má stát po přijetí (dárky, příznaky…),
  // onDone = po přijetí i odmítnutí (např. otevření obchodu Bylinkářky).
  showQuestOffer(questId, { onAccept, onDone } = {}) {
    const quest = QUESTS[questId];
    this.closeChoice();
    const w = 1060;
    const x = GAME_WIDTH / 2 - w / 2;
    const objects = [];
    const label = (text, ty) => cardText(this, x + 44, ty, text, { size: 20, bold: true, color: '#c9b98f' });
    const value = (text, ty, opts = {}) => cardText(this, x + 250, ty, text, { size: 22, color: '#fff2d1', wrap: w - 300, lineSpacing: 4, ...opts });
    const rows = [
      ['Zadavatel', quest.giver],
      ['Náplň', quest.brief ?? quest.description],
      ...(quest.steps?.length ? [['Kroky', quest.steps.map((s, i) => `${i + 1}. ${tr(s.text)}`).join('\n')]] : []),
      ...(quest.goals?.length > 1 ? [['Kroky', quest.goals.map((g, i) => `${i + 1}. ${goalText(g, quest)}.`).join('\n')]] : []),
      // Jediný cíl se vzácným monstrem: upozornění už v nabídce úkolu.
      ...(quest.goals?.length === 1 && goalText(quest.goals[0], quest) !== tr(quest.goals[0].text) ? [['Pozor', goalText(quest.goals[0], quest)]] : []),
      ['Odměna', quest.reward]
    ];
    // Výška podle obsahu: texty se nejdřív změří, pak se postaví panel.
    const measured = rows.map(([k, v]) => ({ k, v: value(v, 0, k === 'Náplň' ? { bold: true, color: '#ffe7ae' } : k === 'Kroky' ? { size: 19, color: '#dbe6f3' } : {}) }));
    const bodyH = measured.reduce((sum, r) => sum + Math.max(30, r.v.height) + 18, 0);
    const h = 120 + bodyH + 100;
    const y = GAME_HEIGHT / 2 - h / 2;
    objects.push(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.5).setOrigin(0).setDepth(6000).setInteractive());
    const panel = nineImage(this, 'nu-panel', x, y, w, h, 0.75);
    if (panel) objects.push(panel.setDepth(6001));
    else {
      const g = this.add.graphics().setDepth(6001);
      g.fillStyle(0x0d1d33, 0.98).fillRoundedRect(x, y, w, h, 18).lineStyle(4, 0xd6a23a, 1).strokeRoundedRect(x, y, w, h, 18);
      objects.push(g);
    }
    objects.push(cardText(this, x + 44, y + 30, tr('Nový úkol: {title}', { title: tr(quest.title) }), { size: 32, bold: true, color: '#ffe7ae' }).setDepth(6002));
    let ty = y + 96;
    const lines = this.add.graphics().setDepth(6002);
    objects.push(lines);
    measured.forEach(({ k, v }, i) => {
      if (i) lines.lineStyle(1, 0xd6a23a, 0.35).lineBetween(x + 40, ty - 9, x + w - 40, ty - 9);
      objects.push(label(k, ty + 2).setDepth(6002), v.setPosition(x + 250, ty).setDepth(6002));
      ty += Math.max(30, v.height) + 18;
    });
    const accept = () => {
      this.closeChoice();
      acceptQuest(this.state, questId);
      onAccept?.();
      SaveSystem.save(this.state);
      this.refreshQuestMarker();
      this.afterQuestAccepted(questId);
    };
    const decline = () => {
      this.closeChoice();
      uiToast(this, tr('Úkol {title} můžeš přijmout později – {giver}.', { title: tr(quest.title), giver: tr(quest.giver) }), { y: GAME_HEIGHT - 150, depth: 6100 });
      onDone?.();
    };
    const bw = 300;
    [['Přijmout (Enter)', accept, false], ['Odmítnout (Esc)', decline, true]].forEach(([text, fn, danger], i) => {
      const btn = cardButton(this, null, x + w / 2 - bw - 12 + i * (bw + 24), y + h - 92, bw, 60, text, fn, { size: 22, danger });
      for (const o of btn.objects) { o.setDepth?.(6003); objects.push(o); }
    });
    this.choiceObjects = objects;
    this.choiceKeys = { Enter: accept, Escape: decline };
  }

  talkToMayorQuest() {
    const name = this.state.playerName ?? 'Arion';
    const speaker = 'Starosta Edric';
    const status = getQuestStatus(this.state, CAVE_QUEST);

    // Hráč přišel od zavřené brány do Verdant Forest (WorldScene): starosta vysvětlí povolení (jednou).
    const flags = (this.state.flags ??= {});
    if (flags.verdantGateClosedSeen && !flags.greenvaleCaveBossDefeated) {
      flags.verdantGateClosedSeen = false;
      SaveSystem.save(this.state);
      const intro = [
        tr('Přicházíš od brány do Verdant Forest, {name}? Ano, cestu do lesa jsem uzavřel já.', { name }),
        'V jeskyni za vesnicí se usadil orčí válečník a přepadá každého, kdo jde k lesu. Dokud tam je, povolení nikomu nevydám.'
      ];
      if (status === QUEST_STATUS.notStarted && !isQuestAvailable(this.state, CAVE_QUEST)) {
        const left = questsBlocking(this.state, CAVE_QUEST).map((q) => `${tr(q.title)} (${tr(q.giver)})`).join(', ');
        this.showDialog(speaker, [...intro,
          'Povolení dostane jen ten, komu vesnice věří. Pomoz nejdřív lidem, kteří tě potřebují, a pak se vrať.',
          tr('Ještě nedokončené: {left}.', { left })
        ]);
        return;
      }
      if (status === QUEST_STATUS.notStarted) {
        this.afterDialog = () => this.showQuestOffer(CAVE_QUEST);
        this.showDialog(speaker, [...intro,
          'Vesnici jsi už dokázal, že ti můžeme věřit. Poraz orčího válečníka a povolení do Verdant Forest je tvoje.',
          'Pozor: s takovým soupeřem se nedá vyjednávat (bez simulace) a ochočit ho nepůjde. K jeskyni přijď k vchodu a stiskni E.'
        ]);
        return;
      }
      this.showDialog(speaker, [...intro,
        'Úkol už máš: poraz orčího válečníka v jeskyni v útesu u Jižních plání (k vchodu a E). Pak se vrať pro povolení.'
      ]);
      return;
    }

    if (status === QUEST_STATUS.notStarted && !isQuestAvailable(this.state, CAVE_QUEST)) {
      const left = questsBlocking(this.state, CAVE_QUEST).map((q) => `${tr(q.title)} (${tr(q.giver)})`).join(', ');
      this.showDialog(speaker, [
        tr('Vítej na radnici, {name}. Ty jsi vyrůstal u starého Víta na kraji vesnice, že? Vít se s nikým moc nebavil, tak tě tu skoro nikdo nezná. Ale teď se o tobě v Greenvale mluví.', { name }),
        'Mám pro tebe vážnou práci, ale nejdřív ukaž, že ti vesnice může věřit. Pomoz lidem, kteří tě potřebují.',
        tr('Ještě nedokončené: {left}.', { left })
      ]);
      return;
    }

    if (status === QUEST_STATUS.notStarted) {
      this.afterDialog = () => this.showQuestOffer(CAVE_QUEST);
      this.showDialog(speaker, [
        tr('{name}, celá vesnice o tobě mluví dobře. Teď tě potřebuju já.', { name }),
        'V jeskyni za vesnicí se usadil orčí válečník. Přepadá pocestné a lovce, co jdou k lesu.',
        'Poraz ho a vrať se za mnou.',
        'Pozor: s takovým soupeřem se nedá vyjednávat (bez simulace) a ochočit ho nepůjde. K jeskyni přijď k vchodu a stiskni E.'
      ]);
      return;
    }

    if (status === QUEST_STATUS.ready) {
      completeQuest(this.state, CAVE_QUEST);
      SaveSystem.save(this.state);
      this.showDialog(speaker, [
        'Orčí válečník je poražen? Greenvale ti dluží díky.',
        'Říkáš, že než zemřel, mluvil o nějakém Pánovi a o světle? A že si pro tebe někdo přijde? To se mi vůbec nelíbí.',
        'Takovým věcem rozumí jen Mág. Zajdi za ním do Hvězdárny – hned. Dokud s ním nepromluvíš, z Greenvale tě nepustím.',
        tr('Úkol dokončen: Orčí hrozba. Odměna: {reward}', { reward: tr(QUESTS[CAVE_QUEST].reward) }),
        tr('Nový úkol: {title} – {brief}', { title: tr(QUESTS.greenvale_mage_history.title), brief: tr(QUESTS.greenvale_mage_history.brief) })
      ]);
      this.refreshQuestMarker();
      return;
    }

    if (status === QUEST_STATUS.done) {
      this.showDialog(speaker, [
        getQuestStatus(this.state, 'greenvale_mage_history') === QUEST_STATUS.done
          ? 'Greenvale je díky tobě v bezpečí. Cesta do Verdant Forest je volná.'
          : 'Byl jsi už u Mága? Dokud s ním nepromluvíš, z Greenvale tě nepustím.'
      ]);
      return;
    }

    this.showDialog(speaker, [
      'Orčí válečník pořád řádí. Jeskyně je v útesu u Jižních plání – přijď k vchodu a stiskni E.',
      'Než vyrazíš, ať tě Liora v domě léčitelky dá do pořádku.'
    ]);
  }

  // „!“ = nový úkol, „?“ = splněno, vrať se. Jen u starosty.
  refreshQuestMarker() {
    // Každá potřebná výroba označí jen první vhodné pracoviště v místnosti.
    const needs = questCraftNeeds(this.state);
    const used = new Set();
    for (const { marker, quest, role, alt, altRole, more, station, extra, npc, hunt } of this.questMarkers ?? []) {
      if (station) {
        const need = needs.find((n, i) => !used.has(i) && n.prof === station.prof
          && (n.prof === 'crafting' ? n.station === station.rank : station.rank >= n.station));
        if (need) used.add(needs.indexOf(need));
        marker.setText(need ? '?' : '').setColor(QUEST_MARK_BLUE);
        continue;
      }
      // alt = další úkol téže postavy (Liora: Za léčitelkou, pak Léčivé byliny) – až po dokončení
      // prvního; altRole = role postavy u druhého úkolu (výchozí stejná).
      const altMark = alt && getQuestStatus(this.state, quest) === QUEST_STATUS.done ? questMark(this.state, alt, altRole ?? role, this.interiorId) : null;
      // more = další úkoly téže postavy (Mág): první, který má značku.
      const moreMark = (more ?? []).map((id) => questMark(this.state, id, 'giver', this.interiorId)).find(Boolean) ?? null;
      // extra = úkoly postavy ze spot.quests; visit = cíl „zajdi za…“ u této postavy (modrý „?“).
      const extraMark = (extra ?? []).map((id) => questMark(this.state, id, 'giver', this.interiorId)).find(Boolean) ?? null;
      const visitMark = npc && this.visitQuests(npc).length ? { char: '?', color: QUEST_MARK_BLUE } : null;
      // Lovec: po Prvním lovu značka denního loveckého úkolu (HuntingSystem.huntMark).
      const huntChar = hunt && getQuestStatus(this.state, quest) === QUEST_STATUS.done ? huntMark(this.state) : null;
      const dailyMark = huntChar ? { char: huntChar, color: QUEST_MARK_GOLD } : null;
      const mark = (quest ? questMark(this.state, quest, role, this.interiorId) : null) ?? dailyMark ?? altMark ?? moreMark ?? extraMark ?? visitMark;
      marker.setText(mark?.char ?? '').setColor(mark?.color ?? '#ffd23a');
    }
  }

  // Výčepní v hostinci: pokoj na noc za zlato – stejné léčení jako u Liory
  // a navíc snídaně: účinek Masového vývaru se zeleninou (regenerace po soubojích).
  // Nabídka výčepní podle denní doby: přenocování (večer a v noci) nebo odpočinek (přes den).
  innOffer() {
    return isSleepTime(this.state)
      ? { sleep: true, price: ROOM_PRICE, label: tr('Výčepní – pokoj na noc se snídaní ({price})', { price: goldText(ROOM_PRICE) }), verb: 'přenocovat' }
      : { sleep: false, price: REST_PRICE, label: tr('Výčepní – odpočinek ({price}, s jídlem {meal})', { price: goldText(REST_PRICE), meal: goldText(REST_PRICE + REST_MEAL_PRICE) }), verb: 'odpočinout si' };
  }

  rentRoom(withMeal = false) {
    const gold = Math.max(0, Math.floor(Number(this.state.gold) || 0));
    const base = this.innOffer();
    const eat = withMeal && !base.sleep;
    const offer = eat ? { ...base, price: base.price + REST_MEAL_PRICE } : base;
    const meal = COOKING_BY_ID[ROOM_MEAL];
    const mealEffect = tr('po každém z příštích {battles} soubojů +{regen} HP monstrům v partě', { battles: meal.effect.battles, regen: meal.effect.regen });
    const mealInfo = tr('K pokoji na noc ráno dostaneš {meal} – {effect}.', { meal: tr(meal.name).toLowerCase(), effect: mealEffect });
    if (gold < offer.price) {
      this.showDialog('Výčepní', [
        tr('{what} stojí {price} zlata a ty máš jen {gold}.', { what: tr(offer.sleep ? 'Pokoj na noc' : eat ? 'Odpočinek s jídlem' : 'Pokoj na odpočinek'), price: offer.price, gold }),
        offer.sleep ? mealInfo : tr('Večer pronajímám pokoje na noc i se snídaní ({price}).', { price: goldText(ROOM_PRICE) }),
        'Liora v domě léčitelky u náměstí léčí zadarmo.'
      ]);
      return;
    }
    const what = offer.sleep ? 'Pokoj na noc se snídaní' : eat ? 'Odpočinek s jídlem' : 'Krátký odpočinek';
    confirmSpend(this, { title: tr('Výčepní – {what}', { what: tr(what) }), cost: offer.price, gold,
      lines: offer.sleep || eat ? [`K tomu ${meal.name.toLowerCase()}: ${mealEffect}.`] : [],
      onConfirm: () => this.payRoom(offer, eat) });
  }

  payRoom(offer, eat) {
    const gold = Math.max(0, Math.floor(Number(this.state.gold) || 0));
    if (gold < offer.price) return;
    const meal = COOKING_BY_ID[ROOM_MEAL];
    const mealEffect = tr('po každém z příštích {battles} soubojů +{regen} HP monstrům v partě', { battles: meal.effect.battles, regen: meal.effect.regen });
    const mealInfo = tr('K pokoji na noc ráno dostaneš {meal} – {effect}.', { meal: tr(meal.name).toLowerCase(), effect: mealEffect });
    this.state.gold = gold - offer.price;
    restoreParty(this.state);
    if (!offer.sleep) {
      const food = eat ? eatMeal(this.state, ROOM_MEAL) : null;
      SaveSystem.save(this.state);
      this.showDialog('Výčepní', [
        tr('Chvíli si odpočiň – {price} zlata.', { price: offer.price }),
        'Vstáváš odpočatý, s plnou manou. Monstra v partě i ve stáji jsou odpočatá.',
        food?.ok ? tr('K jídlu {meal}: {effect}.', { meal: tr(meal.name).toLowerCase(), effect: mealEffect }) : tr('Na noc pronajímám pokoj i se snídaní za {price} zlata.', { price: ROOM_PRICE })
      ]);
      return;
    }
    // Zatmavení → „Spíš v místní taverně…“ → rozjasnění; čas skočí na ráno, až je obrazovka černá.
    let breakfast = null;
    this.playSleepTransition(() => {
      sleepUntilDawn(this.state);
      breakfast = eatMeal(this.state, ROOM_MEAL);
      SaveSystem.save(this.state);
    }, () => {
      this.showDialog('Výčepní', [
        tr('Pokoj je tvůj – {price} zlata. Dobrou noc!', { price: offer.price }),
        `Ráno: vyspalý, s plnou manou. Tvoje monstra v partě i ve stáji jsou odpočatá.`,
        breakfast?.ok
          ? tr('Ke snídani {meal}: {effect}.', { meal: tr(meal.name).toLowerCase(), effect: mealEffect })
          : mealInfo
      ]);
    });
  }

  // Noc v hostinci: obrazovka potemní, objeví se text a pak se obrazovka zase rozjasní.
  // onDark běží v úplné tmě (posun času, uložení), onDone po rozjasnění. Vstup je mezitím blokovaný.
  playSleepTransition(onDark, onDone) {
    this.sleepAnim = true;
    const depth = 7000;
    const night = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0).setOrigin(0).setInteractive()
      .setScrollFactor(0).setDepth(depth);
    const text = cardText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 'Spíš v místní taverně…', {
      size: 44, color: '#ffe7ae', originX: 0.5, originY: 0.5, strokeThickness: 6
    }).setScrollFactor(0).setDepth(depth + 1).setAlpha(0);
    const finish = () => {
      night.destroy();
      text.destroy();
      this.sleepAnim = false;
      this.input.keyboard.resetKeys();
      this.ignoreKeysUntil = performance.now() + 250;
      onDone?.();
    };
    this.tweens.chain({
      tweens: [
        { targets: night, fillAlpha: 1, duration: 900, ease: 'Sine.easeIn' },
        { targets: text, alpha: 1, duration: 600, onComplete: () => onDark?.() },
        { targets: text, alpha: 0, duration: 600, delay: 1700 },
        // Ráno: tma se rozplyne.
        { targets: night, fillAlpha: 0, duration: 1400, ease: 'Sine.easeOut', onComplete: finish }
      ]
    });
  }

  // Herní čas běží i v interiéru (ne pod otevřeným obchodem nebo kartou – scéna je pozastavená).
  update(_time, delta = 16) {
    if (!this.state) return;
    tickTime(this.state, delta);
    // Zavřít (dole pod kartou) se během rozhovoru a nabídek schová – jinak prosvítá pod panelem.
    // Po zavření okna chvíli počkat – když hned naváže další okno (odevzdání, nabídka), Zavřít neproblikne.
    this.setCloseVisible(!this.dialogLines && !this.choiceObjects && !this.spendConfirmOpen && !this.karmaNoticeOpen && !this.storyChoiceOpen && !this.sleepAnim && this.time.now >= (this.calmUntil ?? 0));
    // Přepis i po přenocování / odpočinku (čas skočí).
    const label = dayClockLabel(this.state);
    if (this.clockLabel?.active && this.clockLabel.text !== label) this.clockLabel.setText(label);
  }

  // show = false: jen vyléčí a vrátí řádky rozhovoru (talkToHealer k nim přidá úkoly).
  healAtInn(show = true) {
    // HP hrdiny je skryté (nikde se nezobrazuje), v uložené hře zůstává.
    restoreParty(this.state);
    SaveSystem.save(this.state);

    const lines = [
      'Pojď blíž, podívám se na tebe i na tvoje společníky.',
      'Obnovila jsem ti manu. Tvoji společníci v partě i v úschovně jsou zase v pořádku.',
      'Monstra mezi partou a úschovnou přesuneš u mě v kartě Party (P).'
    ];
    if (getQuestStatus(this.state, CAVE_QUEST) === QUEST_STATUS.active) {
      lines.push('Jdeš na toho orka? Jeho sekera je těžká jako kámen. Vrať se, kdyby bylo zle.');
    }
    if (show) this.showDialog('Liora, léčitelka', lines);
    return lines;
  }

  // Rybář: poprvé daruje základní náčiní, pak otevře obchod (FishingShopScene).
  talkToFisher() {
    this.state.flags ??= {};
    const lines = [];
    // Úkol čeká na prut (Vaření II – Ryba na talíř): Rybář ho dá i hráči, který ho už jednou dostal.
    const rodQuests = this.npcNeedQuests('fisher');
    if (rodQuests.length && this.state.flags.fishingStarterGiven) {
      addItem(this.state, 'old_rod', 1);
      if (getItemCount(this.state, 'bread_bait') < 3) addItem(this.state, 'bread_bait', 5);
      lines.push('Bez prutu ryby nechytíš. Tumáš starý prut a pár chlebových návnad – ať ti ta plotice neuteče.');
    }
    // Prut, háček a návnady dává Rybář až s úkolem Rybolov I – Na molu (při přijetí, viz craftQuests.js).
    if (!this.state.flags.fishingStarterGiven && !rodQuests.length) {
      const dock = 'greenvale_fish_dock';
      if (getQuestStatus(this.state, dock) === QUEST_STATUS.notStarted && isQuestAvailable(this.state, dock)) {
        this.afterDialog = () => this.showQuestOffer(dock);
        this.showDialog('Rybář', [
          'Další rybář? To rád vidím. Chceš se naučit rybařit?',
          ...QUESTS[dock].dialog.offer
        ]);
      } else {
        this.showDialog('Rybář', ['Další rybář? To rád vidím. Až se trochu rozkoukáš ve vesnici, přijď – naučím tě rybařit a dám ti prut.']);
      }
      return;
    }
    if (!this.state.flags.fishingStarterGiven) {
      this.state.flags.fishingStarterGiven = true;
      addItem(this.state, 'old_rod', 1);
      addItem(this.state, 'old_hook', 1);
      addItem(this.state, 'bread_bait', 5);
      SaveSystem.save(this.state);
      lines.push(
        'Další rybář? To rád vidím. Tumáš starý prut, starý háček a pár chlebových návnad.',
        'Rybářská místa poznáš podle modrého kruhu u vody – na molu a podél břehu. Stoupni si k nim a stiskni E.',
        'Úlovky ti vykoupím za dobrou cenu a každý den hledám jeden druh ryby, za ten zaplatím víc.'
      );
    } else if (!rodQuests.length) {
      lines.push('Tak co, berou? Podívej se, co mám na prodej, nebo mi ukaž úlovek.');
    }
    // Prut pro úkol: bez obchodu – rozhovor skončí, hra ohlásí splněný krok a ukáže další (ven, k rybníku).
    if (rodQuests.length) {
      SaveSystem.save(this.state);
      const quest = rodQuests[0];
      this.refreshQuestMarker();
      this.afterDialog = () => {
        this.registry.set('pendingWorldMessage', tr('Splněno: rybářský prut od Rybáře. Další krok ({title}): {step}', { title: tr(quest.title), step: questStep(this.state, quest.id) }));
        this.leaveInterior();
      };
    } else {
      this.afterDialog = () => this.openFishingShop();
    }
    this.showDialog('Rybář', lines);
  }

  // Úkoly, jejichž aktuální krok splní rozhovor s postavou (např. prut od Rybáře).
  npcNeedQuests(npc) {
    return Object.values(QUESTS).filter((q) => q.goals && getQuestStatus(this.state, q.id) === QUEST_STATUS.active
      && currentGoalStep(this.state, q.id)?.fromNpc === npc);
  }

  // Hornický mistr: poprvé daruje Starý krumpáč, pak otevře obchod (MiningShopScene).
  talkToMiner() {
    this.state.flags ??= {};
    const lines = [];
    if (!this.state.flags.miningStarterGiven) {
      this.state.flags.miningStarterGiven = true;
      addItem(this.state, 'old_pickaxe', 1);
      SaveSystem.save(this.state);
      lines.push(
        'Chceš se naučit kopat? Tumáš starý krumpáč, ať nezačínáš s holýma rukama.',
        'Naleziště poznáš podle hnědého kruhu s krumpáčem. Zkušební lom je za mostem na jihozápadě, u řeky – stoupni si k nalezišti a stiskni E.',
        'Vytěžené místo chvíli odpočívá: běžné žíly dvanáct hodin, vzácné dva dny. Suroviny ti vykoupím a lepší krumpáče prodám.',
        'Až budeš mít Těžbu na pětadvacítce, přijď si vybrat specializaci.'
      );
    } else {
      lines.push('Zdar, horníku. Krumpáče, podpěry, výkup surovin nebo specializace – co to bude?');
    }
    this.afterDialog = () => this.openMiningShop();
    this.showDialog('Hornický mistr', lines);
  }

  // Bylinkářka: poprvé daruje Starý srp a Léčivé byliny, pak otevře obchod (HerbalistShopScene).
  talkToHerbalist() {
    this.state.flags ??= {};
    const lines = [];
    if (!this.state.flags.herbStarterGiven) {
      this.state.flags.herbStarterGiven = true;
      addItem(this.state, 'old_sickle', 1);
      addItem(this.state, 'healing_herbs', 5);
      SaveSystem.save(this.state);
      lines.push(
        'Bylinky mají v sobě víc síly než leckterý meč. Tumáš starý srp a pár léčivých bylin na začátek.',
        'Naleziště poznáš podle zeleného kruhu s lístkem – na louce, u řeky, v lese i u vodopádu. Stoupni si k nim a stiskni E.',
        'Záhony za mostem na statku obnovuju každých dvanáct hodin, vzácné byliny dorostou za dva dny. A co nasbíráš navíc, to ti ráda vykoupím.',
        'Až budeš mít Sběr bylin na pětadvacítce, přijď si vybrat specializaci.'
      );
    } else {
      lines.push('Vítej zpátky. Čerstvé byliny, srp, výkup nebo specializace – co potřebuješ?');
    }
    // Úkol Byliny od řeky (nasbírat 3× Čisticí byliny na břehu řeky).
    const herbQuest = 'greenvale_river_herbs';
    const herbStatus = getQuestStatus(this.state, herbQuest);
    let offerHerbQuest = false;
    if (herbStatus === QUEST_STATUS.notStarted && isQuestAvailable(this.state, herbQuest)) {
      offerHerbQuest = true;
      lines.push('A jestli se chceš opravdu učit: na břehu řeky rostou čisticí byliny. Natrhej dvě, kup čistou vodu a u Alchymisty z nich uvař protijed. Ten mi přines.');
    } else if (herbStatus === QUEST_STATUS.active) {
      lines.push(tr('Pořád čekám na protijed z čisticích bylin. Teď: {step}', { step: questStep(this.state, herbQuest) }));
    } else if (herbStatus === QUEST_STATUS.ready) {
      completeQuest(this.state, herbQuest);
      lines.push('Protijed jako od mistra – čirý a bez hořkosti. Tady máš za snahu.', tr('Úkol dokončen: Byliny od řeky. Odměna: {reward}', { reward: tr(QUESTS[herbQuest].reward) }));
    }
    SaveSystem.save(this.state);
    this.refreshQuestMarker();
    // Nabídka úkolu (Přijmout / Odmítnout), pak obchod.
    this.afterDialog = offerHerbQuest
      ? () => this.showQuestOffer(herbQuest, { onDone: () => this.openHerbalistShop() })
      : () => this.openHerbalistShop();
    this.showDialog('Bylinkářka', lines);
  }

  // ------------------------------------------------------------------ nabídka rozhovoru
  // Co jde s postavou dělat. null = žádná nabídka (první návštěva s dárkem, úkol, který se
  // splní rozhovorem, postava s jedinou možností) – spustí se rovnou původní rozhovor.
  // Úkol je v nabídce první (Nový úkol / Úkol / Odevzdat úkol); nový a splněný má zlaté písmo.
  talkOptions(spot) {
    const flags = this.state.flags ?? {};
    const options = [];
    const quest = (questId, run) => {
      const option = this.questOption(questId, run);
      if (option) options.push(option);
    };
    const talk = (lines, speaker = spot.label) => options.push({ label: 'Promluvit', run: () => this.showDialog(speaker, lines) });
    // Další úkoly postavy (řemeslné linie): nový / probíhající / k odevzdání.
    const spotQuests = () => { for (const id of spot.quests ?? []) quest(id, () => this.talkQuestGiver(spot, id)); };
    switch (spot.action) {
      case 'herbalist':
        if (!flags.herbStarterGiven) return null;
        quest('greenvale_river_herbs', () => this.herbalistQuestTalk());
        spotQuests();
        options.push({ label: 'Obchod a výkup bylin', run: () => this.openHerbalistShop(), mark: questWantsShop(this.state, 'herbalist') ? { char: '?', color: QUEST_MARK_BLUE } : null });
        talk(NPC_TALK.herbalist);
        break;
      case 'fisher':
        // Bez prutu pro úkol: rovnou rozhovor (Rybář dá prut), bez nabídky.
        if (!flags.fishingStarterGiven || this.npcNeedQuests('fisher').length) return null;
        spotQuests();
        options.push({ label: 'Obchod a výkup ryb', run: () => this.openFishingShop(), mark: questWantsShop(this.state, 'fisher') ? { char: '?', color: QUEST_MARK_BLUE } : null });
        talk(NPC_TALK.fisher);
        break;
      case 'miner':
        if (!flags.miningStarterGiven) return null;
        spotQuests();
        options.push({ label: 'Obchod a výkup surovin', run: () => this.openMiningShop(), mark: questWantsShop(this.state, 'miner') ? { char: '?', color: QUEST_MARK_BLUE } : null });
        // Oprava vybavených nástrojů (výdrž) za zlato.
        {
          const cost = repairCost(this.state);
          options.push({ label: cost > 0 ? tr('Opravit nástroje ({price})', { price: goldText(cost) }) : 'Opravit nástroje', run: () => this.repairToolsAtSmith(),
            info: cost > 0 ? 'Vrátí plnou výdrž všem vybaveným nástrojům (krumpáč, srp, prut, háček…). Nástroj s nulovou výdrží se rozbije a zmizí.' : 'Tvoje vybavené nástroje jsou v pořádku.' });
        }
        talk(NPC_TALK.miner);
        break;
      case 'healer':
        if (getQuestStatus(this.state, HEALER_QUEST) === QUEST_STATUS.active) return null; // Za léčitelkou se splní rozhovorem
        quest(HEALER_HERBS_QUEST, () => this.healerHerbsTalk());
        spotQuests(); // Léky pro hvozd
        options.push({ label: 'Vyléčit partu', run: () => this.healAtInn(true) });
        options.push({ label: 'Úschovna monster', run: () => this.openCard('Party') });
        break;
      case 'villageHealer':
        spotQuests(); // příběhové úkoly (Pokladnice zlatého lva, Seznam rodů)
        options.push({ label: 'Vyléčit partu', run: () => this.villageHeal(spot) });
        options.push({ label: 'Úschovna monster', run: () => this.openCard('Party') });
        talk(spot.lines ?? ['…']);
        break;
      case 'mayor': {
        quest(CAVE_QUEST, () => this.talkToMayorQuest());
        spotQuests(); // Vlastní obchod
        const prop = this.propertyOffer();
        if (prop) options.push({ label: `${prop.name} na prodej`, run: () => this.offerProperty() });
        if (options.length) talk(NPC_TALK.mayor, 'Starosta Edric');
        else return null; // úkol ještě není dostupný: starosta řekne, koho má hráč nejdřív navštívit
        break;
      }
      case 'mage':
        if (getQuestStatus(this.state, INTRO_QUEST) !== QUEST_STATUS.done) return null; // úvodní zkouška: Mág mluví sám
        if (this.state.flags?.mageKilled) {
          // Mág je mrtvý (rozhodnutí úr. 70): kouzla Vzduchu zůstala v jeho spisech na stole.
          options.push(...this.spellLessonOptions('air', 'Mágovy spisy'));
          if (!options.length) return null; // jen prázdná hvězdárna
          talk(MAGE_GONE_LINES, 'Hvězdárna');
          break;
        }
        for (const id of spot.quests ?? []) quest(id, () => this.talkQuestGiver(spot, id));
        options.push(...this.spellLessonOptions('air', 'Mág'));
        talk(spot.lines ?? ['…'], 'Mág');
        break;
      case 'questGiver':
        quest(spot.quest, () => this.talkQuestGiver(spot));
        spotQuests();
        // Strážný na radnici: přeučení schopnosti milníku 10/20/40/80 a vrácení zapomenuté schopnosti.
        if (spot.respec && SKILL_CHOICES_ENABLED) {
          options.push({ label: 'Přeučit schopnost monstra', run: () => this.openSkillRespec(spot.label),
            info: 'Změní schopnost, kterou se monstrum naučilo nebo vybralo na úrovni 10, 20, 40 nebo 80. Cena: 50 / 100 / 200 / 400 zlata.' });
          if ([...(this.state.party ?? []), ...(this.state.monsterStorage ?? [])].some((m) => m.forgottenSkills?.length)) {
            options.push({ label: 'Vrátit zapomenutou schopnost', run: () => this.openSkillRestore(spot.label),
              info: 'Vrátí schopnost, kterou monstrum zapomnělo kvůli knize schopností, za polovinu ceny přeučení.' });
          }
        }
        if (!options.length) return null; // vše hotové: rozhovor (talkQuestGiver → done)
        talk(spot.lines ?? ['…']);
        break;
      case 'innRoom': {
        // Přes den: odpočinek, nebo odpočinek s jídlem za příplatek. V noci jen nocleh (se snídaní).
        spotQuests();
        // Obchod Výčepní: základní jídla a suroviny pro vaření do úrovně 10 (ve dne i v noci).
        if (spot.shop) options.push({ label: 'Obchod – jídlo a suroviny', run: () => this.openMerchantShop(spot.shop), mark: questWantsShop(this.state, spot.shop) ? { char: '?', color: QUEST_MARK_BLUE } : null });
        if (isSleepTime(this.state)) {
          if (!options.length) return null;
          options.push({ label: tr('Pokoj na noc ({price})', { price: goldText(ROOM_PRICE) }), run: () => this.rentRoom(false) });
          break;
        }
        const meal = COOKING_BY_ID[ROOM_MEAL];
        options.push({ label: tr('Odpočinek ({price})', { price: goldText(REST_PRICE) }), run: () => this.rentRoom(false),
          info: 'Krátký odpočinek: vyléčí partu a obnoví manu. Čas se neposune.' });
        options.push({ label: tr('Odpočinek s jídlem ({price})', { price: goldText(REST_PRICE + REST_MEAL_PRICE) }), run: () => this.rentRoom(true),
          info: tr('Navíc {meal}: po každém z příštích {battles} soubojů +{regen} HP monstrům v partě.', { meal: tr(meal.name).toLowerCase(), battles: meal.effect.battles, regen: meal.effect.regen }) });
        break;
      }
      case 'talk': {
        spotQuests();
        const lesson = this.magicLessonOption(spot);
        if (lesson) options.push(lesson);
        if (spot.teaches) options.push(...this.spellLessonOptions(spot.teaches, spot.label));
        if (spot.shop) options.push({ label: 'Obchod', run: () => this.openMerchantShop(spot.shop), mark: questWantsShop(this.state, spot.shop) ? { char: '?', color: QUEST_MARK_BLUE } : null });
        if (spot.talentReset) options.push({ label: tr('Reset talentů ({price})', { price: goldText(talentResetCost(this.state)) }), run: () => this.offerTalentReset(spot.label),
          info: 'Vrátí všechny talentové body i specializaci. Každý další reset stojí dvojnásobek.' });
        // Obyvatel prodává svůj dům (Marta po questlině): nabídka koupě a jiné repliky.
        const sale = spot.sellsProperty ? this.propertyOffer(spot.label) : null;
        if (sale) options.push({ label: tr('{name} na prodej', { name: tr(sale.name) }), run: () => this.offerProperty(spot.label), highlight: true });
        if (!options.length) return null;
        talk(sale && spot.saleLines ? spot.saleLines : spot.lines ?? ['…']);
        break;
      }
      default:
        return null;
    }
    return options;
  }

  // Reset talentů (Lovec Bram): potvrzení platby → všechny body a specializace zpět.
  offerTalentReset(speaker) {
    const cost = talentResetCost(this.state);
    const gold = Math.max(0, Math.floor(Number(this.state.gold) || 0));
    const check = canResetTalents(this.state);
    if (!check.ok) { this.showDialog(speaker, [check.cost ? tr('Reset talentů stojí {cost} zlata a ty máš jen {gold}.', { cost, gold }) : tr(check.reason)]); return; }
    confirmSpend(this, { title: tr('{speaker} – reset talentů', { speaker: tr(speaker) }), cost, gold,
      lines: ['Všechny talentové body se vrátí a specializaci si zvolíš znovu.', tr('Další reset bude stát {next} zlata.', { next: cost * 2 })],
      onConfirm: () => {
        const result = resetTalents(this.state, this.game.events);
        if (!result.ok) { this.showDialog(speaker, [tr(result.reason)]); return; }
        SaveSystem.save(this.state);
        this.showDialog(speaker, ['Lov tě naučí, že každá stopa se dá začít znovu.', tr('Talenty jsou resetované – máš {points} volných bodů.', { points: result.points })]);
      } });
  }

  // Hornický mistr opraví vybavené nástroje (výdrž) – cena podle opotřebení.
  repairToolsAtSmith() {
    const cost = repairCost(this.state);
    if (cost <= 0) { this.showDialog('Hornický mistr', ['Tvoje nástroje jsou v pořádku. Přijď, až je trochu opotřebuješ.']); return; }
    const gold = Math.max(0, Math.floor(Number(this.state.gold) || 0));
    if (gold < cost) { this.showDialog('Hornický mistr', [tr('Oprava stojí {cost} zlata a ty máš jen {gold}.', { cost, gold })]); return; }
    confirmSpend(this, { title: 'Hornický mistr – oprava nástrojů', cost, gold,
      lines: ['Všechny vybavené nástroje dostanou plnou výdrž.'],
      onConfirm: () => {
        const result = repairTools(this.state);
        SaveSystem.save(this.state);
        this.showDialog('Hornický mistr', [result.ok ? 'Hotovo – nabroušené a jako nové.' : result.message, ...(result.ok ? [result.message] : [])]);
      } });
  }

  // Přeučení schopnosti monstra (strážný): seznam voleb → okno 1 ze 4 → potvrzení platby.
  openSkillRespec(speaker) {
    openRespecPicker(this, {
      state: this.state,
      onPick: (monster, level, skillId, close) => {
        const cost = RESPEC_COST[level] ?? 0;
        const gold = Math.max(0, Math.floor(Number(this.state.gold) || 0));
        const skill = getSkill(skillId);
        if (gold < cost) {
          close();
          this.showDialog(speaker, [tr('Přeučení stojí {cost} zlata a ty máš jen {gold}.', { cost, gold })]);
          return;
        }
        confirmSpend(this, {
          title: tr('{speaker} – přeučení schopnosti', { speaker: tr(speaker) }), cost, gold,
          lines: [tr('{name}: úroveň {level} → {skill}', { name: tr(monster.name), level, skill: tr(skill?.name ?? skillId) })],
          onConfirm: () => {
            const old = getSkill(milestoneSkillId(monster, level))?.name;
            const result = chooseSkill(monster, level, skillId);
            close();
            if (!result.success) { this.showDialog(speaker, [tr(result.reason)]); return; }
            this.state.gold = gold - cost;
            SaveSystem.save(this.state);
            this.showDialog(speaker, [tr('Hotovo. {name} teď místo {old} umí {skill}.', { name: tr(monster.name), old: tr(old ?? '?'), skill: tr(result.skill.name) })]);
          }
        });
      }
    });
  }

  // Vrácení zapomenuté schopnosti (strážný): seznam → potvrzení platby (polovina ceny přeučení).
  openSkillRestore(speaker) {
    openRestorePicker(this, {
      state: this.state,
      onPick: (monster, record, close) => {
        const cost = restoreCost(record.level);
        const gold = Math.max(0, Math.floor(Number(this.state.gold) || 0));
        const skill = getSkill(record.id);
        close();
        if (gold < cost) { this.showDialog(speaker, [tr('Vrácení stojí {cost} zlata a ty máš jen {gold}.', { cost, gold })]); return; }
        const lost = record.replacedBy && (monster.skills ?? []).includes(record.replacedBy) ? getSkill(record.replacedBy) : null;
        confirmSpend(this, {
          title: tr('{speaker} – vrácení schopnosti', { speaker: tr(speaker) }), cost, gold,
          lines: [tr('{name} se znovu naučí {skill}.', { name: tr(monster.name), skill: tr(skill?.name ?? record.id) })],
          warnings: lost ? [tr('Zapomene schopnost z knihy {skill} – vrátit ji půjde jen novou knihou.', { skill: tr(lost.name) })] : [],
          onConfirm: () => {
            const result = restoreForgottenSkill(monster, record.id);
            if (!result.success) { this.showDialog(speaker, [tr(result.reason)]); return; }
            this.state.gold = gold - cost;
            SaveSystem.save(this.state);
            this.showDialog(speaker, [tr('Hotovo. {name} zase umí {skill}.', { name: tr(monster.name), skill: tr(result.skill?.name ?? '') })]);
          }
        });
      }
    });
  }

  // Úkol do nabídky podle stavu (nedostupný a hotový úkol se nenabízí).
  questOption(questId, run) {
    const quest = QUESTS[questId];
    if (!quest) return null;
    const status = getQuestStatus(this.state, questId);
    if (status === QUEST_STATUS.notStarted && isQuestAvailable(this.state, questId)) return { label: tr('Nový úkol: {title}', { title: tr(quest.title) }), run, highlight: true, mark: { char: '!', color: QUEST_MARK_GOLD } };
    if (status === QUEST_STATUS.active) return { label: tr('Úkol: {title}', { title: tr(quest.title) }), run };
    if (status === QUEST_STATUS.ready) return { label: tr('Odevzdat úkol: {title}', { title: tr(quest.title) }), run, highlight: true, mark: { char: '?', color: QUEST_MARK_GOLD } };
    return null;
  }

  // Nabídka ve spodním panelu rozhovoru (místo textu): jméno postavy a tlačítka po třech
  // v řadě (výška 62, písmo 22), klávesy 1–9, Esc = odejít. Panel roste nahoru podle počtu řad.
  showTalkMenu(speaker, options) {
    this.closeChoice();
    this.hideSpotLabel();
    const all = [...options, { label: 'Odejít (Esc)', run: () => {}, danger: true }];
    const x = 120;
    const w = GAME_WIDTH - 240;
    const cols = 3;
    const gap = 16;
    const bw = Math.floor((w - 80 - gap * (cols - 1)) / cols);
    const bh = 62;
    const rows = Math.ceil(all.length / cols);
    // Volby s popisem (info): řádek nad tlačítky ukáže popis volby pod myší.
    const infoH = options.some((o) => o.info) ? 56 : 0;
    const h = Math.max(220, 80 + infoH + rows * (bh + 12) + 16);
    const y = GAME_HEIGHT - 80 - h; // spodní okraj jako u rozhovoru
    const objects = [];
    objects.push(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.25).setOrigin(0).setDepth(4999).setInteractive());
    const panel = nineImage(this, 'nu-panel', x, y, w, h, 0.75);
    if (panel) objects.push(panel.setDepth(5000));
    else {
      const g = this.add.graphics().setDepth(5000);
      g.fillStyle(0x10151a, 0.96).fillRoundedRect(x, y, w, h, 18).lineStyle(4, 0xd6a23a, 1).strokeRoundedRect(x, y, w, h, 18);
      objects.push(g);
    }
    objects.push(cardText(this, x + 40, y + 26, speaker, { size: 28, bold: true, color: '#ffe7ae' }).setDepth(5001));
    objects.push(cardText(this, x + w - 40, y + 44, 'Co chceš? · 1–9 · Esc = odejít', { size: 18, color: '#c9b98f', originX: 1, originY: 0.5 }).setDepth(5001));
    const infoText = infoH ? cardText(this, x + 40, y + 70, 'Najeď myší na volbu – ukáže se její popis.', { size: 19, color: '#c9b98f', wrap: w - 80 }).setDepth(5001) : null;
    if (infoText) objects.push(infoText);
    const keys = {};
    all.forEach((option, i) => {
      const pick = () => {
        this.closeChoice();
        option.run();
        this.refreshQuestMarker();
      };
      const bx = x + 40 + (i % cols) * (bw + gap);
      const by = y + 80 + infoH + Math.floor(i / cols) * (bh + 12);
      const label = option.danger ? option.label : `${i + 1}. ${tr(option.label)}`;
      const btn = cardButton(this, null, bx, by, bw, bh, label, pick, { size: 22, danger: option.danger });
      if (option.highlight) btn.objects[1].setColor('#ffd76a'); // nový / splněný úkol: zlaté písmo
      // Značka úkolu v tlačítku vlevo: žlutý „!“ nový úkol, žlutý „?“ odevzdat, modrý „?“ obchod pro úkol.
      if (option.mark) {
        // Popisek kousek doprava a případně zmenšit, aby se značky nedotýkal.
        const label = btn.objects[1];
        label.setX(label.x + 14);
        if (label.displayWidth > bw - 84) label.setScale((bw - 84) / label.width);
      }
      if (option.mark) btn.objects.push(cardText(this, bx + 26, by + bh / 2, option.mark.char, { size: 34, bold: true, color: option.mark.color, originX: 0.5, originY: 0.5, strokeThickness: 5 }));
      if (infoText && option.info) {
        btn.objects[2].on('pointerover', () => infoText.setText(option.info).setColor('#f3e4bd'));
        btn.objects[2].on('pointerout', () => infoText.setText('Najeď myší na volbu – ukáže se její popis.').setColor('#c9b98f'));
      }
      for (const o of btn.objects) { o.setDepth?.(5002); objects.push(o); }
      if (!option.danger && i < 9) keys[`Digit${i + 1}`] = keys[`Numpad${i + 1}`] = pick;
    });
    this.choiceObjects = objects;
    this.choiceKeys = keys;
  }


  // Učitel magie (spot.teaches): nabídka „Naučit se magii …“, dokud hrdina školu nemá.
  magicLessonOption(spot) {
    const teacher = spot.teaches ? MAGIC_TEACHERS[spot.teaches] : null;
    if (!teacher || isMagicSchoolUnlocked(this.state, teacher.school)) return null;
    const ready = canLearnFrom(this.state, teacher).ok;
    return {
      label: tr('Naučit se magii {school}', { school: tr(teacher.schoolName) }), highlight: ready,
      mark: { char: '!', color: ready ? '#ffd76a' : '#c9b98f' },
      info: tr('Cena: {cost}. Odemkne školu magie a její základní kouzlo.', { cost: teacherCostText(teacher) }),
      run: () => this.teachMagic(spot, teacher)
    };
  }

  // Nová kouzla živlu (od úrovně 2): učitel je naučí za zlato, až má hrdina ve škole úroveň.
  spellLessonOptions(school, speaker) {
    const gold = Math.max(0, Math.floor(Number(this.state.gold) || 0));
    return learnableSpells(this.state, school).map((spell) => {
      const price = spellLessonPrice(spell);
      return {
        label: tr('Naučit se kouzlo {name} ({price})', { name: tr(spell.name), price: goldText(price) }),
        highlight: gold >= price,
        mark: { char: '!', color: gold >= price ? '#ffd76a' : '#c9b98f' },
        info: tr('Kouzlo úrovně {level}: {description}', { level: spell.requiredMastery, description: tr(spell.description) }),
        run: () => this.teachSpell(speaker, spell)
      };
    });
  }

  teachSpell(speaker, spell) {
    const price = spellLessonPrice(spell);
    const gold = Math.max(0, Math.floor(Number(this.state.gold) || 0));
    if (gold < price) {
      this.showDialog(speaker, [tr('Kouzlo {name} tě naučím za {price} zlata. Teď máš jen {gold}.', { name: tr(spell.name), price, gold })]);
      return;
    }
    confirmSpend(this, { title: tr('{speaker} – kouzlo {name}', { speaker: tr(speaker), name: tr(spell.name) }), cost: price, gold,
      lines: [tr(spell.description)],
      onConfirm: () => {
        const result = learnSpell(this.state, spell.id);
        if (!result.ok) { this.showDialog(speaker, [tr(result.reason)]); return; }
        SaveSystem.save(this.state);
        this.refreshQuestMarker();
        this.showDialog(speaker, [tr('Naučil ses kouzlo {name}. Najdeš ho v Knize kouzel a v souboji pod Kouzla.', { name: tr(spell.name) })]);
      } });
  }

  teachMagic(spot, teacher) {
    if (!canLearnFrom(this.state, teacher).ok) {
      this.showDialog(spot.label, [...teacher.offer, tr('(Potřebuješ: {cost}.)', { cost: teacherCostText(teacher) })]);
      return;
    }
    const result = learnFromTeacher(this.state, teacher);
    SaveSystem.save(this.state);
    const names = spellRows.filter((s) => result?.unlockedSpellIds?.includes(s.id)).map((s) => tr(s.name)).join(', ');
    this.showDialog(spot.label, [...teacher.learned, tr('Odemčena magie {school}: {spells}. Úroveň školy roste sesíláním v soubojích – s každou novou úrovní tě tady naučím další kouzlo.', { school: tr(teacher.schoolName), spells: names })]);
  }

  // Bylinkářka – jen úkol Byliny od řeky (bez obchodu potom).
  herbalistQuestTalk() {
    const herbQuest = 'greenvale_river_herbs';
    const status = getQuestStatus(this.state, herbQuest);
    const lines = [];
    if (status === QUEST_STATUS.notStarted) {
      lines.push('Jestli se chceš opravdu učit: na břehu řeky rostou čisticí byliny. Natrhej dvě, kup čistou vodu a u Alchymisty z nich uvař protijed. Ten mi přines.');
      this.afterDialog = () => this.showQuestOffer(herbQuest);
    } else if (status === QUEST_STATUS.active) {
      lines.push(tr('Pořád čekám na protijed z čisticích bylin. Teď: {step}', { step: questStep(this.state, herbQuest) }));
    } else if (status === QUEST_STATUS.ready) {
      completeQuest(this.state, herbQuest);
      lines.push('Protijed jako od mistra – čirý a bez hořkosti. Tady máš za snahu.', tr('Úkol dokončen: Byliny od řeky. Odměna: {reward}', { reward: tr(QUESTS[herbQuest].reward) }));
    }
    SaveSystem.save(this.state);
    this.showDialog('Bylinkářka', lines);
  }

  // Liora – jen úkol Léčivé byliny (nabídka, připomínka, odevzdání).
  healerHerbsTalk() {
    const status = getQuestStatus(this.state, HEALER_HERBS_QUEST);
    const lines = [];
    if (status === QUEST_STATUS.notStarted) {
      lines.push('Mám prosbu: docházejí mi léčivé byliny na obvazy. Bylinkářka je prodává – přines mi tři.');
      this.afterDialog = () => this.showQuestOffer(HEALER_HERBS_QUEST);
    } else if (status === QUEST_STATUS.active) {
      lines.push(tr('Pořád čekám na léčivé byliny. Teď: {step}', { step: questStep(this.state, HEALER_HERBS_QUEST) }));
    } else if (status === QUEST_STATUS.ready) {
      completeQuest(this.state, HEALER_HERBS_QUEST);
      lines.push('Krásné, voňavé byliny – přesně tyhle. Děkuju, tady máš za pomoc.', INN_TIP, tr('Úkol dokončen: {title}. Odměna: {reward}', { title: tr(QUESTS[HEALER_HERBS_QUEST].title), reward: tr(QUESTS[HEALER_HERBS_QUEST].reward) }));
    }
    SaveSystem.save(this.state);
    this.showDialog('Liora, léčitelka', lines);
  }

  // ------------------------------------------------------------------ menu nad interiérem

  // Scéna nad interiérem: interiér se pozastaví a po zavření se vrátí.
  setCloseVisible(visible) {
    const button = this.closeButton;
    if (!button || this.closeShown === visible) return;
    this.closeShown = visible;
    const parts = button.setVisible ? [button] : (button.objects ?? []);
    for (const o of parts) {
      this.tweens.killTweensOf(o);
      o.setVisible?.(visible);
      // Návrat tlačítka plynule (zmizení hned).
      if (visible && o.setAlpha) { o.setAlpha(0); this.tweens.add({ targets: o, alpha: 1, duration: 180 }); }
    }
  }

  launchOver(sceneKey, data) {
    this.setCloseVisible(false); // obchod / karta nad interiérem: Zavřít interiéru nesmí prosvítat
    // Obchod v tomto interiéru už hráč otevřel → příště se po vstupu otevře hned (autoOpenShop).
    if (SHOP_SCENES.includes(sceneKey)) {
      this.state.flags ??= {};
      this.state.flags.visitedShops = { ...(this.state.flags.visitedShops ?? {}), [this.interiorId]: true };
    }
    SaveSystem.save(this.state);
    this.hideSpotLabel();
    this.scene.pause();
    this.scene.launch(sceneKey, { state: this.state, returnScene: this.scene.key, ...data });
    this.scene.bringToTop(sceneKey);
  }

  // Karta s vlastními daty (např. Nástěnka úkolů = karta Úkoly s oblastí).
  openCardWith(sceneKey, data) {
    this.launchOver(sceneKey, { animateIn: true, ...data });
  }

  openCard(sceneKey, initialTab = undefined, storageAccess = false) {
    // U Liory (dům léčitelky) a u sudu ve sklepě hostince jde v Party kartě přesouvat monstra
    // mezi partou a úschovnou.
    this.launchOver(sceneKey, { storageAccess: Boolean(storageAccess || this.interior.storageAccess), initialTab, animateIn: true });
  }

  openMiningShop() {
    this.launchOver('MiningShop', { merchantName: 'Hornický mistr' });
  }

  openHerbalistShop() {
    this.launchOver('HerbalistShop', { merchantName: 'Bylinkářka' });
  }

  openMerchantShop(merchant) {
    this.launchOver('MerchantShop', { merchant });
  }

  openFishingShop() {
    this.launchOver('FishingShop', { merchantName: 'Rybář' });
  }

  // Okno výroby u pracoviště. V budově jde vyrobit vše, co umí kterékoli pracoviště téže
  // profese v ní (např. v Řemeslné dílně koželužské i šperkařské recepty u kteréhokoli stolu).
  openCooking(station, sceneKey = 'Cooking', stationName = undefined) {
    const action = { Cooking: 'kitchen', Smithing: 'forge', Alchemy: 'alchemy', Crafting: 'craft' }[sceneKey];
    const spots = this.interior?.spots ?? [];
    const stations = [...new Set(spots.filter((s) => s.action === action && s.station).map((s) => s.station))];
    if (!stations.includes(station)) stations.push(station);
    const building = this.interior?.title;
    this.launchOver(sceneKey, { station, stations, stationName: stations.length > 1 && building ? building : stationName });
  }

  // ------------------------------------------------------------------ dialog

  buildDialog() {
    const x = 120;
    const y = GAME_HEIGHT - 300;
    const w = GAME_WIDTH - 240;
    const h = 220;
    // Klik kamkoli během dialogu = pokračovat.
    this.dialogBlocker = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.25).setOrigin(0)
      .setDepth(4999).setVisible(false).setInteractive();
    // Posune jen klik, který začal v rozhovoru: puštění myši po kliknutí na tlačítko nabídky
    // (Odevzdat úkol…) by jinak hned přeskočilo první větu (problikla by).
    this.dialogBlocker.on('pointerdown', () => { this.dialogPointerArmed = true; });
    this.dialogBlocker.on('pointerup', () => {
      if (!this.dialogPointerArmed) return;
      this.dialogPointerArmed = false;
      this.advanceDialog();
    });
    this.dialogPanel = nineImage(this, 'nu-panel', x, y, w, h, 0.75);
    if (!this.dialogPanel) {
      this.dialogPanel = this.add.graphics();
      this.dialogPanel.fillStyle(0x10151a, 0.96).fillRoundedRect(x, y, w, h, 18);
      this.dialogPanel.lineStyle(4, 0xd6a23a, 1).strokeRoundedRect(x, y, w, h, 18);
    }
    this.dialogPanel.setDepth(5000).setVisible(false);
    this.dialogName = cardText(this, x + 40, y + 26, '', { size: 28, bold: true, color: '#ffe7ae' }).setDepth(5001).setVisible(false);
    this.dialogText = cardText(this, x + 40, y + 70, '', { size: 26, color: '#fff2d1', wrap: w - 80 }).setDepth(5001).setVisible(false);
    this.dialogTextY = y + 70;
    // Emoce / popis jednání kurzívou nad replikou (replika { emote, text }).
    this.dialogEmote = cardText(this, x + 40, y + 68, '', { size: 22, color: '#b9cde0', wrap: w - 80 }).setFontStyle('italic').setDepth(5001).setVisible(false);
    this.dialogHint = cardText(this, x + w - 40, y + h - 26, 'klik / E / mezerník = pokračovat', {
      size: 18, color: '#c9b98f', originX: 1, originY: 0.5
    }).setDepth(5001).setVisible(false);
  }

  setDialogVisible(visible) {
    for (const o of [this.dialogBlocker, this.dialogPanel, this.dialogName, this.dialogText, this.dialogHint]) o.setVisible(visible);
    if (!visible) this.dialogEmote?.setVisible(false);
  }

  showDialog(speaker, lines) {
    this.hideSpotLabel();
    // Diplomacie: nový rozhovor dá XP, opakovaný stejný rozhovor už ne.
    grantDialogXp(this.state, speaker, lines);
    lines = this.withKarmaRemark(speaker, lines);
    this.dialogSpeaker = speaker;
    this.dialogLines = lines;
    this.dialogPointerArmed = false;
    this.dialogIndex = 0;
    this.setDialogVisible(true);
    this.showDialogLine();
  }

  // Nízká karma (−25 a níž): postava na začátku rozhovoru jednou za návštěvu interiéru
  // utrousí poznámku (data/karmaRemarks.js). Ne u myšlenek / replik hrdiny.
  withKarmaRemark(speaker, lines) {
    if (!speaker || speaker === 'Ty' || speaker === 'Ty (v duchu)') return lines;
    this.karmaRemarked ??= new Set();
    if (this.karmaRemarked.has(speaker)) return lines;
    const remark = karmaRemark(this.state);
    if (!remark) return lines;
    this.karmaRemarked.add(speaker);
    return [remark, ...lines];
  }

  // Replika může být i { who, text } – jiný mluvčí uprostřed rozhovoru (např. „Ty (v duchu)“) –
  // a { emote, text }: emoce / jednání postavy kurzívou nad replikou (bez textu jen emoce).
  showDialogLine() {
    const line = this.dialogLines[this.dialogIndex];
    const obj = typeof line === 'object' ? line : null;
    this.dialogName.setText(obj?.who ?? this.dialogSpeaker);
    const emote = obj?.emote ?? '';
    this.dialogEmote.setText(emote).setVisible(Boolean(emote));
    this.dialogText.setY(emote ? this.dialogEmote.y + this.dialogEmote.height + 8 : this.dialogTextY);
    this.dialogText.setText(obj ? obj.text ?? '' : line);
  }

  advanceDialog() {
    if (!this.dialogLines) return;
    this.dialogIndex += 1;
    if (this.dialogIndex >= this.dialogLines.length) {
      const after = this.afterDialog;
      this.closeDialog();
      after?.();
      return;
    }
    this.showDialogLine();
  }

  closeDialog() {
    if (this.dialogLines) this.calmUntil = this.time.now + 250;
    this.dialogLines = null;
    this.dialogSpeaker = '';
    this.afterDialog = null;
    this.setDialogVisible(false);
  }

  // ------------------------------------------------------------------ odchod

  leaveInterior() {
    if (this.closing) return;
    this.closing = true;
    this.state.interiorId = null;
    // Svět postaví hráče před dveře této budovy (např. po nahrání hry v interiéru).
    // Při návratu do pozastaveného světa hráč u dveří už stojí.
    if (!this.fromWorld) this.state.exitDoor = this.interiorId;
    SaveSystem.save(this.state);

    if (this.fromWorld) {
      slideCardOut(this, () => {
        this.scene.stop();
        this.scene.resume('World');
      }, { hide: this.tabBar?.objects });
      return;
    }
    this.scene.start('World', { state: this.state });
  }
}

function getSkillForInterior(skillId) {
  // Po léčení u Liory se obnoví počet použití schopností (i schopnosti druhů).
  return getSkill(skillId) ?? skillRowsForInterior.find((skill) => skill.id === skillId) ?? null;
}
