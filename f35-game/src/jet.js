// F-35: материалы, лаковый слой, контровой свет, форсаж, навигационные огни, шасси.
import * as THREE from 'three';
import { NOISE, softTexture } from './sky.js';

const toPhysical = (std) => { const m = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(m, std); m.defines = { STANDARD: '', PHYSICAL: '' }; return m; };

/** Обшивка: блеск на острых кромках, линии панелей с заклёпками, усиленный контровой свет. */
function skin(m, toJet, panels) {
  const u = { uJet: { value: toJet }, uRim: { value: 1 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    if (panels) {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uJet;varying vec3 vJ;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvJ=(uJet*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vJ;float gPanel;
        float ln(float x,float w){float d=abs(fract(x)-.5),f=fwidth(x);return (1.-smoothstep(w,w+f*1.2,.5-d))*(1.-smoothstep(.1,.6,f));}
        float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        {vec2 p=vec2(abs(vJ.x),vJ.z);p.y+=p.x*.62;               // стреловидность кромок
         vec2 c=p*vec2(.52,.36);c.y+=.5*floor(mod(c.x,2.));
         gPanel=max(ln(c.x,.011),ln(c.y,.008));
         vec2 e=abs(fract(c)-.5);vec2 q=c*vec2(9.,13.);         // ряды заклёпок вдоль стыков
         float near=max(smoothstep(.44,.455,e.x)*(1.-smoothstep(.465,.48,e.x)),smoothstep(.455,.465,e.y)*(1.-smoothstep(.475,.485,e.y)));
         float riv=near*(1.-smoothstep(.16,.3,length(fract(q)-.5)))*(1.-smoothstep(.15,.5,max(fwidth(q.x),fwidth(q.y))));
         float tone=hs(floor(c));
         diffuseColor.rgb*=(.90+.22*tone)*(1.-.5*gPanel)*(1.+riv*.7);}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor*(.78+.4*hs(floor(vec2(abs(vJ.x),vJ.z+abs(vJ.x)*.62)*vec2(.52,.36))+3.))+gPanel*.25,.05,1.);`);
    }
    s.fragmentShader = s.fragmentShader
      .replace('#include <lights_physical_fragment>', `
        float edge=smoothstep(.10,.75,length(fwidth(normalize(vNormal))));
        #include <lights_physical_fragment>
        material.specularF90=mix(.08,1.,edge);
        material.clearcoat=mix(material.clearcoat*.45,1.,edge);
        material.clearcoatRoughness=mix(material.clearcoatRoughness,.06,edge);
        material.roughness=mix(material.roughness,material.roughness*.5,edge);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {vec3 V=normalize(vViewPosition);float f=pow(1.-clamp(abs(dot(normal,V)),0.,1.),6.);
         totalEmissiveRadiance+=f*(vec3(1.,.50,.22)*max(normal.x*.8+normal.y*.55,0.)+vec3(.10,.42,1.)*max(-normal.x*.9+normal.y*.2,0.))*.55;}`);
  };
  m.customProgramCacheKey = () => 'skin' + panels;
  return m;
}

const plumeMaterial = (core) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { t: { value: 0 }, p: { value: 0 } },
  vertexShader: `varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}`,
  fragmentShader: `varying vec2 u;varying vec3 n,v;uniform float t,p;${NOISE.replace('i<6', 'i<3')}
    void main(){float y=clamp(1.-u.y,0.,1.);float a=u.x*6.2831;
      float f=fbm(vec3(cos(a)*1.6,sin(a)*1.6,y*4.-t*16.));
      float face=pow(clamp(abs(dot(n,v)),0.,1.),${core ? '1.2' : '1.7'});
      float fade=pow(1.-y,${core ? '1.5' : '2.1'})*smoothstep(0.,.03,y);
      float dia=${core ? '.45+.95*pow(max(.5+.5*cos(y*(24.-p*5.)),0.),4.)*(1.-y)' : '.35+f*1.3'};   // диски Маха
      vec3 c=${core ? 'mix(vec3(1.,.62,.32),vec3(.62,.8,1.),p)' : 'mix(vec3(1.,.27,.06),vec3(.30,.38,1.),p*(1.-smoothstep(.0,.75,y)))'};
      gl_FragColor=vec4(c*face*fade*dia*(${core ? '2.2+p*4.' : '1.+p*1.6'}),1.);}`,
});

export class Jet {
  constructor(gltf) {
    this.root = new THREE.Group();            // позиция и крен
    this.body = new THREE.Group();            // координаты модели: нос по -Z, крылья по X
    this.root.add(this.body); this.body.scale.setScalar(0.32);
    const model = gltf.scene; model.rotation.y = Math.PI; model.position.y = -2.4; this.body.add(model);
    this.root.updateMatrixWorld(true);
    const inv = this.body.matrixWorld.clone().invert(), cache = new Map();
    this.gear = []; let tipL = new THREE.Vector3(-1, 0, 0), tipR = new THREE.Vector3(1, 0, 0);
    model.traverse((o) => {
      if (!o.isMesh) return; o.frustumCulled = false;
      const name = o.material.name, air = name === 'mat_4' && !o.isSkinnedMesh, toJet = inv.clone().multiply(o.matrixWorld);
      const key = name + air;
      if (!cache.has(key)) {
        let m = o.material;
        if (/^mat_(4|5)$/.test(name)) {
          m = skin(toPhysical(m), toJet, air);
          Object.assign(m, { clearcoat: 0.22, clearcoatRoughness: 0.36, envMapIntensity: 1.9, metalness: 0.7, roughness: 1 });
          m.normalScale?.setScalar(1.3); m.color.setRGB(0.37, 0.42, 0.49);
        } else if (name === 'mat_15') {        // фонарь кабины с золотистым напылением
          m = toPhysical(m); Object.assign(m, { metalnessMap: null, roughnessMap: null, metalness: 0.55, roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.6, iridescence: 0.55, iridescenceIOR: 1.7, depthWrite: false });
          m.color.set(0xe0a24e); m.specularIntensity = 1;
        } else if (name === 'mat_8') {         // строевые огни на борту
          m.emissive = new THREE.Color(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 2.6;
        } else m.envMapIntensity = 1.1;
        if (m.map) m.map.anisotropy = 8;
        cache.set(key, m);
      }
      o.material = cache.get(key);
      if (name === 'mat_9' || name === 'mat_9.001') this.gear.push(o);
      if (air) { // реальные законцовки крыла ищем по вершинам
        const p = o.geometry.attributes.position, v = new THREE.Vector3();
        for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i).applyMatrix4(toJet); if (v.x < tipL.x) tipL.copy(v); if (v.x > tipR.x) tipR.copy(v); }
      }
    });
    // Шасси: в анимации 0 с — убрано, конец — выпущено
    this.mixer = new THREE.AnimationMixer(model); this.gearT = 0;
    if (gltf.animations[0]) { this.clip = gltf.animations[0]; const a = this.mixer.clipAction(this.clip); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.play(); }
    this.setGear(1);

    this.glowTex = softTexture(128);
    const glow = (color, k, size, pos) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: new THREE.Color(color).multiplyScalar(k), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); s.position.copy(pos); s.userData.size = size; this.body.add(s); return s; };
    this.nav = [glow(0xff1420, 6, 0.85, tipL), glow(0x18ff5a, 3.6, 0.85, tipR)];
    this.strobe = [glow(0xffffff, 8, 1.3, tipL.clone().add(new THREE.Vector3(0.1, 0.05, 0.9))), glow(0xffffff, 8, 1.3, tipR.clone().add(new THREE.Vector3(-0.1, 0.05, 0.9)))];

    // Реактивная струя
    const nozzle = new THREE.Vector3(0, -0.42, 11.3); this.plumes = [];
    for (const [r0, r1, len, core] of [[0.98, 0.22, 11, 0], [0.66, 0.05, 9, 1]]) {
      const g = new THREE.CylinderGeometry(r0, r1, 1, 28, 24, true); g.rotateX(-Math.PI / 2); g.translate(0, 0, 0.5);
      const m = new THREE.Mesh(g, plumeMaterial(core)); m.position.copy(nozzle); m.userData.len = len; m.frustumCulled = false; this.body.add(m); this.plumes.push(m);
    }
    this.burn = glow(0xff7a2e, 3, 4, nozzle.clone().add(new THREE.Vector3(0, 0, 0.7)));
    const disk = new THREE.Mesh(new THREE.CircleGeometry(0.93, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: true, fog: false })); disk.position.copy(nozzle).z -= 1.2; this.disk = disk; this.body.add(disk);
    this.light = new THREE.PointLight(0xff8040, 3, 26, 1.6); this.light.position.set(0, 0.9, 4.6); this.root.add(this.light);
    this.muzzle = [glow(0x66e0ff, 9, 2.4, new THREE.Vector3(-3.4, -0.6, -4.2)), glow(0x66e0ff, 9, 2.4, new THREE.Vector3(3.4, -0.6, -4.2))];
    this.flash = 0; this.power = 0;
  }
  setGear(v) { this.gearT = v; if (this.clip) this.mixer.setTime(Math.min(v, 0.999) * this.clip.duration); for (const g of this.gear) g.visible = v > 0.02; }
  update(dt, time, boost) {
    this.power += (boost - this.power) * Math.min(1, dt * 7); const p = this.power, fl = 0.93 + Math.random() * 0.14;
    for (const m of this.plumes) { m.material.uniforms.t.value = time; m.material.uniforms.p.value = p; m.scale.set(1 + p * 0.12, 1 + p * 0.12, m.userData.len * (0.5 + p * 1.15) * fl); }
    this.burn.scale.setScalar((2.3 + p * 2.6) * fl); this.burn.material.color.setRGB(0.9 + p * 0.4, 0.32 + p * 0.38, 0.1 + p * 1.1);
    this.disk.material.color.setRGB(5 + p * 5, 1.9 + p * 4.6, 0.6 + p * 7); this.light.intensity = (3 + p * 12) * fl; this.light.color.setRGB(1, 0.5 + p * 0.1, 0.25 + p * 0.6);
    const n = 0.8 + 0.2 * Math.sin(time * 3); this.nav.forEach((s) => s.scale.setScalar(s.userData.size * n));
    const b = time % 1.3; this.strobe.forEach((s) => (s.visible = b < 0.05 || (b > 0.13 && b < 0.18)));
    this.flash = Math.max(0, this.flash - dt * 14); this.muzzle.forEach((s) => { s.visible = this.flash > 0; s.scale.setScalar(s.userData.size * this.flash * (0.7 + Math.random() * 0.6)); });
  }
}
