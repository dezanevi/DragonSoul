// Překlad složených vět „po tvaru“: hra skládá popisy předmětů a receptů z vět s čísly a názvy
// (např. „Kovářství 12.“, „Materiál z monster (Siren). Použije se při výrobě.“). Místo slovníku
// každé varianty se věta převede na tvar – názvy předmětů → ⟨N⟩, čísla → # – a přeloží se tvar:
//
//   'Rybolov od úrovně 7.'  → tvar 'Rybolov od úrovně #.'  → 'Fishing from level #.' → 'Fishing from level 7.'
//
// V anglickém tvaru lze pořadí změnit indexem: ⟨N2⟩ = druhý název, #2 = druhé číslo.
// Text se dělí na řádky a věty; věta bez překladu zůstane česky (ostatní se přeloží).

const NUM_RE = /\d+(?:[.,]\d+)?/g;
// Čeština ve větě: písmena s diakritikou (× a – češtinou nejsou) nebo časté slovo bez diakritiky.
const CZ = /[áčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]|(?<!\p{L})(?:Obrana|Alchymie|many|souboje|tahy|tah|za|na|ve|jen|ks)(?!\p{L})/u;
let nameRe = null;
let nameKeys = null;

function namePattern(names) {
  if (nameKeys === names && nameRe) return nameRe;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const list = Object.keys(names).sort((a, b) => b.length - a.length).map(esc);
  nameRe = new RegExp(`(?<![\\p{L}])(?:${list.join('|')})(?![\\p{L}])`, 'gu');
  nameKeys = names;
  return nameRe;
}

// Tvar věty a vytažené názvy a čísla (pořadí jako ve větě).
export function sentenceShape(sentence, names) {
  const found = [];
  const nums = [];
  const shape = sentence
    .replace(namePattern(names), (m) => { found.push(m); return '⟨N⟩'; })
    .replace(NUM_RE, (m) => { nums.push(m); return '#'; });
  return { shape, names: found, nums };
}

function fill(template, found, nums, names) {
  let ni = 0;
  let ki = 0;
  return template
    .replace(/⟨N(\d*)⟩/g, (m, idx) => { const n = found[idx ? Number(idx) - 1 : ni++]; return n == null ? m : (names[n] ?? n); })
    .replace(/#(\d*)/g, (m, idx) => { const v = nums[idx ? Number(idx) - 1 : ki++]; return v == null ? m : v.replace(',', '.'); });
}

const SPLIT_RE = /(\n|(?<=[.!?:])\s+)/;

// Přeloží text po větách; vrátí původní text, když se nepřeložilo nic.
export function translateByShape(text, dict) {
  // Víceřádkový text: řádek, který je ve slovníku celý, se přeloží celý (věty uvnitř jako „1., 3. a 5.“
  // by se jinak rozdělily); ostatní řádky po větách.
  if (text.includes('\n')) {
    const lines = text.split('\n');
    const out = lines.map((line) => (Object.prototype.hasOwnProperty.call(dict.exact, line) ? dict.exact[line] : translateSentences(line, dict)));
    return out.some((line, i) => line !== lines[i]) ? out.join('\n') : text;
  }
  return translateSentences(text, dict);
}

function translateSentences(text, { exact, shapes, names, glossary = null }) {
  const whole = /^(\s*[•–-]\s+)([\s\S]+)$/.exec(text);
  if (whole && Object.prototype.hasOwnProperty.call(exact, whole[2])) return whole[1] + exact[whole[2]];
  const parts = text.split(SPLIT_RE);
  let changed = false;
  for (let i = 0; i < parts.length; i += 2) {
    const sentence = parts[i];
    if (!sentence || !/\p{L}/u.test(sentence)) continue;
    if (Object.prototype.hasOwnProperty.call(exact, sentence)) { parts[i] = exact[sentence]; changed = true; continue; }
    // Odrážka („• text“): přeloží se text za ní.
    const bullet = /^(\s*[•–-]\s+)(.+)$/.exec(sentence);
    if (bullet && Object.prototype.hasOwnProperty.call(exact, bullet[2])) { parts[i] = bullet[1] + exact[bullet[2]]; changed = true; continue; }
    // „Text (poznámka)“, když obojí zvlášť je ve slovníku („Obchodní dům (další etapa)“).
    const note = /^(.+?)( \([^()]+\))$/.exec(sentence);
    if (note && Object.prototype.hasOwnProperty.call(exact, note[1]) && Object.prototype.hasOwnProperty.call(exact, note[2])) {
      parts[i] = exact[note[1]] + exact[note[2]];
      changed = true;
      continue;
    }
    const { shape, names: found, nums } = sentenceShape(sentence, names);
    if (Object.prototype.hasOwnProperty.call(shapes, shape)) {
      parts[i] = fill(shapes[shape], found, nums, names);
      changed = true;
    } else if (found.length && !CZ.test(shape)) {
      // Kromě názvů a čísel nic českého („Sůl ×3“, „+ Měděná ruda ×2 – 8 gold“).
      parts[i] = fill(shape, found, nums, names);
      changed = true;
    } else if (glossary && CZ.test(sentence)) {
      // Poslední možnost: fráze ze slovníčku; platí, jen když nezůstane nic českého.
      let g = shape;
      for (const [cz, en] of glossary) if (g.includes(cz)) g = g.split(cz).join(en);
      if (g !== shape && !CZ.test(g)) {
        parts[i] = fill(g, found, nums, names);
        changed = true;
      }
    }
  }
  return changed ? parts.join('') : text;
}
