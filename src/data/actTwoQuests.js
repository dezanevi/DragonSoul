// Kostra příběhu úr. 40–70 (dokument Příběh – „Kostra úr. 40–70“). Návrh k společnému dopracování:
// texty jsou zatím krátké, cutscény (comicRequest) čekají na obrázky.
//
//   40     Rytíř smrti utekl. Mág je nervózní, skoro řekne pravdu, ale má strach – pošle hrdinu
//          do hlavního města Skyreach Citadel, nejlepšího zdroje informací (starosta Aldric).
//   40–52  Skyreach: 5 postav, u každé „přines“, „vyřiď“ a „udělej“ (pochůzky vedou i do
//          Frostlands a Azure Coast – ledová jeskyně s duchem draka Vody, pašeráci duší).
//   52     Starosta: stoupenci platí zlatem a usídlili se ve třech slujích ve Skyreach.
//   52–58  Tři sluje v libovolném pořadí. Poslední stoupenec prozradí, že tu byl Rytíř smrti
//          a odešel na Mystic Isles.
//   58–65  Mystic Isles: hrdina Rytíře skoro dostihne, jejich oči se střetnou (cutscéna), ale
//          ostrovy jsou matoucí – než se doteleportuje na správný ostrov, rytíř uprchne.
//   65–70  Mág → Shadow Realm. Souboj s Rytířem smrti na úr. 70 (pravda a rozhodnutí o jeho
//          osudu přijdou s dalším dílem kostry).
//
// Vlastnosti úkolů navíc (QuestSystem / BattleScene):
//   autoComplete – úkol se po splnění odevzdá sám (bez cesty zpět), sleduje se jako hlavní.
//   waitRequires – followUp se zadá, až jsou hotové všechny úkoly z requires (tři sluje).
//   caveBattle.lastGroup / lastNotes – repliky, když je to poslední sluj ze skupiny.
//   comicRequest – popis chybějící cutscény (jen poznámka, hra ji zatím nepřehrává).
// Texty: t(česky, anglicky) – angličtina se sbírá do EN_ACT_TWO (src/i18n/en.js).

const EN = {};
export const EN_ACT_TWO = EN;
const t = (cz, en) => { EN[cz] = en; return cz; };
const L = (...pairs) => pairs.map((p) => (typeof p === 'string' ? p : p.who ? p : t(p[0], p[1])));
const N = (...pairs) => L(...pairs).map((x) => (typeof x === 'string' ? x : x.text)); // poznámky po souboji jsou jen řetězce
const think = (cz, en) => ({ who: 'Ty (v duchu)', text: t(cz, en) });

const GV = 'Greenvale';
const SH = 'Stonehelm Range';
const SC = 'Skyreach Citadel';
const FR = 'Frostlands';
const AZ = 'Azure Coast';
const MI = 'Mystic Isles';
const SR = 'Shadow Realm';

const B = (id, label, region, interaction = false) => ({ type: 'building', id, label: t(...label), ...(region ? { region } : {}), ...(interaction ? { interaction: true } : {}) });
const flags = (key) => ({ accepted: `${key}Accepted`, objective: `${key}Ready`, completed: `${key}Done` });
const meadow = (zone, label, species, region) => ({ type: 'meadow', zone, label, ...(species ? { species } : {}), ...(region ? { region } : {}) });
const heroXp = (amount) => ({ prof: 'hero', amount });
const reward = (gold, xp) => t(`${gold} zlata a ${xp} XP hrdiny navíc.`, `${gold} gold and ${xp} bonus hero XP.`);

// ------------------------------------------------------------------ postavy ve Skyreach
export const SC_NPC = {
  mayor: t('Starosta Aldric', 'Mayor Aldric'),
  courier: t('Kurýrka Lada', 'Lada the Courier'),
  storyteller: t('Stará vypravěčka', 'Old Storyteller'),
  astronomer: t('Hvězdář Orin', 'Orin the Astronomer'),
  smith: t('Kovář Dalibor', 'Dalibor the Smith'),
  alchemist: t('Alchymistka Ilona', 'Ilona the Alchemist'),
  hunter: t('Lovec Radek', 'Radek the Hunter')
};
export const SC_TITLES = {
  hall: t('Radnice Skyreach', 'Skyreach Town Hall'),
  tavern: t('Hostinec U Nebeské brány', 'Sky Gate Inn'),
  observatory: t('Hvězdárna Skyreach', 'Skyreach Observatory'),
  smithy: t('Kovárna pod citadelou', 'Smithy below the Citadel'),
  alchemist: t('Alchymistka z citadely', 'Citadel Alchemist'),
  lodge: t('Lovecký dům', 'Hunting Lodge')
};
export const SC_NPC_LINES = {
  mayor: L(['Skyreach Citadel je srdce Aurie. Kdo chce něco vědět, přijde sem – a kdo chce něco skrýt, taky.', 'Skyreach Citadel is the heart of Auria. Whoever wants to know something comes here – and whoever wants to hide something, too.']),
  courier: L(['Nosím zprávy do všech koutů Aurie. Za poslední měsíc se jich ztratilo víc než za celý rok.', 'I carry messages to every corner of Auria. More of them went missing last month than in a whole year.']),
  storyteller: L(['Za mých mladých let se tu zpívalo o čtyřech dracích. Dneska děti znají jen jejich jména.', 'When I was young, people here sang of four dragons. Today children only know their names.'],
    ['Drak Vzduchu prý dodnes krouží nad citadelou. Jen ho nikdo nevidí.', 'They say the Air dragon still circles above the citadel. Only nobody can see it.']),
  astronomer: L(['Hvězdy nad Skyreach jsou jasnější než kdekoli jinde. A poslední dobou… neklidné.', 'The stars above Skyreach are brighter than anywhere else. And lately… restless.']),
  smith: L(['Horská ruda, nebeský vítr a pořádná výheň. Výheň ti půjčím – kov si ukuj sám.', 'Mountain ore, sky wind and a proper forge. I will lend you the forge – forge the metal yourself.']),
  alchemist: L(['Vzduch tady nahoře je řídký, ale byliny z nebeských luk mají sílu jako nikde jinde.', 'The air up here is thin, but herbs from the sky meadows are stronger than anywhere else.']),
  hunter: L(['Harpyje, bouřňáci a výš na východě gryfové. Kdo tu loví, musí se dívat i nahoru.', 'Harpies, thunderkites and further east griffins. Whoever hunts here has to look up, too.'])
};

const SC_HALL = B('skyreach_town_hall_1', ['Radnice', 'Town Hall'], SC);
const SC_TAVERN = B('skyreach_tavern_1', ['Hostinec', 'Tavern'], SC);
const SC_OBSERVATORY = B('skyreach_observatory_1', ['Hvězdárna', 'Observatory'], SC);
const SC_SMITHY = B('skyreach_smithy_1', ['Kovárna', 'Smithy'], SC);
const SC_ALCHEMIST = B('skyreach_alchemist_1', ['Alchymista', 'Alchemist'], SC);
const SC_LODGE = B('skyreach_hunter_lodge_1', ['Lovecký dům', 'Hunting Lodge'], SC);
const G_OBSERVATORY = B('greenvale_observatory', ['Hvězdárna', 'Observatory'], GV);

// Jeskyně (vchody v mapách: Skyreach ručně, Mystic Isles ručně, Shadow Realm z auria.js – cave).
const CAVE_NORTH = { region: SC, x: 100, y: 13 };
const CAVE_SOUTH = { region: SC, x: 89, y: 102 };
const CAVE_WEST = { region: SC, x: 10, y: 70 };
const FROST_CAVE = { region: FR, x: 87, y: 21 };
const AZURE_CAVE = { region: AZ, x: 17, y: 22 };
const MIST_CAVE = { region: MI, x: 64, y: 98 };
const ASTRAL_CAVE = { region: MI, x: 70, y: 24 };
const SHADOW_CAVE = { region: SR, x: 69, y: 49 };

// Předměty příběhu (items.js je přidá do hry).
export const ACT_TWO_ITEMS = [
  ['frost_tear', t('Slza ledu', 'Tear of Ice'), t('Průzračný krystal z ledové jeskyně ve Frostlands. Uvnitř se pomalu vlní voda, která nikdy nezamrzne.', 'A clear crystal from the ice cave in the Frostlands. Water that never freezes slowly ripples inside.'), 'icons01_039', 'epic'],
  ['black_wax_crate', t('Bedna s černým voskem', 'Crate Sealed with Black Wax'), t('Těžká bedna pašeráků duší z jeskyně na Azure Coast. Pečeť z černého vosku, uvnitř krystalové střepy.', 'A heavy crate of the soul smugglers from a cave on the Azure Coast. A black wax seal, crystal shards inside.'), 'icons01_027', 'rare'],
  ['follower_pay_ledger', t('Výplatní kniha stoupenců', "Followers' Pay Ledger"), t('Kniha ze Severní sluje. Jména, částky v zlatě a znak temného plamene u každého zápisu.', 'A book from the Northern Hollow. Names, sums in gold and the dark flame sign by every entry.'), 'icons01_028', 'rare'],
  ['follower_banner', t('Prapor temného plamene', 'Banner of the Dark Flame'), t('Roztržený prapor ze Západní sluje. Černé plátno, purpurový plamen.', 'A torn banner from the Western Hollow. Black cloth, a purple flame.'), 'icons01_029', 'rare'],
  ['follower_gold_chest', t('Truhlička se zlatem stoupenců', "Followers' Gold Chest"), t('Truhlička z Jižní sluje. Mince ražené v dávno zaniklém království.', 'A small chest from the Southern Hollow. Coins minted in a kingdom long gone.'), 'icons01_027', 'rare'],
  ['mist_follower_mask', t('Maska z Mlžného ostrůvku', 'Mask from the Misty Islet'), t('Stříbrná maska stoupence z jeskyně na Mlžném ostrůvku. Zevnitř je studená jako led.', 'A silver follower mask from the cave on the Misty Islet. Cold as ice on the inside.'), 'icons01_031', 'epic'],
  ['dk_helm_shard', t('Úlomek černé helmy', 'Shard of a Black Helm'), t('Kus helmy s korunou, který Rytíř smrti ztratil na Astrálním ostrově. Okraje ještě hřejí.', 'A piece of the crowned helm the Death Knight lost on the Astral Isle. The edges are still warm.'), 'icons01_031', 'epic'],
  ['dk_broken_sword', t('Zlomený meč Rytíře smrti', "The Death Knight's Broken Sword"), t('Čepel s vybledlým zlatým lvem u záštity. Zlomila se v souboji ve Stínové říši.', 'A blade with a faded golden lion at the guard. It broke in the fight in the Shadow Realm.'), 'icons01_046', 'legendary']
];

// Pochůzka „vyřiď“: návštěva postavy v jiné budově, pak zpět k zadavateli.
const errand = (id, key, giverName, giverTarget, region, { title, brief, description, objective, visit, offer, active, ready, done, gold = 150, xp = 1700, requires = ['sc_arrival'] }) => ({
  id, title: t(...title), brief: t(...brief), giver: giverName, description: t(...description), objective: t(...objective),
  returnTo: t(`Vrať se za postavou ${giverName}.`, `Return to ${EN[giverName] ?? giverName}.`),
  reward: reward(gold, xp), region, requires, rewardGold: gold, rewardXp: heroXp(xp),
  visit: { building: visit.building, npc: visit.npc, lines: L(...visit.lines) },
  giverTarget, objectiveTarget: B(visit.building, visit.label, visit.region, true), flags: flags(key),
  dialog: { offer: L(...offer), active: L(...active), ready: L(...ready), done: L(...done) }
});
// „Přines“: odevzdání předmětů (deliver – při odevzdání se odeberou).
const fetchQuest = (id, key, giverName, giverTarget, { title, brief, description, objective, item, qty, target, offer, active, ready, done, gold = 150, xp = 1600 }) => ({
  id, title: t(...title), brief: t(...brief), giver: giverName, description: t(...description), objective: t(...objective),
  returnTo: t(`Přines předměty postavě ${giverName}.`, `Bring the items to ${EN[giverName] ?? giverName}.`),
  reward: reward(gold, xp), region: target.region ?? SC, requires: ['sc_arrival'], rewardGold: gold, rewardXp: heroXp(xp),
  deliver: { id: item, qty }, giverTarget, objectiveTarget: target, flags: flags(key),
  dialog: { offer: L(...offer), active: L(...active), ready: L(...ready), done: L(...done) }
});
// „Udělej“: poražení monster (goals defeat).
const hunt = (id, key, giverName, giverTarget, { title, brief, description, goals, offer, active, ready, done, gold = 200, xp = 2300 }) => ({
  id, title: t(...title), brief: t(...brief), giver: giverName, description: t(...description),
  objective: t(...brief), returnTo: t(`Vrať se za postavou ${giverName}.`, `Return to ${EN[giverName] ?? giverName}.`),
  reward: reward(gold, xp), region: goals[0].target?.region ?? SC, requires: ['sc_arrival'], rewardGold: gold, rewardXp: heroXp(xp),
  goals: goals.map((g) => ({ ...g, text: t(...g.text) })), giverTarget, flags: flags(key),
  dialog: { offer: L(...offer), active: L(...active), ready: L(...ready), done: L(...done) }
});

const { mayor: MAYOR, courier: LADA, astronomer: ORIN, smith: DALIBOR, alchemist: ILONA, hunter: RADEK } = SC_NPC;
const CITY_QUESTS = ['sc_lada_fetch', 'sc_lada_errand', 'sc_lada_task', 'sc_orin_fetch', 'sc_orin_errand', 'sc_orin_task',
  'sc_dalibor_fetch', 'sc_dalibor_errand', 'sc_dalibor_task', 'sc_ilona_fetch', 'sc_ilona_errand', 'sc_ilona_task',
  'sc_radek_fetch', 'sc_radek_errand', 'sc_radek_task'];
export const SC_CAVE_QUESTS = ['sc_cave_north', 'sc_cave_south', 'sc_cave_west'];

// Úkoly postav ve městě (InteriorScene – spot.quests).
export const SC_QUESTS_BY_NPC = {
  mayor: ['sc_mayor_trust', ...SC_CAVE_QUESTS], // sc_arrival = návštěva (quest.visit)
  courier: ['sc_lada_fetch', 'sc_lada_errand', 'sc_lada_task'],
  astronomer: ['sc_orin_fetch', 'sc_orin_errand', 'sc_orin_task'],
  smith: ['sc_dalibor_fetch', 'sc_dalibor_errand', 'sc_dalibor_task'],
  alchemist: ['sc_ilona_fetch', 'sc_ilona_errand', 'sc_ilona_task'],
  hunter: ['sc_radek_fetch', 'sc_radek_errand', 'sc_radek_task']
};
// Hlášky zavřených oblastí (RegionSystem.REGION_REQUIREMENTS).
export const REGION_TEXTS = {
  skyreach: t('Do hlavního města tě zatím nic nevede. Nejdřív dokonči příběh v Sandwraith Wastes.', 'Nothing leads you to the capital yet. First finish the story in the Sandwraith Wastes.'),
  frost: t('Do Frostlands zatím nemáš proč jít. Lidé ve Skyreach Citadel tě tam pošlou s pochůzkou.', 'You have no reason to go to the Frostlands yet. The people of Skyreach Citadel will send you there on an errand.'),
  azure: t('Na Azure Coast zatím nemáš proč jít. Lidé ve Skyreach Citadel tě tam pošlou s pochůzkou.', 'You have no reason to go to the Azure Coast yet. The people of Skyreach Citadel will send you there on an errand.'),
  mystic: t('Na Mystic Isles tě zatím nic nevede. Nejdřív najdi stopu Rytíře smrti ve Skyreach Citadel.', 'Nothing leads you to the Mystic Isles yet. First find the trail of the Death Knight in Skyreach Citadel.'),
  shadow: t('Brána do Stínové říše je zavřená. Nejdřív promluv s Mágem.', 'The gate to the Shadow Realm is closed. First talk to the Mage.')
};
// Pochůzky, které otevřou Frostlands / Azure Coast (RegionSystem – anyFlag přijetí úkolu).
export const FROST_ERRAND_FLAGS = ['scLadaErrandAccepted', 'scOrinFetchAccepted', 'scOrinTaskAccepted', 'scDaliborFetchAccepted', 'scDaliborTaskAccepted', 'scRadekErrandAccepted'];
export const AZURE_ERRAND_FLAGS = ['scOrinErrandAccepted', 'scIlonaFetchAccepted', 'scIlonaErrandAccepted', 'scIlonaTaskAccepted'];

const followerCave = (cave, label, levels, monsters, item, notes) => ({
  ...cave, recommendedLevel: levels[0], levelLabel: `${levels[0]}–${levels[1]}`,
  monsters: monsters.map(([species, level, name, boss]) => [species, level, ...(name ? [t(...name)] : []), ...(boss ? [true] : [])]),
  item, notes: N(...notes),
  lastGroup: SC_CAVE_QUESTS,
  lastNotes: N(
    ['Poslední stoupenec se opře o stěnu a chraplavě se zasměje:', 'The last follower leans against the wall and laughs hoarsely:'],
    ['„Jdeš pozdě… Rytíř smrti tu byl. Vzal zlato a odešel na Mystic Isles. Na ostrovech ho nenajdeš… nikdy.“', '"You are too late… The Death Knight was here. He took the gold and left for the Mystic Isles. You will never find him on the islands… never."'],
    think('(Mystic Isles. Loď tam jezdí z přístavu na Azure Coast.)', '(The Mystic Isles. A ship goes there from the harbour on the Azure Coast.)')
  )
});

export const ACT_TWO_QUESTS = {
  // ------------------------------------------------------------------ úr. 40: Mág a cesta do hlavního města
  sc_mage_fear: {
    id: 'sc_mage_fear',
    title: t('Mágův strach', "The Mage's Fear"),
    brief: t('Rytíř smrti utekl a ty nevíš, kde začít. Promluv s Mágem v Hvězdárně.', 'The Death Knight fled and you do not know where to start. Talk to the Mage in the Observatory.'),
    giver: 'Mág v Hvězdárně',
    description: t('Po střetu v poušti nemáš žádnou stopu. Mág řekl, že tě bude potřebovat – a krystaly v jeho pracovně se chvějí čím dál víc.', 'After the clash in the desert you have no trail. The Mage said he would need you – and the crystals in his study tremble more and more.'),
    objective: t('Promluv s Mágem v Hvězdárně.', 'Talk to the Mage in the Observatory.'),
    returnTo: t('Promluv s Mágem v Hvězdárně.', 'Talk to the Mage in the Observatory.'),
    reward: reward(100, 1000),
    region: GV,
    requires: ['sandwraith_report'],
    objectiveCheck: () => true,
    rewardGold: 100,
    rewardXp: heroXp(1000),
    followUp: 'sc_arrival',
    giverTarget: G_OBSERVATORY,
    flags: flags('scMage'),
    dialog: {
      offer: L(['Nevíš, kde ho hledat? Já… taky ne.', "You don't know where to look for him? I… don't either."]),
      active: L(['Sedni si. Musím ti něco říct.', 'Sit down. I have to tell you something.']),
      ready: L(
        ['Když tvůj střep zazářil zlatě… už jsem tu záři jednou viděl. Před mnoha lety. U ženy, která…', 'When your shard shone gold… I had seen that glow once before. Many years ago. On a woman who…'],
        ['Mág zmlkne a dlouho hledí do krystalové koule.', 'The Mage falls silent and stares into the crystal ball for a long time.'],
        ['Ne. Na to teď není čas. Jdi do Skyreach Citadel – do hlavního města. Tam se sbíhají zprávy z celé Aurie.', 'No. There is no time for that now. Go to Skyreach Citadel – the capital. News from all of Auria gathers there.'],
        ['Najdi starostu Aldrica. Jestli o Rytíři smrti někdo něco ví, dozví se to on.', 'Find Mayor Aldric. If anyone knows anything about the Death Knight, he will hear of it.'],
        think('(Co chtěl říct? Ruce se mu zase třesou. A tentokrát se mi ani nepodíval do očí.)', '(What did he want to say? His hands are shaking again. And this time he did not even look me in the eye.)')
      ),
      done: L(['Skyreach Citadel. Starosta Aldric. Běž – a dávej pozor, komu věříš.', 'Skyreach Citadel. Mayor Aldric. Go – and be careful whom you trust.'])
    }
  },
  sc_arrival: {
    id: 'sc_arrival',
    title: t('Hlavní město', 'The Capital'),
    brief: t('Zajdi za starostou Aldricem do Radnice ve Skyreach Citadel.', 'Visit Mayor Aldric in the Town Hall of Skyreach Citadel.'),
    giver: 'Mág v Hvězdárně',
    description: t('Skyreach Citadel je hlavní město Aurie a nejlepší zdroj informací. Starosta Aldric ví, co se v zemi děje.', 'Skyreach Citadel is the capital of Auria and the best source of information. Mayor Aldric knows what is going on in the land.'),
    objective: t('Promluv se starostou Aldricem (Skyreach Citadel, Radnice).', 'Talk to Mayor Aldric (Skyreach Citadel, Town Hall).'),
    returnTo: t('Promluv se starostou Aldricem.', 'Talk to Mayor Aldric.'),
    reward: reward(100, 1200),
    region: SC,
    requires: ['sc_mage_fear'],
    rewardGold: 100,
    rewardXp: heroXp(1200),
    completeOnVisit: true,
    visit: { building: 'skyreach_town_hall_1', npc: MAYOR, lines: L(
      ['Mág z Greenvale? Pamatuju si ho. Kdysi tu býval častěji.', 'The Mage from Greenvale? I remember him. He used to come here more often.'],
      ['Rytíř smrti… O tom se tu šeptá. Ale šeptat a vědět jsou dvě různé věci.', 'The Death Knight… People whisper about him here. But whispering and knowing are two different things.'],
      ['Informace se ve Skyreach nedávají zadarmo. Pomoz mým lidem – kurýrce, hvězdáři, kováři, alchymistce a lovci. Až ti budou věřit oni, budu ti věřit i já.', 'Information is not given for free in Skyreach. Help my people – the courier, the astronomer, the smith, the alchemist and the hunter. When they trust you, so will I.']
    ) },
    giverTarget: G_OBSERVATORY,
    objectiveTarget: B('skyreach_town_hall_1', ['Radnice', 'Town Hall'], SC, true),
    flags: flags('scArrival'),
    dialog: {
      offer: L(['Starosta Aldric sedí v Radnici uprostřed citadely.', 'Mayor Aldric sits in the Town Hall in the middle of the citadel.']),
      active: L(['Skyreach Citadel leží za Stonehelmem. Radnice je uprostřed města.', 'Skyreach Citadel lies beyond Stonehelm. The Town Hall is in the middle of the city.']),
      ready: L(['Byl jsi u Aldrica?', 'Have you been to Aldric?']),
      done: L(['Lidé ve Skyreach jsou hrdí. Získat jejich důvěru chce čas.', 'The people of Skyreach are proud. Earning their trust takes time.'])
    }
  },

  // ------------------------------------------------------------------ úr. 40–52: lidé ve Skyreach
  sc_lada_fetch: fetchQuest('sc_lada_fetch', 'scLadaFetch', LADA, SC_TAVERN, {
    title: ['Brky pro kurýry', 'Quills for the Couriers'],
    brief: ['Přines Ladě 4× Harpyjní pírko.', 'Bring Lada 4 Harpy Feathers.'],
    description: ['Kurýrům došly brky na psaní zpráv. Harpyjní pírka jsou nejlepší – a harpyjí je na nebeských loukách dost.', 'The couriers ran out of quills. Harpy feathers are the best – and there are plenty of harpies on the sky meadows.'],
    objective: ['Získej 4× Harpyjní pírko (harpyje na nebeských loukách).', 'Get 4 Harpy Feathers (harpies on the sky meadows).'],
    item: 'mat_harpyjni_pirko', qty: 4, target: meadow('skyreach-citadel_meadow_1', 'Severní nebeská louka', 'harpy', SC),
    offer: [['Bez brků nenapíšu ani řádek. Přineseš mi čtyři harpyjní pírka?', 'Without quills I cannot write a line. Will you bring me four harpy feathers?']],
    active: [['Harpyje létají na Severní nebeské louce.', 'Harpies fly over the Northern Sky Meadow.']],
    ready: [['Výborně, to vydrží na sto dopisů.', 'Excellent, that will last a hundred letters.']],
    done: [['Zprávy zase běží. Díky tobě.', 'The messages run again. Thanks to you.']]
  }),
  sc_lada_errand: errand('sc_lada_errand', 'scLadaErrand', LADA, SC_TAVERN, FR, {
    title: ['Dopis do Frostlands', 'A Letter to the Frostlands'],
    brief: ['Doruč dopis Lovci kožešin v hostinci ve Frostlands.', 'Deliver a letter to the Fur Hunter at the inn in the Frostlands.'],
    description: ['Kurýr, který nosil zprávy do Frostlands, se nevrátil. Lada potřebuje, aby dopis došel – a aby zjistil, co se stalo.', 'The courier who carried messages to the Frostlands never returned. Lada needs the letter delivered – and to learn what happened.'],
    objective: ['Promluv s Lovcem kožešin (Frostlands, Hostinec U Zamrzlého potoka).', 'Talk to the Fur Hunter (Frostlands, Frozen Brook Inn).'],
    visit: { building: 'frostlands_tavern', npc: 'Lovec kožešin', label: ['Hostinec U Zamrzlého potoka', 'Frozen Brook Inn'], region: FR,
      lines: [['Dopis ze Skyreach? Konečně. Váš kurýr tudy prošel před dvěma týdny – a šel na sever, k ledovcům.', 'A letter from Skyreach? At last. Your courier came through two weeks ago – and went north, to the glaciers.'],
        ['Za ním šli tři muži v tmavých pláštích. Platili tu zlatem, jaké jsem v životě neviděl.', 'Three men in dark cloaks followed him. They paid here with gold like I have never seen.']] },
    offer: [['Dopis musí do Frostlands. A jestli zjistíš, kam zmizel můj kurýr, budu ti dlužná.', 'The letter must go to the Frostlands. And if you find out where my courier went, I will owe you.']],
    active: [['Lovec kožešin sedává v hostinci U Zamrzlého potoka.', 'The Fur Hunter sits at the Frozen Brook Inn.']],
    ready: [['Muži v pláštích a cizí zlato… To se mi nelíbí.', 'Men in cloaks and foreign gold… I do not like that.']],
    done: [['Kurýra hledají lovci ze severu. Snad ho najdou živého.', 'Hunters from the north are searching for the courier. I hope they find him alive.']]
  }),
  sc_lada_task: hunt('sc_lada_task', 'scLadaTask', LADA, SC_TAVERN, {
    title: ['Bezpečné cesty', 'Safe Roads'],
    brief: ['Poraz 5 bouřňáků, kteří napadají kurýry.', 'Defeat 5 thunderkites attacking the couriers.'],
    description: ['Bouřňáci se slétají nad cestami a útočí na každého, kdo nese brašnu. Kurýři se bojí vyjít.', 'Thunderkites gather over the roads and attack anyone carrying a satchel. The couriers are afraid to go out.'],
    goals: [{ key: 'defeat:thunderkite', need: 5, text: ['Poraz bouřňáky (Jihozápadní nebeská louka)', 'Defeat thunderkites (Southwestern Sky Meadow)'], target: meadow('skyreach-citadel_meadow_4', 'Jihozápadní nebeská louka', 'thunderkite', SC) }],
    offer: [['Bouřňáci se zbláznili. Dřív se lidem vyhýbali, teď útočí. Jako by je něco hnalo.', 'The thunderkites have gone mad. They used to avoid people, now they attack. As if something drives them.']],
    active: [['Nejvíc jich je na Jihozápadní nebeské louce.', 'Most of them are on the Southwestern Sky Meadow.']],
    ready: [['Kurýři zase chodí. Lidé ve městě o tobě začínají mluvit.', 'The couriers walk again. People in the city are starting to talk about you.']],
    done: [['Cesty jsou klidnější. Zatím.', 'The roads are calmer. For now.']]
  }),

  sc_orin_fetch: fetchQuest('sc_orin_fetch', 'scOrinFetch', ORIN, SC_OBSERVATORY, {
    title: ['Vodní jádra', 'Water Cores'],
    brief: ['Přines Orinovi 3× Vodní jádro z Frostlands.', 'Bring Orin 3 Water Cores from the Frostlands.'],
    description: ['Hvězdář staví přístroj, který měří chvění magie. Potřebuje vodní jádra z elementálů na sněžných pláních Frostlands.', 'The astronomer is building a device that measures the trembling of magic. He needs water cores from the elementals on the snowfields of the Frostlands.'],
    objective: ['Získej 3× Vodní jádro (vodní elementálové ve Frostlands).', 'Get 3 Water Cores (water elementals in the Frostlands).'],
    item: 'mat_vodni_jadro', qty: 3, target: meadow('frostlands_meadow_1', 'Jižní sněžná pláň', 'water_elemental', FR),
    offer: [['Magie ve světě se chvěje. Chci vědět jak moc – a odkud. Na to potřebuji tři vodní jádra.', 'The magic in the world is trembling. I want to know how much – and from where. For that I need three water cores.']],
    active: [['Vodní elementálové žijí na Jižní sněžné pláni ve Frostlands.', 'Water elementals live on the Southern Snowfield in the Frostlands.']],
    ready: [['Výborně. Přístroj už ukazuje… na severovýchod. A pak taky na moře.', 'Excellent. The device already points… northeast. And also out to sea.']],
    done: [['Ručička se chvěje víc každou noc.', 'The needle trembles more every night.']]
  }),
  sc_orin_errand: errand('sc_orin_errand', 'scOrinErrand', ORIN, SC_OBSERVATORY, AZ, {
    title: ['Lodě s černým voskem', 'Ships with Black Wax'],
    brief: ['Zeptej se starého kapitána Albrechta na Azure Coast na lodě s černým voskem.', 'Ask old Captain Albrecht on the Azure Coast about the ships with black wax.'],
    description: ['Orinův přístroj ukazuje i na moře. Starý kapitán Albrecht zná každou loď, která připluje na Azure Coast.', "Orin's device also points out to sea. Old Captain Albrecht knows every ship that comes to the Azure Coast."],
    objective: ['Promluv se Starým kapitánem Albrechtem (Azure Coast, Dům starého kapitána).', "Talk to Old Captain Albrecht (Azure Coast, Old Captain's House)."],
    visit: { building: 'azure_house', npc: 'Starý kapitán Albrecht', label: ['Dům starého kapitána', "Old Captain's House"], region: AZ,
      lines: [['Lodě s černým voskem? Připlouvají v noci a nakládají bedny do jeskyně na severozápadě pobřeží.', 'Ships with black wax? They come at night and carry crates into a cave on the northwest coast.'],
        ['Obchodníci, co je doprovázejí, jsou krásní jako sen. A oči mají jako uhlíky.', 'The merchants who escort them are beautiful as a dream. And their eyes are like embers.']] },
    offer: [['Přístroj ukazuje na moře. Starý kapitán Albrecht na Azure Coast ví o každé lodi. Zeptej se ho.', 'The device points out to sea. Old Captain Albrecht on the Azure Coast knows about every ship. Ask him.']],
    active: [['Albrecht bydlí v přístavu na Azure Coast.', 'Albrecht lives in the harbour on the Azure Coast.']],
    ready: [['Bedny s krystaly po moři… Stoupenci sbírají víc, než jsme si mysleli.', 'Crates of crystals across the sea… The followers are gathering more than we thought.']],
    done: [['Moře je velké. A tma na něm hustá.', 'The sea is wide. And the darkness on it thick.']]
  }),
  sc_orin_task: {
    id: 'sc_orin_task',
    title: t('Klamné obrazy', 'False Images'),
    brief: t('V ledové jeskyni na severu Frostlands se chvěje magie. Zjisti proč. Pozor: úroveň 44–48.', 'Magic trembles in the ice cave in the north of the Frostlands. Find out why. Beware: level 44–48.'),
    giver: ORIN,
    description: t('Orinův přístroj ukazuje na ledovou jeskyni na severu Frostlands – podle pověstí místo, kde padl drak Vody. Stoupenci tam něco hledají.', "Orin's device points to the ice cave in the north of the Frostlands – by legend the place where the Water dragon fell. The followers are searching for something there."),
    objective: t('Poraz stoupence v ledové jeskyni (Frostlands, sever).', 'Defeat the followers in the ice cave (Frostlands, north).'),
    returnTo: t('Vrať se za hvězdářem Orinem.', 'Return to Orin the Astronomer.'),
    reward: reward(250, 2300),
    region: FR,
    requires: ['sc_arrival'],
    rewardGold: 250,
    rewardXp: heroXp(2300),
    rewardLight: 1,
    objectiveItem: { id: 'frost_tear', qty: 1 },
    giverTarget: SC_OBSERVATORY,
    objectiveTarget: { type: 'cave', label: t('Ledová jeskyně', 'Ice Cave'), ...FROST_CAVE },
    caveBattle: {
      ...FROST_CAVE,
      recommendedLevel: 44, levelLabel: '44–48',
      monsters: [['gloamweaver', 48, t('Tkadlec iluzí', 'Weaver of Illusions'), true], ['ice_golem', 45], ['water_elemental', 44]],
      item: 'frost_tear',
      comicRequest: 'water_dragon_spirit',
      notes: N(
        ['Tkadlec iluzí ti ukazoval obrazy: tvou rodinu, jak ti lže… a Mága s krví na rukou.', 'The Weaver of Illusions showed you images: your family lying to you… and the Mage with blood on his hands.'],
        ['Když padl, led kolem tebe se rozzářil modře. Ze zdi vystoupil duch obrovského draka.', 'When it fell, the ice around you glowed blue. The spirit of a huge dragon stepped out of the wall.'],
        ['„Nevěř stínům. Věř těm, kterým jsi pomohl,“ zašeptal duch draka Vody a rozplynul se. Zůstala po něm Slza ledu.', '"Do not trust the shadows. Trust those you have helped," whispered the spirit of the Water dragon and faded. It left behind a Tear of Ice.']
      )
    },
    flags: flags('scOrinTask'),
    dialog: {
      offer: L(['Nejsilněji se magie chvěje v ledové jeskyni na severu Frostlands. Tam prý padl drak Vody. Podíváš se tam?', 'Magic trembles most in the ice cave in the north of the Frostlands. That is where the Water dragon is said to have fallen. Will you look?']),
      active: L(['Ledová jeskyně je na severu Frostlands. Bez silné party tam nechoď.', 'The ice cave is in the north of the Frostlands. Do not go without a strong party.']),
      ready: L(
        ['Duch draka Vody? Mluvil k tobě?', 'The spirit of the Water dragon? It spoke to you?'],
        ['„Nevěř stínům…“ Zajímavé. Iluze ukazují to, čeho se bojíme. Ale někdy i to, co nechceme vidět.', '"Do not trust the shadows…" Interesting. Illusions show what we fear. But sometimes also what we do not want to see.'],
        think('(Mág s krví na rukou. Jen iluze… Že?)', '(The Mage with blood on his hands. Just an illusion… right?)')
      ),
      done: L(['Od té doby přístroj ukazuje klidněji. Jako by se něco usadilo.', 'Since then the device points more calmly. As if something has settled.'])
    }
  },

  sc_dalibor_fetch: fetchQuest('sc_dalibor_fetch', 'scDaliborFetch', DALIBOR, SC_SMITHY, {
    title: ['Ledová jádra', 'Ice Cores'],
    brief: ['Přines Daliborovi 3× Ledové jádro z Frostlands.', 'Bring Dalibor 3 Ice Cores from the Frostlands.'],
    description: ['Kovář chladí nejlepší čepele v ledových jádrech z golemů. Zásoba mu došla.', 'The smith quenches his best blades in ice cores from golems. He ran out.'],
    objective: ['Získej 3× Ledové jádro (ledoví golemové ve Frostlands).', 'Get 3 Ice Cores (ice golems in the Frostlands).'],
    item: 'mat_ledove_jadro', qty: 3, target: meadow('frostlands_meadow_3', 'Jihozápadní sněžná pláň', 'ice_golem', FR),
    offer: [['Dobrá čepel se chladí v ledovém jádru, ne ve vodě. Přineseš mi tři?', 'A good blade is quenched in an ice core, not in water. Will you bring me three?']],
    active: [['Ledoví golemové chodí po Jihozápadní sněžné pláni ve Frostlands.', 'Ice golems walk the Southwestern Snowfield in the Frostlands.']],
    ready: [['To je led, jaký potřebuju. Díky.', 'That is the ice I need. Thanks.']],
    done: [['Čepele z tohohle ledu se nezlomí.', 'Blades from this ice do not break.']]
  }),
  sc_dalibor_errand: errand('sc_dalibor_errand', 'scDaliborErrand', DALIBOR, SC_SMITHY, SH, {
    title: ['Vzkaz pro Torvalda', 'A Message for Torvald'],
    brief: ['Vyřiď kováři Torvaldovi ve Stonehelmu Daliborův vzkaz.', "Deliver Dalibor's message to Torvald the smith in Stonehelm."],
    description: ['Dalibor slyšel, že někdo nechal ve Stonehelmu opravit černou zbroj s korunou na helmě. Chce vědět víc.', 'Dalibor heard that someone had black armour with a crowned helm repaired in Stonehelm. He wants to know more.'],
    objective: ['Promluv s kovářem Torvaldem (Stonehelm, Kovárna Kamenné osady).', 'Talk to Torvald the smith (Stonehelm, Stone Settlement Smithy).'],
    visit: { building: 'stonehelm_smithy', npc: 'Kovář Torvald', label: ['Kovárna Kamenné osady', 'Stone Settlement Smithy'], region: SH,
      lines: [['Černá zbroj? Ano. Přinesl ji muž v kápi, ne ten, kdo ji nosí. Platil zlatem s temným plamenem.', 'Black armour? Yes. A man in a hood brought it, not the one who wears it. He paid with gold bearing the dark flame.'],
        ['Na náprsníku byl pod černou barvou vidět zlatý lev. Někdo ho zatřel, ale špatně.', 'Under the black paint on the breastplate a golden lion could be seen. Someone painted over it, but badly.']] },
    offer: [['Torvald ze Stonehelmu je můj starý přítel. Zeptej se ho na tu černou zbroj.', 'Torvald from Stonehelm is an old friend of mine. Ask him about that black armour.']],
    active: [['Torvald má kovárnu v Kamenné osadě.', 'Torvald has his smithy in the Stone Settlement.']],
    ready: [['Zlatý lev pod černou barvou… To je znak staré královské stráže.', 'A golden lion under black paint… That is the sign of the old royal guard.']],
    done: [['Kdo zatírá zlatého lva, ten má co skrývat.', 'Whoever paints over a golden lion has something to hide.']]
  }),
  sc_dalibor_task: hunt('sc_dalibor_task', 'scDaliborTask', DALIBOR, SC_SMITHY, {
    title: ['Trollové u rudných cest', 'Trolls by the Ore Roads'],
    brief: ['Poraz 4 horské trolly, kteří přepadají vozy s rudou z Frostlands.', 'Defeat 4 mountain trolls attacking the ore carts from the Frostlands.'],
    description: ['Ruda pro Skyreach jezdí z Frostlands. Horští trollové na sněžných pláních převracejí vozy.', 'Ore for Skyreach comes from the Frostlands. Mountain trolls on the snowfields overturn the carts.'],
    goals: [{ key: 'defeat:mountain_troll', need: 4, text: ['Poraz horské trolly (Severozápadní sněžná pláň)', 'Defeat mountain trolls (Northwestern Snowfield)'], target: meadow('frostlands_meadow_4', 'Severozápadní sněžná pláň', 'mountain_troll', FR) }],
    offer: [['Bez rudy z Frostlands mi vyhasne výheň. Zbav cesty těch trollů.', 'Without ore from the Frostlands my forge goes cold. Clear the roads of those trolls.']],
    active: [['Trollové se drží na Severozápadní sněžné pláni.', 'The trolls keep to the Northwestern Snowfield.']],
    ready: [['Vozy zase jezdí. Výheň hoří.', 'The carts run again. The forge burns.']],
    done: [['Až budeš potřebovat zbroj, víš, kde mě najdeš.', 'When you need armour, you know where to find me.']]
  }),

  sc_ilona_fetch: fetchQuest('sc_ilona_fetch', 'scIlonaFetch', ILONA, SC_ALCHEMIST, {
    title: ['Hlasy sirén', 'Voices of the Sirens'],
    brief: ['Přines Iloně 3× Sirénin hlasový krystal z Azure Coast.', "Bring Ilona 3 Siren's Voice Crystals from the Azure Coast."],
    description: ['Alchymistka vaří lék proti zlým snům, které trápí půl města. Potřebuje hlasové krystaly sirén.', 'The alchemist is brewing a cure against the nightmares troubling half the city. She needs siren voice crystals.'],
    objective: ['Získej 3× Sirénin hlasový krystal (sirény na Azure Coast).', "Get 3 Siren's Voice Crystals (sirens on the Azure Coast)."],
    item: 'mat_sirenin_hlasovy_krystal', qty: 3, target: meadow('azure-coast_meadow_3', 'Severozápadní pobřežní louka II', 'siren', AZ),
    offer: [['Lidé ve městě mají zlé sny. Všichni o tomtéž – o černém křídle nad citadelou. Potřebuji krystaly sirén.', 'People in the city have nightmares. All about the same thing – a black wing over the citadel. I need siren crystals.']],
    active: [['Sirény zpívají na severozápadním pobřeží Azure Coast.', 'Sirens sing on the northwest coast of the Azure Coast.']],
    ready: [['Výborně. Lék bude hotový do večera.', 'Excellent. The cure will be ready by evening.']],
    done: [['Lidé zase spí. Ale ten sen o křídle… ten mám i já.', 'People sleep again. But that dream of the wing… I have it too.']]
  }),
  sc_ilona_errand: errand('sc_ilona_errand', 'scIlonaErrand', ILONA, SC_ALCHEMIST, AZ, {
    title: ['Recept pro Marisu', 'A Recipe for Marisa'],
    brief: ['Odnes recept léčitelce Marise na Azure Coast.', 'Take a recipe to Marisa the healer on the Azure Coast.'],
    description: ['V přístavu na Azure Coast onemocněli námořníci. Ilona posílá Marise recept na protijed.', 'Sailors in the harbour on the Azure Coast have fallen ill. Ilona is sending Marisa a recipe for an antidote.'],
    objective: ['Promluv s léčitelkou Marisou (Azure Coast, Dům léčitelky).', "Talk to Marisa the healer (Azure Coast, Healer's House)."],
    visit: { building: 'azure_healer', npc: 'Léčitelka Marisa', label: ['Dům léčitelky', "Healer's House"], region: AZ,
      lines: [['Recept od Ilony? Bohové, díky. Námořníci z nočních lodí mají v krvi něco, co neznám.', 'A recipe from Ilona? Thank the gods. The sailors from the night ships have something in their blood I do not know.'],
        ['Všichni nosili bedny s černým voskem. Kdo se jich dotkl holou rukou, ten onemocněl.', 'They all carried crates with black wax. Whoever touched them with a bare hand fell ill.']] },
    offer: [['Marisa na Azure Coast potřebuje můj recept. Odneseš ho?', 'Marisa on the Azure Coast needs my recipe. Will you take it?']],
    active: [['Marisa má Dům léčitelky v přístavu.', "Marisa has the Healer's House in the harbour."]],
    ready: [['Temná magie v bednách… Tak proto ty sny.', 'Dark magic in crates… So that is why the dreams.']],
    done: [['Marisa píše, že se námořníci uzdravují.', 'Marisa writes that the sailors are recovering.']]
  }),
  sc_ilona_task: {
    id: 'sc_ilona_task',
    title: t('Pašeráci duší', 'Soul Smugglers'),
    brief: t('V jeskyni na severozápadě Azure Coast skladují pašeráci bedny s krystaly. Pozor: úroveň 46–50.', 'In a cave on the northwest of the Azure Coast smugglers store crates of crystals. Beware: level 46–50.'),
    giver: ILONA,
    description: t('Bedny s černým voskem putují po moři do jeskyně na severozápadě pobřeží. Za obchodníky se tam vydávají Succubus a Incubus.', 'Crates with black wax travel by sea to a cave on the northwest coast. Succubus and Incubus pose as merchants there.'),
    objective: t('Poraz pašeráky duší v jeskyni (Azure Coast, severozápad).', 'Defeat the soul smugglers in the cave (Azure Coast, northwest).'),
    returnTo: t('Vrať se za alchymistkou Ilonou.', 'Return to Ilona the Alchemist.'),
    reward: reward(250, 2300),
    region: AZ,
    requires: ['sc_arrival'],
    rewardGold: 250,
    rewardXp: heroXp(2300),
    rewardLight: 2,
    objectiveItem: { id: 'black_wax_crate', qty: 1 },
    giverTarget: SC_ALCHEMIST,
    objectiveTarget: { type: 'cave', label: t('Jeskyně pašeráků', "Smugglers' Cave"), ...AZURE_CAVE },
    caveBattle: {
      ...AZURE_CAVE,
      recommendedLevel: 46, levelLabel: '46–50',
      monsters: [['succubus', 50, t('Obchodnice s krystaly', 'Crystal Merchant'), true], ['incubus', 48], ['merfolk_warrior', 46]],
      item: 'black_wax_crate',
      notes: N(
        ['Krásná obchodnice se rozplynula v purpurovém dýmu. Zůstala po ní Bedna s černým voskem.', 'The beautiful merchant dissolved in purple smoke. A Crate Sealed with Black Wax remained.'],
        ['Rybáři z pobřeží ti děkují – noční lodě už nepřipluly.', 'The fishermen of the coast thank you – the night ships came no more.']
      )
    },
    flags: flags('scIlonaTask'),
    dialog: {
      offer: L(['Bedny s černým voskem končí v jeskyni na severozápadě Azure Coast. Zastav to – kvůli námořníkům i kvůli snům.', 'The crates with black wax end up in a cave on the northwest of the Azure Coast. Stop it – for the sailors and for the dreams.']),
      active: L(['Jeskyně je na severozápadním pobřeží Azure Coast.', 'The cave is on the northwest coast of the Azure Coast.']),
      ready: L(['Krystalové střepy… stovky. Kolik jich už odvezli?', 'Crystal shards… hundreds. How many have they already taken?']),
      done: L(['Sny o černém křídle slábnou. Ale nezmizely.', 'The dreams of the black wing are fading. But they have not gone.'])
    }
  },

  sc_radek_fetch: fetchQuest('sc_radek_fetch', 'scRadekFetch', RADEK, SC_LODGE, {
    title: ['Bouřková pírka', 'Storm Feathers'],
    brief: ['Přines Radkovi 4× Bouřkové pírko.', 'Bring Radek 4 Storm Feathers.'],
    description: ['Lovec dělá šípy, které letí i proti větru. Potřebuje bouřková pírka z bouřňáků.', 'The hunter makes arrows that fly even against the wind. He needs storm feathers from thunderkites.'],
    objective: ['Získej 4× Bouřkové pírko (bouřňáci na nebeských loukách).', 'Get 4 Storm Feathers (thunderkites on the sky meadows).'],
    item: 'mat_bourkove_pirko', qty: 4, target: meadow('skyreach-citadel_meadow_2', 'Západní nebeská louka', 'thunderkite', SC),
    offer: [['Šíp s bouřkovým pírkem letí rovně i ve vichru. Přineseš mi čtyři?', 'An arrow with a storm feather flies straight even in a gale. Will you bring me four?']],
    active: [['Bouřňáci létají na Západní nebeské louce.', 'Thunderkites fly over the Western Sky Meadow.']],
    ready: [['Pěkná pírka. Z těch budou šípy.', 'Fine feathers. These will make arrows.']],
    done: [['Šípy letí, jak mají.', 'The arrows fly as they should.']]
  }),
  sc_radek_errand: errand('sc_radek_errand', 'scRadekErrand', RADEK, SC_LODGE, FR, {
    title: ['Lovec ze severu', 'The Hunter from the North'],
    brief: ['Vyřiď lovci Svenovi ve Frostlands, že Radek potřebuje zprávy o stopách.', 'Tell Sven the hunter in the Frostlands that Radek needs news of the tracks.'],
    description: ['Radek a Sven si vyměňují zprávy o stopách zvěře. Radek chce vědět, proč monstra táhnou na jih.', 'Radek and Sven exchange news about animal tracks. Radek wants to know why the monsters are moving south.'],
    objective: ['Promluv s lovcem Svenem (Frostlands, Chata lovce kožešin).', "Talk to Sven the hunter (Frostlands, Fur Hunter's Lodge)."],
    visit: { building: 'frostlands_lodge', npc: 'Lovec Sven', label: ['Chata lovce kožešin', "Fur Hunter's Lodge"], region: FR,
      lines: [['Radek se ptá na stopy? Řekni mu, že monstra neutíkají před zimou. Utíkají před něčím ze severu – z ledové jeskyně.', 'Radek asks about the tracks? Tell him the monsters are not fleeing the winter. They flee from something in the north – from the ice cave.'],
        ['A ještě něco: v noci jsem viděl rytíře v černé zbroji. Šel na jih, ke Skyreach. Sníh pod ním černal.', 'And one more thing: at night I saw a knight in black armour. He went south, towards Skyreach. The snow blackened under him.']] },
    offer: [['Sven ve Frostlands zná sever líp než kdokoli. Zeptej se ho, proč monstra táhnou na jih.', 'Sven in the Frostlands knows the north better than anyone. Ask him why the monsters move south.']],
    active: [['Sven bydlí v Chatě lovce kožešin ve Frostlands.', "Sven lives in the Fur Hunter's Lodge in the Frostlands."]],
    ready: [['Rytíř v černé zbroji šel ke Skyreach? Pak je blíž, než si myslíš.', 'A knight in black armour went towards Skyreach? Then he is closer than you think.']],
    done: [['Sledujeme stopy dál. Kdybychom něco našli, dozvíš se to první.', 'We keep following the tracks. If we find anything, you will be the first to know.']]
  }),
  sc_radek_task: hunt('sc_radek_task', 'scRadekTask', RADEK, SC_LODGE, {
    title: ['Harpyje nad stády', 'Harpies over the Herds'],
    brief: ['Poraz 6 harpyjí, které odnášejí ovce z pastvin.', 'Defeat 6 harpies carrying sheep off the pastures.'],
    description: ['Harpyje se slétají nad pastvinami u citadely a odnášejí ovce. Pastevci prosí o pomoc.', 'Harpies gather over the pastures by the citadel and carry off sheep. The shepherds beg for help.'],
    goals: [{ key: 'defeat:harpy', need: 6, text: ['Poraz harpyje (Severní nebeská louka)', 'Defeat harpies (Northern Sky Meadow)'], target: meadow('skyreach-citadel_meadow_1', 'Severní nebeská louka', 'harpy', SC) }],
    offer: [['Harpyjí je letos dvakrát víc. Pomoz pastevcům, dokud mají co pást.', 'There are twice as many harpies this year. Help the shepherds while they still have something to graze.']],
    active: [['Harpyje kroužní nad Severní nebeskou loukou.', 'The harpies circle over the Northern Sky Meadow.']],
    ready: [['Pastevci ti posílají sýr a díky. Já jen díky.', 'The shepherds send you cheese and thanks. I just send thanks.']],
    done: [['Teď už ti věří celé město.', 'Now the whole city trusts you.']]
  }),

  // ------------------------------------------------------------------ úr. 52: starosta a tři sluje
  sc_mayor_trust: {
    id: 'sc_mayor_trust',
    title: t('Důvěra starosty', "The Mayor's Trust"),
    brief: t('Lidé ve Skyreach ti věří. Promluv se starostou Aldricem.', 'The people of Skyreach trust you. Talk to Mayor Aldric.'),
    giver: MAYOR,
    description: t('Pomohl jsi kurýrce, hvězdáři, kováři, alchymistce i lovci. Starosta slíbil, že pak bude věřit i on.', 'You helped the courier, the astronomer, the smith, the alchemist and the hunter. The mayor promised that then he would trust you too.'),
    objective: t('Promluv se starostou Aldricem v Radnici.', 'Talk to Mayor Aldric in the Town Hall.'),
    returnTo: t('Promluv se starostou Aldricem.', 'Talk to Mayor Aldric.'),
    reward: reward(300, 2290),
    region: SC,
    requires: CITY_QUESTS,
    objectiveCheck: () => true,
    rewardGold: 300,
    rewardXp: heroXp(2290),
    giverTarget: SC_HALL,
    flags: flags('scMayorTrust'),
    dialog: {
      offer: L(['Moji lidé o tobě mluví. Pojď dál, zavřu dveře.', 'My people talk about you. Come in, I will close the door.']),
      active: L(['Posaď se.', 'Sit down.']),
      ready: L(
        ['Stoupenci temného plamene platí ve Skyreach zlatem. Starým zlatem – z království, které padlo před osmdesáti lety.', 'The followers of the dark flame pay in Skyreach with gold. Old gold – from the kingdom that fell eighty years ago.'],
        ['Kupují zásoby, zbraně, mlčení. A usídlili se ve třech slujích tady ve Skyreach: na severu, na jihu a na západě.', 'They buy supplies, weapons, silence. And they settled in three hollows here in Skyreach: in the north, the south and the west.'],
        ['Jestli Rytíř smrti někde byl, oni to vědí. Vyber si, kterou sluj vyčistíš první.', 'If the Death Knight was anywhere, they know it. Choose which hollow you clear first.']
      ),
      done: L(['Tři sluje. Na pořadí nezáleží – jen se vrať živý.', 'Three hollows. The order does not matter – just come back alive.'])
    }
  },
  sc_cave_north: {
    id: 'sc_cave_north', title: t('Severní sluj', 'The Northern Hollow'),
    brief: t('Vyčisti Severní sluj stoupenců (Skyreach, sever). Pozor: úroveň 52–56.', "Clear the followers' Northern Hollow (Skyreach, north). Beware: level 52–56."),
    giver: MAYOR,
    description: t('Na severu Skyreach mají stoupenci sluj, kde vyplácejí zlato. Pokladník tam vede knihu všech plateb.', 'In the north of Skyreach the followers have a hollow where they pay out gold. Their treasurer keeps a book of all payments there.'),
    objective: t('Poraz stoupence v Severní sluji (Skyreach, sever).', 'Defeat the followers in the Northern Hollow (Skyreach, north).'),
    returnTo: t('Sluj je vyčištěná.', 'The hollow is cleared.'),
    reward: reward(300, 6000), region: SC, requires: ['sc_mayor_trust'], rewardGold: 300, rewardXp: heroXp(6000), rewardLight: 1,
    autoComplete: true, waitRequiresFollowUp: true, followUp: 'sc_to_mystic',
    objectiveItem: { id: 'follower_pay_ledger', qty: 1 },
    giverTarget: SC_HALL,
    objectiveTarget: { type: 'cave', label: t('Severní sluj', 'The Northern Hollow'), ...CAVE_NORTH },
    caveBattle: followerCave(CAVE_NORTH, 'Severní sluj', [52, 56],
      [['orc_shaman', 56, ['Pokladník stoupenců', "The Followers' Treasurer"], true], ['ogre', 54], ['orc_warrior', 53], ['harpy', 52]],
      'follower_pay_ledger',
      [['Pokladník padl na své truhly. Vzal sis Výplatní knihu stoupenců.', 'The treasurer fell onto his chests. You took the Followers\' Pay Ledger.']]),
    flags: flags('scCaveNorth'),
    dialog: {
      offer: L(['Severní sluj je za skalami na severovýchodě. Tam vyplácejí zlato.', 'The Northern Hollow is behind the rocks in the northeast. That is where they pay out gold.']),
      active: L(['Severní sluj – za skalami na severovýchodě Skyreach.', 'The Northern Hollow – behind the rocks in the northeast of Skyreach.']),
      ready: L(['Kniha plateb… Jména polovičky obchodníků z mého města.', 'A book of payments… The names of half the merchants in my city.']),
      done: L(['S tou knihou mám práce na celý rok.', 'That book gives me work for a whole year.'])
    }
  },
  sc_cave_south: {
    id: 'sc_cave_south', title: t('Jižní sluj', 'The Southern Hollow'),
    brief: t('Vyčisti Jižní sluj stoupenců (Skyreach, jihovýchod). Pozor: úroveň 53–57.', "Clear the followers' Southern Hollow (Skyreach, southeast). Beware: level 53–57."),
    giver: MAYOR,
    description: t('Jižní sluj u Louky gryfů je pokladnice stoupenců. Hlídá ji jejich kapitán.', 'The Southern Hollow by the Griffin Meadow is the treasury of the followers. Their captain guards it.'),
    objective: t('Poraz stoupence v Jižní sluji (Skyreach, jihovýchod).', 'Defeat the followers in the Southern Hollow (Skyreach, southeast).'),
    returnTo: t('Sluj je vyčištěná.', 'The hollow is cleared.'),
    reward: reward(300, 6000), region: SC, requires: ['sc_mayor_trust'], rewardGold: 300, rewardXp: heroXp(6000), rewardLight: 1,
    autoComplete: true, waitRequiresFollowUp: true, followUp: 'sc_to_mystic',
    objectiveItem: { id: 'follower_gold_chest', qty: 1 },
    giverTarget: SC_HALL,
    objectiveTarget: { type: 'cave', label: t('Jižní sluj', 'The Southern Hollow'), ...CAVE_SOUTH },
    caveBattle: followerCave(CAVE_SOUTH, 'Jižní sluj', [53, 57],
      [['orc_warrior', 57, ['Kapitán stoupenců', "The Followers' Captain"], true], ['troll', 55], ['griffin', 54], ['orc_shaman', 53]],
      'follower_gold_chest',
      [['Kapitán stoupenců klesl k zemi. Vzal sis Truhličku se zlatem stoupenců.', "The followers' captain sank to the ground. You took the Followers' Gold Chest."]]),
    flags: flags('scCaveSouth'),
    dialog: {
      offer: L(['Jižní sluj je u Louky gryfů na jihovýchodě. Pokladnice stoupenců.', 'The Southern Hollow is by the Griffin Meadow in the southeast. The followers\' treasury.']),
      active: L(['Jižní sluj – u Louky gryfů na jihovýchodě Skyreach.', 'The Southern Hollow – by the Griffin Meadow in the southeast of Skyreach.']),
      ready: L(['Zlato zaniklého království. Kde ho jen vzali?', 'Gold of a fallen kingdom. Wherever did they get it?']),
      done: L(['Zlato vrátíme lidem, které stoupenci okradli.', 'We will return the gold to the people the followers robbed.'])
    }
  },
  sc_cave_west: {
    id: 'sc_cave_west', title: t('Západní sluj', 'The Western Hollow'),
    brief: t('Vyčisti Západní sluj stoupenců (Skyreach, západ). Pozor: úroveň 54–58.', "Clear the followers' Western Hollow (Skyreach, west). Beware: level 54–58."),
    giver: MAYOR,
    description: t('Na západě pod útesy mají stoupenci svatyni temného plamene. Vede ji jejich kněz.', 'In the west under the cliffs the followers have a shrine of the dark flame. Their priest leads it.'),
    objective: t('Poraz stoupence v Západní sluji (Skyreach, západ).', 'Defeat the followers in the Western Hollow (Skyreach, west).'),
    returnTo: t('Sluj je vyčištěná.', 'The hollow is cleared.'),
    reward: reward(300, 6000), region: SC, requires: ['sc_mayor_trust'], rewardGold: 300, rewardXp: heroXp(6000), rewardLight: 1,
    autoComplete: true, waitRequiresFollowUp: true, followUp: 'sc_to_mystic',
    objectiveItem: { id: 'follower_banner', qty: 1 },
    giverTarget: SC_HALL,
    objectiveTarget: { type: 'cave', label: t('Západní sluj', 'The Western Hollow'), ...CAVE_WEST },
    caveBattle: followerCave(CAVE_WEST, 'Západní sluj', [54, 58],
      [['orc_shaman', 58, ['Kněz temného plamene', 'Priest of the Dark Flame'], true], ['wraith', 56], ['ogre', 55], ['thunderkite', 54]],
      'follower_banner',
      [['Kněz temného plamene zhasl jako svíce. Vzal sis Prapor temného plamene.', 'The priest of the dark flame went out like a candle. You took the Banner of the Dark Flame.']]),
    flags: flags('scCaveWest'),
    dialog: {
      offer: L(['Západní sluj je pod útesy na západě. Mají tam svatyni.', 'The Western Hollow is under the cliffs in the west. They have a shrine there.']),
      active: L(['Západní sluj – pod útesy na západě Skyreach.', 'The Western Hollow – under the cliffs in the west of Skyreach.']),
      ready: L(['Svatyně temného plamene přímo pod mým městem…', 'A shrine of the dark flame right under my city…']),
      done: L(['Prapor spálíme na náměstí. Ať lidé vidí.', 'We will burn the banner in the square. Let the people see.'])
    }
  },
  sc_to_mystic: {
    id: 'sc_to_mystic',
    title: t('Po stopě na ostrovy', 'The Trail to the Islands'),
    brief: t('Rytíř smrti odešel na Mystic Isles. Dopluj tam lodí z přístavu na Azure Coast.', 'The Death Knight left for the Mystic Isles. Sail there on the ship from the harbour on the Azure Coast.'),
    giver: t('Poslední stoupenec', 'The Last Follower'),
    description: t('Poslední stoupenec ve slujích prozradil, že Rytíř smrti byl ve Skyreach, vzal zlato a odešel na Mystic Isles.', 'The last follower in the hollows revealed that the Death Knight was in Skyreach, took the gold and left for the Mystic Isles.'),
    objective: t('Dostaň se na Mystic Isles (loď z přístaviště na Azure Coast).', 'Reach the Mystic Isles (ship from the pier on the Azure Coast).'),
    returnTo: t('Jsi na Mystic Isles.', 'You are on the Mystic Isles.'),
    reward: reward(150, 1560),
    region: MI,
    requires: SC_CAVE_QUESTS,
    objectiveCheck: (state) => state?.region === MI,
    autoComplete: true,
    rewardGold: 150,
    rewardXp: heroXp(1560),
    followUp: 'mi_eyes',
    giverTarget: null,
    objectiveTarget: { type: 'region', region: MI, label: 'Mystic Isles' },
    flags: flags('scToMystic'),
    dialog: { offer: [], active: [], ready: [], done: [] }
  },

  // ------------------------------------------------------------------ úr. 58–65: Mystic Isles
  mi_eyes: {
    id: 'mi_eyes',
    title: t('Oči přes vodu', 'Eyes across the Water'),
    brief: t('Na Mlžném ostrůvku mají stoupenci jeskyni. Prohledej ji. Pozor: úroveň 58–61.', 'The followers have a cave on the Misty Islet. Search it. Beware: level 58–61.'),
    giver: t('Poslední stoupenec', 'The Last Follower'),
    description: t('Ostrovy spojují portály a v mlze se snadno zabloudí. Na Mlžném ostrůvku je jeskyně – stopa Rytíře smrti vede tam.', "The islands are connected by portals and it is easy to get lost in the mist. There is a cave on the Misty Islet – the Death Knight's trail leads there."),
    objective: t('Poraz stoupence v jeskyni na Mlžném ostrůvku.', 'Defeat the followers in the cave on the Misty Islet.'),
    returnTo: t('Jeskyně je vyčištěná.', 'The cave is cleared.'),
    reward: reward(300, 7000), region: MI, requires: ['sc_to_mystic'], rewardGold: 300, rewardXp: heroXp(7000),
    autoComplete: true, followUp: 'mi_portals',
    objectiveItem: { id: 'mist_follower_mask', qty: 1 },
    giverTarget: null,
    objectiveTarget: { type: 'cave', label: t('Jeskyně na Mlžném ostrůvku', 'Cave on the Misty Islet'), ...MIST_CAVE },
    caveBattle: {
      ...MIST_CAVE,
      recommendedLevel: 58, levelLabel: '58–61',
      monsters: [['crystal_golem', 61, t('Strážce stoupenců', 'Follower Guardian'), true], ['arcane_wisp', 59], ['moon_stag', 58]],
      item: 'mist_follower_mask',
      comicRequest: 'mystic_eyes_meet',
      notes: N(
        ['Strážce padl. Na zemi leží stříbrná maska stoupence.', 'The guardian fell. A silver follower mask lies on the ground.'],
        ['Když vyjdeš z jeskyně, mlha se na okamžik roztrhne. Na protějším ostrově stojí rytíř v černé zbroji.', 'When you leave the cave, the mist tears apart for a moment. A knight in black armour stands on the opposite island.'],
        ['Vaše oči se střetnou. Jeho zaplanou zlatě – a hned zase purpurově. Pak se otočí a zmizí v portálu.', 'Your eyes meet. His flare gold – and at once purple again. Then he turns and vanishes into a portal.'],
        think('(Je tady. Tak blízko. Musím najít ten správný ostrov!)', '(He is here. So close. I have to find the right island!)')
      )
    },
    flags: flags('miEyes'),
    dialog: { offer: [], active: [], ready: [], done: [] }
  },
  mi_portals: {
    id: 'mi_portals',
    title: t('Bludiště portálů', 'The Maze of Portals'),
    brief: t('Portály tě vodí z ostrova na ostrov. Prohledej je a poraz stráže, které tu Rytíř smrti nechal.', 'The portals lead you from island to island. Search them and defeat the guards the Death Knight left behind.'),
    giver: t('Poslední stoupenec', 'The Last Follower'),
    description: t('Každý portál vede jinam a mlha mate smysly. Rytíř smrti nechal na ostrovech stráže, aby tě zdržely.', 'Every portal leads somewhere else and the mist confuses the senses. The Death Knight left guards on the islands to delay you.'),
    objective: t('Poraz stráže na ostrovech (Krystalový ostrov, Ostrov Hvězdného prachu, Snový ostrov).', 'Defeat the guards on the islands (Crystal Isle, Stardust Isle, Dream Isle).'),
    returnTo: t('Ostrovy jsou prohledané.', 'The islands are searched.'),
    reward: reward(300, 7500), region: MI, requires: ['mi_eyes'], rewardGold: 300, rewardXp: heroXp(7500),
    autoComplete: true, followUp: 'mi_empty_island',
    goals: [
      { key: 'defeat:crystal_golem', need: 4, text: t('Poraz krystalové golemy (Krystalový ostrov)', 'Defeat crystal golems (Crystal Isle)'), target: meadow('mystic_isle_4', 'Krystalový ostrov', 'crystal_golem', MI) },
      { key: 'defeat:moon_stag', need: 4, text: t('Poraz měsíční jeleny (Ostrov Hvězdného prachu)', 'Defeat moon stags (Stardust Isle)'), target: meadow('mystic_isle_5', 'Ostrov Hvězdného prachu', 'moon_stag', MI) },
      { key: 'defeat:skyribbon_serpent', need: 4, text: t('Poraz nebeské hady (Snový ostrov)', 'Defeat skyribbon serpents (Dream Isle)'), target: meadow('mystic_isle_6', 'Snový ostrov', 'skyribbon_serpent', MI) }
    ],
    giverTarget: null,
    flags: flags('miPortals'),
    dialog: { offer: [], active: [], ready: [], done: [] }
  },
  mi_empty_island: {
    id: 'mi_empty_island',
    title: t('Pozdě', 'Too Late'),
    brief: t('Stopy vedou na Astrální ostrov. V jeskyni čeká zadní stráž Rytíře smrti. Pozor: úroveň 62–65.', "The tracks lead to the Astral Isle. The Death Knight's rearguard waits in the cave. Beware: level 62–65."),
    giver: t('Poslední stoupenec', 'The Last Follower'),
    description: t('Konečně správný ostrov. V jeskyni na Astrálním ostrově se Rytíř smrti schovával – jestli tam ještě je.', 'The right island at last. The Death Knight was hiding in the cave on the Astral Isle – if he is still there.'),
    objective: t('Poraz zadní stráž v jeskyni na Astrálním ostrově.', 'Defeat the rearguard in the cave on the Astral Isle.'),
    returnTo: t('Jeskyně je prázdná.', 'The cave is empty.'),
    reward: reward(350, 8000), region: MI, requires: ['mi_portals'], rewardGold: 350, rewardXp: heroXp(8000), rewardLight: 1,
    autoComplete: true, followUp: 'mi_mage_report',
    objectiveItem: { id: 'dk_helm_shard', qty: 1 },
    giverTarget: null,
    objectiveTarget: { type: 'cave', label: t('Jeskyně na Astrálním ostrově', 'Cave on the Astral Isle'), ...ASTRAL_CAVE },
    caveBattle: {
      ...ASTRAL_CAVE,
      recommendedLevel: 62, levelLabel: '62–65',
      monsters: [['wraith', 65, t('Velitel zadní stráže', 'Rearguard Commander'), true], ['dawncoil_serpent', 63], ['crystal_golem', 62]],
      item: 'dk_helm_shard',
      comicRequest: 'mystic_dk_escapes',
      notes: N(
        ['Jeskyně je prázdná. Rytíř smrti odešel portálem jen chvíli před tebou – kámen je ještě teplý.', 'The cave is empty. The Death Knight left through a portal just moments before you – the stone is still warm.'],
        ['Na zemi leží Úlomek černé helmy. Velitel zadní stráže v posledním dechu zašeptal: „Pán ho volá… do Stínové říše…“', 'A Shard of a Black Helm lies on the ground. With his last breath the rearguard commander whispered: "The Master calls him… to the Shadow Realm…"'],
        think('(Zase mi utekl. Musím za Mágem – on ví, co je Stínová říše.)', '(He escaped me again. I must go to the Mage – he knows what the Shadow Realm is.)')
      )
    },
    flags: flags('miEmptyIsland'),
    dialog: { offer: [], active: [], ready: [], done: [] }
  },
  mi_mage_report: {
    id: 'mi_mage_report',
    title: t('Stínová říše', 'The Shadow Realm'),
    brief: t('Rytíř smrti odešel do Stínové říše. Promluv s Mágem v Hvězdárně.', 'The Death Knight left for the Shadow Realm. Talk to the Mage in the Observatory.'),
    giver: 'Mág v Hvězdárně',
    description: t('Velitel zadní stráže řekl, že Pán volá Rytíře smrti do Stínové říše. Mág ví, co to znamená.', 'The rearguard commander said the Master calls the Death Knight to the Shadow Realm. The Mage knows what that means.'),
    objective: t('Promluv s Mágem v Hvězdárně.', 'Talk to the Mage in the Observatory.'),
    returnTo: t('Promluv s Mágem v Hvězdárně.', 'Talk to the Mage in the Observatory.'),
    reward: reward(200, 3060),
    region: GV,
    requires: ['mi_empty_island'],
    objectiveCheck: () => true,
    rewardGold: 200,
    rewardXp: heroXp(3060),
    followUp: 'sr_gate',
    giverTarget: G_OBSERVATORY,
    flags: flags('miMageReport'),
    dialog: {
      offer: L(['Vrátil ses z ostrovů. Je to na tobě vidět.', 'You came back from the islands. It shows on you.']),
      active: L(['Mluv.', 'Speak.']),
      ready: L(
        ['Stínová říše… Pevnost stoupenců. Tam se scházejí ti, kdo slouží Pánovi.', 'The Shadow Realm… The fortress of the followers. That is where those who serve the Master gather.'],
        ['Byl jsem tam. Kdysi. Dávno.', 'I was there. Once. Long ago.'],
        ['Mág se zarazí, jako by řekl víc, než chtěl.', 'The Mage stops short, as if he had said more than he wanted.'],
        ['Rytíř smrti tě čeká. Ne proto, že by tě chtěl zabít – proto, že ho tam Pán drží. Jdi. A až se vrátíš… řeknu ti všechno. Slibuji.', 'The Death Knight is waiting for you. Not because he wants to kill you – because the Master holds him there. Go. And when you return… I will tell you everything. I promise.'],
        think('(„Byl jsem tam.“ Co dělal Mág v pevnosti stoupenců?)', '("I was there." What was the Mage doing in the fortress of the followers?)')
      ),
      done: L(['Vrať se živý. Prosím.', 'Come back alive. Please.'])
    }
  },

  // ------------------------------------------------------------------ úr. 65–70: Shadow Realm
  sr_gate: {
    id: 'sr_gate',
    title: t('Brána Stínové říše', 'The Gate of the Shadow Realm'),
    brief: t('Probij se Stínovou říší k pevnosti stoupenců: poraz 6 kostlivců, 4 přízraky a 3 démonické válečníky.', 'Fight your way through the Shadow Realm to the fortress of the followers: defeat 6 skeletons, 4 wraiths and 3 demon warriors.'),
    giver: 'Mág v Hvězdárně',
    description: t('Stínovou říši hlídají nemrtví a démoni. Než dojdeš k Rytíři smrti, musíš projít jejich řadami.', 'The Shadow Realm is guarded by the undead and demons. Before you reach the Death Knight, you must pass through their ranks.'),
    objective: t('Poraz stráže Stínové říše.', 'Defeat the guards of the Shadow Realm.'),
    returnTo: t('Cesta k pevnosti je volná.', 'The way to the fortress is open.'),
    reward: reward(400, 9000), region: SR, requires: ['mi_mage_report'], rewardGold: 400, rewardXp: heroXp(9000),
    autoComplete: true, followUp: 'sr_death_knight',
    goals: [
      { key: 'defeat:skeleton', need: 6, text: t('Poraz kostlivce (Shadow Realm)', 'Defeat skeletons (Shadow Realm)'), target: { type: 'region', region: SR, label: 'Shadow Realm' } },
      { key: 'defeat:wraith', need: 4, text: t('Poraz přízraky (Shadow Realm)', 'Defeat wraiths (Shadow Realm)'), target: { type: 'region', region: SR, label: 'Shadow Realm' } },
      { key: 'defeat:demon_warrior', need: 3, text: t('Poraz démonické válečníky (Shadow Realm)', 'Defeat demon warriors (Shadow Realm)'), target: { type: 'region', region: SR, label: 'Shadow Realm' } }
    ],
    giverTarget: null,
    flags: flags('srGate'),
    dialog: { offer: [], active: [], ready: [], done: [] }
  },
  sr_death_knight: {
    id: 'sr_death_knight',
    title: t('Rytíř smrti', 'The Death Knight'),
    brief: t('V jeskyni pod pevností stoupenců čeká Rytíř smrti. Pozor: úroveň 68–70.', 'The Death Knight waits in the cave beneath the fortress of the followers. Beware: level 68–70.'),
    giver: 'Mág v Hvězdárně',
    description: t('Tohle je konec honby. Rytíř smrti, který podle kroniky vyvraždil tvůj rod, čeká v jeskyni pod pevností.', 'This is the end of the hunt. The Death Knight who, according to the chronicle, slaughtered your family waits in the cave beneath the fortress.'),
    objective: t('Postav se Rytíři smrti (Shadow Realm, jeskyně pod pevností).', 'Face the Death Knight (Shadow Realm, cave beneath the fortress).'),
    returnTo: t('Rytíř smrti je poražený.', 'The Death Knight is defeated.'),
    reward: reward(500, 11070), region: SR, requires: ['sr_gate'], rewardGold: 500, rewardXp: heroXp(11070), rewardLight: 2,
    autoComplete: true,
    objectiveItem: { id: 'dk_broken_sword', qty: 1 },
    giverTarget: null,
    objectiveTarget: { type: 'cave', label: t('Jeskyně pod pevností', 'Cave beneath the Fortress'), ...SHADOW_CAVE },
    caveBattle: {
      ...SHADOW_CAVE,
      recommendedLevel: 68, levelLabel: '68–70',
      monsters: [['death_knight', 70, 'Rytíř smrti', true], ['vampire', 68], ['wraith', 67], ['demon_warrior', 66]],
      item: 'dk_broken_sword',
      comicRequest: 'death_knight_memories',
      notes: N(
        ['Rytíř smrti klesl na kolena. Jeho meč se zlomil o kámen.', 'The Death Knight sank to his knees. His sword broke against the stone.'],
        ['Střep na tvém opasku vzplál zlatě silněji než kdy předtím. Z praskající zbroje prosvítá světlo – a tentokrát nezhasne.', 'The shard on your belt flared gold brighter than ever before. Light shines through the cracking armour – and this time it does not go out.'],
        ['(Pokračování – pravda o Rytíři smrti a rozhodnutí o jeho osudu – doplníme v dalším díle kostry.)', '(To be continued – the truth about the Death Knight and the decision about his fate will come in the next part of the skeleton.)']
      )
    },
    flags: flags('srDeathKnight'),
    dialog: { offer: [], active: [], ready: [], done: [] }
  }
};
