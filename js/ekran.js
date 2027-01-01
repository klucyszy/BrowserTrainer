import { dane } from './dane.js';
import { budujPlan, czasPlanu, czyRuch, opisCiezaru } from './plan.js';
import { ozyw, pierwszaStrona } from './figura.js';
import { poPolsku } from './miesnie.js';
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

const NAZWY_FAZ = { przygotowanie: 'Przygotuj się', przejscie: 'Przerwa', przerwa: 'Przerwa', dluga: 'Dłuższa przerwa' };
const ZMIANA = 3000; // ms ekranu „Zmień stronę”
export const duza = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const PORZADKOWE = ['', 'pierwsz', 'drug', 'trzec', 'czwart', 'piąt', 'szóst'];
const Z_ILU = ['', 'jednego', 'dwóch', 'trzech', 'czterech', 'pięciu', 'sześciu'];
const seriaSlownie = (n, z) => (PORZADKOWE[n] && Z_ILU[z] ? `Seria ${PORZADKOWE[n]}${n === 3 ? 'ia' : 'a'}${n === z ? ', ostatnia' : ` z ${Z_ILU[z]}`}.` : `Seria ${n}.`);
const obwodSlownie = (n, z) => (PORZADKOWE[n] && Z_ILU[z] ? `Obwód ${PORZADKOWE[n]}${n === 3 ? 'i' : n === 2 ? 'i' : 'y'}${n === z ? ', ostatni' : ` z ${Z_ILU[z]}`}.` : `Obwód ${n}.`);

/** Pasek przeglądarki i tło za kolumną w kolorze ekranu. */
export function kolorPaska(el) {
  document.querySelector('meta[name=theme-color]').content = el ? getComputedStyle(el).getPropertyValue('--kolor-paska').trim() : '#FFFFFF';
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

  // Jeden zestaw elementów na wszystkie etapy; klasy ekranu (ruch, odpoczynek, zaraz, zmiana, pauza) decydują, co widać.
  kontener.innerHTML = `
    <section class="ekran" aria-label="${esc(trening.nazwa)}"><div class="kolumna"><div class="uklad">
      <div class="serie" aria-hidden="true"></div>
      ${pasek(plan)}
      <div class="naglowek"><span class="faza"></span><span class="strona"></span></div>
      <div class="cyfry" role="timer"></div>
      <div class="scena"><svg class="figura" aria-hidden="true"></svg></div>
      <div class="opis"><h1></h1><p class="partia"></p></div>
      <div class="zmien"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/></svg>Zmień stronę</div>
      <div class="sterowanie">
        <button class="przycisk lekki zakoncz">Zakończ</button>
        <button class="przycisk lekki pomin">Pomiń</button>
        <button class="przycisk wstrzymaj"></button>
      </div>
    </div></div></section>`;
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

  const numer = (o) => `${trening.uklad === 'serie' ? 'Seria' : 'Obwód'} ${o.nr} z ${trening.ile}`;

  /** Druga linijka przerwy: nowe ćwiczenie z ciężarem albo numer następnej serii tego samego. */
  function coDalej(o) {
    if (o.faza === 'przerwa' && trening.uklad === 'serie') return `Następna seria: ${o.nr} z ${trening.ile}`;
    return `Następne${o.ciezar ? `, ${opisCiezaru(o.cwiczenie, o.ciezar, dane)}` : ''}`;
  }

  /** Pasek pracy: serie ćwiczenia, stacje obwodu albo kolejne pozycje rozgrzewki. */
  function ustawSerie(o) {
    const blok = o.faza !== 'praca' ? plan.filter((x) => x.faza === o.faza) : null;
    const [ile, tu] = blok ? [blok.length, blok.indexOf(o)] : trening.uklad === 'serie' ? [trening.ile, o.nr - 1] : [trening.stacje.length, o.stacja - 1];
    $('.serie').innerHTML = Array.from({ length: ile }, (_, n) => `<i${n === tu ? ' class="teraz"' : ''} style="--p:${n < tu ? 1 : 0}"></i>`).join('');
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

    ekran.className = `ekran ${ruch ? 'ruch na-bialym' : 'odpoczynek na-niebieskim'}${pauza ? ' pauza' : ''}`;
    kolorPaska(ekran);

    const c = o.cwiczenie;
    const blok = ruch && o.faza !== 'praca';
    $('.faza').innerHTML = blok ? esc(dane.bloki[o.faza].nazwa) : ruch ? numer(o) : `${o.faza === 'dluga' ? KROPLA : ''}${NAZWY_FAZ[o.faza]}`;
    $('.strona').textContent = ruch && c.jednostronne ? `${duza(strona(o, false))} strona` : '';
    $('h1').textContent = c.nazwa;
    $('.partia').textContent = ruch ? duza(poPolsku((c.miesnie ?? []).slice(0, 1))) : coDalej(o);
    $('.partia').classList.toggle('kropka', ruch);
    if (ruch) ustawSerie(o);
    $('.figura').setAttribute('preserveAspectRatio', ruch ? 'xMidYMid meet' : 'xMidYMax meet');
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
    if (czyRuch(o)) {
      $('.serie .teraz')?.style.setProperty('--p', 1 - zostalo / (o.czas * 1000));
      const poZmianie = o.czas * 500 - zostalo;
      ekran.classList.toggle('zmiana', zmienionaStrona && poZmianie < ZMIANA);
    }
    for (const k of kreski) {
      const p = i > k.do ? 1 : i < k.od ? 0 : (i - k.od + 1 - zostalo / (o.czas * 1000)) / (k.do - k.od + 1);
      k.el.style.setProperty('--p', p);
      k.el.classList.toggle('teraz', i >= k.od && i <= k.do);
      k.el.classList.toggle('byla', i > k.do);
    }
    if (s === ostatniaSekunda) return;
    const pierwszy = ostatniaSekunda === null;
    ostatniaSekunda = s;
    const c = $('.cyfry');
    c.textContent = s;
    c.classList.toggle('trzy', s > 99);
    // Ostatnie 3 sekundy odpoczynku: sama cyfra na białym, żeby było ją widać kątem oka.
    const start3 = !czyRuch(o) && s <= 3 && !pauza;
    if (start3 && !ekran.classList.contains('zaraz')) {
      ekran.classList.replace('na-niebieskim', 'na-bialym');
      ekran.classList.add('zaraz');
      kolorPaska(ekran);
    }
    if (pierwszy || pauza) return;
    if (s <= 3 && s > 0) sygnal.odliczanie();
    // W rozgrzewce i rozciąganiu nie ma przerw, więc następne zapowiadamy przed końcem.
    const n = plan[i + 1];
    if (s === 7 && o.czas >= 20 && czyRuch(o) && n && czyRuch(n)) {
      mow(`Następne: ${wymowa(n.cwiczenie)}.`, 0);
      $('.partia').textContent = `Następne: ${n.cwiczenie.nazwa}`;
      $('.partia').classList.remove('kropka');
    }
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
      $('.strona').textContent = `${duza(s)} strona`;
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
    przyciskPauzy();
  }

  function przyciskPauzy() {
    $('.wstrzymaj').innerHTML = pauza ? 'Wznów' : '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/></svg>';
    $('.wstrzymaj').setAttribute('aria-label', pauza ? 'Wznów' : 'Pauza');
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

  przyciskPauzy();
  odblokuj();
  document.documentElement.requestFullscreen?.().catch(() => {});
  nieGas();
  const stop = zegar(tik);
  wejdz(0);
}
