import { resolve } from 'node:path';
import { mkdirSync, writeFileSync, appendFileSync, existsSync, readdirSync, readFileSync, statSync, rmSync } from 'node:fs';
import { defineConfig } from 'vite';

// Hlášení chyb ze hry (Pauza → Nahlásit chybu) – jen při vývoji (npm run dev): POST
// /__bug-report zapíše report do bug-reports/ (jeden .json + souhrn REPORTY.md).
// Sestavená hra (GitHub Pages) žádný server nemá, reporty tam zůstanou v prohlížeči.
const bugReportPlugin = () => ({
  name: 'aurion-bug-report',
  configureServer(server) {
    server.middlewares.use('/__bug-report', (req, res) => {
      if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
      let body = '';
      req.on('data', (chunk) => { body += chunk; if (body.length > 200000) req.destroy(); });
      req.on('end', () => {
        try {
          const report = JSON.parse(body);
          const dir = resolve(import.meta.dirname, 'bug-reports');
          mkdirSync(dir, { recursive: true });
          const stamp = String(report.createdAt ?? new Date().toISOString()).replace(/[:.]/g, '-');
          writeFileSync(resolve(dir, `${stamp}.json`), JSON.stringify(report, null, 2));
          const c = report.context ?? {};
          appendFileSync(resolve(dir, 'REPORTY.md'),
            `\n## ${report.createdAt} – ${c.region ?? ''}${c.interior ? ` (${c.interior})` : ''}\n\n${report.text}\n\n` +
            `- Poloha ${c.position?.x ?? '?'}, ${c.position?.y ?? '?'} · úroveň ${c.level ?? '?'} · úkol ${c.trackedQuest ?? '–'} · ${c.screen ?? ''}\n`);
          res.statusCode = 200;
          res.end('ok');
        } catch {
          res.statusCode = 400;
          res.end('bad report');
        }
      });
    });
  }
});

// Záloha uložených her a kreseb z editoru map – jen při vývoji (npm run dev). Úložiště
// prohlížeče se může ztratit (jiný prohlížeč / port, vymazání při restartu aplikace), proto
// hra po každém uložení pošle kopii sem (src/systems/saveBackup.js):
//   POST /__save-backup { key, value }  → saves/<key>.json (vždy poslední stav)
//                                        + saves/historie/<key>/<čas>.json (nejvýš 1× za 10 min, 30 nejnovějších)
//   GET  /__save-backup                 → { key: value } všech posledních stavů (obnova při startu)
const SAVE_KEY_RE = /^(dragon-souls-[a-z0-9-]+|[a-z0-9-]+-map-editor)$/;
const SAVE_HISTORY_EVERY_MS = 10 * 60 * 1000;
const SAVE_HISTORY_KEEP = 30;
const saveBackupPlugin = () => ({
  name: 'aurion-save-backup',
  configureServer(server) {
    const dir = resolve(import.meta.dirname, 'saves');
    server.middlewares.use('/__save-backup', (req, res) => {
      if (req.method === 'GET') {
        const out = {};
        if (existsSync(dir)) {
          for (const file of readdirSync(dir)) {
            const key = file.replace(/\.json$/, '');
            if (!file.endsWith('.json') || !SAVE_KEY_RE.test(key)) continue;
            try { out[key] = JSON.parse(readFileSync(resolve(dir, file), 'utf8')).value; } catch { /* poškozený soubor přeskočit */ }
          }
        }
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(out));
        return;
      }
      if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
      let body = '';
      req.on('data', (chunk) => { body += chunk; if (body.length > 20_000_000) req.destroy(); });
      req.on('end', () => {
        try {
          const { key, value } = JSON.parse(body);
          if (!SAVE_KEY_RE.test(key) || typeof value !== 'string') throw new Error('bad key');
          mkdirSync(dir, { recursive: true });
          const savedAt = new Date().toISOString();
          writeFileSync(resolve(dir, `${key}.json`), JSON.stringify({ key, savedAt, value }));
          // Historie: starší verze pro případ, že se uloží něco nechtěného.
          const hist = resolve(dir, 'historie', key);
          mkdirSync(hist, { recursive: true });
          const files = readdirSync(hist).filter((f) => f.endsWith('.json')).sort();
          const last = files.length ? statSync(resolve(hist, files[files.length - 1])).mtimeMs : 0;
          if (Date.now() - last >= SAVE_HISTORY_EVERY_MS) {
            writeFileSync(resolve(hist, `${savedAt.replace(/[:.]/g, '-')}.json`), JSON.stringify({ key, savedAt, value }));
            files.push('new');
            for (const old of files.slice(0, Math.max(0, files.length - SAVE_HISTORY_KEEP))) rmSync(resolve(hist, old), { force: true });
          }
          res.statusCode = 200;
          res.end('ok');
        } catch {
          res.statusCode = 400;
          res.end('bad backup');
        }
      });
    });
  }
});

export default defineConfig({
  plugins: [bugReportPlugin(), saveBackupPlugin()],
  // Relativní cesty: hra pak běží i z podadresáře (GitHub Pages /dragon-souls/).
  // Proto jsou i cesty k obrázkům v kódu bez úvodního lomítka ('assets/...').
  base: './',
  build: {
    rollupOptions: {
      input: {
        game: resolve(import.meta.dirname, 'index.html'),
        // Laboratoř terénů – samostatné okno pro ladění grafiky.
        lab: resolve(import.meta.dirname, 'lab.html')
      }
    }
  },
  server: {
    watch: {
      // Archivy verzí a nástroje nejsou součástí hry – nesledovat je.
      ignored: ['**/archiv/**', '**/tools/**', '**/bug-reports/**', '**/saves/**']
    }
  }
});
