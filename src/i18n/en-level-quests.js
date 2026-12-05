// Anglické texty vedlejších úkolů pro vyrovnání úrovní (data/levelQuests.js). Překlady jsou ve
// stejné struktuře jako úkoly; slovník (český text → anglický) se z nich sestaví sám.
import { LEVEL_QUESTS } from '../data/levelQuests.js';

const T = {
  greenvale_east_lynx: {
    title: 'Lynxes on the Eastern Plain',
    brief: 'Defeat 4× Mossveil Lynx on the Remote Eastern Plain (lv. 14–16) and return to the Hunter at the table in the inn.',
    description: 'Mossveil lynxes have multiplied on the Remote Eastern Plain and are dragging off the shepherds\' sheep. The Hunter at the table can no longer handle them alone.',
    objective: 'Defeat 4× Mossveil Lynx (Remote Eastern Plain, lv. 14–16)',
    returnTo: 'Return to: Hunter at the table (Greenvale Inn).',
    reward: '50 gold and 400 extra hero XP.',
    dialog: {
      offer: ['Mossveil lynxes have spread across the eastern plain. Sheep go missing every night.', 'They are too fast for me, but your monsters will catch them. Defeat four and come tell me.'],
      active: ['You will find the lynxes on the Remote Eastern Plain, at the far east of Greenvale. They are stronger than the ones near the village.'],
      ready: ['Four lynxes! The shepherds can finally breathe. Here, you have earned it.'],
      done: ['The sheep sleep in peace again. Who would have thought a tamer would be a better hunter than me.']
    }
  },
  greenvale_pond_elementals: {
    title: 'The Stone Ones by the Pond',
    brief: 'Defeat 4× Earth Elemental on the Pond Meadow (lv. 13–15) and return to Liora.',
    description: 'Earth elementals by the pond have trampled Liora\'s bed of healing herbs. Until they calm down, she has nothing to make salves from.',
    objective: 'Defeat 4× Earth Elemental (Pond Meadow, lv. 13–15)',
    returnTo: 'Return to: Liora, the healer (Healer\'s House).',
    reward: '50 gold and 400 extra hero XP.',
    dialog: {
      offer: ['The earth elementals by the pond trampled my whole herb bed. Without those herbs I cannot make salves.', 'Defeat four of them. Once they crumble into stones, the rest will retreat into the rocks.'],
      active: ['The Pond Meadow is south of the village. The elementals are slow, but hard as rock.'],
      ready: ['The herb bed is safe again. Thank you – and here is something for your trouble.'],
      done: ['The herbs are growing again. If your monsters get hurt, you know where to find me.']
    }
  },
  verdant_pangolin_bark: {
    title: 'Scales for Axe Handles',
    brief: 'Defeat 4× Barkplate Pangolin on the Southern Plain (lv. 22–24) and return to the Woodcutter in the inn.',
    description: 'Pangolin scales are as hard as bark and woodcutters use them to fit axe handles. But the pangolins on the Southern Plain attack anyone who comes near.',
    objective: 'Defeat 4× Barkplate Pangolin (Southern Plain, lv. 22–24)',
    returnTo: 'Return to: Woodcutter (Inn of the Green Woods).',
    reward: '80 gold and 900 extra hero XP.',
    dialog: {
      offer: ['My axe handles crack one after another. A fitting made of pangolin scales lasts twenty years.', 'There are plenty on the Southern Plain, but they are vicious. Defeat four, I will gather the scales myself.'],
      active: ['You will find the pangolins on the Southern Plain. They curl into a ball – that is when they are most vulnerable.'],
      ready: ['Four pangolins! I have scales for the whole winter. Here is your share.'],
      done: ['The new handles hold like they were nailed on. If you like, I will teach you to fell trees.']
    }
  },
  verdant_dryad_sap: {
    title: 'Angry Dryads',
    brief: 'Defeat 5× Dryad in the Western Glade (lv. 21–23) and return to the Peddler.',
    description: 'Ever since the followers started roaming the forest, the dryads in the Western Glade have been restless and attack wagons. The Peddler\'s goods have failed to arrive three times.',
    objective: 'Defeat 5× Dryad (Western Glade, lv. 21–23)',
    returnTo: 'Return to: Peddler (Goods Stall).',
    reward: '80 gold and 900 extra hero XP.',
    dialog: {
      offer: ['My wagon of goods has failed to arrive three times. The dryads in the Western Glade attack everyone.', 'Something angered them – maybe those men in cloaks. Calm them down before my stall goes bust.'],
      active: ['The Western Glade lies west of the village. The dryads hide among the trees – look carefully.'],
      ready: ['The wagons are running again! Whatever you did, thank you.'],
      done: ['The goods are back on the counter. Always a discount for you – well, almost always.']
    }
  },
  stonehelm_ore_worms: {
    title: 'Worms in the Ore Veins',
    brief: 'Defeat 5× Cave Worm on the Western Mountain Pasture (lv. 25–27) and return to Torvald the smith.',
    description: 'Cave worms are boring through the ore veins under the pasture and the miners are afraid to dig. Without ore, Torvald the smith has nothing to forge.',
    objective: 'Defeat 5× Cave Worm (Western Mountain Pasture, lv. 25–27)',
    returnTo: 'Return to: Torvald the smith (Stone Settlement Smithy).',
    reward: '100 gold and 1435 extra hero XP.',
    dialog: {
      offer: ['Cave worms have eaten through my vein under the western pasture. The miners will not even poke their noses in.', 'Without ore the forge goes cold. Defeat five worms and I will pay you like a proper miner.'],
      active: ['The worms crawl out on the Western Mountain Pasture. Most of them after rain.'],
      ready: ['The miners are back in the vein. Hear that? Pickaxes! Here is what you earned.'],
      done: ['The ore flows again. If you need something forged, the forge is yours.']
    }
  },
  stonehelm_bear_pelts: {
    title: 'Bear Pelts',
    brief: 'Defeat 4× Cave Bear on the Northwestern Mountain Pasture (lv. 27–29) and return to Hadrian the trader.',
    description: 'The miners need warm cloaks for the night shifts and Hadrian has run out of pelts. The cave bears on the northwestern pasture are big and dangerous.',
    objective: 'Defeat 4× Cave Bear (Northwestern Mountain Pasture, lv. 27–29)',
    returnTo: 'Return to: Hadrian the trader (Gear Stall).',
    reward: '110 gold and 1435 extra hero XP.',
    dialog: {
      offer: ['The miners dig at night too and the quarry is as cold as a grave. They need cloaks of bear hide.', 'Cave bears live on the northwestern pasture. Defeat four – that will be enough for the cloaks.'],
      active: ['The Northwestern Mountain Pasture is above the settlement. The bears sleep in rock crevices there.'],
      ready: ['Now those are beasts! We will sew cloaks for the whole shift. Here is your reward.'],
      done: ['The miners in their new cloaks do not freeze. They will think of you every night.']
    }
  },
  stonehelm_ogre_raids: {
    title: 'Ogres by the Road',
    brief: 'Defeat 4× Ogre on the Northern Mountain Pasture (lv. 30–32) and return to the Miner by the fire in the inn.',
    description: 'Ogres from the northern pasture raid the ore wagons on the road to the settlement. The Miner by the fire lost a whole load, mule and all.',
    objective: 'Defeat 4× Ogre (Northern Mountain Pasture, lv. 30–32)',
    returnTo: 'Return to: Miner by the fire (Pickaxe Inn).',
    reward: '130 gold and 1435 extra hero XP.',
    dialog: {
      offer: ['The ogres took my whole wagon of ore. The mule too! That mule was worth more to me than the ore.', 'There are five or six of them on the northern pasture. Defeat four, the rest will flee into the mountains.'],
      active: ['The Northern Mountain Pasture is past the Old Mine. Ogres are strong but stupid – let them tire themselves out.'],
      ready: ['The road is clear! The mule will not come back, but at least they will not eat another one. Here.'],
      done: ['The wagons run without fear. Today the drinks are on me – well, one jug at least.']
    }
  },
  stonehelm_troll_blood: {
    title: 'Troll Blood for Salves',
    brief: 'Defeat 4× Troll on the Northeastern Mountain Pasture (lv. 31–33) and return to Bořena the healer.',
    description: 'After the fight in the Old Mine, Bořena has a house full of injured miners. A salve of troll blood heals wounds overnight – but the trolls will not give it up on their own.',
    objective: 'Defeat 4× Troll (Northeastern Mountain Pasture, lv. 31–33)',
    returnTo: 'Return to: Bořena the healer (Healer\'s House).',
    reward: '140 gold and 1435 extra hero XP.',
    dialog: {
      offer: ['After what happened in the Old Mine, my house is full of wounded. Ordinary poultices are not enough.', 'Troll blood heals wounds overnight. Defeat four trolls on the northeastern pasture – I will collect a few drops myself.'],
      active: ['The trolls are on the Northeastern Mountain Pasture. Their wounds heal by themselves – you must defeat them quickly.'],
      ready: ['The salve is already brewing. The miners will be back in the quarry within a week. Thank you.'],
      done: ['Troll blood salve – who would have thought such a monster could be good for something.']
    }
  },
  stonehelm_peak_shamans: {
    title: 'Shamans on the Peaks',
    brief: 'Defeat 5× Orc Shaman on the Northeastern Mountain Pasture (lv. 31–33) and return to Radomír the hermit.',
    description: 'The orc shamans who survived the Old Mine are performing dark rituals on the peaks. Radomír feels the mountain trembling beneath them.',
    objective: 'Defeat 5× Orc Shaman (Northeastern Mountain Pasture, lv. 31–33)',
    returnTo: 'Return to: Radomír the hermit (Hermitage).',
    reward: '140 gold and 1435 extra hero XP.',
    dialog: {
      offer: ['The mountain trembles. On the peaks above the northeastern pasture burn fires that do not belong there.', 'Orc shamans who fled the Old Mine. They are calling something that should stay asleep. Stop them.'],
      active: ['The shamans are on the Northeastern Mountain Pasture. Their curses hurt – bring healing.'],
      ready: ['The mountain has calmed. I feel it in the stone underfoot. You did well.'],
      done: ['The fires on the peaks went out. But the shadow they served has not gone. Stay watchful.']
    }
  },
  stonehelm_cyclops_hammer: {
    title: 'The Cyclops Hammer',
    brief: 'Defeat 3× Cyclops on the Giants\' Pasture (lv. 33–35) and return to Torvald the smith.',
    description: 'The cyclopes on the Giants\' Pasture stole Torvald\'s old hammer, handed down in the smithy for generations. Without it, he says, no blade turns out right.',
    objective: 'Defeat 3× Cyclops (Giants\' Pasture, lv. 33–35)',
    returnTo: 'Return to: Torvald the smith (Stone Settlement Smithy).',
    reward: '180 gold and 1435 extra hero XP.',
    dialog: {
      offer: ['The cyclopes stole my hammer. My grandfather forged with it, and his grandfather too.', 'On the Giants\' Pasture in the southeast. Defeat three – the one with the hammer will be among them. It is the hardest fight in the mountains, be ready.'],
      active: ['The Giants\' Pasture is in the southeast. Cyclopes hit hard – keep your monsters spread out.'],
      ready: ['My hammer! A bit battered, but whole. I will never forget this.'],
      done: ['Every blade I forge will carry a piece of your name. That is the custom in the mountains.']
    }
  },
  sandwraith_oasis_beetles: {
    title: 'Beetles in the Oasis',
    brief: 'Defeat 5× Sunshard Beetle at the Northern Oasis (lv. 30–32) and return to Zahra the trader.',
    description: 'Beetles with sunlit shells have gathered at the Northern Oasis and are eating the date palms. This year Zahra may have nothing to sell.',
    objective: 'Defeat 5× Sunshard Beetle (Northern Oasis, lv. 30–32)',
    returnTo: 'Return to: Zahra the trader (Oasis Fruit Stall).',
    reward: '120 gold and 1085 extra hero XP.',
    dialog: {
      offer: ['Beetles with sunlit shells are eating my date palms at the Northern Oasis. There will be no harvest this year.', 'Defeat five and the rest will retreat into the sand. Otherwise I will be selling only water.'],
      active: ['The Northern Oasis is a short way north of the station. The beetles glitter in the sun – you will see them from afar.'],
      ready: ['The date palms are saved! Here, and take a handful of dates for the road.'],
      done: ['This year\'s harvest will be like never before. The sweetest piece is always yours.']
    }
  },
  sandwraith_basilisk_scales: {
    title: 'Basilisk Scales',
    brief: 'Defeat 4× Basilisk at the Western Oasis (lv. 35–37) and return to Rashid the smith.',
    description: 'Basilisk scales deflect both heat and blades. Rashid wants to make armor for the caravans from them – but the basilisks at the Western Oasis are deadly dangerous.',
    objective: 'Defeat 4× Basilisk (Western Oasis, lv. 35–37)',
    returnTo: 'Return to: Rashid the smith (Desert Smithy).',
    reward: '150 gold and 1085 extra hero XP.',
    dialog: {
      offer: ['The caravans need armor that withstands both heat and swords. Nothing beats basilisk scales.', 'Basilisks live at the Western Oasis. Defeat four – and do not look them in the eye for long.'],
      active: ['The Western Oasis is far west of the station. Take enough water and healing.'],
      ready: ['Scales like mirrors! This will be armor talked about from the sea to the mountains.'],
      done: ['The first caravan in basilisk armor has already set out. They say not even a sandstorm hurt it.']
    }
  }
};

// Sestaví slovník: projde český úkol a anglický překlad souběžně.
function pair(out, cz, en) {
  if (typeof cz === 'string' && typeof en === 'string') { out[cz] = en; return; }
  if (Array.isArray(cz) && Array.isArray(en)) { cz.forEach((c, i) => pair(out, c, en[i])); return; }
  if (cz && en && typeof cz === 'object') for (const key of Object.keys(en)) pair(out, cz[key], en[key]);
}

export const EN_LEVEL_QUESTS = {};
for (const [id, en] of Object.entries(T)) {
  const quest = LEVEL_QUESTS[id];
  if (!quest) continue;
  pair(EN_LEVEL_QUESTS, quest, en);
  pair(EN_LEVEL_QUESTS, quest.goals[0].text, en.objective);
}
