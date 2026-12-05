// Vedlejší úkoly pro vyrovnání úrovní (5. 12.): hrdina má jen z úkolů dojít aspoň na horní hranici
// oblasti – Greenvale 16, Verdant Forest 25, Stonehelm 35, Sandwraith 40 (výpočet podle pořadí
// hraní: úkol patří do oblasti, kde se hraje, i když ho zadá postava jinde). Souboje dávají XP navíc.
// Každý úkol = porazit monstra na loukách s úrovní u konce oblasti.
const GV = 'Greenvale';
const VF = 'Verdant Forest';
const SH = 'Stonehelm Range';
const SW = 'Sandwraith Wastes';
const B = (id, label, region) => ({ type: 'building', id, label, region });
const flags = (key) => ({ accepted: `${key}Accepted`, objective: `${key}Ready`, completed: `${key}Done` });
const meadow = (zone, label, species, region) => ({ type: 'meadow', zone, label, species, region });
const heroXp = (amount) => ({ prof: 'hero', amount });

// Jeden úkol „poraz N× druh“.
function hunt({ id, key, title, brief, giver, building, buildingLabel, region, requires, gold, xp, species, need, zone, zoneLabel, goalText, description, dialog }) {
  return {
    id,
    title,
    brief,
    giver,
    description,
    objective: goalText,
    returnTo: `Vrať se: ${giver} (${buildingLabel}).`,
    reward: `${gold} zlata a ${xp} XP hrdiny navíc.`,
    region,
    requires,
    rewardGold: gold,
    rewardXp: heroXp(xp),
    goals: [{ key: `defeat:${species}`, need, text: goalText, target: meadow(zone, zoneLabel, species, region) }],
    giverTarget: B(building, buildingLabel, region),
    flags: flags(key),
    dialog
  };
}

export const LEVEL_QUESTS = {
  // ------------------------------------------------------------ Greenvale (konec oblasti, úr. 14–16)
  greenvale_east_lynx: hunt({
    id: 'greenvale_east_lynx', key: 'gvEastLynx', title: 'Rysi na východní pláni',
    brief: 'Poraz 4× Mossveil Lynx na Odlehlé východní pláni (úr. 14–16) a vrať se za Lovcem u stolu v hostinci.',
    giver: 'Lovec u stolu', building: 'greenvale_tavern', buildingLabel: 'Hostinec Greenvale', region: GV,
    requires: ['greenvale_mage_history'], gold: 50, xp: 400,
    species: 'mossveil_lynx', need: 4, zone: 'meadow_far_east', zoneLabel: 'Odlehlá východní pláň',
    goalText: 'Poraz 4× Mossveil Lynx (Odlehlá východní pláň, úr. 14–16)',
    description: 'Na Odlehlé východní pláni se rozmnožili mechoví rysi a strhávají pastevcům ovce. Lovec u stolu už na ně sám nestačí.',
    dialog: {
      offer: ['Na východní pláni se rozlezli mechoví rysi. Ovce mizí každou noc.', 'Na mě jsou moc rychlí, ale tvoje monstra je doženou. Poraz čtyři a přijď mi to říct.'],
      active: ['Rysy najdeš na Odlehlé východní pláni, úplně na východě Greenvale. Jsou silnější než ti u vesnice.'],
      ready: ['Čtyři rysi! Pastevci si konečně oddechnou. Tady, zasloužíš si to.'],
      done: ['Ovce zase spí v klidu. Kdo by řekl, že krotitel bude lepší lovec než já.']
    }
  }),
  greenvale_pond_elementals: hunt({
    id: 'greenvale_pond_elementals', key: 'gvPondElementals', title: 'Kamenní u jezírka',
    brief: 'Poraz 4× Earth Elemental na Louce u jezírka (úr. 13–15) a vrať se za Liorou.',
    giver: 'Liora, léčitelka', building: 'greenvale_home_3', buildingLabel: 'Dům léčitelky', region: GV,
    requires: ['greenvale_mage_history'], gold: 50, xp: 400,
    species: 'earth_elemental', need: 4, zone: 'meadow_pond', zoneLabel: 'Louka u jezírka',
    goalText: 'Poraz 4× Earth Elemental (Louka u jezírka, úr. 13–15)',
    description: 'Zemní elementálové u jezírka rozdupali Lioře záhon léčivých bylin. Dokud se neuklidní, nemá z čeho vařit masti.',
    dialog: {
      offer: ['Zemní elementálové u jezírka mi rozdupali celý záhon. Bez těch bylin nemám z čeho dělat masti.', 'Poraz čtyři z nich. Až se rozpadnou na kamení, ostatní se stáhnou do skal.'],
      active: ['Louka u jezírka je jižně od vesnice. Elementálové jsou pomalí, ale tvrdí jako skála.'],
      ready: ['Záhon je zase v klidu. Díky – a tady máš něco za námahu.'],
      done: ['Byliny už zase rostou. Kdyby se ti monstra zranila, víš, kde mě najdeš.']
    }
  }),

  // ------------------------------------------------------------ Verdant Forest (konec oblasti, úr. 21–24)
  verdant_pangolin_bark: hunt({
    id: 'verdant_pangolin_bark', key: 'vfPangolinBark', title: 'Šupiny na topůrka',
    brief: 'Poraz 4× Barkplate Pangolin na Jižní pláni (úr. 22–24) a vrať se za Dřevorubcem v hostinci.',
    giver: 'Dřevorubec', building: 'verdant_tavern_1', buildingLabel: 'Hostinec U Zeleného hvozdu', region: VF,
    requires: ['verdant_greenwood'], gold: 80, xp: 900,
    species: 'barkplate_pangolin', need: 4, zone: 'verdant_south_plain', zoneLabel: 'Jižní pláň',
    goalText: 'Poraz 4× Barkplate Pangolin (Jižní pláň, úr. 22–24)',
    description: 'Šupiny luskounů jsou tvrdé jako kůra a dřevorubci z nich dělají kování na topůrka. Jenže luskouni na Jižní pláni napadají každého, kdo se přiblíží.',
    dialog: {
      offer: ['Topůrka mi praskají jedno za druhým. Kování ze šupin luskounů vydrží dvacet let.', 'Na Jižní pláni jich je dost, ale jsou zlí. Poraz čtyři, šupiny si posbírám sám.'],
      active: ['Luskouny najdeš na Jižní pláni. Stočí se do koule – to je chvíle, kdy jsou nejzranitelnější.'],
      ready: ['Čtyři luskouni! Šupin mám na celou zimu. Tady je tvůj podíl.'],
      done: ['Nová topůrka drží jako přibitá. Když budeš chtít, naučím tě kácet.']
    }
  }),
  verdant_dryad_sap: hunt({
    id: 'verdant_dryad_sap', key: 'vfDryadSap', title: 'Rozzlobené dryády',
    brief: 'Poraz 5× Dryad na Západní pasece (úr. 21–23) a vrať se za Kramářem.',
    giver: 'Kramář', building: 'verdant_stall_pots_1', buildingLabel: 'Stánek se zbožím', region: VF,
    requires: ['verdant_greenwood'], gold: 80, xp: 900,
    species: 'dryad', need: 5, zone: 'verdant_west_glade', zoneLabel: 'Západní paseka',
    goalText: 'Poraz 5× Dryad (Západní paseka, úr. 21–23)',
    description: 'Od té doby, co se lesem potulují stoupenci, jsou dryády na Západní pasece neklidné a napadají vozy. Kramáři nedorazilo zboží už třikrát.',
    dialog: {
      offer: ['Třikrát mi nedojel vůz se zbožím. Dryády na Západní pasece útočí na každého.', 'Něco je rozzlobilo – možná ti v pláštích. Uklidni je, než mi zkrachuje stánek.'],
      active: ['Západní paseka leží na západ od vesnice. Dryády se schovávají mezi stromy – dívej se pozorně.'],
      ready: ['Vozy zase jezdí! Ať je to cokoli, co jsi udělal, díky.'],
      done: ['Zboží je zpátky na pultu. Pro tebe vždycky sleva – no, skoro vždycky.']
    }
  }),

  // ------------------------------------------------------------ Stonehelm (úr. 25–35)
  stonehelm_ore_worms: hunt({
    id: 'stonehelm_ore_worms', key: 'shOreWorms', title: 'Červi v rudných žilách',
    brief: 'Poraz 5× Cave Worm na Západní horské pastvině (úr. 25–27) a vrať se za kovářem Torvaldem.',
    giver: 'Kovář Torvald', building: 'stonehelm_smithy', buildingLabel: 'Kovárna Kamenné osady', region: SH,
    requires: ['stonehelm_trail'], gold: 100, xp: 1435,
    species: 'cave_worm', need: 5, zone: 'stonehelm_meadow_1', zoneLabel: 'Západní horská pastvina',
    goalText: 'Poraz 5× Cave Worm (Západní horská pastvina, úr. 25–27)',
    description: 'Jeskynní červi provrtávají rudné žíly pod pastvinou a horníci se bojí kopat. Kovář Torvald bez rudy nemá co kovat.',
    dialog: {
      offer: ['Jeskynní červi mi prožrali žílu pod západní pastvinou. Horníci tam nechtějí ani strčit nos.', 'Bez rudy výheň chladne. Poraz pět červů a já ti zaplatím jako pořádnému horníkovi.'],
      active: ['Červi vylézají na Západní horské pastvině. Nejvíc jich je po dešti.'],
      ready: ['Horníci se vrátili do žíly. Slyšíš to? Krumpáče! Tady máš, cos zasloužil.'],
      done: ['Ruda zase teče. Kdybys potřeboval něco ukovat, výheň je tvoje.']
    }
  }),
  stonehelm_bear_pelts: hunt({
    id: 'stonehelm_bear_pelts', key: 'shBearPelts', title: 'Medvědí kožešiny',
    brief: 'Poraz 4× Cave Bear na Severozápadní horské pastvině (úr. 27–29) a vrať se za Trhovcem Hadrianem.',
    giver: 'Trhovec Hadrian', building: 'stonehelm_stall', buildingLabel: 'Stánek s výstrojí', region: SH,
    requires: ['stonehelm_trail'], gold: 110, xp: 1435,
    species: 'cave_bear', need: 4, zone: 'stonehelm_meadow_2', zoneLabel: 'Severozápadní horská pastvina',
    goalText: 'Poraz 4× Cave Bear (Severozápadní horská pastvina, úr. 27–29)',
    description: 'Horníci potřebují na noční směny teplé pláště a Hadrianovi došly kožešiny. Jeskynní medvědi na severozápadní pastvině jsou velcí a nebezpeční.',
    dialog: {
      offer: ['Horníci kopou i v noci a v lomu je zima jako v hrobě. Potřebují pláště z medvědí kůže.', 'Jeskynní medvědi žijí na severozápadní pastvině. Poraz čtyři – na pláště to bude stačit.'],
      active: ['Severozápadní horská pastvina je nad osadou. Medvědi tam spí v puklinách skal.'],
      ready: ['To jsou kusy! Z toho ušijeme pláště pro celou směnu. Tady je tvoje odměna.'],
      done: ['Horníci v nových pláštích nemrznou. Vzpomenou si na tebe každou noc.']
    }
  }),
  stonehelm_ogre_raids: hunt({
    id: 'stonehelm_ogre_raids', key: 'shOgreRaids', title: 'Zlobři u cesty',
    brief: 'Poraz 4× Ogre na Severní horské pastvině (úr. 30–32) a vrať se za Horníkem u krbu v hostinci.',
    giver: 'Horník u krbu', building: 'stonehelm_tavern', buildingLabel: 'Hostinec U Krumpáče', region: SH,
    requires: ['stonehelm_raiders'], gold: 130, xp: 1435,
    species: 'ogre', need: 4, zone: 'stonehelm_meadow_3', zoneLabel: 'Severní horská pastvina',
    goalText: 'Poraz 4× Ogre (Severní horská pastvina, úr. 30–32)',
    description: 'Zlobři ze severní pastviny přepadají vozy s rudou na cestě do osady. Horník u krbu přišel o celý náklad i s mezkem.',
    dialog: {
      offer: ['Zlobři mi sebrali celý vůz rudy. I s mezkem! Ten mezek mi byl dražší než ruda.', 'Na severní pastvině jich je pět nebo šest. Poraz čtyři, ostatní utečou do hor.'],
      active: ['Severní horská pastvina je za Starým dolem. Zlobři jsou silní, ale hloupí – nech je, ať se unaví.'],
      ready: ['Cesta je volná! Mezka už nevrátíš, ale aspoň dalšího nesežerou. Tady.'],
      done: ['Vozy jezdí bez strachu. Dneska platím já – no, aspoň jeden džbánek.']
    }
  }),
  stonehelm_troll_blood: hunt({
    id: 'stonehelm_troll_blood', key: 'shTrollBlood', title: 'Trolí krev na masti',
    brief: 'Poraz 4× Troll na Severovýchodní horské pastvině (úr. 31–33) a vrať se za ranhojičkou Bořenou.',
    giver: 'Ranhojička Bořena', building: 'stonehelm_healer', buildingLabel: 'Dům ranhojičky', region: SH,
    requires: ['stonehelm_old_mine'], gold: 140, xp: 1435,
    species: 'troll', need: 4, zone: 'stonehelm_meadow_4', zoneLabel: 'Severovýchodní horská pastvina',
    goalText: 'Poraz 4× Troll (Severovýchodní horská pastvina, úr. 31–33)',
    description: 'Po souboji ve Starém dole má Bořena plno zraněných horníků. Mast z trolí krve hojí rány přes noc – ale trolové se jí sami nedají.',
    dialog: {
      offer: ['Po tom, co se dělo ve Starém dole, mám plný dům zraněných. Obyčejné obklady nestačí.', 'Trolí krev hojí rány přes noc. Poraz čtyři trolly na severovýchodní pastvině – pár kapek si naberu sama.'],
      active: ['Trolové jsou na Severovýchodní horské pastvině. Rány se jim hojí samy – musíš je porazit rychle.'],
      ready: ['Mast už se vaří. Horníci budou do týdne zpátky v lomu. Děkuju ti.'],
      done: ['Mast z trolí krve – kdo by řekl, že z takové obludy bude něco dobrého.']
    }
  }),
  stonehelm_peak_shamans: hunt({
    id: 'stonehelm_peak_shamans', key: 'shPeakShamans', title: 'Šamani na štítech',
    brief: 'Poraz 5× Orc Shaman na Severovýchodní horské pastvině (úr. 31–33) a vrať se za poustevníkem Radomírem.',
    giver: 'Poustevník Radomír', building: 'stonehelm_hermitage', buildingLabel: 'Poustevna', region: SH,
    requires: ['stonehelm_old_mine'], gold: 140, xp: 1435,
    species: 'orc_shaman', need: 5, zone: 'stonehelm_meadow_4', zoneLabel: 'Severovýchodní horská pastvina',
    goalText: 'Poraz 5× Orc Shaman (Severovýchodní horská pastvina, úr. 31–33)',
    description: 'Orčí šamani, kteří přežili Starý důl, provádějí na štítech temné obřady. Radomír cítí, jak se hora pod nimi chvěje.',
    dialog: {
      offer: ['Hora se chvěje. Na štítech nad severovýchodní pastvinou hoří ohně, které tam nepatří.', 'Orčí šamani, co utekli ze Starého dolu. Volají něco, co by mělo spát. Zastav je.'],
      active: ['Šamani jsou na Severovýchodní horské pastvině. Jejich kletby bolí – měj s sebou léčení.'],
      ready: ['Hora se uklidnila. Cítím to v kamení pod nohama. Dobře jsi to udělal.'],
      done: ['Ohně na štítech zhasly. Ale stín, kterému sloužili, nezmizel. Buď ostražitý.']
    }
  }),
  stonehelm_cyclops_hammer: hunt({
    id: 'stonehelm_cyclops_hammer', key: 'shCyclopsHammer', title: 'Kyklopí kladivo',
    brief: 'Poraz 3× Cyclops na Pastvině obrů (úr. 33–35) a vrať se za kovářem Torvaldem.',
    giver: 'Kovář Torvald', building: 'stonehelm_smithy', buildingLabel: 'Kovárna Kamenné osady', region: SH,
    requires: ['stonehelm_ore_worms', 'stonehelm_old_mine'], gold: 180, xp: 1435,
    species: 'cyclops', need: 3, zone: 'stonehelm_meadow_5', zoneLabel: 'Pastvina obrů',
    goalText: 'Poraz 3× Cyclops (Pastvina obrů, úr. 33–35)',
    description: 'Kyklopové na Pastvině obrů ukradli Torvaldovo staré kladivo, které se v kovárně dědí po generace. Bez něj prý žádná čepel nevyjde, jak má.',
    dialog: {
      offer: ['Kyklopové mi ukradli kladivo. Kovali s ním můj děd i jeho děd.', 'Na Pastvině obrů na jihovýchodě. Poraz tři – ten s kladivem bude mezi nimi. Je to nejtěžší boj v horách, připrav se.'],
      active: ['Pastvina obrů je na jihovýchodě. Kyklopové udeří silně – drž monstra daleko od sebe.'],
      ready: ['Moje kladivo! Trochu otlučené, ale celé. Tohle ti nikdy nezapomenu.'],
      done: ['Každá čepel, co ukuju, ponese kousek tvého jména. Tak je to v horách zvykem.']
    }
  }),

  // ------------------------------------------------------------ Sandwraith (úr. 30–40)
  sandwraith_oasis_beetles: hunt({
    id: 'sandwraith_oasis_beetles', key: 'swOasisBeetles', title: 'Brouci v oáze',
    brief: 'Poraz 5× Sunshard Beetle u Severní oázy (úr. 30–32) a vrať se za Trhovkyní Zahrou.',
    giver: 'Trhovkyně Zahra', building: 'sandwraith_stall', buildingLabel: 'Stánek s ovocem z oázy', region: SW,
    requires: ['sandwraith_south'], gold: 120, xp: 1085,
    species: 'sunshard_beetle', need: 5, zone: 'sandwraith-wastes_meadow_1', zoneLabel: 'Severní oáza',
    goalText: 'Poraz 5× Sunshard Beetle (Severní oáza, úr. 30–32)',
    description: 'Brouci se slunečními krovkami se slezli k Severní oáze a ožírají datlovníky. Zahře letos hrozí, že nebude co prodávat.',
    dialog: {
      offer: ['Brouci se slunečními krovkami mi ožírají datlovníky u Severní oázy. Letos nebude úroda.', 'Poraz pět a ostatní se stáhnou do písku. Jinak budu prodávat jen vodu.'],
      active: ['Severní oáza je kousek na sever od stanice. Brouci se blýskají na slunci – uvidíš je zdaleka.'],
      ready: ['Datlovníky jsou zachráněné! Tady, a vezmi si ještě hrst datlí na cestu.'],
      done: ['Letos bude úroda jako nikdy. Pro tebe vždycky nejsladší kus.']
    }
  }),
  sandwraith_basilisk_scales: hunt({
    id: 'sandwraith_basilisk_scales', key: 'swBasiliskScales', title: 'Baziliščí šupiny',
    brief: 'Poraz 4× Basilisk u Západní oázy (úr. 35–37) a vrať se za kovářem Rashidem.',
    giver: 'Kovář Rashid', building: 'sandwraith_smithy', buildingLabel: 'Pouštní kovárna', region: SW,
    requires: ['sandwraith_south'], gold: 150, xp: 1085,
    species: 'basilisk', need: 4, zone: 'sandwraith-wastes_meadow_3', zoneLabel: 'Západní oáza',
    goalText: 'Poraz 4× Basilisk (Západní oáza, úr. 35–37)',
    description: 'Baziliščí šupiny odrážejí žár i ostří. Rashid z nich chce vyrobit zbroj pro karavany – ale bazilišci u Západní oázy jsou smrtelně nebezpeční.',
    dialog: {
      offer: ['Karavany potřebují zbroj, která vydrží žár i meče. Nic není lepší než baziliščí šupiny.', 'Bazilišci žijí u Západní oázy. Poraz čtyři – a nedívej se jim dlouho do očí.'],
      active: ['Západní oáza je daleko na západ od stanice. Vezmi dost vody a léčení.'],
      ready: ['Šupiny jako zrcadlo! Z toho bude zbroj, o které se bude mluvit od moře k horám.'],
      done: ['První karavana v baziliščí zbroji už vyjela. Prý jí ani písečná bouře neublížila.']
    }
  })
};
