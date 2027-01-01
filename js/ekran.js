import { dane } from './dane.js';
import { budujPlan, czasPlanu, czyRuch, opisCiezaru } from './plan.js';
import { ozyw, pierwszaStrona } from './figura.js';
import { odmiana } from './historia.js';
import { odblokuj, sygnal, mow, cisza } from './dzwiek.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const KROPLA = '<svg viewBox="0 0 12 16" aria-hidden="true"><path d="M6 1C8 5 11 7 11 10.5a5 5 0 0 1-10 0C1 7 4 5 6 1Z"/></svg>';
/**
 * Postęp: kreska to jeden odcinek pracy, kropla to dłuższa przerwa.
 * Rozgrzewka i rozciąganie są po jednym bloku na końcach. data-do = numer ostatniego odcinka planu, który blok obejmuje.
 */
export function pasek(plan) {
  let html = '';
  plan.forEach((o, i) => {
    if (o.faza === 'praca') html += `<i class="kreska" data-od="${i}" data-do="${i}"></i>`;
    else if (o.faza === 'dluga') html += `<i class="kropla" data-od="${i}" data-do="${i}">${KROPLA}</i>`;
    else if (czyRuch(o) && plan[i - 1]?.faza !== o.faza) {
      html += `<i class="blok" data-od="${i}" data-do="${plan.findLastIndex((x) => x.faza === o.faza)}"></i>`;
    }
  });
  return `<div class="postep" aria-hidden="true">${html}</div>`;
}

const NAZWY_FAZ = { przygotowanie: 'Przygotuj się', przejscie: 'Przejście', przerwa: 'Przerwa', dluga: 'Dłuższa przerwa', praca: 'Praca' };
const TLO = { praca: 'na-zoltym', rozgrzewka: 'na-lila', rozciaganie: 'na-lila' };
const PORZADKOWE = ['', 'pierwsz', 'drug', 'trzec', 'czwart', 'piąt', 'szóst'];
const Z_ILU = ['', 'jednego', 'dwóch', 'trzech', 'czterech', 'pięciu', 'sześciu'];
const seriaSlownie = (n, z) => (PORZADKOWE[n] && Z_ILU[z] ? `Seria ${PORZADKOWE[n]}${n === 3 ? 'ia' : 'a'}${n === z ? ', ostatnia' : ` z ${Z_ILU[z]}`}.` : `Seria ${n}.`);
const obwodSlownie = (n, z) => (PORZADKOWE[n] && Z_ILU[z] ? `Obwód ${PORZADKOWE[n]}${n === 3 ? 'i' : n === 2 ? 'i' : 'y'}${n === z ? ', ostatni' : ` z ${Z_ILU[z]}`}.` : `Obwód ${n}.`);

/** Pasek przeglądarki i tło za kolumną w kolorze ekranu. */
export function kolorPaska(el) {
  document.querySelector('meta[name=theme-color]').content = el ? getComputedStyle(el).getPropertyValue('--kolor-paska').trim() : '#F1F4FA';
}

/** Zegar w workerze: przeglądarka nie spowalnia go, gdy karta jest w tle. */
function zegar(fn) {
  try {
    const url = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),100)'], { type: 'text/javascript' }));
    const w = new Worker(url);
    w.onmessage = fn;
    return () => { w.terminate(); URL.revokeObjectURL(url); };
  } catch {
    const id = setInterval(fn, 100);
    return () => clearInterval(id);
  }
}

export function uruchomTrening(kontener, trening, wariant, poZakonczeniu) {
  const plan = budujPlan(trening, wariant, dane);
  const planowany = czasPlanu(plan);
  const poczatek = new Date();

  kontener.innerHTML = `
    <section class="ekran" aria-label="${esc(trening.nazwa)}"><div class="kolumna">
      <header>${pasek(plan)}<div class="licznik"><span class="faza"></span><span class="nr"></span></div></header>
      <div class="zegar"><div class="cyfry" role="timer"></div><div class="strona"></div></div>
      <div class="scena"><svg class="figura" aria-hidden="true"></svg></div>
      <div class="opis"><p class="dalej-etykieta"></p><h1></h1><p class="kg"></p><p class="rada"></p></div>
      <div class="sterowanie">
        <button class="przycisk lekki zakoncz">Zakończ</button>
        <button class="przycisk lekki pomin">Pomiń</button>
        <button class="przycisk wstrzymaj">Pauza</button>
      </div>
    </div></section>`;
  const $ = (s) => kontener.querySelector(s);
  const ekran = $('.ekran');
  const kreski = [...kontener.querySelectorAll('.postep i')].map((el) => ({ el, od: +el.dataset.od, do: +el.dataset.do }));
  const figura = ozyw($('.figura'));

  let i = -1;
  let koniecO = 0;       // performance.now(), kiedy kończy się odcinek
  let zostalo = 0;       // ms, używane w pauzie
  let pauza = false;
  let ostatniaSekunda = null;
  let zmienionaStrona = false;
  let przepracowane = 0; // ms rzeczywiście spędzone na treningu
  let ostatniTik = performance.now();
  let blokada = null;
  let trwa = true;

  const wymowa = (c) => c.wymowa || c.nazwa;
  const mowaCiezar = (o) => (o.ciezar?.kg ? `, ${o.ciezar.nazwa.replace(/kettle/i, 'kettel')} ${o.ciezar.sztuk > 1 ? `${o.ciezar.sztuk} razy ` : ''}${String(o.ciezar.kg).replace('.', ',')} kilo` : '');

  function zapowiedz(o) {
    const c = wymowa(o.cwiczenie);
    if (o.faza === 'przygotowanie') return `Przygotuj się. ${plan[i + 1].faza === 'rozgrzewka' ? 'Rozgrzewka. ' : ''}${c}${mowaCiezar(o)}.`;
    if (o.faza === 'przejscie') return `${plan[i + 1].faza === 'rozciaganie' ? 'Koniec pracy. Rozciąganie.' : 'Zaczynamy trening.'} ${c}${mowaCiezar(o)}.`;
    const numer = o.nr === undefined ? '' : trening.uklad === 'serie' ? seriaSlownie(o.nr, trening.ile) : o.nowyObwod ? obwodSlownie(o.nr, trening.ile) : '';
    if (trening.uklad === 'serie' && !o.nowaStacja) return `Przerwa. ${numer}`;
    return `${o.faza === 'dluga' ? `Dłuższa przerwa, ${o.czas} ${odmiana(o.czas, ['sekunda', 'sekundy', 'sekund'])}` : 'Przerwa'}. ${o.nowyObwod ? `${numer} ` : ''}Następne: ${c}${mowaCiezar(o)}.`;
  }

  function strona(o, druga) {
        const p = pierwszaStrona(o.cwiczenie.animacja);
    return druga ? (p === 'prawa' ? 'lewa' : 'prawa') : p;
  }

  function pokazFigure(o, lustro) {
    figura.pokaz(o.cwiczenie, o.ciezar, lustro);
  }

  function wejdz(n, start = performance.now()) {
    if (n >= plan.length) return zakoncz(true);
    i = n;
    const o = plan[i];
    const ruch = czyRuch(o);
    koniecO = start + o.czas * 1000;
    zostalo = o.czas * 1000;
    ostatniaSekunda = null;
    zmienionaStrona = false;

    ekran.className = `ekran ${TLO[o.faza] ?? 'na-niebieskim'}${pauza ? ' pauza' : ''}`;
    kolorPaska(ekran);

    const blok = ruch ? o.faza : plan[i + 1].faza;
    $('.faza').innerHTML = o.faza === 'dluga' ? `${KROPLA}${NAZWY_FAZ.dluga}` : ruch && blok !== 'praca' ? esc(dane.bloki[blok].nazwa) : NAZWY_FAZ[o.faza];
    if (blok === 'praca') $('.nr').textContent = `${trening.uklad === 'serie' ? 'Seria' : 'Obwód'} ${o.nr} z ${trening.ile}`;
    else {
      const lista = plan.filter((x) => x.faza === blok);
      $('.nr').textContent = `${lista.indexOf(ruch ? o : plan[i + 1]) + 1} z ${lista.length}`;
    }
    $('.dalej-etykieta').textContent = ruch ? '' : 'Następne';
    $('h1').textContent = o.cwiczenie.nazwa;
    $('h1').classList.toggle('dlugie', o.cwiczenie.nazwa.length > 20);
    $('.kg').textContent = blok === 'praca' ? opisCiezaru(o.cwiczenie, o.ciezar, dane) : '';
    $('.rada').textContent = o.cwiczenie.wskazowka;
    $('.strona').textContent = o.cwiczenie.jednostronne ? `Strona ${strona(o, false)}` : '';
    pokazFigure(o, false);

    if (!ruch) {
      if (o.faza !== 'przygotowanie') sygnal.przerwa();
      if (!pauza) mow(zapowiedz(o));
    } else {
      sygnal.praca();
      // Wskazówka głosem raz na ćwiczenie; dalej wystarczy ekran.
      if (!pauza && (o.nr ?? 1) === 1) {
        const s = o.cwiczenie.jednostronne ? `Strona ${strona(o, false)}. ` : '';
        const rada = o.cwiczenie.wskazowka ? `${o.cwiczenie.wskazowka}.` : '';
        if (s || rada) mow(s + rada);
      }
    }
    rysujCzas();
  }

  function rysujCzas() {
    const o = plan[i];
    const s = Math.ceil(zostalo / 1000);
    for (const k of kreski) {
      const p = i > k.do ? 1 : i < k.od ? 0 : (i - k.od + 1 - zostalo / (o.czas * 1000)) / (k.do - k.od + 1);
      k.el.style.setProperty('--p', p);
      k.el.classList.toggle('teraz', i >= k.od && i <= k.do);
    }
    if (s === ostatniaSekunda) return;
    const pierwszy = ostatniaSekunda === null;
    ostatniaSekunda = s;
    const c = $('.cyfry');
    c.textContent = s;
    c.classList.toggle('trzy', s > 99);
    if (pierwszy || pauza) return;
    if (s <= 3 && s > 0) sygnal.odliczanie();
    // W rozgrzewce i rozciąganiu nie ma przerw, więc następne zapowiadamy przed końcem.
    const n = plan[i + 1];
    if (s === 7 && o.czas >= 20 && czyRuch(o) && n && czyRuch(n)) mow(`Następne: ${wymowa(n.cwiczenie)}.`, 0);
  }

  function tik() {
    if (!trwa) return;
    const teraz = performance.now();
    const minelo = teraz - ostatniTik;
    ostatniTik = teraz;
    if (pauza) return;
    if (minelo > 5000) { // komputer spał – nie przeskakuj ćwiczeń za plecami
      koniecO += minelo;
      return ustawPauze(true);
    }
    przepracowane += minelo;
    zostalo = Math.max(0, koniecO - teraz);
    const o = plan[i];
    if (czyRuch(o) && o.cwiczenie.jednostronne && !zmienionaStrona && zostalo > 0 && zostalo <= o.czas * 500) {
      zmienionaStrona = true;
      const s = strona(o, true);
      sygnal.strona();
      mow(`Zmiana strony. ${s}.`, 350);
      $('.strona').textContent = `Strona ${s}`;
      pokazFigure(o, true);
    }
    if (zostalo <= 0) return wejdz(i + 1, koniecO);
    rysujCzas();
  }

  function ustawPauze(tak) {
    if (tak === pauza || !trwa) return;
    pauza = tak;
    if (tak) { cisza(); zostalo = Math.max(1, koniecO - performance.now()); }
    else { odblokuj(); koniecO = performance.now() + zostalo; ostatniTik = performance.now(); nieGas(); }
    figura.pauza(tak);
    ekran.classList.toggle('pauza', tak);
    $('.wstrzymaj').textContent = tak ? 'Wznów' : 'Pauza';
  }

  function pomin() { if (trwa) { cisza(); wejdz(i + 1); } }

  async function nieGas() {
    try { if (trwa && !blokada) { blokada = await navigator.wakeLock.request('screen'); blokada.addEventListener('release', () => { blokada = null; }); } } catch { /* brak wsparcia */ }
    if (!trwa) blokada?.release();
  }

  function zakoncz(doKonca) {
    if (!trwa) return;
    trwa = false;
    stop();
    figura.koniec();
    blokada?.release();
    document.removeEventListener('keydown', klawisz);
    document.removeEventListener('visibilitychange', powrot);
    removeEventListener('beforeunload', ostrzez);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    cisza();
    if (doKonca) { sygnal.koniec(); setTimeout(() => mow('Koniec treningu. Dobra robota.'), 1100); }
    const tempo = trening.tempo[wariant] ?? trening.tempo[0];
    const sekundy = Math.round(przepracowane / 1000);
    poZakonczeniu({
      pewny: doKonca && sekundy >= planowany / 2,
      wpis: {
        id: String(poczatek.getTime()), data: poczatek.toISOString(), trening: trening.id, nazwa: trening.nazwa, rodzaj: trening.rodzaj,
        tempo: `${tempo.praca}/${tempo.przerwa}`, sekundy, ukonczony: doKonca,
      },
    });
  }

  function klawisz(e) {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Space') { e.preventDefault(); ustawPauze(!pauza); }
    else if (e.code === 'ArrowRight') { e.preventDefault(); pomin(); }
    else if (e.code === 'Escape') ustawPauze(true);
  }
  const powrot = () => { if (document.visibilityState === 'visible') nieGas(); };
  const ostrzez = (e) => e.preventDefault();

  $('.wstrzymaj').onclick = () => ustawPauze(!pauza);
  $('.pomin').onclick = pomin;
  $('.zakoncz').onclick = () => zakoncz(false);
  // Spacja na przycisku z fokusem wywołałaby też kliknięcie
  ekran.addEventListener('keyup', (e) => { if (e.code === 'Space') e.preventDefault(); });
  document.addEventListener('keydown', klawisz);
  document.addEventListener('visibilitychange', powrot);
  addEventListener('beforeunload', ostrzez);

  odblokuj();
  document.documentElement.requestFullscreen?.().catch(() => {});
  nieGas();
  const stop = zegar(tik);
  wejdz(0);
}
