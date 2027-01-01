// Trzy pliki JSON to oryginał. Zmiany z ustawień leżą osobno w localStorage i nakładają się na oryginał.

const KLUCZ = 'bt.zmiany';
export const pamiec = {
  czytaj(klucz, domyslnie) {
    try { return JSON.parse(localStorage.getItem(klucz)) ?? domyslnie; } catch { return domyslnie; }
  },
  zapisz(klucz, wartosc) {
    try { localStorage.setItem(klucz, JSON.stringify(wartosc)); return true; } catch { return false; }
  },
};

const RODZAJE = ['sprzet', 'cwiczenia', 'treningi', 'bloki'];
const pusteZmiany = () => Object.fromEntries(RODZAJE.map((r) => [r, {}]));
const wgId = (lista) => Object.fromEntries(lista.map((x) => [x.id, x]));

let oryginal;
let zmiany = pusteZmiany();
export let dane;

function zloz() {
  dane = { przygotowanie: oryginal.przygotowanie, przejscie: oryginal.przejscie };
  for (const r of RODZAJE) {
    dane[r] = { ...oryginal[r] };
    // Pola, których zmiana nie zna (np. dodane w nowszej wersji pliku), biorą się z oryginału.
    for (const [id, z] of Object.entries(zmiany[r])) dane[r][id] = { ...oryginal[r][id], ...structuredClone(z) };
  }
}

export async function wczytaj() {
  const plik = async (n) => {
    const o = await fetch(`dane/${n}.json`, { cache: 'no-store' });
    if (!o.ok) throw new Error(`Nie ma pliku dane/${n}.json`);
    try { return await o.json(); } catch (e) { throw new Error(`Błąd składni w dane/${n}.json: ${e.message}`); }
  };
  const [sprzet, cwiczenia, t] = await Promise.all([plik('sprzet'), plik('cwiczenia'), plik('treningi')]);
  oryginal = { ...t, sprzet: wgId(sprzet), cwiczenia: wgId(cwiczenia), treningi: wgId(t.treningi), bloki: wgId(t.bloki) };
  zmiany = { ...pusteZmiany(), ...pamiec.czytaj(KLUCZ, {}) };
  zloz();
  for (const x of [...Object.values(dane.treningi), ...Object.values(dane.bloki)]) {
    for (const s of x.stacje) {
      if (!dane.cwiczenia[s.cwiczenie]) throw new Error(`„${x.nazwa}” używa ćwiczenia „${s.cwiczenie}”, którego nie ma w cwiczenia.json`);
    }
  }
}

let bib;
/** Dodatkowe ćwiczenia do wyboru; duży plik, więc dopiero na żądanie. */
export async function biblioteka() {
  bib ??= fetch('dane/biblioteka.json').then((o) => { if (!o.ok) throw new Error('Nie ma pliku dane/biblioteka.json'); return o.json(); });
  try { return await bib; } catch (e) { bib = null; throw e; }
}

export function zmien(rodzaj, id, obiekt) {
  const org = oryginal[rodzaj][id];
  if (org && JSON.stringify(org) === JSON.stringify(obiekt)) delete zmiany[rodzaj][id];
  else zmiany[rodzaj][id] = structuredClone(obiekt);
  zloz();
  return pamiec.zapisz(KLUCZ, zmiany);
}
/** Cofa zmiany; pozycję dodaną ręcznie usuwa. */
export function przywroc(rodzaj, id) {
  delete zmiany[rodzaj][id];
  zloz();
  pamiec.zapisz(KLUCZ, zmiany);
}
export function przywrocWszystko() {
  zmiany = pusteZmiany();
  zloz();
  pamiec.zapisz(KLUCZ, zmiany);
}
export const zmieniony = (rodzaj, id) => id in zmiany[rodzaj];
export const wlasny = (rodzaj, id) => !(id in oryginal[rodzaj]);
export const saZmiany = () => RODZAJE.some((r) => Object.keys(zmiany[r]).length);

export function gdzieUzywane(rodzaj, id) {
  const nazwy = [];
  if (rodzaj === 'sprzet') {
    for (const c of Object.values(dane.cwiczenia)) if (c.ciezar === id || c.sprzet.includes(id)) nazwy.push(c.nazwa);
  }
  for (const t of [...Object.values(dane.treningi), ...Object.values(dane.bloki)]) {
    if (t.stacje.some((s) => (rodzaj === 'sprzet' ? s.ciezar : s.cwiczenie) === id)) nazwy.push(t.nazwa);
  }
  return nazwy;
}
