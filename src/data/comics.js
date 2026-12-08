// Komiksové cutscény (ComicScene): obrázek stránky z dokumentu Příběh (sekce Komiksové cutscény)
// a postupně odkrývané panely s bublinami.
//
// panel.rect = [x, y, šířka, výška] v pixelech zdrojového obrázku (size).
// bubble: { who, text, at: [x, y], tail: [x, y], kind } – at = střed bubliny, tail = kam míří
//   ocásek; obojí jako zlomek panelu (0–1). kind: 'say' (řeč, ostrý ocásek) / 'think' (myšlenka,
//   kolečka) / 'roar' (drak, zubatý okraj). who = kdo mluví (jen pro přehled v kódu).
// Texty jsou česky, překlad v src/i18n/en-quests.js (klíč = český text).

export const COMICS = {
  // Greenvale, Orčí hrozba: po prvním vítězství nad orčím válečníkem se v hrdinovi probudí světlo
  // a krystal na orkově opasku zazáří. Umírající ork mluví o Pánovi (BattleScene, greenvale_cave_boss).
  light_awakens: {
    image: 'assets/cutscenes/light-awakens.jpg',
    size: [1477, 832],
    panels: [
      { rect: [0, 0, 1477, 283], bubbles: [
        { who: 'hero', kind: 'say', text: 'Je konec, orku.', at: [0.42, 0.2], tail: [0.24, 0.4] }
      ] },
      { rect: [0, 285, 498, 235], bubbles: [
        { who: 'hero', kind: 'think', text: 'Co to má na opasku?', at: [0.78, 0.17], tail: [0.66, 0.36] }
      ] },
      { rect: [501, 285, 486, 235], bubbles: [
        { who: 'hero', kind: 'think', text: 'Krystal… jako můj střep.', at: [0.5, 0.15], tail: [0.5, 0.34] }
      ] },
      { rect: [990, 285, 487, 235], bubbles: [] },
      { rect: [0, 523, 499, 309], bubbles: [
        { who: 'orc', kind: 'say', text: 'To světlo… vždyť jsme vás vyhubili…', at: [0.32, 0.13], tail: [0.62, 0.3] }
      ] },
      { rect: [501, 523, 507, 309], bubbles: [
        { who: 'orc', kind: 'say', text: 'Pán se to dozví… přijdou si pro tebe.', at: [0.3, 0.12], tail: [0.62, 0.26] }
      ] },
      { rect: [1010, 523, 467, 309], bubbles: [
        { who: 'hero', kind: 'think', text: 'Světlo… ve mně?', at: [0.3, 0.14], tail: [0.5, 0.38] }
      ] }
    ]
  },

  // Verdant Forest: při prvním příchodu do Verdant Forest po odevzdání Rozkazu stoupenců Mágovi
  // (WorldScene.playPendingComic) – nad korunami se mihne obrovský stín křídel.
  wing_shadow: {
    image: 'assets/cutscenes/wing-shadow.jpg',
    size: [1476, 832],
    panels: [
      { rect: [0, 0, 833, 242], bubbles: [
        { who: 'hero', kind: 'think', text: 'Zase ten les. Tentokrát vím, koho hledám.', at: [0.78, 0.2], tail: [0.5, 0.35] }
      ] },
      { rect: [837, 0, 639, 242], bubbles: [
        { who: 'hero', kind: 'think', text: 'Najednou je tu nějak ticho…', at: [0.84, 0.78], tail: [0.66, 0.52] }
      ] },
      { rect: [0, 245, 351, 246], bubbles: [] },
      { rect: [355, 245, 410, 246], bubbles: [] },
      { rect: [769, 245, 707, 246], bubbles: [] },
      { rect: [0, 495, 622, 337], bubbles: [
        { who: 'hero', kind: 'say', text: 'Co to bylo?!', at: [0.86, 0.82], tail: [0.7, 0.62] }
      ] },
      { rect: [626, 495, 850, 337], bubbles: [
        { who: 'hero', kind: 'think', text: 'Křídla? Takhle velký pták přece neexistuje…', at: [0.3, 0.14], tail: [0.5, 0.36] }
      ] }
    ]
  },

  // Stonehelm, úkol Starý důl: po souboji se stoupenci se ve skále probudí duch draka Země.
  earth_dragon: {
    image: 'assets/cutscenes/earth-dragon.jpg',
    size: [1477, 832],
    panels: [
      { rect: [0, 0, 733, 266], bubbles: [
        { who: 'hero', kind: 'think', text: 'Stoupenci jsou pryč. Ale ta skála… jako by dýchala.', at: [0.66, 0.26], tail: [0.34, 0.42] }
      ] },
      { rect: [740, 0, 737, 266], bubbles: [
        { who: 'hero', kind: 'say', text: 'Kdo je tam?', at: [0.8, 0.3], tail: [0.56, 0.5] }
      ] },
      { rect: [0, 274, 733, 272], bubbles: [
        { who: 'dragon', kind: 'roar', text: 'Světlo… se vrátilo.', at: [0.8, 0.2], tail: [0.62, 0.42] }
      ] },
      { rect: [740, 274, 737, 272], bubbles: [
        { who: 'dragon', kind: 'roar', text: 'Jsi ještě slabý, nositeli střepu.', at: [0.4, 0.17], tail: [0.62, 0.45] }
      ] },
      { rect: [0, 554, 733, 278], bubbles: [
        { who: 'dragon', kind: 'roar', text: 'Najdi pravdu dřív, než najde ona tebe.', at: [0.66, 0.2], tail: [0.55, 0.45] }
      ] },
      { rect: [740, 554, 737, 278], bubbles: [
        { who: 'hero', kind: 'think', text: 'Drak Země… Ta stará pohádka je pravdivá.', at: [0.5, 0.25], tail: [0.12, 0.85] }
      ] }
    ]
  },

  // Vzpomínka hrdiny (poznámka v dokumentu: „První obrázek je vzpomínka hrdiny, přehraje se až po
  // nějakém questu“) – přehraje se v Opuštěné chatě ve Stonehelmu po nalezení ukolébavky.
  queen_farewell: {
    image: 'assets/cutscenes/queen-farewell.jpg',
    size: [1477, 832],
    panels: [
      { rect: [0, 0, 735, 266], bubbles: [
        { who: 'queen', kind: 'say', text: 'Zadržte je u brány! Získejte nám čas!', at: [0.6, 0.12], tail: [0.32, 0.36] },
        { who: 'guards', kind: 'say', text: 'Za královnu!', at: [0.86, 0.86], tail: [0.8, 0.55] }
      ] },
      { rect: [742, 0, 735, 266], bubbles: [
        { who: 'queen', kind: 'think', text: 'Vrátí se jen málokdo z nich.', at: [0.74, 0.14], tail: [0.32, 0.3] }
      ] },
      { rect: [0, 274, 720, 272], bubbles: [
        { who: 'maid', kind: 'say', text: 'Paní, pojďte s námi! Prosím!', at: [0.3, 0.12], tail: [0.62, 0.4] }
      ] },
      { rect: [728, 274, 749, 272], bubbles: [
        { who: 'queen', kind: 'say', text: 'Spi, maličký, hvězdy bdí… zlatý lev tě ochrání.', at: [0.16, 0.2], tail: [0.5, 0.5] }
      ] },
      { rect: [0, 554, 733, 278], bubbles: [
        { who: 'queen', kind: 'say', text: 'Utíkej! A nikdy se neohlížej!', at: [0.5, 0.12], tail: [0.04, 0.5] }
      ] },
      { rect: [741, 554, 736, 278], bubbles: [
        { who: 'queen', kind: 'say', text: 'Ať si přijdou. Světlo jim ho nevydá.', at: [0.2, 0.16], tail: [0.6, 0.55] }
      ] }
    ]
  },

  // Sandwraith Wastes, úkol Černý rytíř (úr. 40): první střet s Rytířem smrti. Střep z něj na okamžik
  // vytáhne skryté světlo, rytíř se chytí za hlavu a uteče do tunelu. O původu hrdiny ani slovo.
  death_knight_flees: {
    image: 'assets/cutscenes/death-knight-flees.jpg',
    size: [1476, 832],
    panels: [
      { rect: [0, 0, 735, 268], bubbles: [
        { who: 'hero', kind: 'say', text: 'Rytíři smrti! Za můj rod!', at: [0.47, 0.15], tail: [0.3, 0.22] }
      ] },
      { rect: [742, 0, 734, 268], bubbles: [
        { who: 'hero', kind: 'think', text: 'Střep… hoří!', at: [0.55, 0.82], tail: [0.32, 0.62] }
      ] },
      { rect: [0, 276, 452, 246], bubbles: [
        { who: 'knight', kind: 'say', text: '…Světlo?', at: [0.8, 0.2], tail: [0.62, 0.5] }
      ] },
      { rect: [460, 276, 555, 246], bubbles: [
        { who: 'knight', kind: 'say', text: 'Ne… Ven! Ven z mé hlavy!', at: [0.83, 0.2], tail: [0.64, 0.42] }
      ] },
      { rect: [1022, 276, 454, 246], bubbles: [
        { who: 'knight', kind: 'say', text: 'Pán… volá.', at: [0.25, 0.2], tail: [0.55, 0.5] }
      ] },
      { rect: [0, 530, 735, 302], bubbles: [
        { who: 'hero', kind: 'say', text: 'Stůj! Neutečeš mi!', at: [0.6, 0.14], tail: [0.3, 0.25] }
      ] },
      { rect: [742, 530, 734, 302], bubbles: [
        { who: 'hero', kind: 'think', text: 'Proč utekl? …A proč se na mě díval, jako by mě znal?', at: [0.78, 0.2], tail: [0.58, 0.38] }
      ] }
    ]
  },

  // Mágovo přiznání (sr_mage_truth, úr. 70): po návratu od Rytíře smrti se Mág u krystalové
  // koule přizná, že babičku zabil on (InteriorScene.talkQuestGiver, quest.readyComic). Koule
  // ukazuje hořící hrad, Mág pláče. Pak okno Odpustit / Zabít (storyChoices mage_fate).
  mage_confession: {
    image: 'assets/cutscenes/mage-almost-confesses.jpg',
    size: [1536, 1024],
    panels: [
      { rect: [0, 0, 734, 294], bubbles: [
        { who: 'mage', kind: 'say', text: 'Vrátil ses. A podle tvého pohledu už víš.', at: [0.4, 0.14], tail: [0.76, 0.24] },
        { who: 'hero', kind: 'say', text: 'Rytíř smrti mi řekl, kdo zabil mou babičku.', at: [0.5, 0.86], tail: [0.22, 0.6] }
      ] },
      { rect: [739, 0, 797, 294], bubbles: [
        { who: 'mage', kind: 'say', text: 'Bylo mi sedmnáct, když jsem se k nim přidal. Temný drak sliboval moc.', at: [0.3, 0.87], tail: [0.24, 0.6] }
      ] },
      { rect: [0, 298, 363, 362], bubbles: [
        { who: 'mage', kind: 'say', text: 'Tu noc jsem dostal rozkaz. Poslední z rodu – mladá královna.', at: [0.6, 0.12], tail: [0.5, 0.26] }
      ] },
      { rect: [368, 298, 1168, 362], bubbles: [
        { who: 'mage', kind: 'say', text: 'Udělal jsem to. A když její světlo vzplanulo… pochopil jsem, co jsem zničil.', at: [0.36, 0.1], tail: [0.15, 0.3] }
      ] },
      { rect: [0, 665, 726, 359], bubbles: [
        { who: 'mage', kind: 'say', text: 'Ještě tu noc jsem od nich utekl. Celé roky jsem hledal, jestli někdo přežil.', at: [0.52, 0.9], tail: [0.3, 0.66] }
      ] },
      { rect: [732, 665, 804, 359], bubbles: [
        { who: 'mage', kind: 'say', text: 'Když jsem uviděl záři tvého střepu, poznal jsem ji. Měl jsem ti to říct hned. Bál jsem se.', at: [0.58, 0.88], tail: [0.36, 0.62] },
        { who: 'hero', kind: 'think', text: '(Pláče. Ten, kdo ji zabil… pláče.)', at: [0.66, 0.1], tail: [0.8, 0.3] }
      ] }
    ]
  },

  // Frostlands – Klamné obrazy (sc_orin_task, úr. 44): po souboji s Tkadlecem iluzí vystoupí
  // z ledu duch draka Vody (caveBattle.comic → WorldScene.playPendingComic).
  water_dragon_spirit: {
    image: 'assets/cutscenes/water-dragon-spirit.jpg',
    size: [1670, 942],
    panels: [
      { rect: [0, 0, 833, 296], bubbles: [
        { who: 'hero', kind: 'think', text: 'Tkadlec padl. Ale ty obrazy… Vít, Vesna… Mág s krví na rukou.', at: [0.62, 0.18], tail: [0.32, 0.3] }
      ] },
      { rect: [840, 0, 830, 296], bubbles: [
        { who: 'hero', kind: 'think', text: 'Led… se rozzářil.', at: [0.62, 0.84], tail: [0.32, 0.55] }
      ] },
      { rect: [0, 302, 438, 317], bubbles: [] },
      { rect: [444, 302, 766, 317], bubbles: [
        { who: 'dragon', kind: 'roar', text: 'Nevěř stínům. Věř těm, kterým jsi pomohl.', at: [0.28, 0.16], tail: [0.56, 0.46] }
      ] },
      { rect: [1216, 302, 454, 317], bubbles: [
        { who: 'hero', kind: 'say', text: 'Duch draka Vody…?', at: [0.28, 0.88], tail: [0.48, 0.7] }
      ] },
      { rect: [0, 625, 832, 317], bubbles: [
        { who: 'dragon', kind: 'roar', text: 'Iluze lžou. Ale ne vždycky.', at: [0.26, 0.18], tail: [0.62, 0.42] }
      ] },
      { rect: [839, 625, 831, 317], bubbles: [
        { who: 'hero', kind: 'think', text: 'Zmizel. Zůstala jen Slza ledu. Musím za Orinem.', at: [0.68, 0.18], tail: [0.36, 0.3] }
      ] }
    ]
  },

  // Shadow Realm – Rytíř smrti (sr_death_knight, úr. 70): po souboji prosvítá zbrojí zlaté světlo
  // a rytíř si vzpomene (caveBattle.comic). Texty podle dokumentu Příběh (cutscéna Rytíř smrti si vzpomíná).
  death_knight_memories: {
    image: 'assets/cutscenes/death-knight-memories.jpg',
    size: [1536, 1024],
    panels: [
      { rect: [0, 0, 506, 289], bubbles: [
        { who: 'knight', kind: 'say', text: 'To světlo… Znám ho.', at: [0.78, 0.22], tail: [0.56, 0.24] }
      ] },
      { rect: [512, 0, 510, 289], bubbles: [
        { who: 'knight', kind: 'say', text: 'Odkud ho máš?', at: [0.2, 0.14], tail: [0.44, 0.28] }
      ] },
      { rect: [1028, 0, 508, 289], bubbles: [
        { who: 'hero', kind: 'say', text: 'Nesu ho celý život. Je v mé krvi.', at: [0.22, 0.14], tail: [0.04, 0.3] }
      ] },
      { rect: [0, 294, 1067, 356], bubbles: [
        { who: 'knight', kind: 'think', text: 'Pamatuji si… zlatého lva na plášti. Přísahu u trůnu.', at: [0.62, 0.12], tail: [0.56, 0.3] }
      ] },
      { rect: [1072, 294, 464, 356], bubbles: [
        { who: 'knight', kind: 'think', text: 'A noc, kdy hořel hrad. Tvoje babička… byla tak mladá.', at: [0.32, 0.84], tail: [0.56, 0.5] }
      ] },
      { rect: [0, 654, 771, 370], bubbles: [
        { who: 'knight', kind: 'say', text: 'Nevyvraždil jsem tvůj rod. Padl jsem, když jsem ho bránil.', at: [0.26, 0.14], tail: [0.46, 0.3] }
      ] },
      { rect: [777, 654, 759, 370], bubbles: [
        { who: 'hero', kind: 'say', text: 'Kdo to tedy byl?', at: [0.15, 0.14], tail: [0.03, 0.3] },
        { who: 'knight', kind: 'say', text: 'Ten, kdo ji zabil… dnes mu říkáš Mágu.', at: [0.7, 0.82], tail: [0.62, 0.48] }
      ] }
    ]
  },

  // Připravené obrázky ke scénám úr. 70–92, které ve hře zatím nejsou (hra je nepřehrává).
  // Bubliny se doplní, až budou ve hře příslušné texty.
  // C70-D Smrt Mága – jediný obraz: hrdina nad mrtvým Mágem v měsíční hvězdárně.
  mage_death: {
    image: 'assets/cutscenes/mage-death.jpg',
    size: [1672, 941],
    panels: [{ rect: [0, 0, 1672, 941], bubbles: [] }]
  },
  // C75-L Dračí pečeť – královská hrobka, socha krále se lvem, zlatá pečeť, ruka se střepem na pečeti.
  dragon_seal: {
    image: 'assets/cutscenes/dragon-seal.jpg',
    size: [1536, 1024],
    panels: [[0, 0, 766, 316], [771, 0, 765, 316], [0, 321, 766, 320], [771, 321, 765, 320], [0, 647, 766, 377], [771, 647, 765, 377]]
      .map((rect) => ({ rect, bubbles: [] }))
  },
  // C78-1 Temný drak nad pevností – drak nad hradbami pod rudým měsícem, odlétá k sopce.
  dark_dragon_fortress: {
    image: 'assets/cutscenes/dark-dragon-fortress.jpg',
    size: [1536, 1024],
    panels: [[0, 0, 766, 333], [771, 0, 765, 333], [0, 338, 710, 302], [715, 338, 821, 302], [0, 645, 1536, 379]]
      .map((rect) => ({ rect, bubbles: [] }))
  },
  // C88-L Duchové draků – duchové Vody, Vzduchu a Země kolem hrdiny nad kráterem.
  dragon_spirits: {
    image: 'assets/cutscenes/dragon-spirits.jpg',
    size: [1536, 1024],
    panels: [[0, 0, 765, 299], [770, 0, 766, 299], [0, 302, 1536, 396], [0, 702, 502, 322], [508, 702, 520, 322], [1034, 702, 502, 322]]
      .map((rect) => ({ rect, bubbles: [] }))
  },
  // C92-L Finále – z hrdiny vyletí drak Světla a porazí temného draka nad kráterem.
  light_dragon_finale: {
    image: 'assets/cutscenes/light-dragon-finale.jpg',
    size: [1536, 1024],
    panels: [[3, 3, 763, 327], [770, 3, 764, 327], [3, 334, 763, 325], [770, 334, 763, 325], [3, 664, 763, 357], [770, 664, 763, 357]]
      .map((rect) => ({ rect, bubbles: [] }))
  }
};
