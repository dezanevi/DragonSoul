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
const me = (text) => ({ who: 'Ty', text }); // hrdina mluví nahlas

const G_OBSERVATORY = B('greenvale_observatory', 'Hvězdárna', GV);
const S_HAVEL = B('stonehelm_house', 'Dům starého horníka', SH);
const S_OLGA = B('stonehelm_warehouse', 'Řemeslná dílna', SH);
const S_HUT = B('stonehelm_hut', 'Opuštěná chata', SH);
const W_JUSUF = B('sandwraith_house', 'Dům karavaníka', SW);

const VF = 'Verdant Forest';
const S_BORENA = B('stonehelm_healer', 'Dům ranhojičky', SH);
const V_VESNA = B('verdant_house_thatch_1', 'Chalupa poustevnice', VF);
const V_BRAM = B('verdant_hunter_lodge_1', 'Lovecká chata', VF);
const W_SAMIRA = B('sandwraith_healer', 'Dům léčitelky z oázy', SW);

const OLD_MINE = { region: SH, x: 69, y: 49 };
const BURNT_CITY = { region: SW, x: 14, y: 46 };
const DEEP_STAIRS = { region: SW, x: 106, y: 106 };
// Rozšíření příběhu (5. 12.): jeskyně dokreslené v mapách (tools/*-game-edits-*.json).
const GUARD_GRAVES = { region: SH, x: 54, y: 32 }; // u Stříbrného lomu
const LION_VAULT = { region: SH, x: 91, y: 78 }; // u Pastviny obrů
const STAR_HOLLOW = { region: VF, x: 8, y: 99 }; // Zapomenutá louka
const UNDER_CAVE = { region: VF, x: 70, y: 68 }; // pod Loukou pod jeskyní
const BLOODLINE_CAMP = { region: SW, x: 104, y: 36 }; // u Severovýchodní oázy
const REFUGEE_GRAVE = { region: SW, x: 52, y: 22 }; // u Severní oázy
const WIND_SHRINE = { region: SW, x: 18, y: 97 }; // u Ztracené oázy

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
      'Hrozný příběh. Můj táta tvrdil, že ten rytíř od té doby bloudí po poušti na jihu.',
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
    followUp: 'stonehelm_guard_graves',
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
        think('(Ale nejdřív musím vědět, kdo byli. Kronika psala o stráži, která je doprovázela. Olga bude vědět, kde ti lidé leží.)')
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
  // Rozšíření (5. 12.): než se hrdina svěří Mágovi, dozví se, kdo byl jeho rod a proč ho stoupenci
  // vyhlazují. Mohyly stráže → vzpomínka ranhojičky → pokladnice zlatého lva.
  stonehelm_guard_graves: {
    id: 'stonehelm_guard_graves',
    title: 'Mohyly královské stráže',
    brief: 'Stráž královské rodiny leží v mohylách u Stříbrného lomu. Olga slyšela, že je tam někdo vykopává. Pozor: úroveň 32–34.',
    giver: 'Řemeslnice Olga',
    description: 'Horníci tehdy pohřbili padlé strážce královské rodiny v mohylách u Stříbrného lomu na severu. Poslední dobou se odtamtud v noci ozývá kopání a pastevci viděli muže v tmavých pláštích. Je to těžký souboj: stoupenci mají úroveň 32–34.',
    objective: 'Prozkoumej mohyly u Stříbrného lomu (Stonehelm, sever).',
    returnTo: 'Vrať se za Olgou do Řemeslné dílny.',
    reward: '120 zlata a 900 XP hrdiny navíc.',
    region: SH,
    requires: ['stonehelm_hut'],
    rewardGold: 120,
    rewardXp: heroXp(900),
    rewardLight: 1,
    objectiveItem: { id: 'royal_guard_badge', qty: 1 },
    followUp: 'stonehelm_healer_memory',
    giverTarget: S_OLGA,
    objectiveTarget: { type: 'cave', label: 'Mohyly královské stráže', ...GUARD_GRAVES },
    caveBattle: {
      ...GUARD_GRAVES,
      recommendedLevel: 32, levelLabel: '32–34',
      monsters: [['orc_shaman', 34, 'Hrobník stoupenců', true], ['skeleton', 33, 'Probuzený strážce'], ['skeleton', 33, 'Probuzený strážce'], ['hobgoblin', 32]],
      item: 'royal_guard_badge',
      notes: [
        'Mohyly jsou rozkopané. Kosti strážců leží rozházené po zemi, zbroje se zlatým lvem jsou rozsekané – někdo je ničil s chutí.',
        'Dva strážci se pod šamanovým zpěvem zvedli ze země a bojovali proti tobě. Když šaman padl, rozpadli se v prach.',
        'Hrobník stoupenců v posledním dechu: „Kosti… zlatého lva… Pánovi poslouží líp… než živí…“',
        'V prachu po strážcích ležel Odznak královské stráže. Ukaž ho Olze.'
      ]
    },
    flags: flags('shGraves'),
    dialog: {
      offer: [
        'Mohyly stráže? Horníci je tehdy pohřbili u Stříbrného lomu na severu. Pořádně, s kamením, jak se patří.',
        'Jenže pastevci říkají, že se tam teď v noci kope. A že tam viděli ty v tmavých pláštích.',
        'Jestli tam chceš jít, vezmi silnou partu (úroveň kolem 32–34).'
      ],
      active: ['Mohyly jsou u Stříbrného lomu na severu Stonehelmu. Vchod do krypty najdeš pod skálou.'],
      ready: [
        'Odznak královské stráže… Zlatý lev na černém poli. Takový visel v cechovní síni, než ho někdo ukradl.',
        'Oni vykopávají mrtvé? A probouzejí je? To už není loupež. To je zhanobení.',
        think('(Ti muži zemřeli za mou rodinu. A stoupencům nestačí, že jsou mrtví.)'),
        'Víš, kdo by ti o té noci řekl víc? Bořena, naše ranhojička. Byla tehdy děvče a pomáhala matce ošetřovat raněné.'
      ],
      done: ['Mohyly jsme s horníky znovu zasypali. Tentokrát jsme na ně dali kámen se lvem.']
    }
  },
  stonehelm_healer_memory: {
    id: 'stonehelm_healer_memory',
    title: 'Ranhojiččina vzpomínka',
    brief: 'Zeptej se ranhojičky Bořeny, co si pamatuje z noci, kdy padla královská rodina.',
    giver: 'Řemeslnice Olga',
    description: 'Ranhojička Bořena byla tehdy děvče a pomáhala matce ošetřovat raněné. Jednoho strážce prý ráno přinesli horníci ještě živého.',
    objective: 'Promluv s ranhojičkou Bořenou (Stonehelm, Dům ranhojičky).',
    returnTo: 'Promluv s ranhojičkou Bořenou.',
    reward: '60 zlata a 600 XP hrdiny navíc.',
    region: SH,
    requires: ['stonehelm_guard_graves'],
    rewardGold: 60,
    rewardXp: heroXp(600),
    completeOnVisit: true,
    followUp: 'stonehelm_lion_vault',
    visit: { building: 'stonehelm_healer', npc: 'Ranhojička Bořena', lines: [
      'Tu noc? Byla jsem malá, ale na tu se nezapomíná.',
      'Ráno přinesli horníci jednoho strážce. Jediného živého. Byl celý od krve a pořád blouznil.',
      '„Velitel padl první… kryl je vlastním tělem…“ To opakoval pořád dokola.',
      '„Královna… utekla na západ, do lesů… se světlem v náručí…“ Nevěděli jsme, co tím myslí. Myslely jsme, že mluví z horečky.',
      think('(Se světlem v náručí. Se mnou.)'),
      'Před smrtí chytil mámu za ruku: „Pokladnice zlatého lva… u obrů… nesmí ji najít oni.“ Pak umřel.',
      'Nikdo z nás tam nikdy nešel. Na pastvině obrů se toulají kyklopové – a lidi říkají, že tam pod skálou stojí železní strážci, co se nehnou, dokud někdo nepřijde.'
    ] },
    giverTarget: S_OLGA,
    objectiveTarget: B('stonehelm_healer', 'Dům ranhojičky', SH, true),
    flags: flags('shHealer'),
    dialog: {
      offer: ['Bořena bydlí v Domě ranhojičky na západní straně osady.'],
      active: ['Bořena je v Domě ranhojičky.'],
      ready: ['Mluvil jsi s Bořenou?'],
      done: ['Bořena o té noci nemluví ráda. Vážím si, žes ji vyslechl.']
    }
  },
  stonehelm_lion_vault: {
    id: 'stonehelm_lion_vault',
    title: 'Pokladnice zlatého lva',
    brief: 'Pod skálou u Pastviny obrů je ukrytá pokladnice královského rodu, hlídaná železnými strážci. Pozor: úroveň 33–35.',
    giver: 'Ranhojička Bořena',
    description: 'Umírající strážce mluvil o pokladnici zlatého lva u Pastviny obrů na jihovýchodě Stonehelmu. Stoupenci ji nesmí najít. Hlídají ji staří železní strážci – nejtěžší souboj v horách: úroveň 33–35.',
    objective: 'Najdi pokladnici zlatého lva (Stonehelm, u Pastviny obrů na jihovýchodě).',
    returnTo: 'Vrať se za Bořenou do Domu ranhojičky.',
    reward: '200 zlata a 1200 XP hrdiny navíc.',
    region: SH,
    requires: ['stonehelm_healer_memory'],
    rewardGold: 200,
    rewardXp: heroXp(1200),
    rewardLight: 1,
    objectiveItem: { id: 'golden_lion_signet', qty: 1 },
    followUp: 'stonehelm_confession',
    giverTarget: S_BORENA,
    objectiveTarget: { type: 'cave', label: 'Pokladnice zlatého lva', ...LION_VAULT },
    caveBattle: {
      ...LION_VAULT,
      recommendedLevel: 33, levelLabel: '33–35',
      monsters: [['iron_guardian', 35, 'Strážce pokladnice', true], ['iron_guardian', 34, 'Železný strážce'], ['cyclops', 34]],
      item: 'golden_lion_signet',
      notes: [
        'Železní strážci se pohnuli, jakmile jsi vstoupil. Když padl poslední, tvůj střep se slabě rozzářil – a dveře pokladnice se otevřely samy.',
        'Pokladnice je skoro prázdná: pár mincí, rezavé zbraně. Na podstavci leží jen Pečetní prsten zlatého lva.',
        'Do stěny je vytesaná deska: „Když draci obětovali svá těla, jejich světlo se rozlilo do lidí. Nejsilněji vzplálo v rodu zlatého lva. Dokud žije jediná kapka té krve, temný drak nevstane celý.“',
        think('(Tak proto. Proto vyvraždili celý rod. Ne kvůli trůnu – kvůli světlu v naší krvi.)'),
        'Vrať se za Bořenou.'
      ]
    },
    flags: flags('shVault'),
    dialog: {
      offer: [
        'Pokladnice zlatého lva… Ty tam opravdu chceš jít? Kvůli pár slovům umírajícího?',
        'Pastvina obrů je na jihovýchodě za Horským lomem. Ti železní strážci prý nejsou z tohoto věku. Buď opatrný (úroveň kolem 33–35).'
      ],
      active: ['Pokladnice je pod skálou u Pastviny obrů, na jihovýchodě Stonehelmu.'],
      ready: [
        'Prsten se zlatým lvem… Takže tam opravdu byla.',
        'A ta deska… Světlo draků v krvi králů? To zní jako pohádka, kterou mi vyprávěla máma.',
        'Ale ty se na ten prsten díváš, jako by patřil tobě.',
        think('(Patří. A teď už vím, proč mě hledají.)'),
        'Ať jsi kdokoli – dávej na sebe pozor. A jestli máš někoho, komu věříš, svěř se mu.'
      ],
      done: ['Ten strážce tenkrát umřel klidně. Teď už vím proč – věřil, že pokladnici najde ten pravý.']
    }
  },
  stonehelm_confession: {
    id: 'stonehelm_confession',
    title: 'Svěřit se Mágovi',
    brief: 'Vrať se do Hvězdárny a řekni Mágovi, co jsi v horách zjistil.',
    giver: 'Mág v Hvězdárně',
    description: 'Ukolébavka v opuštěné chatě, vzpomínka na královnu, mohyly stráže a pečetní prsten zlatého lva… Hrdina už ví, kým je a proč ho stoupenci hledají. Poprvé o tom chce mluvit – s Mágem.',
    objective: 'Promluv s Mágem v Hvězdárně.',
    returnTo: 'Promluv s Mágem v Hvězdárně.',
    reward: '100 zlata a 600 XP hrdiny navíc.',
    region: GV,
    requires: ['stonehelm_lion_vault'],
    objectiveCheck: () => true,
    rewardGold: 100,
    rewardXp: heroXp(600),
    followUp: 'verdant_hermit_truth',
    giverTarget: G_OBSERVATORY,
    flags: flags('shConfession'),
    dialog: {
      offer: ['Vrátil ses z hor? Pojď dál. Co se stalo?'],
      active: ['Pojď dál. Co se stalo?'],
      // Hrdina se Mágovi svěří nahlas (rozhovor), jen poslední postřeh zůstává v duchu.
      ready: [
        me('Mágu, v horách jsem našel opuštěnou chatu. Na trámu byla vyrytá ukolébavka – a já ji znám. Zpívala mi ji mladá žena se zlatou korunou, když jsem byl malý.'),
        me('Kronika horníků píše, že královský rod tu noc vyvraždili. Ale jedno dítě odnesli do lesa. Myslím, že to dítě jsem já.'),
        'Ukolébavka vyrytá v opuštěné chatě… a ty ji znáš z dětství.',
        '…',
        'Posaď se. Ne – já si musím sednout.',
        'Jestli je to pravda, pak jsi poslední z královského rodu. A ten zlatý střep… patřil tvé rodině.',
        me('V pokladnici pod horou ležel jen tenhle prsten. Pečetní prsten zlatého lva.'),
        'A tenhle prsten… Pečeť zlatého lva. Deska v pokladnici mluvila pravdu: dokud žije ta krev, temný drak nevstane celý.',
        'Dobře, žes přišel za mnou. Nikomu jinému to neříkej. Nikomu.',
        'Řekni mi… kdo tě vychoval? Jak se dítě z hor dostalo až do Greenvale?',
        me('Starý lovec Vít. Naučil mě stopovat, střílet z luku a přežít v lese. Umřel před dvěma zimami.'),
        me('Jednou, když pil, řekl, že mě k němu přinesla poustevnice z Verdant Forest. Ráno to vzal zpátky.'),
        'Poustevnice z Verdant Forest… Jdi za ní. Chci vědět, jak jsi přežil – a co viděla.',
        think('(Mág zbledl. Celou dobu se díval na můj střep, ani jednou mi nepohlédl do očí.)')
      ],
      done: ['Buď opatrný. Teď víc než kdy dřív.']
    }
  },

  // ------------------------------------------------------------ Verdant Forest (úr. 33–35): jak hrdina přežil
  // Poustevnice Vesna našla dítě v lese a odnesla ho starému lovci Vítovi do Greenvale.
  verdant_hermit_truth: {
    id: 'verdant_hermit_truth',
    title: 'Co ví poustevnice',
    brief: 'Zeptej se poustevnice Vesny ve Verdant Forest, jak ses jako dítě dostal do Greenvale.',
    giver: 'Mág v Hvězdárně',
    description: 'Starý lovec Vít, který hrdinu vychoval, jednou řekl, že ho jako dítě přinesla poustevnice z Verdant Forest. Poustevnice Vesna žije v chalupě na východě lesa.',
    objective: 'Promluv s poustevnicí Vesnou (Verdant Forest, Chalupa poustevnice).',
    returnTo: 'Promluv s poustevnicí Vesnou.',
    reward: '60 zlata, 700 XP hrdiny navíc a Spínadlo se zlatým lvem.',
    region: VF,
    requires: ['stonehelm_confession'],
    rewardGold: 60,
    rewardXp: heroXp(700),
    rewardItems: { lion_clasp: 1 },
    rewardLight: 1,
    completeOnVisit: true,
    followUp: 'verdant_star_hollow',
    visit: { building: 'verdant_house_thatch_1', npc: 'Poustevnice Vesna', lines: [
      'Věděla jsem, že jednou přijdeš. Máš její oči.',
      'Před dvaceti lety, za bouřlivé noci, jsem na Zapomenuté louce uviděla zlaté světlo. Jako by spadla hvězda.',
      'Když jsem doběhla, ležela tam mladá žena. Mrtvá – a přitom na sobě neměla jedinou ránu. Kolem ní dohasínalo zlaté světlo.',
      'A pod jejím pláštěm, schovaný v tom světle, spal malý chlapec. Ty.',
      'Pohřbila jsem ji tam, v prohlubni pod skálou. Tebe jsem odnesla starému Vítovi na kraj Greenvale. Byl to samotář, nikdo se ho na nic neptal.',
      'Vít z tebe udělal lovce. Mně to stačilo – v tom lese tě nikdo hledat nebude.',
      'Tohle jsem dvacet let schovávala. Bylo na tvém plášti. Patří tobě.',
      think('(Spínadlo se zlatým lvem. Stejný lev jako na prstenu z pokladnice.)')
    ] },
    giverTarget: G_OBSERVATORY,
    objectiveTarget: B('verdant_house_thatch_1', 'Chalupa poustevnice', VF, true),
    flags: flags('vfHermitTruth'),
    dialog: {
      offer: ['Jdi do Verdant Forest a najdi tu poustevnici.'],
      active: ['Poustevnice Vesna žije v chalupě na východě Verdant Forest.'],
      ready: ['Mluvil jsi s poustevnicí?'],
      done: ['Co ti poustevnice řekla, si nech pro sebe. I přede mnou.']
    }
  },
  verdant_star_hollow: {
    id: 'verdant_star_hollow',
    title: 'Hvězdná prohlubeň',
    brief: 'Najdi hrob své babičky v prohlubni pod skálou na Zapomenuté louce.',
    giver: 'Poustevnice Vesna',
    description: 'Poustevnice Vesna pohřbila mladou ženu – hrdinovu babičku – v prohlubni pod skálou na Zapomenuté louce, v jihozápadním cípu Verdant Forest. Od té doby tam prý rostou jen hvězdné květy.',
    objective: 'Navštiv Hvězdnou prohlubeň (Verdant Forest, Zapomenutá louka na jihozápadě).',
    returnTo: 'Vrať se za poustevnicí Vesnou.',
    reward: '800 XP hrdiny navíc.',
    region: VF,
    requires: ['verdant_hermit_truth'],
    rewardXp: heroXp(800),
    rewardLight: 1,
    objectiveItem: { id: 'star_flower', qty: 1 },
    followUp: 'verdant_return_followers',
    caveFind: { ...STAR_HOLLOW, item: 'star_flower', title: 'Hvězdná prohlubeň',
      lines: [
        'V prohlubni pod skálou je ticho. Na hrobě z kamení rostou drobné květy, které ve tmě slabě svítí – jako hvězdy.',
        'Dotkneš se jednoho z nich a střep na tvém opasku se rozzáří…',
        'Zlatý záblesk. Ženský hlas zpívá: „Spi, maličký, hvězdy bdí…“ Zpěv se zlomí.',
        'Nad ní stojí postava v kápi, opřená o dlouhou hůl. Tvář nevidíš – jen stín pod kápí. Pak všechno zalije zlaté světlo a tma.',
        'Vzpomínka zmizí. V dlani ti zůstal Hvězdný květ.'
      ] },
    objectiveTarget: { type: 'cave', label: 'Hvězdná prohlubeň', ...STAR_HOLLOW },
    giverTarget: V_VESNA,
    flags: flags('vfStarHollow'),
    dialog: {
      offer: ['Zapomenutá louka je v jihozápadním cípu lesa. Prohlubeň pod skálou najdeš snadno – svítí tam květy.'],
      active: ['Hvězdná prohlubeň je pod skálou na Zapomenuté louce, na jihozápadě lesa.'],
      ready: [
        'Byl jsi u ní. Vidím ti to na očích.',
        'Postava v kápi? …Tu noc jsem nikoho jiného neviděla. Ale bouře byla silná a já stará a pomalá.',
        'Někdo ji zabil, aniž by se jí dotkl. Takovou moc má jen mág – nebo ten, kdo slouží temnotě.',
        think('(Postava s holí. Najdu i tebe.)'),
        'A ještě něco. Poslední týdny se v lese pod jeskyní na jihu svítí cizí ohně. Bram tam byl a vrátil se bledý. Zajdi za ním.'
      ],
      done: ['Hvězdné květy na jejím hrobě letos kvetou víc než kdy dřív.']
    }
  },
  verdant_return_followers: {
    id: 'verdant_return_followers',
    title: 'Stoupenci se vracejí',
    brief: 'V jeskyni pod Loukou pod jeskyní se usadili stoupenci. Zjisti, co hledají. Pozor: úroveň 33–35.',
    giver: 'Poustevnice Vesna',
    description: 'Lovec Bram viděl v jeskyni na jihu lesa, pod Loukou pod jeskyní, ohně a muže v tmavých pláštích. Stoupenci se vrátili do Verdant Forest – a tentokrát jsou silnější. Je to těžký souboj: úroveň 33–35.',
    objective: 'Poraz stoupence v jeskyni pod Loukou pod jeskyní (Verdant Forest, jih).',
    returnTo: 'Ukaž lovci Bramovi, co jsi v jeskyni našel.',
    reward: '150 zlata a 1000 XP hrdiny navíc.',
    region: VF,
    requires: ['verdant_star_hollow'],
    rewardGold: 150,
    rewardXp: heroXp(1000),
    objectiveItem: { id: 'follower_scout_report', qty: 1 },
    followUp: 'sandwraith_south',
    giverTarget: V_BRAM,
    objectiveTarget: { type: 'cave', label: 'Jeskyně pod loukou', ...UNDER_CAVE },
    caveBattle: {
      ...UNDER_CAVE,
      recommendedLevel: 33, levelLabel: '33–35',
      monsters: [['orc_warrior', 35, 'Stopař stoupenců', true], ['orc_shaman', 34], ['giant_spider', 33], ['hobgoblin', 33]],
      item: 'follower_scout_report',
      notes: [
        'Na stěnách jeskyně jsou nakreslené mapy lesa. Zapomenutá louka je zakroužkovaná černým uhlem.',
        'Stopař stoupenců v posledním dechu: „V lese… se zablesklo světlo… Pán to ucítil… Někdo z té krve… žije…“',
        'U stopaře jsi našel Hlášení stoupenců. Odnes ho Bramovi do Lovecké chaty.'
      ]
    },
    flags: flags('vfReturn'),
    dialog: {
      offer: [
        'Vesna tě posílá? Dobře.',
        'Jeskyně pod Loukou pod jeskyní na jihu lesa. Viděl jsem tam ohně a muže v pláštích – víc než minule. Šel jsem blíž a jeden z nich se na mě podíval. Oči mu svítily do fialova.',
        'Jestli tam půjdeš, jdi silný (úroveň kolem 33–35).'
      ],
      active: ['Jeskyně je pod Loukou pod jeskyní, na jihu lesa. Bez silné party tam nechoď.'],
      ready: [
        'Hlášení stoupenců… Ukaž.',
        '„Záblesk světla ve Verdant Forest potvrzen. Krev zlatého lva možná nevymřela. Hledat dál. Posily k Rytíři do pouště.“',
        'Krev zlatého lva? Rytíř v poušti? Nerozumím tomu… ale ty ano, viď?',
        think('(Vědí, že někdo přežil. Ještě nevědí, že já.)'),
        'Jestli je ten Rytíř v poušti, jdi do Sandwraith Wastes. Karavaníci tam vědí o všem, co se v písku hýbe – zeptej se starého Jusufa.'
      ],
      done: ['Jeskyně je prázdná. Ale ty mapy na stěnách jsem radši zatřel.']
    }
  },

  // ------------------------------------------------------------ Sandwraith Wastes (úr. 35–40)
  sandwraith_south: {
    id: 'sandwraith_south',
    title: 'Na jih, do pouště',
    brief: 'Stopa Rytíře smrti vede do Sandwraith Wastes. Zeptej se starého karavaníka Jusufa v karavanní stanici.',
    giver: 'Lovec Bram',
    description: 'Kronika tvrdí, že Rytíř smrti bloudí po poušti na jihu, hlášení stoupenců posílá posily „k Rytíři do pouště“ a v Sandwraith Wastes mizí karavany. Starý karavaník Jusuf zná poušť nejlépe.',
    objective: 'Promluv se starým karavaníkem Jusufem (Sandwraith Wastes, Dům karavaníka).',
    returnTo: 'Promluv se starým karavaníkem Jusufem.',
    reward: '40 zlata a 400 XP hrdiny navíc.',
    region: SW,
    requires: ['verdant_return_followers'],
    rewardGold: 40,
    rewardXp: heroXp(400),
    completeOnVisit: true,
    followUp: 'sandwraith_rumors',
    visit: { building: 'sandwraith_house', npc: 'Starý karavaník Jusuf', lines: [
      'Mág z Greenvale tě posílá? Konečně to někdo bere vážně.',
      'Za poslední měsíc zmizely tři karavany. Vozy jsme našli převrácené u Západní oázy. Lidi ani zboží ne – jen spálený písek a stopy těžkých bot.',
      'Karavaníci šeptají o černém rytíři. Já vím jen tolik: kdo jde v noci k Západní oáze, ten se nevrátí.',
      'Jestli o tom rytíři chceš vědět víc, zajdi za Samirou, léčitelkou z oázy. Před lety ošetřovala jediného, kdo ho potkal a přežil.'
    ] },
    giverTarget: V_BRAM,
    objectiveTarget: B('sandwraith_house', 'Dům karavaníka', SW, true),
    flags: flags('swSouth'),
    dialog: {
      offer: ['Jdi do Sandwraith Wastes a najdi starého karavaníka Jusufa.'],
      active: ['Jusuf bydlí v karavanní stanici uprostřed pouště.'],
      ready: ['Mluvil jsi s Jusufem?'],
      done: ['Poušť je zrádná. Dávej na sebe pozor.']
    }
  },
  // Rozšíření (5. 12.): zvěsti o rytíři, seznam vyhlazených rodů, hrob uprchlíků a stopy na vozech.
  sandwraith_rumors: {
    id: 'sandwraith_rumors',
    title: 'Zvěsti o černém rytíři',
    brief: 'Zeptej se léčitelky Samiry na jediného, kdo potkal černého rytíře a přežil.',
    giver: 'Starý karavaník Jusuf',
    description: 'Léčitelka Samira z oázy před lety ošetřovala karavaníka, který černého rytíře potkal – a přežil.',
    objective: 'Promluv s léčitelkou Samirou (Sandwraith Wastes, Dům léčitelky z oázy).',
    returnTo: 'Promluv s léčitelkou Samirou.',
    reward: '50 zlata a 600 XP hrdiny navíc.',
    region: SW,
    requires: ['sandwraith_south'],
    rewardGold: 50,
    rewardXp: heroXp(600),
    completeOnVisit: true,
    followUp: 'sandwraith_bloodline_camp',
    visit: { building: 'sandwraith_healer', npc: 'Léčitelka Samira', lines: [
      'Jusuf ti o něm řekl? Ten karavaník se jmenoval Tarik. Přivezli ho napůl mrtvého.',
      'Rytíř nebral zlato ani vodu. Postavil všechny do řady a každému posvítil do očí černou lampou.',
      'Komu se v jejím světle oči nerozzářily, toho nechal žít. Tarik měl štěstí. Jeho žena ne – její oči prý vzplály jako zlato.',
      think('(Hledá lidi se světlem v krvi. Rytíř smrti je jejich lovecký pes.)'),
      'Tarik pak už nikdy nepromluvil. Jen jednou, v horečce, řekl: „Nosí seznam. Píšou do něj jména.“',
      'Karavaníci říkají, že u Severovýchodní oázy mají ti v pláštích tábor. Vozí tam papíry a zapečetěné truhly. Jestli ten seznam existuje, bude tam.'
    ] },
    giverTarget: W_JUSUF,
    objectiveTarget: B('sandwraith_healer', 'Dům léčitelky z oázy', SW, true),
    flags: flags('swRumors'),
    dialog: {
      offer: ['Samira bydlí v Domě léčitelky z oázy.'],
      active: ['Zajdi za Samirou do Domu léčitelky z oázy.'],
      ready: ['Mluvil jsi se Samirou?'],
      done: ['Tarik byl dobrý karavaník. Škoda ho.']
    }
  },
  sandwraith_bloodline_camp: {
    id: 'sandwraith_bloodline_camp',
    title: 'Seznam rodů',
    brief: 'U Severovýchodní oázy mají stoupenci tábor, kam vozí papíry a truhly. Najdi seznam, o kterém mluvil Tarik. Pozor: úroveň 35–37.',
    giver: 'Léčitelka Samira',
    description: 'Podle karavaníků mají stoupenci tábor v jeskyni u Severovýchodní oázy. Tarik mluvil o seznamu, do kterého píšou jména. Je to těžký souboj: úroveň 35–37.',
    objective: 'Prohledej tábor stoupenců u Severovýchodní oázy (Sandwraith Wastes, severovýchod).',
    returnTo: 'Vrať se za Samirou do Domu léčitelky z oázy.',
    reward: '160 zlata a 1100 XP hrdiny navíc.',
    region: SW,
    requires: ['sandwraith_rumors'],
    rewardGold: 160,
    rewardXp: heroXp(1100),
    rewardLight: 1,
    objectiveItem: { id: 'bloodline_list', qty: 1 },
    followUp: 'sandwraith_refugee_grave',
    giverTarget: W_SAMIRA,
    objectiveTarget: { type: 'cave', label: 'Tábor stoupenců', ...BLOODLINE_CAMP },
    caveBattle: {
      ...BLOODLINE_CAMP,
      recommendedLevel: 35, levelLabel: '35–37',
      monsters: [['orc_shaman', 37, 'Písař stoupenců', true], ['minotaur', 36], ['skeleton', 35, 'Nemrtvý strážce'], ['hobgoblin', 35]],
      item: 'bloodline_list',
      notes: [
        'V jeskyni stojí stoly plné papírů, truhly s krystalovými střepy a černá lampa, která nesvítí, ale pohlcuje světlo.',
        'Písař stoupenců v posledním dechu: „Seznam… skoro hotový… zbývá… jediné jméno…“',
        'Našel jsi Seznam rodů. Stovky jmen, všechna přeškrtnutá. Úplně dole: „Rod zlatého lva – vyhlazen.“ A pod tím čerstvým inkoustem: „Záblesk ve Verdant Forest – ověřit.“',
        'Odnes seznam Samiře.'
      ]
    },
    flags: flags('swCamp'),
    dialog: {
      offer: [
        'Ten tábor u Severovýchodní oázy… Karavaníci se mu obloukem vyhýbají.',
        'Jestli tam půjdeš, vezmi silnou partu (úroveň kolem 35–37).'
      ],
      active: ['Tábor stoupenců je v jeskyni u Severovýchodní oázy.'],
      ready: [
        'Tolik jmen… To nejsou jména vojáků. Jsou tu celé rodiny. Děti.',
        'Proč by někdo vyhlazoval rody? Co měli všichni ti lidé společného?',
        think('(Světlo v krvi. Stejně jako já. A já jsem to poslední jméno, které jim chybí.)'),
        'Jusuf ví o starých hrobech u Severní oázy. Prý tam kdysi pohřbili uprchlíky ze severu. Možná i oni jsou na tomhle seznamu.'
      ],
      done: ['Ten seznam jsem spálila. Ať už žádné jméno nepřeškrtnou.']
    }
  },
  sandwraith_refugee_grave: {
    id: 'sandwraith_refugee_grave',
    title: 'Hrob u Severní oázy',
    brief: 'Prohledej starou hrobku uprchlíků u Severní oázy.',
    giver: 'Starý karavaník Jusuf',
    description: 'U Severní oázy je stará hrobka, kde karavaníci kdysi pohřbili skupinu uprchlíků ze severu. Přišli z hor ve stejném roce, kdy padl královský hrad.',
    objective: 'Prohledej hrobku uprchlíků (Sandwraith Wastes, u Severní oázy).',
    returnTo: 'Vrať se za Jusufem do Domu karavaníka.',
    reward: '80 zlata a 800 XP hrdiny navíc.',
    region: SW,
    requires: ['sandwraith_bloodline_camp'],
    rewardGold: 80,
    rewardXp: heroXp(800),
    rewardLight: 1,
    objectiveItem: { id: 'maid_diary', qty: 1 },
    followUp: 'sandwraith_alchemist_traces',
    caveFind: { ...REFUGEE_GRAVE, item: 'maid_diary', title: 'Hrobka uprchlíků',
      lines: [
        'V hrobce leží šest koster v prostých pláštích. U jedné z nich, v kožené brašně, je zažloutlý deník.',
        '„Paní je tak mladá a už má vnuka. Každý večer mu zpívá tu svou píseň o hvězdách a zlatém lvu.“',
        '„Rozdělíme se. My půjdeme na jih, do pouště, ať si myslí, že prcháme tam. Paní s malým a se stráží půjde přes hory.“',
        '„Pronásledují nás. Za námi na obzoru černé brnění. Ať Paní stihne utéct. Ať aspoň ona…“',
        'Poslední stránka je prázdná. Vzal sis Služčin deník.'
      ] },
    objectiveTarget: { type: 'cave', label: 'Hrobka uprchlíků', ...REFUGEE_GRAVE },
    giverTarget: W_JUSUF,
    flags: flags('swGrave'),
    dialog: {
      offer: ['Hrobka u Severní oázy? Pohřbíval je můj otec. Přišli z hor, vyhladovělí, a do týdne byli všichni mrtví. Nikdo nevěděl, kdo jsou.'],
      active: ['Hrobka je u Severní oázy, na severu pouště.'],
      ready: [
        'Deník služebné… Takže to byli sluhové z královského hradu. A obětovali se, aby jejich paní utekla.',
        'Otec říkal, že je pohřbil s modlitbou. Teď aspoň vím, za koho se modlil.',
        think('(Babička zpívala každý večer. Pro mě. A tihle lidé za nás umřeli v poušti.)'),
        'Ještě něco. Alchymista Faris zkoumal spálený písek u převrácených vozů zmizelých karavan. Zajdi za ním – možná už ví, kdo je přepadl.'
      ],
      done: ['Na hrobku jsem dal nový kámen. Bez jména – ale s lvem.']
    }
  },
  sandwraith_alchemist_traces: {
    id: 'sandwraith_alchemist_traces',
    title: 'Stopy na vozech',
    brief: 'Zeptej se alchymisty Farise, co našel ve spáleném písku u vozů zmizelých karavan.',
    giver: 'Starý karavaník Jusuf',
    description: 'Alchymista Faris z Alchymistovy karavany zkoumal spálený písek u převrácených vozů zmizelých karavan.',
    objective: 'Promluv s alchymistou Farisem (Sandwraith Wastes, Alchymistova karavana).',
    returnTo: 'Promluv s alchymistou Farisem.',
    reward: '50 zlata a 600 XP hrdiny navíc.',
    region: SW,
    requires: ['sandwraith_refugee_grave'],
    rewardGold: 50,
    rewardXp: heroXp(600),
    completeOnVisit: true,
    followUp: 'sandwraith_caravans',
    visit: { building: 'sandwraith_alchemist', npc: 'Alchymista Faris', lines: [
      'Ten písek? Tady, podívej. Ve světle lampy se třpytí fialově.',
      'To není spálenina od ohně. To je temná magie – stejná, jakou mají ti v pláštích v amuletech.',
      'Stopy vedou od vozů na západ, k Západní oáze. Monstra tam od té doby šílí, jako by je někdo vyhnal z pouště.',
      'Jestli chceš najít, kdo ty karavany přepadl, začni tam.'
    ] },
    giverTarget: W_JUSUF,
    objectiveTarget: B('sandwraith_alchemist', 'Alchymistova karavana', SW, true),
    flags: flags('swAlchemist'),
    dialog: {
      offer: ['Faris má karavanu na jižním kraji stanice.'],
      active: ['Zajdi za alchymistou Farisem do Alchymistovy karavany.'],
      ready: ['Mluvil jsi s Farisem?'],
      done: ['Faris je podivín, ale v tom, co dělá, je nejlepší.']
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
    requires: ['sandwraith_alchemist_traces'],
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
    followUp: 'sandwraith_wind_shrine',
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
        think('(Jistější než čímkoli v životě.)'),
        'Pak tě o něco prosím: než sestoupíš pod schody, zajdi do Ztracené oázy na jihozápadě. Staří karavaníci říkají, že tam ve svatyni mluví vítr – k těm, kdo nesou světlo.'
      ],
      done: ['Z ruin už v noci nesvítí ohně. Díky tobě.']
    }
  },
  sandwraith_wind_shrine: {
    id: 'sandwraith_wind_shrine',
    title: 'Svatyně větru',
    brief: 'Ve Ztracené oáze na jihozápadě pouště stojí stará svatyně větru. Pozor: úroveň 38–40.',
    giver: 'Starý karavaník Jusuf',
    description: 'Ve Ztracené oáze na jihozápadě pouště je stará svatyně, kde podle karavaníků mluví vítr k těm, kdo nesou světlo. Hlídají ji sfingy, džinové a rocové – úroveň 38–40.',
    objective: 'Vstup do Svatyně větru (Sandwraith Wastes, Ztracená oáza na jihozápadě).',
    returnTo: 'Vrať se za Jusufem do Domu karavaníka.',
    reward: '200 zlata a 1300 XP hrdiny navíc.',
    region: SW,
    requires: ['sandwraith_burnt_city'],
    rewardGold: 200,
    rewardXp: heroXp(1300),
    rewardLight: 2,
    objectiveItem: { id: 'wind_feather', qty: 1 },
    followUp: 'sandwraith_black_knight',
    giverTarget: W_JUSUF,
    objectiveTarget: { type: 'cave', label: 'Svatyně větru', ...WIND_SHRINE },
    caveBattle: {
      ...WIND_SHRINE,
      recommendedLevel: 38, levelLabel: '38–40',
      monsters: [['sphinx', 40, 'Strážkyně svatyně', true], ['djinn', 39], ['roc', 38]],
      item: 'wind_feather',
      notes: [
        'Strážkyně svatyně sklonila hlavu: „Zkouška je u konce. Nesl jsi světlo i v boji.“',
        'Svatyní se prohnal vítr a zvedl písek do obrovské postavy s křídly – duch draka Vzduchu.',
        '„Když jsme obětovali svá těla, naše světlo se rozlilo do lidí. Ve tvé krvi hoří poslední jiskra, kterou temnota nestihla uhasit.“',
        '„Proroctví nemluví o pomstě. Mluví o rovnováze. Kdo nese světlo jen kvůli hněvu, ten ho jednou ztratí.“',
        '„Rytíř, kterého hledáš, nese v sobě víc, než víš. Dívej se pozorně, až se setkáte.“',
        'Písek opadl. Na oltáři leží Pero větru. Vrať se za Jusufem.'
      ]
    },
    flags: flags('swShrine'),
    dialog: {
      offer: [
        'Ztracená oáza leží na jihozápadě, za dunami. Svatyně je v jeskyni pod skálou.',
        'Ty, kdo tam šli bez důvodu, strážci vyhnali. Ty, kdo tam šli s chamtivostí, se nevrátili (úroveň kolem 38–40).'
      ],
      active: ['Svatyně větru je v jeskyni u Ztracené oázy, na jihozápadě pouště.'],
      ready: [
        'Pero větru… Za celý život jsem neslyšel, že by ho někdo přinesl.',
        'Duch draka? Mluvil k tobě?… Pak jsou ty staré písně pravdivé. Všechny.',
        think('(Rovnováha, ne pomsta. …Ale ten rytíř zabil mou rodinu.)'),
        'Teď už tě nezastavím. Staré schody jsou za Jihovýchodní oázou.'
      ],
      done: ['Od té doby, co jsi byl ve svatyni, fouká vítr jinak. Teplý, jako by přicházel domů.']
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
    requires: ['sandwraith_wind_shrine'],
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
        'Dvacet let ten černý stín bloudí pouští a nikdy jsem neslyšel, že by se něčeho bál.',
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
