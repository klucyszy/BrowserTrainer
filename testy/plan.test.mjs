import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { budujPlan, czasPlanu, czyRuch, ilePoziomow, poTreningu } from '../js/plan.js';
import { NAZWY_ANIMACJI, rysuj } from '../js/figura.js';
import { poPolsku } from '../js/miesnie.js';
import { pasek } from '../js/ekran.js';
import { tydzien, odmiana, csv } from '../js/historia.js';

const json = (n) => JSON.parse(readFileSync(new URL(`../dane/${n}.json`, import.meta.url)));
const wgId = (l) => Object.fromEntries(l.map((x) => [x.id, x]));
const t = json('treningi');
const dane = { ...t, treningi: wgId(t.treningi), bloki: wgId(t.bloki), cwiczenia: wgId(json('cwiczenia')), sprzet: wgId(json('sprzet')) };
const plan = (id, w = 0) => budujPlan(dane.treningi[id], w, dane);
const ile = (p, faza) => p.filter((o) => o.faza === faza).length;

test('dane są spójne', () => {
  for (const c of Object.values(dane.cwiczenia)) {
    assert.ok(NAZWY_ANIMACJI.includes(c.animacja), c.id);
    for (const s of [c.ciezar, ...c.sprzet].filter(Boolean)) assert.ok(dane.sprzet[s], `${c.id}: ${s}`);
  }
  for (const x of [...t.treningi, ...t.bloki]) for (const s of x.stacje) assert.ok(dane.cwiczenia[s.cwiczenie], s.cwiczenie);
});

test('każde ćwiczenie z gumą rysuje gumę, a bez niej sylwetka jej nie ma', () => {
  const zGuma = Object.values(dane.cwiczenia).filter((c) => c.ciezar === 'guma');
  assert.equal(zGuma.length, 12);
  for (const c of zGuma) {
    assert.match(rysuj(c.animacja, 0.5, { typ: 'guma' }), /class="guma"/, c.id);
    assert.doesNotMatch(rysuj(c.animacja, 0.5), /class="guma"/, c.id);
  }
});

test('biblioteka jest spójna i nie powtarza Twoich ćwiczeń', () => {
  const b = json('biblioteka');
  assert.equal(new Set(b.map((c) => c.id)).size, b.length);
  for (const c of b) {
    assert.ok(c.nazwa && c.kroki.length && c.miesnie.length, c.id);
    assert.ok(!c.ciezar || dane.sprzet[c.ciezar], c.id);
    assert.ok(!c.animacja || NAZWY_ANIMACJI.includes(c.animacja), c.id);
    assert.ok(!dane.cwiczenia[c.id], c.id);
  }
});

test('każde ćwiczenie ma kroki i mięśnie, a każdy mięsień polską nazwę', () => {
  for (const c of [...Object.values(dane.cwiczenia), ...json('biblioteka')]) {
    assert.ok(c.kroki?.length && c.miesnie?.length, c.id);
    assert.doesNotMatch(poPolsku([...c.miesnie, ...c.pomocnicze]), /[A-Z]/, c.id);
  }
});

test('pasek postępu: kreska na odcinek pracy, kropla na dłuższą przerwę', () => {
  const ileKlas = (id, k) => pasek(plan(id)).split(`class="${k}"`).length - 1;
  assert.deepEqual(['kreska', 'kropla', 'blok'].map((k) => ileKlas('fundament', k)), [18, 5, 2]);
  assert.deepEqual(['kreska', 'kropla', 'blok'].map((k) => ileKlas('dwunastka', k)), [12, 1, 0]);
});

test('rozgrzewka i rozciąganie trwają po 4 minuty', () => {
  for (const b of t.bloki) assert.equal(b.stacje.reduce((s, x) => s + x.czas, 0), 240);
});

test('Fundament: serie pod rząd, 60 s między stacjami', () => {
  const p = plan('fundament').filter((o) => !['rozgrzewka', 'rozciaganie'].includes(o.faza));
  assert.equal(ile(p, 'praca'), 18);
  assert.deepEqual(p.slice(2, 9).map((o) => [o.faza, o.czas, o.cwiczenie.id]), [
    ['praca', 40, 'goblet-squat'], ['przerwa', 30, 'goblet-squat'], ['praca', 40, 'goblet-squat'], ['przerwa', 30, 'goblet-squat'],
    ['praca', 40, 'goblet-squat'], ['dluga', 60, 'wioslowanie'], ['praca', 40, 'wioslowanie']]);
  assert.equal(ile(p, 'dluga'), 5);
});

test('obwody: liczba stacji i 60 s między obwodami', () => {
  for (const [id, praca, dlugie] of [['silnik', 24, 2], ['mieszanka', 24, 2], ['dwunastka', 12, 1], ['srodek', 8, 1], ['wyscig', 16, 1]]) {
    const p = plan(id);
    assert.equal(ile(p, 'praca'), praca, id);
    assert.equal(ile(p, 'dluga'), dlugie, id);
    assert.ok(p.filter((o) => o.faza === 'dluga').every((o) => o.czas === 60));
  }
});

test('krótkie treningi i stretching nie mają rozgrzewki ani rozciągania', () => {
  for (const x of t.treningi) {
    const p = plan(x.id);
    const krotki = ['dwunastka', 'srodek', 'kocie-ruchy', 'walkon'].includes(x.id);
    assert.equal(ile(p, 'rozgrzewka') > 0, !krotki, x.id);
    assert.equal(ile(p, 'rozciaganie') > 0, !krotki, x.id);
  }
});

test('Wyścig ma trzy tempa', () => {
  assert.deepEqual([0, 1, 2].map((w) => { const p = plan('wyscig', w); return [p.find((o) => o.faza === 'praca').czas, p.find((o) => o.faza === 'przerwa').czas]; }), [[45, 15], [60, 15], [90, 15]]);
});

test('odpoczynek zawsze pokazuje to, co jest po nim', () => {
  for (const x of t.treningi) plan(x.id).forEach((o, i, p) => { if (!czyRuch(o)) assert.equal(o.cwiczenie, p[i + 1].cwiczenie); });
});

test('progres: ciężar rośnie z poziomem, a poziom po trzech ukończonych treningach', () => {
  const gran = dane.treningi.gran, kg = (s) => (s?.kg ? s.kg * s.sztuk : 0);
  assert.equal(ilePoziomow(gran), 5);
  assert.equal(ilePoziomow(dane.treningi.srodek), 0);
  const suma = [0, 1, 2, 3, 4, 9].map((p) => budujPlan(gran, 0, dane, p).filter((o) => o.faza === 'praca').map((o) => kg(o.ciezar)));
  for (let p = 1; p < 5; p++) {
    assert.ok(suma[p].every((x, i) => x >= suma[p - 1][i]), `poziom ${p + 1} nie jest lżejszy`);
    assert.ok(suma[p].some((x, i) => x > suma[p - 1][i]), `poziom ${p + 1} jest cięższy`);
  }
  assert.deepEqual(suma[5], suma[4]);
  let s;
  const droga = Array.from({ length: 16 }, () => (s = poTreningu(s, 5)).nr);
  assert.deepEqual(droga, [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4]);
  assert.ok(czasPlanu(budujPlan(gran, 0, dane)) <= 45 * 60);
});

test('progres w innych treningach zaczyna się od dotychczasowych ciężarów i każdy poziom jest cięższy', () => {
  const kg = (id) => (id ? dane.sprzet[id].kg * dane.sprzet[id].sztuk : 0);
  const zProgresem = t.treningi.filter((x) => ilePoziomow(x) && x.id !== 'gran');
  assert.deepEqual(zProgresem.map((x) => x.nazwa), ['Arc', 'Root', 'Mass', 'Pulse', 'Prism', 'Vertex', 'Spark']);
  for (const x of zProgresem) {
    const st = x.stacje.filter((s) => s.progres);
    for (const s of st) {
      assert.equal(s.progres.length, 3, `${x.id}: ${s.cwiczenie}`);
      assert.equal(s.progres[0], dane.cwiczenia[s.cwiczenie].ciezar, `${x.id}: ${s.cwiczenie}`);
    }
    for (const p of [1, 2]) {
      assert.ok(st.every((s) => kg(s.progres[p]) >= kg(s.progres[p - 1])), x.id);
      assert.ok(st.some((s) => kg(s.progres[p]) > kg(s.progres[p - 1])), `${x.id} poziom ${p + 1}`);
    }
  }
});

test('rozgrzewka przed trailem nie ma skoków, a w innych treningach się nie zmienia', () => {
  const r = (id) => plan(id).filter((o) => o.faza === 'rozgrzewka').map((o) => o.cwiczenie.id);
  assert.ok(!r('gran').some((x) => ['pajacyki', 'bieg-bokserski'].includes(x)));
  assert.equal(r('gran').length, r('fundament').length);
  assert.ok(r('fundament').includes('pajacyki'));
});

test('sylwetki rysują się bez błędów liczbowych', () => {
  for (const n of NAZWY_ANIMACJI) for (let s = 0; s < 8; s += 0.13) for (const typ of [null, 'kettle', 'hantle']) assert.ok(!rysuj(n, s, { typ }).includes('NaN'), n);
});

test('tydzień liczy od poniedziałku, także na przełomie roku', () => {
  const w = (data) => ({ id: data, data, nazwa: 'A', rodzaj: 'b', tempo: '40/20', sekundy: 600, ukonczony: true });
  const r = tydzien([w('2026-12-27T20:00:00'), w('2026-12-28T06:00:00'), w('2027-01-03T21:00:00'), w('2027-01-04T08:00:00')], new Date('2026-12-31T12:00:00'));
  assert.equal(r.ile, 2);
  assert.deepEqual(r.dni, [1, 0, 0, 0, 0, 0, 1]);
  assert.match(csv([w('2026-12-31T20:05:00')]), /"2026-12-31";"20:05";"A"/);
});

test('polska odmiana', () => {
  assert.deepEqual([0, 1, 2, 5, 12, 22].map((n) => odmiana(n, ['a', 'b', 'c'])), ['c', 'a', 'b', 'c', 'c', 'b']);
});

test('czasy całkowite', () => {
  console.log(t.treningi.map((x) => x.tempo.map((_, w) => `${x.nazwa} ${(czasPlanu(plan(x.id, w)) / 60).toFixed(1)}`)).flat().join(', '));
});
