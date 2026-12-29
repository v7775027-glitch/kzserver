// Частицы, взрывы, плазменные выстрелы и финальная киношная обработка кадра.
import * as THREE from 'three';
import { softTexture } from './sky.js';

export class Particles {
  constructor(scene, max, puff, maxPx = 300) {
    this.max = max; this.n = 0; this.head = 0; const f = (k) => new Float32Array(max * k);
    this.p = f(3); this.v = f(3); this.c = f(4); this.s = f(2); this.life = f(1); this.dur = f(1).fill(1); this.grow = f(1); this.base = f(3); this.drag = f(1); this.size = f(1);
    const g = this.g = new THREE.BufferGeometry(); const A = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage));
    A('position', this.p, 3); A('c', this.c, 4); A('s', this.s, 2);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: softTexture(128, puff) }, h: { value: 500 } },
      vertexShader: `attribute vec4 c;attribute vec2 s;uniform float h;varying vec4 k;varying float r;void main(){k=c;r=s.y;vec4 q=modelViewMatrix*vec4(position,1.);k.a*=mix(.025,1.,smoothstep(10.,80.,-q.z));gl_Position=projectionMatrix*q;gl_PointSize=c.a>0.?min(s.x*h/max(-q.z,1.),${maxPx}.):0.;}`,
      fragmentShader: `uniform sampler2D map;varying vec4 k;varying float r;void main(){vec2 u=gl_PointCoord-.5;float a=cos(r),b=sin(r);u=mat2(a,-b,b,a)*u+.5;gl_FragColor=vec4(k.rgb*k.a*texture2D(map,u).a,1.);}` });
    const o = new THREE.Points(g, this.m); o.frustumCulled = false; scene.add(o);
  }
  emit(x, y, z, vx, vy, vz, r, g, b, size, life, grow = 0, drag = 1) {
    const i = this.head; this.head = (i + 1) % this.max;
    this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.base.set([r, g, b], i * 3);
    this.life[i] = this.dur[i] = life; this.size[i] = size; this.grow[i] = grow; this.drag[i] = drag; this.s[i * 2 + 1] = Math.random() * 6.28;
  }
  update(dt, flow) {
    const { p, v, c, s, life, dur, base, size, grow, drag } = this;
    for (let i = 0; i < this.max; i++) { if (life[i] <= 0) { c[i * 4 + 3] = 0; continue; }
      life[i] -= dt; const k = Math.max(0, life[i] / dur[i]), d = Math.exp(-drag[i] * dt), j = i * 3;
      v[j] *= d; v[j + 1] *= d; v[j + 2] *= d; p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt + flow;
      c[i * 4] = base[j]; c[i * 4 + 1] = base[j + 1] * (0.25 + 0.75 * k); c[i * 4 + 2] = base[j + 2] * k * k; c[i * 4 + 3] = k * k; s[i * 2] = size[i] * (1 + grow[i] * (1 - k)); }
    for (const a of Object.values(this.g.attributes)) a.needsUpdate = true;
  }
}

export class Waves { // ударные волны
  constructor(scene, n = 6) {
    this.items = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: new THREE.Color() } },
      vertexShader: `varying vec2 u;varying float q;void main(){u=position.xy;q=smoothstep(8.,60.,-(modelViewMatrix*vec4(0.,0.,0.,1.)).z)*.92+.08;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 u;varying float q;uniform float k;uniform vec3 c;void main(){float r=length(u);float w=(r-.86)*(9.+k*20.);float e=exp(-min(w*w,60.))+(1.-smoothstep(.2,.9,r))*.10*(1.-k);gl_FragColor=vec4(c*q*e*pow(max(1.-k,0.),1.6)*step(r,1.),1.);}` }));
    m.visible = false; m.t = 1; scene.add(m); return m; }); this.i = 0;
  }
  spawn(pos, size, dur, color, k) { const m = this.items[this.i++ % this.items.length]; m.position.copy(pos); m.t = 0; m.dur = dur; m.sz = size; m.visible = true; m.material.uniforms.c.value.set(color).multiplyScalar(k); m.rotation.set((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9, 0); }
  update(dt, flow) { for (const m of this.items) if (m.visible) { m.t += dt / m.dur; m.position.z += flow; if (m.t >= 1) { m.visible = false; continue; } m.scale.setScalar(m.sz * (1 - Math.pow(1 - m.t, 3))); m.material.uniforms.k.value = m.t; } }
}

export class Bolts {
  constructor(scene, max = 90) {
    this.max = max; this.list = []; const core = new THREE.CapsuleGeometry(0.085, 4.2, 3, 8).rotateX(Math.PI / 2), halo = new THREE.CapsuleGeometry(0.25, 5, 3, 8).rotateX(Math.PI / 2);
    const mk = (g, c, k, o) => { const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), max); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
    this.meshes = [mk(core, 0xbdf4ff, 7, 1), mk(halo, 0x1a8cff, 3.4, 0.45)]; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.F = new THREE.Vector3(0, 0, 1); this.one = new THREE.Vector3(1, 1, 1);
  }
  fire(pos, dir, speed) { if (this.list.length < this.max) this.list.push({ pos: pos.clone(), dir: dir.clone(), v: speed, life: 0.85, pz: pos.z }); }
  update(dt) {
    this.list = this.list.filter((b) => (b.life -= dt) > 0); let i = 0;
    for (const b of this.list) { b.pz = b.pos.z; b.pos.addScaledVector(b.dir, b.v * dt); this.M.compose(b.pos, this.Q.setFromUnitVectors(this.F, b.dir), this.one); for (const m of this.meshes) m.setMatrixAt(i, this.M); i++; }
    for (const m of this.meshes) { m.count = i; m.visible = i > 0; m.instanceMatrix.needsUpdate = true; }
  }
}

/** Лучи звезды сквозь дымку, радиальное размытие на форсаже, хроматика, цветокоррекция, виньетка, зерно. */
export const CinemaShader = (taps, blur) => ({
  uniforms: { tDiffuse: { value: null }, tRays: { value: null }, star: { value: new THREE.Vector2(0.5, 0.5) }, vis: { value: 0 }, rays: { value: 1 }, boost: { value: 0 }, hurt: { value: 0 }, time: { value: 0 }, flash: { value: 0 }, asp: { value: 1 } },
  vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse,tRays;uniform vec2 star;uniform float vis,boost,hurt,time,flash,asp;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec2 c=u-.5;float r2=dot(c*vec2(min(asp,1.4),1.),c);vec3 col;float j=h(gl_FragCoord.xy+fract(time)*61.);
      if(boost>.02||hurt>.02){float k=boost*.115*smoothstep(.015,.3,r2)+hurt*.012;col=vec3(0.);
        for(int i=0;i<${blur};i++){float s=(float(i)+j)/${blur}.*k;vec2 d=c*s;col.r+=texture2D(tDiffuse,u-d*1.12).r;col.g+=texture2D(tDiffuse,u-d).g;col.b+=texture2D(tDiffuse,u-d*.86).b;}col/=${blur}.;}
      else col=texture2D(tDiffuse,u).rgb;
      if(vis>.01){vec2 d=(star-u)/${taps}.*.92,p=u+d*j;float w=1.,sum=0.;
        for(int i=0;i<${taps};i++){vec3 s=texture2D(tRays,clamp(p,.001,.999)).rgb;sum+=min(dot(s,vec3(.3,.5,.2)),2.5)*w;w*=${(taps > 16 ? 0.955 : 0.9).toFixed(3)};p+=d;}
        col+=vec3(1.,.66,.40)*sum/${taps}.*vis*1.5;}
      float l=dot(col,vec3(.2126,.7152,.0722));if(!(l>=0.&&l<1e4)){col=vec3(0.);l=0.;}   // защита от битых пикселей
      col=mix(vec3(l),col,1.12);
      col*=mix(vec3(.86,.98,1.12),vec3(1.07,1.,.92),smoothstep(.02,.65,l));   // холодные тени, тёплый свет
      col*=1.-smoothstep(.10,.62,r2)*.72;
      col=mix(col,vec3(.9,.045,.02),hurt*smoothstep(.08,.5,r2)*.55);
      col+=flash*vec3(1.,.75,.5);
      col*=1.+(j-.5)*.07;
      gl_FragColor=vec4(max(col,0.),1.);}`,
});
