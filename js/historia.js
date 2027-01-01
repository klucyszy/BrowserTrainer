import { pamiec } from './dane.js';

const KLUCZ = 'bt.historia';
export const DNI = ['pn', 'wt', 'śr', 'cz', 'pt', 'sb', 'nd'];

export const historia = () => pamiec.czytaj(KLUCZ, []);
export const dodaj = (wpis) => pamiec.zapisz(KLUCZ, [...historia(), wpis]);
export const usun = (id) => pamiec.zapisz(KLUCZ, historia().filter((w) => w.id !== id));

export function poniedzialek(data) {
  const d = new Date(data);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

export function tydzien(wpisy = historia(), teraz = new Date()) {
  const od = poniedzialek(teraz);
  const wTygodniu = wpisy.filter((w) => poniedzialek(w.data).getTime() === od.getTime());
  const dni = DNI.map((_, i) => wTygodniu.filter((w) => (new Date(w.data).getDay() + 6) % 7 === i).length);
  return { ile: wTygodniu.length, sekundy: wTygodniu.reduce((s, w) => s + w.sekundy, 0), dni, dzis: (teraz.getDay() + 6) % 7 };
}

export function odmiana(n, [jeden, kilka, wiele]) {
  if (n === 1) return jeden;
  const d = n % 10, s = n % 100;
  return d >= 2 && d <= 4 && !(s >= 12 && s <= 14) ? kilka : wiele;
}

const dwa = (n) => String(n).padStart(2, '0');
export const dataLokalna = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${dwa(d.getMonth() + 1)}-${dwa(d.getDate())}`;
};
const godzina = (iso) => { const d = new Date(iso); return `${dwa(d.getHours())}:${dwa(d.getMinutes())}`; };

export function csv(wpisy = historia()) {
  const pole = (x) => `"${String(x).replace(/"/g, '""')}"`;
  const wiersze = wpisy.map((w) =>
    [dataLokalna(w.data), godzina(w.data), w.nazwa, w.rodzaj, w.tempo, Math.round(w.sekundy / 60), w.ukonczony ? 'tak' : 'nie'].map(pole).join(';'));
  return '\ufeff' + ['data;godzina;trening;rodzaj;tempo;minuty;ukończony', ...wiersze].join('\r\n') + '\r\n';
}

export function pobierz(nazwa, tresc, typ) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([tresc], { type: typ }));
  a.download = nazwa;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
