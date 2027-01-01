import { wczytaj, dane, pamiec } from './dane.js';
import * as H from './historia.js';
import { budujPlan, czasPlanu, sprzetTreningu, opisSprzetu, ciezarStacji } from './plan.js';
import { mapaMiesni, poPolsku, RAMKA_MIESNI } from './miesnie.js';
import { esc, uruchomTrening, kolorPaska } from './ekran.js';
import { ustawienia } from './ustawienia.js';
import { pokazCwiczenie } from './okno.js';
import { naZmianeGlosow } from './dzwiek.js';
import { wczytaj3d } from './figura3d.js';

const app = document.getElementById('app');
const tempa = pamiec.czytaj('bt.wybor', {}).tempo ?? {};
let sprzataj = () => {};
let wTreningu = false;

const minuty = (s) => Math.max(1, Math.round(s / 60));
const treningow = (n) => `${n} ${H.odmiana(n, ['trening', 'treningi', 'treningów'])}`;
const dniTygodnia = (t) => `<ul class="dni" aria-hidden="true">${H.DNI.map((d, i) => `<li class="${t.dni[i] ? 'jest' : ''}${i === t.dzis ? ' dzis' : ''}">${d}</li>`).join('')}</ul>`;
const wariantDla = (t) => (t.tempo[tempa[t.id]] ? tempa[t.id] : 0);

const IKONY = {
  wstecz: '<path d="M15 5l-7 7 7 7"/>',
  historia: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',
  ustawienia: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>',
};
const ikona = (co, cel, opis) => `<a class="${co === 'wstecz' ? 'wstecz' : 'ikona'}" href="#${cel}" aria-label="${opis}"><svg viewBox="0 0 24 24" aria-hidden="true">${IKONY[co]}</svg></a>`;
/** Mięśnie całego treningu; pomocnicze bez tych, które gdzieś są główne. */
function miesnieTreningu(t) {
  const zbierz = (k) => [...new Set(t.stacje.flatMap((s) => dane.cwiczenia[s.cwiczenie][k] ?? []))];
  return [zbierz('miesnie'), zbierz('pomocnicze')];
}
const mapa = (t) => `<svg class="miesnie" viewBox="${RAMKA_MIESNI}" role="img" aria-label="${esc(`Ćwiczone mięśnie: ${poPolsku(miesnieTreningu(t)[0])}`)}">${mapaMiesni(...miesnieTreningu(t))}</svg>`;

function ekranListy() {
  app.innerHTML = `<div class="tresc lista">
    <header class="gorny"><h1>Trening</h1><nav>${ikona('historia', 'historia', 'Historia')}${ikona('ustawienia', 'ustawienia', 'Ustawienia')}</nav></header>
    <ul class="treningi">${Object.values(dane.treningi).map((t) => `<li><a href="#trening/${encodeURIComponent(t.id)}"><span><b>${esc(t.nazwa)}</b><small>${esc(t.rodzaj)}</small></span><span>${minuty(czasPlanu(budujPlan(t, wariantDla(t), dane)))} min</span></a></li>`).join('')}</ul></div>`;
}

let spis = false; // na karcie treningu: lista ćwiczeń zamiast mapy mięśni
function ekranTreningu([id]) {
  const t = dane.treningi[id];
  if (!t) { location.replace('#'); return undefined; }
  const wariant = wariantDla(t);
  const sprzet = sprzetTreningu(t, dane).map(opisSprzetu).join(', ') || 'bez sprzętu';

  app.innerHTML = `<section class="karta">
    <header class="gorny">${ikona('wstecz', '', 'Wróć')}<button class="przelacz">${spis ? 'Pokaż mięśnie' : 'Pokaż ćwiczenia'}</button></header>
    <h1>${esc(t.nazwa)}</h1>
    <p class="cichy">${minuty(czasPlanu(budujPlan(t, wariant, dane)))} min, ${esc(sprzet)}</p>
    <div class="srodek">${spis ? `<ol class="stacje">${t.stacje.map((s, i) => {
      const c = dane.cwiczenia[s.cwiczenie];
      return `<li><button data-stacja="${i}"><b>${esc(c.nazwa)}</b><span>${esc(poPolsku((c.miesnie ?? []).slice(0, 1)))}</span></button></li>`;
    }).join('')}</ol>` : mapa(t)}</div>
    <div class="dol">${t.tempo.length > 1 ? `<fieldset class="tempo"><legend class="znika">Praca / przerwa w sekundach</legend>${t.tempo.map((x, i) => `<label><input type="radio" name="tempo" value="${i}"${i === wariant ? ' checked' : ''}>${x.praca} / ${x.przerwa} s</label>`).join('')}</fieldset>` : ''}
    <button class="przycisk start">Start</button></div></section>`;

  const stacja = (n) => { const s = t.stacje[n], c = dane.cwiczenia[s.cwiczenie]; return [c, dane.sprzet[ciezarStacji(s, c)]]; };

  app.onclick = (e) => {
    const b = e.target.closest('button');
    if (b?.classList.contains('przelacz')) { spis = !spis; trasa(); app.querySelector('.przelacz').focus({ preventScroll: true }); }
    else if (b?.dataset.stacja) pokazCwiczenie(...stacja(Number(b.dataset.stacja)));
    else if (b?.classList.contains('start')) {
      sprzataj();
      sprzataj = () => {};
      wTreningu = true;
      scrollTo(0, 0);
      uruchomTrening(app, t, wariant, ekranKonca);
    }
  };
  app.onchange = (e) => {
    if (e.target.name !== 'tempo') return;
    tempa[t.id] = Number(e.target.value);
    pamiec.zapisz('bt.wybor', { tempo: tempa });
    trasa();
    app.querySelector('[name=tempo]:checked')?.focus({ preventScroll: true });
  };
  return () => { app.onclick = null; app.onchange = null; };
}

function ekranKonca({ wpis, pewny }) {
  wTreningu = false;
  let zapisany = pewny ? H.dodaj(wpis) : null;
  const rysuj = () => {
    const tydz = H.tydzien();
    app.innerHTML = `<section class="koniec"><h1>${wpis.ukonczony ? 'Gotowe' : 'Przerwany'}</h1>
      <p class="cichy">${esc(wpis.nazwa)}, ${minuty(wpis.sekundy)} min</p>
      <div class="srodek">${mapa(dane.treningi[wpis.trening])}</div>
      ${dniTygodnia(tydz)}<p class="znika">${treningow(tydz.ile)} w tym tygodniu</p>
      ${zapisany === false ? '<p class="uwaga">Przeglądarka nie pozwoliła zapisać treningu w historii.</p>' : ''}
      <div class="przyciski">${zapisany === null ? '<button class="przycisk zapisz">Zapisz w historii</button><button class="przycisk lekki wroc">Nie zapisuj</button>' : '<button class="przycisk wroc">Wróć</button>'}</div></section>`;
    kolorPaska();
    app.querySelector('.przycisk').focus({ preventScroll: true });
  };
  app.onclick = (e) => {
    if (e.target.closest('.zapisz')) { zapisany = H.dodaj(wpis); rysuj(); }
    else if (e.target.closest('.wroc')) { if (location.hash.length > 1) location.hash = ''; else trasa(); }
  };
  rysuj();
}

function ekranHistorii() {
  let usuwany = null;
  const rysuj = () => {
    const wpisy = H.historia().sort((a, b) => b.data.localeCompare(a.data));
    const grupy = new Map();
    for (const w of wpisy) {
      const k = H.poniedzialek(w.data).getTime();
      grupy.set(k, [...(grupy.get(k) ?? []), w]);
    }
    const dzien = (d, o) => new Date(d).toLocaleDateString('pl-PL', o);
    const tydz = H.tydzien();
    app.innerHTML = `<div class="tresc"><header class="gorny">${ikona('wstecz', '', 'Wróć')}</header><h1>Historia</h1>
      ${dniTygodnia(tydz)}<p class="cichy">${treningow(tydz.ile)} w tym tygodniu</p>
      ${[...grupy].map(([od, lista]) => {
        const nd = new Date(od); nd.setDate(nd.getDate() + 6);
        return `<section class="grupa"><h2>${dzien(od, { day: 'numeric', month: 'short' })} – ${dzien(nd, { day: 'numeric', month: 'short' })}<span>${treningow(lista.length)}, ${minuty(lista.reduce((s, w) => s + w.sekundy, 0))} min</span></h2>
        ${lista.map((w) => `<div class="wpis"><span><b>${esc(w.nazwa)}</b><small>${dzien(w.data, { weekday: 'long', day: 'numeric', month: 'long' })}${w.ukonczony ? '' : ', przerwany'}</small></span><span>${minuty(w.sekundy)} min</span><button class="lacze" data-usun="${esc(w.id)}">${usuwany === w.id ? 'Na pewno?' : 'Usuń'}</button></div>`).join('')}</section>`;
      }).join('')}
      ${wpisy.length ? '<div class="pola"><button class="przycisk lekki" data-plik="csv">Eksport CSV</button><button class="przycisk lekki" data-plik="json">Eksport JSON</button></div>' : '<p>Pierwszy ukończony trening pojawi się tutaj.</p>'}</div>`;
  };
  app.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const nazwa = `treningi-${H.dataLokalna(new Date())}`;
    if (b.dataset.plik === 'csv') H.pobierz(`${nazwa}.csv`, H.csv(), 'text/csv;charset=utf-8');
    else if (b.dataset.plik === 'json') H.pobierz(`${nazwa}.json`, JSON.stringify(H.historia(), null, 2), 'application/json');
    else if (b.dataset.usun) {
      const id = b.dataset.usun;
      if (usuwany === id) { H.usun(id); usuwany = null; } else usuwany = id;
      rysuj();
      app.querySelector(`[data-usun="${id}"]`)?.focus({ preventScroll: true });
    }
  };
  rysuj();
  return () => { app.onclick = null; };
}

function trasa() {
  if (wTreningu) return;
  sprzataj();
  sprzataj = () => {};
  const [ekran, ...reszta] = location.hash.slice(1).split('/').map(decodeURIComponent);
  const ekrany = { trening: ekranTreningu, historia: ekranHistorii, ustawienia: (r) => ustawienia(app, r) };
  sprzataj = (ekrany[ekran] ?? ekranListy)(reszta) ?? (() => {});
  kolorPaska();
}

try {
  await wczytaj();
  addEventListener('hashchange', () => { trasa(); if (!wTreningu) scrollTo(0, 0); });
  naZmianeGlosow(() => { if (location.hash === '#ustawienia/dzwiek' && !wTreningu) trasa(); });
  trasa();
  setTimeout(wczytaj3d, 400); // zawczasu, żeby postać była gotowa przed startem treningu
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
} catch (e) {
  app.innerHTML = `<p class="blad"><b>Nie udało się wczytać treningów.</b><br>${esc(e.message)}</p>`;
  console.error(e);
}
