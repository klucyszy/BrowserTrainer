// Arkusz wysuwany z dołu, na <dialog>: fokus, Esc i tło daje przeglądarka.
import { dane, biblioteka } from './dane.js';
import { ANIMACJE } from './figura.js';
import { ozyw, miniatura, ozywMiniatury } from './figura3d.js';
import { mapaMiesni, poPolsku, RAMKA_MIESNI } from './miesnie.js';
import { opisCiezaru, opisSprzetu } from './plan.js';
import { esc } from './ekran.js';

const ZAMKNIJ = '<button class="zamknij" aria-label="Zamknij"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';

export function okno(html, klasa, poZamknieciu) {
  const d = document.createElement('dialog');
  d.className = `okno ${klasa}`;
  d.innerHTML = `<div class="wnetrze">${ZAMKNIJ}${html}</div>`;
  document.body.append(d);
  const zmianaEkranu = () => d.close(); // gest „wstecz”
  d.addEventListener('close', () => { removeEventListener('hashchange', zmianaEkranu); poZamknieciu?.(); d.remove(); });
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.zamknij')) d.close(); });
  addEventListener('hashchange', zmianaEkranu);
  d.showModal();
  return d;
}

export function pokazCwiczenie(c, ciezar) {
  let figura;
  const d = okno(`
    <h2>${esc(c.nazwa)}</h2><p class="kg">${esc(opisCiezaru(c, ciezar, dane))}</p>
    ${ANIMACJE[c.animacja] ? '<div class="podglad"><svg class="figura" aria-hidden="true"></svg></div>' : ''}
    <ol class="kroki">${(c.kroki ?? []).map((k) => `<li>${esc(k)}</li>`).join('')}</ol>
    ${c.miesnie?.length ? `<div class="partie"><svg class="miesnie" viewBox="${RAMKA_MIESNI}" aria-hidden="true">${mapaMiesni(c.miesnie, c.pomocnicze ?? [])}</svg>
      <dl><dt class="glowne">Główne</dt><dd>${esc(poPolsku(c.miesnie))}</dd>${c.pomocnicze?.length ? `<dt class="pomoc">Pomocnicze</dt><dd>${esc(poPolsku(c.pomocnicze))}</dd>` : ''}</dl></div>` : ''}`,
  '', () => figura?.koniec());
  const svg = d.querySelector('.podglad svg');
  if (svg) { figura = ozyw(svg, { obracanie: true }); figura.pokaz(c, ciezar); }
}

const proste = (s) => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const LIMIT = 60;

/** Wybór ćwiczenia: najpierw Twoje, pod nimi biblioteka. Wywołuje gotowe(ćwiczenie, czyZBiblioteki). */
export function wybierzCwiczenie(gotowe) {
  const twoje = Object.values(dane.cwiczenia).sort((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl'));
  const mam = new Set(twoje.map((c) => c.id));
  let reszta = [];
  let blad = '';
  let sprzet = '';
  let puscMiniatury = () => {};
  const d = okno(`<h2>Wybierz ćwiczenie</h2>
    <input type="search" placeholder="Szukaj" aria-label="Szukaj ćwiczenia" enterkeyhint="search">
    <div class="filtry">${[['', 'Wszystko'], ['kettle', 'Kettle'], ['hantle', 'Hantle'], ['guma', 'Guma'], ['brak', 'Bez ciężaru']].map(([v, n]) => `<button data-sprzet="${v}" aria-pressed="${v === ''}">${n}</button>`).join('')}</div>
    <div class="wyniki"></div>`, 'wysokie', () => puscMiniatury());
  const pole = d.querySelector('input');
  const pozycja = (c) => {
    const ciezar = dane.sprzet[c.ciezar];
    const obraz = ANIMACJE[c.animacja] ? miniatura(c, ciezar?.typ) : `<svg class="miesnie" viewBox="${RAMKA_MIESNI}" aria-hidden="true">${mapaMiesni(c.miesnie ?? [], c.pomocnicze ?? [])}</svg>`;
    return `<li><button data-id="${esc(c.id)}"><span class="obraz">${obraz}</span><span><b>${esc(c.nazwa)}</b><small>${esc([ciezar ? opisSprzetu(ciezar) : '', poPolsku(c.miesnie ?? [])].filter(Boolean).join(', '))}</small></span></button></li>`;
  };
  const rysuj = () => {
    const slowa = proste(pole.value).split(/\s+/).filter(Boolean);
    const pasuje = (c) => {
      const typ = dane.sprzet[c.ciezar]?.typ ?? 'brak';
      if (sprzet && typ !== sprzet) return false;
      const t = proste(`${c.nazwa} ${poPolsku(c.miesnie ?? [])} ${dane.sprzet[c.ciezar]?.nazwa ?? ''}`);
      return slowa.every((s) => t.includes(s));
    };
    const a = twoje.filter(pasuje);
    const b = reszta.filter((c) => !mam.has(c.id) && pasuje(c));
    d.querySelector('.wyniki').innerHTML =
      (a.length ? `<h3>Twoje</h3><ul>${a.map(pozycja).join('')}</ul>` : '')
      + (b.length ? `<h3>Biblioteka, ${b.length}</h3><ul>${b.slice(0, LIMIT).map(pozycja).join('')}</ul>${b.length > LIMIT ? '<p>Wpisz nazwę lub mięsień, żeby zawęzić.</p>' : ''}` : '')
      + (!a.length && !b.length && !blad ? '<p>Nic nie pasuje. Spróbuj nazwy mięśnia, np. „pośladki”.</p>' : '') + (blad ? `<p class="uwaga">${esc(blad)}</p>` : '');
    puscMiniatury();
    puscMiniatury = ozywMiniatury(d.querySelector('.wyniki'), (id) => { const c = dane.cwiczenia[id] ?? reszta.find((x) => x.id === id); return { c, typ: dane.sprzet[c.ciezar]?.typ }; });
  };
  pole.addEventListener('input', rysuj);
  d.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.sprzet !== undefined) {
      sprzet = b.dataset.sprzet;
      d.querySelectorAll('[data-sprzet]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      rysuj();
    } else if (b?.dataset.id) {
      const wlasne = dane.cwiczenia[b.dataset.id];
      const c = wlasne ?? reszta.find((x) => x.id === b.dataset.id);
      d.close();
      gotowe(c, !wlasne);
    }
  });
  rysuj();
  biblioteka().then((x) => { reszta = x; }, () => { blad = 'Nie udało się wczytać biblioteki ćwiczeń.'; }).then(() => { if (d.open) rysuj(); });
}
/** Ćwiczenie z biblioteki w postaci, w jakiej trzyma je aplikacja. */
export const zBiblioteki = (c) => ({ ...structuredClone(c), ciezar: dane.sprzet[c.ciezar] ? c.ciezar : null, wskazowka: '', sprzet: [] });
