// Questline Verdant Forest „Ztracení lovci“ a vedlejší úkoly v Greenvale souběžně s ní
// (návrh v dokumentu, záložka Příběh – kapitola Verdant Forest).
//
// Cíl úrovní hrdiny (bez soubojů mimo úkoly): konec Greenvale ≈ 18, konec Verdant Forest ≈ 25.
// Hrdina dostane za každý úkol QUEST_HERO_XP (15) a navíc rewardXp hero; zbytek dají souboje,
// které úkoly vyžadují (pavouci, rysi, tábor stoupenců…).
//
// Nové druhy cílů (QuestSystem):
//   visit: { building, npc, lines } – zajdi za postavou (i v jiné oblasti); rozhovor splní cíl.
//   caveFind: { region, x, y, item, title, lines } – předmět úkolu v jeskyni (Jeskynní úkryt).
//   followUp: id – úkol, který se po odevzdání sám zadá.
//   rewardLight: n – skryté hvězdné Světlo (state.starlight, příběh).
// Počítadla pro goals: defeat:<druh> (BattleScene), tame:<druh>, fish:night:<lokalita> (FishingSystem).

const GV = 'Greenvale';
const VF = 'Verdant Forest';
const B = (id, label, region, interaction = false) => ({ type: 'building', id, label, ...(region ? { region } : {}), ...(interaction ? { interaction: true } : {}) });
const flags = (key) => ({ accepted: `${key}Accepted`, objective: `${key}Ready`, completed: `${key}Done` });
const meadow = (zone, label, species, region) => ({ type: 'meadow', zone, label, ...(species ? { species } : {}), ...(region ? { region } : {}) });

// Budovy Verdant Forest (interiéry v InteriorScene, verdant_…).
const V_TAVERN = B('verdant_tavern_1', 'Hostinec U Zeleného hvozdu', VF);
const V_LODGE = B('verdant_hunter_lodge_1', 'Lovecká chata', VF);
const V_MARTA = B('verdant_house_red_1', 'Martin dům', VF);
const V_FISHER = B('verdant_fishing_hut_1', 'Rybářský dům', VF);
const V_HERMIT = B('verdant_house_thatch_1', 'Chalupa poustevnice', VF);
const V_STALL = B('verdant_stall_pots_1', 'Stánek se zbožím', VF);
// Greenvale.
const G_HALL = B('greenvale_town_hall', 'Radnice', GV);
const G_TAVERN = B('greenvale_tavern', 'Hostinec', GV);
const G_OBSERVATORY = B('greenvale_observatory', 'Hvězdárna', GV);
const G_HEALER = B('greenvale_home_3', 'Dům léčitelky', GV);
const G_SMITHY = B('greenvale_smithy', 'Kovárna', GV);
const G_ALCHEMIST = B('greenvale_alchemist', 'Alchymistický obchod', GV);
const G_MARKET = B('greenvale_market', 'Tržiště – potraviny', GV);

const HIDEOUT = { region: VF, x: 109, y: 24 };
const BAY = { type: 'fishingSpot', location: 'verdant_bay', label: 'Zátoka u mola', region: VF };
const heroXp = (amount) => ({ prof: 'hero', amount });

// ====================================================================== Greenvale – vedlejší úkoly
// Souběžně s kapitolou Verdant Forest: nabídnou se po Slovech umírajícího.
const AFTER_HISTORY = ['greenvale_mage_history'];

export const GREENVALE_SIDE_QUESTS = {
  greenvale_road_patrol: {
    id: 'greenvale_road_patrol',
    title: 'Hlídka na jižní cestě',
    brief: 'Poraz 3× Thornroot Stag na jižních loukách Greenvale a vrať se za starostou.',
    giver: 'Starosta Edric',
    description: 'Od té doby, co v jeskyni padl orčí válečník, se po kraji toulá víc zvěře než dřív. Starosta chce, aby byla cesta k Verdant Forest bezpečná pro vozy.',
    objective: 'Poraz 3× Thornroot Stag.',
    returnTo: 'Vrať se za starostou Edricem na radnici.',
    reward: '40 zlata a 200 XP hrdiny navíc.',
    region: GV,
    requires: AFTER_HISTORY,
    rewardGold: 40,
    rewardXp: heroXp(200),
    goals: [{ key: 'defeat:thornroot_stag', need: 3, text: 'Poraz 3× Thornroot Stag (Jižní paseka v Greenvale, úr. 11–13)', target: meadow('meadow_south_glade', 'Jižní paseka', 'thornroot_stag', GV) }],
    giverTarget: G_HALL,
    flags: flags('roadPatrol'),
    dialog: {
      offer: ['Kupci se bojí jezdit do Verdant Forest. Na jižních loukách se rozlezli jeleni s trnitými parohy – dřív tu nebyli.', 'Poraz tři z nich, ať se cesta uklidní. Obec ti to zaplatí.'],
      active: ['Jeleny najdeš na loukách na jihu – u Jižní paseky a dál k útesům.'],
      ready: ['Kupci už zase jezdí. Díky – tady je odměna z obecní pokladny.'],
      done: ['Cesta je klidnější. Kdybys ve Verdant Forest potkal kupce, vyřiď, že Greenvale na ně čeká.']
    }
  },
  greenvale_dragon_ballad: {
    id: 'greenvale_dragon_ballad',
    title: 'Píseň o čtyřech dracích',
    brief: 'Bard chce složit píseň o dracích. Zeptej se Mága v Hvězdárně, jak to doopravdy bylo, a vrať se za Bardem.',
    giver: 'Bard',
    description: 'Bard v hostinci slyšel, že znáš od Mága pravou historii draků. Chce z ní složit novou píseň – ale potřebuje, aby mu ji někdo vyprávěl celou.',
    objective: 'Promluv s Mágem v Hvězdárně.',
    returnTo: 'Vrať se za Bardem do hostince.',
    reward: '25 zlata a 120 XP hrdiny navíc.',
    region: GV,
    requires: AFTER_HISTORY,
    rewardGold: 25,
    rewardXp: heroXp(120),
    rewardLight: 1,
    visit: { building: 'greenvale_observatory', npc: 'Mág', lines: [
      'Bard chce píseň? Dobrá. Ať zpívá o třech dracích, kteří obětovali svá těla, aby ostatní mohli žít.',
      'A ať nezapomene na proroctví. Lidé si písně pamatují déle než spisy – a možná to jednou bude důležité.'
    ] },
    objectiveTarget: B('greenvale_observatory', 'Hvězdárna', GV, true),
    giverTarget: G_TAVERN,
    flags: flags('dragonBallad'),
    dialog: {
      offer: ['Moje písně o dracích jsou jen pohádky. Ale ty prý znáš od Mága, jak to doopravdy bylo!', 'Zeptej se ho za mě na celý příběh. Z pravdy se skládá nejlepší píseň.'],
      active: ['Mág bydlí v Hvězdárně na severu vesnice. Pamatuj si každé slovo!'],
      ready: ['Tři draci, kteří se obětovali… a proroctví o člověku, který vyrovná síly světla. To je píseň!', 'Zahraju ji dnes večer. Tady máš něco za námahu – a první sloku věnuju tobě.'],
      done: ['Slyšel jsi, jak lidé zpívají refrén? „Tři se obětovali, čtvrtý zčernal…“ Ta píseň se šíří.']
    }
  },
  greenvale_forest_remedy: {
    id: 'greenvale_forest_remedy',
    title: 'Léky pro hvozd',
    brief: 'Uvař 3× Menší léčivý tonik na Alchymistickém stole a vrať se za Liorou.',
    giver: 'Liora, léčitelka',
    description: 'Do Verdant Forest teď chodí víc lovců a vrací se zranění. Liora chce poslat léky tamní poustevnici – sama jich tolik nestihne.',
    objective: 'Uvař 3× Menší léčivý tonik.',
    returnTo: 'Vrať se za Liorou do Domu léčitelky.',
    reward: '30 zlata, 180 XP hrdiny a 150 XP Alchymie.',
    region: GV,
    requires: AFTER_HISTORY,
    rewardGold: 30,
    rewardXp: [heroXp(180), { prof: 'alchemy', amount: 150 }],
    goals: [{ key: 'craft:alchemy:L001', need: 3, text: 'Uvař 3× Menší léčivý tonik na Alchymistickém stole', target: G_ALCHEMIST, craftItem: 'minor_healing_tonic', handIn: 'minor_healing_tonic' }],
    giverTarget: G_HEALER,
    flags: flags('forestRemedy'),
    dialog: {
      offer: ['Z Verdant Forest se vracejí lovci s ranami od pavouků. Tamní poustevnice Vesna je léčí, ale dochází jí léky.', 'Uvaříš mi tři léčivé toniky? Pošlu je s prvním vozem.'],
      active: ['Léčivé byliny a čistá voda – víc na menší tonik nepotřebuješ. Alchymistický stůl je v Alchymistickém obchodě.'],
      ready: ['Výborně, ty pomůžou. Vesna bude ráda. Pozdravuj ji, až ji potkáš.'],
      done: ['Vesna mi poslala zpátky sušené kořeny z Mechové rokle. Prý léčí lépe než cokoli od nás.']
    }
  },
  greenvale_letter_bram: {
    id: 'greenvale_letter_bram',
    title: 'Zpráva pro Brama',
    brief: 'Odnes zprávu lovci Bramovi do Lovecké chaty ve Verdant Forest a vrať se do hostince v Greenvale.',
    giver: 'Lovec u stolu',
    description: 'Lovec v hostinci má ve Verdant Forest starého přítele Brama. Už dlouho od něj nemá zprávy a bojí se o něj.',
    objective: 'Promluv s lovcem Bramem v Lovecké chatě ve Verdant Forest.',
    returnTo: 'Vrať se za Lovcem u stolu do hostince v Greenvale.',
    reward: '30 zlata a 150 XP hrdiny navíc.',
    region: GV,
    requires: AFTER_HISTORY,
    rewardGold: 30,
    rewardXp: heroXp(150),
    visit: { building: 'verdant_hunter_lodge_1', npc: 'Lovec Bram', lines: [
      'Zpráva od starého kamaráda z Greenvale? Ten se ještě pamatuje, že žiju!',
      'Vyřiď mu, že jsem v pořádku. Ale lovci tady mizí – ať se do hvozdu zatím nevydává sám.'
    ] },
    objectiveTarget: B('verdant_hunter_lodge_1', 'Lovecká chata', VF, true),
    giverTarget: G_TAVERN,
    flags: flags('letterBram'),
    dialog: {
      offer: ['Jdeš do Verdant Forest? Můj starý přítel Bram tam má Loveckou chatu. Už půl roku od něj nemám zprávu.', 'Doneseš mu tenhle dopis? A řekni mi, jak se má.'],
      active: ['Bramova chata stojí v lese kousek od vesnice ve Verdant Forest. Poznáš ji podle parohů nad dveřmi.'],
      ready: ['Žije, starý medvěd! Ale lovci mizí… To nezní dobře. Díky, žes mi to přinesl.'],
      done: ['Bram byl vždycky tvrdohlavý. Jestli tam něco zlého je, najde to dřív než ostatní.']
    }
  },
  greenvale_smith_blades: {
    id: 'greenvale_smith_blades',
    title: 'Ocel pro hvozd',
    brief: 'Vykovej 3× Železný ingot u výhně v Kovárně a vrať se za Učednicí.',
    giver: 'Učednice',
    description: 'Lovci z Verdant Forest objednali nové hroty oštěpů. Učednice na to sama nestačí a potřebuje železo.',
    objective: 'Vykovej 3× Železný ingot.',
    returnTo: 'Vrať se za Učednicí do Kovárny.',
    reward: '35 zlata, 180 XP hrdiny a 150 XP Kovářství.',
    region: GV,
    requires: AFTER_HISTORY,
    rewardGold: 35,
    rewardXp: [heroXp(180), { prof: 'smithing', amount: 150 }],
    goals: [{ key: 'craft:smithing:sm_iron_ingot', need: 3, text: 'Vykovej 3× Železný ingot u výhně (Kovárna)', target: G_SMITHY, craftItem: 'sm_iron_ingot', handIn: 'sm_iron_ingot' }],
    giverTarget: G_SMITHY,
    flags: flags('smithBlades'),
    dialog: {
      offer: ['Z Verdant Forest přišla objednávka na hroty oštěpů. Prý na pavouky – a na něco horšího.', 'Vykovej mi tři železné ingoty. Rudu najdeš v lomu, uhlí taky.'],
      active: ['Železná ruda a uhlí, pak výheň. Mistr ti poradí, kdybys nevěděl.'],
      ready: ['Krásné ingoty! Hroty budou hotové do týdne. Tady je tvůj podíl.'],
      done: ['Hroty jsou na cestě do hvozdu. Snad tam pomůžou.']
    }
  },
  greenvale_star_dust: {
    id: 'greenvale_star_dust',
    title: 'Kameny, které mluví',
    brief: 'Poraz 3× Earth Elemental na jižních loukách Greenvale a vrať se za Mágem.',
    giver: 'Mág v Hvězdárně',
    description: 'Mág zkoumá, proč jsou bytosti země neklidné. Tuší, že je ruší stejný hlas, který volá monstra ve Verdant Forest.',
    objective: 'Poraz 3× Earth Elemental.',
    returnTo: 'Vrať se za Mágem do Hvězdárny.',
    reward: '40 zlata a 200 XP hrdiny navíc.',
    region: GV,
    requires: AFTER_HISTORY,
    rewardGold: 40,
    rewardXp: heroXp(200),
    goals: [{ key: 'defeat:earth_elemental', need: 3, text: 'Poraz 3× Earth Elemental (Jižní paseka v Greenvale, úr. 11–13)', target: meadow('meadow_south_glade', 'Jižní paseka', 'earth_elemental', GV) }],
    giverTarget: G_OBSERVATORY,
    flags: flags('starDust'),
    dialog: {
      offer: ['Zemští elementálové na jihu jsou neklidní. Kameny, které by měly spát, se hýbou.', 'Poraz tři z nich. Chci vědět, jestli v nich není stopa temné magie.'],
      active: ['Elementály najdeš na jižních loukách. Buď opatrný – jsou tvrdší, než vypadají.'],
      ready: ['Tak jak jsem myslel: v jejich jádru je temná skvrna. Někdo je volá – stejně jako monstra ve Verdant Forest.', 'Stoupenci nejspíš používají krystaly duše jako vábničku. Dávej pozor.'],
      done: ['Ta temná skvrna mi nedá spát. Stoupenci jsou blíž, než jsme si mysleli.']
    }
  }
};

// ====================================================================== Verdant Forest – Ztracení lovci
export const VERDANT_QUESTS = {
  verdant_greenwood: {
    id: 'verdant_greenwood',
    title: 'Zelený hvozd',
    brief: 'Ve Verdant Forest mizí lovci. Zajdi za lovcem Bramem do Lovecké chaty a vrať se do hostince.',
    giver: 'Výčepní',
    description: 'Výčepní v Hostinci U Zeleného hvozdu ti hned u dveří řekne, co trápí celou vesnici: lovci mizí v lese a nikdo neví proč. Nejvíc ví Bram z Lovecké chaty.',
    objective: 'Promluv s lovcem Bramem v Lovecké chatě.',
    returnTo: 'Vrať se za Výčepní do hostince.',
    reward: '30 zlata a 100 XP hrdiny navíc.',
    region: VF,
    requires: AFTER_HISTORY,
    rewardGold: 30,
    rewardXp: heroXp(100),
    visit: { building: 'verdant_hunter_lodge_1', npc: 'Lovec Bram', lines: [
      'Tebe posílá výčepní? Dobře. Za poslední měsíc zmizeli tři lovci – Martin muž a dva bratři z jižní paseky.',
      'Stopy jsem našel. Vedou na severovýchod a pak se ztrácejí. Někdo je zametá.',
      'Až budeš připravený, přijď. Budu potřebovat pomoc.'
    ] },
    objectiveTarget: B('verdant_hunter_lodge_1', 'Lovecká chata', VF, true),
    giverTarget: V_TAVERN,
    flags: flags('verdantGreenwood'),
    dialog: {
      offer: ['Krotitel z Greenvale? To se hodí. Tady v lese se dějí zlé věci – lovci mizí a nikdo je nenajde.', 'Zajdi za Bramem do Lovecké chaty. Ví víc než my všichni.'],
      active: ['Bramova chata je kousek na východ od hostince, ta s parohy nad dveřmi.'],
      ready: ['Bram ti to řekl sám? Tak víš, jak na tom jsme. Tady máš něco na cestu – a pokoj u nás máš vždycky.'],
      done: ['Hostinec je ti otevřený. Kdyby tě les zranil, přinesou tě sem.']
    }
  },
  verdant_spiders: {
    id: 'verdant_spiders',
    title: 'Pavouci u cest',
    brief: 'Poraz 4× Giant Spider na Louce u brány nebo na Východní mýtině a vrať se za Bramem.',
    giver: 'Lovec Bram',
    description: 'U lesních cest se rozlezli obří pavouci. Bram si myslí, že je něco vyhání z hlubin lesa – a že tam, odkud utíkají, najde i stopy zmizelých lovců.',
    objective: 'Poraz 4× Giant Spider.',
    returnTo: 'Vrať se za Bramem do Lovecké chaty.',
    reward: '50 zlata a 350 XP hrdiny navíc.',
    region: VF,
    requires: ['verdant_greenwood'],
    rewardGold: 50,
    rewardXp: heroXp(350),
    goals: [{ key: 'defeat:giant_spider', need: 4, text: 'Poraz 4× Giant Spider (Louka u brány, Východní mýtina)', target: meadow('verdant_gate_meadow', 'Louka u brány', 'giant_spider', VF) }],
    giverTarget: V_LODGE,
    flags: flags('verdantSpiders'),
    dialog: {
      offer: ['Pavouci u cest. Dřív žili hluboko v lese, teď lezou až k bráně. Něco je vyhání.', 'Poraz čtyři. Já zatím projdu, odkud utíkají.'],
      active: ['Nejvíc jich je na Louce u brány a na Východní mýtině. Pozor na jed.'],
      ready: ['Čtyři? Dobrá práce. A já našel, odkud utíkají: od skal na severovýchodě, od Jeskynního úkrytu.', 'Tam se ztrácejí i stopy lovců. Někdo tam táboří.'],
      done: ['Pavouků ubylo. Ale to, co je vyhnalo, pořád sedí v úkrytu.']
    }
  },
  verdant_marta_bag: {
    id: 'verdant_marta_bag',
    title: 'Martina prosba',
    brief: 'Poraz stoupence v Jeskynním úkrytu a přines Martě, co zbylo po jejím muži.',
    giver: 'Marta',
    description: 'Martin muž odešel na lov k severovýchodu a nevrátil se. Bram říká, že jeho stopy končí u skal u Jeskynního úkrytu.',
    objective: 'Poraz stoupence v Jeskynním úkrytu (Verdant Forest, severovýchod) a najdi, co zbylo po Martině muži.',
    returnTo: 'Přines brašnu Martě do Martina domu.',
    reward: '60 zlata a 400 XP hrdiny navíc.',
    region: VF,
    requires: ['verdant_spiders'],
    // Nabídne se, až Bram pošle hrdinu do úkrytu (Tábor ve Verdant Forest). Brašna padne až po
    // souboji se stoupenci (QUESTS.verdant_follower_camp.caveBattle.extraItems).
    requiresFlags: ['verdantCampAccepted'],
    rewardGold: 60,
    rewardXp: heroXp(400),
    rewardLight: 1,
    deliver: { id: 'marta_bag', qty: 1 },
    objectiveTarget: { type: 'cave', label: 'Jeskynní úkryt', ...HIDEOUT },
    giverTarget: V_MARTA,
    flags: flags('verdantMarta'),
    dialog: {
      offer: ['Bram říká, že jdeš do Jeskynního úkrytu. Tam končí stopy mého muže. Já tam sama nedojdu.', 'Jestli tam po něm něco zbylo… přines mi to, prosím. Chci to vědět.'],
      active: ['Jeskynní úkryt je na severovýchodě lesa, za Východní mýtinou. Ti lidé v něm… dávej na sebe pozor.'],
      ready: [
        'To je jeho brašna… vyřezával do ní jméno, když jsme se brali.',
        'A tenhle znak – temný plamen. Takové lidi tady nikdo nezná. Kdo by vraždil lovce kvůli lesu?',
        'Děkuju, že jsi tam šel. Aspoň vím, kde ho hledat. Vezmi si tohle – on by to chtěl.'
      ],
      done: ['Brašnu jsem si pověsila nad krb. Ať je doma aspoň ona.']
    }
  },
  verdant_lynx_pelts: {
    id: 'verdant_lynx_pelts',
    title: 'Kůže pro chatu',
    brief: 'Poraz 3× Mossveil Lynx na loukách Verdant Forest a vrať se za Bramem.',
    giver: 'Lovec Bram',
    description: 'Bez lovců vesnici dochází kůže na zimu. Bram potřebuje, aby někdo pomohl s lovem rysů.',
    objective: 'Poraz 3× Mossveil Lynx.',
    returnTo: 'Vrať se za Bramem do Lovecké chaty.',
    reward: '50 zlata a 400 XP hrdiny navíc.',
    region: VF,
    requires: ['verdant_spiders'],
    rewardGold: 50,
    rewardXp: heroXp(400),
    goals: [{ key: 'defeat:mossveil_lynx', need: 3, text: 'Poraz 3× Mossveil Lynx (Louka u Lesního jezera, Louka pod jeskyní)', target: meadow('verdant_lake_meadow', 'Louka u Lesního jezera', 'mossveil_lynx', VF) }],
    giverTarget: V_LODGE,
    flags: flags('verdantLynx'),
    dialog: {
      offer: ['Lovců je málo a zima přijde. Vesnice potřebuje kůže.', 'Mechoví rysi žijí u Lesního jezera a pod jeskyní. Poraz tři, kůže z nich zpracujeme.'],
      active: ['Rysy najdeš u Lesního jezera a na louce pod jeskyní. Jsou rychlí – nenech je utéct.'],
      ready: ['Tři rysi! Na zimu to stačí. Vesnice ti to nezapomene.'],
      done: ['Kůže se suší za chatou. Díky tobě nikdo nebude mrznout.']
    }
  },
  verdant_dark_boat: {
    id: 'verdant_dark_boat',
    title: 'Loďka bez světla',
    brief: 'V noci (20:00–05:00) chyť 5 ryb v Zátoce u mola a pozoruj zátoku. Pak se vrať za Rybářem Otou.',
    giver: 'Rybář Ota',
    description: 'Rybář Ota vídá na zátoce v noci loďku bez světla. Chce vědět, kdo potmě vesluje k břehu – a sám se bojí.',
    objective: 'V noci chyť 5 ryb v Zátoce u mola (Rybolov 15).',
    returnTo: 'Vrať se za Rybářem Otou do Rybářského domu.',
    reward: '40 zlata, 400 XP hrdiny, 300 XP Rybolovu a 10× Mořská návnada.',
    region: VF,
    requires: ['verdant_greenwood'],
    rewardGold: 40,
    rewardXp: [heroXp(400), { prof: 'fishing', amount: 300 }],
    rewardItems: { sea_bait: 10 },
    goals: [{ key: 'fish:night:verdant_bay', need: 5, text: 'V noci (20:00–05:00) chyť 5 ryb v Zátoce u mola', target: BAY }],
    giverTarget: V_FISHER,
    flags: flags('verdantBoat'),
    dialog: {
      offer: ['Každou noc ta loďka. Bez lucerny, tiše, k severnímu břehu. Kdo vesluje potmě, když nemá co skrývat?', 'Rybař v noci na molu a dívej se. Mě už tam nikdo nedostane.'],
      active: ['Jen v noci, od osmi večer do svítání. Kdybys nevydržel, v hostinci se dá přespat.'],
      ready: [
        'Viděl jsi ji? Bedny, říkáš… a nesli je do lesa k severovýchodu.',
        'Tohle nejsou pašeráci soli. Tohle je něco horšího. Na, za tu noc na molu.'
      ],
      done: ['Od té noci zamykám dveře. Ale ryby beru dál – z něčeho žít musím.']
    }
  },
  verdant_sunken_crate: {
    id: 'verdant_sunken_crate',
    title: 'Bedna ze zátoky',
    brief: 'Jedna bedna z loďky spadla do vody. Rybař v Zátoce u mola, dokud ji nevylovíš, a přines Otovi, co v ní bylo.',
    giver: 'Rybář Ota',
    description: 'Při vykládání jedna bedna spadla do zátoky. Ota tuší, že by z ní šlo poznat, kdo loďku posílá.',
    objective: 'Rybař v Zátoce u mola, dokud nevylovíš bednu.',
    returnTo: 'Ukaž nález Rybáři Otovi.',
    reward: '40 zlata a 400 XP hrdiny navíc.',
    region: VF,
    requires: ['verdant_dark_boat'],
    rewardGold: 40,
    rewardXp: heroXp(400),
    objectiveItem: { id: 'smuggler_log', qty: 1 },
    objectiveTarget: BAY,
    followUp: 'verdant_smuggler_log',
    giverTarget: V_FISHER,
    flags: flags('verdantCrate'),
    dialog: {
      offer: ['Slyšel jsem šplouchnutí – jedna bedna jim spadla do vody. Leží někde u mola.', 'Zkus ji vylovit. Háček se o provaz zachytí, když budeš mít trpělivost.'],
      active: ['Rybař v Zátoce u mola. Dřív nebo později se ti něco zachytí.'],
      ready: [
        'Lodní deník… „Kameny pro Pána – dvanáct beden, přístav na Azure Coast.“',
        'Kameny pro Pána? To nejsou kameny, to jsou krystaly. A vozí je po moři.',
        'Tohle musí vědět někdo, kdo rozumí obchodu po moři. Starosta Edric v Greenvale zná kupce z celého pobřeží.'
      ],
      done: ['Deník jsi odnesl Edricovi? Snad ví, co s tím.']
    }
  },
  verdant_smuggler_log: {
    id: 'verdant_smuggler_log',
    title: 'Pašeráci duší',
    brief: 'Odnes Lodní deník starostovi Edricovi na radnici v Greenvale.',
    giver: 'Starosta Edric',
    description: 'Lodní deník z potopené bedny mluví o nákladu „kamenů pro Pána“ a o přístavu na Azure Coast. Starosta Edric zná kupce z pobřeží.',
    objective: 'Přines Lodní deník starostovi Edricovi.',
    returnTo: 'Přines Lodní deník starostovi Edricovi na radnici v Greenvale.',
    reward: '60 zlata a 300 XP hrdiny navíc. Stopa vede na Azure Coast.',
    region: GV,
    requires: ['verdant_sunken_crate'],
    autoFollowUp: true, // zadá se sám po Bedně ze zátoky (followUp) – ne u starosty
    rewardGold: 60,
    rewardXp: heroXp(300),
    rewardLight: 1,
    deliver: { id: 'smuggler_log', qty: 1 },
    giverTarget: G_HALL,
    flags: flags('verdantSmugglers'),
    dialog: {
      offer: ['Lodní deník? Ukaž.'],
      active: ['Ten deník mi přines, jakmile budeš v Greenvale.'],
      ready: [
        'Tenhle znak lodi znám. Kupci z Azure Coast o ní mluví – loď, která nikdy nevozí ryby a vždycky platí zlatem.',
        'Jestli stoupenci vozí krystaly po moři, je to větší, než jsme si mysleli. Napíšu na pobřeží, ať jsou ostražití.',
        'Až budeš silnější, podívej se na Azure Coast sám. Tam ta cesta začíná.'
      ],
      done: ['Z Azure Coast zatím žádná odpověď. To mě znepokojuje víc než špatné zprávy.']
    }
  },
  verdant_hermit_roots: {
    id: 'verdant_hermit_roots',
    title: 'Kořeny z Mechové rokle',
    brief: 'Nasbírej 3× Mechový kořen v Mechové rokli a vrať se za poustevnicí Vesnou.',
    giver: 'Poustevnice Vesna',
    description: 'Poustevnice Vesna vaří odvar proti jedu, který stoupenci dávají do šípů. Potřebuje kořeny, které rostou jen v Mechové rokli.',
    objective: 'Nasbírej 3× Mechový kořen.',
    returnTo: 'Vrať se za Vesnou do Chalupy poustevnice.',
    reward: '40 zlata, 300 XP hrdiny a 150 XP Sběru bylin.',
    region: VF,
    requires: ['verdant_greenwood'],
    rewardGold: 40,
    rewardXp: [heroXp(300), { prof: 'herbalism', amount: 150 }],
    goals: [{ key: 'herb:moss_root', need: 3, text: 'Nasbírej 3× Mechový kořen (Mechová rokle, zelený kruh)', target: { type: 'herbSite', site: 'H22', label: 'Mechová rokle', region: VF }, handIn: 'moss_root' }],
    giverTarget: V_HERMIT,
    flags: flags('verdantRoots'),
    dialog: {
      offer: ['Lovci, které Bram přinesl, měli v ranách jed. Takový jed nedělá žádný pavouk – to je práce lidí.', 'Přines mi tři mechové kořeny z Mechové rokle. Uvařím z nich odvar.'],
      active: ['Mechová rokle je stinné místo v lese. Kořeny poznáš podle zeleného kruhu s lístkem.'],
      ready: ['Krásné, čerstvé kořeny. Les si pamatuje časy, kdy nad ním létali draci – a jejich kořeny pamatují víc než my.'],
      done: ['Odvar zraje. Bez protijedu ale nebude silný.']
    }
  },
  verdant_hermit_brew: {
    id: 'verdant_hermit_brew',
    title: 'Hlas, který nepatří lesu',
    brief: 'Přines poustevnici Vesně 2× Protijed. Uvaří z nich odvar proti jedu stoupenců.',
    giver: 'Poustevnice Vesna',
    description: 'Vesna potřebuje dva protijedy, aby odvar z mechových kořenů zesílila. Pak ti prozradí, co slyší v noci z lesa.',
    objective: 'Přines 2× Protijed.',
    returnTo: 'Přines 2× Protijed Vesně do Chalupy poustevnice.',
    reward: '40 zlata, 400 XP hrdiny a 3× Menší léčivý tonik.',
    region: VF,
    requires: ['verdant_hermit_roots'],
    rewardGold: 40,
    rewardXp: heroXp(400),
    rewardItems: { minor_healing_tonic: 3 },
    rewardLight: 1,
    deliver: { id: 'antidote', qty: 2 },
    giverTarget: V_HERMIT,
    flags: flags('verdantBrew'),
    dialog: {
      offer: ['Ještě dva protijedy a odvar bude hotový. Uvaříš je na alchymistickém stole – nebo je někde kup.'],
      active: ['Dva protijedy. Čisticí byliny a voda, nic víc.'],
      ready: [
        'Teď je odvar silný. Kdo ho vypije, toho jed stoupenců nezabije.',
        'A slib mi něco: v noci slyším z lesa hlas. Volá monstra, a ona jdou. Ten hlas nepatří lesu.',
        'Babička říkala, že stejný hlas slyšeli lidé, když nad lesem naposledy přeletěl černý drak. Dávej na sebe pozor.'
      ],
      done: ['Hlas v noci zesílil. Někdo v úkrytu volá víc a víc monster.']
    }
  },
  verdant_supplies: {
    id: 'verdant_supplies',
    title: 'Zásoby pro vesnici',
    brief: 'Přines Kramáři 3× Cestovní jídlo – vesnici dochází zásoby, vozy z Greenvale nejezdí.',
    giver: 'Kramář',
    description: 'Od té doby, co lovci mizí, se vozy z Greenvale bojí jezdit. Kramář potřebuje jídlo, které vydrží – pro lovce i pro rodiny.',
    objective: 'Přines 3× Cestovní jídlo.',
    returnTo: 'Přines 3× Cestovní jídlo Kramáři ke stánku.',
    reward: '50 zlata, 300 XP hrdiny a 40 XP Diplomacie.',
    region: VF,
    requires: ['verdant_greenwood'],
    rewardGold: 50,
    rewardXp: [heroXp(300), { prof: 'diplomacy', amount: 40 }],
    deliver: { id: 'travel_ration', qty: 3 },
    giverTarget: V_STALL,
    flags: flags('verdantSupplies'),
    dialog: {
      offer: ['Vozy nejezdí a sklad je prázdný. Potřebuju jídlo, co vydrží – cestovní jídlo, tři porce.', 'Uvaříš ho v kuchyni v hostinci. Suroviny ti prodám.'],
      active: ['Cestovní jídlo – mouka, sůl, zelenina a maso. Kuchyně je v hostinci.'],
      ready: ['Tři porce! Dostanou je rodiny zmizelých lovců. Děkuju.'],
      done: ['Lidi se ptají, kdo to jídlo přinesl. Řekl jsem jim, že krotitel z Greenvale.']
    }
  },
  verdant_wagon: {
    id: 'verdant_wagon',
    title: 'Vůz z Greenvale',
    brief: 'Domluv s Trhovkyní v Greenvale, aby zase posílala vozy do Verdant Forest, a vrať se za Kramářem.',
    giver: 'Kramář',
    description: 'Kramář potřebuje, aby vozy z Greenvale zase jezdily. Trhovkyně na tržišti v Greenvale mu dřív posílala zboží každý týden.',
    objective: 'Promluv s Trhovkyní na tržišti v Greenvale.',
    returnTo: 'Vrať se za Kramářem ke stánku ve Verdant Forest.',
    reward: '60 zlata, 300 XP hrdiny a 40 XP Diplomacie.',
    region: VF,
    requires: ['verdant_supplies'],
    rewardGold: 60,
    rewardXp: [heroXp(300), { prof: 'diplomacy', amount: 40 }],
    visit: { building: 'greenvale_market', npc: 'Trhovkyně', lines: [
      'Kramář z Verdant Forest? Ten pořád žije? Báli jsme se tam vozy posílat.',
      'Když tam teď chodíš ty a pavouci od cest zmizeli, pošlu vůz hned zítra. Vyřiď mu to.'
    ] },
    objectiveTarget: B('greenvale_market', 'Tržiště – potraviny', GV, true),
    giverTarget: V_STALL,
    flags: flags('verdantWagon'),
    dialog: {
      offer: ['Jedna porce zásob nestačí. Potřebuju, aby vozy zase jezdily.', 'Trhovkyně v Greenvale mi dřív posílala zboží. Promluv s ní – tobě uvěří.'],
      active: ['Trhovkyně má stánek s potravinami na náměstí v Greenvale.'],
      ready: ['Vůz zítra? To je nejlepší zpráva za celý měsíc! Tady máš – a u mě budeš mít vždycky slevu na slovo.'],
      done: ['Vozy jezdí. Vesnice zase dýchá.']
    }
  },
  verdant_wanderer_song: {
    id: 'verdant_wanderer_song',
    title: 'Poutníkova píseň',
    brief: 'Ochoč Forest Sprite (Louka u brány, Východní mýtina) a vrať se za Poutníkem do hostince.',
    giver: 'Poutník',
    description: 'Poutník v hostinci tvrdí, že lesní skřítci zpívají, když jsou s někým, komu věří. Chce to slyšet na vlastní uši.',
    objective: 'Ochoč Forest Sprite.',
    returnTo: 'Vrať se za Poutníkem do hostince.',
    reward: '40 zlata, 300 XP hrdiny a 2× Basic Soul Crystal.',
    region: VF,
    requires: ['verdant_greenwood'],
    rewardGold: 40,
    rewardXp: heroXp(300),
    rewardItems: { basic_crystal: 2 },
    goals: [{ key: 'tame:forest_sprite', need: 1, text: 'Ochoč Forest Sprite (Louka u brány, Východní mýtina)', target: meadow('verdant_gate_meadow', 'Louka u brány', 'forest_sprite', VF) }],
    giverTarget: V_TAVERN,
    flags: flags('verdantSprite'),
    dialog: {
      offer: ['Prý lesní skřítci zpívají, jen když jsou s někým, komu věří. Já to nikdy neslyšel.', 'Ty umíš krotit, ne? Ochoč jednoho a přijď mi ho ukázat.'],
      active: ['Skřítky najdeš u brány do lesa a na Východní mýtině. Nejdřív je oslab, pak krystal.'],
      ready: [
        'Slyšíš to? Zpívá! Tak přece. Skutečná síla není v ovládání, ale v důvěře – to mi kdysi řekl jeden starý krotitel.',
        // Příběh: letmá vzpomínka hrdiny na ukolébavku (celá je vyrytá v Opuštěné chatě ve Stonehelmu).
        { who: 'Ty (v duchu)', text: '(Ta melodie… Znám ji. Tma, teplo, tichý ženský hlas: „…hvězdy bdí…“ Víc si nevybavím.)' },
        { who: 'Ty (v duchu)', text: '(Nikomu o tom neřeknu. Je to jen písnička.)' },
        'Vezmi si tyhle krystaly. Já je stejně nikdy nepoužiju.'
      ],
      done: ['Ta písnička mi zní v hlavě celý den.']
    }
  },
  verdant_orders_mage: {
    id: 'verdant_orders_mage',
    title: 'Pečeť temného plamene',
    brief: 'Přines Rozkaz stoupenců Mágovi do Hvězdárny v Greenvale.',
    giver: 'Mág v Hvězdárně',
    description: 'Bram poznal, že rozkaz z tábora nepíše obyčejný lapka. Pečeť temného plamene musí vidět Mág.',
    objective: 'Přines Rozkaz stoupenců Mágovi.',
    returnTo: 'Přines Rozkaz stoupenců Mágovi do Hvězdárny.',
    reward: '60 zlata a 500 XP hrdiny navíc.',
    region: GV,
    requires: ['verdant_follower_camp'],
    autoFollowUp: true,
    rewardGold: 60,
    rewardXp: heroXp(500),
    rewardLight: 1,
    deliver: { id: 'follower_orders', qty: 1 },
    giverTarget: G_OBSERVATORY,
    flags: flags('verdantOrders'),
    dialog: {
      offer: ['Přinesl jsi něco z Verdant Forest?'],
      active: ['Bram ti dal rozkaz? Přines mi ho.'],
      ready: [
        // Mág si oddechne: stoupenci jdou po střepu, ne po něm. Kdo je hrdina, pořád neví.
        // O původu hrdiny tu nesmí padnout ani slovo (dozví se ho až ve Stonehelmu).
        'Ukaž… „Nositel zlatého střepu je v Greenvale. Získejte střep, nositele zabijte.“',
        '…Jdou po střepu. Jen po střepu.',
        'Pán, o kterém píšou, je temný drak. Ta stará pohádka, co jsem ti vyprávěl… Bojím se, že to není jen pohádka.',
        'Nesmí dojít až do Greenvale. Jestli jsou v lese další, najdi je dřív, než najdou oni tebe.',
        'Rozkaz si nechám a budu ho studovat. Ty buď ostražitý – teď už vědí, kde tě hledat.'
      ],
      done: ['Pořád studuji ten rozkaz. Pečeť temného plamene… takovou jsem viděl jen ve spisech o Ohnivém drakovi.']
    }
  },
  verdant_last_trace: {
    id: 'verdant_last_trace',
    title: 'Poslední stopa',
    brief: 'Přines Lovecké známky z tábora stoupenců Martě.',
    giver: 'Marta',
    description: 'V táboře stoupenců jsi našel lovecké známky zmizelých lovců. Po lovcích samotných nezůstalo nic jiného. Marta by je měla dostat.',
    objective: 'Přines Lovecké známky Martě.',
    returnTo: 'Přines Lovecké známky Martě do Martina domu.',
    reward: '100 zlata a 700 XP hrdiny navíc.',
    region: VF,
    requires: ['verdant_follower_camp'],
    // Až po komiksu Stín křídel (první příchod do Verdant Forest po Pečeti temného plamene) –
    // Marta na ten stín v rozhovoru navazuje.
    requiresFlags: ['wingShadowComic'],
    rewardGold: 100,
    rewardXp: heroXp(700),
    rewardLight: 2,
    deliver: { id: 'hunter_tags', qty: 1 },
    giverTarget: V_MARTA,
    flags: flags('verdantLastTrace'),
    dialog: {
      offer: ['Byl jsi v táboře? Řekni mi pravdu.'],
      active: ['Jestli jsi v táboře něco našel… přines mi to.'],
      ready: [
        'Jeho známka… a obou bratrů. Víc nezbylo, viď?',
        'Pověsíme je v hostinci nad krbem. Ať si je pamatuje každý, kdo jde do lesa.',
        'Děkuju. Kdyby nebylo tebe, čekala bych u okna do smrti.',
        'A ten stín nad lesem… viděl jsi ho taky, že? Celý les na okamžik ztichl, jako by nad korunami přeletěla obrovská křídla. Babička by řekla, že se vrací.'
      ],
      done: ['Známky visí nad krbem v hostinci. Lidi se u nich zastavují.']
    }
  }
};

export const STORY_SIDE_QUESTS = { ...GREENVALE_SIDE_QUESTS, ...VERDANT_QUESTS };
