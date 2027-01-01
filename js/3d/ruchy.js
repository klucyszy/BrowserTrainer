// Ruchy postaci 3D jako dane. Układ: x w lewo postaci, y w górę od podłogi, z w przód; metry i stopnie.
//
// Poza:
//   b: miednica [x, y, z] (stojąc y = 0,925)   br: jej obrót [pochylenie w przód, przechył na lewy bok, skręt w lewo]
//   k: dodatkowe zgięcie kręgosłupa, g: głowy i szyi, oba jak br
//   r: obie ręce (opisana lewa, prawa jest lustrem) albo rL i rP; tak samo nogi: n albo nL i nP
// Ręka:
//   w: układ celu: 'swiat', 'tulow' (punkt na stojącym ciele, jedzie z tułowiem), 'bark' (od stawu barkowego, osie świata)
//   c: cel nadgarstka; ch: 1 = cel to środek chwytu   pol: [kąt od pionu w dół, 0 w przód - 90 w bok, odległość] od barku
//   zg: kąt zgięcia łokcia (0 = w dół, 90 = w przód, 180 = w górę), wtedy c to łokieć
//   l: w którą stronę łokieć   p: kierunek palców (bez niego dłoń przedłuża przedramię)   gr: kierunek grzbietu dłoni
//   z: zacisk 0-1   pl: dłoń płasko 0-1   bk: [uniesienie barku, wysunięcie w przód]
// Noga:
//   s: kostka (stopa płasko: y = 0,066)   k: w którą stronę kolano   st: pochylenie stopy (90 = palce w dół)
//   ro: palce na zewnątrz   sw: 1 = stopa swobodnie za łydką
// Klatki: [czas dojścia w s, poza]; bez pozy = zatrzymanie.

const KOSTKA = 0.066, BARK = 1.386;
const RAD = Math.PI / 180;

// ---- domyślne części pozy ----
const REKA = { w: 'bark', c: [0, 0, 0], l: [0.25, 0, -1], p: [0, -1, 0], pw: 0, gr: [1, 0, 0.1], z: 0.25, pl: 0, ch: 0, bk: [0, 0] };
const WISI = { pol: [6, 70, 0.512] };
const NOGA = { s: [0.1, KOSTKA, 0.01], k: [0.12, 0, 1], st: 0, ro: 8, sw: 0 };
const lustroV = (v) => [-v[0], v[1], v[2]];
const lustroReki = (r) => ({ ...r, c: lustroV(r.c), l: lustroV(r.l), p: lustroV(r.p), gr: lustroV(r.gr), ...(r.pol && { pol: [r.pol[0], -r.pol[1], r.pol[2]] }) });
const lustroNogi = (n) => ({ ...n, s: lustroV(n.s), k: lustroV(n.k) });
const reka = (r) => ({ ...REKA, ...(r.p ? { pw: 1 } : {}), ...r });
const noga = (n) => ({ ...NOGA, ...n });

/** Uzupełnia pozę: obie ręce i nogi osobno, wszystkie pola podane. */
export function normalizuj(p) {
  if (p.pelna) return p;
  const r = reka(p.r ?? WISI), n = noga(p.n ?? {});
  return {
    pelna: true, b: p.b ?? [0, 0.925, 0], br: p.br ?? [0, 0, 0], k: p.k ?? [0, 0, 0], g: p.g ?? [0, 0, 0],
    rL: p.rL ? reka(p.rL) : r, rP: p.rP ? reka(p.rP) : lustroReki(r),
    nL: p.nL ? noga(p.nL) : n, nP: p.nP ? noga(p.nP) : lustroNogi(n),
    ...(p.pr && { pr: p.pr }),
  };
}
/** Ta sama poza na drugą stronę. */
function odbij(p0) {
  const p = normalizuj(p0), o = ([a, b, c]) => [a, -b, -c];
  return { ...p, b: lustroV(p.b), br: o(p.br), k: o(p.k), g: o(p.g), rL: lustroReki(p.rP), rP: lustroReki(p.rL), nL: lustroNogi(p.nP), nP: lustroNogi(p.nL), ...(p.pr && { pr: lustroV(p.pr) }) };
}
const naZmiane = (kl) => [...kl, ...kl.map(([t, p]) => [t, p && odbij(p)])];

// ---- często używane ----
/** Noga na palcach: podaje się miejsce palców i kąt stopy, kostka wynika z długości stopy. */
function palce(x, z, kat, y = 0) {
  const a = kat * RAD;
  return { s: [x, y + 0.014 + 0.052 * Math.cos(a) + 0.092 * Math.sin(a), z + 0.052 * Math.sin(a) - 0.092 * Math.cos(a)], st: kat };
}
const podloga = (x, z, o = {}) => ({ w: 'swiat', c: [x, 0.03, z], p: [0.1, 0, 1], gr: [0, 1, 0], l: [0.75, 0.2, -1], pl: 1, z: 0, ...o });
/** Ciało w jednej linii, oparte na palcach stóp w z = palceZ, pochylone o kat. */
function prosto(kat, palceZ, x = 0.09) {
  const n = { ...palce(x, palceZ, kat - 6), ro: 0, k: [0, -0.3, 1] }, a = kat * RAD;
  return { b: [0, n.s[1] + 0.87 * Math.cos(a) + 0.007 * Math.sin(a), n.s[2] + 0.87 * Math.sin(a) - 0.007 * Math.cos(a)], br: [kat, 0, 0], g: [-20, 0, 0], n };
}
const SZEROKO = { s: [0.165, KOSTKA, 0.01], k: [0.42, 0, 1], ro: 17 };
/** Ciężar lub dłonie przy klatce, zależnie od sprzętu. */
const przyKlatce = (typ) => (typ === 'kettle' ? { w: 'tulow', c: [0.064, 1.335, 0.3], ch: 1, p: [-0.1, 0.8, 0.6], gr: [1, 0.1, 0], l: [0.3, -1, 0.15], z: 0.75, bk: [0, 6] }
  : typ ? { w: 'tulow', c: [0.19, 1.36, 0.19], p: [0, 1, 0.15], gr: [1, 0, 0.1], l: [0.35, -1, 0.2], z: 0.95 }
    : { w: 'tulow', c: [0.035, 1.27, 0.29], p: [-0.25, 0.8, 0.5], gr: [0.8, 0, 0.5], l: [0.5, -1, 0.1], z: 0.45, bk: [0, 8] });
const nadGlowa = (typ) => (typ === 'kettle' ? { ...przyKlatce(typ), c: [0.064, 1.95, 0.08], p: [0, 1, 0.1], bk: [16, 4] }
  : { ...przyKlatce(typ ?? 'hantle'), c: [0.16, 1.97, 0.06], p: [0, 1, 0], l: [1, 0, 0.3], bk: [18, 0] });
const przysiadDol = (r) => ({ b: [0, 0.47, -0.16], br: [25, 0, 0], k: [5, 0, 0], g: [-20, 0, 0], n: { ...SZEROKO, k: [0.5, 0, 1] }, r });
const NA_BIODRACH = { w: 'tulow', c: [0.2, 1.02, 0.05], p: [-0.5, -0.5, 0.6], gr: [0.8, 0.2, 0.3], l: [1, 0, -0.7], z: 0.2 };
const ZAWIAS = { b: [0, 0.73, -0.2], br: [60, 0, 0], k: [4, 0, 0], g: [-28, 0, 0], n: { s: [0.12, KOSTKA, 0.01] } };
const LEZY = { b: [0, 0.11, 0], br: [-90, 0, 0] };
const STOPY_LEZAC = { s: [0.11, KOSTKA, 0.42], k: [0.05, 1, 0.3], ro: 3 };
const PRZY_BIODRACH = { w: 'swiat', c: [0.27, 0.035, -0.03], p: [0.1, 0, 1], gr: [0, 1, 0], l: [0.6, 0.4, -1], pl: 0.7, z: 0 };
const KLECZY = { s: [0.1, 0.045, -0.44], k: [0, -1, 0.5], st: 172, ro: 0 };
const CZWORAKI = { b: [0, 0.495, 0], br: [88, 0, 0], g: [-14, 0, 0], r: podloga(0.17, 0.45), n: KLECZY };
/** Dłonie z tyłu na podłodze, palce na zewnątrz. */
const ztylu = (z) => podloga(0.2, z, { p: [0.7, 0, -0.7], l: [0.3, 0.2, -1], bk: [-10, -6] });
const kolo = (kat) => { // krążenie ramion: przód prosto, tyłem szerzej, bo tak pozwala bark
  const a = kat * RAD, zz = Math.sin(a), y = -Math.cos(a), x = zz > 0 ? 0.12 : 0.12 + 0.75 * -zz, d = Math.hypot(x, y, zz * (zz > 0 ? 1 : 0.55));
  return { c: [(x / d) * 0.51, (y / d) * 0.51, ((zz * (zz > 0 ? 1 : 0.55)) / d) * 0.51], gr: [1, 0, 0.1], bk: [y > 0 ? 16 * y : 0, 0], l: [0.4, 0, -1] };
};

// chwyt: 'oburacz' (jeden kettle, dwa hantle), 'prawa' (tylko prawa dłoń), 'jeden' (jeden hantel w obu dłoniach); bez pola ćwiczenie nie ma ciężaru
// kettle: jak ustawiony jest kettle trzymany oburącz - 'tulow' przy klatce, 'ramie' wzdłuż rąk, bez pola zwisa
// guma: którędy biegnie - 'plecy', 'biodra', 'kolana', 'dlonie' (między dłońmi), 'kark' (za głową), 'zaplecy'; bez pola od stóp do dłoni
// krzeslo: true = przed postacią, 'tyl' = za nią, 'oparcie' = przed nią, oparciem do niej
// wolniej: ile razy wydłużyć wszystkie czasy; ruchy dynamiczne mają być spokojne i czytelne (prośba Kamila)
// kam: [kąt od przodu w stronę lewego boku postaci, wysokość], strona: tylko te mięśnie pracują
export const RUCHY = {
  'przysiad': { chwyt: 'oburacz', kettle: 'tulow', kam: [24, 6], klatki: (typ) => { const r = przyKlatce(typ); return [
    [1, { n: SZEROKO, r }], [0.3], [1.6, przysiadDol(r)], [0.25]]; } },
  'wioslowanie': { kam: [-112, 27], chwyt: 'prawa', strona: 'P', klatki: () => { const p = (s) => ({
    b: [0, 0.735, -0.1], br: [62, 0, -s], k: [5 - 3 * s, 0, 3 - 10 * s], g: [-28, 0, 5 * s],
    nL: { s: [0.1, KOSTKA, 0.25], k: [0.14, 0, 1], ro: 5 }, nP: { ...palce(-0.15, -0.42, 20), ro: 15, k: [-0.12, 0, 1] },
    rL: { w: 'swiat', c: [0.15, 0.625, 0.225], p: [-0.55, -0.45, 0.6], gr: [0.35, 0.8, 0.45], l: [1, 0.5, -0.3], z: 0.35, bk: [0, 5] },
    rP: { w: 'swiat', c: s ? [-0.19, 0.75, 0.12] : [-0.17, 0.42, 0.33], ch: 1, p: [0, -1, 0.05], gr: [-1, 0, 0], l: [-0.2, 0.7, -1], z: 0.95, bk: s ? [2, -13] : [-2, 14] } });
    return [[1.4, p(0)], [0.25], [0.85, p(1)], [0.3]]; } },
  'martwy-ciag': { chwyt: 'oburacz', kam: [112, 9], klatki: (typ) => {
    const x = typ === 'kettle' ? 0.045 : 0.15, r = { w: 'swiat', ch: 1, p: [0, -1, 0.05], gr: [0.3, 0, 1], l: [1, 0, -0.5], z: typ ? 0.95 : 0.3 };
    return [[1.1, { b: [0, 0.928, 0.01], n: { s: [0.12, KOSTKA, 0.01] }, r: { ...r, c: [x, 0.79, 0.13] } }], [0.3],
      [1.5, { ...ZAWIAS, r: { ...r, c: [x, 0.36, 0.2], bk: [0, 8] } }], [0.2]]; } },
  'wyciskanie': { chwyt: 'oburacz', kettle: 'tulow', kam: [22, 4], klatki: (typ) => { const n = { s: [0.13, KOSTKA, 0.01] }; return [
    [1.3, { n, r: typ === 'kettle' ? przyKlatce(typ) : { ...przyKlatce('hantle'), c: [0.27, 1.41, 0.12], gr: [0, 0, -1], p: [0, 1, 0], l: [0.5, -1, 0] } }], [0.2],
    [0.9, { n, br: [-2, 0, 0], r: typ === 'kettle' ? nadGlowa(typ) : { ...nadGlowa('hantle'), gr: [0, 0, -1] } }], [0.35]]; } },
  'wykrok': { chwyt: 'oburacz', kettle: 'tulow', kam: [56, 7], klatki: (typ) => { const r = przyKlatce(typ), nL = { s: [0.1, KOSTKA, 0.01], ro: 4 };
    const nP = (o) => ({ k: [-0.05, 0, 1], ro: 4, ...o });
    return naZmiane([[0.4, { r, nL, nP: nP({ s: [-0.1, KOSTKA, 0.01] }) }], [0.15],
      [0.4, { r, b: [0, 0.89, -0.12], br: [6, 0, 0], nL, nP: nP(palce(-0.1, -0.42, 40, 0.07)) }],
      [0.75, { r, b: [0, 0.525, -0.37], br: [6, 0, 0], g: [-4, 0, 0], nL, nP: nP(palce(-0.1, -0.79, 55)) }], [0.2],
      [0.6, { r, b: [0, 0.89, -0.12], br: [8, 0, 0], nL, nP: nP(palce(-0.1, -0.42, 40, 0.07)) }]]); } },
  'pompka': { kam: [42, 9], guma: 'plecy', klatki: () => { const r = podloga(0.25, 0.37); return [
    [0.85, { ...prosto(72, -0.95), r: { ...r, bk: [0, 9] } }], [0.3], [1.3, { ...prosto(84, -0.95), g: [-14, 0, 0], r: { ...r, bk: [0, -8] } }], [0.15]]; } },
  'skoki': { wolniej: 1.5, kam: [28, 5], klatki: () => { const r = { zg: 82, c: [0.07, -0.265, -0.05], gr: [1, 0, 0], z: 0.6 }, x = 0.08; return [
    [0.17, { b: [0, 1.01, 0], r: { ...r, zg: 70 }, n: { ...palce(x, 0.1, 42, 0.07), ro: 5 } }], [0.17, { b: [0, 0.94, 0], r, n: { ...palce(x, 0.1, 22), ro: 5 } }],
    [0.12, { b: [0, 0.875, -0.03], br: [7, 0, 0], r: { ...r, zg: 95 }, n: { s: [x, KOSTKA, 0.01], ro: 5 } }], [0.12, { b: [0, 0.95, 0], r, n: { ...palce(x, 0.1, 26), ro: 5 } }]]; } },
  'swing': { wolniej: 1.3, chwyt: 'oburacz', kam: [104, 8], kettle: 'ramie', klatki: () => { const n = { ...SZEROKO, k: [0.25, 0, 1] }, r = { c: [-0.125, 0, 0], ch: 1, l: [1, 0, -0.6], gr: [0.2, 0, 1], z: 0.9 }; return [
    [0.75, { b: [0, 0.74, -0.21], br: [60, 0, 0], k: [6, 0, 0], g: [-26, 0, 0], n, r: { ...r, pol: [-36, 0, 0.56], bk: [0, 5] } }],
    [0.65, { b: [0, 0.932, 0.03], br: [-4, 0, 0], n, r: { ...r, gr: [0.2, 1, 0], pol: [86, 0, 0.58], bk: [0, 8] } }], [0.12]]; } },
  'wejscie': { wolniej: 1.3, chwyt: 'oburacz', kam: [68, 9], krzeslo: true, klatki: () => {
    const naK = KOSTKA + 0.45, L = { ro: 4, k: [0.08, 0, 1] }, P = { ro: 4, k: [-0.08, 0, 1] };
    const r = (a, b) => ({ rL: { pol: [a, 15, 0.49] }, rP: { pol: [b, -15, 0.49] } });
    const A = { ...r(4, 4), nL: { ...L, s: [0.1, KOSTKA, 0.01] }, nP: { ...P, s: [-0.1, KOSTKA, 0.01] } };
    const A2 = { ...A, ...r(-15, 22), b: [0, 0.925, 0.02], br: [4, 0, 0], nL: { ...L, s: [0.1, 0.57, 0.17], st: 15 } };
    const B = { ...A, ...r(-22, 30), b: [0, 0.925, 0.07], br: [12, 0, 0], nL: { ...L, s: [0.1, naK, 0.43] } };
    const C = { ...B, ...r(-5, 12), b: [0, 1.14, 0.29], br: [17, 0, 0], g: [-8, 0, 0], nP: { ...P, ...palce(-0.1, 0.1, 50, 0.17) } };
    const C2 = { ...C, b: [0, 1.3, 0.37], br: [8, 0, 0], nP: { ...P, s: [-0.1, 0.62, 0.22], st: 25 } };
    const D = { ...r(4, 4), b: [0, 1.375, 0.42], nL: B.nL, nP: { ...P, s: [-0.1, naK, 0.43] } };
    return naZmiane([[0.25, A], [0.35, A2], [0.3, B], [0.35, C], [0.3, C2], [0.3, D], [0.25], [0.35, C2], [0.35, C], [0.35, { ...B, b: [0, 0.935, 0.07] }], [0.3, A2], [0.3, A]]); } },
  'wspinaczka': { wolniej: 2.2, kam: [55, 8], klatki: () => { const d = prosto(74, -0.95), P = d.n;
    const kolano = { ...d, b: [d.b[0], d.b[1] + 0.05, d.b[2] - 0.01], br: [78, 0, 0], r: { ...podloga(0.19, 0.37), bk: [0, 10] }, nL: { s: [0.1, 0.24, d.b[2] + 0.08], k: [0.15, -0.1, 1], st: 55, ro: 0 }, nP: { ...P, s: [-0.09, P.s[1], P.s[2]] } };
    // zmiana nóg w lekkim podskoku, kolana nie szorują po podłodze
    const lot = { ...kolano, b: [0, d.b[1] + 0.13, d.b[2] + 0.02], br: [85, 0, 0], nL: { s: [0.1, 0.27, -0.56], k: [0.1, -0.2, 1], st: 65, ro: 0 }, nP: { s: [-0.1, 0.27, -0.56], k: [-0.1, -0.2, 1], st: 65, ro: 0 } };
    return naZmiane([[0.18, lot], [0.18, kolano]]); } },
  'pajacyk': { wolniej: 1.7, kam: [8, 4], klatki: () => [
    [0.25, { n: { s: [0.08, KOSTKA, 0.01] }, r: { pol: [10, 85, 0.5] } }], [0.2, { b: [0, 0.96, 0], n: { ...palce(0.22, 0.1, 30, 0.03) }, r: { pol: [88, 88, 0.5], gr: [0.2, 1, 0], bk: [6, 0] } }],
    [0.22, { b: [0, 0.885, 0], n: { s: [0.36, KOSTKA, 0.01], ro: 14, k: [0.5, 0, 1] }, r: { pol: [164, 88, 0.5], gr: [0.9, 0.3, 0], bk: [20, 0] } }],
    [0.2, { b: [0, 0.95, 0], n: { ...palce(0.22, 0.1, 30, 0.03) }, r: { pol: [88, 88, 0.5], gr: [0.2, 1, 0], bk: [6, 0] } }]] },
  'thruster': { chwyt: 'oburacz', kettle: 'tulow', kam: [30, 5], klatki: (typ) => { const t = typ ?? 'hantle', r = przyKlatce(t); return [
    [1.2, przysiadDol(r)], [0.15], [0.65, { n: SZEROKO, r }], [0.4, { n: SZEROKO, r: nadGlowa(t) }], [0.25], [0.55, { n: SZEROKO, r }]]; } },
  'boks': { wolniej: 1.9, kam: [34, 4], klatki: () => {
    const garda = { w: 'tulow', c: [0.08, 1.43, 0.25], p: [-0.2, 0.9, 0.35], gr: [0.7, 0, 0.7], l: [0.4, -1, 0], z: 1 };
    const poza = { b: [0, 0.895, 0], br: [6, 0, 0], k: [2, 0, 24], g: [0, 0, -16], rL: garda,
      rP: { w: 'tulow', c: [0.0, 1.41, 0.53], p: [0, 0, 1], gr: [-0.3, 1, 0], l: [-0.6, -1, 0], z: 1, bk: [4, 14] },
      nL: { s: [0.13, KOSTKA, 0.12], ro: 2 }, nP: { ...palce(-0.13, -0.02, 32, 0.05), ro: 14 } };
    const srodek = { b: [0, 0.905, 0], br: [6, 0, 0], r: garda, nL: { s: [0.13, 0.075, 0.08], ro: 2 }, nP: { s: [-0.13, 0.075, 0.03], ro: 8 } };
    return naZmiane([[0.19, poza], [0.17, srodek]]); } },
  'burpee': { wolniej: 1.6, kam: [55, 8], klatki: () => { const r = podloga(0.2, 0.37, { bk: [0, 8] });
    const dol = { b: [0, 0.42, -0.07], br: [66, 0, 0], k: [26, 0, 0], g: [-25, 0, 0], r, n: { ...palce(0.15, 0.09, 24), k: [0.55, 0.1, 1], ro: 10 } };
    const pol = { b: [0, 0.68, -0.13], br: [44, 0, 0], k: [14, 0, 0], g: [-12, 0, 0], r: { ...r, c: [0.19, 0.43, 0.33], p: [0.05, -0.6, 0.8], gr: [0.2, 0.7, 0.6] }, n: { s: [0.15, KOSTKA, 0.01], k: [0.4, 0, 1], ro: 10 } };
    const stoi = { r: { w: 'swiat', c: [0.22, 0.87, 0.06], p: [0, -1, 0.1], gr: [1, 0, 0.1], l: [0.25, 0, -1], z: 0.2 }, n: { s: [0.15, KOSTKA, 0.01], ro: 10 } };
    const d = { ...prosto(72, -0.95, 0.13), r };
    const lot = { ...d, b: [0, 0.49, -0.12], br: [82, 0, 0], k: [10, 0, 0], n: { s: [0.14, 0.2, -0.5], k: [0.3, -0.1, 1], st: 60, ro: 4 } };
    return [[0.45, stoi], [0.25], [0.4, pol], [0.4, dol], [0.15], [0.24, lot], [0.24, d], [0.3], [0.24, lot], [0.24, dol], [0.1], [0.4, pol]]; } },
  'dead-bug': { kam: [62, 16], klatki: () => {
    const gora = { pol: [180, 0, 0.51], l: [1, 0, 0.2], gr: [1, 0, 0] }, n = { s: [0.1, 0.53, 0.45], k: [0.05, 1, 0], sw: 1, st: -90 };
    const A = { ...LEZY, r: gora, n };
    return naZmiane([[0.9, A], [1.1, { ...A, rP: { ...lustroReki(reka(gora)), pol: [262, 0, 0.51], bk: [12, 0] }, nL: { ...n, s: [0.1, 0.17, 0.85] } }], [0.3]]); } },
  'plank-bok': { kam: [-14, 8], strona: 'L', klatki: () => { const p = (y) => { const c = (y - 0.075) / 0.868, kat = Math.acos(c) / RAD, s = Math.sin(kat * RAD), x = -0.84 + 0.868 * s;
    const n = { k: [0, 0, 1], sw: 1 };
    return { b: [x, y, 0], br: [0, kat, 0], g: [0, -6, 0], nL: { ...n, s: [-0.83, 0.075, 0.02] }, nP: { ...n, s: [-0.83, 0.12, -0.02] },
      rL: { w: 'swiat', c: [0.47, 0.035, 0.27], l: [0, -1, -0.05], p: [0, 0, 1], gr: [0, 1, 0], z: 0.1, pl: 0.6, bk: [6, 0] }, rP: { pol: [180, 0, 0.5], gr: [0, 0, -1], l: [0, 0, -1] } }; };
    return [[1.6, p(0.33)], [1.6, p(0.365)]]; } },
  'bird-dog': { kam: [62, 24], klatki: () => naZmiane([[0.9, CZWORAKI],
    [1.1, { ...CZWORAKI, rP: { ...lustroReki(reka(podloga(0.17, 0.45))), c: [-0.17, 0.56, 0.96], gr: [-1, 0.3, 0], p: [0, 0.05, 1], l: [-1, -0.3, 0], bk: [14, 0] }, nL: { s: [0.1, 0.52, -0.87], k: [0, -1, 0.1], sw: 1, st: 90, ro: 0 } }], [0.6]]) },
  'most': { kam: [66, 9], guma: 'biodra', klatki: () => [
    [1.1, { ...LEZY, r: PRZY_BIODRACH, n: STOPY_LEZAC }], [0.15], [0.9, { b: [0, 0.395, -0.075], br: [-128, 0, 0], g: [32, 0, 0], r: PRZY_BIODRACH, n: STOPY_LEZAC }], [0.7]] },
  'farmer': { wolniej: 1.35, kam: [-38, 7], chwyt: 'prawa', sunie: 0.9, plynnie: true, klatki: () => {
    const rP = { w: 'bark', c: [-0.075, -0.595, 0.02], ch: 1, p: [0, -1, 0], gr: [-1, 0, 0], l: [-0.2, 0, -1], z: 0.95 };
    const nogi = (i) => [ // kontakt, podpór, odbicie, przeniesienie
      { s: [0.09, 0.078, 0.26], st: -14, ro: 4 }, { s: [0.09, KOSTKA, -0.01], ro: 4 }, { ...palce(0.09, -0.18, 34), ro: 4 }, { s: [0.09, 0.17, -0.02], st: 30, ro: 4 }][i % 4];
    return [0, 1, 2, 3].map((i) => [0.3, { b: [0, i % 2 ? 0.925 : 0.895, 0], br: [3, 0, 0], k: [0, 0, [-5, 0, 5, 0][i]], rP, rL: { pol: [[-16, 2, 20, 4][i], 20, 0.5] }, nL: nogi(i), nP: lustroNogi(noga(nogi(i + 2))) }]); } },
  'marsz': { wolniej: 1.5, kam: [38, 5], klatki: () => {
    const zgiete = (a) => ({ c: [0.06, -0.27 * Math.cos(a * RAD), 0.27 * Math.sin(a * RAD)], zg: a + 88, gr: [1, 0, 0], z: 0.5 });
    return naZmiane([[0.34, { rL: zgiete(-32), rP: lustroReki(reka(zgiete(28))), nL: { s: [0.1, 0.5, 0.33], st: 12, ro: 0 } }], [0.3, { b: [0, 0.915, 0], r: zgiete(-2) }]]); } },
  'krazenia': { kam: [32, 5], plynnie: true, klatki: () => Array.from({ length: 16 }, (_, i) => [0.18, { n: { s: [0.13, KOSTKA, 0.01] }, r: kolo(i * 22.5) }]) },
  'koci-grzbiet': { kam: [74, 20], klatki: () => [
    [1.7, { ...CZWORAKI, b: [0, 0.5, 0.01], br: [66, 0, 0], k: [52, 0, 0], g: [42, 0, 0] }], [0.3], [1.7, { ...CZWORAKI, b: [0, 0.49, -0.01], br: [104, 0, 0], k: [-32, 0, 0], g: [-38, 0, 0] }], [0.3]] },
  'rotacja': { kam: [-62, 12], strona: 'P', klatki: () => {
    const p = { b: [0, 0.44, -0.08], br: [73, 0, 0], k: [4, 0, 0], g: [-10, 0, 0], nP: { s: [-0.13, KOSTKA, 0.3], ro: 2, k: [-0.15, 0, 1] }, nL: { ...palce(0.12, -0.83, 62), k: [0, -0.4, 1], ro: 0 }, r: podloga(0.17, 0.36) };
    return [[1.5, p], [0.3], [1.5, { ...p, k: [4, 0, -56], g: [-5, 0, -40], rP: { w: 'bark', c: [-0.06, 0.505, 0], gr: [0, 0, -1], p: [0, 1, 0], l: [0, 0, -1], bk: [0, -14] } }], [0.8]]; } },
  'klatka': { kam: [66, 6], klatki: () => { const r = { w: 'swiat', p: [-0.35, -1, 0], gr: [0.7, 0, -0.7], l: [0.6, 0, -1], z: 0.55, bk: [0, -14] }; return [
    [1.9, { r: { ...r, c: [0.045, 0.9, -0.19] } }], [1.9, { b: [0, 0.925, 0.02], br: [-4, 0, 0], k: [-8, 0, 0], g: [-10, 0, 0], r: { ...r, c: [0.045, 0.985, -0.3], p: [-0.3, -1, -0.5], bk: [0, -20] } }], [0.9]]; } },
  'udo': { kam: [-72, 6], strona: 'P', klatki: () => { const p = (s) => ({
    b: [0.02, 0.925, 0.02 * s], br: [-2 - 3 * s, 0, 0], nL: { s: [0.08, KOSTKA, 0.01], ro: 3 }, nP: { s: [-0.09, 0.79 + 0.03 * s, -0.19], k: [0, -1, 0.12 - 0.2 * s], sw: 1, st: 180 },
    rP: { w: 'swiat', c: [-0.14, 0.9, -0.2], p: [0.1, -1, -0.3], gr: [-0.5, 0, -0.9], l: [-0.5, 0, -1], z: 0.6, bk: [0, -10] },
    rL: { w: 'bark', c: [0.06, 0.02, 0.44], p: [0, 1, 0.15], gr: [0, 0, -1], l: [0.5, -1, 0], z: 0, pl: 0.8 } });
    return [[1.8, p(0)], [1.8, p(1)]]; } },
  'sklon': { kam: [104, 8], klatki: () => { const p = (s) => ({ b: [0, 0.852, -0.12], br: [104 + 8 * s, 0, 0], k: [30 + 6 * s, 0, 0], g: [14, 0, 0], n: { s: [0.1, KOSTKA, 0.01], ro: 4 },
    r: { w: 'swiat', c: [0.11, 0.17 - 0.05 * s, 0.17], p: [0, -1, 0.35], gr: [0.3, 0.2, 1], l: [1, 0, 0.2], z: 0.1, bk: [6, 6] } });
    return [[2, p(0)], [2, p(1)]]; } },
  'siad': { kam: [22, 7], klatki: () => { const p = (s) => ({ b: [0, 0.335 - 0.012 * s, -0.17], br: [22 - 4 * s, 0, 0], k: [14 - 6 * s, 0, 0], g: [-22 + 4 * s, 0, 0], n: { s: [0.22, KOSTKA, 0.01], k: [0.75 + 0.1 * s, 0.1, 1], ro: 32 },
    r: { w: 'tulow', c: [0.018, 1.25, 0.28], p: [0, 1, 0.25], gr: [1, 0, 0], l: [1, -0.75, 0.25], z: 0, pl: 0.8 } });
    return [[1.8, p(0)], [1.8, p(1)]]; } },
  'zginacze': { kam: [-68, 7], strona: 'P', klatki: () => { const p = (s) => ({ b: [0, 0.5 - 0.045 * s, 0.02 + 0.14 * s], br: [3 - 9 * s, 0, 0], nL: { s: [0.1, KOSTKA, 0.42], ro: 2 }, nP: { ...lustroNogi(noga(KLECZY)), s: [-0.1, 0.045, -0.42] },
    rL: { w: 'swiat', c: [0.14, 0.58, 0.3 + 0.03 * s], p: [-0.5, -0.3, 0.7], gr: [0.3, 1, 0.2], l: [1, 0, -0.5], z: 0.3 }, rP: lustroReki(reka(NA_BIODRACH)) });
    return [[1.8, p(0)], [1.8, p(1)], [0.8]]; } },
  'dziecko': { kam: [68, 12], klatki: () => { const p = (s) => ({ b: [0, 0.245 - 0.01 * s, -0.26 - 0.015 * s], br: [90, 0, 0], k: [14 + 3 * s, 0, 0], g: [4, 0, 0], n: { s: [0.13, 0.045, -0.32], k: [0.35, -0.2, 1], st: 175, ro: -6 },
    r: podloga(0.19, 0.64, { bk: [18, 6], l: [1, 0.3, 0] }) });
    return [[2.2, p(0)], [2.2, p(1)]]; } },
  'uginanie': { chwyt: 'oburacz', kam: [28, 5], klatki: () => { const r = { c: [0.045, -0.272, 0.0], grz: 1, l: [0, 0, -1], z: 0.95 }; return [
    [1.5, { r: { ...r, zg: 8 } }], [0.2], [1, { r: { ...r, c: [0.045, -0.268, 0.03], zg: 142 } }], [0.3]]; } },
  'triceps': { kam: [58, 5], chwyt: 'jeden', guma: 'zaplecy', klatki: () => { const r = { gr: [1, 0, 0], l: [0.5, 0, 1], z: 0.85, bk: [18, 0] }; return [
    [1, { br: [-2, 0, 0], r: { ...r, c: [-0.06, 0.27, 0.045], zg: 184 } }], [0.25], [1.4, { br: [-2, 0, 0], r: { ...r, c: [-0.05, 0.265, 0.07], zg: 294 } }], [0.15]]; } },
  'wznosy': { chwyt: 'oburacz', kam: [12, 5], klatki: () => { const r = { z: 0.95, l: [0.1, -0.3, -1] }; return [
    [1.5, { r: { ...r, pol: [11, 72, 0.5], gr: [1, 0, 0] } }], [0.2], [1, { r: { ...r, pol: [86, 78, 0.5], gr: [0, 1, 0], bk: [5, 0] } }], [0.3]]; } },
  'wspiecia': { kam: [122, 6], klatki: () => [
    [1.1, { r: NA_BIODRACH, n: { ...palce(0.1, 0.102, 0), ro: 4 } }], [0.2], [0.8, { b: [0, 0.984, 0.045], r: NA_BIODRACH, n: { ...palce(0.1, 0.102, 44), ro: 4 } }], [0.5]] },
  // Kettle po stronie nogi, która pracuje; druga dłoń na oparciu krzesła.
  'wspiecia-jednonoz': { kam: [-128, 7], chwyt: 'prawa', strona: 'P', krzeslo: 'oparcie', klatki: (typ) => { const p = (y, z, kat) => ({ b: [-0.055, y, z], br: [2, 0, 0],
    nP: { ...palce(-0.08, 0.102, kat), ro: 3, k: [-0.1, 0, 1] }, nL: { s: [0.1, y - 0.72, -0.2 + z], k: [0.1, -0.1, 1], st: 30, ro: 2 },
    rP: { w: 'bark', c: [-0.075, -0.505, 0.02], p: [0, -1, 0], gr: [-1, 0, 0], l: [-0.2, 0, -1], z: typ ? 0.95 : 0.25 },
    rL: { w: 'swiat', c: [0.17, 0.965, 0.37], p: [-0.1, -0.35, 1], gr: [0, 1, 0.3], l: [0.8, -0.3, -0.5], z: 0.5 } });
    return [[1.6, p(0.925, 0, 0)], [0.2], [1.6, p(0.986, 0.045, 44)], [0.5]]; } },
  'wspiecia-ugiete': { kam: [112, 6], chwyt: 'oburacz', kettle: 'tulow', klatki: (typ) => { const p = (y, z, kat) => ({ b: [0, y, z], br: [8, 0, 0], g: [-6, 0, 0], r: przyKlatce(typ), n: { ...palce(0.11, 0.102, kat), ro: 5, k: [0.14, 0, 1] } });
    return [[1.6, p(0.845, -0.03, 0)], [0.2], [1.6, p(0.905, 0.018, 40)], [0.5]]; } },
  'bulgarski': { kam: [-58, 7], chwyt: 'oburacz', kettle: 'tulow', strona: 'P', krzeslo: 'tyl', klatki: (typ) => {
    const r = typ === 'hantle' ? { c: [0.11, -0.49, 0.02], p: [0, -1, 0], gr: [1, 0, 0], l: [0.2, 0, -1], z: 0.95 } : przyKlatce(typ);
    const p = (y, z, br) => ({ b: [-0.02, y, z], br: [br, 0, 0], g: [-br / 2, 0, 0], r, nP: { s: [-0.1, KOSTKA, 0.3], k: [-0.13, 0, 1], ro: 4 }, nL: { s: [0.09, 0.53, -0.47], k: [0.05, -1, 0.3], st: 165, ro: 0, sw: 1 } });
    return [[1, p(0.865, 0.03, 8)], [0.25], [2.6, p(0.53, -0.06, 16)], [0.2]]; } },
  'martwy-jednonoz': { kam: [-112, 10], chwyt: 'oburacz', strona: 'P', klatki: (typ) => {
    const x = typ === 'kettle' ? 0.045 : 0.13, r = { w: 'swiat', ch: 1, p: [0, -1, 0.05], gr: [0.3, 0, 1], l: [1, 0, -0.5], z: typ ? 0.95 : 0.3 }, nP = { s: [-0.08, KOSTKA, 0.01], k: [-0.1, 0, 1], ro: 4 };
    return [[1.3, { b: [-0.05, 0.92, 0], nP, nL: { ...palce(0.09, -0.06, 30), ro: 4 }, r: { ...r, c: [x, 0.79, 0.14] } }], [0.3],
      [2, { b: [-0.06, 0.87, -0.09], br: [74, 0, 0], g: [-22, 0, 0], nP, nL: { s: [0.09, 0.84, -0.93], k: [0, -1, 0.1], st: 80, ro: 0, sw: 1 }, r: { ...r, c: [x, 0.43, 0.3], bk: [0, 6] } }], [0.3]]; } },
  'wioslo-oburacz': { chwyt: 'oburacz', kam: [118, 24], klatki: () => { const r = { ch: 1, gr: [1, 0, 0], p: [0, -1, 0.1], z: 0.95 }; return [
    [1.3, { ...ZAWIAS, r: { ...r, c: [0.02, -0.6, 0.03], l: [0.3, 0, -1], bk: [0, 12] } }], [0.2],
    [0.85, { ...ZAWIAS, br: [58, 0, 0], r: { ...r, c: [0.1, -0.3, -0.2], l: [0.3, 0.8, -0.6], bk: [0, -14] } }], [0.35]]; } },
  'rozpietki': { chwyt: 'oburacz', kam: [152, 32], klatki: () => { const p = { ...ZAWIAS, b: [0, 0.74, -0.22], br: [70, 0, 0] }, r = { z: 0.95, l: [0.2, 0.3, -1] }; return [
    [1.5, { ...p, r: { ...r, pol: [5, 90, 0.5], gr: [1, 0, 0], bk: [0, 10] } }], [0.2], [1, { ...p, r: { ...r, pol: [88, 84, 0.5], gr: [0, 1, 0], bk: [0, -14] } }], [0.35]]; } },
  'rozciaganie-gumy': { kam: [150, 30], guma: 'dlonie', klatki: () => { const r = { z: 0.95, l: [0.4, -0.5, -0.4], gr: [0, 1, 0] }; return [
    [1.5, { r: { ...r, pol: [88, 2, 0.5], bk: [0, 12] } }], [0.2], [1, { r: { ...r, pol: [88, 84, 0.5], bk: [0, -16] } }], [0.45]]; } },
  'sciaganie-gumy': { kam: [158, 12], guma: 'kark', klatki: () => { const r = { z: 0.95, gr: [0, 0, -1], l: [0.45, -1, -0.15] }; return [
    [1.5, { r: { ...r, c: [0.17, 0.475, 0.01], bk: [18, 0] } }], [0.2], [1, { r: { ...r, c: [0.3, 0.11, -0.04], bk: [0, -10] } }], [0.45]]; } },
  'roller-plecy': { kam: [66, 11], przedmiot: 'roller', klatki: () => { const p = (s) => ({ b: [0, 0.235, -0.16 * s], br: [-91, 0, 0], g: [16, 0, 0], n: { ...STOPY_LEZAC, s: [0.12, KOSTKA, 0.44] },
    r: { w: 'tulow', c: [-0.085, 1.27, 0.235], p: [-0.8, 0.5, -0.1], gr: [0.2, 0.1, 1], l: [0.6, -0.8, 0.9], z: 0.1 }, pr: [0, 0.07, -0.25 - 0.08 * s] });
    return [[2, p(0)], [2, p(1)]]; } },
  'roller-uda': { kam: [56, 11], przedmiot: 'roller', klatki: () => { const p = (s) => ({ b: [0, 0.25, 0.1 - 0.2 * s], br: [82, 0, 0], k: [-6, 0, 0], g: [-22, 0, 0], n: { s: [0.09, 0.185, -0.77 - 0.2 * s], k: [0, -1, 0.1], sw: 1, st: 90, ro: 0 },
    r: { w: 'swiat', c: [0.15, 0.035, 0.66], p: [0, 0, 1], gr: [0, 1, 0], l: [0.15, -1, -0.15], z: 0, pl: 0.7 }, pr: [0, 0.07, -0.2 - 0.1 * s] });
    return [[2, p(0)], [2, p(1)]]; } },
  'roller-posladki': { kam: [-58, 10], przedmiot: 'roller', strona: 'P', klatki: () => { const p = (s) => ({ b: [0, 0.262, 0.16 * s], br: [-60 - 8 * s, -4, 0], k: [10, 0, 0], g: [34 + 6 * s, 2, 0], r: ztylu(-0.5), n: { s: [0.12, KOSTKA, 0.56], k: [0.08, 1, 0.3], ro: 5 }, pr: [0, 0.07, -0.005 + 0.08 * s] });
    return [[1.7, p(0)], [1.7, p(1)]]; } },
  'roller-lydki': { kam: [62, 10], przedmiot: 'roller', klatki: () => { const p = (s) => ({ b: [0, 0.225, -0.08 + 0.16 * s], br: [-54 - 10 * s, 0, 0], k: [12, 0, 0], g: [30, 0, 0], r: ztylu(-0.56), n: { s: [0.09, 0.205, 0.75 + 0.16 * s], k: [0, 1, 0.1], sw: 1, st: -80, ro: 0 }, pr: [0, 0.07, 0.56 + 0.08 * s] });
    return [[1.8, p(0)], [1.8, p(1)]]; } },
  'pilka-posladek': { kam: [-58, 10], przedmiot: 'pilka', strona: 'P', klatki: () => { const p = (s) => ({ b: [0.01, 0.168, 0.07 * s], br: [-43 - 6 * s, -5, 0], k: [10, 0, 0], g: [28, 2, 0], r: ztylu(-0.46), n: { s: [0.12, KOSTKA, 0.52], k: [0.08, 1, 0.3], ro: 5 }, pr: [-0.075, 0.035, 0.0 + 0.035 * s] });
    return [[1.4, p(0)], [1.4, p(1)]]; } },
  'pilka-stopa': { kam: [-62, 7], przedmiot: 'pilka', strona: 'P', klatki: () => { const p = (s) => ({ b: [0.03, 0.915, 0], nL: { s: [0.1, KOSTKA, -0.02], ro: 5 }, nP: { s: [-0.1, KOSTKA + 0.066, 0.08 + 0.13 * s], ro: 2, st: -6 + 6 * s }, pr: [-0.115, 0.035, 0.155 + 0.065 * s] });
    return [[1.3, p(0)], [1.3, p(1)]]; } },
  'klocek-sklon': { kam: [68, 8], przedmiot: 'klocek', klatki: () => { const p = (s) => ({ b: [0, 0.858, -0.11], br: [98 + 7 * s, 0, 0], k: [22 + 7 * s, 0, 0], g: [16, 0, 0], n: { s: [0.1, KOSTKA, 0.01], ro: 4 },
    r: { w: 'swiat', c: [0.075, 0.178, 0.235], p: [-0.15, 0, 1], gr: [0, 1, 0], l: [1, 0.2, 0], z: 0.1, pl: 0.7, bk: [6, 6] }, pr: [0, 0.075, 0.3] });
    return [[2, p(0)], [2, p(1)]]; } },
  'klocek-most': { kam: [64, 9], przedmiot: 'klocek', klatki: () => { const p = (s) => ({ b: [0, 0.262, -0.02], br: [-110, 0, 0], k: [1 - 3 * s, 0, 0], g: [18, 0, 0], r: PRZY_BIODRACH, n: STOPY_LEZAC, pr: [0, 0.075, -0.035] });
    return [[2, p(0)], [2, p(1)]]; } },
  'klocek-klatka': { kam: [66, 4], przedmiot: 'klocekPlasko', klatki: () => { const p = (s) => ({ b: [0, 0.112, 0], br: [-83, 0, 0], k: [-12 - 3 * s, 0, 0], g: [-4 - 2 * s, 0, 0], n: STOPY_LEZAC,
    r: { w: 'bark', c: [0.16 + 0.08 * s, -0.045, -0.485 + 0.03 * s], gr: [0.2, -1, 0], l: [1, 0, 0.2], z: 0.15, bk: [14, 0] }, pr: [0, 0.0375, -0.31] });
    return [[2, p(0)], [2, p(1)]]; } },
  // Stopa, od której odsuwa się ciało, stoi w miejscu.
  'chod-bokiem': { wolniej: 1.35, kam: [14, 6], guma: 'kolana', klatki: () => {
    const p = (x, l, r, yl = 0, yr = 0) => ({ b: [x, 0.77, -0.12], br: [24, 0, 0], k: [3, 0, 0], g: [-16, 0, 0], r: przyKlatce(null), nL: { s: [l, KOSTKA + yl, 0.01], k: [0.35, 0, 1], ro: 6 }, nP: { s: [r, KOSTKA + yr, 0.01], k: [-0.35, 0, 1], ro: 6 } });
    const kl = [[0.3, p(-0.18, -0.06, -0.3)], [0.12], [0.3, p(-0.09, 0.12, -0.3, 0.05)], [0.3, p(0, 0.3, -0.3)], [0.1], [0.3, p(0.09, 0.3, -0.12, 0, 0.05)]];
    return naZmiane(kl); } },
};

// ---- odtwarzanie ----
const mix = (a, b, u) => (typeof a === 'number' ? a + ((b ?? a) - a) * u : Array.isArray(a) ? a.map((x, i) => mix(x, b?.[i], u))
  : a && typeof a === 'object' ? Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b?.[k], u)])) : a);
const gladko = (u) => 0.5 * u * u * u * (u * (u * 6 - 15) + 10) + 0.5 * u * u * (3 - 2 * u);

/** Gotowy do odtwarzania ruch dla danego sprzętu: [{ do: koniec, t: czas dojścia, p: pełna poza }]. */
const gotowe = new Map();
export function ruch(nazwa, typ = null) {
  const klucz = `${nazwa}|${typ}`;
  if (!gotowe.has(klucz)) {
    const r = RUCHY[nazwa];
    let t = 0, p;
    const klatki = r.klatki(typ).map(([c, q]) => { const czas = c * (r.wolniej ?? 1); t += czas; p = q ? normalizuj(q) : p; return { do: t, t: czas, p }; });
    gotowe.set(klucz, { ...r, nazwa, typ, chwytany: !!r.chwyt, klatki, dlugosc: t });
  }
  return gotowe.get(klucz);
}
function probka(r, t, skokowo) {
  t = ((t % r.dlugosc) + r.dlugosc) % r.dlugosc;
  let i = r.klatki.findIndex((k) => t < k.do);
  if (i < 0) i = r.klatki.length - 1;
  const k = r.klatki[i], od = r.klatki[(i + r.klatki.length - 1) % r.klatki.length];
  if (skokowo || od.p === k.p) return k.p;
  const u = Math.min(1, Math.max(0, 1 - (k.do - t) / k.t));
  return mix(od.p, k.p, r.plynnie ? u : gladko(u));
}
/** Najbardziej charakterystyczny moment: poza najdalsza od wyjściowej. */
export function moment(r) {
  const roz = (a, b) => (Array.isArray(a) ? a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0) : 0);
  const od = r.klatki[0].p, dl = (k) => 3 * roz(k.p.b, od.b) + (roz(k.p.br, od.br) + roz(k.p.k, od.k)) / 60 + ['rL', 'rP', 'nL', 'nP'].reduce((s, x) => s + roz(k.p[x].c ?? k.p[x].s, od[x].c ?? od[x].s), 0);
  return r.klatki.reduce((n, k) => (dl(k) > dl(n) + 1e-6 ? k : n)).do - 0.001;
}
/** Poza w chwili t. Kręgosłup i głowa idą ułamek sekundy za miednicą, do tego oddech: ruch nie jest sztywny. */
export function poza(r, t, skokowo = false) {
  if (skokowo) return probka(r, t, true);
  const p = probka(r, t), k = probka(r, t - 0.04).k, g = probka(r, t - 0.08).g;
  return { ...p, k: [k[0] - 0.7 * Math.sin((t / 3.2) * Math.PI * 2), k[1], k[2]], g };
}
