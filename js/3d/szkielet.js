// Solver pozy: z opisu kontaktów (gdzie stopa, gdzie dłoń, jak ustawiona miednica) liczy obrót każdej kości.
// Układ: x w lewo postaci, y w górę od podłogi, z w przód; metry i stopnie. Opis pozy: ruchy.js.
// Dwuczłonowe IK i rozkład skrętu na kości pomocnicze: według Fitnit Anatomy (pipeline/clips.py, animate.py), licencja MIT.
import * as THREE from './three.module.min.js';

const M4 = THREE.Matrix4, RAD = Math.PI / 180, PI2 = Math.PI * 2;
const V = (x, y, z) => (Array.isArray(x) ? new THREE.Vector3(...x) : new THREE.Vector3(x, y, z));
const Rx = (a) => new M4().makeRotationX(a), Ry = (a) => new M4().makeRotationY(a), Rz = (a) => new M4().makeRotationZ(a);
const T = (v) => new M4().makeTranslation(v.x, v.y, v.z);
const mul = (...m) => m.reduce((a, b) => a.clone().multiply(b));
const obrot = (m) => new M4().extractRotation(m);
const poz = (m) => new THREE.Vector3().setFromMatrixPosition(m);
const kwat = (m) => new THREE.Quaternion().setFromRotationMatrix(obrot(m));
const mod = (a, n) => ((a % n) + n) % n;
/** [pochylenie w przód, przechył na lewy bok, skręt w lewo] w stopniach */
const Q = ([p, b, s]) => mul(Ry(s * RAD), Rz(-b * RAD), Rx(p * RAD));
const razy = (v, u) => v.map((x) => x * u);

function rama(p, y, x0) {
  y = y.clone().normalize();
  const z = x0.clone().cross(y).normalize();
  return new M4().makeBasis(y.clone().cross(z), y, z).setPosition(p);
}
function ramaDloni(palce, grzbiet) {
  const y = palce.clone().normalize(), z = grzbiet.clone();
  z.addScaledVector(y, -z.dot(y));
  if (z.length() < 1e-3) z.set(0, 0, 1).addScaledVector(y, -y.z);
  z.normalize();
  return new M4().makeBasis(y.clone().cross(z), y, z);
}
function ik(p0, cel, biegun, l1, l2) {
  const a = cel.clone().sub(p0);
  const d = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min(a.length(), (l1 + l2) * 0.999));
  a.normalize();
  const k = biegun.clone().addScaledVector(a, -biegun.dot(a)).normalize();
  const h = a.clone().cross(k).normalize();
  const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), s = Math.sqrt(Math.max(0, 1 - c * c));
  return { staw: p0.clone().addScaledVector(a, l1 * c).addScaledVector(k, l1 * s), koniec: p0.clone().addScaledVector(a, d), h };
}

/** Środek uchwytu w układzie dłoni. */
export const UCHWYT = (z) => V(-0.004 * z, 0.088, -0.034);

export class Szkielet {
  /** opis: [{ n: nazwa, r: rodzic, m: macierz spoczynkowa }], rodzic zawsze przed dzieckiem */
  constructor(opis) {
    this.B = {}; this.P = {}; this.rodzic = {}; this.kolej = opis.map((k) => k.n);
    for (const { n, m } of opis) this.B[n] = new M4().fromArray(m);
    for (const { n, r } of opis) if (this.B[r]) { this.rodzic[n] = r; this.P[n] = this.B[r].clone().invert().multiply(this.B[n]); }
    const od = (a, b) => poz(this.B[a]).distanceTo(poz(this.B[b]));
    this.udo = od('LeftUpLeg', 'LeftLeg'); this.lydka = od('LeftLeg', 'LeftFoot');
    this.ramie = od('LeftArm', 'LeftForeArm'); this.przedramie = od('LeftForeArm', 'LeftHand');
    this.skret0 = {};
    for (const S of ['Left', 'Right']) {
      const z = new THREE.Vector3().setFromMatrixColumn(this.B[S + 'ForeArm'].clone().invert().multiply(this.B[S + 'ForeArmRoll']), 2);
      this.skret0[S] = Math.atan2(z.x, z.z);
    }
  }

  /** Macierze wszystkich kości dla pozy po normalizuj() z ruchy.js. */
  licz(p) {
    const { B, P, rodzic } = this, M = {};
    const fk = (n, r) => {
      const baza = mul(M[rodzic[n]], P[n]), Br = obrot(B[n]);
      M[n] = r ? mul(baza, Br.clone().invert(), r, Br) : baza;
    };
    M.Hips = mul(T(V(p.b)), Q(p.br), obrot(B.Hips));
    fk('Spine', Q(razy(p.k, 0.3))); fk('Spine1', Q(razy(p.k, 0.35))); fk('Spine2', Q(razy(p.k, 0.35)));
    fk('Neck', Q(razy(p.g, 0.5))); fk('Head', Q(razy(p.g, 0.5)));
    const tulow = mul(M.Spine2, B.Spine2.clone().invert()); // punkt na stojącym ciele -> ten sam punkt na pochylonym
    M.tulow = tulow;
    M.miednica = mul(M.Hips, B.Hips.clone().invert());

    for (const [S, z, r, n] of [['Left', 1, p.rL, p.nL], ['Right', -1, p.rP, p.nP]]) {
      fk(S + 'Shoulder', mul(Ry(-z * r.bk[1] * RAD), Rz(z * r.bk[0] * RAD)));
      const p0 = poz(mul(M[S + 'Shoulder'], P[S + 'Arm']));
      const U = r.w === 'tulow' ? tulow : r.w === 'bark' ? T(p0) : new M4(), Ur = obrot(U);
      const baza = V(r.c);
      let gr = V(r.gr);
      if (r.pol) { const [a, b, d] = r.pol; baza.add(V(Math.sin(a * RAD) * Math.sin(b * RAD), -Math.cos(a * RAD), Math.sin(a * RAD) * Math.cos(b * RAD)).multiplyScalar(d)); }
      if (r.zg !== undefined) { // zgięcie łokcia o stały kąt, łokieć w miejscu
        const s = Math.sin(r.zg * RAD), c = Math.cos(r.zg * RAD);
        baza.add(V(0, -c, s).multiplyScalar(this.przedramie));
        if (r.grz) gr = V(0, -s, -c);
      }
      const cel0 = baza.applyMatrix4(U);
      gr.applyMatrix4(Ur);
      const lokiec = V(r.l).applyMatrix4(Ur), palce = V(r.p).applyMatrix4(Ur);
      let kier = cel0.clone().sub(p0).normalize(), w, H;
      for (let i = 0; i < 4; i++) {
        H = ramaDloni(kier.clone().multiplyScalar(1 - r.pw).addScaledVector(palce.clone().normalize(), r.pw), gr);
        const cel = cel0.clone().sub(UCHWYT(z).applyMatrix4(H).multiplyScalar(r.ch));
        w = ik(p0, cel, lokiec, this.ramie, this.przedramie);
        kier = w.koniec.clone().sub(w.staw).normalize();
        if (r.pw === 1) break;
      }
      const { staw, koniec, h } = w;
      M[S + 'Arm'] = rama(p0, staw.clone().sub(p0), h);
      const yf = koniec.clone().sub(staw).normalize();
      M[S + 'ForeArm'] = rama(staw, yf, h);
      const R0 = rama(poz(mul(M[S + 'ForeArm'], P[S + 'ForeArmRoll'])), yf, h);
      const q = kwat(mul(H, obrot(mul(R0, P[S + 'Hand'])).invert()));
      let fi = 2 * Math.atan2(V(q.x, q.y, q.z).dot(yf), q.w);
      fi = z * (mod(z * fi + 1.2, PI2) - 1.2);
      M[S + 'ForeArmRoll'] = mul(R0, Ry(fi));
      M[S + 'Hand'] = H.clone().setPosition(koniec);
      const df = fi - this.skret0[S];
      for (let k = 1; k < 6; k++) M[S + 'ForeArmRoll' + k] = mul(M[S + 'ForeArm'], P[S + 'ForeArmRoll' + k], Ry((df * k) / 6));
      const sk = this.skretRamienia(S, z, M);
      M[S + 'ArmRoll'] = mul(M[S + 'Arm'], Ry(-sk));
      for (let k = 1; k < 4; k++) M[S + 'ArmRoll' + k] = mul(M[S + 'Arm'], P[S + 'ArmRoll' + k], Ry(-sk * (1 - k / 4)));
      const g = r.z;
      for (const [b, a, f] of [['Fingers1', 66, 11], ['Fingers2', 86, 34], ['Fingers3', 49, 7]]) {
        M[S + b] = mul(M[rodzic[S + b]], P[S + b], Rx((-a * g + f * r.pl) * RAD));
      }
      fk(S + 'Thumb1', Q([0, z * 14 * g, -z * 43 * g])); fk(S + 'Thumb2', Q([0, 0, -z * 32 * g])); fk(S + 'Thumb3', Q([0, 0, -z * 32 * g]));

      const a0 = poz(mul(M.Hips, P[S + 'UpLeg']));
      const u = ik(a0, V(n.s), V(n.k), this.udo, this.lydka);
      M[S + 'UpLeg'] = rama(a0, u.staw.clone().sub(a0), u.h);
      M[S + 'Leg'] = rama(u.staw, u.koniec.clone().sub(u.staw), u.h);
      // stopa: kąt podany względem podłogi (sw = 0) albo naturalnie za łydką (sw = 1)
      const naZewn = Ry(z * n.ro * RAD), za = mul(M[S + 'Leg'], P[S + 'Foot']);
      const st = kwat(mul(naZewn, Rx(n.st * RAD), obrot(B[S + 'Foot']))).slerp(kwat(za), n.sw);
      M[S + 'Foot'] = new M4().makeRotationFromQuaternion(st).setPosition(poz(za));
      const pal = mul(M[S + 'Foot'], P[S + 'ToeBase']);
      const palSt = n.st <= 0 ? n.st : n.st <= 70 ? 0 : ((n.st - 70) * 180) / 110;
      const pq = kwat(mul(naZewn, Rx(palSt * RAD), obrot(B[S + 'ToeBase']))).slerp(kwat(pal), n.sw);
      M[S + 'ToeBase'] = new M4().makeRotationFromQuaternion(pq).setPosition(poz(pal));
    }
    return M;
  }

  skretRamienia(S, z, M) {
    const L = obrot(mul(M[S + 'Shoulder'], this.P[S + 'Arm']).invert().multiply(M[S + 'Arm']));
    const Y = V(0, 1, 0), r = V(z, 0, 0).applyMatrix4(obrot(this.B[S + 'Arm']).invert()), d = Y.clone().applyMatrix4(L);
    const F = new THREE.Quaternion().setFromUnitVectors(r, d).multiply(new THREE.Quaternion().setFromUnitVectors(Y, r));
    const q = F.invert().multiply(new THREE.Quaternion().setFromRotationMatrix(L));
    return mod(2 * Math.atan2(q.y, q.w) + Math.PI, PI2) - Math.PI;
  }
}
