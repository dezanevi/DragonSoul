// Mapa regionu Verdant Forest: 114 × 122 polí (stejně jako Greenvale), logická mřížka.
// Ve hře se vykresluje izometricky (kamera z jihovýchodu, pole 128 × 64 px).
//
// Vygenerováno skriptem tools/verdant-forest.mjs z ručně nakreslené kostry
// (tools/verdant-forest-sketch.txt, editor map-editor.html?region=verdant). Neupravovat ručně –
// změny kostry dělat v editoru a skript spustit znovu.
// Pak: úpravy z editoru map (tools/verdant-forest-game-edits.json) a budovy s lesem
// (tools/verdant-buildings.mjs, 3. 12.) – po novém vygenerování obojí použít znovu.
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
    '~~~~~~~~~~~~~~^^^.TTTT,,,,,,,,,,,,TTTTTTTTRTTSTTTT~~SSSTSSSS......T.###..TTTTTSTTTTRTTTTTTTTTTTSSTTSSS.::..SSTSSS^',
    '~~~~~~~~~~~~~^^...TTTTS,,,,,,,,,,,TSTTTTTTTSTTTTTTT~~SSSSTSS.####...###..TTRSTTSTTTTTTTTTTRTTTSSSTSTST..::.STSSTS^',
    '~~~~~~~~~~~~^^....TTTTT,,,,,,,,,,,TTTTTTTTTTTTTSTTTS~SSTSSSS.##########.TTTTTTTTTTTTTTTSTTTTTTTSSSSSTTS.:..TSSTST^',
    '~~~~~~~~~~~~......TRTTT,,,,,,,,,,,TTTTTTTTTRTSTTSSTT~SSTTSSS.##########.TTTSTTTTTTTTTTTTTTTTTTSTTSSSSS,,,,,,RSSST^',
    '~~~~~DDDD~~.......TTTTTTSTTTST.TSTSTTSTSTTTRTSTTTTTT~SSSRSSS.##########.SRTTTTSRSTTTTTSTTTTSTTSSSSSTSS,,,,,,,SSSS^',
    '~~~~~~~~DDD.......TTTTSSSTTSSS.SSRTTSTTTTTTTTTTTTTTT~~SRTSSS.##########.TTTRSTTTTTTTTTTSTTTTTTTTTSTTS,,,,,,,,SSSS^',
    '~~~~~~~~~..:::....TTTSSTTSSSSS.SRSTSSTTTSTTTTTSTTSTTT~~SSSTS.##########.STSTTTRTTSTSTSSTTTTTTTTTSSSRT,,,,,,,,,TTT^',
    '~~~~~~~.....::::..TTSSSSSSSSSS.STSSTSTTTTT..STTTTTSSSS~~TSSS.##########...STTTTTSTSSSTTTTTTSTSTTTTTTT,,,,,,,,,TTS^',
    '~~~~~~^^.......::.STSSSSSSSSSR.RSSSTTSTTTT.TTTTTTTSSTSS~SSSS.##########...SSTTTSTTSSSTTTTSTTTTTTTTSTT,,,,,,,,,TSS^',
    '~~~~~~^^..STST..:...SSSSSSTSSS.SSSSTTTTTTTTTTTSTSSTSSTS~~TSS.##########...SSTTTTTTTS...............TT,,,,,,,,,....',
    '~~~~~~^...STSTT.:::..SSSSSSSST.SSSSSSSTTTTTTTTTSTTSTSSSS~SSS.##########..............#############...,,,,,,,,T....',
    '~~~~~~^...TTTTT...::..TRSSSTTT.TSSSSRTTSTTTTTSTTTTTTSSRS~~TS.########################################.,,,,,,TS....',
    '~~~~~~^SSTRTTTSST..::...TTTTTT.TTTSSSSSSSSSTTTSSTRTTTTSTT~~..##########################.........#######,,,,......G',
    '~~~~~^^SSTTTTTTTTT..:::..STTTT.TSSSTSSSSSSSSSTTTTTTTTTTTST~..##########.................STSTTTT....##############G',
    '~~~~~^SSTTSTSTTTTTT..:::...TTT.TTTSSSSSSTTSSTTTTTTTTTTTTTT~~........###.SSSS...TTSTTTTTTTTTTTTTSST...############G',
    '~~~~~^SSSTTTTTRTTTTS...:::...T.TSSSSRSSTSSSSSTTTTTTSTTTTTTT~~.......###.TSST...TTTTTSTTTTTTTTTTSSSST......:.......',
    '~~~~~^SSSSSTTTSTTTTTTT...:::...TTTSSTSSSSSSSTTSTTTTSTTTTTTTT~T....####..SSST...TTTRTTTTTTTTTTTSSTRSSTTTTTT:TTT....',
    '~~~~^^STTSSSSSTTTTTTTT,,,,.:::...TTTTSSSSSTSSRTTTTSTSTSTT...~~.::#####.TTTT.....TTTTTTTTTTTTTSSSSSSTTTSTTT.TTT....',
    '~~~~^TTTTSSSSSSTTTTTTT,,,,,..:::..RSTTTSSSSSSTTTTTTTT.....:::=:::###...TTTT.....TSSSSSTTSTTTTTSSSSSTTTTTTT:TTTTST^',
    '~~~~^TTTTSSSRSSTTSTT..,,,,,,,,.::...TTTSTSSSSSTTST....:::::::=:::##..TTSTT......TTSSSSSTTTTTTTTSSSTTTSTTTS::TTS.T.',
    '~~~~^^..TSSSTSSTTTTT..,,,,,,,,.::::................:::::::::..~.....TTTT.........SSSSSSTTTTTTSSSSSSTTTRTST.TTTT...',
    '~~~~^^...SSTSTSTRTTT..,,,,,,,,,.:::::::::::::::::::::::......T~~..TTTT...........SSSTSSRSTTSTRSSSTSTTTSTTT.TTT....',
    '~~~~~^^.TTSRSSSTTTTS..,,,,,,,,,,,::::::::::::::::::::::.TTTTTTS~..TTTTTT.........TSSSSTTTTTSTTSSSSSTTTTTTT.TTTT...',
    '~~~~~~^.TTTTSTTTTTTTT.,,,,,,,,,,,.................::::M.TTTTTTT~~.TTTTRT.TTT...TTTTTSTTSTTTTTTSTSSTTTTTTTT:TTSTT..',
    '~~~~~~~^TTTTTTTSTTTTTT,,,,,,,,,,,..SSTTTTTTTTTTTT.::::.TTTTTTTTT~TTTTTTT.TTTSSTTTTTSSTTTTTTSTSTTSSTTTTTTST.TSTTTT.',
    '~~~~~~~~^TTRTTTRTTTTTTST,,,,,ggggg.TSSSSTTRTTTST..:::..TSTSTTTST~~TTTSST.TSSTTTTRSTTTTTTTTTTTTTTTTTTTTTTT...TTTTT.',
    '~~~~~~~~~^TSTTTSTTTTTTTTTTT..ggggg.SSTTTTTSTTTT..:::..TTTTTTTTTSTT~TTTTS.TTTTTTTTTTTSTTTSTTTTTTTTTSTTTTT.....TTTT.',
    '~~~~~~~~~^TSTTTTTTSTTTSTRS..gggggg.TSSSTTTSTTTT.::::.STSTTTTTTTTTT~~STTT.TTTTTTTTTTTTTTTTSTTTTSTTTSSTST....:..TTT.',
    '~~~~~~~~~~^TTTTTTTTTTTTRTT.ggggggg.SSSSTTTTTTTT.:::..TTTTTTTTTTTTTS~~RS...STTSTSTTTTTTTTTTTSSSTSTTTTTT.....:.T.TT.',
    '~~~~~~~~~~^TTTTRTTTTTTTTTT.ggggggg.SSSSSTSSSSS..::..TSTTTT...TTSTSTT~~~...TSTTSTTSSTTTTTSRSSRSSSSTSTS......:.TTTT.',
    '~~~~~~~~~~^^TTTTTTTTTTTTSR.gggg....TSRTSTSTRS..:::.STTSTTT...TTTTSSTSS~~~~TTTTTTTTTTTTSSSRSTTTRSSSSTS........TTTT.',
    '~~~~~~~~~~~^^STTTTTTSTTTTT......TTSTTTTTSSTSS.::::.TSSTTTT...TTTSSSSSSSST~~~~TSTTSSSRSSTTSTTTSTRSSSSS.........TTS.',
    '~~~~~~~~~~~~^TTTTTTSTSTTTTRTTTTTTTTTTSSSSSSSS.:::..TTTTTTTT.TTTTSSSSSSTSSSSR~~TSSSSSSSTSSSTSRSSSSSSS.SS.~~~::~~SS.',
    '~~~~~~~~~~~~~^TTTTTTTTTTTTRTTTTTTSSTTTSSSSSTS.::..SSSTTRTTS.TTTSSSSSSSSSSSSSS~~SSSSS.SSSSSSSSSSSSSSSS..~~..:..~~~~',
    '~~~~~~~~~~~~~~^TTTTTSTTTTTTSTTTTTTTTSSTSTSSS..::.SSSTSTTTTR.TSSTTTTSSSSSSSSSSS~SSS......TTT.T.SSSSSS..~~...:.TS.S~',
    '~~~~~~~~~~~~~~~^RTSTTSTSSST..TTTTTTTTTTTTSTS.:::.TTSSSSSTTT.TSTSTSTTT...SSTSSS~~S........TTTTTTTSS..S.~...:..T.SS.',
    '~~~~~~~~~~~~~~~^TTTTTSSSRSTSTSSTTSTTTTTTSTTT.:::.SSSRTSSSTT.TTTTTTTSS...STSSSSS~~~.......TTTTTTTTS~~~~~...:..TSSS.',
    '~~~~~~~~~~~~~~~~^TTSSSSSSSSSTTTTTTTTTTTTTTT..::..SSSTSSSSTR.TSTTTTTTS^^.STTSSSSSS~~~~~~~~~TT~~~~~~~S.T....::..TSS.',
    '~~~~~~~~~~~~~~~~^TSTSSTSSSSSSTSTTTTTSTTTTTT.:::.TTTSTSSSSTS.........^^^.SSSST.SSSSSSSSST.T~~~TTTTTT.T......:..TTT.',
    '~~~~~~~~~~~~~~~~^^SSSSSSRSTTRSTTTSRTTSTTTTT.:::.SSSSSSSTTT..:::::::^^^....RSTSSSSSSSSSSTT.TTTTTTTTTT.T.....::.TTT.',
    '~~~~~~~~~~~~~~~~~^TTTSTSTSTSTTTTTTS..TTTTTT.:::.SSTTTSSSS..::.....::::C...ST...SSSSSSS.TTTTTTT.TTTT.TTT.....:..TT.',
    '~~~~~~~~~~~~~~~~~^TTTTSTTTSTTSTSTT,,,,,,,TT.:::.SSSSSSSST.::,,,,,,..::....S....SSSSSSST.TT..TTTTTTTT.TT.T...::.TT.',
    '~~~~~~~~~~~~~~~~~~^SSTTTTTSTTTTT,,,,,,,,,,T.::..TTTTSSTST.:.,,,,,,,,.:....S....SSS.SS.T...T..T.TTT.TTT.TT.T.::.TT.',
    '~~~~~~~~~~~~~~~~~~^TRTTTTTTTTT.,,,,,,,,,,,,.::..TTTTSSSS..:.,,,,,,,,,:....S....SS.SSS...TT..T...TTT.TTTT..T..:.TT.',
    '~~~~~~~~~~~~~~~~~~^^^TTTTTTSTT.,,,,,,,,,,,,.:::...TTSSS..::,,,,,,,,,,::.STT....SSSSSSTT.....TT.TTTTTTT.....T.:.TT.',
    '~~~~~~~~~~~~~~~~~~~~~^TTRSTTTT.,,,,,,,,,,,,.:::::..TS...::.,,,,,,,,,,.:.SSS....SSSSSSTT..TT..TT.T.TTTTTTT....:.T..',
    '~~~~~~~~~~~~~~~~~~~~~~^^TTTTTTT,,,,,,,,,,,,.::..::....:::.,,,,,,,,,,,,:..SS....SSSS.T......TTT.T.TTTTT....T.::.TT.',
    '~~~~~~~~~~~~~~~~~~~~~~~^^TTTTTT,,,,,,,,,,,,.::...:::::::..,,,,,,,,,,,,::.SS....TTS.TTT.....TTTT..TT.TTT.T...:..TT.',
    '~~~~~~~~~~~~~~~~~~~~~~~~~^TTTTTT,,,,,,,,,,,.::.T.........T,,,,,,,,,,,,.:......T....TTT.T...T..TTTTSST.......:.TTT.',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~TSTTST,,,,,,S....::.STTTTTSSTSTSS,,,,,,,,,,.:::......::......T...TTTSSS.SSSTT....:.TTT.',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~TTTRTTTTTTSSS...::.TTSSTTSSSSSSTS,,,,,,,,S...::::::::::::::..T.TSSS.SSSS..SS..T.:.TTT.',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~^RTTSTTTTTSSTSS.::..TTTTTSSSRSTSSTS,,,,.TTSS..............::..SSS.SSSSSS..SSS.T.:.TT..',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~^TTTTTTTTTTTTSS.:::.TTTTSTSSTTSTTTTSS...TTSTT......T.TTTT..:...SS.SSS..SSSSSSSS.:.TTT.',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~^TTSTTTTSTTSTST.:::.TSTTRTTTTTTTTTTSSTTT.T.TTT.....TTT.TTT.::.SSSSSS.SS.SSS.SSS.:..TT.',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~^TTTTSTTTTTSSSR..::.T.TTTTTTTTTTTTTSTTTTTT.TTTTT.TTTTTTTTT..:..SSSSSSSSSSSSSSSS.:.TTT.',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~^..TTTTTTTTTTSTS.::....TTTTTTTTSTTTTTTT.TTTTTTTTTTTT.TTTTTT.::..SS.SSSSSSSSSSSS.:.TTT.',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~^..TTTSSTTTTSSST.::....TTTTSTTTTTTTTTTT.TTTSSSTT.T.TTTT.TT...::....SSSSSSSSSSSS.:.TT..',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~^..TSSTTSTRTTSTR.::....TTTTTSTTTTTTTTTTTTTTSSSTT..TTTTTTT.TT..::::.....SS....S..:..TT.',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~..TTTTTTTTSTSSSS.::.RTTTTTTTTTRTTTTTTTTTTTTTSTTT...TTTT.TTTT.....:::::..T.SS.S.::.STT.',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~..STSTTTTTTTTTSSS.::.TRTTTTTSTTSTTTTTTTTTSTTTTTST...TTTTTTTTTTT.......::..TTTT..:..SS..',
    '~~~~~~~~~~~~~~~~~~~~~~~^^^...TTTTTTTSTTTTTT..::.TSTTTTTTTTTTTTTTTSSTSTTTSTTT...TTTTTTTTTTTTT.T.T..::......::..SSS.',
    '~~~~~~~~~~~~~~~~~~~~~^^^TSS.STSTTTTSSSTTT...:::..TTTTTTTSTTTTTTTTTSTTTTTTTTT...T.TTTTTTTTTTT.T.....:::.::::...SSS.',
    '~~~~~~~~~~~~~~~~~~~^^STSSSS.STTTTSSTSSST..::::::..TTTSTTTTTTTTT.STSTSSTTTTTTT^..TT.TTTTT.TT.TTTT....:.::....SSSS..',
    '~~~~~~~~~~~~~~~~~^^TSSSSSSS.SSTTTTSSSST..::...:::.TTSTTTTTTTTT...SSSSSTTRTSTTT..TTT.TTT..TTTTTT.T.....,,,,.TTSSSS.',
    '~~~~~~~~~~~~~^^^^TRTTSSSSSS.TTRTTTSSSST.::..T.:::..TTTTSTTRTTTT..TTSTTTTTTTTT.T.SSTTTTTTTT.TTTTTT....,,,,,,,,,TTT.',
    '~~~~~~~~~~^^^^TTTTSTTTSSSSS.TSTTSTTSSS..:...T..:::..TTTTTTTTTTRSTTTTSTSTTTTTT.TSSSST.TTT.T.TTTTT....,,,,,,,,,,,TT.',
    '~~~~~~~^^^TTTTTRTSTTTSTRSST.TTTTTTTSS..::...TT.::::...TTTTTRTTTTTTSTTTTTSSTT.TT.SSSSTTTT.TTTTTTT....,,,,,,,,,,,.T.',
    '~~~~^^^TT,,,STTTTTTT.........STTTTT...::....ST..:::::..TTTTSTSTTTSTTTTTSSSSTTT.SSSS.STTTTTT.T.TTT..,,,,,,,,,,,,TT.',
    '~^^^TT,^^,,,TRTTTSTT.ggggggg.TTTTT..:::.....SST..:::::..STSTSSTTTTTTSSRSSSST.TS.SSSS.ST...TTTTTT...,,,,,,,,,,,,TT.',
    '~^^S,,^^^,,,TTTSSSSS.ggggggg.ST....::.......TTTT...::::..STSSTTTTTTSSTTSSRTTTTSSSSSSS.STTTT.TTTTT..,,,,,,,,,,,,.T.',
    '~^^,,^^^,,,,.......S.ggggggg.T..::::........TTTTTT..::::...TTTTTTTTTTTSSSSSRTTSSSS.SSSSSTTTT.TTT...,,,,,,,,,,,,.T.',
    '~^T,,^^,C,::::::::...ggggggg...::...........TTSTTTT..:::::...TTTTTTTTTSSSTSSTSSSS.S.SSSSST.TTTS....,,,,,,,,,,,,TT.',
    '~^T,^^,,,,,......::::ggggggg::::..T..TTTSTTSTTSSTTTT..::::::..TSTTTTTSTTSRTSSTTTTTSS..SSSST.TSSS...,,,,,,,,,,,,TT.',
    '~^ST,,,,,,,,TTTT....::::::::::...TRTTTSSSSSSSSTTTSTTT...:::::..TTTTTSSSSSTSSSTTTTT.SSS.SSS.SSSSS...,,,,,,,,,,,,TT.',
    '~^^SSS,,,,,,TTSTTSS............TTTTTTSTSTSSSSSTTTSTTTTT...::::...TSSSSSSTSSSSSTTTTTSSSS.SSSSSSSS....,,,,,,,,,,,TT.',
    '~^^^RTSS,,,,TTTTSTSSSTSSSSSTTTSTTTTTTTTSSSSSSSTTRTTTTTTTT..::::....TSSSSSSSSSSTTTTTS.SSSS.SSSSSS.....,,,,,,,,,TTT.',
    '~^^^^^^TTT.TTTTTSSSSSSSSSSTTTTTTTTTTTTTSSTSSSSTTTTTTTTT.....:::::..TSSSSSSSTSSSSTTS..SSSSSS.S.SS.......,,,,.TTTTT.',
    '~~~~~~~^^.....TTTTSSSSTRTRTTTTRTTTTTTTSSSTSTSSTSTTTTTS.......:::::..TTSTTSSSSSTSTRTT..S.SSSSSS.S...........TT.TTT.',
    '~~~~~~~~~........SSTTTSSSTTSTTTTTTSTTTSSSSSTSSTTTTTTTT.........::::..TSSSTSSSSSTTT.T..SSSSSSSSSS...........TTTTTT.',
    '~~~~~~~~~....TT.TSSTT.TSSTTTSTTTTT.S.STSSSSSSTTTTTTTTT..........::::..SSSSSSSSSSTTT...SS.S.SSSSS...T.T.T.T.TTTTTT.',
    '~~~~~~~~~~.....T.T.TTTTTSTTTRTTTTSSSSSSSSSSSSTTTTTTTTS...........::::..STSSSSSSTTT.TTTSSSSSS.SS.STT.T.T..TT.TTTTT.',
    '~~~~~~~~~~~.....TTTTT.TTSSSSSSSSS..SSSSSS.STTTTTTSTRTT............::::.SSSSSSSTSTTTTTTTSSSSSSS.STTTT.TTTTT...TTTT.',
    '~~~~~~~~~~~......TTTTTTTSSSS...SSSSSSSSSSS.STTTTTTTTTSR............:::..SSSSSSSSRTSTTTTTSSSSSSSTTTTTTT.TTTTTTTT...',
    '~~~~~~~~~~~......T..T..TSS......S.SSSSSSSTTTSTTTTTTTSTS.............:::..SSSSSSSSTTTTTSTTSSSSTTTTTTTTT.T.TTTT.....',
    '~~~~~~~~~~~......TTTTTTTSSS.......SSSSSSSTTTTTTTTTTTRSS...,,,,,,....::::.TSSSSSSSTTSTTSSTT.TTTT..TTTTTTTT.TTTT.T..',
    '~~~~~~~~~~~......TTTTTTTSS......SSS.SSSSSTTTTTTSTTTTTTT..,,,,,,,,....:::..TSSTSSTTTSTSTTT.TTTTT.TTTTTTTTTTTTT.....',
    '~~~~~~~~~~~......TTTTTTTSS..........S.SSTTTTTTTTTTSTSTTT,,,,,,,,,,.T..:::.TSSTTSSTTTTT..TTTTTTTTT.TTT..TTTTTSSS.S.',
    '~~~~~~~~~~~T.....TT.TTTT..SS.S..S.S.SS..TTTTTTTTTTSSTTTT,,,,,,,,,,TST.:::.TTSTSSSTTTTTTT.T.TT.TTTTTTTTTTTTTSSSSSS.',
    '~~~~~~~~~~~......TTTT.T.SSSS...S......S.TTTTTTTTTTTTTTT,,,,,,,,,,,TTT..::..SSTTTSTTTTTTT.T.T.TTTT......T...SSSS.S.',
    '~~~~~~~~~~......TTTT.TT.SSSSSS.......SSS..TTSTTTTSTSTTT,,,,,,,,,,,TTTT.:::.SSSSSSSSTT.TTTTTTTT..T....TT...SSSSSSS.',
    '~~~~~~~~~SSTT...TTTTTTT.SS.SSSSS......SSTTTTTTTTTTTTTTT,,,,,,,,,,,,TT..:::...SSTTTSS...TTTTTTT.T..........SSSSSSS.',
    '~~~~~~~~SS.T.....TTTTTTTSSSSSSSSS.......TT..TTTTSTTSTTT,,,,,,,,,,,,TT...::...STTTSTS...TTTTTTTT............S..S.S.',
    '.SSSSSSS..TTT...T.TTTTTTSS.S.SS........STTTT.TTTSTTSTTT,,,,,,,,,,,,TT...::...SSSSSSTSSSRTTSSSSST...........SSSSSS.',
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
  // Budovy z editoru terénu (tools/verdant-buildings.mjs): sada v2. Dveře (door = pole, na kterém
  // hráč stojí při vstupu) a jména doplněné ručně – interiéry v InteriorScene (verdant_…).
  buildings: [
    { id: 'verdant_tavern_1', name: 'Hostinec', x: 61, y: 30, width: 4, height: 3, door: { x: 65, y: 32 }, sprite: { file: 'tavern', scale: 1.5, flipX: false, offsetX: -30, offsetY: 5 } },
    { id: 'verdant_house_red_1', name: 'Martin dům', x: 61, y: 35, width: 3, height: 3, door: { x: 65, y: 37 }, sprite: { file: 'house-red', scale: 1.5, flipX: false, offsetX: 21, offsetY: 36 } },
    { id: 'verdant_stall_pots_1', name: 'Stánek se zbožím', x: 61, y: 38, width: 3, height: 2, door: { x: 64, y: 39 }, sprite: { file: 'stall-pots', scale: 1.3, flipX: true, offsetX: 10, offsetY: -3 } },
    { id: 'verdant_hunter_lodge_1', name: 'Lovecká chata', x: 71, y: 35, width: 3, height: 3, door: { x: 73, y: 38 }, sprite: { file: 'hunter-lodge', scale: 1.5, flipX: true, offsetX: 23, offsetY: 2 } },
    { id: 'verdant_house_thatch_1', name: 'Chalupa poustevnice', x: 103, y: 55, width: 3, height: 3, door: { x: 106, y: 57 }, sprite: { file: 'house-thatch', scale: 1.5, flipX: false, offsetX: -61, offsetY: 2 } },
    { id: 'verdant_fishing_hut_1', name: 'Rybářský dům', x: 11, y: 29, width: 3, height: 4, door: { x: 15, y: 32 }, sprite: { file: 'fishing-hut', scale: 1.5, flipX: true, offsetX: -6, offsetY: 33 } }
  ],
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
  // Rybolov úr. 10–25: Lesní řeka (10), Zátoka u mola (15), Horské jezero (20), Ledové jezero (25).
  fishingSpots: [
    // Molo u Rybářského domu (severozápad): Zátoka u mola, úr. 15 – tři místa přímo na molu.
    { location: 'verdant_bay', x: 5, y: 32 },
    { location: 'verdant_bay', x: 7, y: 32 },
    { location: 'verdant_bay', x: 9, y: 33 },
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
