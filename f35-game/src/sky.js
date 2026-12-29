// Космос: запечённая туманность, звёзды, далёкая звезда, планета с кольцами, пыль и дымка.
import * as THREE from 'three';

export const STAR_DIR = new THREE.Vector3(0.36, 0.3, -1).normalize();

export const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p);p=p*2.03+vec3(17.1,9.2,5.7);a*=.5;}return s;}`;

const nebulaMaterial = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, toneMapped: false,
  uniforms: { star: { value: STAR_DIR } },
  vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 d;uniform vec3 star;${NOISE}
  void main(){
    vec3 n=normalize(d);
    vec3 q=n*2.1+vec3(3.1,0.,1.7);
    vec3 w=vec3(fbm(q*1.3),fbm(q*1.3+7.3),fbm(q*1.3+13.9))-.5;
    float a=fbm(q+w*2.6);
    float b=fbm(q*1.7-w*2.2+5.);
    float fil=1.-abs(2.*fbm(q*2.4+w*3.4)-1.);          // светящиеся волокна
    fil=pow(clamp(fil,0.,1.),7.);
    float bd=(n.y*.92-n.x*.38+.02+w.y*.35)*2.1;float band=exp(-bd*bd); // полоса галактики
    float cloud=smoothstep(.36,.74,a)*(.25+band);
    float lane=smoothstep(.42,.68,b);                  // тёмные пылевые рукава
    float s=max(dot(n,star),0.);
    vec3 c=vec3(.0035,.006,.017);
    c+=mix(vec3(.02,.09,.24),vec3(.02,.27,.34),smoothstep(.4,.65,b))*cloud*.85;
    c+=vec3(.42,.055,.23)*smoothstep(.47,.78,a)*band*.6;
    c+=vec3(.95,.38,.12)*pow(s,5.)*cloud*.34;
    c+=mix(vec3(.12,.5,.7),vec3(1.,.42,.28),pow(s,3.))*fil*cloud*.5;
    c*=1.-.72*lane*band;
    c+=vec3(.55,.32,.2)*pow(s,22.)*.12;
    gl_FragColor=vec4(max(c,0.),1.);
  }`,
});

/** Туманность считается один раз в кубкарту: в игре фон практически бесплатный. */
export function bakeSky(renderer, size) {
  const scene = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), nebulaMaterial());
  scene.add(dome);
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  new THREE.CubeCamera(0.1, 50, rt).update(renderer, scene);

  // Виртуальная студия для отражений: та же туманность + яркие источники
  const env = new THREE.Scene();
  env.add(dome);
  const panel = (dir, w, h, color, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.copy(dir).normalize().multiplyScalar(8); m.lookAt(0, 0, 0); env.add(m);
  };
  panel(STAR_DIR, 2.0, 2.0, 0xffe2bd, 18);
  panel(new THREE.Vector3(-1, 0.55, 0.1), 1.2, 9, 0x6fb8ff, 3);
  panel(new THREE.Vector3(1, 0.7, 0.7), 5, 1.1, 0xbfd8ff, 2.4);
  panel(new THREE.Vector3(0, 1, 0.25), 7, 1.0, 0xe8f1ff, 2.2);
  panel(new THREE.Vector3(-0.3, -1, -0.3), 10, 6, 0x4a1c40, 0.8);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(env, 0.015, 0.1, 30).texture;
  pmrem.dispose();
  return { background: rt.texture, envMap };
}

export function makeStars(count) {
  const p = new Float32Array(count * 3), c = new Float32Array(count * 3), s = new Float32Array(count * 2);
  const col = new THREE.Color(), v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    v.randomDirection().multiplyScalar(2600).toArray(p, i * 3);
    const m = Math.pow(Math.random(), 7), t = Math.random();
    col.set(t < 0.55 ? 0xcfe0ff : t < 0.8 ? 0xffffff : t < 0.93 ? 0xffd9a8 : 0xff9d7a).multiplyScalar(0.4 + m * 1.7);
    col.toArray(c, i * 3); s[i * 2] = 1.3 + m * 4.2; s[i * 2 + 1] = Math.random() * 6.28;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('s', new THREE.BufferAttribute(s, 2));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, dpr: { value: 1 } },
    vertexShader: `attribute vec3 color;attribute vec2 s;uniform float t,dpr;varying vec3 c;
      void main(){c=color*(.78+.22*sin(t*(1.+fract(s.y)*3.)+s.y*9.));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=s.x*dpr;}`,
    fragmentShader: `varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*exp(-r*r*3.5)*step(r,1.),1.);}`,
  });
  const o = new THREE.Points(g, m); o.frustumCulled = false; return o;
}

/** Далёкая звезда: ядро HDR, корона, дифракционные лучи и анаморфный блик. */
export function makeStar() {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: `varying vec2 u;void main(){u=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy;gl_Position=projectionMatrix*c;}`,
    fragmentShader: `varying vec2 u;uniform float t;
      void main(){float r=length(u),a=atan(u.y,u.x);float e=(1.-smoothstep(.35,1.,r));
        float core=exp(-min(r*r*1296.,60.))*15.;
        float cor=.022/(r*r*26.+.05);
        float ray=pow(abs(sin(a*3.+.35)),46.)+.5*pow(abs(sin(a*7.+t*.04)),20.)*(.6+.4*sin(a*13.-t*.2));
        float st=exp(-abs(u.y)*150.)*exp(-abs(u.x)*3.2);
        vec3 c=vec3(1.,.86,.66)*core+vec3(1.,.55,.27)*cor*e+vec3(1.,.72,.48)*ray*.06/(r*4.+.12)*e+vec3(.4,.65,1.)*st*1.5*(1.-smoothstep(.6,1.,abs(u.x)));
        gl_FragColor=vec4(c,1.);}`,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1900, 1900), m);
  o.position.copy(STAR_DIR).multiplyScalar(2300); o.frustumCulled = false; return o;
}

/** Рисует шейдер в текстуру один раз, чтобы не считать шум в каждом кадре. */
function bakeTexture(renderer, w, h, body) {
  const rt = new THREE.WebGLRenderTarget(w, h, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false, anisotropy: 4 });
  const m = new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;${NOISE.replace('i<6', 'i<5')}\nvoid main(){${body}}` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; const s = new THREE.Scene(); s.add(q);
  renderer.setRenderTarget(rt); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(null); m.dispose(); return rt.texture;
}

export function makePlanet(renderer) {
  const clouds = bakeTexture(renderer, 1024, 512, `float a=u.x*6.28318,b=u.y*3.14159;vec3 o=vec3(-cos(a)*sin(b),-cos(b),sin(a)*sin(b));
    float sw=fbm(o*vec3(3.,9.,3.));float q=fbm(vec3(o.x*1.5,o.y*11.+sw*2.6,o.z*1.5)+4.);
    vec3 c=mix(vec3(.05,.1,.22),vec3(.36,.5,.62),smoothstep(.3,.62,q));gl_FragColor=vec4(mix(c,vec3(.78,.5,.36),smoothstep(.52,.75,sw)*.7),1.);`);
  const bands = bakeTexture(renderer, 1024, 4, `float r=1.35+u.x;float d=fbm(vec3(r*26.,3.,1.))*.75+vn(vec3(r*140.,1.,2.))*.25;gl_FragColor=vec4(smoothstep(.3,.75,d));`);
  const g = new THREE.Group(), R = 560;
  const light = { value: STAR_DIR };
  const vs = `varying vec3 n,w;varying vec2 q;void main(){q=uv;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
  const body = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.ShaderMaterial({
    uniforms: { light, clouds: { value: clouds } }, vertexShader: vs,
    fragmentShader: `varying vec3 n,w;varying vec2 q;uniform vec3 light;uniform sampler2D clouds;
      void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);
        vec3 c=texture2D(clouds,q).rgb;
        float d=dot(N,light),day=smoothstep(-.12,.55,d);
        float f=pow(1.-clamp(dot(N,V),0.,1.),3.);
        vec3 atm=mix(vec3(1.,.42,.2),vec3(.25,.62,1.),smoothstep(-.1,.4,d));
        vec3 col=c*(day*1.6+.018)+atm*f*smoothstep(-.35,.45,d)*2.2+vec3(.03,.07,.16)*f;
        gl_FragColor=vec4(col,1.);}`,
  }));
  const air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.09, 96, 64), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { light }, vertexShader: vs,
    fragmentShader: `varying vec3 n,w;uniform vec3 light;void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);
      float k=max(-dot(N,V),0.);float g=pow(smoothstep(0.,.42,k),2.6);float d=dot(N,light);
      vec3 c=mix(vec3(1.,.4,.16),vec3(.2,.6,1.),smoothstep(-.1,.45,d));
      gl_FragColor=vec4(c*g*(smoothstep(-.45,.6,d)*2.4+.03),1.);}`,
  }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(R * 1.35, R * 2.35, 160, 1), new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { light, bands: { value: bands }, c: { value: g.position } },
    vertexShader: `varying vec3 w;varying float r;void main(){r=length(position.xy)/${R.toFixed(1)};vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 w;varying float r;uniform vec3 light,c;uniform sampler2D bands;
      void main(){float d=texture2D(bands,vec2(r-1.35,.5)).r;
        d*=smoothstep(1.35,1.42,r)*(1.-smoothstep(2.1,2.35,r))*(1.-.9*(1.-smoothstep(.008,.022,abs(r-1.86))));
        vec3 q=w-c;float along=dot(q,light);float off=length(q-light*along);
        float sh=along<0.?smoothstep(${(R * 0.97).toFixed(1)},${(R * 1.04).toFixed(1)},off):1.;
        float fw=pow(max(dot(normalize(w-cameraPosition),light),0.),3.);
        gl_FragColor=vec4(mix(vec3(.45,.42,.45),vec3(1.,.72,.5),fw)*(.22+fw*1.0)*(.06+.94*sh),d*.72);}`,
  }));
  ring.rotation.set(-1.32, 0.3, 0);
  g.add(body, air, ring);
  g.position.set(-1180, -210, -2050);
  return g;
}

export function softTexture(size = 128, puff = false) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const blob = (px, py, r, a) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.45, `rgba(255,255,255,${a * 0.36})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, size, size); };
  if (!puff) blob(size / 2, size / 2, size / 2, 1);
  else for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, d = Math.pow(Math.random(), 0.8) * size * 0.28; const r = size * (0.08 + Math.random() * 0.14); blob(size / 2 + Math.cos(a) * d, size / 2 + Math.sin(a) * d, r, 0.24); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Встречная пыль: штрихи, длина которых растёт со скоростью. Полностью на GPU. */
export function makeDust(count) {
  const p = new Float32Array(count * 6), e = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.28, r = 3 + Math.pow(Math.random(), 0.7) * 75, z = Math.random() * 300;
    for (let k = 0; k < 2; k++) { p.set([Math.cos(a) * r, Math.sin(a) * r * 0.7, z], (i * 2 + k) * 3); e[i * 2 + k] = k; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { dist: { value: 0 }, len: { value: 1 }, k: { value: 1 } },
    vertexShader: `attribute float e;uniform float dist,len,k;varying float a;void main(){vec3 p=position;p.z=mod(p.z+dist,300.)-280.;float f=smoothstep(-280.,-120.,p.z)*(1.-smoothstep(2.,18.,p.z));p.z-=e*len;a=f*(1.-e)*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying float a;void main(){gl_FragColor=vec4(vec3(.62,.82,1.)*a,1.);}`,
  });
  const o = new THREE.LineSegments(g, m); o.frustumCulled = false; return o;
}

/** Объёмная дымка: крупные мягкие облака, сквозь которые летит истребитель. */
export function makeHaze(count) {
  const g = new THREE.Group(), map = softTexture(256, true), cols = [0x1c4a7a, 0x4a2250, 0x15545c, 0x7a3a1c];
  for (let i = 0; i < count; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: cols[i % 4], blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, rotation: Math.random() * 6 }));
    const a = Math.random() * 6.28, r = 45 + Math.random() * 70;
    s.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.6 - 8, -40 - (i / count) * 420);
    s.scale.setScalar(110 + Math.random() * 90); s.userData.spin = (Math.random() - 0.5) * 0.06; g.add(s);
  }
  g.userData.update = (dz, dt) => { for (const s of g.children) {
    s.position.z += dz * 0.75; s.material.rotation += s.userData.spin * dt;
    if (s.position.z > 20) { s.position.z -= 440; const a = Math.random() * 6.28, r = 45 + Math.random() * 70; s.position.x = Math.cos(a) * r; s.position.y = Math.sin(a) * r * 0.6 - 8; }
    s.material.opacity = 0.2 * THREE.MathUtils.smoothstep(s.position.z, -430, -260) * (1 - THREE.MathUtils.smoothstep(s.position.z, -70, 10));
  } };
  return g;
}
