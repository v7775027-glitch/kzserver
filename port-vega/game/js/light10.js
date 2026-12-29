'use strict';
// 10.0, свет и отражения: фонари светят на дорогу, стены, машины и людей; улица отражается в машинах, окнах и мокром асфальте; тёплый отсвет и солнце в дымке
const L10 = { X0: -150, S: CITY + 300, n: LITE ? 1024 : 2048 };
// карта света фонарей сверху: одна картинка на весь город
L10.draw = () => { const n = L10.n, k = n / L10.S, c = L10.cv ||= Object.assign(document.createElement('canvas'), { width: n, height: n }), g = c.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'lighter';
  const blob = (x, z, r, cl, a) => { const X = (x - L10.X0) * k, Y = (z - L10.X0) * k, R = r * k; if (X < -R || Y < -R || X > n + R || Y > n + R) return; const q = g.createRadialGradient(X, Y, 0, X, Y, R); q.addColorStop(0, `rgba(${cl},${a})`); q.addColorStop(.18, `rgba(${cl},${a * .72})`); q.addColorStop(.45, `rgba(${cl},${a * .26})`); q.addColorStop(.75, `rgba(${cl},${a * .06})`); q.addColorStop(1, `rgba(${cl},0)`); g.fillStyle = q; g.fillRect(X - R, Y - R, R * 2, R * 2) };
  for (const l of W.lamps) if (l.y > 0 && l.y < 16 && !l.off) blob(l.x, l.z, l.y > 5 ? 24 : 11, '255,190,118', l.y > 5 ? .9 : .5);
  for (const [p, r, w, , , st] of W.shopSigns || []) if (p[1] < 9 && st !== 2 && st !== 5) blob(p[0] + Math.sin(r) * 2.5, p[2] + Math.cos(r) * 2.5, 9, ['255,90,160', '90,190,255', '255,140,70', '170,100,255', '90,255,170', '255,200,90'][Math.abs(Math.round(p[0] + p[2])) % 6], .42) };
L10.map = () => { L10.draw(); const S = G.scene, t = LT.lm = L10.t = new BABYLON.DynamicTexture('lamps10', L10.cv, S, false, 2); t.wrapU = t.wrapV = 0; t.update(false) };
L10.re = () => { clearTimeout(L10.rt); L10.rt = setTimeout(() => { if (L10.t) { L10.draw(); L10.t.update(false) } }, 400) };
{ const f = GLOW.build; GLOW.build = () => { const r = f(); try { L10.map(); L10.town() } catch (e) { console.log('ошибка света', e.message) } return r } }
if (typeof RU !== 'undefined' && RU.pool) { const f = RU.pool; RU.pool = (L, on) => { f(L, on); L10.re() } }
{ const f = W.updateSky; W.updateSky = q => { f(q); const n = W.night || 0; LT.nk = n; W.poolMat.alpha *= .3; L10.sky?.(n) } }
{ const f = GLOW.tick; GLOW.tick = dt => { f(dt); L10.in = damp(L10.in ?? 1, G.indoor ? .15 : 1, 4, dt); LT.nk = (W.night || 0) * L10.in } }
// ночь синяя, но не сиреневая, и темнее там, куда не достаёт фонарь
{ const f = LT.sky; LT.sky = (...a) => { const n = clamp(G.hour > 12 ? (G.hour - 19.6) / 1.4 : (6.2 - G.hour) / .9, 0, 1), k = [.66, .8, .82], m = v => v.map((c, i) => c * lerp(1, k[i], n)); f(...a); LT.top = m(LT.top); LT.bot = m(LT.bot).map(c => c * lerp(1, .8, n)); LT.top0 = [LT.top, LT.bot] } }

L10.gl = `
float l1h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.55);}
// улица вокруг: дома с окнами по кругу, небо сверху, дорога снизу; картинка едет вместе с машиной
vec3 l1town(vec3 r,vec3 p,float nk,float bl){
vec3 sk=mix(ltHor,ltZen,clamp(r.y*1.6,0.,1.));
float a=atan(r.z,r.x)*4.8+(p.x-p.z)*.045,id=floor(a),q=l1h(vec2(id,3.)),h=.09+.36*q*q+.05*step(.5,fract(a*2.));
float b=1.-smoothstep(h,h+.02+bl*.12,r.y);vec2 w=vec2(a*3.,r.y*17.);vec2 f=abs(fract(w)-.5);float wn=mix((1.-smoothstep(.24,.36,f.x))*(1.-smoothstep(.2,.33,f.y)),.3,bl),lt=mix(smoothstep(.5,.6,l1h(floor(w))),.45,bl);
vec3 bc=mix(vec3(.34,.2,.14),vec3(.34,.35,.38),fract(q*7.))*(ltTop*.75+ltSun*(.12+.3*step(.5,fract(q*3.))));bc=mix(bc,sk*.32,wn*.75);bc+=vec3(1.,.68,.38)*wn*lt*nk*.34;
vec3 c=mix(sk,bc,b);vec3 gc=vec3(.1)*(ltTop+ltSun*max(ltDir.y,0.));return mix(gc,c,smoothstep(-.05,.02,r.y));}
vec3 l1lamp(vec2 q){vec2 u=(q+150.)/${L10.S.toFixed(1)};return texture2D(ltLm,vec2(u.x,u.y)).rgb;}`;
if (LITE) {
  LT.vs = LT.vs.replace('ltS=ltSun*max(dot(n,ltDir),0.);ltL=mix(ltBot,ltTop,n.y*.5+.5);', 'ltS=ltSun*max(dot(n,ltDir),0.);ltL=mix(ltBot,ltTop,n.y*.5+.5)+ltSun*max(ltDir.y,0.)*vec3(1.,.86,.68)*(.5-.5*n.y)*.17;');
  LT.fs = LT.fs.replace('#define CUSTOM_FRAGMENT_DEFINITIONS', 'uniform sampler2D ltLm;uniform vec4 ltR;\n#define CUSTOM_FRAGMENT_DEFINITIONS\n' + L10.gl)
    .replace('if(ltSn.w>.5){float t=ltSn.w;', `
{vec3 nW=normalize(vNormalW);float nk=ltR.x;vec3 V0=vPositionW-vEyePosition.xyz;float D0=length(V0);V0/=D0;
if(nk>.01&&vPositionW.y<12.&&ltSn.w<.5){vec3 lm=l1lamp(vPositionW.xz);c+=surfaceAlbedo*lm*sqrt(lm)*nk*3.2*(.42+.58*max(nW.y,0.))*(1.-smoothstep(4.5,11.,vPositionW.y));}
#if defined(NUM_BONE_INFLUENCERS)&&NUM_BONE_INFLUENCERS>0
#else
if(ltR.y>.5){
if(ltP.x>.35&&D0<70.){vec3 r=reflect(V0,nW);float f=1.-abs(dot(V0,nW));f*=f;f=mix(max(ltP.y,.17),1.,f*.8)*ltP.x;vec3 rc=l1town(r,vPositionW,nk,.12);float sg=max(dot(r,ltDir),0.);rc+=ltSun*(pow(sg,420.)*14.+pow(sg,40.)*.5)*sh;if(nk>.01&&r.y>.08){vec3 q=l1lamp(vPositionW.xz+r.xz/r.y*6.);float qm=max(q.r,q.b);rc+=q*qm*qm*nk*1.3;}float kf=1.-smoothstep(45.,70.,D0);c+=(rc*f-ltE.rgb)*kf;c-=surfaceAlbedo*(ltL+ltS*sh)*f*.55*kf;}
#ifdef NIGHTWIN
if(microSurface>.4&&D0<150.){float g=clamp((microSurface-.2)*1.35,0.,1.)*(1.-smoothstep(.01,.026,dot(surfaceAlbedo,vec3(.333))));vec2 cl=floor(vec2((vPositionW.x+vPositionW.z)/1.9,vPositionW.y/3.2));vec3 n2=normalize(nW+(vec3(l1h(cl),l1h(cl+5.),l1h(cl+9.))-.5)*.05);vec3 r=reflect(V0,n2);float f=1.-abs(dot(V0,n2));f=.16+.84*f*f*f;c=mix(c,l1town(r,vPositionW,nk*.4,.25)+ltSun*pow(max(dot(r,ltDir),0.),300.)*9.,f*g*(1.-.75*nk)*(1.-smoothstep(100.,150.,D0)));}
#endif
#ifdef WETROAD
if(pvW>.02&&D0<90.){vec3 n2=vec3(0.,1.,0.);n2.xz+=normalW.xz*pvP*1.2+(vec2(wn(vPositionW.xz*9.),wn(vPositionW.xz*9.+31.))-.5)*.05*(1.-pvP);n2=normalize(n2);vec3 r=reflect(V0,n2);r.y=abs(r.y);float f=pow(1.-clamp(-V0.y,0.,1.),4.);float k=(.05+.95*f)*mix(.42*pvW,.9,pvP)*(1.-smoothstep(60.,90.,D0));vec3 rc=l1town(r,vPositionW,nk,1.);if(nk>.01){vec2 d=r.xz/max(r.y,.03);vec3 q=l1lamp(vPositionW.xz+d*min(6.4,60.*r.y))*1.;float qm=max(q.r,q.g);rc+=mix(q,vec3(qm)*vec3(1.,.86,.68),.45)*qm*qm*nk*.95;}c=mix(c,rc,clamp(k,0.,.9));}
#endif
}
#endif
}
if(ltSn.w>.5){float t=ltSn.w;`)
    .replace('c=mix(ltFog,finalColor.rgb,exp(-d*d))*ltP.w;', 'float sg=max(dot(normalize(vPositionW-vEyePosition.xyz),ltDir),0.);sg*=sg;sg*=sg;c=mix(ltFog+ltSun*sg*.22,finalColor.rgb,exp(-d*d))*ltP.w;');
  for (const [k, s] of [['карта', 'l1lamp(vPositionW.xz)'], ['дымка', 'ltFog+ltSun*sg'], ['отсвет', 0]]) if (s && !LT.fs.includes(s)) console.log('ошибка света: не вставлено', k);
}
// ---------- Max: та же карта света всем материалам, фонари в лужах, дома в отражениях
if (!LITE) {
  class Lamp10 extends BABYLON.MaterialPluginBase {
    constructor(m) { super(m, 'Lamp10', 240, { LAMP10: false }); this._enable(true) }
    getClassName() { return 'Lamp10' } prepareDefines(d) { d.LAMP10 = true } isCompatible() { return true }
    getSamplers(s) { s.push('l1M') } getUniforms() { return { ubo: [{ name: 'l1K', size: 4, type: 'vec4' }], fragment: 'uniform vec4 l1K;' } }
    bindForSubMesh(u) { u.updateFloat4('l1K', L10.t ? (W.night || 0) * (L10.in ?? 1) : 0, 0, 0, 0); u.setTexture('l1M', L10.t || W.blackT) }
    getCustomCode(t) { return t === 'fragment' ? { CUSTOM_FRAGMENT_DEFINITIONS: `uniform sampler2D l1M;vec3 l1lamp(vec2 q){return texture2D(l1M,(q+150.)/${L10.S.toFixed(1)}).rgb;}`,
      CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: 'if(l1K.x>.01&&vPositionW.y<12.){vec3 lm=l1lamp(vPositionW.xz);finalEmissive+=surfaceAlbedo*lm*sqrt(lm)*l1K.x*1.9*(.42+.58*max(normalW.y,0.))*(1.-smoothstep(4.5,11.,vPositionW.y));}',
      CUSTOM_FRAGMENT_BEFORE_FOG: `
#ifdef WETROAD
if(pvW>.02&&l1K.x>.01){vec3 V0=normalize(vPositionW-vEyePosition.xyz);vec3 r=reflect(V0,normalize(mix(vec3(0.,1.,0.),normalW,.6)));r.y=max(abs(r.y),.03);float f=pow(1.-clamp(-V0.y,0.,1.),4.);vec2 d=r.xz/r.y;vec3 q=l1lamp(vPositionW.xz+d*min(6.4,60.*r.y));float qm=max(q.r,q.g);finalColor.rgb+=mix(q,vec3(qm)*vec3(1.,.86,.68),.45)*qm*qm*l1K.x*.8*(.05+.95*f)*mix(.3*pvW,.9,pvP);}
#endif` } : null }
  }
  BABYLON.RegisterMaterialPlugin('Lamp10', m => m.getClassName() === 'PBRMaterial' ? new Lamp10(m) : null);
}
// кольцо домов вокруг точки отражений: в краске и стёклах видно город, а не пустое небо
L10.town = () => { if (LITE || !W.probe) return; const S = G.scene, R = seeded(77), t = canvasTex('town10', 2048, 256, g => { g.clearRect(0, 0, 2048, 256); for (let x = 0; x < 2048;) { const w = 40 + R() * 90, h = 40 + R() * R() * 200, v = 40 + R() * 50; g.fillStyle = R() < .5 ? `rgb(${v * 1.5 | 0},${v * .95 | 0},${v * .75 | 0})` : `rgb(${v},${v * 1.05 | 0},${v * 1.2 | 0})`; g.fillRect(x, 256 - h, w + 1, h); g.fillStyle = 'rgba(120,150,190,.55)'; for (let a = x + 5; a < x + w - 8; a += 11) for (let b = 262 - h; b < 240; b += 14) g.fillRect(a, b, 6, 8); x += w } });
  const n = canvasTex('town10n', 2048, 256, g => { const Q = seeded(78); g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 256); for (let a = 4; a < 2048; a += 11) for (let b = 130; b < 245; b += 14) if (Q() < .4) { g.fillStyle = Q() < .8 ? '#ffb763' : '#b9d4ff'; g.fillRect(a, b, 6, 8) } }); t.hasAlpha = true;
  const mk = (nm, m) => { m.disableLighting = true; m.backFaceCulling = false; m.fogEnabled = false; m.specularColor = C3.Black(); m.diffuseColor = C3.Black(); return m }, m = mk('town10', new BABYLON.StandardMaterial('town10', S)); m.emissiveTexture = t; m.opacityTexture = t; m.diffuseColor = C3.Black(); m.transparencyMode = 1; m.alphaCutOff = .5; m.opacityTexture = null; m.diffuseTexture = t; const c = BABYLON.MeshBuilder.CreateCylinder('town10', { diameter: 600, height: 110, cap: 0, tessellation: 32, sideOrientation: 2 }, S), k = mk('town10g', new BABYLON.StandardMaterial('town10g', S)), d = BABYLON.MeshBuilder.CreateDisc('town10g', { radius: 300, tessellation: 24, sideOrientation: 2 }, S), l = mk('town10l', new BABYLON.StandardMaterial('town10l', S)); l.emissiveTexture = n; l.alphaMode = 1; l.alpha = .99; const e = c.clone('town10l'); e.scaling.set(.98, 1, .98); e.material = l; c.material = m; d.material = k; d.rotation.x = Math.PI / 2; const P = W.probe.position; c.position.set(P.x, P.y + 48, P.z); e.position.copyFrom(c.position); d.position.set(P.x, P.y - 7, P.z);
  L10.tm = [c, d, e]; for (const q of L10.tm) { q.isPickable = false; q.isVisible = false; W.probe.renderList.push(q) } const T = W.probe.cubeTexture; T.onBeforeBindObservable.add(() => { for (const q of L10.tm) q.isVisible = true }); T.onAfterUnbindObservable.add(() => { for (const q of L10.tm) q.isVisible = false });
  L10.sky = z => { const s = W.sun.intensity * (1 - z) * .16 + .1, a = W.sun.diffuse; m.emissiveColor.set(a.r * s, a.g * s, a.b * s); m.emissiveColor.scaleToRef(lerp(1, .12, z), m.emissiveColor); k.emissiveColor.set(.1 * s + .01, .1 * s + .01, .1 * s + .012); l.emissiveColor.set(z * .55, z * .5, z * .45); e.setEnabled(z > .05) }; L10.sky(W.night || 0) };
