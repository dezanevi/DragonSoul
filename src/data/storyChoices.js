// Příběhová rozhodnutí na úr. 70 (dokument Příběh – „Texty úr. 70–92“). Okno ui/storyChoice.js:
// nejdřív repliky (intro), pak volby (tlačítka), po volbě repliky výsledku.
//   dk_fate   – po souboji s Rytířem smrti (Shadow Realm, WorldScene – state.pendingChoice).
//   mage_fate – po Mágově přiznání (úkol sr_mage_truth, InteriorScene). Při karmě pod −50 hráč
//               volbu nemá (forced) – hrdina Mága zabije.
// Texty: t(česky, anglicky) – angličtina jde do EN_STORY_CHOICES (i18n/en.js).

const EN = {};
export const EN_STORY_CHOICES = EN;
const t = (cz, en) => { EN[cz] = en; return cz; };
const HERO = t('Ty', 'You');
const DK = t('Rytíř smrti', 'Death Knight');
const MAGE = t('Mág', 'Mage');
// Replika: kdo, text, popis jednání (kurzívou nad replikou). Bez mluvčího = popis / myšlenka.
const say = (who, cz, en, emoteCz = '', emoteEn = '') => ({ who, text: cz ? t(cz, en) : '', emote: emoteCz ? t(emoteCz, emoteEn) : '' });
const act = (cz, en) => say('', '', '', cz, en);
const think = (cz, en) => ({ who: '', text: t(cz, en), think: true });

export const CONTINUE = t('Pokračovat (Enter)', 'Continue (Enter)');
export const NEW_FINAL_SPELL = t('Nové kouzlo: {v} – najdeš ho v Knize kouzel.', 'New spell: {v} – you will find it in the Spellbook.');
export const MAGE_FORCED_KARMA = -50; // karma pod touto hranicí = hrdina Mága zabije bez volby

export const STORY_CHOICES = {
  dk_fate: {
    title: t('Osud Rytíře smrti', 'The Death Knight’s Fate'),
    intro: [
      act('Rytíř si sundá helmu. Pod ní je unavená tvář muže, kterému se v očích vrací barva.', 'The knight takes off his helm. Beneath it is the tired face of a man whose eyes are regaining their colour.'),
      say(DK, 'Viděl jsem, jak světlo tvé babičky vzplanulo a ukrylo dítě. Kus té záře zasáhl i mě. Nesu ho od té doby.', 'I saw your grandmother’s light flare up and hide a child. A piece of that glow struck me too. I have carried it ever since.'),
      say(DK, 'Lituji všeho, co tyhle ruce udělaly. Nebyl jsem to já, ale udělaly to. Jestli mi dovolíš, vrátím se ke své přísaze a budu sloužit poslednímu z rodu.', 'I regret everything these hands have done. It was not me, but they did it. If you allow me, I will return to my oath and serve the last of the bloodline.')
    ],
    options: [
      { id: 'spare', label: t('Ušetřit ho', 'Spare him'), karma: 50, flag: 'dkSpared', addMonster: ['death_knight', 70], lines: [
        say(HERO, 'Dovolím ti to. Pojď se mnou.', 'I allow it. Come with me.'),
        say(DK, 'Pak je můj meč tvůj. I když je zlomený.', 'Then my sword is yours. Even though it is broken.', 'Rytíř zvedne zlomený meč a položí ho ti k nohám.', 'The knight lifts the broken sword and lays it at your feet.'),
        think('(Rytíř smrti se přidal k tobě – najdeš ho v partě, nebo v úschovně.)', '(The Death Knight has joined you – you will find him in your party or in storage.)')
      ] },
      { id: 'kill', label: t('Zabít ho', 'Kill him'), karma: -50, flag: 'dkKilled', danger: true, lines: [
        say(HERO, 'To, co jsi nosil jako trofej, tě teď stojí život.', 'What you wore as a trophy now costs you your life.'),
        say(DK, 'Rozumím. Jen… nedovol, aby tě to světlo opustilo.', 'I understand. Just… do not let that light leave you.', 'Rytíř se nebrání.', 'The knight does not resist.'),
        act('Zbroj se rozpadne v černý popel. Zlaté světlo z ní vystoupá a vsákne se do tvého střepu.', 'The armour crumbles into black ash. Golden light rises from it and sinks into your shard.'),
        think('(Teplo. A pod ním něco studeného, co tam dřív nebylo.)', '(Warmth. And beneath it something cold that was not there before.)')
      ] }
    ],
    outro: [think('(Ten, kdo zabil mou babičku… dnes mu říkám Mágu. Musím zpátky do Greenvale.)', '(The one who killed my grandmother… today I call him Mage. I must go back to Greenvale.)')]
  },

  mage_fate: {
    title: t('Mágovo přiznání', 'The Mage’s Confession'),
    intro: [say(MAGE, 'Nebudu se bránit. Rozhodni.', 'I will not defend myself. Decide.')],
    options: [
      { id: 'forgive', label: t('Odpustit mu', 'Forgive him'), karma: 25, flag: 'mageForgiven', finalSpell: 'light', lines: [
        say(HERO, 'Nevrátím jí život tím, že vezmu tvůj. Pomoz mi zastavit to, čemu jsi kdysi sloužil.', 'I will not give her life back by taking yours. Help me stop what you once served.'),
        say(MAGE, 'Tohle… si nezasloužím. Ale udělám všechno, co dokážu.', 'This… I do not deserve. But I will do everything I can.', 'Mág dlouho mlčí.', 'The Mage is silent for a long time.')
      ] },
      { id: 'kill', label: t('Zabít ho', 'Kill him'), karma: -50, flag: 'mageKilled', finalSpell: 'dark', danger: true, comic: 'mage_death', lines: [
        say(HERO, 'Kvůli tobě nemám rodinu. Tohle je za ni.', 'Because of you I have no family. This is for her.'),
        say(MAGE, 'Pak… ať ti moje moc slouží lépe než mně.', 'Then… may my power serve you better than it served me.'),
        act('Mág se sesune k zemi. Z jeho rukou se uvolní temný plamen a vplíží se ti do dlaní.', 'The Mage sinks to the floor. A dark flame slips from his hands and creeps into your palms.')
      ] }
    ],
    // Karma pod −50: bez volby, hrdina Mága zabije (výsledek jako volba kill).
    forced: { option: 'kill', label: t('…', '…'), lines: [
      act('Neodpovíš. Tma v tobě je hlasitější než slova.', 'You do not answer. The darkness in you is louder than words.'),
      think('(Nechci… Nebo chci?)', '(I don’t want to… Or do I?)'),
      act('Ruka se zvedne sama. Mág zavře oči.', 'Your hand rises on its own. The Mage closes his eyes.'),
      say(MAGE, 'Tak daleko už jsi došel… Odpusť mi, holčičko.', 'You have come so far already… Forgive me, little one.', 'Mág šeptá k babiččině památce.', 'The Mage whispers to your grandmother’s memory.')
    ] },
    outro: [think('(Pokračování příběhu – co dál po tomhle rozhodnutí – přijde v dalším díle.)', '(To be continued – what follows this decision will come in the next part.)')]
  }
};

// Hvězdárna po Mágově smrti (InteriorScene.talkToMage; popisek místa po najetí myší).
export const MAGE_GONE_SPOT = { label: t('Prázdné křeslo', 'Empty Chair'), verb: 'prohlédnout' };
export const MAGE_GONE_LINES = [
  t('Hvězdárna je tichá. Křeslo u okna je prázdné a krystalová koule zhasla.', 'The observatory is silent. The chair by the window is empty and the crystal ball has gone dark.'),
  t('Na stole leží Mágovy spisy. Nikdo už je nedočte.', 'The Mage’s writings lie on the table. No one will ever finish reading them.')
];
