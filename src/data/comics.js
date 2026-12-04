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
  }
};
