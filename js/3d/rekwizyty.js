// Kettle, hantle, guma, krzesło, roller, piłka i klocek.
import * as THREE from './three.module.min.js';
import { UCHWYT } from './szkielet.js';

const V = (...x) => new THREE.Vector3(...x);
const zelazo = new THREE.MeshStandardMaterial({ color: '#3b3d40', roughness: 0.5, metalness: 0.1 });
const gumowy = new THREE.MeshStandardMaterial({ color: '#24272b', roughness: 0.7 });
const szary = new THREE.MeshStandardMaterial({ color: '#8d969f', roughness: 0.75 });
const cien = (g) => { g.traverse((o) => { o.castShadow = o.receiveShadow = true; }); return g; };
const bryla = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const grupa = (...m) => cien(new THREE.Group().add(...m));
const pudlo = (x, y, z) => new THREE.BoxGeometry(x, y, z);

function kettle() { // początek układu = środek uchwytu
  const r = 0.086, prof = [];
  for (let i = 0; i <= 32; i++) { const a = -Math.PI / 2 + 0.55 + ((Math.PI - 0.55) * i) / 32; prof.push(new THREE.Vector2(Math.max(0, r * Math.cos(a)), r * Math.sin(a))); }
  prof.unshift(new THREE.Vector2(0, prof[0].y));
  const luk = [[-0.05, -0.085], [-0.066, -0.05], [-0.062, -0.014], [-0.036, 0], [0, 0.001], [0.036, 0], [0.062, -0.014], [0.066, -0.05], [0.05, -0.085]];
  return grupa(bryla(new THREE.LatheGeometry(prof, 36), zelazo, 0, -0.142),
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(luk.map(([x, y]) => V(x, y, 0))), 40, 0.0145, 12), zelazo));
}
function hantel() { // oś wzdłuż x
  const obroc = (g) => g.rotateZ(Math.PI / 2), talerz = () => obroc(new THREE.CylinderGeometry(0.052, 0.052, 0.062, 6));
  return grupa(bryla(obroc(new THREE.CylinderGeometry(0.014, 0.014, 0.15, 12)), zelazo), bryla(talerz(), zelazo, -0.088), bryla(talerz(), zelazo, 0.088));
}
const krzeslo = () => grupa(bryla(pudlo(0.44, 0.03, 0.42), szary, 0, 0.435, 0.53), bryla(pudlo(0.44, 0.24, 0.025), szary, 0, 0.78, 0.735),
  ...[-0.2, 0.2].flatMap((x) => [bryla(pudlo(0.03, 0.42, 0.03), szary, x, 0.21, 0.34), bryla(pudlo(0.03, 0.88, 0.03), szary, x, 0.44, 0.725)]));
const PRZEDMIOTY = {
  roller: () => grupa(bryla(new THREE.CylinderGeometry(0.07, 0.07, 0.36, 40).rotateZ(Math.PI / 2), szary)),
  pilka: () => grupa(bryla(new THREE.SphereGeometry(0.035, 28, 20), szary)),
  klocek: () => grupa(bryla(pudlo(0.23, 0.15, 0.1), szary)),
  klocekPlasko: () => grupa(bryla(pudlo(0.23, 0.075, 0.15), szary)),
};

const ODC = 40, OBW = 8;
/** Gumy jako rurki, których kształt liczy się co klatkę. */
function linka() {
  const geo = (pkt, zamk) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pkt, zamk, 'centripetal'), ODC, 0.0085, OBW, zamk);
  const m = new THREE.Mesh(geo([V(0, 0, 0), V(0, 1, 0)], false), gumowy);
  m.castShadow = true; m.frustumCulled = false;
  return { m, ustaw(pkt, zamk = false) { m.geometry.dispose(); m.geometry = geo(pkt, zamk); } };
}

export function zrobRekwizyty() {
  const korzen = new THREE.Group(), K = kettle(), H = [hantel(), hantel()], G = [linka(), linka()], krz = krzeslo(), rzeczy = {};
  korzen.add(K, ...H, ...G.map((g) => g.m), krz);
  const srodek = (M, S) => UCHWYT(S === 'Left' ? 1 : -1).applyMatrix4(M[S + 'Hand']);
  const punkt = (M, n, x, y, z) => V(x, y, z).applyMatrix4(M[n]);
  const q = new THREE.Quaternion(), bok = ['Left', 'Right'], znak = { Left: 1, Right: -1 };

  function guma(ruch, M) {
    const [L, P] = bok.map((S) => srodek(M, S));
    const jedna = (pkt, zamk) => { G[0].ustaw(pkt, zamk); G[1].m.visible = false; };
    if (ruch.guma === 'dlonie') return jedna([L, P]);
    if (ruch.guma === 'kark') { // za głową, gdy dłonie zejdą poniżej jej czubka
      const s = L.clone().add(P).multiplyScalar(0.5), nizej = THREE.MathUtils.smoothstep(1.86 - s.y, 0, 0.14);
      const tyl = (x) => V(x, s.y, THREE.MathUtils.lerp(s.z, Math.min(s.z, -0.13), nizej));
      return jedna([L, tyl(0.07), tyl(-0.07), P]);
    }
    if (ruch.guma === 'plecy') {
      const t = (x, y, z) => punkt(M, 'tulow', x, y, z);
      return jedna([L.setY(0.012), t(0.205, 1.27, 0.05), t(0.15, 1.27, -0.035), t(0, 1.27, -0.035), t(-0.15, 1.27, -0.035), t(-0.205, 1.27, 0.05), P.setY(0.012)]);
    }
    if (ruch.guma === 'biodra') {
      const t = (x, y, z) => punkt(M, 'miednica', x, y, z);
      return jedna([L.setY(0.02), t(0.185, 0.945, 0.1), t(0.11, 0.945, 0.195), t(0, 0.945, 0.2), t(-0.11, 0.945, 0.195), t(-0.185, 0.945, 0.1), P.setY(0.02)]);
    }
    if (ruch.guma === 'kolana') {
      const [a, b] = bok.map((S) => punkt(M, S + 'UpLeg', 0, 0.33, 0)), r = 0.078;
      return jedna([a.clone().add(V(0, 0, r)), a.clone().add(V(r, 0, 0)), a.clone().add(V(0, 0, -r)), b.clone().add(V(0, 0, -r)), b.clone().add(V(-r, 0, 0)), b.clone().add(V(0, 0, r))], true);
    }
    if (ruch.chwyt === 'prawa') { const e = M.LeftFoot.elements; return jedna([V(e[12], 0.008, e[14] + 0.08), P]); } // od przedniej stopy
    bok.forEach((S, i) => { // od stóp do dłoni
      const d = i ? P : L, st = M[S + 'Foot'].elements, x = st[12], z = st[14];
      if (ruch.guma === 'zaplecy') G[i].ustaw([V(x, 0.012, z - 0.05), V(x * 0.9, 0.8, -0.2), V(x * 0.5, 1.3, Math.min(-0.19, d.z)), d]);
      else G[i].ustaw([V(x, 0.008, z + 0.08), V(x + znak[S] * 0.05, 0.02, z + 0.08), d]);
      G[i].m.visible = true;
    });
  }

  return {
    korzen,
    wybierz(ruch) {
      const ma = ruch.chwytany ? ruch.typ : null;
      K.visible = ma === 'kettle';
      H[0].visible = ma === 'hantle' && ruch.chwyt !== 'prawa'; H[1].visible = ma === 'hantle' && ruch.chwyt !== 'jeden';
      for (const g of G) g.m.visible = ruch.typ === 'guma' && (ruch.chwytany || !!ruch.guma);
      krz.visible = !!ruch.krzeslo;
      krz.rotation.y = ruch.krzeslo === true ? 0 : Math.PI; krz.position.z = ruch.krzeslo === 'oparcie' ? 1.16 : 0;
      for (const r of Object.values(rzeczy)) r.visible = false;
      if (ruch.przedmiot) { const r = (rzeczy[ruch.przedmiot] ??= PRZEDMIOTY[ruch.przedmiot]()); r.visible = true; korzen.add(r); }
    },
    ustaw(ruch, p, M) {
      if (K.visible) {
        const a = srodek(M, 'Left'), b = srodek(M, 'Right');
        if (ruch.chwyt === 'prawa' || a.distanceTo(b) > 0.3) { K.position.copy(b); K.rotation.set(0, Math.PI / 2, 0); }
        else {
          K.position.copy(a).add(b).multiplyScalar(0.5); K.quaternion.identity();
          if (ruch.kettle === 'tulow') { K.quaternion.setFromRotationMatrix(M.tulow); K.position.add(V(0, 0.052, 0).applyQuaternion(K.quaternion)); }
          if (ruch.kettle === 'ramie') K.quaternion.setFromUnitVectors(V(0, -1, 0), K.position.clone().sub(V().setFromMatrixPosition(M.LeftArm).add(V().setFromMatrixPosition(M.RightArm)).multiplyScalar(0.5)).normalize());
        }
      }
      if (ruch.typ === 'hantle') bok.forEach((S, i) => {
        H[i].position.copy(srodek(M, S)); H[i].quaternion.copy(q.setFromRotationMatrix(M[S + 'Hand']));
      });
      if (H[0].visible && ruch.chwyt === 'jeden') { // jeden hantel w obu dłoniach, zwisa pionowo
        H[0].position.copy(srodek(M, 'Left')).add(srodek(M, 'Right')).multiplyScalar(0.5);
        const os = V().setFromMatrixPosition(M.LeftHand).sub(V().setFromMatrixPosition(M.LeftForeArm)).setX(0).normalize();
        H[0].quaternion.setFromUnitVectors(V(1, 0, 0), os); H[0].position.addScaledVector(os, 0.02);
      }
      if (G[0].m.visible) guma(ruch, M);
      if (ruch.przedmiot) rzeczy[ruch.przedmiot].position.set(...p.pr);
    },
  };
}
