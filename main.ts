// KACA LAUT — main.ts (Node 22, standard library only)
// Menyerahkan game: menyalin game/ dan screenshots/ dari repo ini ke /output
// lalu menulis /output/dossier.json dengan buildDossier dari vendor/makefun-game.ts.
// Di luar grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Salin game statis dan screenshot apa adanya ke direktori output.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Batas gate untuk entri game: teks dossier, screenshot, dan isi game/.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json ditulis: ' + join(out, 'dossier.json'));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier berhenti di penolakan pertama; laporkan semuanya, lalu gagal.
  console.error(refusalSummary(out, caps, err));
  process.exitCode = 1;
}

// ---- Laporan penolakan: memeriksa ulang game/ dan screenshots/ ----
// Implementasi sendiri untuk entri ini: berjalan di atas direktori output,
// mengumpulkan setiap pelanggaran batas yang bisa dideteksi lokal, supaya
// satu kegagalan buildDossier tidak menyembunyikan pelanggaran lainnya.

import { lstatSync, readdirSync, openSync, readSync, closeSync } from 'node:fs';

const fmtNum = (v: number): string => v.toLocaleString('en-US');

function walkTree(root: string, rel: string, found: string[], caps: DossierCaps): { entries: number; bytes: number } {
  let entries = 0;
  let bytes = 0;
  let items;
  try {
    items = readdirSync(join(root, rel), { withFileTypes: true });
  } catch {
    found.push(`dossier: game/${rel || ''} tidak bisa dibaca`);
    return { entries, bytes };
  }
  for (const e of items) {
    const p = rel === '' ? e.name : `${rel}/${e.name}`;
    if (Buffer.byteLength(p) > caps.game_path_max_bytes) {
      found.push(`dossier cap: game/${p} jalurnya ${fmtNum(Buffer.byteLength(p))} byte (maks ${fmtNum(caps.game_path_max_bytes)})`);
    }
    entries++;
    const st = lstatSync(join(root, p));
    if (st.isDirectory()) {
      const sub = walkTree(root, p, found, caps);
      entries += sub.entries;
      bytes += sub.bytes;
    } else if (st.isFile()) {
      bytes += st.size;
    } else {
      found.push(`dossier: game/${p} bukan file biasa (tautan/simbolik tidak diizinkan)`);
    }
  }
  return { entries, bytes };
}

function checkShots(dir: string, found: string[], caps: DossierCaps): void {
  const shotsDir = join(dir, 'screenshots');
  let names: string[] = [];
  try {
    names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    found.push('dossier: screenshots/ hilang atau bukan direktori');
    return;
  }
  const maxShots = caps.screenshots?.max ?? 4;
  const maxBytes = caps.screenshots?.max_bytes ?? 262144;
  if (names.length === 0) found.push('dossier: screenshots/ tidak berisi gambar');
  if (names.length > maxShots) found.push(`dossier cap: screenshots/ berisi ${names.length} file (maks ${maxShots})`);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of names) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      found.push(`dossier: screenshots/${name}: nama tidak valid`);
    }
    const path = join(shotsDir, name);
    const size = lstatSync(path).size;
    if (size > maxBytes) {
      found.push(`dossier cap: screenshots/${name} ${fmtNum(size)} byte (maks ${fmtNum(maxBytes)})`);
    }
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) found.push(`dossier: screenshots/${name} bukan PNG atau JPEG`);
  }
}

/** Semua penolakan yang bisa ditemukan lokal, satu baris per pelanggaran. */
function refusalSummary(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  try {
    const tree = walkTree(join(dir, 'game'), '', found, caps);
    if (tree.entries > caps.game_max_files) {
      found.push(`dossier cap: game/ berisi ${fmtNum(tree.entries)} entri (maks ${fmtNum(caps.game_max_files)})`);
    }
    if (tree.bytes > caps.game_max_bytes) {
      found.push(`dossier cap: game/ total ${fmtNum(tree.bytes)} byte (maks ${fmtNum(caps.game_max_bytes)})`);
    }
    const indexSize = (() => {
      try {
        return lstatSync(join(dir, 'game', 'index.html')).size;
      } catch {
        found.push('dossier: game/index.html hilang');
        return 0;
      }
    })();
    if (indexSize > 1048576) {
      found.push(`dossier cap: game/index.html ${fmtNum(indexSize)} byte (maks 1.048.576)`);
    }
    checkShots(dir, found, caps);
  } catch {
    // File hilang di tengah jalan: kata-kata buildDossier di bawah tetap ada.
  }
  if (found.length === 0) return `main.ts: dossier.json tidak ditulis: ${err.message}`;
  return [
    `main.ts: dossier.json tidak ditulis: buildDossier menolak entri ini (${found.length} alasan):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier berhenti di yang pertama: ${err.message})`,
  ].join('\n');
}
