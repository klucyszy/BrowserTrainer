import { pamiec } from './dane.js';

const KLUCZ = 'bt.dzwiek';
export const opcje = { glos: true, sygnaly: true, ...pamiec.czytaj(KLUCZ, {}) };
export const ustawOpcje = (o) => { Object.assign(opcje, o); pamiec.zapisz(KLUCZ, opcje); };

let ctx;
/** Musi pójść z kliknięcia, inaczej przeglądarka zablokuje dźwięk. */
export function odblokuj() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') ctx.resume();
  } catch { /* bez dźwięku trening też działa */ }
}

function ton(hz, dlugosc, opoznienie = 0, moc = 0.35) {
  if (!ctx || !opcje.sygnaly) return;
  const t = ctx.currentTime + opoznienie;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.value = hz;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(moc, t + 0.01);
  g.gain.setValueAtTime(moc, t + dlugosc - 0.04);
  g.gain.linearRampToValueAtTime(0, t + dlugosc);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dlugosc);
}
export const sygnal = {
  odliczanie: () => ton(660, 0.14),
  praca: () => ton(1320, 0.6),
  przerwa: () => ton(440, 0.6),
  strona: () => { ton(990, 0.14); ton(990, 0.14, 0.2); },
  koniec: () => { ton(660, 0.2); ton(880, 0.2, 0.22); ton(1320, 0.6, 0.44); },
};

const mowa = globalThis.speechSynthesis;
export function polskiGlos() {
  const pl = (mowa?.getVoices() ?? []).filter((v) => /^pl/i.test(v.lang));
  return pl.find((v) => v.localService && /premium|enhanced|rozszerzon/i.test(v.name)) ?? pl.find((v) => v.localService) ?? pl[0];
}
let wypowiedz; // referencja, żeby Chrome nie usunął wypowiedzi w połowie
let czeka;
/** Lektor zaczyna po sygnale, żeby się nie nakładały. */
export function mow(tekst, opoznienie = 600) {
  cisza();
  czeka = setTimeout(() => powiedz(tekst), opoznienie);
}
function powiedz(tekst) {
  if (!opcje.glos || !mowa) return;
  const glos = polskiGlos();
  if (!glos) return; // angielski lektor czytający po polsku jest gorszy niż cisza
  wypowiedz = new SpeechSynthesisUtterance(tekst);
  wypowiedz.lang = 'pl-PL';
  wypowiedz.voice = glos;
  mowa.speak(wypowiedz);
}
export function cisza() { clearTimeout(czeka); mowa?.cancel(); }
export const naZmianeGlosow = (fn) => mowa?.addEventListener?.('voiceschanged', fn);
