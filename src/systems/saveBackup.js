// Záloha uložených her a kreseb z editoru map na disk (jen při vývoji, npm run dev).
// Úložiště prohlížeče se může ztratit – jiný prohlížeč nebo port, vymazání při restartu
// aplikace. Po každém zápisu proto pošleme kopii na vývojový server (vite.config.js →
// saves/<klíč>.json + historie) a při startu vrátíme do prohlížeče všechno, co v něm chybí.
// Sestavená hra (GitHub Pages) server nemá – tam se nic neposílá.

const DEV = Boolean(import.meta.env?.DEV);
const ENDPOINT = '/__save-backup';
const FLUSH_MS = 2000; // časté ukládání (poloha ve světě) se sloučí do jedné zálohy za 2 s
const pending = new Map();
let timer = null;

function flush({ beacon = false } = {}) {
  clearTimeout(timer);
  timer = null;
  for (const [key, value] of pending) {
    const body = JSON.stringify({ key, value });
    try {
      if (beacon && navigator.sendBeacon) navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }));
      else fetch(ENDPOINT, { method: 'POST', body, keepalive: body.length < 60000 }).catch(() => {});
    } catch { /* bez serveru se záloha jen vynechá */ }
  }
  pending.clear();
}

// Zálohovat hodnotu klíče (uložená hra, slot, náhled, kresba z editoru).
export function backupKey(key, value) {
  if (!DEV || typeof value !== 'string') return;
  pending.set(key, value);
  timer ??= setTimeout(flush, FLUSH_MS);
}

if (DEV && typeof window !== 'undefined') {
  // Zavření okna / obnovení stránky: neodeslané zálohy odejdou hned.
  window.addEventListener('pagehide', () => flush({ beacon: true }));
}

// Obnova při startu: klíče ze zálohy, které v prohlížeči chybí, se do něj zapíšou
// (existující data se nikdy nepřepisují). match = které klíče obnovit. Vrací seznam klíčů.
export async function restoreMissing(match = () => true) {
  if (!DEV) return [];
  try {
    const res = await fetch(ENDPOINT);
    if (!res.ok) return [];
    const all = await res.json();
    const restored = [];
    for (const [key, value] of Object.entries(all)) {
      if (!match(key) || typeof value !== 'string' || localStorage.getItem(key) !== null) continue;
      localStorage.setItem(key, value);
      restored.push(key);
    }
    if (restored.length) console.info('Obnoveno ze zálohy (saves/):', restored.join(', '));
    return restored;
  } catch {
    return [];
  }
}
