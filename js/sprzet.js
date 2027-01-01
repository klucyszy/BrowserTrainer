// Lista sprzętu: przesunięcie wiersza w lewo odsłania Edytuj i Usuń, stuknięcie otwiera edycję.
import * as D from './dane.js';
import { opisSprzetu } from './plan.js';
import { odmiana } from './historia.js';
import { esc } from './ekran.js';
import { okno } from './okno.js';

const SZER = 176; // szerokość odsłoniętych przycisków
const razem = (s) => s.kg * s.sztuk;
const miara = (s) => (s.kg ? opisSprzetu(s).slice(s.nazwa.length).trim() : '');
const liczba = (v) => Number(String(v).replace(',', '.'));

export function ekranSprzetu(el) {
  let otwarty = null, cofka = null, czas, uwaga = '';

  const rysuj = () => {
    el.innerHTML = `<ul>${Object.values(D.dane.sprzet).map((s) => `<li data-id="${esc(s.id)}"${s.id === otwarty ? ' class="otwarty"' : ''}>
      <button class="wiersz"><span>${esc(s.nazwa)}</span><small>${esc(miara(s))}</small></button>
      <div class="akcje"><button data-co="edytuj" aria-label="Edytuj: ${esc(opisSprzetu(s))}">Edytuj</button><button data-co="usun" aria-label="Usuń: ${esc(opisSprzetu(s))}">Usuń</button></div></li>`).join('')}</ul>
      <p class="uwaga" role="alert">${esc(uwaga)}</p>
      ${cofka ? `<div class="cofka" role="status"><span>${esc(cofka.tekst)}</span><button data-co="cofnij">Cofnij</button></div>` : ''}`;
  };
  const ustaw = (id) => {
    otwarty = id;
    el.querySelectorAll('li').forEach((li) => li.classList.toggle('otwarty', li.dataset.id === id));
  };
  const zapisane = (tak) => { uwaga = tak ? '' : 'Przeglądarka nie pozwala zapisać zmian. Znikną po zamknięciu karty.'; };

  /* ---- usuwanie ---- */
  function skasuj(s, zamiennik) {
    const { zapisane: ok, cofnij } = D.usunSprzet(s.id, zamiennik);
    zapisane(ok);
    otwarty = null;
    cofka = { tekst: `Usunięto: ${opisSprzetu(s)}`, cofnij };
    clearTimeout(czas);
    czas = setTimeout(() => { cofka = null; el.querySelector('.cofka')?.remove(); }, 6000);
    rysuj();
  }
  function usun(s) {
    const gdzie = D.cwiczeniaZeSprzetem(s.id);
    if (!gdzie.length) return skasuj(s, null);
    const ile = `${gdzie.length} ${odmiana(gdzie.length, ['ćwiczeniu', 'ćwiczeniach', 'ćwiczeniach'])}`;
    const inne = s.kg ? Object.values(D.dane.sprzet).filter((x) => x.kg && x.id !== s.id) : [];
    // Domyślnie najbliższy ciężar, ale nigdy cięższy.
    const domyslny = inne.filter((x) => razem(x) <= razem(s)).sort((a, b) => razem(b) - razem(a))[0]?.id ?? '';
    const opcja = (id, n) => `<label><input type="radio" name="zamiennik" value="${esc(id)}"${id === domyslny ? ' checked' : ''}>${esc(n)}</label>`;
    const d = okno(`<h2>Usunąć ${esc(opisSprzetu(s))}?</h2>
      ${s.kg ? `<p>Używasz go w ${ile}. Czym go zastąpić?</p><div class="opcje">${inne.map((x) => opcja(x.id, opisSprzetu(x))).join('')}${opcja('', 'Bez ciężaru')}</div>`
        : `<p>Potrzebują go: ${esc(gdzie.join(', '))}. Te ćwiczenia zostaną w treningach.</p>`}
      <button class="przycisk grozny">${s.kg ? 'Usuń i zastąp' : 'Usuń'}</button>`, '');
    d.querySelector('.grozny').onclick = () => {
      const z = d.querySelector('[name=zamiennik]:checked')?.value || null;
      d.close();
      skasuj(s, z);
    };
  }

  /* ---- edycja ---- */
  function edytuj(s, nowy = false) {
    const x = { ...s };
    const krok = (pole, nazwa) => `<div class="krok"><label for="krok-${pole}">${nazwa}</label><span><button type="button" data-krok="${pole}" data-o="-1" aria-label="${nazwa}: mniej">−</button><input id="krok-${pole}" name="${pole}" inputmode="decimal" value="${String(x[pole]).replace('.', ',')}"><button type="button" data-krok="${pole}" data-o="1" aria-label="${nazwa}: więcej">+</button></span></div>`;
    const d = okno(`<h2>${nowy ? 'Nowy ciężar' : esc(opisSprzetu(s))}</h2><form class="formularz" method="dialog">
      ${s.kg ? `<div class="tempo">${[['kettle', 'Kettle'], ['hantle', 'Hantle']].map(([t, n]) => `<label><input type="radio" name="typ" value="${t}"${t === x.typ ? ' checked' : ''}>${n}</label>`).join('')}</div>${krok('kg', 'Kilogramy')}${krok('sztuk', 'Sztuki')}`
        : `<label class="pole">Nazwa<input name="nazwa" value="${esc(x.nazwa)}" maxlength="30" required></label>`}
      <button class="przycisk">Zapisz</button>${nowy ? '' : '<button type="button" class="lacze grozne">Usuń</button>'}</form>`, '');
    const form = d.querySelector('form');
    const zakres = { kg: [0.5, 200], sztuk: [1, 4] };
    const przytnij = (pole, v) => {
      const [od, doo] = zakres[pole];
      const n = Math.min(doo, Math.max(od, Number.isFinite(v) ? v : x[pole]));
      x[pole] = pole === 'sztuk' ? Math.round(n) : Math.round(n * 100) / 100;
      form.elements[pole].value = String(x[pole]).replace('.', ',');
    };
    form.onclick = (e) => {
      const b = e.target.closest('button');
      if (b?.dataset.krok) przytnij(b.dataset.krok, liczba(form.elements[b.dataset.krok].value) + Number(b.dataset.o));
      else if (b?.classList.contains('grozne')) { d.close(); usun(s); }
    };
    form.onchange = (e) => {
      if (e.target.name === 'typ') {
        x.typ = e.target.value;
        x.nazwa = x.typ === 'kettle' ? 'Kettle' : 'Hantle';
        przytnij('sztuk', x.typ === 'hantle' ? 2 : 1);
      } else if (zakres[e.target.name]) przytnij(e.target.name, liczba(e.target.value || NaN));
    };
    form.onsubmit = (e) => {
      if (s.kg) for (const pole of ['kg', 'sztuk']) przytnij(pole, liczba(form.elements[pole].value || NaN));
      else {
        x.nazwa = form.elements.nazwa.value.trim();
        if (!x.nazwa) { e.preventDefault(); return; }
      }
      zapisane(D.zmien('sprzet', x.id, x));
      otwarty = null;
      rysuj();
    };
  }

  /* ---- gest ---- */
  let gest = null, bylRuch = false;
  const panel = (li) => li.querySelector('.akcje');
  el.onpointerdown = (e) => {
    bylRuch = false;
    const w = e.target.closest('.wiersz');
    if (!w || e.button) return;
    const li = w.parentElement;
    gest = { li, id: li.dataset.id, x0: e.clientX, od: li.dataset.id === otwarty ? -SZER : 0, x: null, wskaznik: e.pointerId, w };
  };
  el.onpointermove = (e) => {
    if (!gest || e.pointerId !== gest.wskaznik) return;
    const dx = e.clientX - gest.x0;
    if (gest.x === null) {
      if (Math.abs(dx) <= 8) return;
      bylRuch = true;
      gest.w.setPointerCapture?.(e.pointerId);
      if (otwarty !== gest.id) ustaw(null);
      gest.li.classList.add('ciagnie');
    }
    gest.x = Math.max(-SZER, Math.min(0, gest.od + dx));
    panel(gest.li).style.transform = `translateX(${SZER + gest.x}px)`;
  };
  const puszczony = (e) => {
    if (!gest) return;
    const { li, id, x, od } = gest;
    gest = null;
    li.classList.remove('ciagnie');
    panel(li).style.transform = '';
    if (x !== null) ustaw((e.type === 'pointercancel' ? od : x) < -SZER / 2 ? id : null);
  };
  el.onpointerup = puszczony;
  el.onpointercancel = puszczony;
  el.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.co === 'cofnij') {
      cofka.cofnij();
      cofka = null;
      clearTimeout(czas);
      return rysuj();
    }
    const s = D.dane.sprzet[b.closest('li').dataset.id];
    if (b.dataset.co === 'usun') usun(s);
    else if (b.dataset.co === 'edytuj') edytuj(s);
    else if (bylRuch) bylRuch = false; // koniec przesunięcia to nie stuknięcie
    else if (otwarty) ustaw(null);
    else edytuj(s);
  };

  rysuj();
  return {
    nowy: () => edytuj({ id: `sprzet-${Date.now().toString(36)}`, nazwa: 'Kettle', typ: 'kettle', sztuk: 1, kg: 16 }, true),
    koniec() { clearTimeout(czas); },
  };
}
