// Příběh úr. 25–40: Stonehelm a Sandwraith Wastes (dokument Příběh – „Rozvrh úr. 25–40 (schváleno)“).
//
//   25    Mág po rozkazu: stoupenci kopou v horách → Stonehelm (Stopy v horách)
//   25–28 přepadení horníci, první zvěsti o „střepech“ (Přepadení horníci)
//   28–32 Starý důl: stoupenci těží krystalové střepy, ve skále se zjeví duch draka Země (komiks)
//   32–35 kronika cechu (Rytíř smrti vyvraždil prchající královskou rodinu, nikdo nepřežil),
//         opuštěná chata s vyrytou ukolébavkou → vzpomínka (komiks Královnino loučení),
//         hrdina se poprvé svěří Mágovi (Mág navenek pomáhá, uvnitř se bojí)
//   35–38 Sandwraith: zmizelé karavany, spálené město, nemrtví strážci, stoupenci sbírají střepy
//   38–40 první střet s Rytířem smrti – střep z něj vytáhne světlo, rytíř uteče (komiks)
//
// Nové vlastnosti úkolů (InteriorScene / BattleScene):
//   completeOnVisit – úkol s cílem visit se odevzdá rovnou u navštívené postavy (followUp pak
//                     zadá další úkol tamtéž), bez cesty zpět k zadavateli.
//   visit.comic / visit.afterComic – po replikách komiksová cutscéna, pak další repliky.
//   caveBattle.comic – komiks po vítězném příběhovém souboji (po návratu do světa).
//   objectiveCheck: () => true – úkol „promluv se zadavatelem“ (hned splněný, odevzdá se u něj).
// Replika { who, text } = jiný mluvčí uprostřed rozhovoru (hrdinovy myšlenky „Ty (v duchu)“).

const GV = 'Greenvale';
const SH = 'Stonehelm Range';
const SW = 'Sandwraith Wastes';
const B = (id, label, region, interaction = false) => ({ type: 'building', id, label, ...(region ? { region } : {}), ...(interaction ? { interaction: true } : {}) });
const flags = (key) => ({ accepted: `${key}Accepted`, objective: `${key}Ready`, completed: `${key}Done` });
const meadow = (zone, label, species, region) => ({ type: 'meadow', zone, label, ...(species ? { species } : {}), ...(region ? { region } : {}) });
const heroXp = (amount) => ({ prof: 'hero', amount });
const think = (text) => ({ who: 'Ty (v duchu)', text });

const G_OBSERVATORY = B('greenvale_observatory', 'Hvězdárna', GV);
const S_HAVEL = B('stonehelm_house', 'Dům starého horníka', SH);
const S_OLGA = B('stonehelm_warehouse', 'Řemeslná dílna', SH);
const S_HUT = B('stonehelm_hut', 'Opuštěná chata', SH);
const W_JUSUF = B('sandwraith_house', 'Dům karavaníka', SW);

const OLD_MINE = { region: SH, x: 69, y: 49 };
const BURNT_CITY = { region: SW, x: 14, y: 46 };
const DEEP_STAIRS = { region: SW, x: 106, y: 106 };

// Ukolébavka (útržek ve Verdant Forest – Poutníkova píseň, celá v Opuštěné chatě a v komiksu).
const LULLABY = '„Spi, maličký, hvězdy bdí, zlatý lev tě ochrání. Až se ráno světlo zrodí, domů tě zas zavolá.“';

export const MOUNTAIN_QUESTS = {
  // ------------------------------------------------------------ Stonehelm (úr. 25–35)
  stonehelm_trail: {
    id: 'stonehelm_trail',
    title: 'Stopy v horách',
    brief: 'Mág vyčetl z rozkazu, že stoupenci něco kopou ve Stonehelmu. Zajdi za starým horníkem Havelem do Kamenné osady.',
    giver: 'Mág v Hvězdárně',
    description: 'Na rubu rozkazu stoupenců je seznam zásob – krumpáče, lampy, vozy na rudu – a značka Kamenné osady ve Stonehelmu. Mág chce vědět, co stoupenci v horách hledají.',
    objective: 'Promluv se starým horníkem Havelem (Stonehelm, Dům starého horníka).',
    returnTo: 'Promluv se starým horníkem Havelem.',
    reward: '40 zlata a 400 XP hrdiny navíc.',
    region: SH,
    requires: ['verdant_orders_mage'],
    rewardGold: 40,
    rewardXp: heroXp(400),
    completeOnVisit: true,
    followUp: 'stonehelm_raiders',
    visit: { building: 'stonehelm_house', npc: 'Starý horník Havel', lines: [
      'Mág z Greenvale tě posílá? Ten starý lišák… No dobrá, sedni si.',
      'Před měsícem přepadli horníky na pastvinách za osadou. Muži v tmavých pláštích, s nimi hobgoblini a orčí válečníci.',
      'Nevzali zlato ani stříbro. Vzali lampy, krumpáče – a dva vozy hlušiny ze Starého dolu. Hlušiny! Kdo krade kamení?',
      'Do Starého dolu už dvacet let nikdo nechodí. Ale teď se z něj v noci kouří.'
    ] },
    giverTarget: G_OBSERVATORY,
    objectiveTarget: B('stonehelm_house', 'Dům starého horníka', SH, true),
    flags: flags('shTrail'),
    dialog: {
      offer: [
        'Celé noci jsem studoval ten rozkaz. Na rubu je seznam: krumpáče, lampy, vozy na rudu… a značka Kamenné osady.',
        'Stoupenci něco kopou ve Stonehelmu. Co hledají v horách, nevím – ale nic dobrého to nebude.',
        'Jdi do Kamenné osady. Starý horník Havel prý pamatuje víc než kterákoli kronika.'
      ],
      active: ['Kamenná osada leží uprostřed Stonehelmu. Havela najdeš v Domě starého horníka.'],
      ready: ['Havel ti něco řekl? Pokračuj, kam tě stopa vede.'],
      done: ['Hory skrývají víc, než si myslíme. Dávej na sebe pozor.']
    }
  },
  stonehelm_raiders: {
    id: 'stonehelm_raiders',
    title: 'Přepadení horníci',
    brief: 'Rozežeň hlídky stoupenců na pastvinách Stonehelmu: 5 hobgoblinů a 3 orčí válečníky.',
    giver: 'Starý horník Havel',
    description: 'Hlídky stoupenců – hobgoblini a orčí válečníci – přepadají horníky na pastvinách za Kamennou osadou. Dokud se jich nezbaví, horníci se do lomů nevrátí.',
    objective: 'Poraz hobgobliny a orčí válečníky na pastvinách Stonehelmu.',
    returnTo: 'Vrať se za Havelem do Domu starého horníka.',
    reward: '80 zlata a 600 XP hrdiny navíc.',
    region: SH,
    requires: ['stonehelm_trail'],
    rewardGold: 80,
    rewardXp: heroXp(600),
    goals: [
      { key: 'defeat:hobgoblin', need: 5, text: 'Poraz hobgobliny (Západní horská pastvina)', target: meadow('stonehelm_meadow_1', 'Západní horská pastvina', 'hobgoblin', SH) },
      { key: 'defeat:orc_warrior', need: 3, text: 'Poraz orčí válečníky (Severozápadní horská pastvina)', target: meadow('stonehelm_meadow_2', 'Severozápadní horská pastvina', 'orc_warrior', SH) }
    ],
    followUp: 'stonehelm_old_mine',
    giverTarget: S_HAVEL,
    flags: flags('shRaiders'),
    dialog: {
      offer: ['Ty hlídky pořád chodí po pastvinách. Rozežeň je, ať se horníci můžou vrátit do lomů.'],
      active: ['Hobgobliny najdeš na Západní horské pastvině, orčí válečníky spíš na severozápadě.'],
      ready: [
        'Horníci se vracejí do lomů. Díky tobě.',
        'Jeden z nich slyšel stoupence mluvit: „Pán potřebuje střepy. Každý střep, co najdeme.“',
        'Jaké střepy? Ve Starém dole se kdysi těžil křišťál… ale ten byl dávno vytěžený. Aspoň jsme si to mysleli.'
      ],
      done: ['Lomy zase zvoní krumpáči. Tak to má být.']
    }
  },
  stonehelm_old_mine: {
    id: 'stonehelm_old_mine',
    title: 'Starý důl',
    brief: 'Ve Starém dole u Kamenné osady se usadili stoupenci. Poraz je a zjisti, co tam těží. Pozor: stoupenci mají úroveň 28–32.',
    giver: 'Starý horník Havel',
    description: 'Ze Starého dolu severovýchodně od Kamenné osady se v noci kouří. Stoupenci tam kopou – a Havel chce vědět co. Je to těžký souboj: stoupenci mají úroveň 28–32 (předák 32).',
    objective: 'Poraz stoupence ve Starém dole (Stonehelm, severovýchodně od osady).',
    returnTo: 'Ukaž Havelovi, co jsi ve Starém dole našel.',
    reward: '120 zlata a 900 XP hrdiny navíc.',
    region: SH,
    requires: ['stonehelm_raiders'],
    rewardGold: 120,
    rewardXp: heroXp(900),
    rewardLight: 1,
    objectiveItem: { id: 'crystal_shard_pouch', qty: 1 },
    followUp: 'stonehelm_chronicle',
    giverTarget: S_HAVEL,
    objectiveTarget: { type: 'cave', label: 'Starý důl', ...OLD_MINE },
    caveBattle: {
      ...OLD_MINE,
      recommendedLevel: 28, levelLabel: '28–32',
      monsters: [['orc_warrior', 32, 'Předák stoupenců', true], ['orc_shaman', 30], ['troll', 30], ['hobgoblin', 29]],
      item: 'crystal_shard_pouch',
      comic: 'earth_dragon',
      notes: [
        'Předák stoupenců v posledním dechu: „Kopejte… dál… Pán… musí mít… všechny…“',
        'U předáka jsi našel Váček krystalových střepů. Když jsi vyšel ze šachty, skála kolem tebe se zachvěla…',
        'Odnes váček Havelovi do Domu starého horníka.'
      ]
    },
    flags: flags('shMine'),
    dialog: {
      offer: [
        'Starý důl je kousek na severovýchod od osady. Stoupenci tam sedí jako jezevci v noře.',
        'Jdi tam a zjisti, co kopou. Ale nepodceňuj je – jsou silnější než hlídky na pastvinách (úroveň kolem 28–32).'
      ],
      active: ['Vchod do Starého dolu je severovýchodně od osady. Bez silné party tam nechoď.'],
      ready: [
        'Krystalové střepy… Takové drobty nacházeli moji dědové v hlušině a vyhazovali je.',
        think('(Mág říkal, že můj střep ztrácí sílu a že ho nabíjí magie z takových krystalových střepů. Na co je potřebují stoupenci?)'),
        'Drak ve skále, povídáš? Za mých mladých let se o drakovi Země zpívalo. Myslel jsem, že jsou to jen písně.',
        'Jestli chceš vědět, co se v horách dělo dřív, zajdi za Olgou do Řemeslné dílny. Má truhly starého cechu – a v nich kroniku Kamenné osady.'
      ],
      done: ['Starý důl je zase tichý. Jen skála tam někdy… dýchá. Nesmějte se mi.']
    }
  },
  stonehelm_chronicle: {
    id: 'stonehelm_chronicle',
    title: 'Kronika Kamenné osady',
    brief: 'Přečti si kroniku cechu u řemeslnice Olgy v Řemeslné dílně.',
    giver: 'Starý horník Havel',
    description: 'Kronika cechu horníků zapisuje všechno, co se v horách stalo – i z dob, kdy ještě vládli králové. Leží v truhlách v Řemeslné dílně.',
    objective: 'Promluv s řemeslnicí Olgou v Řemeslné dílně.',
    returnTo: 'Promluv s řemeslnicí Olgou.',
    reward: '60 zlata a 500 XP hrdiny navíc.',
    region: SH,
    requires: ['stonehelm_old_mine'],
    rewardGold: 60,
    rewardXp: heroXp(500),
    completeOnVisit: true,
    followUp: 'stonehelm_hut',
    visit: { building: 'stonehelm_warehouse', npc: 'Řemeslnice Olga', lines: [
      'Kronika cechu? Leží v truhle pod kůžemi, léta ji nikdo neotevřel. Tady, čti.',
      '„Toho roku, kdy padl královský hrad, prošla průsmykem nad osadou královská rodina na útěku. S nimi jejich stráž.“',
      '„V noci je dostihl černý rytíř s purpurovýma očima. Ráno našli horníci na cestě jen mrtvé. Rytíř smrti nenechal naživu nikoho a rod králů zanikl.“',
      'Hrozný příběh. Můj děda tvrdil, že ten rytíř od té doby bloudí po poušti na jihu.',
      think('(Rytíř smrti… Proč mě z toho mrazí, jako bych u toho byl?)'),
      'Ještě něco tu stojí: tu noc prý spali v chatě vysoko nad Horským lomem. Od té doby v ní nikdo nebydlí. Lidi říkají, že se odtamtud v noci ozývá zpěv.'
    ] },
    giverTarget: S_HAVEL,
    objectiveTarget: B('stonehelm_warehouse', 'Řemeslná dílna', SH, true),
    flags: flags('shChronicle'),
    dialog: {
      offer: ['Kronika je u Olgy v Řemeslné dílně. Řekni jí, že tě posílám.'],
      active: ['Olga je v Řemeslné dílně. Kronika je v truhle starého cechu.'],
      ready: ['Kronika ti řekla, co jsi chtěl vědět?'],
      done: ['Staré příběhy… Někdy je lepší je nechat spát.']
    }
  },
  stonehelm_hut: {
    id: 'stonehelm_hut',
    title: 'Opuštěná chata',
    brief: 'Najdi opuštěnou chatu nad Horským lomem, kde podle kroniky spala královská rodina.',
    giver: 'Řemeslnice Olga',
    description: 'Podle kroniky spala královská rodina poslední noc v chatě vysoko nad Horským lomem. Od té doby je opuštěná a lidé se jí vyhýbají.',
    objective: 'Prozkoumej Opuštěnou chatu (Stonehelm, východně od Horského lomu).',
    returnTo: 'Prozkoumej Opuštěnou chatu.',
    reward: '700 XP hrdiny navíc.',
    region: SH,
    requires: ['stonehelm_chronicle'],
    rewardXp: heroXp(700),
    rewardLight: 1,
    completeOnVisit: true,
    followUp: 'stonehelm_confession',
    visit: { building: 'stonehelm_hut', npc: 'Krb s vyrytým nápisem', speaker: 'Krb s vyrytým nápisem',
      lines: [
        'Do kamene nad krbem je vyrytý nápis, napůl zakrytý sazemi. Někdo ho ryl pečlivě, písmeno po písmenu:',
        LULLABY,
        think('(Tu píseň znám. Tma, teplo, tichý ženský hlas… Zavřu oči a…)')
      ],
      comic: 'queen_farewell',
      afterComic: [
        think('(To nebyl sen. To byla vzpomínka. Moje.)'),
        think('(Ta královna se zlatou korunou… Byla tak mladá. Moje babička.)'),
        think('(Kronika se mýlí. Někdo tu noc přežil – dítě, které odnesli do lesa. Já.)'),
        think('(Rytíř smrti mi vzal všechno. Najdu ho.)'),
        think('(A Mág… Musím to říct Mágovi.)')
      ] },
    giverTarget: S_OLGA,
    objectiveTarget: B('stonehelm_hut', 'Opuštěná chata', SH, true),
    flags: flags('shHut'),
    dialog: {
      offer: ['Ta chata? Stojí východně od Horského lomu, pod skalním hřebenem. Já bych tam nechodila.'],
      active: ['Opuštěná chata stojí východně od Horského lomu. Dej na sebe pozor.'],
      ready: ['Byl jsi v té chatě? Vypadáš, jako bys viděl ducha.'],
      done: ['O té chatě už nechci nic slyšet. Ale jestli ti můžu nějak pomoct, řekni.']
    }
  },
  stonehelm_confession: {
    id: 'stonehelm_confession',
    title: 'Svěřit se Mágovi',
    brief: 'Vrať se do Hvězdárny a řekni Mágovi, co jsi v horách zjistil.',
    giver: 'Mág v Hvězdárně',
    description: 'Ukolébavka v opuštěné chatě, vzpomínka na královnu a dítě odnesené do lesa… Hrdina už ví, kým je. Poprvé o tom chce mluvit – s Mágem.',
    objective: 'Promluv s Mágem v Hvězdárně.',
    returnTo: 'Promluv s Mágem v Hvězdárně.',
    reward: '100 zlata a 600 XP hrdiny navíc.',
    region: GV,
    requires: ['stonehelm_hut'],
    objectiveCheck: () => true,
    rewardGold: 100,
    rewardXp: heroXp(600),
    followUp: 'sandwraith_south',
    giverTarget: G_OBSERVATORY,
    flags: flags('shConfession'),
    dialog: {
      offer: ['Vrátil ses z hor? Pojď dál. Co se stalo?'],
      active: ['Pojď dál. Co se stalo?'],
      ready: [
        'Ukolébavka vyrytá v opuštěné chatě… a ty ji znáš z dětství.',
        '…',
        'Posaď se. Ne – já si musím sednout.',
        'Jestli je to pravda, pak jsi poslední z královského rodu. A ten zlatý střep… patřil tvé rodině.',
        'Dobře, žes přišel za mnou. Nikomu jinému to neříkej. Nikomu.',
        'Rytíř smrti, říkáš? Kronika tvrdí, že bloudí po poušti na jihu. A v Sandwraith Wastes mizí karavany.',
        'Jdi tam. Ale vracej se ke mně – chci vědět všechno, co najdeš.',
        think('(Mág se celou dobu díval na můj střep. Ani jednou mi nepohlédl do očí.)')
      ],
      done: ['Buď opatrný. Teď víc než kdy dřív.']
    }
  },

  // ------------------------------------------------------------ Sandwraith Wastes (úr. 35–40)
  sandwraith_south: {
    id: 'sandwraith_south',
    title: 'Na jih, do pouště',
    brief: 'Stopa Rytíře smrti vede do Sandwraith Wastes. Zeptej se starého karavaníka Jusufa v karavanní stanici.',
    giver: 'Mág v Hvězdárně',
    description: 'Kronika tvrdí, že Rytíř smrti bloudí po poušti na jihu, a v Sandwraith Wastes mizí karavany. Starý karavaník Jusuf zná poušť nejlépe.',
    objective: 'Promluv se starým karavaníkem Jusufem (Sandwraith Wastes, Dům karavaníka).',
    returnTo: 'Promluv se starým karavaníkem Jusufem.',
    reward: '40 zlata a 400 XP hrdiny navíc.',
    region: SW,
    requires: ['stonehelm_confession'],
    rewardGold: 40,
    rewardXp: heroXp(400),
    completeOnVisit: true,
    followUp: 'sandwraith_caravans',
    visit: { building: 'sandwraith_house', npc: 'Starý karavaník Jusuf', lines: [
      'Mág z Greenvale tě posílá? Konečně to někdo bere vážně.',
      'Za poslední měsíc zmizely tři karavany. Vozy jsme našli převrácené u Západní oázy. Lidi ani zboží ne – jen spálený písek a stopy těžkých bot.',
      'Karavaníci šeptají o černém rytíři. Já vím jen tolik: kdo jde v noci k Západní oáze, ten se nevrátí.'
    ] },
    giverTarget: G_OBSERVATORY,
    objectiveTarget: B('sandwraith_house', 'Dům karavaníka', SW, true),
    flags: flags('swSouth'),
    dialog: {
      offer: ['Jdi do Sandwraith Wastes a najdi starého karavaníka Jusufa.'],
      active: ['Jusuf bydlí v karavanní stanici uprostřed pouště.'],
      ready: ['Mluvil jsi s Jusufem?'],
      done: ['Poušť je zrádná. Vracej se ke mně.']
    }
  },
  sandwraith_caravans: {
    id: 'sandwraith_caravans',
    title: 'Zmizelé karavany',
    brief: 'Prohledej okolí Západní oázy, kde zmizely karavany: poraz 4 kokatrice a 3 bazilišky.',
    giver: 'Starý karavaník Jusuf',
    description: 'Vozy zmizelých karavan leží převrácené u Západní oázy. Monstra tam jsou neklidná – jako by je něco vyhnalo z pouště.',
    objective: 'Poraz monstra u Západní oázy a hledej stopy.',
    returnTo: 'Vrať se za Jusufem do Domu karavaníka.',
    reward: '100 zlata a 700 XP hrdiny navíc.',
    region: SW,
    requires: ['sandwraith_south'],
    rewardGold: 100,
    rewardXp: heroXp(700),
    goals: [
      { key: 'defeat:cockatrice', need: 4, text: 'Poraz kokatrice (Západní oáza)', target: meadow('sandwraith-wastes_meadow_3', 'Západní oáza', 'cockatrice', SW) },
      { key: 'defeat:basilisk', need: 3, text: 'Poraz bazilišky (Západní oáza)', target: meadow('sandwraith-wastes_meadow_3', 'Západní oáza', 'basilisk', SW) }
    ],
    followUp: 'sandwraith_burnt_city',
    giverTarget: W_JUSUF,
    flags: flags('swCaravans'),
    dialog: {
      offer: ['Prohledej okolí Západní oázy. Monstra tam jsou neklidná – buď připravený.'],
      active: ['Západní oáza leží na západním okraji pouště.'],
      ready: [
        'Stopy vedou z oázy na západ, k ruinám spáleného města? Tam karavany nikdy nejezdí.',
        'Říká se, že to město kdysi spálil drak. Od té doby tam straší.',
        'Jestli tam někdo odvlekl naše lidi… musíš to zjistit.'
      ],
      done: ['Karavany zase jezdí – ale jen ve dne.']
    }
  },
  sandwraith_burnt_city: {
    id: 'sandwraith_burnt_city',
    title: 'Spálené město',
    brief: 'V ruinách spáleného města na západě pouště se schovávají stoupenci a nemrtví strážci. Pozor: úroveň 35–38.',
    giver: 'Starý karavaník Jusuf',
    description: 'Stopy zmizelých karavan končí u ruin spáleného města na západním okraji pouště. Je to těžký souboj: nepřátelé mají úroveň 35–38.',
    objective: 'Prozkoumej ruiny spáleného města (Sandwraith Wastes, západ).',
    returnTo: 'Ukaž Jusufovi, co jsi v ruinách našel.',
    reward: '150 zlata a 900 XP hrdiny navíc.',
    region: SW,
    requires: ['sandwraith_caravans'],
    rewardGold: 150,
    rewardXp: heroXp(900),
    objectiveItem: { id: 'burnt_seal', qty: 1 },
    followUp: 'sandwraith_black_knight',
    giverTarget: W_JUSUF,
    objectiveTarget: { type: 'cave', label: 'Ruiny spáleného města', ...BURNT_CITY },
    caveBattle: {
      ...BURNT_CITY,
      recommendedLevel: 35, levelLabel: '35–38',
      monsters: [['orc_shaman', 38, 'Sběrač střepů', true], ['skeleton', 36, 'Nemrtvý strážce'], ['skeleton', 36, 'Nemrtvý strážce'], ['zombie', 35]],
      item: 'burnt_seal',
      notes: [
        'Mezi ruinami stoupenci prosívali popel a sbírali krystalové střepy do váčků. Hlídali je nemrtví strážci v rezavých zbrojích.',
        'Sběrač střepů v posledním dechu: „Rytíř… čeká dole… pod schody… ten ti to nedaruje…“',
        'Našel jsi Ohořelou pečeť. Odnes ji Jusufovi.'
      ]
    },
    flags: flags('swBurntCity'),
    dialog: {
      offer: ['Ruiny leží na západním okraji pouště. Vezmi si s sebou silnou partu – kdo tam šel, nevrátil se.'],
      active: ['Vchod do ruin spáleného města je na západě pouště. Nepřátelé tam mají úroveň kolem 35–38.'],
      ready: [
        'Nemrtví strážci… a stoupenci, co přesívají popel a sbírají kamínky.',
        'Pod schody? Na jihovýchodě, za Jihovýchodní oázou, vedou do písku staré schody. Karavaníci se jim obloukem vyhýbají.',
        'Jestli tam ten rytíř opravdu je… Jsi si jistý, že tam chceš jít?',
        think('(Jistější než čímkoli v životě.)')
      ],
      done: ['Z ruin už v noci nesvítí ohně. Díky tobě.']
    }
  },
  sandwraith_black_knight: {
    id: 'sandwraith_black_knight',
    title: 'Černý rytíř',
    brief: 'Pod starými schody na jihovýchodě pouště čeká Rytíř smrti. Pozor: úroveň 38–42.',
    giver: 'Starý karavaník Jusuf',
    description: 'Staré schody za Jihovýchodní oázou vedou pod písek – tam se podle umírajícího stoupence skrývá Rytíř smrti. Ten, kdo vyvraždil královskou rodinu. Nejtěžší souboj v poušti: úroveň 38–42.',
    objective: 'Sestup po starých schodech a postav se Rytíři smrti (Sandwraith Wastes, jihovýchod).',
    returnTo: 'Vrať se za Jusufem do Domu karavaníka.',
    reward: '250 zlata a 1500 XP hrdiny navíc.',
    region: SW,
    requires: ['sandwraith_burnt_city'],
    rewardGold: 250,
    rewardXp: heroXp(1500),
    rewardLight: 1,
    objectiveItem: { id: 'black_cloak_scrap', qty: 1 },
    followUp: 'sandwraith_report',
    giverTarget: W_JUSUF,
    objectiveTarget: { type: 'cave', label: 'Staré schody', ...DEEP_STAIRS },
    caveBattle: {
      ...DEEP_STAIRS,
      recommendedLevel: 38, levelLabel: '38–42',
      monsters: [['death_knight', 42, 'Rytíř smrti', true], ['wraith', 39], ['skeleton', 38, 'Nemrtvý strážce']],
      item: 'black_cloak_scrap',
      comic: 'death_knight_flees',
      notes: [
        'Rytíř smrti zavrávoral. Tvůj střep vzplál zlatým světlem…',
        'Rytíř smrti uprchl tunelem do hlubin. V ruce ti zůstal Cár černého pláště.',
        'Vrať se za Jusufem do Domu karavaníka.'
      ]
    },
    flags: flags('swBlackKnight'),
    dialog: {
      offer: [
        'Staré schody za Jihovýchodní oázou… Takže tam se skrývá.',
        'Jestli tam půjdeš, jdi připravený. Ten rytíř není stoupenec s klackem (úroveň kolem 38–42).'
      ],
      active: ['Staré schody jsou na jihovýchodě pouště, za Jihovýchodní oázou.'],
      ready: [
        'Utekl? Rytíř smrti utekl před tebou?',
        'Za čtyřicet let jsem neslyšel, že by se ten černý stín něčeho bál.',
        'A tohle… zlatý lev na plášti. To je znak starého královského rodu. Proč by ho nosil jejich vrah?',
        think('(Utekl mi. Příště už ne.)')
      ],
      done: ['Poušť je od té doby klidnější. Ale v noci pořád nevycházím.']
    }
  },
  sandwraith_report: {
    id: 'sandwraith_report',
    title: 'Zpráva pro Mága',
    brief: 'Vrať se do Hvězdárny a řekni Mágovi o střetu s Rytířem smrti.',
    giver: 'Mág v Hvězdárně',
    description: 'Rytíř smrti uprchl, když střep vzplál zlatým světlem. Mág chtěl vědět všechno, co hrdina najde.',
    objective: 'Promluv s Mágem v Hvězdárně.',
    returnTo: 'Promluv s Mágem v Hvězdárně.',
    reward: '100 zlata a 800 XP hrdiny navíc.',
    region: GV,
    requires: ['sandwraith_black_knight'],
    objectiveCheck: () => true,
    rewardGold: 100,
    rewardXp: heroXp(800),
    giverTarget: G_OBSERVATORY,
    flags: flags('swReport'),
    dialog: {
      offer: ['Vrátil ses z pouště. Mluv.'],
      active: ['Mluv. Co se v poušti stalo?'],
      ready: [
        'Rytíř smrti… utekl? Před tebou?',
        'A střep přitom zazářil zlatě. …Zajímavé.',
        'Ten cár pláště si nech. Zlatý lev – znak tvého rodu. Rytíř ho nosí jako trofej.',
        'Odpočiň si. Něco se mění – noci jsou temnější a krystaly v mé pracovně se chvějí. Až budeš připravený, budu tě potřebovat.',
        think('(Mág mluví klidně. Ale ruce se mu třesou.)')
      ],
      done: ['Krystaly se chvějí čím dál víc. Něco se blíží.']
    }
  }
};
