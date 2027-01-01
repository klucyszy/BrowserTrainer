// Gładka postać: jedna siatka z wygładzonym ciałem. Pracujące mięśnie zapisuje w atrybucie wierzchołków.
import * as THREE from './three.module.min.js';

/** Rozpakowuje cialo.bin: gzip z nagłówkiem JSON i tablicami; plik robi narzedzia/cialo.py. */
export async function rozpakuj(bufor) {
  const b = new Uint8Array(bufor);
  // hosting mógł sam rozpakować gzip
  const buf = b[0] === 0x1f && b[1] === 0x8b ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : bufor;
  const n = new DataView(buf).getUint32(0, true), opis = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  return { opis, czesc: (x, T) => new T(buf, 4 + n + opis.czesci[x][0], opis.czesci[x][1]) };
}

/** Mięśnie na środku ciała pracują całe, także w ćwiczeniu na jedną stronę. */
const SRODKOWE = new Set(['Abs', 'Lower Back', 'Neck']);
const SERCE = [0.018, 1.285, 0.2], PROMIEN_SERCA = 0.062;
const CIALO = '#bcb9b4', CIALO_NA_NIEBIESKIM = '#f4f5f6';

export function zrobPostac({ opis, czesc }) {
  const poz = czesc('pozycje', Uint16Array), ile = poz.length / 3, P = new Float32Array(poz.length);
  for (let i = 0; i < P.length; i++) P[i] = opis.min[i % 3] + (poz[i] / 65535) * (opis.max[i % 3] - opis.min[i % 3]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setIndex(new THREE.BufferAttribute(czesc('indeksy', Uint32Array), 1));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(czesc('kosci', Uint8Array), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(czesc('wagi', Uint8Array), 4, true));
  g.computeVertexNormals();
  const rola = new THREE.BufferAttribute(new Uint8Array(ile * 4), 4, true);
  g.setAttribute('rola', rola);

  const korzen = new THREE.Group(), kosci = [], odwrotne = [];
  for (const { n, m } of opis.kosci) { // kości leżą płasko: solver podaje gotowe macierze
    const k = new THREE.Bone();
    k.name = n; k.matrixAutoUpdate = false; k.matrix.fromArray(m);
    kosci.push(k); odwrotne.push(k.matrix.clone().invert()); korzen.add(k);
  }

  const mat = new THREE.MeshStandardMaterial({ color: CIALO, roughness: 0.62 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 rola;\nvarying vec4 vRola;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRola = rola;\ntransformed += normalize(objectNormal) * (rola.x * 0.005 + rola.y * 0.002);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vRola;')
      .replace('#include <color_fragment>', `
  vec3 n0 = normalize(vNormal), dx = dFdx(n0), dy = dFdy(n0);
  float krzyw = (cross(n0 - dx, n0 + dx).y - cross(n0 - dy, n0 + dy).x) * 4.0 / max(length(vViewPosition), 0.2);
  float gl = max(smoothstep(0.42, 0.58, vRola.x), smoothstep(0.35, 0.65, vRola.w)), pom = smoothstep(0.42, 0.58, vRola.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.2, 0.15), pom * 0.66);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.015, 0.008), gl);
  diffuseColor.rgb *= 1.0 + clamp(krzyw * 0.035, -0.45, 0.12);
  diffuseColor.rgb *= 1.0 - 0.28 * vRola.z;`);
  };
  const siatka = new THREE.SkinnedMesh(g, mat);
  siatka.castShadow = siatka.receiveShadow = true; siatka.frustumCulled = false;
  korzen.add(siatka); siatka.bind(new THREE.Skeleton(kosci, odwrotne), new THREE.Matrix4());

  const mies = czesc('mies', Uint8Array), udzial = czesc('udzial', Uint8Array);
  return {
    korzen,
    ustaw(M) { for (const k of kosci) { k.matrix.copy(M[k.name]); k.matrixWorldNeedsUpdate = true; } },
    tlo(niebieskie) { mat.color.set(niebieskie ? CIALO_NA_NIEBIESKIM : CIALO); },
    /** glowne i pomocnicze: nazwy mięśni z danych ćwiczeń; strona: 'L' albo 'P', gdy pracuje tylko jedna. */
    zaznacz(glowne, pomocnicze, strona) {
      const r = opis.etykiety.map((e) => {
        const [m, s] = e.split('|');
        if (!m || (strona && !SRODKOWE.has(m) && s !== { L: 'left', P: 'right' }[strona])) return 0;
        return glowne.has(m) ? 1 : pomocnicze.has(m) ? 2 : 0;
      });
      const serce = glowne.has('Cardio');
      for (let v = 0; v < ile; v++) {
        const a = mies[2 * v], b = mies[2 * v + 1], w = udzial[v];
        const ma = (x) => (r[a] === x ? w : 0) + (r[b] === x ? 255 - w : 0);
        rola.array[4 * v] = ma(1); rola.array[4 * v + 1] = ma(2);
        rola.array[4 * v + 2] = a && b ? Math.min(255, 2 * (255 - w)) : 0; // cienka kreska na styku dwóch mięśni
        const d = serce ? Math.hypot(P[3 * v] - SERCE[0], P[3 * v + 1] - SERCE[1], (P[3 * v + 2] - SERCE[2]) / 2) / PROMIEN_SERCA : 9;
        rola.array[4 * v + 3] = Math.max(0, Math.min(255, 255 * (3 - 2.5 * d)));
      }
      rola.needsUpdate = true;
    },
  };
}
