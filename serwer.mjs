// Mały serwer plików, tylko dla tego komputera. Bez zależności.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';
import { spawn } from 'node:child_process';

const KATALOG = fileURLToPath(new URL('.', import.meta.url));
// Stały port: historia w localStorage jest przypisana do adresu razem z portem.
const PORT = Number(process.env.PORT) || 4545;
const ADRES = `http://localhost:${PORT}`;
const TYPY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.bin': 'application/octet-stream', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
// Domyślnie tylko ten komputer; --siec otwiera dostęp z telefonu w tej samej sieci Wi-Fi.
const SIEC = process.argv.includes('--siec');

const otworz = () => {
  if (process.argv.includes('--otworz') && process.platform === 'darwin') spawn('open', [ADRES]);
};

const serwer = http.createServer(async (req, res) => {
  try {
    const sciezka = decodeURIComponent(new URL(req.url, ADRES).pathname);
    const plik = normalize(join(KATALOG, sciezka === '/' ? 'index.html' : sciezka));
    const typ = TYPY[extname(plik)];
    if (!plik.startsWith(KATALOG) || !typ || plik.includes(`${sep}.`)) throw new Error('404');
    const tresc = await readFile(plik);
    res.writeHead(200, { 'Content-Type': /^(font|image|application\/octet)/.test(typ) ? typ : `${typ}; charset=utf-8`, 'Cache-Control': 'no-cache' });
    res.end(tresc);
  } catch {
    res.writeHead(404).end('Nie ma takiego pliku');
  }
});
serwer.on('error', (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.log(`Port ${PORT} jest zajęty – pewnie aplikacja już działa. Otwieram ${ADRES}`);
  otworz();
});
serwer.listen(PORT, SIEC ? '0.0.0.0' : 'localhost', () => {
  const wSieci = SIEC ? Object.values(networkInterfaces()).flat().filter((x) => x.family === 'IPv4' && !x.internal).map((x) => `Na telefonie: http://${x.address}:${PORT}\n`).join('') : '';
  console.log(`Trening działa: ${ADRES}\n${wSieci}Zamknij to okno, żeby wyłączyć.`);
  otworz();
});
