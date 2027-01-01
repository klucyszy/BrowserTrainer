// Mapa mięśni. Kształty: Sore Today (AGPL-3.0), szczegóły w licencje/ZRODLA.md.

const GLOWA = [41.6, 2, 58.4, 23];
const ZARYS = [ [ [50, 25], [55.5, 26], [57, 30], [67, 33.5], [77, 36], [80.5, 43], [79, 53], [68.5, 58], [67.5, 72], [65.5, 86], [67, 98], [70, 110], [60, 114], [50, 114], ], [ [72, 40], [80, 41.5], [82, 60], [81.5, 78], [85.5, 95], [87, 110], [87, 120], [84, 126], [80.5, 124], [79, 112], [74.5, 96], [71.5, 78], [70.5, 60], ], [ [50.6, 106], [70, 105], [70.5, 126], [68, 150], [68, 166], [67, 186], [63.5, 203], [67, 211], [63, 215], [55.5, 214.5], [54.5, 204], [55.5, 186], [54, 166], [54, 150], [51.2, 128], ], ];
const KSZTALTY = { front: [ 
    { m: 'Neck', para: false, k: [ [46.4, 24], [53.6, 24], [53.2, 31], [46.8, 31]] }, 
    { m: 'Traps', para: true, k: [ [54.6, 27], [57.2, 28.4], [65.5, 33.4], [58, 34.6], [54.4, 32.4]] }, 
    { m: 'Front Delts', para: true, k: [ [65.4, 35.4], [72.6, 36.4], [74.8, 44], [75.2, 51.6], [69.4, 50], [66, 43.4]] }, 
    { m: 'Side Delts', para: true, k: [ [74.2, 37], [79, 40.5], [80, 49], [76.6, 52.5], [76.2, 44]] }, 
    { m: 'Chest', para: true, k: [ [51, 37], [63.6, 36.2], [65.4, 45], [67.4, 52.4], [59, 56.6], [51, 54.6]] }, 
    { m: 'Biceps', para: true, k: [ [72.4, 53.4], [79, 54.4], [80.6, 66], [79, 77], [73.6, 76.6], [71.8, 64]] }, 
    { m: 'Forearms', para: true, k: [ [73.5, 80], [80.5, 80], [84, 94], [85.5, 108], [81, 110.5], [76.5, 96]] }, 
    { m: 'Serratus', para: true, k: [ [60.6, 58.6], [66.6, 56], [66.8, 65], [63, 68.6]] }, 
    { m: 'Abs', para: false, k: [ [44, 58], [56, 58], [57.4, 76], [55.6, 94], [50, 101], [44.4, 94], [42.6, 76]] }, 
    { m: 'Obliques', para: true, k: [ [59, 61], [62.4, 70.6], [65, 80], [64.6, 92], [58.4, 97], [59.2, 78]] }, 
    { m: 'Hip Flexors', para: true, k: [ [52, 102.4], [57.4, 99.6], [62.6, 96.6], [60.4, 104.6], [54, 108.6]] }, 
    { m: 'Abductors', para: true, k: [ [64.6, 97], [68.6, 101], [69.6, 113], [65.8, 112.4], [63.4, 104]] }, 
    { m: 'Adductors', para: true, k: [ [51.4, 110], [55.4, 110.6], [54.4, 128], [52.6, 140], [51.4, 126]] }, 
    { m: 'Quads', para: true, k: [ [57.4, 108.4], [64, 115], [69, 117], [69.6, 133], [66.6, 150], [58.4, 153], [55, 142], [55.8, 124]] }, 
    { m: 'Calves', para: true, k: [ [56.4, 162], [63.4, 160.4], [66.6, 172], [64.6, 192], [59.6, 198], [56.2, 180]] }, ], back: [ 
    { m: 'Neck', para: false, k: [ [46.4, 23], [53.6, 23], [53.4, 28.4], [46.6, 28.4]] }, 
    { m: 'Traps', para: false, k: [ [50, 28.6], [56.6, 30.6], [66.4, 35], [57.6, 42], [54, 56], [50, 65], [46, 56], [42.4, 42], [33.6, 35], [43.4, 30.6]] }, 
    { m: 'Rear Delts', para: true, k: [ [66.4, 36.8], [73.4, 36.6], [75.4, 43.6], [72.4, 51], [66.6, 46.6]] }, 
    { m: 'Side Delts', para: true, k: [ [74.2, 37], [79, 40.5], [80, 49], [76.6, 52.5], [76.2, 44]] }, 
    { m: 'Mid Back', para: true, k: [ [58.6, 44.6], [65.4, 48.4], [66.6, 56], [58.6, 62.4], [55.6, 57]] }, 
    { m: 'Lats', para: true, k: [ [59, 64.4], [67, 58.4], [67.4, 71], [64.6, 84], [57.6, 89.6], [53.6, 80], [54.6, 66.6]] }, 
    { m: 'Lower Back', para: false, k: [ [50, 68.6], [52.6, 72], [55.6, 91], [54, 98], [50, 100], [46, 98], [44.4, 91], [47.4, 72]] }, 
    { m: 'Obliques', para: true, k: [ [58.6, 92], [64.8, 86.6], [65.2, 95.4], [58.4, 98]] }, 
    { m: 'Triceps', para: true, k: [ [72.4, 53.4], [79, 54.4], [80.6, 66], [79, 77], [73.6, 76.6], [71.8, 64]] }, 
    { m: 'Forearms', para: true, k: [ [73.5, 80], [80.5, 80], [84, 94], [85.5, 108], [81, 110.5], [76.5, 96]] }, 
    { m: 'Glutes', para: true, k: [ [51, 101.4], [60, 99.4], [67.6, 104], [69.2, 116], [60, 122], [51, 119.6]] }, 
    { m: 'Hamstrings', para: true, k: [ [52.4, 124], [60, 125.4], [69.2, 120], [69.6, 134], [66.6, 152], [58.4, 154], [54, 142]] }, 
    { m: 'Calves', para: true, k: [ [55.6, 158.4], [62, 156.4], [67.4, 166], [66.4, 180], [62.4, 194], [58.2, 198], [55.4, 178]] }, ], };

const PL = {
  Abs: 'brzuch', Obliques: 'skośne brzucha', 'Hip Flexors': 'zginacze bioder', Abductors: 'odwodziciele', Adductors: 'przywodziciele',
  Quads: 'czworogłowe', Calves: 'łydki', Hamstrings: 'dwugłowe ud', Glutes: 'pośladki', Neck: 'szyja', Traps: 'czworoboczne',
  Chest: 'klatka', Serratus: 'zębate', Biceps: 'biceps', Triceps: 'triceps', Forearms: 'przedramiona', Lats: 'najszersze',
  'Mid Back': 'środek pleców', 'Lower Back': 'dół pleców', Shoulders: 'barki', 'Front Delts': 'przód barków', 'Side Delts': 'bok barków',
  'Rear Delts': 'tył barków', Cardio: 'wydolność', Back: 'plecy',
};
export const poPolsku = (lista) => lista.map((m) => PL[m] ?? m).join(', ');

const GRUPY = { Shoulders: ['Front Delts', 'Side Delts', 'Rear Delts'], Back: ['Lats', 'Mid Back', 'Traps', 'Lower Back'] };
export const rozwin = (lista) => new Set(lista.flatMap((m) => GRUPY[m] ?? [m]));
/** Wielokąt zaokrąglony krzywymi (Catmull-Rom). */
function gladko(k) {
  const n = k.length, f = (v) => v.toFixed(1);
  let d = `M${f(k[0][0])} ${f(k[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = k[(i + n - 1) % n], b = k[i], c = k[(i + 1) % n], e = k[(i + 2) % n];
    d += `C${f(b[0] + (c[0] - a[0]) / 7)} ${f(b[1] + (c[1] - a[1]) / 7)} ${f(c[0] - (e[0] - b[0]) / 7)} ${f(c[1] - (e[1] - b[1]) / 7)} ${f(c[0])} ${f(c[1])}`;
  }
  return `${d}Z`;
}
const wielokat = (k, klasa) => `<path class="${klasa}" d="${gladko(k)}"/>`;
const lustro = (k) => k.map(([x, y]) => [+(100 - x).toFixed(1), y]);

export const RAMKA_MIESNI = '8 0 194 218';

/** Przód i tył ciała; główne mięśnie pełnym kolorem, pomocnicze jaśniej. */
export function mapaMiesni(glowne, pomocnicze) {
  const g = rozwin(glowne), p = rozwin(pomocnicze);
  const strona = (s, dx) => `<g transform="translate(${dx})">
    <ellipse class="m-cialo" cx="${(GLOWA[0] + GLOWA[2]) / 2}" cy="${(GLOWA[1] + GLOWA[3]) / 2}" rx="${(GLOWA[2] - GLOWA[0]) / 2}" ry="${(GLOWA[3] - GLOWA[1]) / 2}"/>
    ${ZARYS.map((k) => wielokat(k, 'm-cialo') + wielokat(lustro(k), 'm-cialo')).join('')}
    ${KSZTALTY[s].filter((x) => g.has(x.m) || p.has(x.m)).map((x) => {
      const klasa = g.has(x.m) ? 'm-glowny' : 'm-pomocniczy';
      return wielokat(x.k, klasa) + (x.para ? wielokat(lustro(x.k), klasa) : '');
    }).join('')}</g>`;
  const serce = g.has('Cardio') ? '<circle class="m-glowny" cx="54" cy="46" r="6"/>' : '';
  return strona('front', 0) + serce + strona('back', 110);
}
