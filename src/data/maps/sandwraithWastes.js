// Mapa regionu Sandwraith Wastes: 114 × 122 polí, logická mřížka (ve hře izometricky).
// Poušť (s), kamenitá suť (g), oázy s loukami (,), dlážděné město uprostřed (#), útesy po okraji (^).
//
// Vygenerováno skriptem tools/region-from-sketch.mjs sandwraith-wastes z ručně nakreslené kostry
// (tools/sandwraith-wastes-sketch.txt, editor map-editor.html). Neupravovat ručně – změny dělat v editoru
// a skript spustit znovu.
// Pak upravena v editoru (region „ve hře“, 3. 12.): moře na západě, tráva na severu a jihu, větší oázy.
// Úpravy: tools/sandwraith-wastes-game-edits.json (tools/apply-game-edits.mjs) – po novém
// vygenerování je znovu použít.
//
// Znaky viz src/data/tiles.js (* sníh, g kamenitá suť, ^ útes, R skála, ~ voda, , louka,
// : cesta, # dlažba, = most, C jeskyně, G brána).

// Skupina v lomu: skála na poli (x, y) a kolem ní 4 naleziště téhož druhu (S, J, Z, V).
const oreGroup = (deposit, x, y) => [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => ({ deposit, x: x + dx, y: y + dy }));

export const SANDWRAITH_WASTES_MAP = {
  id: 'Sandwraith Wastes',
  name: 'Sandwraith Wastes',
  // Kultivace cest při načtení (data/maps/index.js): stromy u cesty pryč, mezi cestou a loukou tráva.
  cultivatePaths: true,
  ground: [
    '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^:G^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^:G',
    '^....^^^^^^^^^^^^^^^^^^^^^^^^^^.....^^^^^....^^^^^^^^^^.........^^^^^^:::^^.....^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^:::',
    '^...................................................................s::::ss..................................s:::^',
    '^...................................................................::::::s.........................s........:::^^',
    '^..s................................................................:::::::ss.................s..............::s^^',
    '^..s..s............ss.s.....sss.sssRs.ss.....s.s............ss.ss:::::::::::::........s.................sss::::s^^',
    '^.s...ss..s.ss.s...s.s..ss..ss......s.........ss.....s.ss..s.ssss:::::sss::::::::.s.ss.ss.s..s.ss...s...s:::::ss^^',
    '^^s.s.s.s....s..s......sss.s.sssssss..s...ss..s...ss...s...s..ss:::::sssssss:::::..........s..........ss::::ssss^^',
    '^^ss.ss..........s...ssss.sssssssss..ss...ss.ss.s.sss.ss..sssss:::::sssssssssss::::sss..s...sss..ssssss::::sssss^^',
    '~~ssssss..sss.sssssssssss.ssssssssssss.ssssssss..sssssssssssssss:::ssssssssssssss:::sssss...s.sssss.ss::::ssssss^^',
    '~~~ssssss.sssssssssssRsssssssssssssss..sssssssssssssssss.sssssss::sssssssssssssss::::sssssssssssssssss:::sssssss^^',
    '~~~~ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss::ssssssssssssssss::::sssssssssssssss:::ssssssss^^',
    '~~~~sssssssssssssssssssssssssssssssssssssssssss..sssssssssssssss::sssssssssssssssss::::sssssssssssss::::ssssssss^^',
    '~~~~~sssssssssssssssssssssssssssssssssssssssRssssssssssssssssss:::ssssssssssssssssss:::ssssssssssss::::sssssssss^^',
    '~~~~~sssssssssssssssssssssssssssssssssssssssssRssssssssssssssss:::sssssssssssssssssss::sssssssssss::::ssssssssss^^',
    '~~~~~sssssssssssssssssssssssssssRsssssssssssssssssssssssssssssss::sssssssssssssssssss:::ssssssssss::::ssssssssss^^',
    '~~~~~sssssssssssssssssssssssssssssssssssssssssssssssssssssssssss::sssssssssssssssssss::::sssssssss::::ssssssssss^^',
    '~~~~~sssssssssssssssssssssssssssssssssssssssssssssssssssssssssss::ssssssssssssssssssss::::ssssssss:::sssssssssss^^',
    '~~~~~sssssssssssssssssssssssssssssssssssssssssssssssssssssssssss::sssssssssssssss~sssss:::ssssssss:::sssssssssss^^',
    '~~~~~~sssssssssssssssssssssssssssssssssssssssssssssssssssssssss:::ssssssssssssssssssssss::::sssss:::ssssssssssss^^',
    '~~~~~~sssssssssssssssssssssssssssssssssssssssssssssssssssssssss:::sssssssssssssssssssssss::::ssss:::ssssRsssssss^^',
    '~~~~~~sssssssssssssssssssssssssssssssssssssssssssssssssssssssss::sssssssssssssssssssssssss::ssss:::sssssssss#sss^^',
    '~~~~~sssssssssssssssssssssssssssssssssssssssssRsssssssssssssss:::sssssssssssssssssssssssss:ssss::::sssssssssssss^^',
    '~~~~~ssssssssssssssssssssssssssssssssssssssssssssssssssssssss::::ssssssssssssssssssssssssssssss:::ssssssssssssss^^',
    '~~~~~~ssssssssssssssssssssssssssssssRRRssssssssssssssssssssss:::ssssssssssssssssssssssssssssss:::sssssssssssssss^^',
    '~~~~~~sssssssssssssssssssssssssssssRssssssssssssssssssssssss:::ssssssssssssssssssssssss:::ss:::::sssssssssssssss^^',
    '~~~~~~ssssssssssssssssssssssssssssssRsRsssssssssss,,,,,,,sss:::sssssssssssssssssssssss::::::::::ssssssssssssssss^^',
    '~~~~~~ssssssssssssssssssssssssssssRsssssssssssssss,,,,,,,sss::sssssssssssssssssssssss:::::::::ssssssssssssssssss^^',
    '~~~~~~~sssssssssssssssssssssssssssssssssssssssssss,,~~,,,sss::ssssssssssssssssssssss:::::::sssssssssssssssssssss^^',
    '~~~~~~~ssssssssssssssssssssssssssssssssssssssssss,,~~~~,,sss::sssssssssssssssssssss::::sssssssssssssssssssssssss^^',
    '~~~~~~~ssssssssssssssssssssssssssssssssssssssssss,,~~~~,,:::::ssssssssssssssssssss::::ssssssssssssssssssssssssss^^',
    '~~~~~~~ssssssssssssssssssssssssssssssssssssssssss,,~~~~,,ssM:sssssssssssssssssssss::::ssssssssssssssssssssssssss^^',
    '~~~~~~~~sssssssssssssssssssssssssssssssssssssssss,,,,~,,,sss:sssssssssssssssssssss:::sssssssssssssssssssssssssss^^',
    '~~~~~~~~s,,,sssssssssssssssssssssssssssssssssssss,,,,,,,,ss:::sssssssssssssssssss:::ssssssssssssssssssssssssssss^^',
    '~~~~~~~~s,,,sssssssssssssssssssssssssssssssssssss,,,,,,,sss:::sssssssssssssssssss:::ssssssssssssssssssssssssssss^^',
    '~~~~~~~~s,,,ssssssssssssssssssssssssssssssssssssssssssssssss::ssssssssssssssssss:::sssssssssssssssssssssssssssss^^',
    '~~~~~~~~,,,,ssssssssssssssssssssssssssssssssssssssssssssssss::sssssssssssssssss:::ssssssssssssssssssssssssssssss^^',
    '~~~~~~~s,,,,sssssssssssssssssssssssssssssssssssssssssssss:ss::sssssssssssssssss:::ssssssssssssssssssssssssssssss^^',
    '~~~~~~~,,,,,sssssssssssssssssssssssssssssssssssssssssssss::::sssssssssssssssss:::ssssssssssssssssssssss,,,,,,sss^^',
    '~~~~~~~,,,,ssssssssssssssssssssssssssssssssssssssssssssss:::sssssssssssRssssss::sssssssssssssssssssss,,,,,,,,sss^^',
    '~~~~~~~,,,,ssssssssssssssssssssssssssssssssssssssssssss:::::sssssssssRsssssss:::sssssssssssssssssss,,,,,,,,,,sss^^',
    '~~~~~~~,,,ssssssssssssssssssssssssssssssssssssssssssss::::::sssssssssss:ssss::::sssssssssssssssssss,,,,,,,,,,,ss^^',
    '~~~~~~~,,,ssssssssssssss:::::::::sssssssssssssssssss:::ss:::ssssssssss:::::::::ssssssssssssssssssss,,,,,~,,,,,ss^^',
    '~~~~~~~,,,sss^^sssss:::::sssssss::::::::::::ss:::::::ssss:::sssssssss:::::::::sssssssssssssssssssss,,,,~~~,,,,ss^^',
    '~~~~~~~,,,ss^^^ssss::sssssssssssssss~sss:::::::ssssssssss::::::sssss:::::ssssssssssssssssssssssssss,,,,~~~~,,,ss^^',
    '~~~~~~~,,,s^^^ssss::sssssssssssssssssssssssssssssssssssss::::::::::::::ssssssssssssssssssssssssssss,,,,,,~~,,,ss^^',
    '~~~~~~~,,,s^^sCss::sssssRssssssssssssssssssssssssssssssss:::::::::::::sssssssssssssssssssssssssssss,,,,,,,,,,,ss^^',
    '~~~~~~~,,,,,::::::sssssssssssssssssssssssssssssssssssssss::sssssssssssssssssssssssssssssssssssssssss,,,,,,,,,,ss^^',
    '~~~~~~~,,,,,sssssssssRssRssssssssssssss~~ssssssssssssssss::sssssssssssssssssssssssssssssssssssssssssss,,,,,,,,ss^^',
    '~~~~~~~,,,,,,ssssssssssssssssssssssssssssssssssssssssssss::sssssssssssssssssssssssssssssssssssssssssss,,,,,,,,ss^^',
    '~~~~~~~,,,,,,ssssssssssssssssssssssssssssssssssssssssssss::sssssssssssssssssssssssssssssssssssssssssss,,,,,,,sss^^',
    '~~~~~~~,,,,,,sssssssssssRssssssssssssssssssssss#########s::ssss######sssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~,,,,,,ssssssssssssssssssssssssssssssssss#########s::sss#######sssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~,,,,,,ssssssssssssssssssssssssssssssssss#########s::sss#######sssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~,,,,,,ssssssssssssssssssssssssssssssssss#########s::sss#######sssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~,,,,,,ssssssssssssssssssssssssssssssssss#########s::sss#######sssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~,,,,,ssssssssssssssssssssssssssssssssss##########::sss#######sssssssssssssssssssssRsssssssssssssssssssss^^',
    '~~~~~~~~~,,,,ssssssssssssssssssssssssssssssssss######################sssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~sssssssssssssssssssssssssssssssssssss######################ssssssssssssss##sssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~sssssssssssssssssssRsssRssssssssssss######################sssssssssssssss#sssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~ssssssssssssRRsRssssssRssssssssssss######################sssssssssssssssssssssssssssssssssssssssssRs^^',
    '~~~~~~~~~~~~ssssssssssssRRssssssssRssssssssssss######################ssssssssssssssssssssssssssssssssssssssssssR^^',
    '~~~~~~~~~~~~sssssssssssssssssssssssssssssssssss######################sssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~ssssssssssssssssssssssssssssssssss######################sssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~sssssssssssRssssssssssssssssssssss######################sssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~sssssssssRsssRssssssssssssssssssss######################sssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~ssssssssssssssssssssssssssssssssss##########::ss########sssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~sssssssRssssssssssssssssssssssssss##########::ss########sssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~sssssssssssssssssssssssssssssssss##########::ss########sssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~sssssssssssssssssssssssssssssssss##########::ss########sssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~R~~~~~~~~sssssssssssssssssssssssssssssssss##########::ss########sssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~~ssssssssssssssssRRRsssssssssssssssssssssss::ssRssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~~ssssssssssssRRRRRgRsssssssssssssssssssssss::sssssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~~ssssssssssRRRgggggRRssssssssssssssssssssss::sssssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~~ssssssssssRgggggggggssssssssssssssssssssss::sssssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~R~~~~~~~~~~sssssssRgRRgggggggggssssssssssssssssssssss::ssssssssssssss#ssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~~ssssssRRggggggggggggssssssssssssssssssssss::sssssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~~ssssssRRggggggggggggssssssssssssssssssssss::sssssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~~sssssssRRRRRggggggggssssssssssssssssssssss::sssssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~~sssssssssssRRRRRRRRRsss#ssssssssssssssssss::sssssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~~sssssssssssssssRRsssssssssssssssssssssssss::sssssssssssssssssssssssssssRsssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~~ssssssssssssssssssssssssssssssssssssssssss::sssssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~~ssssssssssssssssssssssssssssssssssssssssss::sssssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~~ssssssssssssssssssssssssssssssssssssssssss::sssssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~~Rsssssssssssssssssssssssssssssssssssssssss::sssssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~~ssssssssssssssssssssssssssssssssssssssssss::sssssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~sssssssssssssssssssssssssssssssssssssss::::::sssssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~sssssssssssssssssssssssssssssssssssss:::sss::sssssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~sssssssssssssssssssssssssssssssssss:::sssss::sssssssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~ssssssssssssssssssssssssssssssssss::sssssss:::::::ssssssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~~Rssssssssssssssssssss:::::ssssss:::ssssssss::ssss::::sssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~ssssssssssssssssssss:::sss::::::::ssssssssss::sssssss::ssssssssssssssssssssssssssssssssssssssssssss^^',
    '~~~~~~~~~~~~~sssssssssssssssssss::ssssssss:::ssssssssssss::ssssssss:::sssssssssssssssssssssss,,,,,,,,,ssssssssss^^',
    '~~~~~~~~~~~~~ssssssssssssssssss::ssssssssssssssssssssssss::ss~sssssss::::ssssssssssssssssssss,,,,,,,,,,sssssssss^^',
    '~~~~~~~~~~~~ssssssssssssssssss::sssssssssssssssssssssssss::sssssssssssss:::ssssssssssssssssss,,,,,,,,,,,,sssssss^^',
    '~~~~~~~~~~~~sssRsssssssssssss::ssssssssssssssssssssssssss::sssssssssssssss::sssssssssssssssss,,,,,,,,,,,,sssssss^^',
    '~~~~~~~~~~~~sssssssssssssssss:sssssssssssssssssssssssssss::ssssssssssssssss::ssssssssssssssss,,,,,,,,,,,,,ssssss^^',
    '~~~~~~~~~~ssssssssssssssssss::sssssssssssssssssssssssssss::sssssssssssssssss:::ssssssssssssss,,,,,,,,,,,,,ssssss^^',
    '~~~~~~~~~ssssssssssssssssss::ssssssssssssssssssssssssssss::sssssssssssssssssss:::sssssssssss,,,,~~~~,,,,,,ssssss^^',
    '~~~~~~~~~s,,,,,ssssssssssss:sssssssssssssssssssssssssssss::sssssssssssssssssssss::::::::::ss,,,,~~~~,,,,,,ssssss^^',
    '~~~~~~~~~s,,,,,,,,sssssssss:sssssssssssssssssssssssssssss::ssssssssssssssssssssssssssssss:::,,,,~~~~,,,,,sssssss^^',
    '~~~~~~~~,,,,,,,,,,,,,ssssss:sssssssssssssssssssssssssssss::sssssssssssssssssssssssssssssssss,,,,~~~~,,,,ssssssss^^',
    '~~~~~~~~,,,,,,,,,,,,,,,,,,,,sssssssssssssssssssssssssssss::sssssssssssssssssssssssssssssssss,,,,,,,,,,,,ssssssss^^',
    '~~~~~~~~,,,,,,,,,,,,,,,,,,,,,ssssssssssssssssssssssssssss::sssssssssssssssssssssssssssssssss,,,,,,,,,,,,s^^sssss^^',
    '~~~~~~~~,,,,,,,,,,,,,,,,,,,,,ssssssssssssssssssssssssssss::ssssssssssssssssssssssssssssssssss,,,,,,,,,,s^^^sssss^^',
    '~~~~~~~~,,,,,,,,,,,,,,,,~~~,,ssssssssssssssssssssssssssss::sssssssssssssssssssssssssssssssssss,,,,,,,ss^^^ssssss^^',
    '~~~~~~~~,,,,,,,,,,,,,,,,~~~,,ssssssssssssssssssssssssssss::sssssssssssssssssssgRRssssssssssssss,,,sssss^^sCsssss^^',
    '~~~~~~~~,,,,,,,,,,,,,,,,~~~,,ssssssssssssssssssssssssssss::sssssssssssssssssRgggRssssssssssssssssssss~ssssssssss^^',
    '~~~~~~~~s,,,,,,,,,,,,,,,,,,,,ssssssssssssssssssssssssssss::ssssssssssssssssRggggRssssssssssssssssssss~~sssssssss^^',
    '~~~~~~~~s,,,,,,,,,,,,,,,,,,,,ssssssssssssssssssssssssssss::ssssssssssssssssRggggRRRsssssssssssssssssssssssssssss^^',
    '~~~~~~~~s,,,,,,,,,,,,,,,,,,,,ssssssssssssssssssssssssssss::sssssssssssssssRRggggggRsssssssssssssssssssssssssssss^^',
    '~~~~~~~~ss,,,,,,,,,,,,,,,,,,,ssssssssssssssssssssssssssss::sssssssssssssssRggggggggssssRssssssssssssssssssssssss^^',
    '~~~~~~~~ssssssssssssssss,,,ssssssssssssssssssssssssssssss::sssssssssssssssRggggggggRssssssssssssssssssssssssssss^^',
    '~~~~~~~ssssssssssssssssssssssssssssssssssssssssssssssssss::ssss.ss.sssssssRggggggggRssssssssssssssssssssssssssss^^',
    '~~~~~~~ssssssssssssssssssssssssssssssssssssssssssssssssss::ssss.s...ssssssRggggggggRssssssssssssssssssssssssssss^^',
    '~~~~~~sssssssssssssssssssssss.ss..ss..sss.ssssss..sssssss::sss......ssssssRRRggggggRsssssssssssssssssssssss..s.s^^',
    '~~~~~ssssss..sssss.ssssssss.ssssssssssss.sss......sssssss::sss...s..s..s.s.RRRRggsRssssssssssssssssssssssss.s..s^^',
    '~~~~~sssss....ss..s.ss...sssss...ss...ss...s....s.ssss.ss::s........s........sRRRRRs..s~s..sss...ssssssssss.s...^^',
    '~~~~sss..s.........................................s.....::......................s.........ss..s.......s.........^',
    '~^sss...........s.s......................................::s.........................................^...........^',
    '~^^^^.^^^^^^^^.^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^..^^^^^::^^^^^^^^^^^^^^^........^^^^..^^^^^^^..........^^^^^^^^^',
    '~^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^G^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^'
  ],
  spawn: { x: 69, y: 3 },
  exits: [
    { x: 72, y: 0, to: 'Verdant Forest' },
    { x: 113, y: 0, to: 'Stonehelm Range' },
    { x: 57, y: 121, to: 'Azure Coast' }
  ],
  // Zahloubené lomy: jen tato pole suti jsou dno lomu (q), ostatní suť je rovná (WorldScene.isQuarry).
  quarries: [

  ],
  areas: [

  ],
  buildings: [
    // Vesnice na dlažbě – generuje tools/region-villages.mjs (dveře podle nakreslených dveří ve spritu).
    { id: 'sandwraith_tavern', name: 'Karavanní hostinec', x: 48, y: 52, width: 4, height: 3, door: { x: 52, y: 54 }, sprite: { file: 'tavern', scale: 1.5, flipX: false, offsetX: -30, offsetY: 5 } },
    { id: 'sandwraith_stall', name: 'Stánek s ovocem z oázy', x: 63, y: 52, width: 3, height: 2, door: { x: 66, y: 53 }, sprite: { file: 'stall-fruit', scale: 1.3, flipX: false, offsetX: 13, offsetY: 7 } },
    { id: 'sandwraith_healer', name: 'Dům léčitelky z oázy', x: 48, y: 62, width: 3, height: 3, door: { x: 51, y: 63 }, sprite: { file: 'house-thatch', scale: 1.5, flipX: false, offsetX: 3, offsetY: -30 } },
    { id: 'sandwraith_smithy', name: 'Pouštní kovárna', x: 62, y: 58, width: 4, height: 4, door: { x: 64, y: 62 }, sprite: { file: 'smithy', scale: 1.4, flipX: true, offsetX: -32, offsetY: -13 } },
    { id: 'sandwraith_alchemist', name: 'Alchymistova karavana', x: 53, y: 66, width: 3, height: 3, door: { x: 56, y: 67 }, sprite: { file: 'alchemist', scale: 1.4, flipX: false, offsetX: -10, offsetY: -13 } },
    { id: 'sandwraith_house', name: 'Dům karavaníka', x: 63, y: 66, width: 3, height: 3, door: { x: 65, y: 69 }, sprite: { file: 'house-red', scale: 1.5, flipX: true, offsetX: 43, offsetY: 4 } }
  ],
  points: [],
  // Louky setkání podle plánu výskytu (src/data/regionEncounters.json), úroveň roste od vstupní brány.
  encounterZones: [
    { id: 'sandwraith-wastes_meadow_1', name: 'Severní oáza', x0: 49, y0: 26, x1: 56, y1: 34, level: [30, 32], species: ['sunshard_beetle', 'cockatrice'] },
    { id: 'sandwraith-wastes_meadow_2', name: 'Severovýchodní oáza', x0: 99, y0: 38, x1: 109, y1: 50, level: [32, 34], species: ['sunshard_beetle', 'cockatrice'] },
    { id: 'sandwraith-wastes_meadow_3', name: 'Západní oáza', x0: 7, y0: 33, x1: 12, y1: 57, level: [35, 37], species: ['cockatrice', 'basilisk', 'sunshard_beetle'] },
    { id: 'sandwraith-wastes_meadow_4', name: 'Jihovýchodní oáza', x0: 92, y0: 92, x1: 105, y1: 106, level: [36, 38], species: ['minotaur', 'basilisk'] },
    { id: 'sandwraith-wastes_meadow_5', name: 'Ztracená oáza', x0: 8, y0: 99, x1: 28, y1: 112, level: [38, 40], species: ['manticore', 'sphinx', 'roc', 'djinn', 'windscar_stalker'], rare: true }
  ],
  fishingSpots: [],
  miningSpots: [

  ],
  herbSpots: []
};
