import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RUCHY, ruch, poza, moment } from '../js/3d/ruchy.js';
import { Szkielet } from '../js/3d/szkielet.js';
import { rozpakuj } from '../js/3d/postac.js';
import { NAZWY_ANIMACJI, ANIMACJE } from '../js/figura.js';

const b = readFileSync(new URL('../js/3d/cialo.bin', import.meta.url));
const cialo = await rozpakuj(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const szk = new Szkielet(cialo.opis.kosci);
const cwiczenia = JSON.parse(readFileSync(new URL('../dane/cwiczenia.json', import.meta.url)));
const TYPY = [null, 'kettle', 'hantle', 'guma'];
const wszystkie = Object.keys(RUCHY).flatMap((n) => TYPY.map((t) => ruch(n, t)));
const miejsce = (m) => m.elements.slice(12, 15);
const odl = (a, c) => Math.hypot(...a.map((x, i) => x - c[i]));

test('każda sylwetka ma ruch 3D i trzyma ciężar w tych samych ćwiczeniach', () => {
  assert.deepEqual(Object.keys(RUCHY).sort(), [...NAZWY_ANIMACJI].sort());
  for (const n of NAZWY_ANIMACJI) assert.equal(!!RUCHY[n].chwyt, !!ANIMACJE[n].chwyt, n);
});

test('ruch 3D liczy się bez błędów, a stopy i dłonie trafiają tam, gdzie mają', () => {
  const zle = {};
  const zapisz = (r, co, ile) => { const k = `${r.nazwa} ${r.typ} ${co}`; if (ile > (zle[k] ?? 0)) zle[k] = +ile.toFixed(3); };
  for (const r of wszystkie) for (let i = 0; i < 40; i++) {
    const p = poza(r, (r.dlugosc * i) / 40), M = szk.licz(p);
    for (const [n, m] of Object.entries(M)) assert.ok(m.elements.every(Number.isFinite), `${r.nazwa} ${n}`);
    for (const [S, n, h] of [['Left', p.nL, p.rL], ['Right', p.nP, p.rP]]) {
      const ds = odl(miejsce(M[S + 'Foot']), n.s);
      if (ds > 0.01) zapisz(r, `${S} stopa`, ds);
      if (h.w === 'swiat' && h.c[1] < 0.2 && !h.pol && h.zg === undefined && h.ch === 0) { const d = odl(miejsce(M[S + 'Hand']), h.c); if (d > 0.01) zapisz(r, `${S} dłoń`, d); }
    }
    for (const [n, m] of Object.entries(M)) if (!/tulow|miednica|Finger|Thumb/.test(n) && m.elements[13] < 0.005) zapisz(r, `${n} pod podłogą`, 0.005 - m.elements[13]);
  }
  assert.deepEqual(zle, {});
});

test('najważniejszy moment ruchu mieści się w cyklu', () => {
  for (const r of wszystkie) assert.ok(moment(r) > 0 && moment(r) <= r.dlugosc, r.nazwa);
});

test('ciało ma etykiety wszystkich mięśni z ćwiczeń', () => {
  const sa = new Set(cialo.opis.etykiety.map((e) => e.split('|')[0]));
  const grupy = ['Shoulders', 'Back', 'Cardio'];
  for (const c of cwiczenia) for (const m of [...(c.miesnie ?? []), ...(c.pomocnicze ?? [])]) assert.ok(sa.has(m) || grupy.includes(m), `${c.id}: ${m}`);
});
