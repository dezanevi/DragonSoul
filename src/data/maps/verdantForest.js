// Mapa regionu Verdant Forest: 114 × 122 polí (stejně jako Greenvale), logická mřížka.
// Ve hře se vykresluje izometricky (kamera z jihovýchodu, pole 128 × 64 px).
//
// Vygenerováno skriptem tools/verdant-forest.mjs z ručně nakreslené kostry
// (tools/verdant-forest-sketch.txt, editor map-editor.html?region=verdant). Neupravovat ručně –
// změny kostry dělat v editoru a skript spustit znovu.
//
// Znaky viz src/data/tiles.js (. tráva, , louka setkání, : cesta, # dlažba, = most, ~ voda,
// ^ útes, T strom, S smrk, R skála, g lom, D molo, C jeskyně, G brána).
// Horní okraj navazuje na spodní okraj Greenvale (stejné sloupce x, brána x 98).

// Skupina v lomu: skála na poli (x, y) a kolem ní 4 naleziště téhož druhu (S, J, Z, V).
const oreGroup = (deposit, x, y) => [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => ({ deposit, x: x + dx, y: y + dy }));

export const VERDANT_FOREST_MAP = {
  id: 'Verdant Forest',
  name: 'Verdant Forest',
  // Kultivace cest při načtení (data/maps/index.js): stromy u cesty pryč, mezi cestou a loukou tráva.
  cultivatePaths: true,
  // Jemné zatmavení celé oblasti (hustý les): tmavě zelený závoj přes svět (WorldScene).
  shade: { color: 0x06140a, alpha: 0.32 },
  ground: [
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^...GG...^^^^^^^^^^^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^^SSTSSSTSTRSSTTSTTSSSRTTSSRSSSST...##...SSSTTTTTT^^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^TSSSSSSSSSSSSTTSTSTTTTTTTTSSSSSS...###..STTTTTTTTT^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^TTSSSSSSSSSSSSSTTSTTTTTTTTSSSSSST...###..STTTSSTTTT^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^TTTTSSSSSSSTSSTSSSTSTTSTTTTSSSS.....####.TTTTSSSSSST^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^TTTTSTSSTSSSSTTTSSSSSSTTTSSS....#######..TTSRSSSSTSS^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^TTSTSTSSS....SSTSSSSSSSTTS....#########..TTTTTTSSSSSS^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^TTTTTTSSS.....STTSSSSSS....########...:,,,TTTTSSSSSSS^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^TTTTTTTTTR....SSTSSS.....########.....,:,,,TTTTSTSSSST^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^SS...TTTSSTSTTTTSS...#########,,,,,,,,,::,,,,TTSSSSTTS^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^SSS...TTSTTTTTTTT...#######...,,,,,,,,,,,:,,,,SSSSSSSTT^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^TSS...TTTTTTTTT...######....TT,,,,,,,,,,,:,,,,TSTTTTTRS^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^SST.TTTTTTTTTT..######...SSSSS,,,,,,,,,,,::,,,SSTTTSTSS^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^.SSS.TRSTTTSTT..#####...SSSTSSS,,,,,,,,,,,,:,,STTTTSTSSS^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~..SST.SSTSTTTT..####...SSSSSSTTT,,,,,,,,,,,,:,,STTTTTTTTS^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^,,,,S.SSSTTTST.#####.SSSSSSSSSTT,,,,,,,,,,,,:,,RSSTTSTTTS^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^,,,,,,,SSTSTST..###...TTTSSSTTTTT,,,,,,,,,,,,::,SSTTTTTTTT^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^,,,,,,,,,,SSSS..###..SSSSTRSTTTTTTTTT,,,,,,,,..:..STTTTTTTT^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^,,,,,,,,,,,,SR..####.SSSSSSTSTTSTTTTTTTTTSTTTTS.::.TTSTTTTST^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^,,,,,,,,,,,,,T.####..SSSTSSSTTTTTTTTTTSTTSTTTTT..:.SSTRTTTTT^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^.,,,,,,,,,,,,,S.###..TSSTSTSTTT...TTTTTTTTTTTTTSS.:.STTTTTTTT^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^..,,,,,,,,,,,,,,.##..SSSTSTTTTST...TTSTTTTTTTTTTTS.:..TST^^STR^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^^~...,,,,,,,,,,,,,,.##.STTTSTTTTRTTT..TTSTTSTTTTTTTTT.::...^^^TTT^',
    '~~~~~~~~~~~~~~~~~~~~~~~~~^^^^^^~~~~~~~~~~~~~^^^TS~..T,,,,,,,,,,,,,,.##.SSTTTTTTTTTSTTTSSSSSTSTTTTTTTT..::.^:^....^',
    '~~~~~~~~~~~~~~~~~~~~~~~~^^^,,,^^^^^~~~~~~^^^STTSS~..TS,,,,,,,,,,,,,.##.SRTTSTTTSTTTTTTSSSSTSTTSTSTRTTT..:::::C...^',
    '~~~~~~~~~~~~~~~~~~~~~~^^,,,,,,,,,,^^^^^^^SSTSTTTR~TTSS,,,,,,,,,,,,,,##.TSTSTTTTTTTTTTTTSSSSSTTSTTTTTTTT.:........^',
    '~~~~~~~~~~~~~~~~~~~^^^,,,,,,,,,,,,STTTTTSTSTTTTTT~STTTSS,,,,,,,,,,,,##..TTTSTSTTTTTTTTTTSSSSSTTTSTTTTT..:..R.....^',
    '~~~~~~~~~~~~~~~~~^^^TT,,,,,,,,,,,,TTTSTTTTSTTTTTT~~TTSSSSSSTTSS,,,,,###..TTTTTTSTTTTTTTSSTTTTTTTSSTTSS.::..S.....^',
    '~~~~~~~~~~~~~~^^^TTTTT,,,,,,,,,,,,TTTTTTTTRTTSTTTT~~SSSTSSSS......T.###..TTTTTSTTTTRTTTTTTTTTTTSSTTSSS.::..SSTSSS^',
    '~~~~~~~~~~~~~^^RTTTTTTS,,,,,,,,,,,TSTTTTTTTSTTTTTTT~~SSSSTSS.####...###..TTRSTTSTTTTTTTTTTRTTTSSSTSTST..::.STSSTS^',
    '~~~~~~~~~~~~^^TTTTTTTTT,,,,,,,,,,,TTTTTTTTTTTTTSTTTS~SSTSSSS.##########.TTTTTTTTTTTTTTTSTTTTTTTSSSSSTTS.:..TSSTST^',
    '~~~~~~~~~~~~.STTSTTRTTT,,,,,,,,,,,TTTTTTTTTRTSTTSSTT~SSTTSSS.##########.TTTSTTTTTTTTTTTTTTTTTTSTTSSSSS,,,,,,RSSST^',
    '~~~~~DDDD~~..TTTTTTTTTTTSTTTST.TSTSTTSTSTTTRTSTTTTTT~SSSRSSS.##########.SRTTTTSRSTTTTTSTTTTSTTSSSSSTSS,,,,,,,SSSS^',
    '~~~~~~~~DDD....TTTTTTTSSSTTSSS.SSRTTSTTTTTTTTTTTTTTT~~SRTSSS.##########.TTTRSTTTTTTTTTTSTTTTTTTTTSTTS,,,,,,,,SSSS^',
    '~~~~~~~~~..:::...STTTSSTTSSSSS.SRSTSSTTTSTTTTTSTTSTTT~~SSSTS.##########.STSTTTRTTSTSTSSTTTTTTTTTSSSRT,,,,,,,,,TTT^',
    '~~~~~~~.....::::..TTSSSSSSSSSS.STSSTSTTTTT..STTTTTSSSS~~TSSS.##########.SSSTTTTTSTSSSTTTTTTSTSTTTTTTT,,,,,,,,,TTS^',
    '~~~~~~^^..T....::.STSSSSSSSSSR.RSSSTTSTTTT.TTTTTTTSSTSS~SSSS.##########.SSSSTTTSTTSSSTTTTSTTTTTTTTSTT,,,,,,,,,TSS^',
    '~~~~~~^^..STST..:...SSSSSSTSSS.SSSSTTTTTTTTTTTSTSSTSSTS~~TSS.##########.STSSTTTTTTTS...............TT,,,,,,,,,....',
    '~~~~~~^...STSTT.:::..SSSSSSSST.SSSSSSSTTTTTTTTTSTTSTSSSS~SSS.##########..............#############...,,,,,,,,T....',
    '~~~~~~^...TTTTT...::..TRSSSTTT.TSSSSRTTSTTTTTSTTTTTTSSRS~~TS.########################################.,,,,,,TS....',
    '~~~~~~^SSTRTTTSST..::...TTTTTT.TTTSSSSSSSSSTTTSSTRTTTTSTT~~..##########################.........#######,,,,......G',
    '~~~~~^^SSTTTTTTTTT..:::..STTTT.TSSSTSSSSSSSSSTTTTTTTTTTTST~..##########.................STSTTTT....##############G',
    '~~~~~^SSTTSTSTTTTTT..:::...TTT.TTTSSSSSSTTSSTTTTTTTTTTTTTT~~........###.SSSS...TTSTTTTTTTTTTTTTSST...############G',
    '~~~~~^SSSTTTTTRTTTTS...:::...T.TSSSSRSSTSSSSSTTTTTTSTTTTTTT~~.......###.TSST...TTTTTSTTTTTTTTTTSSSST......:.......',
    '~~~~~^SSSSSTTTSTTTTTTT...:::...TTTSSTSSSSSSSTTSTTTTSTTTTTTTT~T....####..SSST...TTTRTTTTTTTTTTTSSTRSSTTTTTT:TTT....',
    '~~~~^^STTSSSSSTTTTTTTT,,,,.:::...TTTTSSSSSTSSRTTTTSTSTSTT...~~.::#####.TTTT.....TTTTTTTTTTTTTSSSSSSTTTSTTT.TTT....',
    '~~~~^TTTTSSSSSSTTTTTTT,,,,,..:::..RSTTTSSSSSSTTTTTTTT.....:::=:::###...TTTT.....TSSSSSTTSTTTTTSSSSSTTTTTTT:TTTTST^',
    '~~~~^TTTTSSSRSSTTSTT..,,,,,,,,.::...TTTSTSSSSSTTST....:::::::=:::##..TTSTT......TTSSSSSTTTTTTTTSSSTTTSTTTS::TTS...',
    '~~~~^^..TSSSTSSTTTTT..,,,,,,,,.::::................:::::::::..~.....TTTT.........SSSSSSTTTTTTSSSSSSTTTRTST.TTTT...',
    '~~~~^^...SSTSTSTRTTT..,,,,,,,,,.:::::::::::::::::::::::......T~~..TTTT...........SSSTSSRSTTSTRSSSTSTTTSTTT.TTT....',
    '~~~~~^^.TTSRSSSTTTTS..,,,,,,,,,,,::::::::::::::::::::::.TTTTTTS~..TTTTTT.........TSSSSTTTTTSTTSSSSSTTTTTTT.TTTT...',
    '~~~~~~^.TTTTSTTTTTTTT.,,,,,,,,,,,.................::::M.TTTTTTT~~.TTTTRT.TTT...TTTTTSTTSTTTTTTSTSSTTTTTTTT:TTS....',
    '~~~~~~~^TTTTTTTSTTTTTT,,,,,,,,,,,..SSTTTTTTTTTTTT.::::.TTTTTTTTT~TTTTTTT.TTTSSTTTTTSSTTTTTTSTSTTSSTTTTTTST.TST....',
    '~~~~~~~~^TTRTTTRTTTTTTST,,,,,ggggg.TSSSSTTRTTTST..:::..TSTSTTTST~~TTTSST.TSSTTTTRSTTTTTTTTTTTTTTTTTTTTTTT.........',
    '~~~~~~~~~^TSTTTSTTTTTTTTTTT..ggggg.SSTTTTTSTTTT..:::..TTTTTTTTTSTT~TTTTS.TTTTTTTTTTTSTTTSTTTTTTTTTSTTTTT..........',
    '~~~~~~~~~^TSTTTTTTSTTTSTRS..gggggg.TSSSTTTSTTTT.::::.STSTTTTTTTTTT~~STTT.TTTTTTTTTTTTTTTTSTTTTSTTTSSTST....:......',
    '~~~~~~~~~~^TTTTTTTTTTTTRTT.ggggggg.SSSSTTTTTTTT.:::..TTTTTTTTTTTTTS~~RS...STTSTSTTTTTTTTTTTSSSTSTTTTTT.....:......',
    '~~~~~~~~~~^TTTTRTTTTTTTTTT.ggggggg.SSSSSTSSSSS..::..TSTTTT...TTSTSTT~~~...TSTTSTTSSTTTTTSRSSRSSSSTSTS......:......',
    '~~~~~~~~~~^^TTTTTTTTTTTTSR.gggg....TSRTSTSTRS..:::.STTSTTT...TTTTSSTSS~~~~TTTTTTTTTTTTSSSRSTTTRSSSST..............',
    '~~~~~~~~~~~^^STTTTTTSTTTTT......TTSTTTTTSSTSS.::::.TSSTTTT...TTTSSSSSSSST~~~~TSTTSSSRSSTTSTTTSTRSSS...............',
    '~~~~~~~~~~~~^TTTTTTSTSTTTTRTTTTTTTTTTSSSSSSSS.:::..TTTTTTTT.TTTTSSSSSSTSSSSR~~T...SSSSTSSSTSRS..........~~~::~~...',
    '~~~~~~~~~~~~~^TTTTTTTTTTTTRTTTTTTSSTTTSSSSSTS.::..SSSTTRTTS.TTTSSSSSSSSSSSSSS~~.......SSSSS............~~..:..~~~~',
    '~~~~~~~~~~~~~~^TTTTTSTTTTTTSTTTTTTTTSSTSTSSS..::.SSSTSTTTTR.TSSTTTTSSSSSSSSSSS~.........T.............~~...:.....~',
    '~~~~~~~~~~~~~~~^RTSTTSTSSST..TTTTTTTTTTTTSTS.:::.TTSSSSSTTT.TSTSTSTTT...SSTSSS~~......................~...:.......',
    '~~~~~~~~~~~~~~~^TTTTTSSSRSTSTSSTTSTTTTTTSTTT.:::.SSSRTSSSTT.TTTTTTTSS...STSSSSS~~~................~~~~~...:.......',
    '~~~~~~~~~~~~~~~~^TTSSSSSSSSSTTTTTTTTTTTTTTT..::..SSSTSSSSTR.TSTTTTTTS^^.STTSS....~~~~~~~~~..~~~~~~~.......::......',
    '~~~~~~~~~~~~~~~~^TSTSSTSSSSSSTSTTTTTSTTTTTT.:::.TTTSTSSSSTS.........^^^.SSSST.............~~~..............:......',
    '~~~~~~~~~~~~~~~~^^SSSSSSRSTTRSTTTSRTTSTTTTT.:::.SSSSSSSTTT..:::::::^^^....RST..............................::.....',
    '~~~~~~~~~~~~~~~~~^TTTSTSTSTSTTTTTTS..TTTTTT.:::.SSTTTSSSS..::.....::::C...ST................................:.....',
    '~~~~~~~~~~~~~~~~~^TTTTSTTTSTTSTSTT,,,,,,,TT.:::.SSSSSSSST.::,,,,,,..::....S.................................::....',
    '~~~~~~~~~~~~~~~~~~^SSTTTTTSTTTTT,,,,,,,,,,T.::..TTTTSSTST.:.,,,,,,,,.:....S.................................::....',
    '~~~~~~~~~~~~~~~~~~^TRTTTTTTTTT.,,,,,,,,,,,,.::..TTTTSSSS..:.,,,,,,,,,:....S..................................:....',
    '~~~~~~~~~~~~~~~~~~^^^TTTTTTSTT.,,,,,,,,,,,,.:::...TTSSS..::,,,,,,,,,,::.STT..................................:....',
    '~~~~~~~~~~~~~~~~~~~~~^TTRSTTTT.,,,,,,,,,,,,.:::::..TS...::.,,,,,,,,,,.:.SSS..................................:....',
    '~~~~~~~~~~~~~~~~~~~~~~^^TTTTTTT,,,,,,,,,,,,.::..::....:::.,,,,,,,,,,,,:..SS.................................::....',
    '~~~~~~~~~~~~~~~~~~~~~~~^^TTTTTT,,,,,,,,,,,,.::...:::::::..,,,,,,,,,,,,::.SS.................................:.....',
    '~~~~~~~~~~~~~~~~~~~~~~~~~^TTTTTT,,,,,,,,,,,.::.T.........T,,,,,,,,,,,,.:....................................:.....',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~TSTTST,,,,,,S....::.STTTTTSSTSTSS,,,,,,,,,,.:::......::..........................:.....',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~TTTRTTTTTTSSS...::.TTSSTTSSSSSSTS,,,,,,,,S...::::::::::::::.....................:.....',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~^RTTSTTTTTSSTSS.::..TTTTTSSSRSTSSTS,,,,.TTSS..............::....................:.....',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~^TTTTTTTTTTTTSS.:::.TTTTSTSSTTSTTTTSS...TTS................:....................:.....',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~^TTSTTTTSTTSTST.:::.TSTTRTTTTTTTTTTSSTTT...................::...................:.....',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~^TTTTSTTTTTSSSR..::.T.TTTTTTTTTTTTTS........................:...................:.....',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~^..TTTTTTTTTTSTS.::....TTTTTTTTSTTTT........................::..................:.....',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~^..TTTSSTTTTSSST.::....TTTTSTTTTTTTT......TSSSTT.............::.................:.....',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~^..TSSTTSTRTTSTR.::....TTTTTSTTTTTTTTTTTTTTSSSTT..............::::..............:.....',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~..TTTTTTTTSTSSSS.::.RTTTTTTTTTRTTTTTTTTTTTTTSTTT.................:::::.........::.....',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~..STSTTTTTTTTTSSS.::.TRTTTTTSTTSTTTTTTTTTSTTTTTST.....................::........:......',
    '~~~~~~~~~~~~~~~~~~~~~~~^^^...TTTTTTTSTTTTTT..::.TSTTTTTTTTTTTTTTTSSTSTTTSTTT......................::......::......',
    '~~~~~~~~~~~~~~~~~~~~~^^^TSS.STSTTTTSSSTTT...:::..TTTTTTTSTTTTTTTTTSTTTTTTTTT.......................:::.::::.......',
    '~~~~~~~~~~~~~~~~~~~^^STSSSS.STTTTSSTSSST..::::::..TTTSTTTTTTTTT.STSTSSTTTTTTT^......................:.::..........',
    '~~~~~~~~~~~~~~~~~^^TSSSSSSS.SSTTTTSSSST..::...:::.TTSTTTTTTTTT...SSSSSTTRTSTTT........................,,,,........',
    '~~~~~~~~~~~~~^^^^TRTTSSSSSS.TTRTTTSSSST.::..T.:::..TTTTSTTRTTTT..TTSTTTTTTTTT........................,,,,,,,,,....',
    '~~~~~~~~~~^^^^TTTTSTTTSSSSS.TSTTSTTSSS..:...T..:::..TTTTTTTTTTRSTTTTSTSTTTTT........................,,,,,,,,,,,...',
    '~~~~~~~^^^TTTTTRTSTTTSTRSST.TTTTTTTSS..::...TT.::::...TTTTTRTTTTTTSTTTTTSSTT........................,,,,,,,,,,,...',
    '~~~~^^^TT,,,STTTTTTT.........STTTTT...::....ST..:::::..TTTTSTSTTTSTTTTTSSSST.......................,,,,,,,,,,,,...',
    '~^^^TT,,,,,,TRTTTSTT.ggggggg.TTTTT..:::.....SST..:::::..STSTSSTTTTTTSSRSSSST.......................,,,,,,,,,,,,...',
    '~^^S,,,,,,,,TTTSSSSS.ggggggg.ST....::.......TTTT...::::..STSSTTTTTTSSTTSSRTT.......................,,,,,,,,,,,,...',
    '~^^,,,,,,,,,.......S.ggggggg.T..::::........TTTTTT..::::...TTTTTTTTTTTSSSSSR.......................,,,,,,,,,,,,...',
    '~^T,,,,,,,::::::::...ggggggg...::...........TTSTTTT..:::::...TTTTTTTTTSSSTSST......................,,,,,,,,,,,,...',
    '~^T,,,,,,,,......::::ggggggg::::..T..TTTSTTSTTSSTTTT..::::::..TSTTTTTSTTSRTSSTTTTT.................,,,,,,,,,,,,...',
    '~^ST,,,,,,,,TTTT....::::::::::...TRTTTSSSSSSSSTTTSTTT...:::::..TTTTTSSSSSTSSSTTTTT.................,,,,,,,,,,,,...',
    '~^^SSS,,,,,,TTSTTSS............TTTTTTSTSTSSSSSTTTSTTTTT...::::...TSSSSSSTSSSSSTTTTT.................,,,,,,,,,,,...',
    '~^^^RTSS,,,,TTTTSTSSSTSSSSSTTTSTTTTTTTTSSSSSSSTTRTTTTTTTT..::::....TSSSSSSSSSSTTTTT..................,,,,,,,,,....',
    '~^^^^^^TTT.TTTTTSSSSSSSSSSTTTTTTTTTTTTTSSTSSSSTTTTTTTTT.....:::::..TSSSSSSSTSSSSTTS....................,,,,.......',
    '~~~~~~~^^.....TTTTSSSSTRTRTTTTRTTTTTTTSSSTSTSSTSTTTTTS.......:::::..TTSTTSSSSSTSTRTT..............................',
    '~~~~~~~~~........SSTT....TTSTTTTTTSTTTSSSSSTSSTTTTTTTT.........::::..TSSSTSSSSSTT.................................',
    '~~~~~~~~~........SSTT....TTTSTTTTT...ST...SSSTTTTTTTTT..........::::..SSSSSSSSSS..................................',
    '~~~~~~~~~~.........T.....TTTRTTTT.....S...SSSTTTTTTTTS...........::::..STSSSSSST..................................',
    '~~~~~~~~~~~...............................STTTTTTSTRTT............::::.SSSSSSSTS..................................',
    '~~~~~~~~~~~................................STTTTTTTTTSR............:::..SSSSSSSSRTST..............................',
    '~~~~~~~~~~~................................TSTTTTTTTSTS.............:::..SSSSSSSSTTTTTSTT.........................',
    '~~~~~~~~~~~................................TTTTTTTTTRSS...,,,,,,....::::.TSSSSSSSTTSTTSS..........................',
    '~~~~~~~~~~~................................TTTTSTTTTTTT..,,,,,,,,....:::..TSSTSSTTTSTST...........................',
    '~~~~~~~~~~~.................................TTTTTTSTSTTT,,,,,,,,,,.T..:::.TSSTTSSTTTTT............................',
    '~~~~~~~~~~~.................................TTTTTTSSTTTT,,,,,,,,,,TST.:::.TTSTSSSTTTTT............................',
    '~~~~~~~~~~~.................................TTTTTTTTTTT,,,,,,,,,,,TTT..::..SSTTTSTTTTT............................',
    '~~~~~~~~~~..................................STTTTSTSTTT,,,,,,,,,,,TTTT.:::.SSSSSSSST..............................',
    '~~~~~~~~~...................................TTTTTTTTTTT,,,,,,,,,,,,TT..:::...SSTTTSS..............................',
    '~~~~~~~~.....................................TTTSTTSTTT,,,,,,,,,,,,TT...::...STTTSTS..............................',
    '.............................................TTTSTTSTTT,,,,,,,,,,,,TT...::...SSSSSSTSSSRTTSSSSS...................',
    '.............................................^^^^^^^^^^^^^^^^^^^^^^^^...GG...^^^^^^^^^^^^^^^^^^,,,,,,,,,,,,,,,...~'
  ],
  spawn: { x: 98, y: 3 },
  exits: [
    { x: 98, y: 0, to: 'Greenvale' },
    { x: 99, y: 0, to: 'Greenvale' },
    { x: 113, y: 40, to: 'Stonehelm Range' },
    { x: 113, y: 41, to: 'Stonehelm Range' },
    { x: 113, y: 42, to: 'Stonehelm Range' },
    { x: 72, y: 121, to: 'Sandwraith Wastes' },
    { x: 73, y: 121, to: 'Sandwraith Wastes' }
  ],
  // Pojmenovaná místa (HUD „Verdant Forest – název“).
  areas: [
    { name: 'Severní lom', x0: 26, y0: 52, x1: 34, y1: 59 },
    { name: 'Jižní lom', x0: 20, y0: 95, x1: 28, y1: 101 },
    { name: 'Jeskynní úkryt', x0: 106, y0: 21, x1: 111, y1: 26 }
  ],
  buildings: [],
  // Skály žil v lomech: ['oreRock', x, y, naleziště] – kolem každé 4 naleziště téhož druhu.
  decor: [
    ['oreRock', 32, 56, 'N33'],
    ['oreRock', 28, 56, 'N27'],
    ['oreRock', 26, 98, 'N16'],
    ['oreRock', 22, 98, 'N04'],
    // Uhlí a železo (na ocel) ve všech lomech.
    ['oreRock', 30, 58, 'N02'],
    ['oreRock', 24, 96, 'N33'],
    ['oreRock', 24, 100, 'N02']
  ],
  points: [],
  // Louky setkání úr. 17–25: úroveň roste se vzdáleností od brány z Greenvale.
  encounterZones: [
    { id: 'verdant_gate_meadow', name: 'Louka u brány', x0: 88, y0: 7, x1: 103, y1: 17, level: [17, 19], species: ['forest_sprite', 'giant_spider', 'sporeback_toad'] },
    { id: 'verdant_east_clearing', name: 'Východní mýtina', x0: 101, y0: 31, x1: 109, y1: 40, level: [18, 20], species: ['forest_sprite', 'giant_spider', 'sporeback_toad'] },
    { id: 'verdant_lake_meadow', name: 'Louka u Lesního jezera', x0: 53, y0: 15, x1: 67, y1: 27, level: [19, 21], species: ['briarbound_wisp', 'mossveil_lynx', 'galecrest_lynx', 'sporeback_toad'] },
    { id: 'verdant_cave_meadow', name: 'Louka pod jeskyní', x0: 58, y0: 69, x1: 69, y1: 79, level: [20, 22], species: ['briarbound_wisp', 'mossveil_lynx', 'galecrest_lynx', 'sporeback_toad'] },
    { id: 'verdant_west_glade', name: 'Západní paseka', x0: 22, y0: 45, x1: 32, y1: 53, level: [21, 23], species: ['dryad', 'barkplate_pangolin', 'mossveil_lynx', 'galecrest_lynx'] },
    { id: 'verdant_bay_meadow', name: 'Louka u zátoky', x0: 22, y0: 24, x1: 33, y1: 31, level: [21, 23], species: ['dryad', 'barkplate_pangolin', 'mossveil_lynx', 'galecrest_lynx'] },
    { id: 'verdant_fern_meadow', name: 'Kapradinová louka', x0: 31, y0: 69, x1: 42, y1: 77, level: [21, 23], species: ['dryad', 'barkplate_pangolin', 'mossveil_lynx', 'galecrest_lynx'] },
    // Nová louka z úprav v editoru (2. 12.) na zasypaném jihovýchodním pobřeží.
    { id: 'verdant_southeast_meadow', name: 'Jihovýchodní louka', x0: 99, y0: 91, x1: 110, y1: 104, level: [22, 24], species: ['dryad', 'barkplate_pangolin', 'mossveil_lynx', 'galecrest_lynx'] },
    { id: 'verdant_south_plain', name: 'Jižní pláň', x0: 55, y0: 112, x1: 66, y1: 120, level: [22, 24], species: ['dryad', 'barkplate_pangolin', 'mossveil_lynx', 'galecrest_lynx'] },
    { id: 'verdant_forgotten_meadow', name: 'Zapomenutá louka', x0: 3, y0: 95, x1: 11, y1: 103, level: [23, 25], species: ['thornroot_stag', 'pollen_oracle', 'treant', 'dryad', 'barkplate_pangolin'], rare: true }
  ],
  // Rybolov úr. 10–25: Lesní řeka (10), Horské jezero (20), Ledové jezero (25).
  fishingSpots: [
    { location: 'verdant_river', x: 72, y: 57 },
    { location: 'verdant_river', x: 64, y: 50 },
    { location: 'verdant_river', x: 50, y: 23 },
    { location: 'verdant_river', x: 59, y: 41 },
    { location: 'stonehelm_lake', x: 106, y: 59 }, // přesunuto k nové řece (úpravy z editoru 2. 12.)
    { location: 'stonehelm_lake', x: 56, y: 14 },
    { location: 'frost_lake', x: 27, y: 87 },
    { location: 'frost_lake', x: 10, y: 106 }
  ],
  // Těžba: bližší lom Uhelná sloj (1) a Krystalová puklina (10), vzdálenější Ametystová
  // dutina (18) a Stříbrná žíla (20).
  miningSpots: [
    ...oreGroup('N33', 32, 56),
    ...oreGroup('N27', 28, 56),
    ...oreGroup('N16', 26, 98),
    ...oreGroup('N04', 22, 98),
    // Uhlí a železo (na ocel) ve všech lomech: Severní lom železo, Jižní lom uhlí i železo.
    ...oreGroup('N02', 30, 58),
    ...oreGroup('N33', 24, 96),
    ...oreGroup('N02', 24, 100)
  ],
  // Byliny: Lesní cesta (8), Hluboký les (8), Hustý bylinný porost (10), Štíty (16), Slunná louka (22).
  herbSpots: [
    { site: 'H08', x: 105, y: 26 },
    { site: 'H08', x: 97, y: 7 },
    { site: 'H09', x: 62, y: 10 },
    { site: 'H09', x: 59, y: 58 },
    { site: 'SH1', x: 61, y: 71 },
    { site: 'H12', x: 70, y: 64 },
    { site: 'H12', x: 8, y: 38 },
    { site: 'H10', x: 66, y: 79 },
    { site: 'H10', x: 31, y: 72 },
    // Doplněné rostliny: Kapradinový úvoz (12), Včelí paseka (14), Mechová rokle (19).
    { site: 'H20', x: 42, y: 98 },
    { site: 'H20', x: 79, y: 49 },
    { site: 'H21', x: 61, y: 22 },
    { site: 'H21', x: 26, y: 27 },
    { site: 'H22', x: 76, y: 79 },
    { site: 'H22', x: 89, y: 15 }
  ],
  // Jeskyně s jednorázovým nálezem (WorldScene – exploreCave): text a předměty do okna kořisti.
  caveFinds: [
    { id: 'verdant_hideout', x: 109, y: 24, title: 'Jeskynní úkryt',
      lines: ['Prozkoumal jsi jeskyni, zdá se, že sloužila jako úkryt.', 'Našel jsi Loveckou brašnu a grilovanou sardinku.'],
      items: [{ id: 'cr_d05', qty: 1 }, { id: 'meal_V027', qty: 1 }],
      empty: 'Úkryt už jsi prohledal, nic dalšího tu není.' }
  ]
};
