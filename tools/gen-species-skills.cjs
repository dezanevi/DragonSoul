// Generátor schopností druhů: výchozí schopnost každého druhu + výběr 1 ze 4 na úrovních 10/20/40/80.
// Výstup: src/data/speciesSkills.json a anglické texty do src/i18n/en-world.js (sekce „Schopnosti druhů“).
const fs = require('fs');
const ROOT = 'C:/Users/dzn/Desktop/Dragon soul/src/';
const monsters = require(ROOT + 'data/monsters.json');
const profiles = require(ROOT + 'data/monsterSkillProfiles.json');
const species = Array.isArray(monsters) ? monsters : (monsters.species ?? Object.values(monsters));

const TIERS = [10, 20, 40, 80];
const ROMAN = { 10: 'II', 20: 'III', 40: 'IV', 80: 'V' };
const POWER = { 10: 10, 20: 13, 40: 17, 80: 22 };
const HEAL = { 10: 10, 20: 14, 40: 20, 80: 28 };
const BUFF = { 10: 2, 20: 3, 40: 4, 80: 5 };

const STATUS = {
  fire: { id: 'burn', duration: 3 }, water: { id: 'freeze', duration: 1 }, earth: { id: 'stun', duration: 1 },
  air: { id: 'paralysis', duration: 2 }, verdant: { id: 'poison', duration: 3 }, dark: { id: 'curse', duration: 3 },
  light: { id: 'sleep', duration: 2 }
};
const STATUS_CZ = { burn: 'popálení', freeze: 'zmrazení', stun: 'omráčení', paralysis: 'paralýzu', poison: 'otravu', curse: 'prokletí', sleep: 'uspání', bleed: 'krvácení' };
const STATUS_EN = { burn: 'burn', freeze: 'freeze', stun: 'stun', paralysis: 'paralysis', poison: 'poison', curse: 'curse', sleep: 'sleep', bleed: 'bleeding' };
const ELEMENT_CZ = { fire: 'oheň', water: 'voda', earth: 'země', air: 'vzduch', verdant: 'příroda', dark: 'temnota', light: 'světlo' };
const ELEMENT_EN = { fire: 'fire', water: 'water', earth: 'earth', air: 'air', verdant: 'nature', dark: 'dark', light: 'light' };

// A) Úder elementu: [cz, en] pro 10/20/40/80 + mechanika.
const STRIKES = {
  fire: { cat: 'magical', range: 3, names: [['Plamenný úder', 'Flame Strike'], ['Žhavý vír', 'Searing Vortex'], ['Pekelný výšleh', 'Inferno Lash'], ['Sluneční výheň', 'Solar Furnace']] },
  water: { cat: 'magical', range: 3, names: [['Přílivová vlna', 'Tidal Wave'], ['Ledový proud', 'Frost Current'], ['Hlubinný vír', 'Abyssal Whirl'], ['Mořská bouře', 'Sea Tempest']] },
  earth: { cat: 'physical', range: 1, names: [['Skalní úder', 'Rock Smash'], ['Zemětřas', 'Tremor'], ['Žulové kladivo', 'Granite Hammer'], ['Hněv hor', 'Wrath of the Mountains']] },
  air: { cat: 'magical', range: 3, names: [['Bleskový šíp', 'Lightning Arrow'], ['Bouřný řez', 'Storm Slash'], ['Hromový nápor', 'Thunder Surge'], ['Oko hurikánu', 'Eye of the Hurricane']] },
  verdant: { cat: 'physical', range: 2, names: [['Trnitý šleh', 'Thorn Lash'], ['Kořenový bodec', 'Root Spike'], ['Divoký porost', 'Wild Overgrowth'], ['Hněv pralesa', 'Wrath of the Wildwood']] },
  dark: { cat: 'magical', range: 3, names: [['Stínový dráp', 'Shadow Claw'], ['Temný pulz', 'Dark Pulse'], ['Noční žatva', 'Night Harvest'], ['Prázdnota', 'The Void']] },
  light: { cat: 'magical', range: 4, names: [['Paprsek světla', 'Light Ray'], ['Zářivé kopí', 'Radiant Spear'], ['Sluneční oblouk', 'Solar Arc'], ['Úsvit hvězd', 'Starlit Dawn']] }
};

// C) Podpora elementu: léčení (voda, příroda, světlo) nebo posílení (oheň, vzduch = Útok; země, temnota = Obrana).
const SUPPORTS = {
  fire: { kind: 'buff', stat: 'attack', names: [['Bojový žár', 'Battle Heat'], ['Rozdmýchání', 'Kindle'], ['Ohnivé srdce', 'Fire Heart'], ['Fénixův plamen', 'Phoenix Flame']] },
  air: { kind: 'buff', stat: 'attack', names: [['Vítr v zádech', 'Tailwind'], ['Bouřlivý rytmus', 'Storm Rhythm'], ['Nebeský vzlet', 'Sky Ascent'], ['Oko bouře', "Storm's Eye"]] },
  earth: { kind: 'buff', stat: 'defense', names: [['Kamenný štít', 'Stone Shield'], ['Skalní hradba', 'Rock Rampart'], ['Žulová kůže', 'Granite Skin'], ['Srdce hory', 'Heart of the Mountain']] },
  dark: { kind: 'buff', stat: 'defense', names: [['Stínový závoj', 'Shadow Veil'], ['Plášť noci', 'Cloak of Night'], ['Temná aura', 'Dark Aura'], ['Štít prázdnoty', 'Void Ward']] },
  water: { kind: 'heal', names: [['Léčivá vlna', 'Healing Wave'], ['Čistý pramen', 'Pure Spring'], ['Živá voda', 'Water of Life'], ['Dar oceánu', "Ocean's Gift"]] },
  verdant: { kind: 'heal', names: [['Hojivá míza', 'Healing Sap'], ['Bylinný dech', 'Herbal Breath'], ['Květ obnovy', 'Bloom of Renewal'], ['Srdce lesa', 'Heart of the Forest']] },
  light: { kind: 'heal', names: [['Světlo naděje', 'Light of Hope'], ['Svatá záře', 'Holy Radiance'], ['Požehnání', 'Blessing'], ['Andělský chorál', 'Angelic Chorus']] }
};

// B) Technika typu tvora (rodina): mechanika + jména.
const FAMILIES = {
  beast: { cat: 'physical', range: 1, factor: 0.6, hits: 2, status: { id: 'bleed', chance: 0.3, duration: 3 }, names: [['Šelmí skok', 'Feral Leap'], ['Trhání', 'Rending Fury'], ['Smečkový útok', 'Pack Assault'], ['Alfa útok', 'Alpha Onslaught']] },
  avian: { cat: 'physical', range: 3, factor: 0.95, accuracy: 0.95, names: [['Střemhlavý let', 'Dive Bomb'], ['Ostrý pařát', 'Razor Talon'], ['Peříčková smršť', 'Feather Storm'], ['Nebeský nálet', 'Sky Raid']] },
  aquatic: { cat: 'magical', range: 3, factor: 0.9, drain: 0.4, names: [['Sací vír', 'Siphon Swirl'], ['Slaný příboj', 'Brine Surf'], ['Tlak hlubin', 'Deep Pressure'], ['Volání moře', 'Call of the Sea']] },
  plant: { cat: 'magical', range: 3, factor: 0.8, status: { id: 'poison', chance: 0.5, duration: 3 }, names: [['Jedovaté výtrusy', 'Toxic Spores'], ['Pylová mlha', 'Pollen Mist'], ['Dusivé šlahouny', 'Choking Vines'], ['Zkáza kořenů', 'Root Blight']] },
  insect: { cat: 'physical', range: 1, factor: 0.4, hits: 3, status: { id: 'poison', chance: 0.25, duration: 3 }, names: [['Rojení', 'Swarming'], ['Kusadla', 'Mandible Crush'], ['Žihadlový déšť', 'Stinger Rain'], ['Hněv královny roje', "Hive Queen's Fury"]] },
  guardian: { cat: 'physical', range: 1, factor: 0.9, status: { id: 'stun', chance: 0.3, duration: 1 }, names: [['Štítový náraz', 'Shield Bash'], ['Drtivá pěst', 'Crushing Fist'], ['Neprostupný úder', 'Bulwark Blow'], ['Titánský dupot', 'Titan Stomp']] },
  warrior: { cat: 'physical', range: 1, factor: 1.15, accuracy: 0.85, status: { id: 'bleed', chance: 0.15, duration: 3 }, names: [['Divoký sek', 'Savage Slash'], ['Válečná sekera', 'War Cleave'], ['Zuřivý útok', 'Berserk Rush'], ['Poslední bitva', 'Last Stand']] },
  spirit: { cat: 'magical', range: 3, factor: 0.9, drain: 0.5, status: { id: 'curse', chance: 0.15, duration: 3 }, names: [['Vysátí duše', 'Soul Siphon'], ['Mrazivý dotek', 'Chilling Touch'], ['Kvílení přízraku', 'Phantom Wail'], ['Brána podsvětí', 'Gate of the Underworld']] },
  arcane: { cat: 'magical', range: 4, factor: 1, accuracy: 0.95, names: [['Arkánní střela', 'Arcane Missile'], ['Runový výboj', 'Rune Burst'], ['Hvězdná spirála', 'Astral Spiral'], ['Prastaré zaklínadlo', 'Ancient Incantation']] },
  dragon: { cat: 'magical', range: 3, factor: 1.1, elementStatus: 0.3, names: [['Dračí dech', 'Dragon Breath'], ['Dračí dráp', 'Dragon Claw'], ['Dračí hněv', 'Dragon Wrath'], ['Pradávný řev', 'Primordial Roar']] }
};
const FAMILY_OF_ARCHETYPE = {
  beast: 'beast', avian: 'avian', aquatic: 'aquatic', plant: 'plant', insect: 'insect',
  armoredGuardian: 'guardian', construct: 'guardian', raider: 'warrior', humanoid: 'warrior',
  restlessDead: 'spirit', undead: 'spirit', arcaneCaster: 'arcane', mystic: 'arcane'
};
const FAMILY_OVERRIDE = { aurelion: 'dragon', ignaroth: 'dragon', nythrakar: 'dragon', frostmourn: 'dragon', dire_wolf: 'beast', cave_slime: 'beast' };
// Výchozí schopnost podle rodiny: fyzická / magická a dosah.
const STARTER_SHAPE = {
  beast: ['physical', 1], avian: ['physical', 2], insect: ['physical', 1], guardian: ['physical', 1], warrior: ['physical', 1],
  plant: ['physical', 2], aquatic: ['magical', 3], spirit: ['magical', 3], arcane: ['magical', 3], dragon: ['magical', 3]
};

// Výchozí schopnost každého druhu: [cz, en].
const STARTER_NAMES = {
  air_elemental: ['Vzdušný úder', 'Air Strike'], arcane_wisp: ['Bludná jiskra', 'Wisp Spark'], ashen_kestrel: ['Popelavý klovanec', 'Ashen Peck'],
  aurelion: ['Zlatý paprsek', 'Golden Beam'], balor: ['Ohnivý bič', 'Fire Whip'], barkplate_pangolin: ['Kůrový válec', 'Bark Roll'],
  basilisk: ['Jedovatý pohled', 'Venom Glare'], behemoth: ['Drtivý dupot', 'Crushing Stomp'], briarbound_wisp: ['Trnitá jiskra', 'Briar Spark'],
  brineglass_jelly: ['Žahavé chapadlo', 'Stinging Tendril'], cave_bear: ['Medvědí tlapa', 'Bear Paw'], cave_worm: ['Podzemní výpad', 'Burrow Lunge'],
  cerberus: ['Trojí kousnutí', 'Triple Bite'], chimera: ['Chimérin plamen', 'Chimera Flame'], cinderback_salamander: ['Škvarový jazyk', 'Cinder Tongue'],
  cloudmantle_owl: ['Tichý pařát', 'Silent Talon'], cockatrice: ['Kohoutí klovanec', 'Cockatrice Peck'], comet_tail_fox: ['Kometový ocas', 'Comet Tail'],
  coral_guardian: ['Korálový hrot', 'Coral Spike'], crystal_golem: ['Krystalová pěst', 'Crystal Fist'], crystal_spider: ['Křišťálové vlákno', 'Crystal Thread'],
  cyclops: ['Kyklopův kyj', 'Cyclops Club'], dawncoil_serpent: ['Úsvitový ovin', 'Dawncoil Bind'], death_knight: ['Čepel smrti', 'Deathblade'],
  demon_warrior: ['Démonický sek', 'Demon Slash'], dire_wolf: ['Vlčí čelisti', 'Wolf Jaws'], djinn: ['Pouštní vír', 'Desert Whirl'],
  drowned_bellkeeper: ['Hlas zvonu', 'Bell Toll'], dryad: ['Dotek dryády', "Dryad's Touch"], earth_elemental: ['Zemní pěst', 'Earth Fist'],
  emberhorn_ram: ['Žhavé beranidlo', 'Ember Ram'], fire_elemental: ['Plamenný dotek', 'Flame Touch'], forest_sprite: ['Lesní jiskra', 'Sprite Spark'],
  forest_troll: ['Trollí rána', 'Troll Smack'], frostmourn: ['Mrazivý dech', 'Frost Breath'], galecrest_lynx: ['Větrný přískok', 'Galecrest Leap'],
  gargoyle: ['Kamenný drápanec', 'Stone Rake'], ghost: ['Strašidelný dotek', 'Haunting Touch'], giant_spider: ['Pavoučí kusadla', 'Spider Fangs'],
  gloamweaver: ['Soumračná pavučina', 'Gloam Web'], goblin: ['Goblinní bodnutí', 'Goblin Stab'], griffin: ['Gryfí pařát', 'Griffin Talon'],
  harpy: ['Harpyjin skřek', 'Harpy Shriek'], hellhound: ['Pekelné kousnutí', 'Hellbite'], hippogriff: ['Hipogryfí nálet', 'Hippogriff Swoop'],
  hobgoblin: ['Hobgoblinní kyj', 'Hobgoblin Club'], hollow_lantern: ['Bludné světlo', 'Hollow Glow'], hydra: ['Hadí uštknutí', 'Hydra Bite'],
  ice_golem: ['Ledová pěst', 'Ice Fist'], ignaroth: ['Ignarothův plamen', "Ignaroth's Flame"], imp: ['Skřetí jiskra', 'Imp Spark'],
  incubus: ['Svůdný dotek', 'Charming Touch'], iron_guardian: ['Železná pěst', 'Iron Fist'], kraken: ['Krakenovo chapadlo', 'Kraken Tentacle'],
  leviathan_spawn: ['Leviatanova vlna', 'Leviathan Surge'], lich: ['Nekromantský dotek', 'Necrotic Touch'], manticore: ['Mantikořin osten', 'Manticore Sting'],
  merfolk_warrior: ['Úder trojzubcem', 'Trident Thrust'], minotaur: ['Býčí nápor', 'Bull Rush'], moon_stag: ['Měsíční výpad', 'Moon Charge'],
  mossveil_lynx: ['Mechový přískok', 'Moss Pounce'], mountain_troll: ['Horský úder', 'Mountain Smash'], nightglass_stalker: ['Noční čepel', 'Night Blade'],
  nythrakar: ['Nythrakarův stín', "Nythrakar's Shade"], ogre: ['Zlobří pěst', 'Ogre Fist'], orc_shaman: ['Šamanská kletba', 'Shaman Hex'],
  orc_warrior: ['Orčí sekera', 'Orc Axe'], pearlback_tortoise: ['Perleťový náraz', 'Pearl Ram'], pegasus: ['Pegasí kopyto', 'Pegasus Hoof'],
  phoenix: ['Fénixův záblesk', 'Phoenix Flare'], pit_fiend: ['Ďábelský drápanec', 'Fiend Claw'], pollen_oracle: ['Věštecký oblak', 'Oracle Cloud'],
  prism_herald: ['Hranolový paprsek', 'Prism Ray'], roc: ['Rocův pařát', 'Roc Talon'], rock_elemental: ['Kamenný náraz', 'Rock Ram'],
  sea_serpent: ['Mořské uštknutí', 'Sea Serpent Bite'], siltjaw_eel: ['Bahenní stisk', 'Silt Grip'], siren: ['Sirénin hlas', 'Siren Call'],
  skeleton: ['Kostěný sek', 'Bone Slash'], skyribbon_serpent: ['Nebeská stuha', 'Sky Ribbon'], sootveil_moth: ['Sazový prach', 'Soot Dust'],
  sphinx: ['Sfingina hádanka', 'Sphinx Riddle'], sporeback_toad: ['Výtrusný jazyk', 'Spore Tongue'], star_seraph: ['Hvězdné kopí', 'Star Lance'],
  starwake_moth: ['Hvězdný třpyt', 'Star Glitter'], stone_golem: ['Kamenný úder', 'Stone Strike'], stormneedle_manta: ['Bouřná jehla', 'Storm Needle'],
  succubus: ['Polibek stínu', 'Shadow Kiss'], sunshard_beetle: ['Sluneční krovka', 'Sunshard Shell'], thornroot_stag: ['Trnitý nápor', 'Thorn Charge'],
  thunderkite: ['Hromový šíp', 'Thunder Dart'], treant: ['Kořenová rána', 'Root Slam'], troll: ['Trollí pěst', 'Troll Fist'],
  unicorn: ['Jednorožčí bodnutí', 'Unicorn Thrust'], vampire: ['Upíří kousnutí', 'Vampire Bite'], water_elemental: ['Vodní pěst', 'Water Fist'],
  water_nymph: ['Nymfin proud', 'Nymph Stream'], whistlewing_bat: ['Pískavý let', 'Whistle Dive'], wild_boar: ['Kančí kly', 'Tusk Gore'],
  windscar_stalker: ['Větrná čepel', 'Wind Blade'], wraith: ['Přízračný dráp', 'Wraith Claw'], wyvern: ['Wyvernin osten', 'Wyvern Sting'],
  zephyr_hound: ['Vánkový tesák', 'Zephyr Fang'], zombie: ['Hnilobný stisk', 'Rotting Grip'], cave_slime: ['Slizová koule', 'Slime Ball']
};

const normEl = (e) => ({ flame: 'fire', fire: 'fire', water: 'water', earth: 'earth', stone: 'earth', air: 'air', wind: 'air', verdant: 'verdant', nature: 'verdant', dark: 'dark', shadow: 'dark', light: 'light' })[String(e).toLowerCase()] ?? 'earth';
const arch = {};
for (const [a, ids] of Object.entries(profiles.speciesArchetypes)) for (const id of ids) arch[id.toLowerCase()] = a;
const familyOf = (id) => FAMILY_OVERRIDE[id] ?? FAMILY_OF_ARCHETYPE[arch[id]] ?? 'beast';
const pct = (x) => Math.round(x * 100);

// Popisy CZ / EN podle mechaniky.
function describe(skill) {
  if (skill.category === 'healing') return [`Obnoví spojenci ${skill.power} HP.`, `Restores ${skill.power} HP to an ally.`];
  if (skill.category === 'buff') {
    const { stat, amount, duration } = skill.effect;
    return [`Na ${duration} tahy zvýší ${stat === 'attack' ? 'Útok' : 'Obranu'} o ${amount}.`, `Raises ${stat === 'attack' ? 'Attack' : 'Defense'} by ${amount} for ${duration} turns.`];
  }
  const el = skill.element;
  let cz = `${skill.category === 'physical' ? 'Fyzický' : 'Magický'} útok (${ELEMENT_CZ[el]}) na dosah ${skill.range}.`;
  let en = `${skill.category === 'physical' ? 'Physical' : 'Magical'} ${ELEMENT_EN[el]} attack, range ${skill.range}.`;
  if (skill.hits > 1) { cz += ` ${skill.hits} zásahy.`; en += ` ${skill.hits} hits.`; }
  if (skill.statusEffect) { cz += ` Šance ${pct(skill.statusEffect.chance)} % na ${STATUS_CZ[skill.statusEffect.id]}.`; en += ` ${pct(skill.statusEffect.chance)}% chance to ${STATUS_EN[skill.statusEffect.id] === 'bleeding' ? 'cause bleeding' : STATUS_EN[skill.statusEffect.id]}.`; }
  if (skill.drain) { cz += ` Vyléčí si ${pct(skill.drain)} % způsobeného poškození.`; en += ` Heals ${pct(skill.drain)}% of the damage dealt.`; }
  return [cz, en];
}

const skills = [];
const en = {};
const add = (skill, enName) => {
  const [dcz, den] = describe(skill);
  skill.description = dcz;
  skill.maxUses = 20;
  skills.push(skill);
  en[skill.name] = enName;
  en[dcz] = den;
  return skill.id;
};

// Společné sady (element / rodina) – každá schopnost jen jednou.
const strikeId = {}; const supportId = {}; const familyId = {};
for (const [el, def] of Object.entries(STRIKES)) TIERS.forEach((t, i) => {
  strikeId[`${el}:${t}`] = add({ id: `sp_strike_${el}_${t}`, name: def.names[i][0], element: el, category: def.cat, power: POWER[t], accuracy: 0.9, range: def.range,
    statusEffect: { id: STATUS[el].id, chance: [0.2, 0.25, 0.3, 0.35][i], duration: STATUS[el].duration } }, def.names[i][1]);
});
for (const [el, def] of Object.entries(SUPPORTS)) TIERS.forEach((t, i) => {
  const skill = def.kind === 'heal'
    ? { id: `sp_support_${el}_${t}`, name: def.names[i][0], element: el, category: 'healing', power: HEAL[t], accuracy: 1, range: 3 }
    : { id: `sp_support_${el}_${t}`, name: def.names[i][0], element: el, category: 'buff', power: 0, accuracy: 1, range: 0, effect: { stat: def.stat, amount: BUFF[t], duration: 3 } };
  supportId[`${el}:${t}`] = add(skill, def.names[i][1]);
});
// Technika rodiny – element podle druhu, proto id i podle elementu (stejné jméno, jiný element).
function familySkill(fam, el, t, i) {
  const key = `${fam}:${el}:${t}`;
  if (familyId[key]) return familyId[key];
  const def = FAMILIES[fam];
  const skill = { id: `sp_tech_${fam}_${el}_${t}`, name: def.names[i][0], element: el, category: def.cat,
    power: Math.max(3, Math.round(POWER[t] * def.factor)), accuracy: def.accuracy ?? 0.9, range: def.range };
  if (def.hits) skill.hits = def.hits;
  if (def.drain) skill.drain = def.drain;
  if (def.status) skill.statusEffect = { ...def.status };
  if (def.elementStatus) skill.statusEffect = { id: STATUS[el].id, chance: def.elementStatus, duration: STATUS[el].duration };
  familyId[key] = add(skill, def.names[i][1]);
  return familyId[key];
}

const starters = {};
const choices = {};
for (const s of species) {
  const id = String(s.id).toLowerCase();
  const names = STARTER_NAMES[id];
  if (!names) throw new Error('chybí výchozí schopnost: ' + id);
  const el = normEl(s.element);
  const fam = familyOf(id);
  const [cat, range] = STARTER_SHAPE[fam];
  starters[id] = add({ id: `sp_${id}`, name: names[0], element: el, category: cat, power: 7, accuracy: 0.92, range, signature: true,
    statusEffect: { id: STATUS[el].id, chance: 0.15, duration: STATUS[el].duration } }, names[1]);
  choices[id] = {};
  TIERS.forEach((t, i) => {
    // D) vylepšení výchozí schopnosti druhu (II–V).
    const upgrade = add({ id: `sp_${id}_${t}`, name: `${names[0]} ${ROMAN[t]}`, element: el, category: cat, power: POWER[t], accuracy: 0.92, range,
      statusEffect: { id: STATUS[el].id, chance: [0.3, 0.35, 0.4, 0.45][i], duration: STATUS[el].duration } }, `${names[1]} ${ROMAN[t]}`);
    choices[id][t] = [upgrade, strikeId[`${el}:${t}`], familySkill(fam, el, t, i), supportId[`${el}:${t}`]];
  });
}

// Kontrola jedinečnosti id a jmen (CZ) se stávajícími schopnostmi.
const old = require(ROOT + 'data/skills.json');
const oldNames = new Set(old.map((x) => x.name));
const clash = skills.filter((x) => oldNames.has(x.name)).map((x) => x.name);
if (new Set(skills.map((x) => x.id)).size !== skills.length) throw new Error('duplicitní id');

fs.writeFileSync(ROOT + 'data/speciesSkills.json', JSON.stringify({ skills, starters, choices }, null, 1));

// Angličtina: vlastní sekce v en-world.js (nahradí se při dalším spuštění).
const f = ROOT + 'i18n/en-world.js';
let t = fs.readFileSync(f, 'utf8');
const START = '  // Schopnosti druhů (generováno tools: gen-species-skills) – začátek\n';
const END = '  // Schopnosti druhů – konec\n';
if (t.includes(START)) t = t.slice(0, t.indexOf(START)) + t.slice(t.indexOf(END) + END.length);
const anchor = '  // Frostlands, Stonehelm Range – louky a lomy\n';
if (!t.includes(anchor)) throw new Error('kotva');
const lines = Object.entries(en).filter(([k]) => !t.includes(JSON.stringify(k) + ':')).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n');
t = t.replace(anchor, START + lines + '\n' + END + anchor);
fs.writeFileSync(f, t);
console.log('schopností', skills.length, 'druhů', Object.keys(starters).length, 'EN', Object.keys(en).length, 'kolize jmen', clash);
