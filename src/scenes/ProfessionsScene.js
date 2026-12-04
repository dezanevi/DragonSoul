import { SKILL_XP_RATE } from '../data/skillXp.js';
import Phaser from 'phaser';
import { goldText } from '../ui/goldText.js';
import { itemValue, sellPrice } from '../systems/ItemValueSystem.js';
import { withSpend } from '../ui/spendConfirm.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { getItem } from '../data/items.js';
import { RARITY, LOCATIONS } from '../data/fishing.js';
import { DEPOSITS, SPECIAL_DEPOSITS, MINING_SPECIALIZATIONS, MINING_RULES, miningClass } from '../data/mining.js';
import { HERB_SITES, SPECIAL_HERB_SITES, HERB_SPECIALIZATIONS, HERB_RULES, HERB_BY_ID, herbClass } from '../data/herbalism.js';
import { craftingClass } from '../data/crafting.js';
import { normalizeFishing } from '../systems/FishingSystem.js';
import { normalizeMining, chooseSpecialization } from '../systems/MiningSystem.js';
import { normalizeHerbalism, chooseHerbSpecialization } from '../systems/HerbalismSystem.js';
import { normalizeDiplomacy, ownedShops, PROPERTIES, PROPERTY_TYPES } from '../systems/DiplomacySystem.js';
import { DIPLOMACY_UNLOCKS, DIPLOMACY_XP, diplomacyTier } from '../data/diplomacy.js';
import { RECIPE_BOOKS, itemUses, itemSources, searchItems, DATABASE_FILTERS, recipeOutput, speciesName, SPECIES_NAME } from '../systems/ProfessionDatabase.js';
import { isNewRecipe, seeRecipe, newRecipeCount } from '../systems/NewRecipeSystem.js';
import { newRecipeStar } from '../ui/craftLook.js';
import { itemIconKey, arrowKey } from '../ui/inventorySprites.js';
import {
  CARD_PANEL, cardText, cardButton, drawCardFrame, cardCloseButton, cardFlash, uiTitle, uiSection, uiSelectedRow, uiProgressBar, nineImage
} from '../ui/fantasyCard.js';
import { createCardTabBar, slideCardIn, slideCardOut } from '../ui/cardTabBar.js';
import { LOOK, roundBox, drawTile, rarityColor, hexColor } from '../ui/craftLook.js';
import { tr } from '../i18n/lang.js';

// Karta Řemesla (záložka Řemesla, klik na dovednost v kartě hrdiny, „Kde se používá“ v inventáři).
// Vlevo osm profesí a Databáze. U profese záložky Přehled (úroveň, třída, specializace, kde se
// dělá, aktivní účinky), Recepty (jen prohlížení – vyrábí se u stolu) a Naleziště (Rybolov,
// Těžba, Sběr bylin; co hráč ještě nenašel, je „???“). Databáze: všechny předměty – odkud se
// získají a ve kterých receptech se používají; klik na recept / surovinu skočí dál.

const P = CARD_PANEL;
// Odstup 50 od okraje karty (dřív 34 – dlaždice se dotýkaly rámu).
const LEFT = { x: P.x + 50, y: P.y + 92, w: 290 };
const R = { x: P.x + 362, y: P.y + 92, w: P.w - 412 };
const C = { x: R.x, y: R.y + 74, w: R.w, h: P.y + P.h - 60 - (R.y + 74) };

const PROFS = [
  { id: 'herbalism', label: 'Sběr bylin', icon: 'herbs', master: 'Bylinkář' },
  { id: 'alchemy', label: 'Alchymie', icon: 'potion', master: 'Alchymista' },
  { id: 'mining', label: 'Těžba', icon: 'pickaxe', master: 'Horník' },
  { id: 'fishing', label: 'Rybolov', icon: 'fishing_rod', master: 'Rybář' },
  { id: 'cooking', label: 'Vaření', icon: 'cooking_pot', master: 'Kuchař' },
  { id: 'smithing', label: 'Kovářství', icon: 'ingots', master: 'Kovář' },
  { id: 'crafting', label: 'Řemeslnictví', icon: 'gear', master: 'Řemeslník' },
  { id: 'diplomacy', label: 'Diplomacie', icon: 'handshake', master: 'Diplomat' }
];
const PROF_BY_ID = Object.fromEntries(PROFS.map((p) => [p.id, p]));
const GATHERING = new Set(['fishing', 'mining', 'herbalism']);

// Kde se profese dělá (dočasně vše v Greenvale).
const WHERE = {
  herbalism: [
    'Zelené kruhy na loukách, u řeky, u vodopádu a v lese v Greenvale (E u kruhu).',
    'Záhony statku a bylinková zahrada vedle zkušebního lomu.',
    'Bylinkářka (Dům Bylinkářky): startovní srp, obchod, výkup a specializace.',
    'Srpy vykuje Kovářství.'
  ],
  alchemy: [
    'Alchymistický obchod u řeky jihozápadně od náměstí – alchymistický stůl.',
    'Byliny ze Sběru bylin, esence a materiály z monster.'
  ],
  mining: [
    'Hnědé kruhy jižně od kovárny a ve zkušebním lomu v Greenvale (E u kruhu).',
    'Hornický mistr v kovárně: startovní krumpáč, krumpáče I–III, výkup a specializace.'
  ],
  fishing: [
    'Modré kruhy na molu a na břehu řeky v Greenvale (E u kruhu).',
    'Rybář v Rybářské chatě: startovní náčiní, návnady, výkup úlovků.'
  ],
  cooking: [
    'Ohniště ve světě (klávesa F, stojí 1× Dřevo), sporák a krb v domech.',
    'Hostinská kuchyně = krb v hostinci (všechny recepty).'
  ],
  smithing: [
    'Kovárna Greenvale: výheň a kovadlina.',
    'Rudy z Těžby, kovové díly pro Řemeslnictví a Rybolov.'
  ],
  crafting: [
    'Řemeslná dílna u radnice: Koželužský stůl a Šperkařský stůl, Řemeslnice.',
    'Hvězdárna (sever za radnicí): Soul Crystal Workbench.'
  ],
  diplomacy: [
    'XP: obchody s NPC i ve vlastním obchodě, splněné úkoly a nové rozhovory s obyvateli.',
    'Starosta Edric na radnici prodává Zelený dům u náměstí (od Diplomacie 10).'
  ]
};

const RECIPE_FILTERS = [
  { id: 'all', label: 'Vše' },
  { id: 'can', label: 'Lze vyrobit' },
  { id: 'missing', label: 'Chybí suroviny' },
  { id: 'locked', label: 'Zamčené' }
];

const ROW = 52;
const ALL_RECIPES = '*'; // podskupina „Vše“ v Receptech
const PAGE = 10;

export default class ProfessionsScene extends Phaser.Scene {
  constructor() {
    super('Professions');
  }

  create(data) {
    this.state = data?.state ?? SaveSystem.load();
    this.returnScene = data?.returnScene ?? 'World';
    this.storageAccess = Boolean(data?.storageAccess);
    this.closing = false;
    if (!this.state) {
      this.scene.start('Menu');
      return;
    }
    for (const book of Object.values(RECIPE_BOOKS)) book.normalize(this.state);
    normalizeFishing(this.state);
    normalizeMining(this.state);
    normalizeHerbalism(this.state);

    // Stav karty (zůstává mezi otevřeními v rámci hry).
    const memory = (this.registry.get('professionsCard') ?? {});
    this.view = {
      prof: data?.profession ?? memory.prof ?? 'herbalism',
      mode: data?.item ? 'database' : data?.profession ? 'overview' : memory.mode ?? 'overview',
      recipeFilter: 'all',
      category: {},
      recipeId: null,
      recipePage: 0,
      sitePage: 0,
      siteId: null,
      query: '',
      dbFilter: 'all',
      dbPage: 0,
      itemId: data?.item ?? memory.itemId ?? null,
      usePage: 0
    };

    drawCardFrame(this);
    uiTitle(this, P.x + 150, P.y + 38, 'Dovednosti', { icon: 'anvil', size: 34 });
    this.headerText = cardText(this, P.x + P.w - 294, P.y + 46, '', { size: 20, color: '#cfe2f5', originX: 1 });
    // Zpět (i klávesa Enter): o krok zpět v historii karty až do stavu při otevření.
    this.history = [];
    this.ready = false;
    this.backButton = cardButton(this, null, P.x + P.w - 270, P.y + 30, 180, 56, 'Zpět (Enter)', () => this.back(), { size: 20 });

    // Profese vlevo + Databáze.
    // Dlaždice s ikonou, úrovní a tenkým pruhem XP.
    this.profButtons = PROFS.map((prof, i) =>
      this.profTile(LEFT.x, LEFT.y + i * 76, LEFT.w, 68, prof.icon, prof.label, () => this.selectProf(prof.id)));
    this.dbButton = this.profTile(LEFT.x, LEFT.y + PROFS.length * 76 + 14, LEFT.w, 68, 'book', 'Databáze předmětů', () => this.setMode('database'));

    // Záložky profese.
    this.subButtons = {
      overview: cardButton(this, null, R.x, R.y, 220, 56, 'Přehled', () => this.setMode('overview'), { size: 21 }),
      recipes: cardButton(this, null, R.x + 236, R.y, 220, 56, 'Recepty', () => this.setMode('recipes'), { size: 21 }),
      sites: cardButton(this, null, R.x + 472, R.y, 220, 56, 'Naleziště', () => this.setMode('sites'), { size: 21 })
    };
    Object.values(this.subButtons).forEach((button, i) => { button.left = R.x + i * 236; });
    this.content = this.add.container(0, 0);

    this.input.on('wheel', (pointer, objects, dx, dy) => this.onWheel(pointer, dy));

    cardCloseButton(this, () => this.closeCard());
    const tabBar = createCardTabBar(this, 'crafting', {
      onClose: () => this.closeCard(),
      state: this.state,
      returnScene: this.returnScene,
      storageAccess: this.storageAccess,
      beforeLeave: () => this.remember()
    });
    this.tabBar = tabBar;
    if (data?.animateIn) slideCardIn(this, { hide: tabBar.objects });

    this.onKey = (event) => this.handleKey(event);
    this.input.keyboard.on('keydown', this.onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.off('keydown', this.onKey));
    if (data?.item) this.openItem(data.item);
    else this.render();
    this.ready = true;
  }

  // Historie: před každým přechodem se uloží kopie zobrazení; Zpět ji obnoví.
  push() {
    if (!this.ready) return;
    this.history.push(JSON.parse(JSON.stringify(this.view)));
    if (this.history.length > 60) this.history.shift();
  }

  back() {
    const previous = this.history.pop();
    if (!previous) return;
    this.view = previous;
    this.render();
  }

  remember() {
    this.registry.set('professionsCard', { prof: this.view.prof, mode: this.view.mode, itemId: this.view.itemId });
    SaveSystem.save(this.state);
  }

  // ------------------------------------------------------------ navigace

  selectProf(id) {
    if (this.view.prof === id && this.view.mode !== 'database') return;
    this.push();
    this.view.prof = id;
    this.view.recipeId = null;
    this.view.recipePage = 0;
    this.view.siteId = null;
    this.view.sitePage = 0;
    if (this.view.mode === 'database' || !this.modeAvailable(this.view.mode)) this.view.mode = 'overview';
    this.render();
  }

  setMode(mode) {
    if (!this.modeAvailable(mode) || mode === this.view.mode) return;
    this.push();
    this.view.mode = mode;
    this.render();
  }

  modeAvailable(mode) {
    if (mode === 'database' || mode === 'overview') return true;
    if (mode === 'recipes') return Boolean(RECIPE_BOOKS[this.view.prof]);
    if (mode === 'sites') return GATHERING.has(this.view.prof);
    return false;
  }

  openItem(itemId) {
    // (Při otevření z inventáře je zobrazení už nastavené na předmět – i tak vykreslit.)
    if (this.ready && this.view.mode === 'database' && this.view.itemId === itemId) return;
    this.push();
    this.view.mode = 'database';
    this.view.itemId = itemId;
    this.view.usePage = 0;
    // Stránka seznamu, na které předmět je (při aktuálním hledání; jinak hledání zrušit).
    let list = searchItems(this.view.query, this.view.dbFilter);
    if (!list.some((it) => it.id === itemId)) {
      this.view.query = '';
      this.view.dbFilter = 'all';
      list = searchItems('', 'all');
    }
    this.view.dbPage = Math.max(0, Math.floor(list.findIndex((it) => it.id === itemId) / 11));
    this.render();
  }

  openRecipe(prof, recipe) {
    this.push();
    this.view.prof = prof;
    this.view.mode = 'recipes';
    this.view.recipeFilter = 'all';
    if (this.view.category[prof] !== ALL_RECIPES) this.view.category[prof] = recipe.category; // ve „Vše“ zůstat
    this.view.recipeId = recipe.id;
    const list = this.recipeList();
    this.view.recipePage = Math.max(0, Math.floor(list.findIndex((r) => r.id === recipe.id) / PAGE));
    this.render();
  }

  handleKey(event) {
    if (event.repeat && event.key !== 'Backspace') return;
    if (event.code === 'Escape') {
      if (this.sourcesPopup) { this.closeAllSources(); return; }
      this.closeCard();
      return;
    }
    // Enter (Return) = Zpět; Backspace maže hledaný text v Databázi.
    if (event.code === 'Enter' || event.code === 'NumpadEnter') {
      if (!event.repeat) this.back();
      return;
    }
    if (event.key === 'Backspace') {
      if (this.view.mode === 'database' && this.view.query) {
        this.view.query = this.view.query.slice(0, -1);
        this.view.dbPage = 0;
        this.render();
      }
      return;
    }
    if (this.view.mode !== 'database') return;
    if (event.key.length === 1 && /[\p{L}\p{N} \-']/u.test(event.key) && this.view.query.length < 24) {
      this.view.query += event.key;
    } else {
      return;
    }
    this.view.dbPage = 0;
    this.render();
  }

  onWheel(pointer, dy) {
    const step = dy > 0 ? 1 : -1;
    if (this.view.mode === 'recipes' && pointer.x > C.x + 270 && pointer.x < C.x + 800) this.turn('recipePage', step, this.recipeList().length, PAGE);
    else if (this.view.mode === 'sites' && pointer.x < C.x + 560) this.turn('sitePage', step, this.siteList().length, 11);
    else if (this.view.mode === 'database' && pointer.x < C.x + 600) this.turn('dbPage', step, searchItems(this.view.query, this.view.dbFilter).length, 11);
  }

  turn(key, step, total, size) {
    const pages = Math.max(1, Math.ceil(total / size));
    const page = Phaser.Math.Clamp(this.view[key] + step, 0, pages - 1);
    if (page === this.view[key]) return;
    this.view[key] = page;
    this.render();
  }

  // ------------------------------------------------------------ vykreslení

  level(id) {
    return this.state.professions?.[id]?.level ?? 1;
  }

  render() {
    this.content.removeAll(true);
    const v = this.view;
    PROFS.forEach((prof, i) => {
      const tile = this.profButtons[i];
      const data = this.state.professions?.[prof.id];
      if (!data) tile.setInfo('', null);
      else tile.setInfo(String(data.level ?? 1), data.level >= 100 ? 1 : (data.exp ?? 0) / Math.max(1, data.next ?? 1));
      tile.setActive(v.mode !== 'database' && v.prof === prof.id);
      tile.setNew(newRecipeCount(this.state, prof.id) > 0);
    });
    this.dbButton.setActive(v.mode === 'database');
    this.backButton.setDisabled(this.history.length === 0);
    // Záložky profese vedle sebe (bez mezery za chybějící záložkou).
    let slot = 0;
    for (const [mode, button] of Object.entries(this.subButtons)) {
      const available = v.mode !== 'database' && this.modeAvailable(mode);
      if (available) {
        const target = R.x + slot * 236;
        for (const o of button.objects) o.x += target - button.left;
        button.left = target;
        slot += 1;
      }
      for (const o of button.objects) o.setVisible(available);
      button.setActive(v.mode === mode);
    }
    // Recepty: hvězdička, když má zvolená profese nové recepty.
    const recipesLabel = this.subButtons.recipes.objects.find((o) => o.type === 'Text');
    recipesLabel?.setText(v.mode !== 'database' && newRecipeCount(this.state, v.prof) > 0 ? 'Recepty ★' : 'Recepty');
    const prof = PROF_BY_ID[v.prof];
    this.headerText.setText(v.mode === 'database' ? 'Databáze předmětů' : `${prof.label} · úroveň ${this.level(prof.id)}`);

    if (v.mode === 'database') this.renderDatabase();
    else if (v.mode === 'recipes') this.renderRecipes();
    else if (v.mode === 'sites') this.renderSites();
    else this.renderOverview();
  }

  // Pomocníci pro obsah (vše jde do this.content a při překreslení se zničí).
  text(x, y, value, options = {}) {
    const t = cardText(this, x, y, value, options);
    this.content.add(t);
    return t;
  }

  button(x, y, w, h, label, onClick, options = {}) {
    const b = cardButton(this, null, x, y, w, h, label, onClick, options);
    this.content.add(b.objects);
    return b;
  }

  // Panel detailu: tmavý, tenký zlatavý okraj a jemná vnitřní linka.
  section(x, y, w, h) {
    const g = this.add.graphics();
    roundBox(g, x, y, w, h, 0x08111d, 0.85, 0x8a6a30, 0.9, 1.5, 12);
    g.lineStyle(1, LOOK.gold, 0.16).strokeRoundedRect(x + 6, y + 6, w - 12, h - 12, 9);
    this.content.add(g);
    return g;
  }

  // Nadpis sekce se zlatou linkou až k pravému okraji. Vrací výšku textu.
  heading(x, y, w, value, options = {}) {
    const t = this.text(x, y, value, { size: 21, bold: true, color: '#ffe7ae', ...options });
    const g = this.add.graphics();
    g.lineStyle(1.5, LOOK.gold, 0.4).lineBetween(x + t.width + 14, y + t.height / 2 + 1, x + w, y + t.height / 2 + 1);
    this.content.add(g);
    return t.height;
  }

  // Ikona předmětu v rámečku barvy vzácnosti.
  iconFrame(itemId, cx, cy, size) {
    const item = getItem(itemId);
    const g = this.add.graphics();
    const half = size / 2 + 8;
    roundBox(g, cx - half, cy - half, half * 2, half * 2, 0x05080c, 0.85, hexColor(rarityColor(item)), 0.9, 2, 10);
    this.content.add(g);
    this.icon(itemId, cx, cy, size);
  }

  // Dlaždice profese vlevo (zůstává po celou dobu karty).
  profTile(x, y, w, h, iconKey, label, onClick) {
    const g = this.add.graphics();
    const key = `nu-icon-${iconKey}`;
    const icon = this.textures.exists(key) ? this.add.image(x + 38, y + h / 2, key) : null;
    icon?.setScale(42 / Math.max(icon.width, icon.height));
    const name = cardText(this, x + 70, y + h / 2 - 6, label, { size: 21, bold: true, originY: 0.5 });
    const level = cardText(this, x + w - 16, y + h / 2 - 6, '', { size: 22, bold: true, color: '#ffd76a', originX: 1, originY: 0.5 });
    const bar = this.add.graphics();
    const zone = this.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
    const tile = { active: false, hover: false, ratio: null };
    const draw = () => {
      drawTile(g, x, y, w, h, tile);
      name.setColor(tile.active ? '#ffe7ae' : '#e8dcc0');
      if (tile.ratio == null) name.setY(y + h / 2);
      bar.clear();
      if (tile.ratio != null) {
        const bx = x + 70;
        const bw = w - 86;
        const by = y + h - 17;
        bar.fillStyle(0x05080c, 0.95).fillRoundedRect(bx, by, bw, 7, 3);
        if (tile.ratio > 0) bar.fillStyle(0xffc94a, 1).fillRoundedRect(bx, by, Math.max(7, bw * Math.min(1, tile.ratio)), 7, 3);
      }
    };
    zone.on('pointerover', () => { tile.hover = true; draw(); });
    zone.on('pointerout', () => { tile.hover = false; draw(); });
    zone.on('pointerdown', onClick);
    // Zlatá hvězdička za názvem: profese má nově odemčené recepty (NewRecipeSystem).
    const star = cardText(this, x + 70, y + h / 2 - 6, '★', { size: 22, bold: true, color: '#ffd23a', originY: 0.5 }).setVisible(false);
    tile.setNew = (value) => star.setPosition(name.x + name.width + 8, name.y).setVisible(Boolean(value));
    tile.setActive = (value) => { tile.active = value; draw(); };
    tile.setInfo = (value, ratio) => { level.setText(value); tile.ratio = ratio; name.setY(y + h / 2 - 6); draw(); };
    draw();
    return tile;
  }

  icon(itemId, x, y, size) {
    const item = getItem(itemId);
    const key = item?.icon ? itemIconKey(item.icon) : null;
    if (!key || !this.textures.exists(key)) return null;
    const image = this.add.image(x, y, key).setOrigin(0.5);
    image.setScale(size / Math.max(image.width, image.height));
    this.content.add(image);
    return image;
  }

  // Klikací řádek seznamu: tmavý, pod myší světlejší se zlatavým okrajem, vybraný zlatý.
  listRow(x, y, w, h, selected, onClick) {
    const g = this.add.graphics();
    drawTile(g, x, y, w, h, { active: selected, radius: 8 });
    this.content.add(g);
    const zone = this.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => drawTile(g, x, y, w, h, { active: selected, hover: true, radius: 8 }));
    zone.on('pointerout', () => drawTile(g, x, y, w, h, { active: selected, radius: 8 }));
    zone.on('pointerdown', onClick);
    this.content.add(zone);
  }

  // Odkaz (text, který po kliknutí někam skočí).
  link(x, y, value, onClick, options = {}) {
    const t = this.text(x, y, value, { size: 19, color: '#8fd3ff', ...options });
    t.setInteractive({ useHandCursor: true });
    t.on('pointerover', () => t.setColor('#ffe7ae'));
    t.on('pointerout', () => t.setColor(options.color ?? '#8fd3ff'));
    t.on('pointerdown', onClick);
    return t;
  }

  // Řádek z textů a odkazů za sebou (každá část klikací zvlášť). Když se nevejde, zalomí se
  // před částí, která přetéká; s fit: true zůstane na jednom řádku a celý se zmenší.
  // Vrací { height, objects }.
  flow(x, y, w, parts, options = {}) {
    const size = options.size ?? 18;
    const lineH = options.lineH ?? size + 10;
    const objects = parts.map((part) => (part.onClick
      ? this.link(0, 0, part.text, part.onClick, { size, ...(part.color ? { color: part.color } : {}) })
      : this.text(0, 0, part.text, { size, color: part.color ?? options.color ?? '#dbe6f3' })));
    if (options.fit) {
      const total = objects.reduce((s, o) => s + o.width, 0);
      const k = total > w ? w / total : 1;
      let cx = x;
      for (const o of objects) { o.setScale(k).setPosition(cx, y); cx += o.width * k; }
      return { height: lineH, objects };
    }
    let cx = x;
    let cy = y;
    for (const o of objects) {
      if (cx > x && cx + o.width > x + w) {
        cx = x + (options.indent ?? 0);
        cy += lineH;
        if (/^\s/.test(o.text)) o.setText(o.text.trimStart()); // nový řádek nezačíná mezerou
      }
      if (o.width > w) o.setScale(w / o.width);
      o.setPosition(cx, cy);
      cx += o.width * o.scaleX;
    }
    return { height: cy - y + lineH, objects };
  }

  // Části pro „Drop: monstrum, monstrum“ – každé monstrum vede do Bestiáře.
  dropParts(source, after = null) {
    const parts = [{ text: `• ${tr('Drop:')} ` }];
    (source.species ?? []).forEach((id, i) => {
      if (i > 0) parts.push({ text: ', ' });
      parts.push({ text: speciesName(id), onClick: SPECIES_NAME[id] ? () => { after?.(); this.openMonster(id); } : null });
    });
    return parts;
  }

  // Monstrum z dropu → karta Bestiář s vybraným druhem.
  openMonster(speciesId) {
    this.remember();
    this.closing = true;
    this.scene.stop();
    this.scene.launch('Bestiary', { state: this.state, returnScene: this.returnScene, storageAccess: this.storageAccess, species: speciesId });
    this.scene.bringToTop('Bestiary');
  }

  // Šipka stránky jako v inventáři (zlatá, pod myší světlejší, nedostupná průhledná).
  arrow(cx, cy, dir, enabled, onClick) {
    const w = 44;
    const h = 76;
    if (this.textures.exists(arrowKey(dir, 'normal'))) {
      const image = this.add.image(cx, cy, arrowKey(dir, 'normal')).setDisplaySize(w, h).setAlpha(enabled ? 1 : 0.3);
      this.content.add(image);
      if (!enabled) return;
      const zone = this.add.zone(cx - w / 2 - 10, cy - h / 2, w + 20, h).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => image.setTexture(arrowKey(dir, 'hover')).setDisplaySize(w, h));
      zone.on('pointerout', () => image.setTexture(arrowKey(dir, 'normal')).setDisplaySize(w, h));
      zone.on('pointerdown', onClick);
      this.content.add(zone);
      return;
    }
    this.button(cx - 45, cy - 27, 90, 54, dir === 'left' ? '<' : '>', onClick, { size: 21, disabled: !enabled });
  }

  pager(x, y, w, key, total, size) {
    const pages = Math.max(1, Math.ceil(total / size));
    if (pages <= 1) return;
    const page = this.view[key];
    this.arrow(x + 30, y + 27, 'left', page > 0, () => this.turn(key, -1, total, size));
    this.arrow(x + w - 30, y + 27, 'right', page < pages - 1, () => this.turn(key, 1, total, size));
    this.text(x + w / 2, y + 27, `${page + 1} / ${pages}`, { size: 19, color: '#9fb3c8', originX: 0.5, originY: 0.5 });
  }

  // ------------------------------------------------------------ Diplomacie

  // Přehled Diplomacie: úroveň a XP, zdroje XP, odemykání funkcí, vlastní obchody.
  renderDiplomacy(x, y) {
    normalizeDiplomacy(this.state);
    const data = this.state.professions.diplomacy;
    const tier = diplomacyTier(data.level);
    const w = C.w - 60;
    this.text(x, y, 'Diplomacie', { size: 32, bold: true, color: '#ffe7ae' });
    this.text(x + w, y + 8, tr('Třída {n} – {name}', { n: tier.tier, name: tr(tier.name) }), { size: 22, bold: true, color: '#ffd76a', originX: 1 });
    this.text(x, y + 50, `Úroveň ${data.level}`, { size: 22, bold: true, color: '#f3e4bd' });
    const bar = uiProgressBar(this, x + 150, y + 58, 560, 18, 0xffc94a);
    bar.set(data.level >= 100 ? 1 : data.exp / Math.max(1, data.next));
    this.content.add(bar.objects);
    this.text(x + 730, y + 52, data.level >= 100 ? 'Maximální úroveň' : `${Math.round(data.exp)} / ${data.next} XP`, { size: 20, color: '#cfe2f5' });

    this.text(x, y + 104, 'Jak získat XP', { size: 24, bold: true, color: '#ffe7ae' });
    [
      'Obchod: každý předmět má vlastní XP hodnotu (podle ceny a vzácnosti) – prodej i nákup u NPC (nákup za polovinu),',
      '   prodej ve vlastním obchodě. Počítá se položka, ne kus; opakovaný obchod stejného předmětu v jednom dni slábne.',
      `Splněný úkol: ${DIPLOMACY_XP.quest * SKILL_XP_RATE} XP (jednou za každý úkol).`,
      `Nový rozhovor s obyvatelem: ${DIPLOMACY_XP.newDialog * SKILL_XP_RATE} XP. Když už NPC nemá nic nového, XP se nepřidává.`
    ].forEach((line, i) => this.text(x, y + 144 + i * 32, line, { size: 19, color: '#dbe6f3' }));

    this.text(x, y + 290, 'Odemykání funkcí', { size: 24, bold: true, color: '#ffe7ae' });
    DIPLOMACY_UNLOCKS.forEach((u, i) => {
      const col = i < 6 ? 0 : 1;
      const row = i % 6;
      const reached = data.level >= u.level;
      const color = !u.ready ? '#8a96a2' : reached ? '#7fd67a' : '#f3e4bd';
      this.text(x + col * 620, y + 330 + row * 32, `${u.level}: ${u.text}${u.ready ? '' : ' (další etapa)'}`, { size: 19, color });
    });

    const shops = ownedShops(this.state);
    this.text(x, y + 540, 'Vlastní provozovny', { size: 24, bold: true, color: '#ffe7ae' });
    if (!shops.length) {
      const offer = Object.values(PROPERTIES)[0];
      this.text(x, y + 580, offer ? tr('Žádná. {name} ({type}) koupíš u starosty Edrica od Diplomacie {level}.', { name: tr(offer.name), type: tr(PROPERTY_TYPES[offer.type].name), level: PROPERTY_TYPES[offer.type].level }) : 'Žádná.', { size: 19, color: '#dbe6f3' });
    }
    shops.forEach((shop, i) => {
      this.text(x, y + 580 + i * 32, tr('{name} ({type}) – {state} · tržby celkem {revenue} · reputace {rep}', { name: tr(shop.name), type: tr(PROPERTY_TYPES[shop.type].name), state: tr(shop.open ? 'otevřeno' : 'zavřeno'), revenue: goldText(shop.stats.revenue), rep: Math.round(shop.reputation) }), { size: 19, color: '#dbe6f3' });
    });
  }

  // ------------------------------------------------------------ Přehled

  renderOverview() {
    const prof = PROF_BY_ID[this.view.prof];
    this.section(C.x, C.y, C.w, C.h);
    const x = C.x + 30;
    let y = C.y + 24;
    if (prof.id === 'diplomacy') {
      this.renderDiplomacy(x, y);
      return;
    }

    const data = this.state.professions[prof.id];
    const cls = this.classOf(prof);
    const w = C.w - 60;
    // Hlavička: velká ikona v rámečku, název, třída a pruh XP.
    const head = this.add.graphics();
    roundBox(head, x, y, 92, 92, 0x05080c, 0.85, LOOK.gold, 0.9, 2, 14);
    this.content.add(head);
    const key = `nu-icon-${prof.icon}`;
    if (this.textures.exists(key)) {
      const img = this.add.image(x + 46, y + 46, key);
      img.setScale(66 / Math.max(img.width, img.height));
      this.content.add(img);
    }
    this.text(x + 116, y + 2, `${prof.label}`, { size: 32, bold: true, color: '#ffe7ae' });
    this.text(x + w, y + 8, tr('Třída {n} – {name}', { n: cls.id, name: tr(cls.name) }), { size: 22, bold: true, color: '#ffd76a', originX: 1 });
    this.text(x + 116, y + 48, `Úroveň ${data.level}`, { size: 22, bold: true, color: '#f3e4bd' });
    const bar = uiProgressBar(this, x + 260, y + 56, 560, 18, 0xffc94a);
    bar.set(data.level >= 100 ? 1 : data.exp / Math.max(1, data.next));
    this.content.add(bar.objects);
    this.text(x + 840, y + 50, data.level >= 100 ? 'Maximální úroveň' : `${data.exp} / ${data.next} XP`, { size: 20, color: '#cfe2f5' });
    y += 116;

    // Shrnutí jako „štítky“ (číslo + popis).
    let cx = x;
    for (const line of this.summaryLines(prof)) {
      for (const part of line.split(' · ')) {
        const label = cardText(this, 0, 0, part, { size: 19, color: '#dbe6f3' });
        const cw = label.width + 32;
        if (cx + cw > x + w) { cx = x; y += 54; }
        const chip = this.add.graphics();
        roundBox(chip, cx, y, cw, 44, LOOK.fill, 0.9, LOOK.line, 0.9, 1.5, 22);
        label.setPosition(cx + 16, y + 22).setOrigin(0, 0.5);
        this.content.add([chip, label]);
        cx += cw + 12;
      }
    }
    y += 62; // (menší mezery: obsah s 3 specializacemi se vejde nad spodní rám)

    y += this.heading(x, y, w, 'Kde se profese dělá') + 12;
    for (const line of WHERE[prof.id] ?? []) {
      this.text(x + 16, y, `• ${line}`, { size: 19, color: '#dbe6f3', wrap: 1220 });
      y += 28;
    }
    y += 8;

    // Specializace (Těžba, Sběr bylin) / Řemeslník (Kovářství, Řemeslnictví).
    if (prof.id === 'mining' || prof.id === 'herbalism') {
      y = this.renderSpecializations(prof, x, y);
    } else if (prof.id === 'smithing' || prof.id === 'crafting') {
      const craftsman = this.state.talentProgress?.specialization === 'crafting';
      this.heading(x, y, C.w - 60, 'Specializace');
      this.text(x + 16, y + 40, craftsman
        ? 'Řemeslník (talenty): výbava z Kovářství a Řemeslnictví dává o 20 % vyšší bonusy.'
        : 'Talentová specializace Řemeslník zvýší bonusy vyrobené výbavy o 20 %.', { size: 19, color: craftsman ? '#7fd67a' : '#9fb3c8', wrap: 1220 });
      y += 80;
    }

    // Aktivní účinky (lektvary, cestovní předměty).
    const effects = Object.values(this.state.alchemyEffects ?? {}).filter((e) => e && (e.until > Date.now() || e.battlesLeft > 0));
    if (effects.length && y < C.y + C.h - 70) {
      this.heading(x, y, C.w - 60, 'Aktivní účinky');
      const list = effects.map((e) => `${e.name ?? 'Účinek'} (${e.until > Date.now() ? `${Math.ceil((e.until - Date.now()) / 60000)} min` : `${e.battlesLeft} soubojů`})`).join(' · ');
      this.text(x + 16, y + 36, list, { size: 19, color: '#7fd67a', wrap: 1220 });
    }
  }

  classOf(prof) {
    const level = this.level(prof.id);
    if (prof.id === 'mining') return miningClass(level);
    if (prof.id === 'herbalism') return herbClass(level);
    if (prof.id === 'crafting') return craftingClass(level);
    const base = craftingClass(level);
    const names = { III: prof.master, VI: `Legendární ${prof.master.toLowerCase()}` };
    return { ...base, name: names[base.id] ?? base.name };
  }

  summaryLines(prof) {
    const book = RECIPE_BOOKS[prof.id];
    if (book) {
      const level = book.level(this.state);
      const known = book.all.filter((r) => book.known(this.state, r));
      const open = known.filter((r) => r.level <= level);
      const can = open.filter((r) => this.missing(prof.id, r) === 0);
      const made = Object.keys(this.state[prof.id]?.made ?? {}).length;
      return [
        `Receptů: ${book.all.length} · známých ${known.length} · dostupných na tvé úrovni ${open.length} · ze surovin v inventáři ${can.length}`,
        ...(made ? [`Vyrobeno různých receptů: ${made}`] : [])
      ];
    }
    if (prof.id === 'fishing') {
      const species = Object.keys(this.state.fishing.log).filter((id) => this.state.fishing.log[id] > 0).length;
      return [`Lokalit: ${LOCATIONS.length} · ulovených druhů: ${species} · úlovků celkem: ${Object.values(this.state.fishing.log).reduce((s, n) => s + n, 0)}`];
    }
    if (prof.id === 'mining') {
      const sites = [...DEPOSITS, ...SPECIAL_DEPOSITS];
      const mined = sites.filter((d) => this.state.mining.log[d.id] > 0).length;
      return [`Nalezišť: ${sites.length} · vytěžených: ${mined} · těžeb celkem: ${Object.values(this.state.mining.log).reduce((s, n) => s + n, 0)}`];
    }
    if (prof.id === 'herbalism') {
      const herbs = Object.keys(this.state.herbalism.log).filter((id) => this.state.herbalism.log[id] > 0).length;
      return [`Nalezišť: ${HERB_SITES.length + SPECIAL_HERB_SITES.length} · herbář: ${herbs} druhů · nasbíráno celkem: ${Object.values(this.state.herbalism.log).reduce((s, n) => s + n, 0)} ks`];
    }
    return [];
  }

  renderSpecializations(prof, x, y) {
    const mining = prof.id === 'mining';
    const specs = mining ? MINING_SPECIALIZATIONS : HERB_SPECIALIZATIONS;
    const rules = mining ? MINING_RULES : HERB_RULES;
    const current = mining ? this.state.mining.specialization : this.state.herbalism.specialization;
    const unlocked = this.level(prof.id) >= rules.specializationLevel;
    y += this.heading(x, y, C.w - 60, `Specializace${unlocked ? (current ? ` (změna stojí ${rules.specializationChangeCost} zlata)` : ' – zvol jednu') : ` – odemkne se na úrovni ${rules.specializationLevel}`}`) + 14;
    for (const spec of specs) {
      const chosen = spec.id === current;
      this.text(x + 16, y, `${spec.name}${chosen ? '  ✓' : ''}`, { size: 20, bold: true, color: chosen ? '#7fd67a' : '#f3e4bd' });
      const about = this.text(x + 16, y + 28, spec.text, { size: 18, color: '#b9c6d3', wrap: 1040, lineSpacing: -1 });
      this.button(x + 1080, y + 2, 200, 54, chosen ? 'Zvoleno' : 'Zvolit', () => withSpend(this, current ? rules.specializationChangeCost : 0, { title: `Změna specializace: ${spec.name}` }, () => {
        const result = mining ? chooseSpecialization(this.state, spec.id) : chooseHerbSpecialization(this.state, spec.id);
        cardFlash(this, result.message, result.ok ? '#7fd67a' : '#ffb3a0');
        if (result.ok) SaveSystem.save(this.state);
        this.render();
      }), { size: 20, disabled: !unlocked || chosen });
      y += Math.max(62, 28 + about.height + 8);
    }
    return y;
  }

  // ------------------------------------------------------------ Recepty

  missing(prof, recipe) {
    const book = RECIPE_BOOKS[prof];
    return Object.entries(recipe.ingredients ?? {}).reduce((sum, [key, qty]) => sum + Math.max(0, qty - book.count(this.state, key)), 0);
  }

  recipeState(prof, recipe) {
    const book = RECIPE_BOOKS[prof];
    if (!book.known(this.state, recipe)) return 'unknown';
    if (book.level(this.state) < recipe.level) return 'locked';
    return this.missing(prof, recipe) === 0 ? 'can' : 'missing';
  }

  // Podskupiny receptů, které hráč vidí (Řemeslník jen se specializací), a před nimi „Vše“.
  recipeCategories(prof) {
    const book = RECIPE_BOOKS[prof];
    const shown = book.categories.filter((c) => !c.specialization || this.state.talentProgress?.specialization === c.specialization);
    return [{ id: ALL_RECIPES, label: 'Vše' }, ...shown];
  }

  recipeList() {
    const prof = this.view.prof;
    const book = RECIPE_BOOKS[prof];
    const cats = this.recipeCategories(prof);
    const category = cats.some((c) => c.id === this.view.category[prof]) ? this.view.category[prof] : ALL_RECIPES;
    const shownIds = new Set(cats.map((c) => c.id));
    const filter = this.view.recipeFilter;
    return book.all
      .filter((r) => (category === ALL_RECIPES ? shownIds.has(r.category) : r.category === category))
      .filter((r) => {
        if (filter === 'all') return true;
        const st = this.recipeState(prof, r);
        return filter === 'locked' ? st === 'locked' || st === 'unknown' : st === filter;
      })
      .sort((a, b) => a.level - b.level);
  }

  renderRecipes() {
    const prof = this.view.prof;
    const book = RECIPE_BOOKS[prof];
    const cats = this.recipeCategories(prof);
    if (!cats.some((c) => c.id === this.view.category[prof])) this.view.category[prof] = ALL_RECIPES;
    const category = this.view.category[prof];

    RECIPE_FILTERS.forEach((f, i) => {
      const b = this.button(C.x + 640 + i * 180, R.y, 172, 56, f.label, () => {
        this.view.recipeFilter = f.id;
        this.view.recipePage = 0;
        this.render();
      }, { size: 19 });
      b.setActive(this.view.recipeFilter === f.id);
    });

    // Kategorie Řemeslník (recepty za talenty) jen pro specializaci Řemeslník.
    // „Vše“ = všechny recepty profese naráz; podskupiny pod ním fungují jako filtr.
    cats.forEach((cat, i) => {
      const y = C.y + i * 62;
      const active = cat.id === category;
      this.listRow(C.x, y, 250, 56, active, () => {
        if (active) return;
        this.view.category[prof] = cat.id;
        this.view.recipePage = 0;
        this.view.recipeId = null;
        this.render();
      });
      const fresh = newRecipeCount(this.state, prof, cat.id === ALL_RECIPES ? null : cat.id) > 0; // podskupina s novými recepty
      const label = this.text(C.x + 22, y + 28, cat.label, { size: 19, bold: true, color: active ? '#ffe7ae' : '#e8dcc0', originY: 0.5 });
      if (label.width > (fresh ? 188 : 214)) label.setScale((fresh ? 188 : 214) / label.width);
      if (fresh) this.text(C.x + 236, y + 28, '★', { size: 22, bold: true, color: '#ffd23a', originX: 1, originY: 0.5 });
    });

    const list = this.recipeList();
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    this.view.recipePage = Phaser.Math.Clamp(this.view.recipePage, 0, pages - 1);
    const shown = list.slice(this.view.recipePage * PAGE, (this.view.recipePage + 1) * PAGE);
    if (!shown.some((r) => r.id === this.view.recipeId)) this.view.recipeId = shown[0]?.id ?? null;

    const lx = C.x + 270;
    const lw = 520;
    if (!shown.length) this.text(lx + lw / 2, C.y + 40, 'Žádný recept neodpovídá filtru.', { size: 20, color: '#9fb3c8', originX: 0.5 });
    shown.forEach((recipe, i) => {
      const y = C.y + i * (ROW + 6);
      const st = this.recipeState(prof, recipe);
      const color = { can: '#7fd67a', missing: '#f3e4bd', locked: '#8d8378', unknown: '#6c7480' }[st];
      const label = { can: 'lze vyrobit', missing: 'chybí suroviny', locked: `úr. ${recipe.level}`, unknown: 'neznámý' }[st];
      this.listRow(lx, y, lw, ROW, recipe.id === this.view.recipeId, () => { if (recipe.id === this.view.recipeId) return; this.push(); this.view.recipeId = recipe.id; this.render(); });
      const tag = this.text(lx + lw - 16, y + ROW / 2, label, { size: 17, bold: true, color, originX: 1, originY: 0.5 });
      const output = recipeOutput(prof, recipe);
      const icon = output ? this.icon(output.id, lx + 34, y + ROW / 2, 36) : null;
      if (icon && (st === 'locked' || st === 'unknown')) icon.setAlpha(0.45);
      // Nově odemčený recept: zlatá hvězdička, dokud přes něj hráč nepřejede myší.
      const fresh = isNewRecipe(this.state, prof, recipe.id);
      const name = this.text(lx + 62 + (fresh ? 28 : 0), y + ROW / 2, `${recipe.level}  ${recipe.name}`, { size: 19, bold: true, color, originY: 0.5 });
      const room = lw - 94 - tag.width - (fresh ? 28 : 0);
      if (name.width > room) name.setScale(room / name.width);
      if (fresh) this.content.add(newRecipeStar(this, lx + 74, y + ROW / 2, { x: lx, y, w: lw, h: ROW }, () => {
        seeRecipe(this.state, prof, recipe.id);
        // Poslední nový recept podskupiny viděn → zhasnout hvězdičky u podskupiny, profese a Receptů.
        if (!newRecipeCount(this.state, prof, recipe.category)) this.time.delayedCall(280, () => { if (this.sys.isActive()) this.render(); });
      }));
    });
    this.pager(lx, C.y + PAGE * (ROW + 6) + 8, lw, 'recipePage', list.length, PAGE);

    const recipe = book.all.find((r) => r.id === this.view.recipeId);
    const dx = C.x + 810;
    const dw = C.w - 810;
    this.section(dx, C.y, dw, C.h);
    if (recipe) this.renderRecipeDetail(prof, recipe, dx + 24, C.y + 20, dw - 48);
  }

  renderRecipeDetail(prof, recipe, x, y, w) {
    const book = RECIPE_BOOKS[prof];
    const output = recipeOutput(prof, recipe);
    if (output) this.iconFrame(output.id, x + 36, y + 36, 52);
    const title = output
      ? this.link(x + 88, y + 8, recipe.name, () => this.openItem(output.id), { size: 26, bold: true, color: '#ffe7ae', wrap: w - 96 })
      : this.text(x + 88, y + 8, recipe.name, { size: 26, bold: true, color: '#ffe7ae', wrap: w - 96 });
    y += Math.max(90, title.height + 24);
    const add = (value, options = {}) => {
      const t = this.text(x, y, value, { size: 19, color: '#dbe6f3', wrap: w, ...options });
      y += t.height + 10;
      return t;
    };
    add(`${recipe.category === 'M' ? 'Mezivýrobek' : recipe.id} · ${book.title} ${recipe.level} · ${book.stations[recipe.station]?.name ?? ''} · ${recipe.qty} ks`, { size: 18, color: '#9fc4e6' });
    // Cena výrobku za kus a výkup u obchodníka (stejně jako v inventáři).
    const value = output ? itemValue(output.id) : 0;
    add(value ? tr('Cena: {price} / ks · výkup {sell}', { price: goldText(value), sell: goldText(sellPrice(output.id)) }) : tr('Nedá se prodat'),
      { size: 18, bold: true, color: value ? '#ffd76a' : '#8f9aa6' });
    add(book.describe(recipe.effect) || '—', { size: 19 });
    y += 6;
    y += this.heading(x, y, w, 'Suroviny (klik = databáze)') + 12;
    for (const [key, qty] of Object.entries(recipe.ingredients ?? {})) {
      const have = book.count(this.state, key);
      const ok = have >= qty;
      const ids = key.split('|');
      let cx = x;
      const mark = this.text(cx, y, `${ok ? '✓' : '✗'} ${qty}×`, { size: 19, bold: true, color: ok ? '#7fd67a' : '#ff9a8a' });
      cx += mark.width + 8;
      // Hodně náhrad (např. kterákoli kůže z monster): zalomený řádek, každá položka klikací zvlášť.
      if (ids.length > 3) {
        const parts = [{ text: `${tr('kterákoli z:')} `, color: '#cfd6de' }];
        ids.forEach((id, i) => {
          if (i > 0) parts.push({ text: ', ', color: '#cfd6de' });
          parts.push({ text: getItem(id)?.name ?? id, onClick: () => this.openItem(id) });
        });
        parts.push({ text: `  (máš ${have})`, color: '#9fb3c8' });
        y += this.flow(cx, y, w - (cx - x), parts, { size: 18, lineH: 28 }).height + 6;
        continue;
      }
      ids.forEach((id, i) => {
        if (i > 0) cx += this.text(cx, y, ' nebo ', { size: 18, color: '#9fb3c8' }).width;
        cx += this.link(cx, y, getItem(id)?.name ?? id, () => this.openItem(id)).width;
      });
      this.text(cx + 10, y, `(máš ${have})`, { size: 18, color: '#9fb3c8' });
      y += 32;
    }
    y += 6;
    add(`Původ receptu: ${book.origins[recipe.origin] ?? recipe.origin}`, { size: 17, color: '#8f9aa6' });
    add('Vyrábí se u pracoviště, karta Dovednosti recepty jen ukazuje.', { size: 17, color: '#8f9aa6' });
  }

  // ------------------------------------------------------------ Naleziště

  siteList() {
    if (this.view.prof === 'fishing') return LOCATIONS;
    if (this.view.prof === 'mining') return [...DEPOSITS, ...SPECIAL_DEPOSITS];
    return [...HERB_SITES, ...SPECIAL_HERB_SITES];
  }

  renderSites() {
    const list = this.siteList();
    const size = 11;
    const pages = Math.max(1, Math.ceil(list.length / size));
    this.view.sitePage = Phaser.Math.Clamp(this.view.sitePage, 0, pages - 1);
    const shown = list.slice(this.view.sitePage * size, (this.view.sitePage + 1) * size);
    if (!shown.some((s) => s.id === this.view.siteId)) this.view.siteId = shown[0]?.id ?? null;
    const level = this.level(this.view.prof);
    const lw = 540;
    shown.forEach((site, i) => {
      const y = C.y + i * 50;
      const open = level >= site.minLevel;
      this.listRow(C.x, y, lw, 46, site.id === this.view.siteId, () => { this.view.siteId = site.id; this.render(); });
      const tag = this.text(C.x + lw - 14, y + 23, `úr. ${site.minLevel}`, { size: 17, bold: true, color: open ? '#9fc4e6' : '#8d8378', originX: 1, originY: 0.5 });
      const name = this.text(C.x + 14, y + 23, site.name, { size: 19, bold: true, color: open ? '#f3e4bd' : '#8d8378', originY: 0.5 });
      const room = lw - 40 - tag.width;
      if (name.width > room) name.setScale(room / name.width);
    });
    this.pager(C.x, C.y + size * 50 + 8, lw, 'sitePage', list.length, size);

    const site = list.find((s) => s.id === this.view.siteId);
    const dx = C.x + lw + 20;
    const dw = C.w - lw - 20;
    this.section(dx, C.y, dw, C.h);
    if (site) this.renderSiteDetail(site, dx + 24, C.y + 20, dw - 48);
  }

  renderSiteDetail(site, x, y, w) {
    const prof = this.view.prof;
    this.text(x, y, site.name, { size: 28, bold: true, color: '#ffe7ae', wrap: w });
    y += 48;
    const extra = prof === 'fishing' ? ` · ${tr(site.water)}` : site.biome ? ` · ${tr(site.biome)}` : '';
    this.text(x, y, tr('{region}{extra} · od úrovně {level}', { region: site.region, extra, level: site.minLevel }), { size: 19, color: '#9fc4e6' });
    y += 34;
    if (prof === 'mining') {
      const times = this.state.mining.log[site.id] ?? 0;
      this.text(x, y, times ? `Vytěženo: ${times}×` : 'Zatím jsi tu netěžil.', { size: 18, color: '#9fb3c8' });
      y += 32;
    }
    y += this.heading(x, y, w, prof === 'fishing' ? 'Možné úlovky (bez návnady)' : 'Co se tu dá získat') + 14;

    const rows = this.siteRows(site);
    const total = rows.reduce((s, r) => s + (r.weight ?? 0), 0);
    for (const row of rows) {
      if (y > C.y + C.h - 40) break;
      const item = getItem(row.id);
      const known = this.isDiscovered(row.id);
      const name = known ? item?.name ?? row.id : '???';
      const t = known
        ? this.link(x + 40, y, name, () => this.openItem(row.id), { color: rarityColor(item) })
        : this.text(x + 40, y, name, { size: 19, color: '#8d8378' });
      if (known) this.icon(row.id, x + 16, y + 12, 28);
      const note = row.weight && total ? `${((row.weight / total) * 100).toFixed(1).replace('.', ',')} %` : row.note ?? '';
      this.text(x + w, y, note, { size: 18, color: '#cfd6de', originX: 1 });
      if (prof === 'fishing' && known) this.text(x + 60 + t.width, y + 2, `(uloveno ${this.state.fishing.log[row.id]}×)`, { size: 16, color: '#8f9aa6' });
      y += 34;
    }
    if (prof !== 'mining') this.text(x, C.y + C.h - 40, 'Druhy, které jsi ještě nezískal, jsou „???“.', { size: 17, color: '#8f9aa6' });
  }

  siteRows(site) {
    const prof = this.view.prof;
    if (prof === 'fishing') return Object.entries(site.table).map(([id, weight]) => ({ id, weight })).sort((a, b) => b.weight - a.weight);
    if (site.table) return [
      ...(site.guaranteed ? [{ id: site.guaranteed, note: 'zaručeně' }] : []),
      ...Object.entries(site.table).map(([id, weight]) => ({ id, weight })).sort((a, b) => b.weight - a.weight),
      ...(site.finds ?? []).map((id) => ({ id, note: 'vzácný nález' })),
      ...(site.rareFind ? [{ id: site.rareFind.id, note: 'vzácný nález' }] : [])
    ];
    return [
      { id: site.main, note: 'hlavní' },
      ...(Array.isArray(site.sides) ? site.sides : site.side ? [site.side] : []).map((id) => ({ id, note: 'vedlejší' }))
    ];
  }

  isDiscovered(itemId) {
    if (this.view.prof === 'fishing') return this.state.fishing.log[itemId] > 0;
    if (this.view.prof === 'herbalism') return !HERB_BY_ID[itemId] || this.state.herbalism.log[itemId] > 0;
    return true;
  }

  // ------------------------------------------------------------ Databáze

  renderDatabase() {
    const v = this.view;
    // Hledání: píše se rovnou na klávesnici.
    const box = this.add.graphics();
    roundBox(box, R.x, R.y, 520, 56, 0x05080c, 0.9, v.query ? LOOK.gold : 0x8a6a30, 0.9, 2, 28);
    this.content.add(box);
    this.text(R.x + 24, R.y + 28, v.query ? `${v.query}|` : 'Hledat: piš na klávesnici…', { size: 20, color: v.query ? '#fff4d6' : '#8f9aa6', originY: 0.5 });
    if (v.query) this.button(R.x + 530, R.y, 120, 56, 'Smazat', () => { v.query = ''; v.dbPage = 0; this.render(); }, { size: 19 });
    DATABASE_FILTERS.forEach((f, i) => {
      const b = this.button(R.x + 660 + i * 132, R.y, 124, 56, f.label, () => { v.dbFilter = f.id; v.dbPage = 0; this.render(); }, { size: 20 });
      b.setActive(v.dbFilter === f.id);
    });

    const list = searchItems(v.query, v.dbFilter);
    const size = 11;
    const pages = Math.max(1, Math.ceil(list.length / size));
    v.dbPage = Phaser.Math.Clamp(v.dbPage, 0, pages - 1);
    const shown = list.slice(v.dbPage * size, (v.dbPage + 1) * size);
    if (!v.itemId || !list.some((it) => it.id === v.itemId)) v.itemId = shown[0]?.id ?? null;
    const lw = 580;
    if (!shown.length) this.text(C.x + lw / 2, C.y + 40, 'Nic nenalezeno.', { size: 20, color: '#9fb3c8', originX: 0.5 });
    shown.forEach((item, i) => {
      const y = C.y + i * 50;
      this.listRow(C.x, y, lw, 46, item.id === v.itemId, () => { if (item.id === this.view.itemId) return; this.push(); this.view.itemId = item.id; this.view.usePage = 0; this.render(); });
      this.icon(item.id, C.x + 28, y + 23, 34);
      const name = this.text(C.x + 56, y + 23, item.name, { size: 19, bold: true, color: rarityColor(item), originY: 0.5 });
      if (name.width > lw - 70) name.setScale((lw - 70) / name.width);
    });
    this.pager(C.x, C.y + size * 50 + 8, lw, 'dbPage', list.length, size);
    this.text(C.x + lw / 2, C.y + size * 50 + 70, `${list.length} předmětů`, { size: 17, color: '#8f9aa6', originX: 0.5 });

    const dx = C.x + lw + 20;
    const dw = C.w - lw - 20;
    this.section(dx, C.y, dw, C.h);
    const item = getItem(v.itemId);
    if (item) this.renderItemDetail(item, dx + 24, C.y + 20, dw - 48);
  }

  renderItemDetail(item, x, y, w) {
    this.iconFrame(item.id, x + 40, y + 40, 60);
    this.text(x + 100, y + 4, item.name, { size: 28, bold: true, color: rarityColor(item), wrap: w - 106 });
    // Cena podle hodnoty předmětu (stejná jako v inventáři) a výkup u obchodníka.
    const value = itemValue(item.id);
    this.text(x + 100, y + 46, `${tr((RARITY[item.rarity] ?? RARITY.common).label)}${value ? tr(' · cena {price} · výkup {sell}', { price: goldText(value), sell: goldText(sellPrice(item.id)) }) : tr(' · nedá se prodat')}${tr(' · máš {n}', { n: this.countOf(item.id) })}`, { size: 18, color: '#9fc4e6' });
    y += 100;
    const desc = this.text(x, y, item.description ?? '', { size: 18, color: '#dbe6f3', wrap: w });
    y += desc.height + 16;

    // Odkud.
    const sources = itemSources(item.id);
    y += this.heading(x, y, w, 'Kde získat') + 10;
    if (!sources.length) {
      this.text(x + 16, y, 'Zatím ve hře nezískatelné (příběh, úkol nebo připravovaný obsah).', { size: 18, color: '#9fb3c8', wrap: w - 16 });
      y += 30;
    }
    const maxSources = 5;
    this.sourcesAnchor = { x: x + 16, y, w: w - 16 }; // kde začíná seznam (rozbalení na místě)
    for (const source of sources.slice(0, maxSources)) {
      if (source.kind === 'recipe') this.link(x + 16, y, `• ${source.text}`, () => this.openRecipe(source.prof, source.recipe), { size: 18, wrap: w - 16 });
      else if (source.kind === 'drop' && source.species?.length) { y += this.flow(x + 16, y, w - 16, this.dropParts(source), { size: 18, lineH: 28, indent: 14 }).height - 28; }
      else this.text(x + 16, y, `• ${source.text}`, { size: 18, color: '#dbe6f3', wrap: w - 16 });
      y += 28;
    }
    if (sources.length > maxSources) {
      // Rozklik: tabulka všech nalezišť přes kartu.
      this.link(x + 16, y, `… a dalších ${sources.length - maxSources} míst – zobrazit všechna ▸`, () => this.showAllSources(item), { size: 18 });
      y += 30;
    }
    y += 12;

    // Použití v receptech (stránkované).
    const uses = itemUses(item.id);
    y += this.heading(x, y, w, `Používá se v receptech (${uses.length})`) + 12;
    if (!uses.length) {
      this.text(x + 16, y, 'V žádném receptu.', { size: 18, color: '#9fb3c8' });
      return;
    }
    const room = Math.max(3, Math.floor((C.y + C.h - 80 - y) / 30));
    const pages = Math.ceil(uses.length / room);
    this.view.usePage = Phaser.Math.Clamp(this.view.usePage, 0, pages - 1);
    for (const use of uses.slice(this.view.usePage * room, (this.view.usePage + 1) * room)) {
      const book = RECIPE_BOOKS[use.prof];
      this.link(x + 16, y, `• ${book.title} ${use.recipe.level}: ${use.recipe.name} – ${use.qty}×${use.alternative ? ' (nebo náhrada)' : ''}`,
        () => this.openRecipe(use.prof, use.recipe), { size: 18, wrap: w - 16 });
      y += 30;
    }
    if (pages > 1) {
      const by = C.y + C.h - 70;
      this.arrow(x + 30, by + 27, 'left', this.view.usePage > 0, () => { this.view.usePage -= 1; this.render(); });
      this.arrow(x + 270, by + 27, 'right', this.view.usePage < pages - 1, () => { this.view.usePage += 1; this.render(); });
      this.text(x + 150, by + 27, `${this.view.usePage + 1} / ${pages}`, { size: 19, color: '#9fb3c8', originX: 0.5, originY: 0.5 });
    }
  }

  // Rozbalení „… a dalších N míst“ přímo na místě: první naleziště zůstanou, kde byla, a celý
  // seznam se rozbalí dolů přes ostatní obsah karty (panel nad kartou). Když se nevejde, pokračuje
  // druhým sloupcem. Recepty jdou rozkliknout. Klik mimo, „Skrýt ▴“ nebo Esc seznam sbalí.
  showAllSources(item) {
    this.closeAllSources();
    const anchor = this.sourcesAnchor;
    if (!anchor) return;
    const sources = itemSources(item.id);
    const objects = [];
    // text()/link() vkládají do this.content (pod panelem) – rozbalený seznam má být nad ním.
    const own = (o) => { if (o.parentContainer) { o.parentContainer.remove(o); this.add.existing(o); } return o; };
    const rowH = 28;
    const bottom = C.y + C.h - 20;
    const fitRows = Math.max(5, Math.floor((bottom - anchor.y - 50) / rowH));
    const cols = sources.length > fitRows ? 2 : 1;
    const rows = Math.ceil(sources.length / cols);
    const colW = anchor.w;
    const px = anchor.x - 14;
    const py = anchor.y - 10;
    const pw = cols * colW + 28;
    const ph = rows * rowH + 56;
    // Klik mimo seznam ho sbalí (průhledná vrstva přes celou kartu).
    const catcher = this.add.rectangle(0, 0, 1920, 1080, 0x000000, 0.001).setOrigin(0).setDepth(5000).setInteractive();
    catcher.on('pointerdown', () => this.closeAllSources());
    objects.push(catcher);
    const panel = nineImage(this, 'nu-panel', px, py, pw, ph, 0.5);
    if (panel) objects.push(panel.setDepth(5001).setInteractive());
    sources.forEach((source, i) => {
      const col = Math.floor(i / rows);
      const row = i % rows;
      const tx = anchor.x + col * colW;
      const ty = anchor.y + row * rowH;
      if (source.kind === 'drop' && source.species?.length) {
        const row = this.flow(tx, ty, colW - 16, this.dropParts(source, () => this.closeAllSources()), { size: 18, fit: true });
        for (const o of row.objects) objects.push(own(o).setDepth(5002));
        return;
      }
      const t = source.kind === 'recipe'
        ? this.link(tx, ty, `• ${source.text}`, () => { this.closeAllSources(); this.openRecipe(source.prof, source.recipe); }, { size: 18 })
        : this.text(tx, ty, `• ${source.text}`, { size: 18, color: '#dbe6f3' });
      if (t.width > colW - 16) t.setScale((colW - 16) / t.width);
      objects.push(own(t).setDepth(5002));
    });
    const hide = this.link(anchor.x, anchor.y + rows * rowH + 4, 'Skrýt ▴', () => this.closeAllSources(), { size: 18 });
    objects.push(own(hide).setDepth(5002));
    this.sourcesPopup = objects;
  }

  closeAllSources() {
    for (const o of this.sourcesPopup ?? []) o.destroy();
    this.sourcesPopup = null;
  }

  countOf(itemId) {
    return (this.state.inventory?.slots ?? []).reduce((sum, slot) => sum + (slot?.id === itemId ? slot.qty : 0), 0);
  }

  closeCard() {
    if (this.closing) return;
    this.closing = true;
    this.remember();
    slideCardOut(this, () => {
      this.scene.stop();
      this.scene.resume(this.returnScene);
    }, { hide: this.tabBar?.objects });
  }
}
