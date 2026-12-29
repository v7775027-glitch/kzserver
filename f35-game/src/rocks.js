// Метеориты: модели со Sketchfab (SebastianSosnowski, CC BY 4.0) + процедурные кратеры, лавовые трещины, инстансинг и 2 уровня детализации.
import * as THREE from 'three';
import { STAR_DIR } from './sky.js';

const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Бесшовная карта поверхности: RG — уклон рельефа, B — альбедо, A — трещины. */
function surfaceMap(N = 512) {
  const R = rng(7), H = new Float32Array(N * N), C = new Float32Array(N * N), A = new Float32Array(N * N);
  const grids = [8, 16, 32, 64, 128].map((n) => ({ n, v: Float32Array.from({ length: n * n }, R) }));
  const fbm = (x, y) => { let s = 0, a = 0.5; for (const { n, v } of grids) {
    const px = x * n, py = y * n, i = px | 0, j = py | 0; let f = px - i, g = py - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
    const i1 = (i + 1) % n, j1 = (j + 1) % n;
    s += a * ((v[j * n + i] * (1 - f) + v[j * n + i1] * f) * (1 - g) + (v[j1 * n + i] * (1 - f) + v[j1 * n + i1] * f) * g); a *= 0.5; } return s; };
  const K = 5, cell = Array.from({ length: K * K }, () => [R(), R()]);
  const craters = Array.from({ length: 46 }, () => ({ x: R(), y: R(), r: 0.012 + Math.pow(R(), 3) * 0.085 }));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, n = fbm(u, v), n2 = fbm((u + 0.37) % 1, (v + 0.61) % 1);
    // Трещины — границы ячеек Вороного с искажением шумом
    const wx = u * K + (n - 0.5) * 1.5, wy = v * K + (n2 - 0.5) * 1.5, ci = Math.floor(wx), cj = Math.floor(wy); let d1 = 9, d2 = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = cell[((cj + j + K * 2) % K) * K + ((ci + i + K * 2) % K)]; const d = Math.hypot(ci + i + p[0] - wx, cj + j + p[1] - wy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const e = d2 - d1, crack = Math.exp(-Math.pow(e / 0.055, 2)) * Math.min(1, Math.max(0, (n2 - 0.33) * 5));
    let h = n * 0.9;
    for (const c of craters) { let dx = Math.abs(u - c.x), dy = Math.abs(v - c.y); if (dx > 0.5) dx = 1 - dx; if (dy > 0.5) dy = 1 - dy; const q = Math.sqrt(dx * dx + dy * dy) / c.r; if (q < 1.6) h += c.r * 6.5 * (q < 1 ? q * q - 0.8 : 0.2 * Math.pow((1.6 - q) / 0.6, 2)); }
    const k = y * N + x; H[k] = h - crack * 0.22; C[k] = crack; A[k] = n * 0.6 + h * 0.4;
  }
  const D = new Uint8Array(N * N * 4), cl = (v) => Math.max(0, Math.min(255, v));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x;
    const gx = H[y * N + ((x + 1) % N)] - H[y * N + ((x + N - 1) % N)], gy = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x];
    D[k * 4] = cl(128 + gx * 900); D[k * 4 + 1] = cl(128 + gy * 900); D[k * 4 + 2] = cl(A[k] * 255); D[k * 4 + 3] = cl(C[k] * 255); }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/** Распаковывает сжатые координаты в обычные числа с плавающей точкой. */
function unpack(a) { const o = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) o[i * a.itemSize + k] = a.getComponent(i, k); return new THREE.BufferAttribute(o, a.itemSize); }

/** Вырезает кратеры и добавляет неровности прямо в геометрию. */
function carve(src, seed, k = 1) {
  const g = new THREE.BufferGeometry(); const s = src.attributes.position, n = s.count, p = new Float32Array(n * 3);
  const R = rng(seed), v = new THREE.Vector3(), d = new THREE.Vector3(), o = new THREE.Vector3();
  const cr = Array.from({ length: 11 }, () => ({ d: new THREE.Vector3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1).normalize(), r: 0.16 + Math.pow(R(), 2) * 0.42 }));
  const wave = Array.from({ length: 9 }, (_, i) => ({ k: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize().multiplyScalar(2.2 + i * 1.25), f: R() * 6.28, a: 0.075 / (1 + i * 0.55) }));
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(s, i); d.copy(v).normalize(); let h = 0;
    for (const w of wave) h += Math.sin(o.copy(d).dot(w.k) + w.f) * w.a * k;
    for (const c of cr) { const q = d.distanceTo(c.d) / c.r; if (q < 1.45) h += k * c.r * (q < 1 ? 0.42 * (q * q - 0.72) : 0.118 * Math.pow((1.45 - q) / 0.45, 2)); }
    v.multiplyScalar(1 + h).toArray(p, i * 3);
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(src.index.clone()); g.computeVertexNormals();
  if (src.attributes.uv) g.setAttribute('uv', src.attributes.uv.clone());
  // Сглаживаем нормали на швах развёртки, иначе швы видны на свету
  const N = g.attributes.normal, m = new Map(), key = (i) => `${s.getX(i).toFixed(3)},${s.getY(i).toFixed(3)},${s.getZ(i).toFixed(3)}`;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(N, i); const e = m.get(key(i)); if (e) e.add(v); else m.set(key(i), v.clone()); }
  for (let i = 0; i < n; i++) { v.copy(m.get(key(i))).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

export function rockMaterial(tex) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0.06, envMapIntensity: 0.55 });
  if (tex) { m.map = tex.map; m.normalMap = tex.normalMap; m.normalScale.setScalar(1.25); for (const t of [m.map, m.normalMap]) if (t) t.anisotropy = 4; }
  const u = m.userData.u = { tRock: { value: surfaceMap() }, uT: { value: 0 }, uStar: { value: new THREE.Vector3() } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 aFx;varying vec2 vFx;varying vec3 vO,vON;varying mat3 vRot;varying float vS;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vFx=aFx;vO=position;vON=normal;vS=length(instanceMatrix[0].xyz);vRot=normalMatrix*(mat3(instanceMatrix)/max(vS,1e-4));`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D tRock;uniform float uT;uniform vec3 uStar;varying vec2 vFx;varying vec3 vO,vON;varying mat3 vRot;varying float vS;
        vec4 rockS;vec3 rockG;
        void rock(){vec3 n=normalize(vON),w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;vec3 p=vO*(.16+.045*min(vS,9.))+vFx.y*vec3(.31,.57,.83);
          vec4 a=texture2D(tRock,p.yz),b=texture2D(tRock,p.zx),c=texture2D(tRock,p.xy);rockS=a*w.x+b*w.y+c*w.z;
          a.xy=a.xy*2.-1.;b.xy=b.xy*2.-1.;c.xy=c.xy*2.-1.;
          rockG=vec3(0.,a.x,a.y)*w.x+vec3(b.y,0.,b.x)*w.y+vec3(c.x,c.y,0.)*w.z;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        rock();
        vec3 tint=mix(vec3(.30,.235,.19),vec3(.20,.225,.26),fract(vFx.y*7.31));
        #ifdef USE_MAP
        diffuseColor.rgb*=(tint/.24)*(.5+rockS.b*1.0);          // текстура модели + процедурная вариация
        #else
        diffuseColor.rgb=tint*(.18+rockS.b*1.15);
        #endif
        diffuseColor.rgb*=1.-.75*rockS.a;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {vec3 n=normalize(vON);vec3 g=rockG-n*dot(rockG,n);
        #ifdef USE_NORMALMAP
        normal=normalize(normal-vRot*g*.7);
        #else
        normal=normalize(vRot*normalize(n-g*1.35));
        #endif
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {float pulse=.72+.28*sin(uT*2.6+vFx.y*40.+vO.x*3.);float heat=vFx.x;
         float width=mix(.62,.12,clamp(heat*.6,0.,1.));
         float k=smoothstep(width,1.,rockS.a);
         vec3 lava=mix(vec3(1.,.10,.012),vec3(1.,.55,.13),k*k);
         totalEmissiveRadiance+=lava*k*heat*pulse*7.5;
         totalEmissiveRadiance+=vec3(1.,.13,.02)*rockS.a*heat*.55;
         float hot=max(heat-1.25,0.);totalEmissiveRadiance+=vec3(1.,.38,.1)*hot*(.4+rockS.b)*1.6;}`)
      .replace('#include <fog_fragment>', `
        {float f=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
         float sc=pow(max(dot(normalize(-vViewPosition),uStar),0.),7.); // рассеяние света звезды в дымке
         gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+vec3(.17,.08,.07)*sc,f*.86);}`);
  };
  return m;
}

export class RockField {
  /** @param sources {hi:BufferGeometry[], lo:BufferGeometry[]} */
  constructor(scene, sources, max, camera) {
    this.camera = camera; this.max = max; this.material = rockMaterial(sources.tex); this.meshes = [];
    sources.hi.forEach((hi, i) => { const make = (g, cap) => {
      const geo = carve(g, 100 + i * 17, sources.tex ? 0.4 : 1), m = new THREE.InstancedMesh(geo, this.material, cap);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.fx = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aFx', m.fx); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
      this.meshes.push({ hi: make(hi, 24), lo: make(sources.lo[i], max) }); });
    this.kinds = this.meshes.length; this.list = [];
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.S = new THREE.Vector3();
  }
  static async sources(loader, url) {
    try {
      const g = await loader.loadAsync(url), hi = [], lo = []; let tex = null; g.scene.updateMatrixWorld(true);
      g.scene.traverse((o) => { if (!o.isMesh) return; tex = o.material.map ? o.material : null; const b = o.geometry; b.setAttribute('position', unpack(b.attributes.position)); if (b.attributes.uv) b.setAttribute('uv', unpack(b.attributes.uv)); b.applyMatrix4(o.matrixWorld); (/_hi/.test(o.name) ? hi : lo).push(b); });
      if (hi.length && hi.length === lo.length) return { hi, lo, tex };
    } catch (e) { console.warn('asteroids.glb недоступен, форма будет процедурной', e); }
    const ico = (d) => { const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position, m = new Map(), v = [], ix = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((x) => x.toFixed(4)).join(); if (!m.has(k)) { m.set(k, v.length / 3); v.push(p.getX(i), p.getY(i), p.getZ(i)); } ix.push(m.get(k)); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); o.setIndex(ix); return o; };
    return { hi: Array(5).fill(ico(12)), lo: Array(5).fill(ico(4)) };
  }
  add(o) {
    if (this.list.length >= this.max) return null;
    const r = Object.assign({ kind: (Math.random() * this.kinds) | 0, seed: Math.random(), axis: new THREE.Vector3().randomDirection(), ang: Math.random() * 6.28, spin: (Math.random() - 0.5) * 3, born: 0, heat: 0.35, flash: 0, pos: new THREE.Vector3(), vel: new THREE.Vector3(), r: 1, hp: 1, max: 1 }, o);
    this.list.push(r); return r;
  }
  sync(time) {
    const { M, Q, S } = this; for (const m of this.meshes) m.hi.count = m.lo.count = 0;
    const cp = this.camera.position;
    for (const a of this.list) {
      const m = this.meshes[a.kind], d = a.pos.distanceTo(cp);
      const t = a.r / d > 0.03 && m.hi.count < m.hi.instanceMatrix.count ? m.hi : m.lo;
      M.compose(a.pos, Q.setFromAxisAngle(a.axis, a.ang), S.setScalar(a.r * Math.min(1, a.born * 2.5)));
      const i = t.count++; M.toArray(t.instanceMatrix.array, i * 16); t.fx.array[i * 2] = a.heat + a.flash * 1.6; t.fx.array[i * 2 + 1] = a.seed;
    }
    for (const { hi, lo } of this.meshes) for (const m of [hi, lo]) if ((m.visible = m.count > 0)) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.count * 16); m.instanceMatrix.needsUpdate = true; m.fx.clearUpdateRanges(); m.fx.addUpdateRange(0, m.count * 2); m.fx.needsUpdate = true; }
    const u = this.material.userData.u; u.uT.value = time; u.uStar.value.copy(STAR_DIR).transformDirection(this.camera.matrixWorldInverse);
  }
}
