// Animowana sylwetka. Poza = biodro, kąt tułowia oraz cele dłoni i stóp; łokcie i kolana liczy IK,
// więc kończyny zawsze mają stałą długość.
//
// Układ: x w prawo, y w górę od podłogi, postać patrzy w prawo. Kolejność kończyn: [bliższa, dalsza].
//   b: [x, y] biodro   t: tułów (0 = pion, + = w przód)   g: głowa względem tułowia   k: wygięcie pleców
//   r: dłonie – P(kąt, odległość) od barku (0 = w dół, 90 = w przód, 180 = w górę) albo [x, y] na podłodze
//   n: stopy [x, y, kąt palców] (0 = płasko)

import { mapaMiesni, RAMKA_MIESNI } from './miesnie.js';

const DL = { udo: 46, lydka: 44, tulow: 58, ramie: 30, przedramie: 29, szyja: 26 };
const P = (a, d) => ({ a, d });
const rad = (s) => (s * Math.PI) / 180;
const oba = (x) => [x, x];

const STOI = [[184, 6, 0], [176, 6, 0]];
const PIERS = P(38, 25);

const stanie = { b: [180, 95], t: 2, r: oba(PIERS), n: STOI };
const przysiad = { b: [150, 45], t: 30, g: -14, r: oba(PIERS), n: STOI };
const deska = { b: [160, 41], t: 71, g: 4, r: [[219, 3], [213, 3]], n: [[75, 12, -65], [75, 12, -65]] };
const czworaki = { b: [140, 51], t: 83, r: [[198, 4], [198, 4]], n: [[96, 6, 180], [96, 6, 180]] };
const plecy = { b: [190, 12], t: -90, r: oba(P(180, 58.8)), n: [[232, 56, 80], [232, 56, 80]] };
const zamien = (p) => ({ ...p, r: [p.r[1], p.r[0]], n: [p.n[1], p.n[0]] });

const wykrokTyl = { b: [160, 52], t: 4, r: oba(PIERS), n: [[204, 6, 0], [118, 14, -55]] };
const martwyRuch = { b: [178, 116], t: 0, r: [P(30, 50), P(-10, 50)], n: [[222, 48, 0], [172, 20, -25]] };
const naKrzesle = { b: [220, 137], t: 2, r: [P(6, 54), P(-6, 54)], n: [[224, 48, 0], [218, 48, 0]] };
const przyKrzesle = { b: [170, 95], t: 2, r: [P(-8, 54), P(8, 54)], n: [[172, 6, 0], [168, 6, 0]] };
const kolanoGora = { b: [180, 95], t: 2, r: [P(-32, 50), P(48, 42)], n: [[190, 46, -10], [178, 6, 0]] };
const naProstych = { b: [180, 95], t: 2, r: [P(4, 54), P(4, 54)], n: STOI };
const cios = { b: [178, 92], t: 8, r: [P(94, 58.8), P(118, 20)], n: [[186, 6, 0], [158, 24, -30]] };
const krok = { b: [180, 92], t: 1, r: [P(2, 58.8), P(28, 54)], n: [[206, 7, 8], [152, 14, -40]] };
const krokSrodek = { b: [180, 95], t: 1, r: [P(2, 58.8), P(2, 56)], n: [[180, 6, 0], [176, 20, -20]] };
const krok2 = { ...krok, r: [P(2, 58.8), P(-22, 56)], n: [krok.n[1], krok.n[0]] };
const krokSrodek2 = { ...krokSrodek, n: [krokSrodek.n[1], krokSrodek.n[0]] };
const deadA = { ...plecy, r: [P(262, 58.8), P(180, 58.8)], n: [[232, 56, 80], [278, 17, 70]] };
const birdA = { ...czworaki, r: [[198, 4], P(96, 58.8)], n: [[51, 56, 200], [96, 6, 180]] };
const klek = { b: [160, 50], t: -2, r: oba([197, 58]), n: [[116, 6, 180], [210, 6, 0]] };

// Widok z przodu: wartości dla prawej strony ekranu, lewa jest lustrem.
const przod = (b, r, n) => ({ b, t: 0, r, n });

// chwyt: jak trzymany jest ciężar. klatki: [czas dojścia w s, poza].
export const ANIMACJE = {
  'przysiad': { chwyt: 'oburacz', klatki: [[1.1, stanie], [0.15, stanie], [1.3, przysiad], [0.2, przysiad]] },
  'wioslowanie': { chwyt: 'bliska', klatki: [
    [1, { b: [142, 82], t: 66, g: -8, r: [P(0, 58.8), [190, 58]], n: [[118, 6, 0], [192, 6, 0]] }],
    [0.7, { b: [142, 82], t: 64, g: -8, r: [P(-58, 34), [190, 58]], n: [[118, 6, 0], [192, 6, 0]] }], [0.25, null]] },
  'martwy-ciag': { chwyt: 'oburacz', klatki: [
    [1, { b: [180, 95], t: 1, r: oba(P(10, 58.8)), n: STOI }], [0.2, null],
    [1.3, { b: [150, 72], t: 64, g: -8, r: oba(P(-4, 58.8)), n: STOI }], [0.15, null]] },
  'wyciskanie': { widok: 'przod', chwyt: 'obie', lokiec: -1, klatki: [
    [1.1, przod([180, 95], P(100, 22), [16, 6])], [0.15, null], [0.8, przod([180, 95], P(172, 58.8), [16, 6])], [0.25, null]] },
  'wykrok': { chwyt: 'oburacz', klatki: [
    [0.8, { ...stanie, b: [190, 95], n: [[194, 6, 0], [186, 6, 0]] }], [1, wykrokTyl], [0.15, null],
    [0.8, { ...stanie, b: [190, 95], n: [[194, 6, 0], [186, 6, 0]] }], [1, zamien(wykrokTyl)], [0.15, null]] },
  'pompka': { klatki: [[0.8, deska], [0.15, null], [1.1, { ...deska, b: [164, 19], t: 87, g: -8 }], [0.1, null]] },
  'skakanka': { widok: 'przod', lina: true, lokiec: -1, plynnie: true, klatki: [
    [0.22, przod([180, 103], P(38, 46), [8, 15])], [0.22, przod([180, 94], P(42, 45), [8, 6])]] },
  'swing': { chwyt: 'oburacz', wzdluzRamion: true, klatki: [
    [0.75, { b: [148, 76], t: 64, g: -10, r: oba(P(-46, 58.8)), n: STOI }],
    [0.65, { b: [181, 95], t: -3, r: oba(P(88, 58.8)), n: STOI }], [0.12, null]] },
  'wejscie': { krzeslo: true, chwyt: 'obie', klatki: [
    [0.6, przyKrzesle], [0.6, { ...przyKrzesle, b: [176, 97], t: 10, n: [[222, 48, 0], [168, 6, 0]] }],
    [0.35, martwyRuch], [0.45, naKrzesle], [0.2, null],
    [0.55, { ...przyKrzesle, b: [178, 97], t: 8, n: [[222, 48, 0], [168, 6, 0]] }], [0.5, przyKrzesle],
    [0.6, { ...przyKrzesle, b: [176, 97], t: 10, n: [[172, 6, 0], [218, 48, 0]] }],
    [0.35, zamien(martwyRuch)], [0.45, naKrzesle], [0.2, null],
    [0.55, { ...przyKrzesle, b: [178, 97], t: 8, n: [[172, 6, 0], [218, 48, 0]] }]] },
  'wspinaczka': { klatki: [
    [0.32, { ...deska, b: [160, 46], t: 77, n: [[172, 20, -50], [75, 12, -65]] }],
    [0.32, { ...deska, b: [160, 46], t: 77, n: [[75, 12, -65], [172, 20, -50]] }]] },
  'pajacyk': { widok: 'przod', klatki: [
    [0.42, przod([180, 95], P(12, 58.8), [9, 6])], [0.42, przod([180, 86], P(168, 58.8), [44, 6])]] },
  'thruster': { chwyt: 'obie', kettleDoGory: true, klatki: [
    [1, { ...przysiad, r: oba(P(95, 19)) }], [0.12, null],
    [0.6, { ...stanie, r: oba(P(120, 24)) }], [0.35, { ...stanie, r: oba(P(178, 58.8)) }], [0.2, null],
    [0.45, { ...stanie, r: oba(P(110, 22)) }]] },
  'boks': { klatki: [[0.26, cios], [0.26, zamien(cios)]] },
  'burpee': { klatki: [
    [0.7, { b: [160, 95], t: 1, r: oba(P(5, 56)), n: [[164, 6, 0], [156, 6, 0]] }], [0.15, null],
    [0.8, { b: [146, 36], t: 72, r: [[215, 3], [209, 3]], n: [[164, 9, -20], [156, 9, -20]] }],
    [0.5, { ...deska, b: [156, 41], r: [[215, 3], [209, 3]], n: [[70, 12, -65], [70, 12, -65]] }], [0.25, null],
    [0.5, { b: [146, 36], t: 72, r: [[215, 3], [209, 3]], n: [[164, 9, -20], [156, 9, -20]] }]] },
  'dead-bug': { klatki: [[0.9, plecy], [1.1, deadA], [0.25, null], [0.9, plecy], [1.1, zamien(deadA)], [0.25, null]] },
  'plank-bok': { strona: 'lewa', klatki: [
    [1.6, { b: [168, 25], t: 78, r: [P(178, 58.8), [254, 5]], n: [[80, 9, -40], [80, 6, -20]] }],
    [1.6, { b: [168, 28], t: 81, r: [P(178, 58.8), [254, 5]], n: [[80, 9, -40], [80, 6, -20]] }]] },
  'bird-dog': { klatki: [[0.9, czworaki], [1.1, birdA], [0.5, null], [0.9, czworaki], [1.1, zamien(birdA)], [0.5, null]] },
  'most': { klatki: [
    [1, { b: [188, 12], t: -90, r: oba([188, 6]), n: [[234, 6, 0], [228, 6, 0]] }],
    [0.9, { b: [181, 40], t: -119, g: 29, r: oba([188, 6]), n: [[234, 6, 0], [228, 6, 0]] }], [0.7, null]] },
  'farmer': { chwyt: 'bliska', sunie: 62, plynnie: true, klatki: [[0.34, krok], [0.34, krokSrodek], [0.34, krok2], [0.34, krokSrodek2]] },
  'marsz': { klatki: [[0.3, kolanoGora], [0.3, naProstych], [0.3, zamien(kolanoGora)], [0.3, naProstych]] },
  'krazenia': { widok: 'przod', plynnie: true, klatki: [
    [0, przod([180, 95], P(360, 58.8), [12, 6])], [2.6, przod([180, 95], P(0, 58.8), [12, 6])]] },
  'koci-grzbiet': { klatki: [
    [1.6, { ...czworaki, k: 17, g: 45 }], [0.3, null], [1.6, { ...czworaki, k: -11, g: -38 }], [0.3, null]] },
  'rotacja': { klatki: [
    [1.3, { b: [152, 40], t: 66, r: [[214, 4], [208, 4]], n: [[218, 6, 0], [66, 14, -60]] }], [0.2, null],
    [1.4, { b: [152, 40], t: 66, g: -10, r: [P(180, 58.8), [208, 4]], n: [[218, 6, 0], [66, 14, -60]] }], [0.6, null]] },
  'klatka': { klatki: [
    [1.8, { b: [180, 95], t: 2, r: oba(P(-20, 58.8)), n: STOI }], [1.8, { b: [182, 95], t: -6, g: -8, r: oba(P(-48, 58.8)), n: STOI }], [0.8, null]] },
  'udo': { klatki: [
    [1.8, { b: [180, 95], t: 2, r: [[162, 98], P(82, 52)], n: [[160, 90, 110], [180, 6, 0]] }],
    [1.8, { b: [184, 95], t: -2, r: [[163, 99], P(82, 52)], n: [[161, 92, 110], [180, 6, 0]] }]] },
  'sklon': { klatki: [
    [2, { b: [160, 92], t: 126, g: 14, r: oba([203, 14]), n: STOI }], [2, { b: [158, 92], t: 136, g: 14, r: oba([199, 6]), n: STOI }]] },
  'siad': { klatki: [
    [1.8, { b: [152, 34], t: 24, g: -14, r: oba(P(48, 28)), n: STOI }], [1.8, { b: [154, 32], t: 16, g: -10, r: oba(P(52, 30)), n: STOI }]] },
  'zginacze': { klatki: [[1.8, klek], [1.8, { ...klek, b: [174, 47], t: -4 }], [0.8, null]] },
  'dziecko': { klatki: [
    [2.2, { b: [102, 30], t: 101, g: 8, k: 7, r: oba([216, 4]), n: oba([96, 6, 180]) }],
    [2.2, { b: [99, 28], t: 101, g: 8, k: 10, r: oba([213, 4]), n: oba([96, 6, 180]) }]] },
};
export const NAZWY_ANIMACJI = Object.keys(ANIMACJE);

for (const a of Object.values(ANIMACJE)) {
  a.klatki.forEach((k, i) => { k[1] ??= a.klatki[i - 1][1]; });
  a.dlugosc = a.klatki.reduce((s, [t]) => s + t, 0);
}

/** Która strona pracuje, gdy postać nie jest odbita w lustrze. */
export const pierwszaStrona = (animacja) => ANIMACJE[animacja]?.strona ?? 'prawa';

const mix = (a, b, u) => a + (b - a) * u;
const mix2 = (a, b, u) => a.map((x, i) => mix(x, b[i], u));

function bark(p) { return [p.b[0] + DL.tulow * Math.sin(rad(p.t)), p.b[1] + DL.tulow * Math.cos(rad(p.t))]; }
function zPolarnych(s, { a, d }, lustro = 1) { return [s[0] + lustro * d * Math.sin(rad(a)), s[1] - d * Math.cos(rad(a))]; }

function mixDlon(p, q, i, u) {
  const a = p.r[i], b = q.r[i];
  if (!Array.isArray(a) && !Array.isArray(b)) return P(mix(a.a, b.a, u), mix(a.d, b.d, u));
  const abs = (poza, r) => (Array.isArray(r) ? r : zPolarnych(bark(poza), r));
  return mix2(abs(p, a), abs(q, b), u);
}

function pozaW(anim, t, skokowo) {
  t %= anim.dlugosc;
  const k = anim.klatki;
  let i = 0;
  while (i < k.length - 1 && t >= k[i][0]) { t -= k[i][0]; i++; }
  const q = k[i][1];
  if (skokowo) return q;
  const p = k[(i + k.length - 1) % k.length][1];
  let u = k[i][0] ? Math.min(1, t / k[i][0]) : 1;
  if (!anim.plynnie) u = (1 - Math.cos(u * Math.PI)) / 2;
  const w = { b: mix2(p.b, q.b, u), t: mix(p.t, q.t, u), g: mix(p.g ?? 0, q.g ?? 0, u), k: mix(p.k ?? 0, q.k ?? 0, u) };
  if (anim.widok === 'przod') return { ...w, r: P(mix(p.r.a, q.r.a, u), mix(p.r.d, q.r.d, u)), n: mix2(p.n, q.n, u) };
  return { ...w, r: [0, 1].map((j) => mixDlon(p, q, j, u)), n: [0, 1].map((j) => mix2(p.n[j], q.n[j], u)) };
}

/** Dwuczłonowe IK: zwraca [staw, koniec]. */
function ik(a, cel, l1, l2, znak) {
  let dx = cel[0] - a[0], dy = cel[1] - a[1];
  const odl = Math.hypot(dx, dy) || 0.01;
  const d = Math.max(Math.abs(l1 - l2) + 0.5, Math.min(l1 + l2 - 0.2, odl));
  dx /= odl; dy /= odl;
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = znak * Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return [[a[0] + dx * x - dy * h, a[1] + dy * x + dx * h], [a[0] + dx * d, a[1] + dy * d]];
}

// ---- rysowanie ----
const PODLOGA = 240;
const f = (n) => n.toFixed(1);
const Y = (y) => PODLOGA - y;
const kolo = ([x, y], r) => `<circle cx="${f(x)}" cy="${f(Y(y))}" r="${f(r)}"/>`;

function stozek(a, b, r1, r2) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
  const pt = (p, r) => `${f(p[0] + nx * r)},${f(Y(p[1] + ny * r))}`;
  return `<polygon points="${pt(a, r1)} ${pt(b, r2)} ${pt(b, -r2)} ${pt(a, -r1)}"/>${kolo(a, r1)}${kolo(b, r2)}`;
}
const reka = (s, l, d, e = 0) => stozek(s, l, 7 + e, 5.6 + e) + stozek(l, d, 5.6 + e, 4.2 + e) + kolo(d, 5.2 + e);
function noga(b, k, s, kat, e = 0) {
  const palce = [s[0] + 15 * Math.cos(rad(kat)), s[1] + 15 * Math.sin(rad(kat)) - (Math.abs(kat) < 30 ? 2 : 0)];
  return stozek(b, k, 11 + e, 8 + e) + stozek(k, s, 7.8 + e, 4.8 + e) + stozek(s, palce, 5 + e, 3.6 + e);
}
function tulow(b, s, k) {
  const d = Math.hypot(s[0] - b[0], s[1] - b[1]);
  const n = [-(s[1] - b[1]) / d, (s[0] - b[0]) / d];
  let o = '';
  let prev;
  for (let i = 0; i <= 8; i++) {
    const u = i / 8, w = 4 * u * (1 - u) * k;
    const p = [mix(b[0], s[0], u) + n[0] * w, mix(b[1], s[1], u) + n[1] * w];
    const r = 11.5 + 3 * u - 3 * Math.sin(u * Math.PI) * (1 - u);
    if (prev) o += stozek(prev.p, p, prev.r, r);
    prev = { p, r };
  }
  return o;
}

function ciezarSvg(typ, p, kat) {
  const t = `translate(${f(p[0])} ${f(Y(p[1]))}) rotate(${f(kat)})`;
  if (typ === 'kettle') {
    return `<g class="ciezar" transform="${t}"><path d="M-7.5 13C-12-4 12-4 7.5 13" fill="none" stroke-width="4.6"/><circle cy="22" r="12.5"/></g>`;
  }
  return `<g class="ciezar" transform="${t}"><rect x="-13" y="-2" width="26" height="4"/><rect x="-16" y="-8" width="8" height="16" rx="2"/><rect x="8" y="-8" width="8" height="16" rx="2"/></g>`;
}

function rysujBok(anim, p, typ) {
  const s = bark(p);
  const rece = p.r.map((r) => ik(s, Array.isArray(r) ? r : zPolarnych(s, r), DL.ramie, DL.przedramie, -1));
  const nogi = p.n.map((n) => ik(p.b, n, DL.udo, DL.lydka, 1));
  const kg = rad(p.t + p.g);
  const glowa = [s[0] + DL.szyja * Math.sin(kg), s[1] + DL.szyja * Math.cos(kg)];
  const [rb, rd] = rece;
  let zDalekiej = '', zBliskiej = '';
  if (typ) {
    const kat = anim.wzdluzRamion ? -Math.atan2(rb[1][0] - s[0], s[1] - rb[1][1]) * (180 / Math.PI) : anim.kettleDoGory ? 180 : 0;
    if (typ === 'hantle' && anim.chwyt !== 'bliska') {
      zDalekiej = ciezarSvg(typ, rd[1], 0);
      zBliskiej = ciezarSvg(typ, rb[1], 0);
    } else if (anim.chwyt === 'bliska') zBliskiej = ciezarSvg(typ, rb[1], 0);
    else zBliskiej = ciezarSvg(typ, mix2(rb[1], rd[1], 0.5), kat);
  }
  const nogaI = (i, e) => noga(p.b, nogi[i][0], nogi[i][1], p.n[i][2] ?? 0, e);
  return `<g class="dalej">${zDalekiej}${reka(s, ...rd)}${nogaI(1)}</g>
    <g class="cialo">${tulow(p.b, s, p.k)}${stozek(s, glowa, 6, 6)}${kolo(glowa, 13.5)}</g>
    <g class="obrys">${nogaI(0, 2)}</g><g class="cialo">${nogaI(0)}${kolo(p.b, 11.5)}</g>
    ${zBliskiej}<g class="obrys">${reka(s, ...rb, 2)}</g><g class="cialo">${reka(s, ...rb)}</g>`;
}

function rysujPrzod(anim, p, typ, t) {
  const s0 = [p.b[0], p.b[1] + DL.tulow];
  const strony = [1, -1].map((z) => {
    const s = [s0[0] + 17 * z, s0[1] - 2];
    const h = [p.b[0] + 8 * z, p.b[1]];
    return {
      z, s, h,
      r: ik(s, zPolarnych(s, p.r, z), DL.ramie, DL.przedramie, z * (anim.lokiec ?? 1)),
      n: ik(h, [p.b[0] + p.n[0] * z, p.n[1]], DL.udo, DL.lydka, z),
    };
  });
  const glowa = [s0[0], s0[1] + DL.szyja];
  let o = '';
  for (const { h, n, z } of strony) {
    o += stozek(h, n[0], 10.5, 8) + stozek(n[0], n[1], 7.8, 4.8) + stozek(n[1], [n[1][0] + 5 * z, n[1][1] - 2], 5, 4.4);
  }
  const [a, b] = strony;
  o += `<polygon points="${[[a.s[0] + 3, a.s[1] + 5], [b.s[0] - 3, b.s[1] + 5], [b.h[0] - 9, b.h[1]], [a.h[0] + 9, a.h[1]]].map((q) => `${f(q[0])},${f(Y(q[1]))}`).join(' ')}"/>`;
  o += stozek(s0, glowa, 6.5, 6) + kolo(glowa, 13.5);
  for (const q of strony) o += reka(q.s, ...q.r);
  let lina = '';
  if (anim.lina) {
    // najniżej dokładnie wtedy, gdy stopy są w górze
    const faza = ((t - 0.22) / anim.dlugosc) * 2 * Math.PI;
    const [d1, d2] = strony.map((q) => q.r[1]);
    const srodek = 100 - 98 * Math.cos(faza);
    const c = (srodek - 0.25 * d1[1]) / 0.75;
    lina = `<path class="lina" d="M${f(d1[0])} ${f(Y(d1[1]))}C${f(d1[0] + 26)} ${f(Y(c))} ${f(d2[0] - 26)} ${f(Y(c))} ${f(d2[0])} ${f(Y(d2[1]))}"/>`;
  }
  const c = typ ? strony.map((q) => ciezarSvg(typ, q.r[1], 0)).join('') : '';
  return `${lina}<g class="cialo">${o}</g>${typ === 'kettle' ? ciezarSvg(typ, mix2(a.r[1], b.r[1], 0.5), 0) : c}`;
}

const KRZESLO = '<path class="krzeslo" d="M202 201h50M207 201v39M247 240v-84"/>';

export function rysuj(nazwa, t, { typ = null, lustro = false, skokowo = false } = {}) {
  const anim = ANIMACJE[nazwa];
  const p = pozaW(anim, t, skokowo);
  const cialo = anim.widok === 'przod' ? rysujPrzod(anim, p, anim.chwyt ? typ : null, t) : rysujBok(anim, p, anim.chwyt ? typ : null);
  const przesuw = anim.sunie ? ` stroke-dasharray="44 18" stroke-dashoffset="${f(t * anim.sunie)}"` : '';
  return `<g${lustro ? ' transform="matrix(-1 0 0 1 360 0)"' : ''}><path class="podloga" d="M-80 242H440"${przesuw}/>${anim.krzeslo ? KRZESLO : ''}${cialo}</g>`;
}

/** Kadr dopasowany do ruchu: leżące ćwiczenia nie giną w pustym polu. Symetryczny, bo postać bywa odbita. */
const kadry = {};
export function kadr(nazwa) {
  if (kadry[nazwa]) return kadry[nazwa];
  const anim = ANIMACJE[nazwa];
  let pol = 75, gora = 130;
  const punkt = (x, y, r) => { pol = Math.max(pol, Math.abs(x - 180) + r); gora = Math.min(gora, y - r); };
  for (let i = 0; i < 16; i++) {
    const svg = rysuj(nazwa, (anim.dlugosc * i) / 16, { typ: anim.chwyt ? 'kettle' : null });
    for (const [, x, y, r] of svg.matchAll(/cx="([-\d.]+)" cy="([-\d.]+)" r="([-\d.]+)"/g)) punkt(+x, +y, +r);
    for (const [, x, y] of svg.matchAll(/translate\(([-\d.]+) ([-\d.]+)\)/g)) punkt(+x, +y, anim.kettleDoGory ? 36 : 18);
    for (const [, y] of svg.matchAll(/C[-\d.]+ ([-\d.]+)/g)) if (anim.lina) gora = Math.min(gora, 24);
  }
  if (anim.krzeslo) pol = Math.max(pol, 76);
  pol += 8; gora -= 8;
  return (kadry[nazwa] = `${f(180 - pol)} ${f(gora)} ${f(2 * pol)} ${f(246 - gora)}`);
}

/** Najbardziej charakterystyczny moment ruchu: poza najdalsza od wyjściowej. */
function moment(nazwa) {
  const { klatki } = ANIMACJE[nazwa];
  const od = klatki[0][1];
  let t = 0, naj = [-1, 0];
  for (const [czas, p] of klatki) {
    t += czas;
    const d = Math.abs(p.b[1] - od.b[1]) + Math.abs(p.t - od.t) + (Array.isArray(p.r) && p.r[0].a !== undefined && od.r[0].a !== undefined ? Math.abs(p.r[0].a - od.r[0].a) / 2 : 0);
    if (d > naj[0]) naj = [d, t - 0.001];
  }
  return naj[1];
}
export const nieruchoma = (nazwa, typ) => `<svg class="figura" viewBox="${kadr(nazwa)}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${rysuj(nazwa, moment(nazwa), { typ })}</svg>`;

/** Podpina ciągłą animację do elementu <svg>. Ćwiczenie bez sylwetki pokazuje mapę mięśni. */
export function ozyw(svg) {
  const skokowo = matchMedia('(prefers-reduced-motion: reduce)');
  let co = null, start = 0, stop = null, id;
  const klatka = (teraz) => {
    if (co?.animacja && stop === null) svg.innerHTML = rysuj(co.animacja, (teraz - start) / 1000, { ...co, skokowo: skokowo.matches });
    id = requestAnimationFrame(klatka);
  };
  id = requestAnimationFrame(klatka);
  return {
    pokaz(cwiczenie, ciezar, lustro = false) {
      const nowe = { animacja: ANIMACJE[cwiczenie.animacja] ? cwiczenie.animacja : null, typ: ciezar?.typ ?? null, lustro, id: cwiczenie.id };
      if (co && Object.keys(nowe).every((k) => co[k] === nowe[k])) return;
      co = nowe;
      start = performance.now();
      if (stop !== null) stop = start;
      svg.setAttribute('viewBox', co.animacja ? kadr(co.animacja) : RAMKA_MIESNI);
      svg.innerHTML = co.animacja ? rysuj(co.animacja, 0, co) : mapaMiesni(cwiczenie.miesnie ?? [], cwiczenie.pomocnicze ?? []);
    },
    pauza(tak) {
      if (tak && stop === null) stop = performance.now();
      else if (!tak && stop !== null) { start += performance.now() - stop; stop = null; }
    },
    koniec() { cancelAnimationFrame(id); },
  };
}
