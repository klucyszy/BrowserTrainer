// Zamienia definicję treningu na płaską listę odcinków czasu. Bez DOM, więc da się to testować.

/** Ciężar stacji: stały z treningu, potem z listy `progres` dla poziomu (od 0), na końcu domyślny z ćwiczenia. */
export function ciezarStacji(stacja, cwiczenie, poziom = 0) {
  if (stacja.ciezar !== undefined) return stacja.ciezar;
  return stacja.progres ? stacja.progres[Math.min(poziom, stacja.progres.length - 1)] : cwiczenie.ciezar;
}

/** Ile poziomów ciężaru ma trening; 0 = trening bez progresu. */
export const ilePoziomow = (trening) => Math.max(0, ...trening.stacje.map((s) => (s.ciezar === undefined && s.progres?.length) || 0));

const NA_POZIOM = 3; // tyle ukończonych treningów na jednym poziomie
/** Stan progresu { nr: poziom od 0, razy: ukończone na nim treningi } po kolejnym ukończonym treningu. */
export function poTreningu({ nr = 0, razy = 0 } = {}, poziomow) {
  const ostatni = nr >= poziomow - 1;
  return !ostatni && razy + 1 >= NA_POZIOM ? { nr: nr + 1, razy: 0 } : { nr, razy: razy + 1 };
}

/** Stacje rozgrzewki lub rozciągania; trening może w nich podmienić ćwiczenia polem `zamiast`. */
const stacjeBloku = (id, trening, dane) => (trening[id] ? dane.bloki[id].stacje : [])
  .map((s) => ({ ...s, cwiczenie: trening.zamiast?.[s.cwiczenie] ?? s.cwiczenie }));

export function budujPlan(trening, wariant, dane, poziom = 0) {
  const tempo = trening.tempo[wariant] ?? trening.tempo[0];
  const plan = [];

  const stacje = trening.stacje.map((s) => {
    const cwiczenie = dane.cwiczenia[s.cwiczenie];
    return { cwiczenie, ciezar: dane.sprzet[ciezarStacji(s, cwiczenie, poziom)] ?? null };
  });

  const blok = (id) =>
    stacjeBloku(id, trening, dane).map((s) => ({
      faza: id, czas: s.czas, cwiczenie: dane.cwiczenia[s.cwiczenie], ciezar: null,
    }));

  // Odcinek bez pracy pokazuje zawsze to, co będzie po nim.
  const odpoczynek = (faza, czas, nastepny) => {
    if (czas > 0) plan.push({ ...nastepny, faza, czas });
  };

  const glowne = [];
  if (trening.uklad === 'serie') {
    stacje.forEach((s, i) => {
      for (let n = 1; n <= trening.ile; n++) {
        glowne.push({ ...s, faza: 'praca', czas: tempo.praca, stacja: i + 1, nr: n, nowaStacja: n === 1 });
      }
    });
  } else {
    for (let n = 1; n <= trening.ile; n++) {
      stacje.forEach((s, i) => {
        glowne.push({ ...s, faza: 'praca', czas: tempo.praca, stacja: i + 1, nr: n, nowyObwod: i === 0 });
      });
    }
  }

  const rozgrzewka = blok('rozgrzewka');
  const rozciaganie = blok('rozciaganie');

  odpoczynek('przygotowanie', dane.przygotowanie, rozgrzewka[0] ?? glowne[0]);
  plan.push(...rozgrzewka);
  if (rozgrzewka.length) odpoczynek('przejscie', dane.przejscie, glowne[0]);

  glowne.forEach((g, i) => {
    if (i > 0) {
      const dluga = g.nowaStacja || g.nowyObwod;
      odpoczynek(dluga ? 'dluga' : 'przerwa', dluga ? trening.miedzy : tempo.przerwa, g);
    }
    plan.push(g);
  });

  if (rozciaganie.length) {
    odpoczynek('przejscie', dane.przejscie, rozciaganie[0]);
    plan.push(...rozciaganie);
  }
  return plan;
}

export const czasPlanu = (plan) => plan.reduce((s, o) => s + o.czas, 0);
export const czyRuch = (o) => ['praca', 'rozgrzewka', 'rozciaganie'].includes(o.faza);

/** Sprzęt potrzebny na sam trening, w kolejności użycia. */
export function sprzetTreningu(trening, dane, poziom = 0) {
  const ids = new Set();
  const dodaj = (s, zCiezarem) => {
    const c = dane.cwiczenia[s.cwiczenie];
    if (zCiezarem) { const k = ciezarStacji(s, c, poziom); if (k) ids.add(k); }
    c.sprzet.forEach((x) => ids.add(x));
  };
  trening.stacje.forEach((s) => dodaj(s, true));
  for (const b of ['rozgrzewka', 'rozciaganie']) {
    stacjeBloku(b, trening, dane).forEach((s) => dodaj(s, false));
  }
  return [...ids].map((id) => dane.sprzet[id]).filter(Boolean);
}

/** Kettle, hantle i gumy to obciążenie do wyboru w ćwiczeniu; guma może nie mieć podanego oporu (kg). */
export const czyCiezar = (s) => Boolean(s.kg) || s.typ === 'guma';

export function opisSprzetu(s) {
  if (!s) return '';
  if (!s.kg) return s.nazwa;
  const kg = String(s.kg).replace('.', ',');
  return s.sztuk > 1 ? `${s.nazwa} ${s.sztuk} × ${kg} kg` : `${s.nazwa} ${kg} kg`;
}

/** Ciężar albo przybory, po które trzeba sięgnąć; mata leży cały czas. */
export function coPrzygotowac(cwiczenie, ciezar, dane) {
  if (ciezar) return opisSprzetu(ciezar);
  return cwiczenie.sprzet.filter((x) => x !== 'mata').map((x) => dane.sprzet[x]?.nazwa).filter(Boolean).join(', ');
}

export function opisCiezaru(cwiczenie, ciezar, dane) {
  return coPrzygotowac(cwiczenie, ciezar, dane) || 'Masa ciała';
}
