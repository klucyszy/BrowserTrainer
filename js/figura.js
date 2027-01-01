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

// chwyt: jak trzymany jest ciężar. s: skrót rąk skierowanych do widza (1 = pełna długość).
// guma: którędy biegnie guma – 'plecy', 'biodra', 'kolana', 'dlonie' (między dłońmi), 'kark' (między dłońmi, za głową);
//   bez tego pola od stóp do dłoni. przedmiot: 'roller', 'pilka' albo 'klocek', w pozie pr: [x, y] jego środka. klatki: [czas dojścia w s, poza].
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
  'pompka': { guma: 'plecy', klatki: [[0.8, deska], [0.15, null], [1.1, { ...deska, b: [164, 19], t: 87, g: -8 }], [0.1, null]] },
  'skoki': { widok: 'przod', plynnie: true, lokiec: -1, klatki: [
    [0.2, przod([180, 104], P(14, 50), [8, 16])], [0.18, przod([180, 94], P(20, 48), [8, 6])],
    [0.1, przod([180, 88], P(24, 46), [9, 6])], [0.1, przod([180, 94], P(20, 48), [8, 6])]] },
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
  'most': { guma: 'biodra', klatki: [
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
  'uginanie': { chwyt: 'obie', klatki: [
    [1.2, { ...stanie, r: oba(P(4, 58)) }], [0.15, null], [0.9, { ...stanie, r: oba(P(64, 22)) }], [0.25, null]] },
  'triceps': { chwyt: 'obie', klatki: [
    [0.9, { ...stanie, r: oba(P(177, 58)) }], [0.2, null], [1.2, { ...stanie, r: oba(P(212, 30)) }], [0.1, null]] },
  'wznosy': { widok: 'przod', chwyt: 'obie', lokiec: -1, klatki: [
    [1.3, przod([180, 95], P(12, 58), [14, 6])], [0.15, null], [0.9, przod([180, 95], P(86, 58), [14, 6])], [0.25, null]] },
  'wspiecia': { klatki: [
    [1, { ...stanie, r: oba(P(4, 58)) }], [0.15, null],
    [0.7, { ...stanie, b: [183, 104], r: oba(P(4, 58)), n: [[185, 15, -48], [177, 15, -48]] }], [0.4, null]] },
  'wspiecia-jednonoz': { krzeslo: 'oparcie', chwyt: 'bliska', klatki: [
    [1.6, { ...stanie, r: [P(2, 58), [206, 92]], n: [[184, 6, 0], [164, 20, -35]] }], [0.2, null],
    [1.6, { ...stanie, b: [183, 104], r: [P(2, 58), [206, 92]], n: [[185, 15, -48], [166, 29, -35]] }], [0.5, null]] },
  'wspiecia-ugiete': { chwyt: 'oburacz', klatki: [
    [1.6, { ...stanie, b: [170, 82], t: 8, n: STOI }], [0.2, null],
    [1.6, { ...stanie, b: [174, 91], t: 8, n: [[185, 15, -48], [177, 15, -48]] }], [0.5, null]] },
  'bulgarski': { krzeslo: 'tyl', chwyt: 'oburacz', klatki: [
    [1, { ...stanie, b: [184, 90], t: 6, n: [[206, 6, 0], [134, 52, 200]] }], [0.25, null],
    [2.6, { ...stanie, b: [172, 55], t: 14, g: -8, n: [[206, 6, 0], [134, 52, 200]] }], [0.2, null]] },
  'martwy-jednonoz': { chwyt: 'oburacz', klatki: [
    [1.3, { b: [180, 95], t: 1, r: oba(P(10, 58.8)), n: [[184, 6, 0], [172, 9, -25]] }], [0.3, null],
    [2, { b: [170, 92], t: 74, g: -12, r: oba(P(-2, 58.8)), n: [[184, 6, 0], [84, 88, -95]] }], [0.3, null]] },
  'wioslo-oburacz': { chwyt: 'obie', klatki: [
    [1, { b: [150, 76], t: 62, g: -10, r: oba(P(2, 58)), n: STOI }], [0.15, null],
    [0.8, { b: [150, 76], t: 60, g: -10, r: oba(P(-52, 32)), n: STOI }], [0.3, null]] },
  'rozpietki': { widok: 'przod', chwyt: 'obie', lokiec: -1, tul: 36, szy: 8, klatki: [
    [1.3, przod([180, 93], P(6, 54), [16, 6])], [0.15, null], [0.9, przod([180, 93], P(84, 58), [16, 6])], [0.3, null]] },
  'rozciaganie-gumy': { widok: 'przod', guma: 'dlonie', lokiec: -1, klatki: [
    [1.3, { ...przod([180, 95], P(88, 9), [12, 6]), s: 0.16 }], [0.2, null], [0.9, przod([180, 95], P(88, 58), [12, 6])], [0.4, null]] },
  'sciaganie-gumy': { widok: 'przod', guma: 'kark', lokiec: -1, klatki: [
    [1.3, przod([180, 95], P(160, 58), [12, 6])], [0.15, null], [0.9, przod([180, 95], P(112, 42), [12, 6])], [0.4, null]] },
  'roller-plecy': { przedmiot: 'roller', klatki: [
    [2, { b: [204, 31], t: -80, g: -4, r: oba(P(118, 24)), n: [[250, 6, 0], [244, 6, 0]], pr: [146, 12] }],
    [2, { b: [178, 31], t: -80, g: -4, r: oba(P(118, 24)), n: [[250, 6, 0], [244, 6, 0]], pr: [133, 12] }]] },
  'roller-uda': { przedmiot: 'roller', klatki: [
    [2, { b: [172, 38], t: 93, g: -14, r: [[252, 4], [247, 4]], n: [[84, 20, -80], [84, 20, -80]], pr: [136, 12] }],
    [2, { b: [150, 38], t: 91, g: -14, r: [[252, 4], [247, 4]], n: [[62, 20, -80], [62, 20, -80]], pr: [125, 12] }]] },
  'roller-posladki': { przedmiot: 'roller', klatki: [
    [1.6, { b: [172, 35], t: -24, g: 12, r: oba([116, 4]), n: [[228, 6, 0], [222, 6, 0]], pr: [170, 12] }],
    [1.6, { b: [190, 35], t: -32, g: 16, r: oba([116, 4]), n: [[228, 6, 0], [222, 6, 0]], pr: [179, 12] }]] },
  'roller-lydki': { przedmiot: 'roller', klatki: [
    [1.8, { b: [126, 27], t: -14, g: 8, r: oba([94, 4]), n: [[215, 30, 80], [215, 30, 80]], pr: [200, 12] }],
    [1.8, { b: [146, 27], t: -26, g: 14, r: oba([94, 4]), n: [[235, 30, 80], [235, 30, 80]], pr: [210, 12] }]] },
  'pilka-posladek': { przedmiot: 'pilka', klatki: [
    [1.4, { b: [176, 23], t: -24, g: 12, r: oba([122, 4]), n: [[230, 6, 0], [224, 6, 0]], pr: [174, 6] }],
    [1.4, { b: [186, 23], t: -29, g: 14, r: oba([122, 4]), n: [[230, 6, 0], [224, 6, 0]], pr: [179, 6] }]] },
  'pilka-stopa': { przedmiot: 'pilka', klatki: [
    [1.3, { b: [178, 95], t: 2, r: oba(P(4, 57)), n: [[192, 18, 0], [174, 6, 0]], pr: [204, 6] }],
    [1.3, { b: [178, 95], t: 2, r: oba(P(4, 57)), n: [[212, 18, 0], [174, 6, 0]], pr: [214, 6] }]] },
  'klocek-sklon': { przedmiot: 'klocek', klatki: [
    [2, { b: [160, 92], t: 118, g: 20, r: oba([212, 27]), n: STOI, pr: [214, 11] }],
    [2, { b: [158, 92], t: 125, g: 20, r: oba([212, 27]), n: STOI, pr: [214, 11] }]] },
  'klocek-most': { przedmiot: 'klocek', klatki: [
    [2, { b: [181, 35], t: -114, g: 24, r: oba([190, 6]), n: [[234, 6, 0], [228, 6, 0]], pr: [176, 11] }],
    [2, { b: [181, 35], t: -114, g: 24, k: 2, r: oba([192, 6]), n: [[234, 6, 0], [228, 6, 0]], pr: [176, 11] }]] },
  'klocek-klatka': { przedmiot: 'klocek', klatki: [
    [2, { b: [194, 13], t: -66, g: -44, r: oba(P(-100, 57)), n: [[244, 6, 0], [238, 6, 0]], pr: [146, 11] }],
    [2, { b: [194, 13], t: -66, g: -48, r: oba(P(-80, 57)), n: [[244, 6, 0], [238, 6, 0]], pr: [146, 11] }]] },
  // Stopa, od której odsuwa się ciało, stoi w miejscu: biodro i rozstaw zmieniają się o tyle samo.
  'chod-bokiem': { widok: 'przod', guma: 'kolana', lokiec: -1, klatki: [
    [0.5, przod([162, 84], P(-14, 30), [11, 6])], [0.15, null], [0.6, przod([180, 82], P(-14, 30), [29, 6])], [0.1, null],
    [0.5, przod([198, 84], P(-14, 30), [11, 6])], [0.15, null], [0.6, przod([180, 82], P(-14, 30), [29, 6])], [0.1, null]] },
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
  const w = { b: mix2(p.b, q.b, u), t: mix(p.t, q.t, u), g: mix(p.g ?? 0, q.g ?? 0, u), k: mix(p.k ?? 0, q.k ?? 0, u), s: mix(p.s ?? 1, q.s ?? 1, u), pr: p.pr && mix2(p.pr, q.pr, u) };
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
// Każda część to ścieżka z klasą; kolory nadaje CSS. Mięśnie leżą na ciele i poruszają się razem z nim.
const PODLOGA = 240;
const f = (n) => n.toFixed(1);
const Y = (y) => PODLOGA - y;
let punkty = null; // kadr() zbiera tu zasięg postaci

const sciezkaKola = ([x, y], r) => `M${f(x - r)} ${f(Y(y))}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
function kolo(p, r) { punkty?.push([...p, r]); return sciezkaKola(p, r); }

/** Człon ciała: zwężana kapsuła. */
function czlon(a, b, r1, r2) {
  punkty?.push([...a, r1], [...b, r2]);
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
  const pt = (p, r) => `${f(p[0] + nx * r)} ${f(Y(p[1] + ny * r))}`;
  return `M${pt(a, r1)}L${pt(b, r2)}A${r2} ${r2} 0 0 1 ${pt(b, -r2)}L${pt(a, -r1)}A${r1} ${r1} 0 0 1 ${pt(a, r1)}Z`;
}
/** Mięsień: soczewka wzdłuż członu od u0 do u1. z = 1 lewa krawędź, -1 prawa, 0 środek. */
function brzusiec(a, b, r1, r2, z, u0, u1, wypukly = 1.6, gleb = 0.6) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
  const gora = [], dol = [];
  for (let i = 0; i <= 14; i++) {
    const s = i / 14, u = mix(u0, u1, s), r = mix(r1, r2, u), w = Math.sin(Math.PI * Math.min(s, 1 - s)) ** 0.6;
    const c = z ? 0.45 * r : 0;
    const poza = z ? c + (r + wypukly - c) * w : r * 0.72 * w, wew = z ? c - gleb * r * w : -r * 0.72 * w;
    const p = mix2(a, b, u), zz = z || 1;
    gora.push(`${f(p[0] + n[0] * zz * poza)} ${f(Y(p[1] + n[1] * zz * poza))}`);
    dol.unshift(`${f(p[0] + n[0] * zz * wew)} ${f(Y(p[1] + n[1] * zz * wew))}`);
  }
  return `M${gora.join('L')}L${dol.join('L')}Z`;
}

const GRUPY = { Shoulders: ['Front Delts'], Back: ['Lats', 'Mid Back', 'Traps', 'Lower Back'] };
const rozwin = (l = []) => l.flatMap((m) => GRUPY[m] ?? [m]);

function plotno(anim, { typ, glowne, pomocnicze }) {
  const gl = rozwin(glowne), po = rozwin(pomocnicze);
  let svg = '';
  const daj = (d, klasa) => { svg += `<path class="${klasa}" d="${d}"/>`; };
  return {
    daj,
    cardio: gl.includes('Cardio'),
    /** rysuj dostaje gotowy kształt dopiero, gdy któryś z mięśni pracuje */
    miesien(nazwy, ksztalt) {
      const klasa = nazwy.some((n) => gl.includes(n)) ? 'm-glowny' : nazwy.some((n) => po.includes(n)) ? 'm-pomocniczy' : null;
      if (klasa) { const p = punkty; punkty = null; daj(ksztalt(), klasa); punkty = p; }
    },
    przedmiot([x, y]) {
      const r = { roller: 12, pilka: 6 }[anim.przedmiot];
      daj(r ? kolo([x, y], r) : `M${f(x - 17)} ${f(Y(y + 10))}h34v20h-34Z`, 'przedmiot');
    },
    guma(...pkt) { daj(`M${pkt.map(([x, y]) => `${f(x)} ${f(Y(y))}`).join('L')}`, 'guma'); },
    ciezar(q, kat = 0) {
      if (typ === 'guma') return;
      punkty?.push([...q, anim.kettleDoGory ? 36 : 18]);
      const a = rad(kat);
      const tr = (x, y) => `${f(q[0] + x * Math.cos(a) - y * Math.sin(a))} ${f(Y(q[1]) + x * Math.sin(a) + y * Math.cos(a))}`;
      if (typ === 'kettle') {
        daj(`M${tr(-7.5, 13)}C${tr(-12, -4)} ${tr(12, -4)} ${tr(7.5, 13)}`, 'uchwyt');
        daj(`M${tr(-12.5, 22)}A12.5 12.5 0 1 0 ${tr(12.5, 22)}A12.5 12.5 0 1 0 ${tr(-12.5, 22)}Z`, 'ciezar');
      } else {
        daj(`M${tr(-13, 0)}L${tr(13, 0)}`, 'uchwyt');
        for (const x of [-12, 12]) daj(`M${tr(x, -6)}L${tr(x, 6)}`, 'talerz');
      }
    },
    svg: () => svg,
  };
}

function rysujBok(anim, p, typ, pl) {
  const { daj, miesien, ciezar, guma } = pl;
  const s = bark(p);
  const rece = p.r.map((r) => ik(s, Array.isArray(r) ? r : zPolarnych(s, r), DL.ramie, DL.przedramie, -1));
  const nogi = p.n.map((n) => ik(p.b, n, DL.udo, DL.lydka, 1));
  const kg = rad(p.t + p.g), glowa = [s[0] + DL.szyja * Math.sin(kg), s[1] + DL.szyja * Math.cos(kg)];
  const [rb, rd] = rece;

  const noga = (i) => {
    const bliska = i === 0, b = p.b, [k, st] = nogi[i], kat = p.n[i][2] ?? 0;
    const palce = [st[0] + 15 * Math.cos(rad(kat)), st[1] + 15 * Math.sin(rad(kat)) - (Math.abs(kat) < 30 ? 2 : 0)];
    const q = [czlon(b, k, 11.5, 8), czlon(k, st, 8, 4.8), czlon(st, palce, 5, 3.6)];
    if (bliska) q.slice(0, 2).forEach((d) => daj(d, 'obrys'));
    q.forEach((d) => daj(d, bliska ? 'cialo' : 'dalej'));
    if (!bliska) return;
    miesien(['Quads'], () => brzusiec(b, k, 11.5, 8, 1, 0.12, 0.96));
    miesien(['Hamstrings'], () => brzusiec(b, k, 11.5, 8, -1, 0.22, 0.96));
    miesien(['Adductors'], () => brzusiec(b, k, 11.5, 8, 0, 0.1, 0.75));
    miesien(['Hip Flexors'], () => brzusiec(b, k, 11.5, 8, 1, -0.16, 0.34));
    miesien(['Calves'], () => brzusiec(k, st, 8, 4.8, -1, 0.04, 0.68, 2.4));
  };
  const reka = ([l, d], bliska) => {
    const q = [czlon(s, l, 7.6, 5.8), czlon(l, d, 5.8, 4.2), kolo(d, 5.2)];
    if (bliska) q.slice(0, 2).forEach((x) => daj(x, 'obrys'));
    q.forEach((x) => daj(x, bliska ? 'cialo' : 'dalej'));
    if (!bliska) return;
    miesien(['Biceps'], () => brzusiec(s, l, 7.6, 5.8, 1, 0.3, 1));
    miesien(['Triceps'], () => brzusiec(s, l, 7.6, 5.8, -1, 0.25, 1));
    miesien(['Forearms'], () => brzusiec(l, d, 5.8, 4.2, 0, 0.02, 0.8));
    miesien(['Front Delts', 'Side Delts', 'Rear Delts'], () => czlon(mix2(s, l, 0.02), mix2(s, l, 0.34), 8.6, 5));
  };

  if (p.pr) pl.przedmiot(p.pr);
  const odStop = typ === 'guma' && !anim.guma;
  if (odStop && anim.chwyt !== 'bliska') guma(nogi[1][1], rd[1]);
  if (typ === 'hantle' && anim.chwyt !== 'bliska') ciezar(rd[1]);
  reka(rd, false);
  noga(1);

  // tułów: łuk z ośmiu członów, mięśnie wzdłuż tej samej osi
  const dl = Math.hypot(s[0] - p.b[0], s[1] - p.b[1]), n = [-(s[1] - p.b[1]) / dl, (s[0] - p.b[0]) / dl];
  const os = (u) => { const w = 4 * u * (1 - u) * p.k, q = mix2(p.b, s, u); return [q[0] + n[0] * w, q[1] + n[1] * w]; };
  const grubosc = (u) => 11.5 + 3 * u - 3 * Math.sin(u * Math.PI) * (1 - u);
  for (let i = 0; i < 8; i++) daj(czlon(os(i / 8), os((i + 1) / 8), +grubosc(i / 8).toFixed(1), +grubosc((i + 1) / 8).toFixed(1)), 'cialo');
  daj(czlon(s, glowa, 6.5, 6), 'cialo');
  daj(kolo(glowa, 13.5), 'cialo');
  const pas = (z, u0, u1, gleb) => () => brzusiec(os(u0), os(u1), grubosc(u0), grubosc(u1), z, 0, 1, 1.6, gleb);
  miesien(['Lower Back'], pas(1, 0.12, 0.52));
  miesien(['Lats'], pas(1, 0.3, 0.85));
  miesien(['Mid Back'], pas(1, 0.45, 1.02));
  miesien(['Traps'], pas(1, 0.75, 1.1));
  miesien(['Abs'], pas(-1, 0.06, 0.62));
  miesien(['Chest', 'Serratus'], pas(-1, 0.42, 1.08, 1.1));
  miesien(['Obliques'], pas(0, 0.14, 0.55));
  if (pl.cardio) daj(sciezkaKola(os(0.72), 6.5), 'm-glowny');

  noga(0);
  // pośladek: od tyłu biodra w stronę uda
  const k = nogi[0][0], udo = [(k[0] - p.b[0]) / DL.udo, (k[1] - p.b[1]) / DL.udo];
  const tyl = [n[0] + udo[1], n[1] - udo[0]], td = Math.hypot(...tyl) || 1;
  const pos = [p.b[0] + (tyl[0] / td) * 3.6, p.b[1] + (tyl[1] / td) * 3.6];
  miesien(['Glutes', 'Abductors'], () => czlon([pos[0] + n[1] * 3, pos[1] - n[0] * 3], [p.b[0] + udo[0] * 13 + udo[1] * 3.5, p.b[1] + udo[1] * 13 - udo[0] * 3.5], 9.6, 7));
  if (typ) {
    const kat = anim.wzdluzRamion ? -Math.atan2(rb[1][0] - s[0], s[1] - rb[1][1]) * (180 / Math.PI) : anim.kettleDoGory && typ === 'kettle' ? 180 : 0;
    ciezar(anim.chwyt === 'bliska' || typ === 'hantle' ? rb[1] : mix2(rb[1], rd[1], 0.5), kat);
  }
  if (odStop) guma(nogi[0][1], rb[1]);
  reka(rb, true);
  if (typ === 'guma') {
    const poza = (u, z) => { const q = os(u); return [q[0] + n[0] * z * (grubosc(u) + 1), q[1] + n[1] * z * (grubosc(u) + 1)]; };
    if (anim.guma === 'plecy') guma([rb[1][0] - 4, 2], poza(0.8, 1), poza(0.92, 1), [rb[1][0] + 5, 2]);
    if (anim.guma === 'biodra') guma([rb[1][0] + 5, 2], poza(0.02, -1), poza(0.14, -1), [rb[1][0] - 4, 2]);
  }
}

function rysujPrzod(anim, p, typ, pl) {
  const { daj, miesien, ciezar, guma } = pl;
  const tl = anim.tul ?? DL.tulow, B = p.b; // tul i szy: skrót pochylonego tułowia
  const s0 = [B[0], B[1] + tl], glowa = [s0[0], s0[1] + (anim.szy ?? DL.szyja + 1)];
  const strony = [1, -1].map((z) => {
    const s = [s0[0] + 18 * z, s0[1] - 3], h = [B[0] + 8 * z, B[1]];
    return { z, s, h, r: ik(s, zPolarnych(s, p.r, z), DL.ramie * (p.s ?? 1), DL.przedramie * (p.s ?? 1), z * (anim.lokiec ?? 1)), n: ik(h, [B[0] + p.n[0] * z, p.n[1]], DL.udo, DL.lydka, z) };
  });
  if (typ === 'guma') {
    if (!anim.guma) strony.forEach((q) => guma(q.n[1], q.r[1]));
    if (anim.guma === 'kark') guma(strony[0].r[1], strony[1].r[1]);
  }
  for (const { h, n, z } of strony) {
    daj(czlon(h, n[0], 10.5, 8), 'cialo');
    daj(czlon(n[0], n[1], 8, 4.8), 'cialo');
    daj(czlon(n[1], [n[1][0] + 5 * z, n[1][1] - 2], 5, 4.4), 'cialo');
    miesien(['Quads'], () => brzusiec(h, n[0], 10.5, 8, 0, 0.1, 0.98));
    miesien(['Adductors'], () => brzusiec(h, n[0], 10.5, 8, z, 0.05, 0.7));
    miesien(['Calves'], () => brzusiec(n[0], n[1], 8, 4.8, z, 0.05, 0.65, 1.5));
    miesien(['Glutes', 'Abductors'], () => brzusiec(h, n[0], 10.5, 8, z, -0.12, 0.5));
  }
  const [a, b] = strony;
  daj(`M${f(a.s[0])} ${f(Y(a.s[1] + 7))}L${f(b.s[0])} ${f(Y(b.s[1] + 7))}Q${f(B[0] - 20)} ${f(Y(B[1] + 0.59 * tl))} ${f(B[0] - 13)} ${f(Y(B[1] + 0.31 * tl))}L${f(B[0] - 18.5)} ${f(Y(B[1]))}Q${f(B[0])} ${f(Y(B[1] - 16))} ${f(B[0] + 18.5)} ${f(Y(B[1]))}L${f(B[0] + 13)} ${f(Y(B[1] + 0.31 * tl))}Q${f(B[0] + 20)} ${f(Y(B[1] + 0.59 * tl))} ${f(a.s[0])} ${f(Y(a.s[1] + 7))}Z`, 'cialo');
  daj(czlon(s0, glowa, 6.5, 6), 'cialo');
  if (anim.tul) daj(sciezkaKola(glowa, 13.5), 'obrys');
  daj(kolo(glowa, 13.5), 'cialo');
  if (!anim.tul) miesien(['Traps'], () => `M${f(s0[0] - 15)} ${f(Y(s0[1] + 3))}Q${f(s0[0] - 6)} ${f(Y(s0[1] + 6))} ${f(s0[0] - 6)} ${f(Y(s0[1] + 13))}H${f(s0[0] + 6)}Q${f(s0[0] + 6)} ${f(Y(s0[1] + 6))} ${f(s0[0] + 15)} ${f(Y(s0[1] + 3))}Z`);
  miesien(['Chest'], () => sciezkaKola([s0[0] - 8, s0[1] - 11], 7.5) + sciezkaKola([s0[0] + 8, s0[1] - 11], 7.5));
  if (!anim.tul) miesien(['Lats'], () => strony.map(({ z }) => brzusiec([B[0] + 8 * z, B[1] + 20], [B[0] + 13 * z, B[1] + 46], 8, 9, -z, 0, 1, 0, 0.9)).join(''));
  miesien(['Abs'], () => brzusiec([B[0], B[1] + 2], [B[0], B[1] + 38], 10, 10, 0, 0, 1));
  if (pl.cardio) daj(sciezkaKola([s0[0] + 3, s0[1] - 13], 6), 'm-glowny');
  for (const q of strony) {
    daj(czlon(q.s, q.r[0], 7.6, 5.8), 'cialo');
    daj(czlon(q.r[0], q.r[1], 5.8, 4.2), 'cialo');
    daj(kolo(q.r[1], 5.2), 'cialo');
    miesien(['Triceps'], () => brzusiec(q.s, q.r[0], 7.6, 5.8, q.z, 0.3, 1));
    miesien(['Front Delts', 'Side Delts', 'Rear Delts'], () => czlon(q.s, mix2(q.s, q.r[0], 0.36), 9, 5.4));
  }
  if (typ === 'guma') {
    if (anim.guma === 'dlonie') guma(a.r[1], b.r[1]);
    if (anim.guma === 'kolana') { const q = strony.map(({ h, n, z }) => { const k = mix2(h, n[0], 0.82); return [k[0] + 9 * z, k[1]]; }); guma(...q); }
  } else if (typ === 'kettle') ciezar(mix2(a.r[1], b.r[1], 0.5));
  else if (typ) strony.forEach((q) => ciezar(q.r[1]));
}

// krzeslo: true = przed postacią, 'tyl' = za nią, 'oparcie' = przed nią, oparciem do niej
const krzeslo = (gdzie) => `<path class="krzeslo"${gdzie === true ? '' : ` transform="matrix(-1 0 0 1 ${gdzie === 'tyl' ? 360 : 454} 0)"`} d="M202 201h50M207 201v39M247 240v-84"/>`;

export function rysuj(nazwa, t, { typ = null, lustro = false, skokowo = false, glowne = [], pomocnicze = [] } = {}) {
  const anim = ANIMACJE[nazwa];
  const ciezar = anim.chwyt || (typ === 'guma' && anim.guma) ? typ : null;
  const pl = plotno(anim, { typ: ciezar, glowne, pomocnicze });
  (anim.widok === 'przod' ? rysujPrzod : rysujBok)(anim, pozaW(anim, t, skokowo), ciezar, pl);
  const przesuw = anim.sunie ? ` stroke-dasharray="44 18" stroke-dashoffset="${f(t * anim.sunie)}"` : '';
  return `<g${lustro ? ' transform="matrix(-1 0 0 1 360 0)"' : ''}><path class="podloga" d="M-80 242.5H440"${przesuw}/>${anim.krzeslo ? krzeslo(anim.krzeslo) : ''}${pl.svg()}</g>`;
}

/** Kadr dopasowany do ruchu: leżące ćwiczenia nie giną w pustym polu. Symetryczny, bo postać bywa odbita. */
const kadry = {};
export function kadr(nazwa) {
  if (kadry[nazwa]) return kadry[nazwa];
  const anim = ANIMACJE[nazwa];
  let pol = anim.krzeslo ? 76 : 75, gora = 130;
  punkty = [];
  for (let i = 0; i < 16; i++) rysuj(nazwa, (anim.dlugosc * i) / 16, { typ: anim.chwyt ? 'kettle' : null });
  for (const [x, y, r] of punkty) { pol = Math.max(pol, Math.abs(x - 180) + r); gora = Math.min(gora, Y(y) - r); }
  punkty = null;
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
const miesnieZ = (c) => ({ glowne: c.miesnie ?? [], pomocnicze: c.pomocnicze ?? [] });
export const nieruchoma = (c, typ) => `<svg class="figura" viewBox="${kadr(c.animacja)}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${rysuj(c.animacja, moment(c.animacja), { typ, ...miesnieZ(c) })}</svg>`;

/** Podpina ciągłą animację do elementu <svg>. Ćwiczenie bez sylwetki pokazuje mapę mięśni. */
export function ozyw(svg) {
  const skokowo = matchMedia('(prefers-reduced-motion: reduce)');
  let co = null, start = 0, stop = null, id, ostatnia = 0, ukryta = false;
  const klatka = (teraz) => {
    if (co?.animacja && !ukryta && stop === null && teraz - ostatnia > 30) { // ok. 30 klatek na sekundę wystarcza i oszczędza baterię
      ostatnia = teraz;
      svg.innerHTML = rysuj(co.animacja, Math.max(0, teraz - start) / 1000, { ...co, skokowo: skokowo.matches });
    }
    id = requestAnimationFrame(klatka);
  };
  id = requestAnimationFrame(klatka);
  return {
    pokaz(cwiczenie, ciezar, lustro = false) {
      const nowe = { animacja: ANIMACJE[cwiczenie.animacja] ? cwiczenie.animacja : null, typ: ciezar?.typ ?? null, lustro, id: cwiczenie.id };
      if (co && Object.keys(nowe).every((k) => co[k] === nowe[k])) return;
      co = { ...nowe, ...miesnieZ(cwiczenie) };
      start = performance.now();
      if (stop !== null) stop = start;
      svg.setAttribute('viewBox', co.animacja ? kadr(co.animacja) : RAMKA_MIESNI);
      svg.innerHTML = co.animacja ? rysuj(co.animacja, 0, co) : mapaMiesni(co.glowne, co.pomocnicze);
    },
    pauza(tak) {
      if (tak && stop === null) stop = performance.now();
      else if (!tak && stop !== null) { start += performance.now() - stop; stop = null; }
    },
    /** Gdy widać postać 3D, sylwetka nie traci czasu na rysowanie. */
    ukryj(tak) { ukryta = tak; },
    koniec() { cancelAnimationFrame(id); },
  };
}
