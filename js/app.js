import { wczytaj, dane, pamiec } from './dane.js';
import * as H from './historia.js';
import { budujPlan, czasPlanu, sprzetTreningu, opisSprzetu, opisCiezaru, ciezarStacji } from './plan.js';
import { ozyw } from './figura.js';
import { esc, pasek, uruchomTrening, kolorPaska } from './ekran.js';
import { ustawienia } from './ustawienia.js';
import { pokazCwiczenie } from './okno.js';
import { naZmianeGlosow } from './dzwiek.js';

const app = document.getElementById('app');
const tempa = pamiec.czytaj('bt.wybor', {}).tempo ?? {};
let sprzataj = () => {};
let wTreningu = false;

const minuty = (s) => Math.max(1, Math.round(s / 60));
const treningow = (n) => `${n} ${H.odmiana(n, ['trening', 'treningi', 'treningów'])}`;
const dniTygodnia = (t) => `<ul class="dni" aria-hidden="true">${H.DNI.map((d, i) => `<li class="${t.dni[i] ? 'jest' : ''}${i === t.dzis ? ' dzis' : ''}">${d}</li>`).join('')}</ul>`;
const wariantDla = (t) => (t.tempo[tempa[t.id]] ? tempa[t.id] : 0);

const MENU = [
  ['', 'Treningi', '<path d="M9 9C5-1 19-1 15 9"/><circle cx="12" cy="15" r="6.5"/>'],
  ['historia', 'Historia', '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>'],
  ['ustawienia', 'Ustawienia', '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>'],
];
const menu = (tu) => `<nav class="menu" aria-label="Menu">${MENU.map(([h, n, i]) => `<a href="#${h}"${h === tu ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg>${n}</a>`).join('')}</nav>`;

function ekranListy() {
  const tydz = H.tydzien();
  app.innerHTML = `<div class="tresc">
    <header class="tydzien">${dniTygodnia(tydz)}<p>${treningow(tydz.ile)} w tym tygodniu</p></header>
    <ul class="treningi">${Object.values(dane.treningi).map((t) => {
      const plan = budujPlan(t, wariantDla(t), dane);
      return `<li><a href="#trening/${encodeURIComponent(t.id)}"><span class="nazwa">${esc(t.nazwa)}</span><span class="czas"><b>${minuty(czasPlanu(plan))} min</b>${esc(t.rodzaj)}</span>${pasek(plan)}</a></li>`;
    }).join('')}</ul></div>`;
}

function ekranTreningu([id]) {
  const t = dane.treningi[id];
  if (!t) { location.replace('#'); return undefined; }
  const wariant = wariantDla(t);
  const plan = budujPlan(t, wariant, dane);
  const { praca, przerwa } = t.tempo[wariant];
  const liczby = [
    [t.ile, H.odmiana(t.ile, t.uklad === 'serie' ? ['seria', 'serie', 'serii'] : ['obwód', 'obwody', 'obwodów'])],
    [praca, 's pracy'], [przerwa, 's przerwy'], [minuty(czasPlanu(plan)), 'min'],
  ];

  app.innerHTML = `<section class="karta na-zoltym">
    <header class="gorny"><a class="wstecz" href="#" aria-label="Wróć"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a></header>
    <h1>${esc(t.nazwa)}</h1>
    <dl class="liczby">${liczby.map(([n, o]) => `<div><dd>${n}</dd><dt>${o}</dt></div>`).join('')}</dl>
    ${pasek(plan)}
    ${t.tempo.length > 1 ? `<fieldset class="tempo"><legend class="znika">Praca / przerwa</legend>${t.tempo.map((x, i) => `<label><input type="radio" name="tempo" value="${i}"${i === wariant ? ' checked' : ''}>${x.praca}/${x.przerwa}</label>`).join('')}</fieldset>` : ''}
    <div class="scena"><svg class="figura" aria-hidden="true"></svg></div>
    <ol class="stacje">${t.stacje.map((s, i) => {
      const c = dane.cwiczenia[s.cwiczenie];
      return `<li><button data-stacja="${i}"><b>${esc(c.nazwa)}</b><span>${esc(opisCiezaru(c, dane.sprzet[ciezarStacji(s, c)], dane))}</span></button></li>`;
    }).join('')}</ol>
    <p class="sprzet"><b>Przygotuj</b> ${esc(sprzetTreningu(t, dane).map(opisSprzetu).join(', ') || 'tylko miejsce na podłodze')}</p>
    <div class="dol"><button class="start">Start</button></div></section>`;

  const figura = ozyw(app.querySelector('.figura'));
  const stacje = [...app.querySelectorAll('[data-stacja]')];
  const stacja = (n) => { const s = t.stacje[n], c = dane.cwiczenia[s.cwiczenie]; return [c, dane.sprzet[ciezarStacji(s, c)]]; };
  let nr = -1;
  const nastepna = () => {
    nr = (nr + 1) % stacje.length;
    figura.pokaz(...stacja(nr));
    stacje.forEach((b, i) => b.classList.toggle('teraz', i === nr));
  };
  nastepna();
  const kolejka = setInterval(nastepna, 4200);

  app.onclick = (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.stacja) pokazCwiczenie(...stacja(Number(b.dataset.stacja)));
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
  return () => { clearInterval(kolejka); figura.koniec(); app.onclick = null; app.onchange = null; };
}

function ekranKonca({ wpis, pewny }) {
  wTreningu = false;
  let zapisany = pewny ? H.dodaj(wpis) : null;
  const rysuj = () => {
    const tydz = H.tydzien();
    app.innerHTML = `<section class="koniec na-zoltym"><div class="kolumna"><h1>${wpis.ukonczony ? 'Gotowe' : 'Przerwany'}</h1>
      <p><b>${esc(wpis.nazwa)}</b>, ${minuty(wpis.sekundy)} min</p>${dniTygodnia(tydz)}<p>${treningow(tydz.ile)} w tym tygodniu</p>
      ${zapisany === false ? '<p class="uwaga">Przeglądarka nie pozwoliła zapisać treningu w historii.</p>' : ''}
      <div class="przyciski">${zapisany === null ? '<button class="przycisk zapisz">Zapisz w historii</button><button class="przycisk lekki wroc">Nie zapisuj</button>' : '<button class="przycisk wroc">Wróć</button>'}</div></div></section>`;
    kolorPaska(app.querySelector('.koniec'));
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
    app.innerHTML = `<div class="tresc"><h1>Historia</h1>
      ${wpisy.length ? '<div class="pola"><button class="przycisk lekki" data-plik="csv">Eksport CSV</button><button class="przycisk lekki" data-plik="json">Eksport JSON</button></div>' : '<p>Pierwszy ukończony trening pojawi się tutaj.</p>'}
      ${[...grupy].map(([od, lista]) => {
        const nd = new Date(od); nd.setDate(nd.getDate() + 6);
        return `<section class="grupa"><h2>${dzien(od, { day: 'numeric', month: 'short' })} – ${dzien(nd, { day: 'numeric', month: 'short' })}<span>${treningow(lista.length)}, ${minuty(lista.reduce((s, w) => s + w.sekundy, 0))} min</span></h2>
        ${lista.map((w) => `<div class="wpis"><span><b>${esc(w.nazwa)}</b><small>${dzien(w.data, { weekday: 'long', day: 'numeric', month: 'long' })}${w.ukonczony ? '' : ', przerwany'}</small></span><span>${minuty(w.sekundy)} min</span><button class="lacze" data-usun="${esc(w.id)}">${usuwany === w.id ? 'Na pewno?' : 'Usuń'}</button></div>`).join('')}</section>`;
      }).join('')}</div>`;
    app.insertAdjacentHTML('beforeend', menu('historia'));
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
  const ekrany = { trening: ekranTreningu, historia: ekranHistorii, ustawienia: (r) => ustawieniaZMenu(r) };
  sprzataj = (ekrany[ekran] ?? ekranListy)(reszta) ?? (() => {});
  if (!ekrany[ekran]) app.insertAdjacentHTML('beforeend', menu(''));
  kolorPaska(app.querySelector('.karta'));
}

// Ustawienia przerysowują swój kontener, więc menu stoi obok niego.
function ustawieniaZMenu(reszta) {
  app.innerHTML = `<div></div>${menu('ustawienia')}`;
  return ustawienia(app.firstElementChild, reszta);
}

try {
  await wczytaj();
  addEventListener('hashchange', () => { trasa(); if (!wTreningu) scrollTo(0, 0); });
  naZmianeGlosow(() => { if (location.hash === '#ustawienia/dzwiek' && !wTreningu) trasa(); });
  trasa();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
} catch (e) {
  app.innerHTML = `<p class="blad"><b>Nie udało się wczytać treningów.</b><br>${esc(e.message)}</p>`;
  console.error(e);
}
