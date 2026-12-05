// Mapa regionu Mystic Isles: 114 × 122 polí, logická mřížka (ve hře izometricky).
// Písečný břeh na západě se dvěma moly (loď na Azure Coast) a 8 ostrůvků z krystalické půdy.
//
// Vygenerováno skriptem tools/mystic-isles.mjs z ručně nakreslené kostry (tools/mystic-isles-sketch.txt,
// editor map-editor.html). Změny terénu dělat v editoru a skript spustit znovu.
//
// Znaky viz src/data/tiles.js (s písek, c krystalická půda – pole setkání, ~ voda, D molo, G brána,
// P ostrovní portál).
// Ručně (kostra příběhu úr. 58–65): jeskyně stoupenců na Mlžném ostrůvku (64,98) a na Astrálním ostrově (70,24)
// i se skalním výběžkem – po novém spuštění tools/mystic-isles.mjs je dokreslit znovu.
// Ostrůvky spojují ostrovní portály (islandPortals): z kteréhokoli portálu se jde přenést na jiný.

// Skupina žil: skála na poli (x, y) a kolem ní 4 naleziště téhož druhu (S, J, Z, V).
const oreGroup = (deposit, x, y) => [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => ({ deposit, x: x + dx, y: y + dy }));

export const MYSTIC_ISLES_MAP = {
  id: 'Mystic Isles',
  name: 'Mystic Isles',
  ground: [
    'sss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssDDDG~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssDDDG~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~~~~~cccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~~~~cccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~~~ccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~~ccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~cccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~ccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~cccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssss~~~~~~~~ccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccc~~~~~~~~~~~~~~~~~~~~~~~cccc~~~~~~~~~~~',
    'sssssssss~~~~~~~cccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccccccccccc~~~~~~~~~~~~~~~~~~~ccccccccc~~~~~~~~~',
    'sssssssss~~~~~~cccccccccPccccccccc~~~~~~~~~~~~~~~~~~~~~ccccccccccccccccccccccc~~~~~~~~~~~~~~~~cccccccccccc~~~~~~~~',
    'sssssssss~~~~~~ccccccccccccccccccc~~~~~~~~~~~~~~~~~~~cccccccccccccccc^^ccccccc~~~~~~~~~~~~~~~~ccccccccccccc~~~~~~~',
    'sssssssss~~~~~~cccccccccccccccccc~~~~~~~~~~~~~~~~~~~cccccccccccccccc^^^cccccccc~~~~~~~~~~~~~~~ccccccccccccc~~~~~~~',
    'sssssssss~~~~~~cccccccccccccccccc~~~~~~~~~~~~~~~~~~cccccccccccccccc^^^ccccccccc~~~~~~~~~~~~~~cccccccccccccc~~~~~~~',
    'ssssssss~~~~~~~cccccccccccccccccc~~~~~~~~~~~~~~~~~~cccccccccccccccc^^cCcccccccc~~~~~~~~~~~~~~cccccccccccccc~~~~~~~',
    'ssssssss~~~~~~~ccccccccccccccccc~~~~~~~~~~~~~~~~~~ccccccccccccccccccccccccccccc~~~~~~~~~~~~~cccccccPccccccc~~~~~~~',
    'ssssssss~~~~~~~cccccccccccccccc~~~~~~~~~~~~~~~~~~~ccccccccccccccccccccccccccccc~~~~~~~~~~~~~ccccccccccccccc~~~~~~~',
    'sssssss~~~~~~~~cccccccccccccc~~~~~~~~~~~~~~~~~~~~ccccccccccccccccccccccccccccc~~~~~~~~~~~~~~ccccccccccccccc~~~~~~~',
    'sssssss~~~~~~~~~ccccccccccc~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccccccccc~~~~~~~~~~~~~~cccccccccccccc~~~~~~~~',
    'sssssss~~~~~~~~~~~~ccccc~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccccccccPccccccccccccc~~~~~~~~~~~~~~ccccccccccccc~~~~~~~~~',
    'sssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccccccccc~~~~~~~~~~~~~~~ccccccccccc~~~~~~~~~~',
    'sssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccccccccc~~~~~~~~~~~~~~~~~~ccccccc~~~~~~~~~~~',
    'sssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~cccc~~~~~~~~~~~',
    'sssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccccccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssss~~~~~~~~~~~~~~~~~~~~~~cccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssss~~~~~~~~~~~~~~~~~~~ccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssssss~~~~~~~~~~~~~~~~~~cccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssssss~~~~~~~~~~~~~~~~~ccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssssss~~~~~~~~~~~~~~~~~ccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssssssss~~~~~~~~~~~~~~~~ccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssssssss~~~~~~~~~~~~~~~~cccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssssssss~~~~~~~~~~~~~~~cccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssssssss~~~~~~~~~~~~~~~ccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssssssssss~~~~~~~~~~~~~~ccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssssssssss~~~~~~~~~~~~~~ccccccccPcccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccc~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssssssssss~~~~~~~~~~~~~~ccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccccccccccccc~~~~~~~~~~~~~~~~~',
    'sssssssssssssssssss~~~~~~~~~~~~~ccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccccccccccccccc~~~~~~~~~~~~~~~~',
    'sssssssssssssssssss~~~~~~~~~~~~~ccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccc~~~~~~~~~~~~~~~~',
    'sssssssssssssssssss~~~~~~~~~~~~~~cccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccc~~~~~~~~~~~~~~~~',
    'sssssssssssssssssss~~~~~~~~~~~~~~cccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccPcccccccccccc~~~~~~~~~~~~~~~~',
    'sssssssssssssssssss~~~~~~~~~~~~~~~ccccccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccc~~~~~~~~~~~~~~~~',
    'sssssssssssssssssss~~~~~~~~~~~~~~~~~cccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccc~~~~~~~~~~~~~~~~',
    'sssssssssssssssssss~~~~~~~~~~~~~~~~~~~ccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccccccccccccccc~~~~~~~~~~~~~~~~~',
    'sssssssssssssssssss~~~~~~~~~~~~~~~~~~~~ccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccc~~~~~~~~~~~~~~~~~~',
    'sssssssssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccccccccccc~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccPccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~T~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccccccccc^^cccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccc^^^cccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccc^^^ccccccc~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccccccccccc^^cCcccccc~~~~~~~~~~~~~~~~~~~~~ccccc~~~~~~~~~~~~~~~~~',
    'sssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccccccccc~~~~~~~~~~~~~~~~~~cccccccccc~~~~~~~~~~~~~~',
    'sssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccPcccccccccccccc~~~~~~~~~~~~~~~~~cccccccccccc~~~~~~~~~~~~~',
    'ssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccccccccc~~~~~~~~~~~~~~~~~ccccccccccccc~~~~~~~~~~~~',
    'ssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccccccccccccccccccccc~~~~~~~~~~~~~~~~~cccccccccccccc~~~~~~~~~~~',
    'ssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccccccc~~~~~~~~~~~~~~~~~ccccccccccccccc~~~~~~~~~~',
    'ssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccccccccccccccccccc~~~~~~~~~~~~~~~~~cccccccccccccccc~~~~~~~~~',
    'ssssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccccccccccccccccc~~~~~~~~~~~~~~~~~cccccccPcccccccc~~~~~~~~~',
    'sssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccccccccccccccc~~~~~~~~~~~~~~~~~cccccccccccccccc~~~~~~~~~',
    'sssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccc~~~~~~~~~~~~~~~~~~~~cccccccccccccccc~~~~~~~~~',
    'sssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccccccc~~~~~~~~~',
    'ssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ccccccccccccccc~~~~~~~~~',
    'ssssssssPs~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~cccccccccccc~~~~~~~~~~',
    'ssssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssDDDDG~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'ssssDDDDG~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    'sss~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~'
  ],
  spawn: { x: 5, y: 117 },
  exits: [
    { x: 11, y: 8, to: 'Azure Coast', boat: true },
    { x: 11, y: 9, to: 'Azure Coast', boat: true },
    { x: 8, y: 119, to: 'Azure Coast', boat: true },
    { x: 8, y: 120, to: 'Azure Coast', boat: true }
  ],
  // Ostrovní portály: pole P. zone = louka setkání ostrůvku (úrovně v nabídce portálu).
  islandPortals: [
    { x: 8, y: 110, name: 'Přístavní břeh' },
    { x: 57, y: 100, name: 'Mlžný ostrůvek', zone: 'mystic_isle_1' },
    { x: 40, y: 58, name: 'Ostrov Svítících listů', zone: 'mystic_isle_2' },
    { x: 62, y: 79, name: 'Měsíční ostrov', zone: 'mystic_isle_3' },
    { x: 96, y: 105, name: 'Krystalový ostrov', zone: 'mystic_isle_4' },
    { x: 85, y: 63, name: 'Ostrov Hvězdného prachu', zone: 'mystic_isle_5' },
    { x: 24, y: 20, name: 'Snový ostrov', zone: 'mystic_isle_6' },
    { x: 64, y: 29, name: 'Astrální ostrov', zone: 'mystic_isle_7' },
    { x: 99, y: 25, name: 'Hvězdná zahrada', zone: 'mystic_isle_8' }
  ],
  // Kulisové domy bez interiéru: rybářská osada na pobřeží a chýše poustevníků na ostrovech.
  buildings: [
    { id: 'mystic_decor_house_1', name: 'Dům', x: 8, y: 103, width: 3, height: 3, decor: true, sprite: { file: 'house-thatch', scale: 1.5, flipX: false, offsetX: 0, offsetY: 0 } },
    { id: 'mystic_decor_house_2', name: 'Dům', x: 8, y: 98, width: 3, height: 3, decor: true, sprite: { file: 'house-blue', scale: 1.5, flipX: true, offsetX: 0, offsetY: 0 } },
    { id: 'mystic_decor_house_3', name: 'Dům', x: 51, y: 100, width: 3, height: 3, decor: true, sprite: { file: 'house-green', scale: 1.5, flipX: false, offsetX: 0, offsetY: 0 } },
    { id: 'mystic_decor_house_4', name: 'Dům', x: 46, y: 101, width: 3, height: 3, decor: true, sprite: { file: 'house-thatch', scale: 1.5, flipX: true, offsetX: 0, offsetY: 0 } },
    { id: 'mystic_decor_house_5', name: 'Dům', x: 39, y: 54, width: 3, height: 3, decor: true, sprite: { file: 'house-thatch', scale: 1.5, flipX: false, offsetX: 0, offsetY: 0 } },
    { id: 'mystic_decor_house_6', name: 'Dům', x: 58, y: 31, width: 3, height: 3, decor: true, sprite: { file: 'house-blue', scale: 1.5, flipX: true, offsetX: 0, offsetY: 0 } },
    { id: 'mystic_decor_house_7', name: 'Dům', x: 58, y: 26, width: 3, height: 3, decor: true, sprite: { file: 'house-green', scale: 1.5, flipX: false, offsetX: 0, offsetY: 0 } },
    { id: 'mystic_decor_house_8', name: 'Dům', x: 82, y: 61, width: 3, height: 3, decor: true, sprite: { file: 'house-thatch', scale: 1.5, flipX: true, offsetX: 0, offsetY: 0 } }
  ],
  decor: [
    ['oreRock', 65, 80, 'N30'],
    ['oreRock', 93, 102, 'N30'],
    ['oreRock', 86, 60, 'N30'],
    ['oreRock', 21, 18, 'N26'],
    ['oreRock', 100, 21, 'N26']
  ],
  points: [],
  // Každý ostrůvek je louka setkání (krystalická půda), úroveň roste se vzdáleností od břehu.
  encounterZones: [
    { id: 'mystic_isle_1', name: 'Mlžný ostrůvek', x0: 42, y0: 94, x1: 71, y1: 107, level: [55, 57], species: ['arcane_wisp', 'starwake_moth', 'comet_tail_fox'] },
    { id: 'mystic_isle_2', name: 'Ostrov Svítících listů', x0: 32, y0: 48, x1: 48, y1: 67, level: [57, 59], species: ['arcane_wisp', 'starwake_moth', 'comet_tail_fox'] },
    { id: 'mystic_isle_3', name: 'Měsíční ostrov', x0: 57, y0: 74, x1: 67, y1: 83, level: [59, 61], species: ['arcane_wisp', 'starwake_moth', 'comet_tail_fox'] },
    { id: 'mystic_isle_4', name: 'Krystalový ostrov', x0: 89, y0: 98, x1: 104, y1: 110, level: [61, 63], species: ['moon_stag', 'crystal_golem', 'dawncoil_serpent'] },
    { id: 'mystic_isle_5', name: 'Ostrov Hvězdného prachu', x0: 74, y0: 58, x1: 97, y1: 71, level: [62, 64], species: ['moon_stag', 'crystal_golem', 'dawncoil_serpent'] },
    { id: 'mystic_isle_6', name: 'Snový ostrov', x0: 15, y0: 11, x1: 34, y1: 29, level: [64, 66], species: ['skyribbon_serpent', 'stormneedle_manta', 'crystal_golem'] },
    { id: 'mystic_isle_7', name: 'Astrální ostrov', x0: 48, y0: 18, x1: 78, y1: 41, level: [66, 68], species: ['skyribbon_serpent', 'stormneedle_manta', 'crystal_golem'] },
    { id: 'mystic_isle_8', name: 'Hvězdná zahrada', x0: 92, y0: 18, x1: 106, y1: 32, level: [68, 70], species: ['unicorn', 'star_seraph', 'phoenix', 'behemoth'], rare: true }
  ],
  fishingSpots: [
    { location: 'mystic_deep_sea', x: 10, y: 8 },
    { location: 'mystic_deep_sea', x: 10, y: 9 },
    { location: 'mystic_deep_sea', x: 7, y: 119 },
    { location: 'mystic_deep_sea', x: 7, y: 120 },
    { location: 'mystic_lagoon', x: 96, y: 66 }, // Ostrov Hvězdného prachu
    { location: 'mystic_lagoon', x: 74, y: 63 }, // Ostrov Hvězdného prachu
    { location: 'mystic_lagoon', x: 33, y: 21 }, // Snový ostrov
    { location: 'mystic_lagoon', x: 15, y: 26 }, // Snový ostrov
    { location: 'mystic_lagoon', x: 77, y: 30 }, // Astrální ostrov
    { location: 'mystic_lagoon', x: 48, y: 28 }, // Astrální ostrov
    { location: 'mystic_lagoon', x: 105, y: 20 }, // Hvězdná zahrada
    { location: 'mystic_lagoon', x: 93, y: 30 } // Hvězdná zahrada
  ],
  miningSpots: [
    ...oreGroup('N30', 65, 80), // Měsíční ostrov
    ...oreGroup('N30', 93, 102), // Krystalový ostrov
    ...oreGroup('N30', 86, 60), // Ostrov Hvězdného prachu
    ...oreGroup('N26', 21, 18), // Snový ostrov
    ...oreGroup('N26', 100, 21) // Hvězdná zahrada
  ],
  herbSpots: [
    { site: 'H17', x: 43, y: 99 }, // Mlžný ostrůvek
    { site: 'H17', x: 70, y: 103 }, // Mlžný ostrůvek
    { site: 'H17', x: 36, y: 49 }, // Ostrov Svítících listů
    { site: 'H17', x: 43, y: 66 }, // Ostrov Svítících listů
    { site: 'H17', x: 58, y: 77 }, // Měsíční ostrov
    { site: 'H31', x: 103, y: 106 }, // Krystalový ostrov
    { site: 'H31', x: 93, y: 99 }, // Krystalový ostrov
    { site: 'H31', x: 96, y: 62 }, // Ostrov Hvězdného prachu
    { site: 'H31', x: 33, y: 16 }, // Snový ostrov
    { site: 'H31', x: 49, y: 32 }, // Astrální ostrov
    { site: 'H34', x: 77, y: 23 }, // Astrální ostrov
    { site: 'H34', x: 93, y: 26 }, // Hvězdná zahrada
    { site: 'H34', x: 105, y: 24 }, // Hvězdná zahrada
    { site: 'SH3', x: 62, y: 75 }, // Měsíční ostrov
    { site: 'SH4', x: 95, y: 21 } // Hvězdná zahrada
  ]
};
