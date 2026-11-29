// Jazyk hry (čeština / angličtina). Texty se překládají podle slovníku en.js: klíčem je český
// text, takže překlad jde přidávat postupně – co ve slovníku není, zůstane česky.
//
//   tr('Nová hra')                       → 'New game' (v angličtině)
//   tr('Slot {n} – prázdný', { n: 2 })   → 'Slot 2 – empty' (parametry {jméno})
//
// cardText (ui/fantasyCard.js) a text() karet (ui/newUiKit.js) překládají samy, takže většina
// rozhraní nepotřebuje tr() u každého volání. Volba jazyka se pamatuje v prohlížeči.
import { EN } from './en.js';
import { EN_ITEM_NAMES, EN_SHAPES, EN_GLOSSARY } from './en-items.js';
import { EN_WORLD_NAMES, EN_WORLD_SHAPES, EN_WORLD_GLOSSARY } from './en-world.js';
import { translateByShape } from './shapes.js';
import monsterRows from '../data/monsters.json';

const STORAGE_KEY = 'aurion-lang';
export const LANGUAGES = ['cs', 'en'];

let lang = 'cs';
try {
  const saved = window.localStorage?.getItem(STORAGE_KEY);
  if (LANGUAGES.includes(saved)) lang = saved;
} catch { /* bez úložiště zůstane čeština */ }

export const getLang = () => lang;

export function setLang(next) {
  if (!LANGUAGES.includes(next)) return;
  lang = next;
  try { window.localStorage?.setItem(STORAGE_KEY, next); } catch { /* jen pro tuto relaci */ }
}

// Složené texty (popisy předmětů a receptů) se překládají po větách podle tvaru (shapes.js);
// výsledek se pamatuje, protože tr() běží při každém vykreslení textu.
const shapeCache = new Map();
// Anglická jména monster a oblastí se v tvaru věty berou jako název (⟨N⟩) a zůstávají beze změny.
const PLACES = ['Greenvale', 'Greenvale Cave', 'Verdant Forest', 'Stonehelm Range', 'Stonehelm', 'Sandwraith Wastes', 'Azure Coast',
  'Frostlands', 'Mystic Isles', 'Shadow Realm', "Dragon's Nest", 'Skyreach Citadel', 'Skyreach',
  'Basic Soul Crystal', 'Greater Soul Crystal', 'Elemental Soul Crystal', 'Ancient Soul Crystal', 'Dragon Soul Crystal', 'Soul Crystal'];
const KEEP = Object.fromEntries([...monsterRows.map((m) => m.name), ...PLACES].map((n) => [n, n]));
const GLOSSARY = [...EN_GLOSSARY, ...EN_WORLD_GLOSSARY].sort((a, b) => b[0].length - a[0].length);
const SHAPE_DICT = { exact: EN, shapes: { ...EN_SHAPES, ...EN_WORLD_SHAPES }, names: { ...KEEP, ...EN_WORLD_NAMES, ...EN_ITEM_NAMES }, glossary: GLOSSARY };

const has = (key) => Object.prototype.hasOwnProperty.call(EN, key);
function translateLines(text) {
  return text.split('\n').map((line) => {
    if (has(line)) return EN[line];
    const note = /^(.+?)( \([^()]+\))$/.exec(line);
    return note && has(note[1]) && has(note[2]) ? EN[note[1]] + EN[note[2]] : line;
  }).join('\n');
}

function translateComposite(text) {
  const ascii = !/[^\x20-\x7E\s]/.test(text);
  // Text bez diakritiky (anglický, čísla, „Simulovat (S)“): jen levné řádky „Text“ a „Text (poznámka)“.
  if (ascii && !/[\n(]/.test(text)) return text;
  let out = shapeCache.get(text);
  if (out === undefined) {
    out = ascii ? translateLines(text) : translateByShape(text, SHAPE_DICT);
    if (shapeCache.size > 5000) shapeCache.clear();
    shapeCache.set(text, out);
  }
  return out;
}

// Desetinná čárka v angličtině jako tečka u samotného čísla („2,5 s“, „30,3 %“ → „2.5 s“, „30.3 %“).
const decimalDot = (s) => (/^[-+−]?\d+,\d+( ?(%|s|min))?$/.test(s) ? s.replace(',', '.') : s);

export function tr(text, params = null) {
  let out = String(text ?? '');
  if (lang === 'en') {
    out = Object.prototype.hasOwnProperty.call(EN, out) ? EN[out] : translateComposite(out);
    out = decimalDot(out);
  }
  if (params) {
    out = out.replace(/\{(\w+)\}/g, (match, key) => {
      const value = params[key];
      if (value == null) return match;
      return lang === 'en' ? decimalDot(String(value)) : value;
    });
  }
  return out;
}
export const shapeNames = () => SHAPE_DICT.names; // pro nástroje (výpis tvarů)
