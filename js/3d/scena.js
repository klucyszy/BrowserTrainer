// Scena: światło, cień na podłodze i kamera dobrana do ruchu. Jeden renderer rysuje wszystkie podglądy po kolei.
import * as THREE from './three.module.min.js';
import { zrobPostac } from './postac.js';
import { zrobRekwizyty } from './rekwizyty.js';
import { Szkielet } from './szkielet.js';
import { ruch, poza } from './ruchy.js';

const RAD = Math.PI / 180, POLE = Math.tan(13 * RAD);

export function zrobScene(cialo) {
  const canvas = document.createElement('canvas');
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  r.toneMapping = THREE.NeutralToneMapping;
  const sc = new THREE.Scene(), swiat = new THREE.Group(), kam = new THREE.PerspectiveCamera(26, 1, 0.5, 30);
  sc.add(swiat, new THREE.HemisphereLight('#ffffff', '#cfcac4', 1.5));
  const slonce = new THREE.DirectionalLight('#fff6ec', 2.9), kontra = new THREE.DirectionalLight('#dfe9ff', 1.5);
  slonce.castShadow = true; slonce.shadow.mapSize.set(1024, 1024); slonce.shadow.radius = 4; slonce.shadow.normalBias = 0.014; slonce.shadow.bias = -0.0005;
  Object.assign(slonce.shadow.camera, { left: -1.4, right: 1.4, top: 1.5, bottom: -1.5, near: 0.5, far: 9 });
  sc.add(slonce, slonce.target, kontra, kontra.target);
  const podloga = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.17 }));
  podloga.rotation.x = -Math.PI / 2; podloga.receiveShadow = true; sc.add(podloga);
  const postac = zrobPostac(cialo), rekw = zrobRekwizyty(), szk = new Szkielet(cialo.opis.kosci);
  swiat.add(postac.korzen, rekw.korzen);

  const osie = (kat, wys) => {
    const d = new THREE.Vector3(Math.sin(kat) * Math.cos(wys), Math.sin(wys), Math.cos(kat) * Math.cos(wys));
    const pr = new THREE.Vector3(Math.cos(kat), 0, -Math.sin(kat));
    return { d, pr, g: d.clone().cross(pr) };
  };
  /** Kadr na cały ruch: punkty ciała z całego cyklu muszą się zmieścić. Stały, więc kamera nie pływa. */
  const kadry = new Map();
  function kadr(ru, prop) {
    const klucz = `${ru.nazwa}|${ru.typ}|${prop.toFixed(2)}`;
    if (kadry.has(klucz)) return kadry.get(klucz);
    const o = osie(ru.kam[0] * RAD, ru.kam[1] * RAD), pkt = [];
    const dodaj = (x, y, z, m) => pkt.push([x * o.pr.x + y * o.pr.y + z * o.pr.z, x * o.g.x + y * o.g.y + z * o.g.z, x * o.d.x + y * o.d.y + z * o.d.z, m]);
    for (let i = 0; i < 14; i++) {
      const M = szk.licz(poza(ru, (ru.dlugosc * i) / 14)), k = (n, m, y = 0) => { const v = new THREE.Vector3(0, y, 0).applyMatrix4(M[n]); dodaj(v.x, Math.max(v.y, 0), v.z, m); };
      k('Head', 0.1, 0.09); k('Spine2', 0.16); k('Hips', 0.16);
      for (const S of ['Left', 'Right']) { k(S + 'Arm', 0.08); k(S + 'ForeArm', 0.06); k(S + 'Hand', ru.chwytany && ru.typ ? 0.14 : 0.07, 0.12); k(S + 'Leg', 0.07); k(S + 'Foot', 0.07); k(S + 'ToeBase', 0.07); }
    }
    if (ru.krzeslo) for (const x of [-0.22, 0.22]) for (const z of { tyl: [-0.74], oparcie: [0.42, 0.84] }[ru.krzeslo] ?? [0.74]) { dodaj(x, 0, z, 0.02); dodaj(x, 0.9, z, 0.02); }
    let cx = 0, cy = 0, D = 6;
    for (let n = 0; n < 12; n++) { // wspólny środek i odległość, z perspektywą
      const gr = (j, c) => { let a = 1e9, b = -1e9; for (const p of pkt) { const s = D / (D - p[2]); a = Math.min(a, (p[j] - p[3] - c) * s); b = Math.max(b, (p[j] + p[3] - c) * s); } return [a, b]; };
      const [x0, x1] = gr(0, cx), [y0, y1] = gr(1, cy);
      cx += (x0 + x1) / 2; cy += (y0 + y1) / 2;
      D = Math.max((y1 - y0) / 2, (x1 - x0) / 2 / prop, 0.62) / POLE * 1.03;
    }
    const wynik = { cel: o.pr.clone().multiplyScalar(cx).addScaledVector(o.g, cy), D };
    kadry.set(klucz, wynik);
    return wynik;
  }

  let ostatni;
  /** Rysuje ruch na podanym płótnie 2D. co: { animacja, typ, chwytany, lustro, niebieskie, glowne, pomocnicze } */
  return function rysuj(plotno, co, t, skokowo = false) {
    const W = plotno.width, Hh = plotno.height;
    if (!W || !Hh) return;
    const ru = ruch(co.animacja, co.typ);
    if (ostatni !== co) {
      ostatni = co;
      postac.zaznacz(co.glowne, co.pomocnicze, ru.strona); postac.tlo(co.niebieskie); rekw.wybierz(ru);
      swiat.scale.x = co.lustro ? -1 : 1;
    }
    const wym = r.getSize(new THREE.Vector2());
    if (wym.x !== W || wym.y !== Hh) { r.setSize(W, Hh, false); kam.aspect = W / Hh; kam.updateProjectionMatrix(); }
    const p = poza(ru, t, skokowo), M = szk.licz(p);
    postac.ustaw(M); rekw.ustaw(ru, p, M);
    const z = co.lustro ? -1 : 1, { cel, D } = kadr(ru, W / Hh), kat = (ru.kam[0] + (co.obrot ?? 0)) * RAD * z, c = cel.clone(); c.x *= z;
    kam.position.copy(osie(kat, ru.kam[1] * RAD).d).multiplyScalar(D).add(c); kam.lookAt(c);
    // światło idzie za kamerą: mięśnie są czytelne z każdej strony
    slonce.position.set(Math.sin(kat - 0.75 * z) * 2.4, 4.8, Math.cos(kat - 0.75 * z) * 2.4).add(c); slonce.target.position.copy(c);
    kontra.position.set(Math.sin(kat + 2.3 * z) * 3, 2, Math.cos(kat + 2.3 * z) * 3).add(c); kontra.target.position.copy(c);
    r.render(sc, kam);
    const k = plotno.getContext('2d');
    k.clearRect(0, 0, W, Hh); k.drawImage(canvas, 0, 0);
  };
}
