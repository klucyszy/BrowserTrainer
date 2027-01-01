// Postać 3D w aplikacji. Ten sam interfejs co figura.js: gdy 3D się nie wczyta (brak WebGL, stara przeglądarka), zostaje sylwetka 2D.
import * as plaska from './figura.js';
import { rozwin } from './miesnie.js';

const PROPORCJE = Math.min(globalThis.devicePixelRatio || 1, 2);
let rysuj = null, ruchy = null, wczytywanie = null;

/** Wczytuje silnik i model raz na całą aplikację. Zwraca false, jeśli 3D nie zadziała. */
export const wczytaj3d = () => (wczytywanie ??= (async () => {
  const model = fetch(new URL('./3d/cialo.bin', import.meta.url)).then((o) => { if (!o.ok) throw new Error(`cialo.bin: ${o.status}`); return o.arrayBuffer(); });
  const [s, p, r, b] = await Promise.all([import('./3d/scena.js'), import('./3d/postac.js'), import('./3d/ruchy.js'), model]);
  rysuj = s.zrobScene(await p.rozpakuj(b)); ruchy = r;
  return true;
})().catch((e) => { console.warn('Postać 3D niedostępna, zostaje sylwetka 2D.', e); return false; }));

const opis = (c, typ, lustro, el) => ({
  animacja: c.animacja, typ: typ ?? null, lustro, obrot: 0, niebieskie: !!el.closest('.na-niebieskim'),
  glowne: rozwin(c.miesnie ?? []), pomocnicze: rozwin(c.pomocnicze ?? []),
});
function dopasuj(plotno, skala = PROPORCJE) {
  const w = Math.round(plotno.clientWidth * skala), h = Math.round(plotno.clientHeight * skala);
  if (plotno.width !== w || plotno.height !== h) { plotno.width = w; plotno.height = h; return true; }
  return false;
}
const noweplotno = () => { const p = document.createElement('canvas'); p.className = 'postac'; p.setAttribute('aria-hidden', 'true'); return p; };

/** Podpina ciągłą animację w miejscu elementu <svg>. obracanie: przeciągnięcie palcem obraca postać. */
export function ozyw(svg, { obracanie = false } = {}) {
  const skokowo = matchMedia('(prefers-reduced-motion: reduce)');
  const plotno = noweplotno(), plaskie = plaska.ozyw(svg);
  let co = null, klucz = '', start = 0, stop = null, id = 0, ostatnia = 0, zywa = true, odNowa = true;
  plotno.hidden = true;
  svg.after(plotno);
  const klatka = (teraz) => {
    id = requestAnimationFrame(klatka);
    if (!co) return;
    const zmiana = dopasuj(plotno) || odNowa;
    if (!zmiana && (stop !== null || teraz - ostatnia < 30)) return; // ok. 30 klatek na sekundę wystarcza i oszczędza baterię
    ostatnia = teraz; odNowa = false;
    try { rysuj(plotno, co, Math.max(0, (stop ?? teraz) - start) / 1000, skokowo.matches); } catch (e) { console.warn(e); wrocDo2d(); }
  };
  const pokaz3d = () => { const jest = !!(rysuj && co); plotno.hidden = !jest; svg.toggleAttribute('hidden', jest); plaskie.ukryj(jest); odNowa = true; };
  const wrocDo2d = () => { cancelAnimationFrame(id); rysuj = null; pokaz3d(); };
  wczytaj3d().then((ok) => { if (ok && zywa) { pokaz3d(); id = requestAnimationFrame(klatka); } });
  if (obracanie) {
    plotno.classList.add('obracana');
    plotno.addEventListener('pointerdown', (e) => plotno.setPointerCapture(e.pointerId));
    plotno.addEventListener('pointermove', (e) => { if (co && plotno.hasPointerCapture(e.pointerId)) { co.obrot -= e.movementX * 0.6; odNowa = true; } });
  }
  return {
    pokaz(cwiczenie, ciezar, lustro = false) {
      plaskie.pokaz(cwiczenie, ciezar, lustro);
      const nowe = plaska.ANIMACJE[cwiczenie.animacja] ? opis(cwiczenie, ciezar?.typ, lustro, svg) : null;
      const k = nowe ? [cwiczenie.id, nowe.animacja, nowe.typ, lustro].join('|') : '';
      if (k === klucz) { if (co && co.niebieskie !== nowe.niebieskie) { co = { ...co, niebieskie: nowe.niebieskie }; odNowa = true; } return; }
      klucz = k; co = nowe; start = performance.now();
      if (stop !== null) stop = start;
      pokaz3d();
    },
    pauza(tak) {
      plaskie.pauza(tak);
      if (tak && stop === null) stop = performance.now();
      else if (!tak && stop !== null) { start += performance.now() - stop; stop = null; }
    },
    koniec() { zywa = false; cancelAnimationFrame(id); plaskie.koniec(); plotno.remove(); },
  };
}

/** Miniatury na listach: sylwetka 2D, a po pojawieniu się na ekranie jedna klatka 3D. */
export const miniatura = (c, typ) => `<span class="miniatura" data-c="${c.id}">${plaska.nieruchoma(c, typ)}</span>`;
export function ozywMiniatury(lista, znajdz) {
  const kolejka = [];
  let id = 0;
  const rysujJedna = () => { // po jednej na klatkę, żeby przewijanie było płynne
    id = 0;
    const el = kolejka.shift();
    if (el?.isConnected && rysuj) {
      const { c, typ } = znajdz(el.dataset.c), plotno = noweplotno();
      try {
        const co = opis(c, typ, false, el), r = ruchy.ruch(co.animacja, co.typ), svg = el.firstElementChild;
        el.append(plotno); dopasuj(plotno, 2);
        rysuj(plotno, co, ruchy.moment(r)); svg.remove();
      } catch (e) { console.warn(e); plotno.remove(); }
    }
    if (kolejka.length) id = requestAnimationFrame(rysujJedna);
  };
  const oko = new IntersectionObserver((wpisy) => {
    for (const w of wpisy) if (w.isIntersecting) { oko.unobserve(w.target); kolejka.push(w.target); }
    if (kolejka.length && !id) id = requestAnimationFrame(rysujJedna);
  }, { root: lista.closest('dialog'), rootMargin: '200px' });
  wczytaj3d().then((ok) => { if (ok) lista.querySelectorAll('.miniatura').forEach((el) => oko.observe(el)); });
  return () => { oko.disconnect(); kolejka.length = 0; };
}
