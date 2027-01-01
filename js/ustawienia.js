import * as D from './dane.js';
import { NAZWY_ANIMACJI, ozyw } from './figura.js';
import { budujPlan, czasPlanu, opisSprzetu, ciezarStacji } from './plan.js';
import { esc } from './ekran.js';
import { wybierzCwiczenie, zBiblioteki, pokazCwiczenie } from './okno.js';
import { opcje, ustawOpcje, odblokuj, sygnal, mow, polskiGlos } from './dzwiek.js';

const ZAKLADKI = [['treningi', 'Treningi'], ['cwiczenia', 'Ćwiczenia'], ['sprzet', 'Sprzęt'], ['dzwiek', 'Dźwięk']];
const IKONY = {
  gora: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  dol: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  usun: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const ikona = (akcja, i, opis, wyl) => `<button data-akcja="${akcja}" data-i="${i}" aria-label="${opis}"${wyl ? ' disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${IKONY[akcja]}</svg></button>`;
const opcjeSelect = (lista, wybrane) => lista.map(([v, n]) => `<option value="${esc(v)}"${v === wybrane ? ' selected' : ''}>${esc(n)}</option>`).join('');
const poNazwie = (a, b) => a.nazwa.localeCompare(b.nazwa, 'pl');
const liczba = (pole, etykieta, v, min, max, krok = 1) => `<label class="pole">${etykieta}<input type="number" inputmode="decimal" data-pole="${pole}" value="${v}" min="${min}" max="${max}" step="${krok}" required></label>`;
const ciezary = () => [['', 'Bez ciężaru'], ...Object.values(D.dane.sprzet).filter((s) => s.kg).map((s) => [s.id, opisSprzetu(s)])];
const rodzajDla = (zakladka, id) => (zakladka === 'treningi' && id in D.dane.bloki ? 'bloki' : zakladka);
const nazwaPozycji = (r, x) => (r === 'sprzet' ? opisSprzetu(x) : x.nazwa);
const lacze = (z, id) => `#ustawienia/${z}${id ? `/${encodeURIComponent(id)}` : ''}`;
const WSTECZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';

/* ---- lista ---- */
function lista(zakladka, pytaj) {
  const wiersze = (r, xs) => xs.map((x) => `<li><a href="${lacze(zakladka, x.id)}"><span>${esc(nazwaPozycji(r, x))}</span>${D.zmieniony(r, x.id) ? `<em>${D.wlasny(r, x.id) ? 'dodane' : 'zmienione'}</em>` : ''}</a></li>`).join('');
  const tresc = {
    treningi: () => `<ul class="spis">${wiersze('treningi', Object.values(D.dane.treningi))}${wiersze('bloki', Object.values(D.dane.bloki))}</ul>`,
    cwiczenia: () => `<button class="przycisk lekki" data-akcja="z-biblioteki">Dodaj ćwiczenie</button><ul class="spis">${wiersze('cwiczenia', Object.values(D.dane.cwiczenia).sort(poNazwie))}</ul>`,
    sprzet: () => `<button class="przycisk lekki" data-akcja="nowy-ciezar">Dodaj ciężar</button><ul class="spis">${wiersze('sprzet', Object.values(D.dane.sprzet))}</ul>`,
    dzwiek: () => `<label class="zaznacz"><input type="checkbox" data-dzwiek="glos"${opcje.glos ? ' checked' : ''}>Głos</label>
      <label class="zaznacz"><input type="checkbox" data-dzwiek="sygnaly"${opcje.sygnaly ? ' checked' : ''}>Sygnały</label>
      <button class="przycisk lekki" data-akcja="test">Sprawdź dźwięk</button>
      ${polskiGlos() ? '' : '<p class="uwaga">To urządzenie nie ma polskiego głosu. Dodasz go w ustawieniach systemu, w sekcji Dostępność.</p>'}`,
  }[zakladka]();
  return `<h1>Ustawienia</h1>
    <nav class="zakladki" aria-label="Sekcje ustawień">${ZAKLADKI.map(([z, n]) => `<a href="${lacze(z)}"${z === zakladka ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>
    <div class="formularz">${tresc}${D.saZmiany() && zakladka !== 'dzwiek' ? `<button class="lacze" data-akcja="wszystko">${pytaj ? 'Na pewno przywrócić wszystko?' : 'Przywróć wszystko'}</button>` : ''}</div>`;
}

/* ---- edycja ---- */
function edycjaTreningu(r, x) {
  const blok = r === 'bloki';
  const pola = blok ? '' : `<div class="pola">
      ${x.tempo.map((t, i) => `${liczba(`tempo.${i}.praca`, 'Praca, s', t.praca, 5, 600)}${liczba(`tempo.${i}.przerwa`, 'Przerwa, s', t.przerwa, 0, 600)}`).join('')}
      ${liczba('ile', x.uklad === 'serie' ? 'Serie' : 'Obwody', x.ile, 1, 20)}
      ${liczba('miedzy', 'Dłuższa przerwa, s', x.miedzy, 0, 600)}
      <label class="zaznacz"><input type="checkbox" data-pole="rozgrzewka"${x.rozgrzewka ? ' checked' : ''}>Rozgrzewka</label>
      <label class="zaznacz"><input type="checkbox" data-pole="rozciaganie"${x.rozciaganie ? ' checked' : ''}>Rozciąganie</label>
    </div>`;
  const stacje = x.stacje.map((s, i) => {
    const c = D.dane.cwiczenia[s.cwiczenie];
    const drugi = blok
      ? `<label class="sekundy"><input type="number" inputmode="numeric" data-pole="stacje.${i}.czas" value="${s.czas}" min="5" max="600" required aria-label="Czas w sekundach">s</label>`
      : `<select data-pole="stacje.${i}.ciezar" aria-label="Ciężar">${opcjeSelect(ciezary(), ciezarStacji(s, c) ?? '')}</select>`;
    return `<li><button class="wymien" data-akcja="wymien" data-i="${i}" aria-label="Zmień ćwiczenie: ${esc(c.nazwa)}">${esc(c.nazwa)}</button>${drugi}
      <span class="ikony">${ikona('gora', i, 'W górę', i === 0)}${ikona('dol', i, 'W dół', i === x.stacje.length - 1)}${ikona('usun', i, 'Usuń', x.stacje.length === 1)}</span></li>`;
  }).join('');
  return `${pola}<ol class="edycja-stacji">${stacje}</ol><button class="przycisk lekki" data-akcja="dodaj-stacje">Dodaj ćwiczenie</button>`;
}

const edycjaCwiczenia = (r, x) => `<button class="podglad na-zoltym" data-akcja="opis" aria-label="Pokaż opis ćwiczenia"><svg class="figura" aria-hidden="true"></svg></button>
    <label class="pole">Nazwa<input data-pole="nazwa" value="${esc(x.nazwa)}" maxlength="60" required></label>
    <label class="pole">Wskazówka<input data-pole="wskazowka" value="${esc(x.wskazowka)}" maxlength="60"></label>
    <label class="pole">Wymowa lektora<input data-pole="wymowa" value="${esc(x.wymowa ?? '')}" placeholder="${esc(x.nazwa)}" maxlength="60"></label>
    <label class="pole">Ciężar<select data-pole="ciezar">${opcjeSelect(ciezary(), x.ciezar ?? '')}</select></label>
    <label class="pole">Obraz<select data-pole="animacja">${opcjeSelect([['', 'Mapa mięśni'], ...NAZWY_ANIMACJI.map((n) => [n, `Sylwetka: ${n.replace(/-/g, ' ')}`])], x.animacja ?? '')}</select></label>
    <label class="zaznacz"><input type="checkbox" data-pole="jednostronne"${x.jednostronne ? ' checked' : ''}>Zmiana strony w połowie</label>`;

const edycjaSprzetu = (r, x) => `<label class="pole">Nazwa<input data-pole="nazwa" value="${esc(x.nazwa)}" maxlength="30" required></label>
    ${x.kg ? `<div class="pola"><label class="pole">Rodzaj<select data-pole="typ">${opcjeSelect([['kettle', 'Kettle'], ['hantle', 'Hantle']], x.typ)}</select></label>
    ${liczba('kg', 'Kilogramy', x.kg, 0.5, 200, 0.5)}${liczba('sztuk', 'Sztuk', x.sztuk, 1, 4)}</div>` : ''}`;

function edycja(zakladka, r, x, uwaga) {
  const wlasny = D.wlasny(r, x.id);
  const czas = r === 'bloki' ? x.stacje.reduce((s, y) => s + y.czas, 0) : r === 'treningi' ? czasPlanu(budujPlan(x, 0, D.dane)) : 0;
  return `<header class="gorny"><a class="wstecz" href="${lacze(zakladka)}" aria-label="Wróć">${WSTECZ}</a>${czas ? `<span>${Math.round(czas / 60)} min</span>` : ''}</header>
    <h1>${esc(nazwaPozycji(r, x))}</h1>
    <div class="formularz">${{ treningi: edycjaTreningu, bloki: edycjaTreningu, cwiczenia: edycjaCwiczenia, sprzet: edycjaSprzetu }[r](r, x)}
      ${wlasny || D.zmieniony(r, x.id) ? `<button class="lacze" data-akcja="przywroc">${wlasny ? 'Usuń' : 'Przywróć oryginał'}</button>` : ''}
      <p class="uwaga" role="alert">${esc(uwaga)}</p></div>`;
}

export function ustawienia(kontener, [zakladka = 'treningi', id]) {
  if (!ZAKLADKI.some(([z]) => z === zakladka)) zakladka = 'treningi';
  const r = rodzajDla(zakladka, id);
  let figura = null, pytaj = false, uwaga = '';
  const biezacy = () => structuredClone(D.dane[r][id]);

  const rysuj = () => {
    if (id && !D.dane[r]?.[id]) { location.replace(lacze(zakladka)); return; }
    const a = document.activeElement?.dataset ?? {};
    const klucz = a.pole ? `[data-pole="${a.pole}"]` : a.akcja ? `[data-akcja="${a.akcja}"]${a.i ? `[data-i="${a.i}"]` : ''}` : null;
    figura?.koniec();
    figura = null;
    kontener.innerHTML = `<div class="tresc">${id ? edycja(zakladka, r, D.dane[r][id], uwaga) : lista(zakladka, pytaj)}</div>`;
    if (id && r === 'cwiczenia') {
      const x = D.dane.cwiczenia[id];
      figura = ozyw(kontener.querySelector('.podglad svg'));
      figura.pokaz(x, D.dane.sprzet[x.ciezar]);
    }
    if (klucz) kontener.querySelector(klucz)?.focus({ preventScroll: true });
  };

  const zapisz = (rodzaj, x) => {
    uwaga = D.zmien(rodzaj, x.id, x) ? '' : 'Przeglądarka nie pozwala zapisać zmian. Znikną po zamknięciu karty.';
  };
  const wybierz = (uzyj) => wybierzCwiczenie((c, zBib) => {
    if (zBib) zapisz('cwiczenia', zBiblioteki(c));
    uzyj(c.id);
  });

  kontener.onchange = (e) => {
    const el = e.target;
    if (el.dataset.dzwiek) return ustawOpcje({ [el.dataset.dzwiek]: el.checked });
    const sciezka = el.dataset.pole?.split('.');
    if (!sciezka) return;
    if (!el.checkValidity() || (el.required && !el.value.trim())) { el.reportValidity(); return; }
    const x = biezacy();
    const ostatni = sciezka.pop();
    const cel = sciezka.reduce((o, k) => o[k], x);
    const v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) : el.value.trim();
    if (ostatni === 'ciezar') {
      const domyslny = r === 'treningi' ? D.dane.cwiczenia[cel.cwiczenie].ciezar : undefined;
      if ((v || null) === domyslny) delete cel.ciezar; else cel.ciezar = v || null;
    } else if (ostatni === 'animacja') cel.animacja = v || null;
    else cel[ostatni] = v;
    zapisz(r, x);
    setTimeout(rysuj); // po przeniesieniu fokusu
  };

  kontener.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const { akcja } = b.dataset;
    const i = Number(b.dataset.i);
    uwaga = '';
    if (akcja === 'test') { odblokuj(); sygnal.odliczanie(); mow('Przerwa. Następne: goblet skłot, kettel 12 kilo.', 400); return; }
    if (akcja === 'opis') { const x = biezacy(); return pokazCwiczenie(x, D.dane.sprzet[x.ciezar]); }
    if (akcja === 'z-biblioteki') return wybierz((nowe) => { location.hash = lacze('cwiczenia', nowe); });
    if (akcja === 'nowy-ciezar') {
      const nowy = { id: `sprzet-${Date.now().toString(36)}`, nazwa: 'Kettle', typ: 'kettle', sztuk: 1, kg: 16 };
      zapisz('sprzet', nowy);
      location.hash = lacze('sprzet', nowy.id);
      return;
    }
    if (akcja === 'wszystko') {
      if (pytaj) D.przywrocWszystko();
      pytaj = !pytaj;
    } else if (akcja === 'przywroc') {
      const gdzie = D.wlasny(r, id) ? D.gdzieUzywane(r, id) : [];
      if (gdzie.length) uwaga = `Najpierw usuń z: ${gdzie.join(', ')}.`;
      else D.przywroc(r, id);
    } else if (akcja === 'wymien') {
      return wybierz((nowe) => {
        const x = biezacy();
        x.stacje[i].cwiczenie = nowe;
        delete x.stacje[i].ciezar; // nowe ćwiczenie wnosi własny ciężar
        zapisz(r, x);
        rysuj();
      });
    } else if (akcja === 'dodaj-stacje') {
      return wybierz((nowe) => {
        const x = biezacy();
        x.stacje.push(r === 'bloki' ? { cwiczenie: nowe, czas: x.stacje.at(-1).czas } : { cwiczenie: nowe });
        zapisz(r, x);
        rysuj();
      });
    } else {
      const x = biezacy();
      const st = x.stacje;
      if (akcja === 'usun') st.splice(i, 1);
      else if (akcja === 'gora') st.splice(i - 1, 0, ...st.splice(i, 1));
      else if (akcja === 'dol') st.splice(i + 1, 0, ...st.splice(i, 1));
      zapisz(r, x);
    }
    rysuj();
  };

  rysuj();
  return () => { figura?.koniec(); kontener.onclick = null; kontener.onchange = null; };
}
