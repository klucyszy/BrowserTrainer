import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const schowek = new Map();
globalThis.localStorage = { getItem: (k) => schowek.get(k) ?? null, setItem: (k, v) => schowek.set(k, v) };
globalThis.fetch = async (p) => ({ ok: true, json: async () => JSON.parse(await readFile(new URL(`../${p}`, import.meta.url))) });
const D = await import('../js/dane.js');

test('usunięty sprzęt znika na stałe, ćwiczenia dostają zamiennik, a cofnięcie przywraca wszystko', async () => {
  await D.wczytaj();
  const przed = structuredClone(D.dane);
  assert.ok(D.cwiczeniaZeSprzetem('kettle-12').includes('Goblet squat'));
  const { cofnij } = D.usunSprzet('kettle-12', 'hantle-5');
  await D.wczytaj(); // jak po odświeżeniu strony
  assert.equal(D.dane.sprzet['kettle-12'], undefined);
  assert.equal(D.dane.cwiczenia['goblet-squat'].ciezar, 'hantle-5');
  assert.deepEqual(D.cwiczeniaZeSprzetem('kettle-12'), []);
  cofnij();
  await D.wczytaj();
  assert.deepEqual(D.dane, przed);
});

test('ciężar ustawiony na stacji też dostaje zamiennik', async () => {
  const t = structuredClone(D.dane.treningi.fundament);
  t.stacje[4].ciezar = 'kettle-20';
  D.zmien('treningi', t.id, t);
  D.usunSprzet('kettle-20', null);
  assert.equal(D.dane.treningi.fundament.stacje[4].ciezar, null);
  D.przywrocWszystko();
  assert.ok(D.dane.sprzet['kettle-20']);
});

test('usunięty ciężar znika też z poziomów progresu', () => {
  assert.ok(D.cwiczeniaZeSprzetem('kettle-20').includes('Wejścia z ciężarem'));
  const { cofnij } = D.usunSprzet('kettle-20', 'kettle-12');
  assert.ok(!JSON.stringify(D.dane.treningi.gran).includes('kettle-20'));
  assert.equal(D.dane.treningi.gran.stacje[0].progres[4], 'kettle-12');
  cofnij();
  assert.equal(D.dane.treningi.gran.stacje[0].progres[4], 'kettle-20');
});

test('guma: opór jest opcjonalny, a zmiana w sprzęcie trafia do ćwiczeń i treningu', async () => {
  const { budujPlan, czyCiezar, opisSprzetu } = await import('../js/plan.js');
  assert.ok(czyCiezar(D.dane.sprzet.guma));
  assert.ok(!czyCiezar(D.dane.sprzet.mata));
  assert.equal(opisSprzetu(D.dane.sprzet.guma), 'Guma');
  D.zmien('sprzet', 'guma', { ...D.dane.sprzet.guma, nazwa: 'Guma czerwona', kg: 12.5 });
  const praca = budujPlan(D.dane.treningi.proca, 0, D.dane).filter((o) => o.faza === 'praca');
  assert.ok(praca.every((o) => opisSprzetu(o.ciezar) === 'Guma czerwona 12,5 kg'));
  D.przywrocWszystko();
});
