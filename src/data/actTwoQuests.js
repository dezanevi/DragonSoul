// Příběh úr. 40–70 (dokument Příběh – „Kostra úr. 40–70“). Rozšířené texty (6. 12.), cutscény
// (comicRequest) zatím čekají na obrázky.
//
//   40     Rytíř smrti utekl. Mág je nervózní, skoro řekne pravdu, ale má strach – pošle hrdinu
//          do hlavního města Skyreach Citadel, nejlepšího zdroje informací (starosta Aldric).
//   40–52  Skyreach: 5 postav, u každé „přines“, „vyřiď“ a „udělej“ (pochůzky vedou i do
//          Frostlands, Azure Coast a Stonehelmu – ledová jeskyně s duchem draka Vody, pašeráci duší).
//   52     Starosta: stoupenci platí královským zlatem se zlatým lvem a usídlili se ve třech slujích.
//   52–58  Tři sluje v libovolném pořadí. Poslední stoupenec prozradí, že tu byl Rytíř smrti
//          a odešel na Mystic Isles.
//   58–65  Mystic Isles: hrdina Rytíře skoro dostihne, jejich oči se střetnou (cutscéna), ale
//          ostrovy jsou matoucí – než se doteleportuje na správný ostrov, rytíř uprchne.
//   65–70  Mág → Shadow Realm. Souboj s Rytířem smrti na úr. 70, po komiksu rozhodnutí o jeho
//          osudu (ušetřit / zabít, data/storyChoices.js) → Mágovo přiznání a rozhodnutí o Mágovi.
//
// Vlastnosti úkolů navíc (QuestSystem / BattleScene):
//   autoComplete – úkol se po splnění odevzdá sám (bez cesty zpět), sleduje se jako hlavní.
//   waitRequiresFollowUp – followUp se zadá, až jsou hotové všechny úkoly z jeho requires (tři sluje).
//   caveBattle.lastGroup / lastNotes – repliky, když je to poslední sluj ze skupiny.
//   comicRequest – popis chybějící cutscény (jen poznámka, hra ji zatím nepřehrává).
// Texty: t(česky, anglicky) – angličtina se sbírá do EN_ACT_TWO (src/i18n/en.js).
// Repliky v dialozích: ['česky', 'anglicky'] (mluví postava), me() = hrdina, act() = popis
// jednání kurzívou nad replikou, think() = myšlenky hrdiny.

const EN = {};
export const EN_ACT_TWO = EN;
const t = (cz, en) => { EN[cz] = en; return cz; };
const L = (...pairs) => pairs.map((p) => (Array.isArray(p) ? t(p[0], p[1]) : p));
// Poznámky po souboji jsou jen řetězce (myšlenky / popis bez mluvčího).
const N = (...pairs) => L(...pairs).map((x) => (typeof x === 'string' ? x : x.text));
const HERO = t('Ty', 'You');
const think = (cz, en) => ({ who: 'Ty (v duchu)', text: t(cz, en) });
const me = (cz, en) => ({ who: HERO, text: t(cz, en) });
const act = (emoteCz, emoteEn, cz = '', en = '') => ({ emote: t(emoteCz, emoteEn), text: cz ? t(cz, en) : '' });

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
// Běžný rozhovor (bez úkolu).
export const SC_NPC_LINES = {
  mayor: L(
    ['Skyreach Citadel je srdce Aurie. Kdo chce něco vědět, přijde sem – a kdo chce něco skrýt, taky.', 'Skyreach Citadel is the heart of Auria. Whoever wants to know something comes here – and whoever wants to hide something, too.'],
    ['Na nástěnce vlevo visí vyhlášky. A mapa za mnou ukazuje víc, než by si mnozí přáli.', 'The notices hang on the board to the left. And the map behind me shows more than many would like.']
  ),
  courier: L(
    ['Nosím zprávy do všech koutů Aurie. Za poslední měsíc se jich ztratilo víc než za celý rok.', 'I carry messages to every corner of Auria. More of them went missing last month than in a whole year.'],
    act('Lada si utáhne řemínek brašny.', 'Lada tightens the strap of her satchel.', 'Kurýr se nesmí bát. Jen nesmí být ani hloupý.', 'A courier must not be afraid. But she must not be stupid either.')
  ),
  storyteller: L(
    ['Za mých mladých let se tu zpívalo o čtyřech dracích. Dneska děti znají jen jejich jména.', 'When I was young, people here sang of four dragons. Today children only know their names.'],
    ['Drak Vzduchu prý dodnes krouží nad citadelou. Jen ho nikdo nevidí.', 'They say the Air dragon still circles above the citadel. Only nobody can see it.'],
    act('Stařena ztiší hlas.', 'The old woman lowers her voice.', 'A o zlatém lvu se tu nezpívá vůbec. Kdo tu píseň znal, ten radši zapomněl.', 'And nobody sings of the golden lion here at all. Whoever knew that song chose to forget it.')
  ),
  astronomer: L(
    ['Hvězdy nad Skyreach jsou jasnější než kdekoli jinde. A poslední dobou… neklidné.', 'The stars above Skyreach are brighter than anywhere else. And lately… restless.'],
    ['Mág z Greenvale? Kdysi jsme spolu počítali dráhy komet. Pak přestal psát.', 'The Mage from Greenvale? We once calculated comet paths together. Then he stopped writing.']
  ),
  smith: L(
    ['Horská ruda, nebeský vítr a pořádná výheň. Výheň ti půjčím – kov si ukuj sám.', 'Mountain ore, sky wind and a proper forge. I will lend you the forge – forge the metal yourself.'],
    ['Můj děd kul zbroj pro královskou stráž. Dneska kuju podkovy a hřebíky. Tak to chodí.', 'My grandfather forged armour for the royal guard. Today I forge horseshoes and nails. That’s how it goes.']
  ),
  alchemist: L(
    ['Vzduch tady nahoře je řídký, ale byliny z nebeských luk mají sílu jako nikde jinde.', 'The air up here is thin, but herbs from the sky meadows are stronger than anywhere else.'],
    act('Ilona si promne unavené oči.', 'Ilona rubs her tired eyes.', 'Promiň, nespala jsem. Poslední dobou tu nespí skoro nikdo.', 'Sorry, I didn’t sleep. Lately hardly anyone here does.')
  ),
  hunter: L(
    ['Harpyje, bouřňáci a výš na východě gryfové. Kdo tu loví, musí se dívat i nahoru.', 'Harpies, thunderkites and further east griffins. Whoever hunts here has to look up, too.'],
    ['Učil tě starý lovec, co? Poznám to podle toho, jak stojíš. Nohy pevně, oči všude.', 'An old hunter taught you, didn’t he? I can tell by how you stand. Feet firm, eyes everywhere.']
  )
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
  ['follower_pay_ledger', t('Výplatní kniha stoupenců', 'Followers’ Pay Ledger'), t('Kniha ze Severní sluje. Jména, částky ve zlatě a znak temného plamene u každého zápisu.', 'A book from the Northern Hollow. Names, sums in gold and the dark flame sign by every entry.'), 'icons01_028', 'rare'],
  ['follower_banner', t('Prapor temného plamene', 'Banner of the Dark Flame'), t('Roztržený prapor ze Západní sluje. Černé plátno, purpurový plamen.', 'A torn banner from the Western Hollow. Black cloth, a purple flame.'), 'icons01_029', 'rare'],
  ['follower_gold_chest', t('Truhlička se zlatem stoupenců', 'Followers’ Gold Chest'), t('Truhlička z Jižní sluje. Mince se zlatým lvem z pokladnice padlého královského hradu.', 'A small chest from the Southern Hollow. Coins bearing the golden lion from the treasury of the fallen royal castle.'), 'icons01_027', 'rare'],
  ['mist_follower_mask', t('Maska z Mlžného ostrůvku', 'Mask from the Misty Islet'), t('Stříbrná maska stoupence z jeskyně na Mlžném ostrůvku. Zevnitř je studená jako led.', 'A silver follower mask from the cave on the Misty Islet. Cold as ice on the inside.'), 'icons01_031', 'epic'],
  ['dk_helm_shard', t('Úlomek černé helmy', 'Shard of a Black Helm'), t('Kus helmy s korunou, který Rytíř smrti ztratil na Astrálním ostrově. Okraje ještě hřejí.', 'A piece of the crowned helm the Death Knight lost on the Astral Isle. The edges are still warm.'), 'icons01_031', 'epic'],
  ['dk_broken_sword', t('Zlomený meč Rytíře smrti', 'The Death Knight’s Broken Sword'), t('Čepel s vybledlým zlatým lvem u záštity. Zlomila se v souboji ve Stínové říši.', 'A blade with a faded golden lion at the guard. It broke in the fight in the Shadow Realm.'), 'icons01_046', 'legendary']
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

const followerCave = (cave, levels, monsters, item, notes) => ({
  ...cave, recommendedLevel: levels[0], levelLabel: `${levels[0]}–${levels[1]}`,
  monsters: monsters.map(([species, level, name, boss]) => [species, level, ...(name ? [t(...name)] : []), ...(boss ? [true] : [])]),
  item, notes: N(...notes),
  lastGroup: SC_CAVE_QUESTS,
  lastNotes: N(
    ['Poslední stoupenec se opře o stěnu a chraplavě se zasměje: „Tři sluje… a pořád jdeš pozdě.“', 'The last follower leans against the wall and laughs hoarsely: "Three hollows… and you are still too late."'],
    ['„Rytíř smrti tu byl. Stál tady, kde stojíš ty. Vzal zlato pro Pána a odešel na Mystic Isles.“', '"The Death Knight was here. He stood where you stand. He took the gold for the Master and left for the Mystic Isles."'],
    ['„Ostrovy tě zmatou. Mlha lže, portály lžou. Najdeš ho… a stejně ho nechytíš.“', '"The islands will confuse you. The mist lies, the portals lie. You will find him… and still not catch him."'],
    think('(Mystic Isles. Loď tam jezdí z přístaviště na Azure Coast. Tentokrát mi neuteče.)', '(The Mystic Isles. A ship goes there from the pier on the Azure Coast. This time he won’t escape me.)')
  )
});

export const ACT_TWO_QUESTS = {
  // ------------------------------------------------------------------ úr. 40: Mág a cesta do hlavního města
  sc_mage_fear: {
    id: 'sc_mage_fear',
    title: t('Mágův strach', 'The Mage’s Fear'),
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
      offer: L(
        act('Mág přechází po pracovně a nevšimne si, že jsi vešel.', 'The Mage paces his study and doesn’t notice you come in.'),
        ['Nevíš, kde ho hledat? Já… taky ne.', 'You don’t know where to look for him? I… don’t either.']
      ),
      active: L(['Sedni si. Musím ti něco říct. Jen… dej mi chvilku.', 'Sit down. I have to tell you something. Just… give me a moment.']),
      ready: L(
        me('Utekl mi. Byl jsem tak blízko – a stejně utekl. Kde mám začít?', 'He escaped me. I was so close – and he still escaped. Where do I start?'),
        act('Mág se zastaví u krystalové koule. Ruce se mu chvějí.', 'The Mage stops by the crystal ball. His hands are shaking.', 'Když tvůj střep zazářil zlatě… už jsem tu záři jednou viděl. Před mnoha lety. U ženy, která…', 'When your shard shone gold… I had seen that glow once before. Many years ago. On a woman who…'),
        me('Která co? Kdo to byl?', 'Who what? Who was she?'),
        act('Mág dlouho mlčí a hledí do koule, jako by v ní něco viděl.', 'The Mage is silent for a long time, staring into the ball as if he could see something in it.', 'Ne. Na to teď není čas. A ty… ty to ještě nejsi připravený slyšet.', 'No. There is no time for that now. And you… you are not ready to hear it yet.'),
        ['Jdi do Skyreach Citadel – do hlavního města. Tam se sbíhají zprávy z celé Aurie. Najdi starostu Aldrica. Jestli o Rytíři smrti někdo něco ví, dozví se to on.', 'Go to Skyreach Citadel – the capital. News from all of Auria gathers there. Find Mayor Aldric. If anyone knows anything about the Death Knight, he will hear of it.'],
        ['A o té záři nikomu neříkej. Nikomu. Slib mi to.', 'And tell no one about that glow. No one. Promise me.'],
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
      act('Starosta odloží pero a změří si tě od hlavy k patě.', 'The mayor puts down his quill and looks you up and down.', 'Lovec z Greenvale v mé radnici. To se nestává každý den.', 'A hunter from Greenvale in my town hall. That doesn’t happen every day.'),
      me('Posílá mě Mág z Greenvale. Hledám Rytíře smrti.', 'The Mage from Greenvale sent me. I am looking for the Death Knight.'),
      ['Mág z Greenvale? Pamatuju si ho. Kdysi tu býval častěji. Pak jednou odjel a už se nevrátil.', 'The Mage from Greenvale? I remember him. He used to come here more often. Then one day he left and never came back.'],
      ['Rytíř smrti… O tom se tu šeptá. V hostinci, na trhu, na hradbách. Ale šeptat a vědět jsou dvě různé věci.', 'The Death Knight… People whisper about him here. In the inn, at the market, on the walls. But whispering and knowing are two different things.'],
      ['Informace se ve Skyreach nedávají zadarmo, a už vůbec ne cizincům. Pomoz mým lidem – kurýrce Ladě, hvězdáři Orinovi, kováři Daliborovi, alchymistce Iloně a lovci Radkovi.', 'Information is not given for free in Skyreach, least of all to strangers. Help my people – Lada the courier, Orin the astronomer, Dalibor the smith, Ilona the alchemist and Radek the hunter.'],
      ['Až ti budou věřit oni, budu ti věřit i já. Pak si promluvíme o rytířích.', 'When they trust you, so will I. Then we will talk about knights.']
    ) },
    giverTarget: G_OBSERVATORY,
    objectiveTarget: B('skyreach_town_hall_1', ['Radnice', 'Town Hall'], SC, true),
    flags: flags('scArrival'),
    dialog: {
      offer: L(['Starosta Aldric sedí v Radnici uprostřed citadely.', 'Mayor Aldric sits in the Town Hall in the middle of the citadel.']),
      active: L(['Skyreach Citadel leží za Stonehelmem. Radnice je uprostřed města. A… pozdravuj Aldrica. Nebo radši ne.', 'Skyreach Citadel lies beyond Stonehelm. The Town Hall is in the middle of the city. And… give Aldric my regards. Or better not.']),
      ready: L(['Byl jsi u Aldrica?', 'Have you been to Aldric?']),
      done: L(['Lidé ve Skyreach jsou hrdí. Získat jejich důvěru chce čas.', 'The people of Skyreach are proud. Earning their trust takes time.'])
    }
  },

  // ------------------------------------------------------------------ úr. 40–52: lidé ve Skyreach
  // Kurýrka Lada (hostinec): ztracené zprávy, zmizelý kurýr, bouřňáci nad cestami.
  sc_lada_fetch: fetchQuest('sc_lada_fetch', 'scLadaFetch', LADA, SC_TAVERN, {
    title: ['Brky pro kurýry', 'Quills for the Couriers'],
    brief: ['Přines Ladě 4× Harpyjní pírko.', 'Bring Lada 4 Harpy Feathers.'],
    description: ['Kurýrům došly brky na psaní zpráv. Harpyjní pírka jsou nejlepší – a harpyjí je na nebeských loukách dost.', 'The couriers ran out of quills. Harpy feathers are the best – and there are plenty of harpies on the sky meadows.'],
    objective: ['Získej 4× Harpyjní pírko (harpyje na nebeských loukách).', 'Get 4 Harpy Feathers (harpies on the sky meadows).'],
    item: 'mat_harpyjni_pirko', qty: 4, target: meadow('skyreach-citadel_meadow_1', 'Severní nebeská louka', 'harpy', SC),
    offer: [
      act('Lada zvedne zlomený brk a hodí ho do krbu.', 'Lada holds up a broken quill and tosses it into the fireplace.', 'Další. To je třetí za dnešek.', 'Another one. That’s the third today.'),
      ['Ty jsi ten nový, co ho poslal Aldric? Tak dobře. Bez brků nenapíšu ani řádek a zprávy čekají.', 'You’re the new one Aldric sent? Fine. Without quills I can’t write a line, and the messages are waiting.'],
      ['Harpyjní pírka jsou nejlepší – tvrdá a nelámou se. Přineseš mi čtyři?', 'Harpy feathers are the best – hard and they don’t break. Will you bring me four?']
    ],
    active: [['Harpyje létají na Severní nebeské louce. Mají ostré drápy, tak pozor na oči.', 'Harpies fly over the Northern Sky Meadow. They have sharp claws, so mind your eyes.']],
    ready: [
      act('Lada pírko ohne mezi prsty a spokojeně kývne.', 'Lada bends a feather between her fingers and nods with satisfaction.', 'Výborně, to vydrží na sto dopisů.', 'Excellent, that will last a hundred letters.'),
      ['Víš, co je na tom divné? Píšu víc dopisů než dřív – a odpovědí chodí míň. Někde se ztrácejí.', 'You know what’s strange? I write more letters than ever – and fewer answers come back. They get lost somewhere.']
    ],
    done: [['Zprávy zase běží. Díky tobě.', 'The messages run again. Thanks to you.']]
  }),
  sc_lada_errand: errand('sc_lada_errand', 'scLadaErrand', LADA, SC_TAVERN, FR, {
    title: ['Dopis do Frostlands', 'A Letter to the Frostlands'],
    brief: ['Doruč dopis Lovci kožešin v hostinci ve Frostlands.', 'Deliver a letter to the Fur Hunter at the inn in the Frostlands.'],
    description: ['Kurýr Mirek, který nosil zprávy do Frostlands, se nevrátil. Lada potřebuje, aby dopis došel – a zjistit, co se s ním stalo.', 'Mirek the courier, who carried messages to the Frostlands, never returned. Lada needs the letter delivered – and to learn what happened to him.'],
    objective: ['Promluv s Lovcem kožešin (Frostlands, Hostinec U Zamrzlého potoka).', 'Talk to the Fur Hunter (Frostlands, Frozen Brook Inn).'],
    visit: { building: 'frostlands_tavern', npc: 'Lovec kožešin', label: ['Hostinec U Zamrzlého potoka', 'Frozen Brook Inn'], region: FR,
      lines: [
        ['Dopis ze Skyreach? Konečně. Mirek tudy prošel před dvěma týdny – a šel na sever, k ledovcům. Říkal, že má zprávu, kterou nesmí nikdo jiný číst.', 'A letter from Skyreach? At last. Mirek came through here two weeks ago – and went north, to the glaciers. He said he had a message nobody else was allowed to read.'],
        act('Lovec se nakloní blíž a ztiší hlas.', 'The hunter leans closer and lowers his voice.', 'Za ním šli tři muži v tmavých pláštích. Platili tu zlatem, jaké jsem v životě neviděl – staré mince se lvem.', 'Three men in dark cloaks followed him. They paid here with gold like I’ve never seen – old coins with a lion.'),
        ['Vyřiď Ladě, že ho hledáme. Ale ať nečeká moc.', 'Tell Lada we are looking for him. But she shouldn’t hope for much.']
      ] },
    offer: [
      act('Lada drží zapečetěný dopis a dlouho se na něj dívá.', 'Lada holds a sealed letter and looks at it for a long time.'),
      ['Mirek nosil zprávy do Frostlands deset let. Nikdy se nezdržel ani den. Teď je to dva týdny.', 'Mirek carried messages to the Frostlands for ten years. He was never a day late. Now it’s been two weeks.'],
      ['Odnes tenhle dopis Lovci kožešin do hostince U Zamrzlého potoka. A jestli zjistíš, kam Mirek zmizel, budu ti dlužná.', 'Take this letter to the Fur Hunter at the Frozen Brook Inn. And if you find out where Mirek went, I will owe you.']
    ],
    active: [['Lovec kožešin sedává v hostinci U Zamrzlého potoka. Frostlands jsou na severu, za Stonehelmem.', 'The Fur Hunter sits at the Frozen Brook Inn. The Frostlands are to the north, beyond Stonehelm.']],
    ready: [
      ['Muži v pláštích a staré zlato se lvem… To se mi nelíbí.', 'Men in cloaks and old gold with a lion… I don’t like that.'],
      act('Lada sevře okraj stolu.', 'Lada grips the edge of the table.', 'Mirek věděl něco, co neměl. A někdo to věděl taky.', 'Mirek knew something he shouldn’t have. And someone knew that too.')
    ],
    done: [['Kurýra hledají lovci ze severu. Snad ho najdou živého.', 'Hunters from the north are searching for the courier. I hope they find him alive.']]
  }),
  sc_lada_task: hunt('sc_lada_task', 'scLadaTask', LADA, SC_TAVERN, {
    title: ['Bezpečné cesty', 'Safe Roads'],
    brief: ['Poraz 5 bouřňáků, kteří napadají kurýry.', 'Defeat 5 thunderkites attacking the couriers.'],
    description: ['Bouřňáci se slétají nad cestami a útočí na každého, kdo nese brašnu. Kurýři se bojí vyjít.', 'Thunderkites gather over the roads and attack anyone carrying a satchel. The couriers are afraid to go out.'],
    goals: [{ key: 'defeat:thunderkite', need: 5, text: ['Poraz bouřňáky (Jihozápadní nebeská louka)', 'Defeat thunderkites (Southwestern Sky Meadow)'], target: meadow('skyreach-citadel_meadow_4', 'Jihozápadní nebeská louka', 'thunderkite', SC) }],
    offer: [
      ['Bouřňáci se zbláznili. Dřív se lidem vyhýbali, teď útočí – a vždycky na ty s brašnou. Jako by věděli, co neseme.', 'The thunderkites have gone mad. They used to avoid people, now they attack – and always those with a satchel. As if they knew what we carry.'],
      ['Moji kurýři se bojí vyjít za hradby. Udělej s tím něco, prosím.', 'My couriers are afraid to go beyond the walls. Do something about it, please.']
    ],
    active: [['Nejvíc jich je na Jihozápadní nebeské louce. Poznáš je podle jisker v peří.', 'Most of them are on the Southwestern Sky Meadow. You’ll know them by the sparks in their feathers.']],
    ready: [
      act('Lada se poprvé usměje.', 'Lada smiles for the first time.', 'Kurýři zase chodí. A lidé ve městě o tobě začínají mluvit – „ten lovec z Greenvale“.', 'The couriers walk again. And people in the city are starting to talk about you – "that hunter from Greenvale".'),
      ['Řeknu Aldricovi, že jsi v pořádku. U mě máš dveře otevřené.', 'I’ll tell Aldric you’re all right. My door is open to you.']
    ],
    done: [['Cesty jsou klidnější. Zatím.', 'The roads are calmer. For now.']]
  }),

  // Hvězdář Orin (hvězdárna): přístroj na chvění magie, lodě s černým voskem, ledová jeskyně.
  sc_orin_fetch: fetchQuest('sc_orin_fetch', 'scOrinFetch', ORIN, SC_OBSERVATORY, {
    title: ['Vodní jádra', 'Water Cores'],
    brief: ['Přines Orinovi 3× Vodní jádro z Frostlands.', 'Bring Orin 3 Water Cores from the Frostlands.'],
    description: ['Hvězdář staví přístroj, který měří chvění magie. Potřebuje vodní jádra z elementálů na sněžných pláních Frostlands.', 'The astronomer is building a device that measures the trembling of magic. He needs water cores from the elementals on the snowfields of the Frostlands.'],
    objective: ['Získej 3× Vodní jádro (vodní elementálové ve Frostlands).', 'Get 3 Water Cores (water elementals in the Frostlands).'],
    item: 'mat_vodni_jadro', qty: 3, target: meadow('frostlands_meadow_1', 'Jižní sněžná pláň', 'water_elemental', FR),
    offer: [
      act('Orin sklání se nad mosaznou soustavou kroužků a ručiček.', 'Orin bends over a brass assembly of rings and needles.', 'Neruš… Ah, ty jsi ten lovec. Pojď sem, podívej.', 'Don’t disturb… Ah, you’re the hunter. Come here, look.'),
      ['Magie ve světě se chvěje. Jako struna, na kterou někdo sáhl. Chci vědět jak moc – a odkud.', 'The magic in the world is trembling. Like a string someone touched. I want to know how much – and from where.'],
      ['Přístroj potřebuje tři vodní jádra. Voda si pamatuje každé chvění. Najdeš je u elementálů ve Frostlands.', 'The device needs three water cores. Water remembers every tremor. You’ll find them with the elementals in the Frostlands.']
    ],
    active: [['Vodní elementálové žijí na Jižní sněžné pláni ve Frostlands. Jádro je to modré světlo uprostřed.', 'Water elementals live on the Southern Snowfield in the Frostlands. The core is the blue light in the middle.']],
    ready: [
      act('Orin vloží jádra do přístroje. Ručičky se roztočí a pak se třesoucí zastaví.', 'Orin places the cores in the device. The needles spin and then stop, trembling.'),
      ['Výborně. Ukazuje… na severovýchod. Ke Frostlands. A druhá ručička na moře.', 'Excellent. It points… northeast. Towards the Frostlands. And the second needle out to sea.'],
      me('Co to znamená?', 'What does that mean?'),
      ['Že se chvění neděje samo. Někdo ho způsobuje. Na dvou místech zároveň.', 'That the trembling doesn’t happen by itself. Someone is causing it. In two places at once.']
    ],
    done: [['Ručička se chvěje víc každou noc.', 'The needle trembles more every night.']]
  }),
  sc_orin_errand: errand('sc_orin_errand', 'scOrinErrand', ORIN, SC_OBSERVATORY, AZ, {
    title: ['Lodě s černým voskem', 'Ships with Black Wax'],
    brief: ['Zeptej se starého kapitána Albrechta na Azure Coast na lodě s černým voskem.', 'Ask old Captain Albrecht on the Azure Coast about the ships with black wax.'],
    description: ['Orinův přístroj ukazuje i na moře. Starý kapitán Albrecht zná každou loď, která připluje na Azure Coast.', 'Orin’s device also points out to sea. Old Captain Albrecht knows every ship that comes to the Azure Coast.'],
    objective: ['Promluv se Starým kapitánem Albrechtem (Azure Coast, Dům starého kapitána).', 'Talk to Old Captain Albrecht (Azure Coast, Old Captain’s House).'],
    visit: { building: 'azure_house', npc: 'Starý kapitán Albrecht', label: ['Dům starého kapitána', 'Old Captain’s House'], region: AZ,
      lines: [
        act('Kapitán si nacpe dýmku a dlouho mlčí.', 'The captain fills his pipe and is silent for a long time.', 'Hvězdář ze Skyreach se ptá na lodě s černým voskem? Tak to už je zle i nahoře.', 'An astronomer from Skyreach is asking about the ships with black wax? Then things are bad up there too.'),
        ['Připlouvají v noci, bez světel. Nakládají bedny do jeskyně na severozápadě pobřeží a ráno jsou pryč.', 'They come at night, without lights. They carry crates into a cave on the northwest coast and by morning they are gone.'],
        ['Obchodníci, co je doprovázejí, jsou krásní jako sen. A oči mají jako uhlíky. Námořník, který s nimi jednou pil, už nikdy nepromluvil.', 'The merchants who escort them are beautiful as a dream. And their eyes are like embers. A sailor who drank with them once never spoke again.']
      ] },
    offer: [
      ['Druhá ručička ukazuje na moře. Na severozápadní pobřeží Azure Coast.', 'The second needle points out to sea. To the northwest coast of the Azure Coast.'],
      ['Starý kapitán Albrecht tam zná každou loď, která za posledních čtyřicet let přirazila k molu. Zeptej se ho, co se děje.', 'Old Captain Albrecht knows every ship that has docked there in the last forty years. Ask him what is going on.']
    ],
    active: [['Albrecht bydlí v přístavu na Azure Coast. Nenech se odbýt – je mrzutý, ale poctivý.', 'Albrecht lives in the harbour on the Azure Coast. Don’t let him brush you off – he’s grumpy but honest.']],
    ready: [
      ['Bedny po moři, jeskyně, noční lodě… Stoupenci sbírají víc, než jsme si mysleli.', 'Crates across the sea, a cave, night ships… The followers are gathering more than we thought.'],
      act('Orin zapíše něco do deníku a dvakrát to podtrhne.', 'Orin writes something in his journal and underlines it twice.', 'Krystaly duší. Sbírají krystaly duší. Na tohle by se měl dívat Mág, ne já.', 'Soul crystals. They are collecting soul crystals. The Mage should be looking at this, not me.')
    ],
    done: [['Moře je velké. A tma na něm hustá.', 'The sea is wide. And the darkness on it thick.']]
  }),
  sc_orin_task: {
    id: 'sc_orin_task',
    title: t('Klamné obrazy', 'False Images'),
    brief: t('V ledové jeskyni na severu Frostlands se chvěje magie. Zjisti proč. Pozor: úroveň 44–48.', 'Magic trembles in the ice cave in the north of the Frostlands. Find out why. Beware: level 44–48.'),
    giver: ORIN,
    description: t('Orinův přístroj ukazuje na ledovou jeskyni na severu Frostlands – podle pověstí místo, kde padl drak Vody. Stoupenci tam něco hledají.', 'Orin’s device points to the ice cave in the north of the Frostlands – by legend the place where the Water dragon fell. The followers are searching for something there.'),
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
      comic: 'water_dragon_spirit',
      notes: N(
        ['Tkadlec iluzí ti v boji ukazoval obrazy: starého Víta, jak ti lže do očí… poustevnici Vesnu, jak tě prodává stoupencům… a Mága s krví na rukou.', 'During the fight the Weaver of Illusions showed you images: old Vít lying to your face… the hermit Vesna selling you to the followers… and the Mage with blood on his hands.'],
        ['Když padl, led kolem tebe se rozzářil modře. Ze zdi vystoupil duch obrovského draka – průsvitný jako voda pod ledem.', 'When it fell, the ice around you glowed blue. The spirit of a huge dragon stepped out of the wall – translucent as water under ice.'],
        ['„Nevěř stínům. Věř těm, kterým jsi pomohl,“ zašeptal duch draka Vody. „Iluze lžou. Ale ne vždycky.“', '"Do not trust the shadows. Trust those you have helped," whispered the spirit of the Water dragon. "Illusions lie. But not always."'],
        ['Duch se rozplynul. Na místě, kde stál, zůstala Slza ledu. Vrať se za Orinem do Skyreach.', 'The spirit faded. Where it stood, a Tear of Ice remained. Return to Orin in Skyreach.']
      )
    },
    flags: flags('scOrinTask'),
    dialog: {
      offer: L(
        ['Obě ručičky se teď třesou nejvíc nad jedním místem: nad ledovou jeskyní na severu Frostlands.', 'Both needles now tremble most over one place: the ice cave in the north of the Frostlands.'],
        ['Podle pověstí tam padl drak Vody, když bojoval s Ohnivým drakem. A teď tam někdo kope. Stoupenci, předpokládám.', 'By legend the Water dragon fell there when he fought the Fire dragon. And now someone is digging there. The followers, I suppose.'],
        ['Podíváš se tam? Jen… bez silné party nechoď. Lovci říkají, že kdo tam vejde, vidí věci, které tam nejsou.', 'Will you look? Just… don’t go without a strong party. Hunters say that whoever goes in sees things that aren’t there.']
      ),
      active: L(['Ledová jeskyně je na severu Frostlands. Úroveň kolem 44–48. A pamatuj: nevěř všemu, co uvidíš.', 'The ice cave is in the north of the Frostlands. Level around 44–48. And remember: don’t believe everything you see.']),
      ready: L(
        act('Orin zírá na Slzu ledu ve tvé dlani.', 'Orin stares at the Tear of Ice in your palm.', 'Duch draka Vody? Ty jsi… mluvil s drakem?', 'The spirit of the Water dragon? You… spoke with a dragon?'),
        ['„Nevěř stínům…“ Zajímavé. Iluze ukazují to, čeho se bojíme. Ale někdy i to, co nechceme vidět.', '"Do not trust the shadows…" Interesting. Illusions show what we fear. But sometimes also what we do not want to see.'],
        me('Ukázala mi Mága. S krví na rukou.', 'It showed me the Mage. With blood on his hands.'),
        act('Orin dlouho mlčí.', 'Orin is silent for a long time.', 'Mága znám třicet let. Je to dobrý člověk. Myslím. Byl.', 'I have known the Mage for thirty years. He is a good man. I think. He was.'),
        think('(Mág s krví na rukou. Jen iluze… Že?)', '(The Mage with blood on his hands. Just an illusion… right?)')
      ),
      done: L(['Od té doby přístroj ukazuje klidněji. Jako by se něco usadilo.', 'Since then the device points more calmly. As if something has settled.'])
    }
  },

  // Kovář Dalibor (kovárna): ledová jádra, černá zbroj se zlatým lvem, trollové u rudných cest.
  sc_dalibor_fetch: fetchQuest('sc_dalibor_fetch', 'scDaliborFetch', DALIBOR, SC_SMITHY, {
    title: ['Ledová jádra', 'Ice Cores'],
    brief: ['Přines Daliborovi 3× Ledové jádro z Frostlands.', 'Bring Dalibor 3 Ice Cores from the Frostlands.'],
    description: ['Kovář chladí nejlepší čepele v ledových jádrech z golemů. Zásoba mu došla.', 'The smith quenches his best blades in ice cores from golems. He ran out.'],
    objective: ['Získej 3× Ledové jádro (ledoví golemové ve Frostlands).', 'Get 3 Ice Cores (ice golems in the Frostlands).'],
    item: 'mat_ledove_jadro', qty: 3, target: meadow('frostlands_meadow_3', 'Jihozápadní sněžná pláň', 'ice_golem', FR),
    offer: [
      act('Dalibor ponoří rozžhavenou čepel do kádě. Voda zasyčí a čepel praskne.', 'Dalibor plunges a glowing blade into a vat. The water hisses and the blade cracks.', 'Zase! Voda je na horský kov moc měkká.', 'Again! Water is too soft for mountain metal.'),
      ['Dobrá čepel se chladí v ledovém jádru, ne ve vodě. Golemové ve Frostlands je nosí v hrudi. Přineseš mi tři?', 'A good blade is quenched in an ice core, not in water. The golems in the Frostlands carry them in their chests. Will you bring me three?']
    ],
    active: [['Ledoví golemové chodí po Jihozápadní sněžné pláni ve Frostlands. Jsou pomalí, ale tvrdí jako skála.', 'Ice golems walk the Southwestern Snowfield in the Frostlands. They are slow but hard as rock.']],
    ready: [
      act('Dalibor potěžká jádro v dlani a ušklíbne se.', 'Dalibor weighs a core in his palm and grins.', 'To je led, jaký potřebuju. Pořádný, starý.', 'That is the ice I need. Proper, old ice.'),
      ['Můj děd chladil v takovém ledu meče pro královskou stráž. Ty meče prý nikdy nepraskly. Ani v poslední bitvě.', 'My grandfather quenched swords for the royal guard in ice like this. They say those swords never broke. Not even in the last battle.']
    ],
    done: [['Čepele z tohohle ledu se nezlomí.', 'Blades from this ice do not break.']]
  }),
  sc_dalibor_errand: errand('sc_dalibor_errand', 'scDaliborErrand', DALIBOR, SC_SMITHY, SH, {
    title: ['Vzkaz pro Torvalda', 'A Message for Torvald'],
    brief: ['Vyřiď kováři Torvaldovi ve Stonehelmu Daliborův vzkaz.', 'Deliver Dalibor’s message to Torvald the smith in Stonehelm.'],
    description: ['Dalibor slyšel, že někdo nechal ve Stonehelmu opravit černou zbroj s korunou na helmě. Chce vědět víc.', 'Dalibor heard that someone had black armour with a crowned helm repaired in Stonehelm. He wants to know more.'],
    objective: ['Promluv s kovářem Torvaldem (Stonehelm, Kovárna Kamenné osady).', 'Talk to Torvald the smith (Stonehelm, Stone Settlement Smithy).'],
    visit: { building: 'stonehelm_smithy', npc: 'Kovář Torvald', label: ['Kovárna Kamenné osady', 'Stone Settlement Smithy'], region: SH,
      lines: [
        ['Dalibor tě posílá? Ten starý medvěd. Vyřiď mu, že mi dluží soudek piva.', 'Dalibor sent you? That old bear. Tell him he owes me a keg of beer.'],
        act('Torvald odloží kladivo a zvážní.', 'Torvald puts down his hammer and turns serious.', 'Černá zbroj? Ano. Přinesl ji muž v kápi, ne ten, kdo ji nosí. Platil zlatem s temným plamenem.', 'Black armour? Yes. A man in a hood brought it, not the one who wears it. He paid with gold bearing the dark flame.'),
        ['Na náprsníku byl pod černou barvou vidět zlatý lev. Někdo ho zatřel, ale špatně. Jako by to dělal narychlo… nebo nerad.', 'Under the black paint on the breastplate a golden lion could be seen. Someone painted over it, but badly. As if done in a hurry… or unwillingly.'],
        ['A ještě něco. Ta zbroj byla zevnitř studená. V kovárně, u rozpálené výhně. Studená jako hrob.', 'And one more thing. That armour was cold on the inside. In the smithy, next to the hot forge. Cold as a grave.']
      ] },
    offer: [
      ['Kovářské řemeslo je malý svět. Co se ukuje nebo opraví v jedné kovárně, ví za týden všechny ostatní.', 'The smith’s trade is a small world. What is forged or repaired in one smithy, all the others know within a week.'],
      ['Slyšel jsem, že Torvald ve Stonehelmu opravoval černou zbroj s korunou na helmě. Zajdi za ním a zeptej se. Mně by to po poště nenapsal.', 'I heard that Torvald in Stonehelm repaired black armour with a crown on the helm. Go to him and ask. He wouldn’t put it in a letter to me.']
    ],
    active: [['Torvald má kovárnu v Kamenné osadě ve Stonehelmu.', 'Torvald has his smithy in the Stone Settlement in Stonehelm.']],
    ready: [
      act('Dalibor zbledne.', 'Dalibor turns pale.', 'Zlatý lev pod černou barvou… To je znak staré královské stráže. Stráže, pro kterou kul můj děd.', 'A golden lion under black paint… That is the sign of the old royal guard. The guard my grandfather forged for.'),
      ['Kdo by nosil zbroj královské stráže a zatíral na ní lva? Zloděj by ji prodal. Tohle udělal někdo, kdo ji nosil… a styděl se.', 'Who would wear royal guard armour and paint over its lion? A thief would sell it. This was done by someone who wore it… and was ashamed.']
    ],
    done: [['Kdo zatírá zlatého lva, ten má co skrývat.', 'Whoever paints over a golden lion has something to hide.']]
  }),
  sc_dalibor_task: hunt('sc_dalibor_task', 'scDaliborTask', DALIBOR, SC_SMITHY, {
    title: ['Trollové u rudných cest', 'Trolls by the Ore Roads'],
    brief: ['Poraz 4 horské trolly, kteří přepadají vozy s rudou z Frostlands.', 'Defeat 4 mountain trolls attacking the ore carts from the Frostlands.'],
    description: ['Ruda pro Skyreach jezdí z Frostlands. Horští trollové na sněžných pláních převracejí vozy.', 'Ore for Skyreach comes from the Frostlands. Mountain trolls on the snowfields overturn the carts.'],
    goals: [{ key: 'defeat:mountain_troll', need: 4, text: ['Poraz horské trolly (Severozápadní sněžná pláň)', 'Defeat mountain trolls (Northwestern Snowfield)'], target: meadow('frostlands_meadow_4', 'Severozápadní sněžná pláň', 'mountain_troll', FR) }],
    offer: [
      ['Poslední vůz s rudou dojel bez rudy, bez koní a bez vozky. Jen kola.', 'The last ore cart arrived without ore, without horses and without a driver. Just the wheels.'],
      ['Horští trollové ve Frostlands. Dřív se drželi v horách, teď sešli k cestám. Bez rudy mi vyhasne výheň. Zbav cesty těch trollů.', 'Mountain trolls in the Frostlands. They used to keep to the mountains, now they’ve come down to the roads. Without ore my forge goes cold. Clear the roads of those trolls.']
    ],
    active: [['Trollové se drží na Severozápadní sněžné pláni. Míř na kolena, hlava je moc tvrdá.', 'The trolls keep to the Northwestern Snowfield. Aim for the knees, the head is too hard.']],
    ready: [
      act('Dalibor se zasměje tak, až se zatřese kovárna.', 'Dalibor laughs so hard the smithy shakes.', 'Vozy zase jezdí. Výheň hoří.', 'The carts run again. The forge burns.'),
      ['Víš co? Až tohle všechno skončí, ukuju ti něco pořádného. Se lvem, jestli budeš chtít.', 'You know what? When all this is over, I’ll forge you something proper. With a lion, if you want.'],
      think('(Se lvem… Kdyby věděl.)', '(With a lion… If only he knew.)')
    ],
    done: [['Až budeš potřebovat zbroj, víš, kde mě najdeš.', 'When you need armour, you know where to find me.']]
  }),

  // Alchymistka Ilona (alchymista): zlé sny o černém křídle, nemocní námořníci, pašeráci duší.
  sc_ilona_fetch: fetchQuest('sc_ilona_fetch', 'scIlonaFetch', ILONA, SC_ALCHEMIST, {
    title: ['Hlasy sirén', 'Voices of the Sirens'],
    brief: ['Přines Iloně 3× Sirénin hlasový krystal z Azure Coast.', 'Bring Ilona 3 Siren’s Voice Crystals from the Azure Coast.'],
    description: ['Alchymistka vaří lék proti zlým snům, které trápí půl města. Potřebuje hlasové krystaly sirén.', 'The alchemist is brewing a cure against the nightmares troubling half the city. She needs siren voice crystals.'],
    objective: ['Získej 3× Sirénin hlasový krystal (sirény na Azure Coast).', 'Get 3 Siren’s Voice Crystals (sirens on the Azure Coast).'],
    item: 'mat_sirenin_hlasovy_krystal', qty: 3, target: meadow('azure-coast_meadow_3', 'Severozápadní pobřežní louka II', 'siren', AZ),
    offer: [
      ['Lidé ve městě mají zlé sny. Všichni o tomtéž – o černém křídle, které zakryje citadelu, a o ohni, který nehřeje.', 'People in the city have nightmares. All about the same thing – a black wing that covers the citadel, and a fire that gives no warmth.'],
      ['Uspávací odvar nepomáhá. Ale zpěv sirén umí sny utišit. Když se jejich hlas uzavře do krystalu, dá se z něj uvařit lék.', 'Sleeping draughts don’t help. But the song of sirens can quiet dreams. When their voice is sealed in a crystal, a cure can be brewed from it.'],
      ['Přines mi tři hlasové krystaly z Azure Coast. A ucpi si uši, až budou zpívat.', 'Bring me three voice crystals from the Azure Coast. And plug your ears when they sing.']
    ],
    active: [['Sirény zpívají na severozápadním pobřeží Azure Coast. Když uslyšíš krásný hlas, utíkej – nebo bojuj.', 'Sirens sing on the northwest coast of the Azure Coast. When you hear a beautiful voice, run – or fight.']],
    ready: [
      act('Ilona přiloží krystal k uchu a zavře oči.', 'Ilona holds a crystal to her ear and closes her eyes.', 'Slyšíš? Pořád zpívají. Výborně. Lék bude hotový do večera.', 'Can you hear it? They are still singing. Excellent. The cure will be ready by evening.'),
      me('Ty taky máš ty sny?', 'Do you have those dreams too?'),
      ['Každou noc. A v posledním snu jsem pod tím křídlem viděla tebe. Se zlatým světlem v dlani.', 'Every night. And in the last dream I saw you under that wing. With golden light in your palm.']
    ],
    done: [['Lidé zase spí. Ale ten sen o křídle… ten mám pořád.', 'People sleep again. But that dream of the wing… I still have it.']]
  }),
  sc_ilona_errand: errand('sc_ilona_errand', 'scIlonaErrand', ILONA, SC_ALCHEMIST, AZ, {
    title: ['Recept pro Marisu', 'A Recipe for Marisa'],
    brief: ['Odnes recept léčitelce Marise na Azure Coast.', 'Take a recipe to Marisa the healer on the Azure Coast.'],
    description: ['V přístavu na Azure Coast onemocněli námořníci. Ilona posílá Marise recept na protijed.', 'Sailors in the harbour on the Azure Coast have fallen ill. Ilona is sending Marisa a recipe for an antidote.'],
    objective: ['Promluv s léčitelkou Marisou (Azure Coast, Dům léčitelky).', 'Talk to Marisa the healer (Azure Coast, Healer’s House).'],
    visit: { building: 'azure_healer', npc: 'Léčitelka Marisa', label: ['Dům léčitelky', 'Healer’s House'], region: AZ,
      lines: [
        ['Recept od Ilony? Bohové, díky. Námořníci z nočních lodí mají v krvi něco, co neznám. Horečka, černé žilky na rukou a šepot ze spaní.', 'A recipe from Ilona? Thank the gods. The sailors from the night ships have something in their blood I don’t know. Fever, black veins on their hands and whispering in their sleep.'],
        ['Všichni nosili bedny s černým voskem. Kdo se jich dotkl holou rukou, ten onemocněl.', 'They all carried crates with black wax. Whoever touched them with a bare hand fell ill.'],
        act('Marisa ztiší hlas.', 'Marisa lowers her voice.', 'A ze spaní šeptají pořád totéž: „Procitá. Pán procitá.“ Víš, co to znamená?', 'And in their sleep they keep whispering the same thing: "He awakens. The Master awakens." Do you know what it means?')
      ] },
    offer: [
      ['Marisa z Azure Coast mi poslala holuba. V přístavu onemocněli námořníci a ona neví, co s nimi.', 'Marisa from the Azure Coast sent me a pigeon. Sailors in the harbour have fallen ill and she doesn’t know what to do with them.'],
      ['Mám recept na protijed, který by mohl pomoct. Odneseš ho? Holubovi bych ho nesvěřila.', 'I have a recipe for an antidote that might help. Will you take it? I wouldn’t trust it to a pigeon.']
    ],
    active: [['Marisa má Dům léčitelky v přístavu na Azure Coast.', 'Marisa has the Healer’s House in the harbour on the Azure Coast.']],
    ready: [
      ['Černé žilky, šepot… Temná magie v bednách. Tak proto ty sny – někdo vozí tmu přes celou Aurii.', 'Black veins, whispering… Dark magic in the crates. So that is why the dreams – someone is carrying darkness across all of Auria.'],
      act('Ilona upustí zkumavku.', 'Ilona drops a vial.', 'Pán procitá? Babička tak říkala, když nás chtěla vystrašit: „Až Pán procitne, černé křídlo zakryje nebe.“ Myslela jsem, že je to jen pohádka.', 'The Master awakens? My grandmother used to say that when she wanted to scare us: "When the Master awakens, a black wing will cover the sky." I thought it was just a fairy tale.')
    ],
    done: [['Marisa píše, že se námořníci uzdravují. Ale šeptat nepřestali.', 'Marisa writes that the sailors are recovering. But they haven’t stopped whispering.']]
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
    objectiveTarget: { type: 'cave', label: t('Jeskyně pašeráků', 'Smugglers’ Cave'), ...AZURE_CAVE },
    caveBattle: {
      ...AZURE_CAVE,
      recommendedLevel: 46, levelLabel: '46–50',
      monsters: [['succubus', 50, t('Obchodnice s krystaly', 'Crystal Merchant'), true], ['incubus', 48], ['merfolk_warrior', 46]],
      item: 'black_wax_crate',
      comicRequest: 'soul_smugglers',
      notes: N(
        ['Krásná obchodnice se usmívala až do konce. „Za takové světlo by Pán zaplatil víc než za všechny bedny,“ zašeptala a rozplynula se v purpurovém dýmu.', 'The beautiful merchant smiled until the very end. "The Master would pay more for such light than for all the crates," she whispered and dissolved in purple smoke.'],
        ['V koutě jeskyně stojí desítky beden s černým voskem. Jednu sis vzal jako důkaz. Ostatní nechají rybáři potopit v hlubině.', 'Dozens of crates with black wax stand in the corner of the cave. You took one as proof. The fishermen will sink the rest in the deep.'],
        ['Vrať se za Ilonou do Skyreach.', 'Return to Ilona in Skyreach.']
      )
    },
    flags: flags('scIlonaTask'),
    dialog: {
      offer: L(
        ['Bedny s černým voskem končí v jeskyni na severozápadě Azure Coast. Albrecht to řekl Orinovi a Orin mně.', 'The crates with black wax end up in a cave on the northwest of the Azure Coast. Albrecht told Orin and Orin told me.'],
        ['Krásní obchodníci s očima jako uhlíky… To nejsou lidé. To jsou démoni, kteří kupují duše a prodávají sny.', 'Beautiful merchants with eyes like embers… Those aren’t people. Those are demons who buy souls and sell dreams.'],
        ['Zastav to. Kvůli námořníkům, kvůli snům… a kvůli mně. Chci zase spát.', 'Stop it. For the sailors, for the dreams… and for me. I want to sleep again.']
      ),
      active: L(['Jeskyně je na severozápadním pobřeží Azure Coast. Úroveň kolem 46–50. Nedívej se jim do očí.', 'The cave is on the northwest coast of the Azure Coast. Level around 46–50. Don’t look into their eyes.']),
      ready: L(
        act('Ilona opatrně odklopí víko bedny. Uvnitř se lesknou krystalové střepy.', 'Ilona carefully lifts the crate’s lid. Crystal shards glitter inside.', 'Krystaly duší… stovky. Kolik jich už odvezli?', 'Soul crystals… hundreds. How many have they already taken?'),
        me('Obchodnice říkala, že by Pán za moje světlo zaplatil víc než za všechny bedny.', 'The merchant said the Master would pay more for my light than for all the crates.'),
        ['Tvoje světlo? Tak ten sen nelhal.', 'Your light? So the dream didn’t lie.']
      ),
      done: L(['Sny o černém křídle slábnou. Ale nezmizely.', 'The dreams of the black wing are fading. But they have not gone.'])
    }
  },

  // Lovec Radek (lovecký dům): bouřková pírka, zprávy o stopách od Svena, harpyje nad stády.
  sc_radek_fetch: fetchQuest('sc_radek_fetch', 'scRadekFetch', RADEK, SC_LODGE, {
    title: ['Bouřková pírka', 'Storm Feathers'],
    brief: ['Přines Radkovi 4× Bouřkové pírko.', 'Bring Radek 4 Storm Feathers.'],
    description: ['Lovec dělá šípy, které letí i proti větru. Potřebuje bouřková pírka z bouřňáků.', 'The hunter makes arrows that fly even against the wind. He needs storm feathers from thunderkites.'],
    objective: ['Získej 4× Bouřkové pírko (bouřňáci na nebeských loukách).', 'Get 4 Storm Feathers (thunderkites on the sky meadows).'],
    item: 'mat_bourkove_pirko', qty: 4, target: meadow('skyreach-citadel_meadow_2', 'Západní nebeská louka', 'thunderkite', SC),
    offer: [
      act('Radek ti podá šíp a kývne k oknu.', 'Radek hands you an arrow and nods towards the window.', 'Zkus ho hodit proti větru. … Vidíš? Spadl ti k nohám.', 'Try throwing it against the wind. … See? It fell at your feet.'),
      ['Tady nahoře fouká pořád. Šíp s obyčejným pírkem je k ničemu. Ale s bouřkovým letí rovně i ve vichru.', 'Up here the wind blows all the time. An arrow with an ordinary feather is useless. But with a storm feather it flies straight even in a gale.'],
      ['Přineseš mi čtyři? Lovec lovci.', 'Will you bring me four? Hunter to hunter.']
    ],
    active: [['Bouřňáci létají na Západní nebeské louce. Pírka jim jiskří – nesahej na ně mokrou rukou.', 'Thunderkites fly over the Western Sky Meadow. Their feathers spark – don’t touch them with a wet hand.']],
    ready: [
      ['Pěkná pírka. Čistě vytržená. Kdo tě učil?', 'Fine feathers. Cleanly plucked. Who taught you?'],
      me('Starý lovec z Greenvale. Vít.', 'An old hunter from Greenvale. Vít.'),
      act('Radek se zarazí.', 'Radek stops short.', 'Vít? Šedivý, s jizvou přes obočí? Kdysi sloužil tady v citadele. Odešel tu noc, kdy padl královský hrad, a už se nevrátil.', 'Vít? Grey, with a scar across his brow? He once served here in the citadel. He left the night the royal castle fell and never came back.'),
      think('(Vít sloužil v citadele? Nikdy mi o tom neřekl.)', '(Vít served in the citadel? He never told me.)')
    ],
    done: [['Šípy letí, jak mají. Vít by byl spokojený.', 'The arrows fly as they should. Vít would be pleased.']]
  }),
  sc_radek_errand: errand('sc_radek_errand', 'scRadekErrand', RADEK, SC_LODGE, FR, {
    title: ['Lovec ze severu', 'The Hunter from the North'],
    brief: ['Vyřiď lovci Svenovi ve Frostlands, že Radek potřebuje zprávy o stopách.', 'Tell Sven the hunter in the Frostlands that Radek needs news of the tracks.'],
    description: ['Radek a Sven si vyměňují zprávy o stopách zvěře. Radek chce vědět, proč monstra táhnou na jih.', 'Radek and Sven exchange news about animal tracks. Radek wants to know why the monsters are moving south.'],
    objective: ['Promluv s lovcem Svenem (Frostlands, Chata lovce kožešin).', 'Talk to Sven the hunter (Frostlands, Fur Hunter’s Lodge).'],
    visit: { building: 'frostlands_lodge', npc: 'Lovec Sven', label: ['Chata lovce kožešin', 'Fur Hunter’s Lodge'], region: FR,
      lines: [
        ['Radek se ptá na stopy? Řekni mu, že monstra neutíkají před zimou. Utíkají před něčím ze severu – z ledové jeskyně.', 'Radek asks about the tracks? Tell him the monsters are not fleeing the winter. They flee from something in the north – from the ice cave.'],
        act('Sven přiloží do kamen a chvíli mlčí.', 'Sven adds wood to the stove and is silent for a while.', 'A ještě něco. Před týdnem v noci jsem viděl rytíře v černé zbroji. Šel na jih, ke Skyreach. Sám, pěšky, bez pochodně.', 'And one more thing. A week ago at night I saw a knight in black armour. He was going south, towards Skyreach. Alone, on foot, without a torch.'),
        ['Sníh pod ním černal. A víš, co bylo nejdivnější? Zastavil se u hrobu lovce na kraji lesa a dlouho tam stál. Jako by se modlil.', 'The snow blackened under him. And you know what was strangest? He stopped at a hunter’s grave at the edge of the forest and stood there for a long time. As if he were praying.']
      ] },
    offer: [
      ['Sven ve Frostlands zná sever líp než kdokoli. Každou zimu si posíláme zprávy o stopách.', 'Sven in the Frostlands knows the north better than anyone. Every winter we send each other news of the tracks.'],
      ['Letos táhnou monstra na jih dřív a ve větších stádech. Zajdi za ním a zeptej se proč. Mně by to po kurýrovi nenapsal – nevěří papíru.', 'This year the monsters are moving south earlier and in bigger herds. Go to him and ask why. He wouldn’t write it for a courier – he doesn’t trust paper.']
    ],
    active: [['Sven bydlí v Chatě lovce kožešin ve Frostlands.', 'Sven lives in the Fur Hunter’s Lodge in the Frostlands.']],
    ready: [
      ['Rytíř v černé zbroji šel ke Skyreach? Pak je blíž, než si myslíš. Možná je už tady.', 'A knight in black armour went towards Skyreach? Then he is closer than you think. Maybe he is already here.'],
      ['Modlil se u lovcova hrobu… To nedává smysl. Netvor se nemodlí.', 'He prayed at a hunter’s grave… That makes no sense. A monster doesn’t pray.'],
      think('(Rytíř, který vyvraždil můj rod… a modlí se u hrobů?)', '(The knight who slaughtered my family… and prays at graves?)')
    ],
    done: [['Sledujeme stopy dál. Kdybychom něco našli, dozvíš se to první.', 'We keep following the tracks. If we find anything, you will be the first to know.']]
  }),
  sc_radek_task: hunt('sc_radek_task', 'scRadekTask', RADEK, SC_LODGE, {
    title: ['Harpyje nad stády', 'Harpies over the Herds'],
    brief: ['Poraz 6 harpyjí, které odnášejí ovce z pastvin.', 'Defeat 6 harpies carrying sheep off the pastures.'],
    description: ['Harpyje se slétají nad pastvinami u citadely a odnášejí ovce. Pastevci prosí o pomoc.', 'Harpies gather over the pastures by the citadel and carry off sheep. The shepherds beg for help.'],
    goals: [{ key: 'defeat:harpy', need: 6, text: ['Poraz harpyje (Severní nebeská louka)', 'Defeat harpies (Northern Sky Meadow)'], target: meadow('skyreach-citadel_meadow_1', 'Severní nebeská louka', 'harpy', SC) }],
    offer: [
      ['Harpyjí je letos dvakrát víc. Pastevci přišli o třetinu stáda a v noci hlídají s vidlemi.', 'There are twice as many harpies this year. The shepherds have lost a third of their flock and keep watch at night with pitchforks.'],
      ['Já jsem sám a harpyje jsou rychlé. Pomoz pastevcům, dokud mají co pást.', 'I am alone and harpies are fast. Help the shepherds while they still have something to graze.']
    ],
    active: [['Harpyje krouží nad Severní nebeskou loukou. Útoč, když se snášejí – nahoře je nedostaneš.', 'The harpies circle over the Northern Sky Meadow. Strike when they swoop – you won’t reach them up high.']],
    ready: [
      act('Radek ti podá hrnek horkého mléka.', 'Radek hands you a mug of hot milk.', 'Pastevci ti posílají sýr a díky. Já jen díky. A tohle mléko, to je od nich taky.', 'The shepherds send you cheese and thanks. I just send thanks. And this milk is from them too.'),
      ['Vít by byl hrdý. Kdyby ses někdy chtěl dozvědět, co dělal v citadele, zeptej se Aldrica. Ten si pamatuje všechno.', 'Vít would be proud. If you ever want to know what he did in the citadel, ask Aldric. He remembers everything.']
    ],
    done: [['Teď už ti věří celé město.', 'Now the whole city trusts you.']]
  }),

  // ------------------------------------------------------------------ úr. 52: starosta a tři sluje
  sc_mayor_trust: {
    id: 'sc_mayor_trust',
    title: t('Důvěra starosty', 'The Mayor’s Trust'),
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
      offer: L(
        ['Moji lidé o tobě mluví. Lada, Orin, Dalibor, Ilona, Radek… Takovou shodu jsem v tomhle městě nezažil.', 'My people talk about you. Lada, Orin, Dalibor, Ilona, Radek… I have never seen such agreement in this city.'],
        act('Starosta vstane a zavře dveře radnice.', 'The mayor gets up and closes the doors of the town hall.', 'Pojď dál.', 'Come in.')
      ),
      active: L(['Posaď se. Tohle nejsou věci pro nástěnku.', 'Sit down. These are not things for the notice board.']),
      ready: L(
        ['Stoupenci temného plamene platí ve Skyreach zlatem. Starým zlatem – s ražbou zlatého lva. Z pokladnice královského hradu, který padl před dvaceti lety.', 'The followers of the dark flame pay in Skyreach with gold. Old gold – minted with the golden lion. From the treasury of the royal castle that fell twenty years ago.'],
        ['Kupují zásoby, zbraně, mlčení. Kurýr Mirek to zjistil. Proto se nevrátil.', 'They buy supplies, weapons, silence. Mirek the courier found that out. That’s why he never came back.'],
        ['Usídlili se ve třech slujích tady ve Skyreach: na severu za skalami, na jihu u Louky gryfů a na západě pod útesy.', 'They have settled in three hollows here in Skyreach: in the north behind the rocks, in the south by the Griffin Meadow and in the west under the cliffs.'],
        me('A Rytíř smrti?', 'And the Death Knight?'),
        ['Jestli tu byl, oni to vědí. Vyber si, kterou sluj vyčistíš první – na pořadí nezáleží.', 'If he was here, they know it. Choose which hollow you clear first – the order does not matter.'],
        act('Aldric se zarazí u dveří.', 'Aldric pauses at the door.', 'A ještě něco. Radek říkal, že tě vychoval Vít. Vít byl kdysi královský strážce. Nejlepší, jakého jsem znal. Až se vrátíš, řeknu ti o něm víc.', 'And one more thing. Radek said Vít raised you. Vít was once a royal guard. The best I ever knew. When you come back, I’ll tell you more about him.')
      ),
      done: L(['Tři sluje. Na pořadí nezáleží – jen se vrať živý.', 'Three hollows. The order does not matter – just come back alive.'])
    }
  },
  sc_cave_north: {
    id: 'sc_cave_north', title: t('Severní sluj', 'The Northern Hollow'),
    brief: t('Vyčisti Severní sluj stoupenců (Skyreach, sever). Pozor: úroveň 52–56.', 'Clear the followers’ Northern Hollow (Skyreach, north). Beware: level 52–56.'),
    giver: MAYOR,
    description: t('Na severu Skyreach mají stoupenci sluj, kde vyplácejí zlato. Pokladník tam vede knihu všech plateb – i jmen těch, kdo je brali.', 'In the north of Skyreach the followers have a hollow where they pay out gold. Their treasurer keeps a book of all payments there – and the names of those who took them.'),
    objective: t('Poraz stoupence v Severní sluji (Skyreach, sever).', 'Defeat the followers in the Northern Hollow (Skyreach, north).'),
    returnTo: t('Sluj je vyčištěná.', 'The hollow is cleared.'),
    reward: reward(300, 6000), region: SC, requires: ['sc_mayor_trust'], rewardGold: 300, rewardXp: heroXp(6000), rewardLight: 1,
    autoComplete: true, waitRequiresFollowUp: true, followUp: 'sc_to_mystic',
    objectiveItem: { id: 'follower_pay_ledger', qty: 1 },
    giverTarget: SC_HALL,
    objectiveTarget: { type: 'cave', label: t('Severní sluj', 'The Northern Hollow'), ...CAVE_NORTH },
    caveBattle: followerCave(CAVE_NORTH, [52, 56],
      [['orc_shaman', 56, ['Pokladník stoupenců', 'The Followers’ Treasurer'], true], ['ogre', 54], ['orc_warrior', 53], ['harpy', 52]],
      'follower_pay_ledger',
      [['Pokladník padl na své truhly a zlaté mince se lvem se rozkutálely po kamenech.', 'The treasurer fell onto his chests and gold coins with the lion rolled across the stones.'],
        ['Vzal sis Výplatní knihu stoupenců. Na poslední stránce stojí: „Mirek, kurýr – umlčen. 30 zl.“', 'You took the Followers’ Pay Ledger. On the last page it reads: "Mirek, courier – silenced. 30 g."']]),
    flags: flags('scCaveNorth'),
    dialog: {
      offer: L(['Severní sluj je za skalami na severovýchodě. Tam vyplácejí zlato. Pokladník je opatrný – nenech ho utéct s knihou.', 'The Northern Hollow is behind the rocks in the northeast. That is where they pay out gold. The treasurer is careful – don’t let him escape with the book.']),
      active: L(['Severní sluj – za skalami na severovýchodě Skyreach.', 'The Northern Hollow – behind the rocks in the northeast of Skyreach.']),
      ready: L(['Kniha plateb… Jména polovičky obchodníků z mého města. A Mirek.', 'A book of payments… The names of half the merchants in my city. And Mirek.']),
      done: L(['S tou knihou mám práce na celý rok. A Lada má aspoň jistotu.', 'That book gives me work for a whole year. And Lada at least knows for certain.'])
    }
  },
  sc_cave_south: {
    id: 'sc_cave_south', title: t('Jižní sluj', 'The Southern Hollow'),
    brief: t('Vyčisti Jižní sluj stoupenců (Skyreach, jihovýchod). Pozor: úroveň 53–57.', 'Clear the followers’ Southern Hollow (Skyreach, southeast). Beware: level 53–57.'),
    giver: MAYOR,
    description: t('Jižní sluj u Louky gryfů je pokladnice stoupenců. Hlídá ji jejich kapitán a krotí tam gryfy temnou magií.', 'The Southern Hollow by the Griffin Meadow is the treasury of the followers. Their captain guards it and tames griffins there with dark magic.'),
    objective: t('Poraz stoupence v Jižní sluji (Skyreach, jihovýchod).', 'Defeat the followers in the Southern Hollow (Skyreach, southeast).'),
    returnTo: t('Sluj je vyčištěná.', 'The hollow is cleared.'),
    reward: reward(300, 6000), region: SC, requires: ['sc_mayor_trust'], rewardGold: 300, rewardXp: heroXp(6000), rewardLight: 1,
    autoComplete: true, waitRequiresFollowUp: true, followUp: 'sc_to_mystic',
    objectiveItem: { id: 'follower_gold_chest', qty: 1 },
    giverTarget: SC_HALL,
    objectiveTarget: { type: 'cave', label: t('Jižní sluj', 'The Southern Hollow'), ...CAVE_SOUTH },
    caveBattle: followerCave(CAVE_SOUTH, [53, 57],
      [['orc_warrior', 57, ['Kapitán stoupenců', 'The Followers’ Captain'], true], ['troll', 55], ['griffin', 54], ['orc_shaman', 53]],
      'follower_gold_chest',
      [['Kapitán stoupenců klesl k zemi. Gryf, kterého držel na řetězu temné magie, se oklepal a odletěl k Louce gryfů.', 'The followers’ captain sank to the ground. The griffin he held on a chain of dark magic shook itself and flew off to the Griffin Meadow.'],
        ['Vzal sis Truhličku se zlatem stoupenců. Na každé minci je zlatý lev – stejný jako na spínadle, ve kterém tě našla Vesna.', 'You took the Followers’ Gold Chest. There is a golden lion on every coin – the same as on the clasp Vesna found you in.']]),
    flags: flags('scCaveSouth'),
    dialog: {
      offer: L(['Jižní sluj je u Louky gryfů na jihovýchodě. Pokladnice stoupenců. Kapitán tam krotí gryfy – buď připravený na útok shora.', 'The Southern Hollow is by the Griffin Meadow in the southeast. The followers’ treasury. The captain tames griffins there – be ready for an attack from above.']),
      active: L(['Jižní sluj – u Louky gryfů na jihovýchodě Skyreach.', 'The Southern Hollow – by the Griffin Meadow in the southeast of Skyreach.']),
      ready: L(
        act('Aldric vezme jednu minci a dlouho ji obrací v prstech.', 'Aldric takes one coin and turns it in his fingers for a long time.', 'Zlato padlého hradu. Viděl jsem ho naposledy, když jsem byl mladý písař. Těžko se na něj dívá.', 'Gold of the fallen castle. I last saw it when I was a young scribe. It is hard to look at.')
      ),
      done: L(['Zlato vrátíme lidem, které stoupenci okradli. Králi už ho vrátit nemůžeme.', 'We will return the gold to the people the followers robbed. We can no longer return it to the king.'])
    }
  },
  sc_cave_west: {
    id: 'sc_cave_west', title: t('Západní sluj', 'The Western Hollow'),
    brief: t('Vyčisti Západní sluj stoupenců (Skyreach, západ). Pozor: úroveň 54–58.', 'Clear the followers’ Western Hollow (Skyreach, west). Beware: level 54–58.'),
    giver: MAYOR,
    description: t('Na západě pod útesy mají stoupenci svatyni temného plamene. Vede ji jejich kněz a modlí se tam k Pánovi.', 'In the west under the cliffs the followers have a shrine of the dark flame. Their priest leads it and they pray to the Master there.'),
    objective: t('Poraz stoupence v Západní sluji (Skyreach, západ).', 'Defeat the followers in the Western Hollow (Skyreach, west).'),
    returnTo: t('Sluj je vyčištěná.', 'The hollow is cleared.'),
    reward: reward(300, 6000), region: SC, requires: ['sc_mayor_trust'], rewardGold: 300, rewardXp: heroXp(6000), rewardLight: 1,
    autoComplete: true, waitRequiresFollowUp: true, followUp: 'sc_to_mystic',
    objectiveItem: { id: 'follower_banner', qty: 1 },
    giverTarget: SC_HALL,
    objectiveTarget: { type: 'cave', label: t('Západní sluj', 'The Western Hollow'), ...CAVE_WEST },
    caveBattle: followerCave(CAVE_WEST, [54, 58],
      [['orc_shaman', 58, ['Kněz temného plamene', 'Priest of the Dark Flame'], true], ['wraith', 56], ['ogre', 55], ['thunderkite', 54]],
      'follower_banner',
      [['Kněz temného plamene v posledním dechu zvedl ruce k oltáři: „Pane… procitni…“ Pak zhasl jako svíce.', 'With his last breath the priest of the dark flame raised his hands to the altar: "Master… awaken…" Then he went out like a candle.'],
        ['Na oltáři hoří purpurový plamen, který nehřeje. Strhl jsi Prapor temného plamene, který nad ním visel.', 'A purple flame that gives no warmth burns on the altar. You tore down the Banner of the Dark Flame that hung above it.']]),
    flags: flags('scCaveWest'),
    dialog: {
      offer: L(['Západní sluj je pod útesy na západě. Mají tam svatyni. Kněz je nebezpečnější než kapitán – bojuje magií.', 'The Western Hollow is under the cliffs in the west. They have a shrine there. The priest is more dangerous than the captain – he fights with magic.']),
      active: L(['Západní sluj – pod útesy na západě Skyreach.', 'The Western Hollow – under the cliffs in the west of Skyreach.']),
      ready: L(['Svatyně temného plamene přímo pod mým městem… A oheň, který nehřeje. Přesně jako v Ilonině snu.', 'A shrine of the dark flame right under my city… And a fire that gives no warmth. Just like in Ilona’s dream.']),
      done: L(['Prapor spálíme na náměstí. Ať lidé vidí, že se tma dá porazit.', 'We will burn the banner in the square. Let the people see that darkness can be defeated.'])
    }
  },
  sc_to_mystic: {
    id: 'sc_to_mystic',
    title: t('Po stopě na ostrovy', 'The Trail to the Islands'),
    brief: t('Rytíř smrti odešel na Mystic Isles. Dopluj tam lodí z přístaviště na Azure Coast.', 'The Death Knight left for the Mystic Isles. Sail there on the ship from the pier on the Azure Coast.'),
    giver: t('Poslední stoupenec', 'The Last Follower'),
    description: t('Poslední stoupenec ve slujích prozradil, že Rytíř smrti byl ve Skyreach, vzal zlato pro Pána a odešel na Mystic Isles. Ostrovy prý drží pohromadě stará magie a mlha, která mate smysly.', 'The last follower in the hollows revealed that the Death Knight was in Skyreach, took the gold for the Master and left for the Mystic Isles. The islands are said to be held together by old magic and a mist that confuses the senses.'),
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
    description: t('Ostrovy spojují portály a v mlze se snadno zabloudí. Na Mlžném ostrůvku je jeskyně – stopy černých bot ve vlhkém písku vedou tam.', 'The islands are connected by portals and it is easy to get lost in the mist. There is a cave on the Misty Islet – tracks of black boots in the wet sand lead there.'),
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
        ['Strážce se rozpadl na krystalový prach. Na zemi leží stříbrná maska stoupence – zevnitř studená jako led.', 'The guardian crumbled into crystal dust. A silver follower mask lies on the ground – cold as ice on the inside.'],
        ['Když vyjdeš z jeskyně, mlha se na okamžik roztrhne. Na protějším ostrově, přes úzký pruh vody, stojí rytíř v černé zbroji. Bez helmy.', 'When you leave the cave, the mist tears apart for a moment. On the opposite island, across a narrow strip of water, stands a knight in black armour. Without his helm.'],
        ['Vaše oči se střetnou. Jeho zaplanou zlatě – stejně jako tvůj střep – a hned zase purpurově. Rytíř o krok ustoupí, jako by se lekl. Pak se otočí a zmizí v portálu.', 'Your eyes meet. His flare gold – just like your shard – and at once purple again. The knight steps back as if startled. Then he turns and vanishes into a portal.'],
        ['(Je tady. Tak blízko. A ty oči… Proč se mě lekl? Musím najít ten správný ostrov!)', '(He is here. So close. And those eyes… Why was he startled by me? I have to find the right island!)']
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
    description: t('Každý portál vede jinam a mlha mate smysly – ostrov, který byl vlevo, je najednou vpravo. Rytíř smrti nechal na ostrovech stráže, aby tě zdržely. Každá poražená stráž ti ukáže kousek cesty.', 'Every portal leads somewhere else and the mist confuses the senses – an island that was on the left is suddenly on the right. The Death Knight left guards on the islands to delay you. Every guard you defeat shows you a piece of the way.'),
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
    brief: t('Stopy vedou na Astrální ostrov. V jeskyni čeká zadní stráž Rytíře smrti. Pozor: úroveň 62–65.', 'The tracks lead to the Astral Isle. The Death Knight’s rearguard waits in the cave. Beware: level 62–65.'),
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
        ['Jeskyně je prázdná. Uprostřed dohasíná portál a kámen kolem něj je ještě teplý. Rytíř smrti odešel jen chvíli před tebou.', 'The cave is empty. In the middle a portal is dying out and the stone around it is still warm. The Death Knight left only moments before you.'],
        ['Na zemi leží Úlomek černé helmy. Na vnitřní straně je vyrytá iniciála a malý lev – jako by si ho tam někdo kdysi vyryl sám.', 'A Shard of a Black Helm lies on the ground. On the inside an initial and a small lion are carved – as if someone once carved them there himself.'],
        ['Velitel zadní stráže v posledním dechu zašeptal: „Pán ho volá… do Stínové říše. Už se mu vzpírá příliš dlouho…“', 'With his last breath the rearguard commander whispered: "The Master calls him… to the Shadow Realm. He has resisted him too long…"'],
        ['(Vzpírá se Pánovi? Zase mi utekl. Musím za Mágem – on ví, co je Stínová říše.)', '(He resists the Master? He escaped me again. I must go to the Mage – he knows what the Shadow Realm is.)']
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
      offer: L(['Vrátil ses z ostrovů. Je to na tobě vidět. Co se stalo?', 'You came back from the islands. It shows on you. What happened?']),
      active: L(['Mluv. Všechno.', 'Speak. Everything.']),
      ready: L(
        me('Viděl jsem ho. Přes vodu, bez helmy. Jeho oči zazářily zlatě – jako můj střep. A pak se mě lekl.', 'I saw him. Across the water, without his helm. His eyes shone gold – like my shard. And then he was startled by me.'),
        act('Mág zbledne a opře se o stůl.', 'The Mage turns pale and leans on the table.', 'Zlatě… Ne. To není možné. Po tolika letech…', 'Gold… No. That’s not possible. After so many years…'),
        me('A velitel jeho stráže říkal, že ho Pán volá do Stínové říše. Že se mu vzpírá.', 'And the commander of his guard said the Master calls him to the Shadow Realm. That he resists him.'),
        ['Stínová říše… Pevnost stoupenců. Tam se scházejí ti, kdo slouží Pánovi. Tam se láme vůle.', 'The Shadow Realm… The fortress of the followers. That is where those who serve the Master gather. That is where wills are broken.'],
        ['Byl jsem tam. Kdysi. Dávno.', 'I was there. Once. Long ago.'],
        act('Mág se zarazí, jako by řekl víc, než chtěl.', 'The Mage stops short, as if he had said more than he wanted.'),
        ['Rytíř smrti tě čeká. Ne proto, že by tě chtěl zabít – proto, že ho tam Pán drží. Jdi. A až se vrátíš… řeknu ti všechno. O záři, o té ženě, o sobě. Slibuji.', 'The Death Knight is waiting for you. Not because he wants to kill you – because the Master holds him there. Go. And when you return… I will tell you everything. About the glow, about that woman, about myself. I promise.'],
        think('(„Byl jsem tam.“ Co dělal Mág v pevnosti stoupenců? A proč mu pořád věřím?)', '("I was there." What was the Mage doing in the fortress of the followers? And why do I still trust him?)')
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
    description: t('Stínovou říši hlídají nemrtví a démoni – padlí, kterým Pán nedovolil odejít. Než dojdeš k Rytíři smrti, musíš projít jejich řadami.', 'The Shadow Realm is guarded by the undead and demons – the fallen whom the Master did not allow to leave. Before you reach the Death Knight, you must pass through their ranks.'),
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
    description: t('Tohle je konec honby. Rytíř smrti, který podle kroniky vyvraždil tvůj rod, čeká v jeskyni pod pevností. Tentokrát neuteče.', 'This is the end of the hunt. The Death Knight who, according to the chronicle, slaughtered your family waits in the cave beneath the fortress. This time he will not escape.'),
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
      comic: 'death_knight_memories',
      choice: 'dk_fate', // po komiksu okno Osud Rytíře smrti (ui/storyChoice.js) → úkol sr_mage_truth
      notes: N(
        ['Rytíř smrti klesl na kolena. Jeho meč se zlomil o kámen a ozvěna se nesla celou jeskyní.', 'The Death Knight sank to his knees. His sword broke against the stone and the echo carried through the whole cave.'],
        ['Střep na tvém opasku vzplál zlatě silněji než kdy předtím. Z praskající zbroje prosvítá světlo – a tentokrát nezhasne.', 'The shard on your belt flared gold brighter than ever before. Light shines through the cracking armour – and this time it does not go out.'],
        ['Rytíř zvedne hlavu. Hlas má chraplavý, jako by nemluvil celá léta: „To světlo… Znám ho. Odkud ho máš?“', 'The knight raises his head. His voice is hoarse, as if he had not spoken for years: "That light… I know it. Where did you get it?"']
      )
    },
    flags: flags('srDeathKnight'),
    dialog: { offer: [], active: [], ready: [], done: [] }
  },
  // ------------------------------------------------------------------ úr. 70: Mágovo přiznání a rozhodnutí
  // Zadá se po volbě o osudu Rytíře smrti (WorldScene – okno dk_fate). Po odevzdání okno
  // mage_fate (InteriorScene – quest.readyChoice): odpustit / zabít; karma pod −50 = bez volby.
  sr_mage_truth: {
    id: 'sr_mage_truth',
    title: t('Mágovo přiznání', 'The Mage’s Confession'),
    brief: t('Rytíř smrti řekl, kdo zabil tvou babičku. Vrať se za Mágem do Hvězdárny.', 'The Death Knight told you who killed your grandmother. Return to the Mage in the Observatory.'),
    giver: 'Mág v Hvězdárně',
    description: t('„Ten, kdo ji zabil… dnes mu říkáš Mágu.“ Mág slíbil, že ti po návratu řekne všechno. Je čas, aby slib dodržel.', '"The one who killed her… today you call him Mage." The Mage promised to tell you everything when you returned. It is time he kept that promise.'),
    objective: t('Promluv s Mágem v Hvězdárně.', 'Talk to the Mage in the Observatory.'),
    returnTo: t('Promluv s Mágem v Hvězdárně.', 'Talk to the Mage in the Observatory.'),
    reward: t('Rozhodnutí, které změní tvou cestu.', 'A decision that will change your path.'),
    region: GV, requires: ['sr_death_knight'], objectiveCheck: () => true,
    readyChoice: 'mage_fate',
    // Celé přiznání je v bublinách komiksu (repliky 1–5), po něm jen řádek o dokončení a okno volby.
    readyComic: { id: 'mage_confession', skip: 5 },
    giverTarget: G_OBSERVATORY,
    flags: flags('srMageTruth'),
    dialog: {
      offer: [], active: L(['Vrátil ses. A podle tvého pohledu už víš.', 'You came back. And by the look on your face, you already know.']),
      ready: L(
        act('Mág sedí u stolu nad otevřenou knihou. Když vejdeš, nezvedne hlavu.', 'The Mage sits at his desk over an open book. When you come in, he does not look up.', 'Vrátil ses. A podle tvého pohledu už víš.', 'You came back. And by the look on your face, you already know.'),
        me('Rytíř smrti mi řekl, kdo zabil mou babičku.', 'The Death Knight told me who killed my grandmother.'),
        act('Mág pomalu zavře knihu. Ruce se mu třesou.', 'The Mage slowly closes the book. His hands are shaking.', 'Bylo mi sedmnáct, když jsem se k nim přidal. Chtěl jsem moc – víc, než mi kdy mohly dát knihy. Temný drak sliboval všechno.', 'I was seventeen when I joined them. I wanted power – more than books could ever give me. The dark dragon promised everything.'),
        ['Tu noc jsem dostal rozkaz. Poslední z rodu, mladá královna. Udělal jsem to. A když její světlo vzplanulo… pochopil jsem, co jsem zničil. Ještě tu noc jsem od nich utekl.', 'That night I was given an order. The last of the bloodline, a young queen. I did it. And when her light flared up… I understood what I had destroyed. That same night I fled from them.'],
        ['Od té doby jsem hledal, jestli někdo přežil. Když jsi mi přinesl ten střep a uviděl jsem tu záři… poznal jsem ji. Měl jsem ti to říct hned. Bál jsem se.', 'Since then I have searched for anyone who survived. When you brought me that shard and I saw the glow… I recognised it. I should have told you at once. I was afraid.']
      ),
      done: []
    }
  }
};
