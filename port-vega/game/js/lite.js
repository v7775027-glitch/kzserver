'use strict';
// «Лайт»: свет считается в вершинах, у каждого пикселя одна текстура. Подменяет тяжёлый шейдер всем материалам сразу
const LT = { on: LITE, sun: [0, 0, 0], dir: [0, 1, 0], top: [0, 0, 0], bot: [0, 0, 0], zen: [0, 0, 0], hor: [0, 0, 0], ex: 1, env: 1, fog: 0, R: MED ? 300 : 200 };
LT.vs = `precision highp float;
#include<__decl__pbrVertex>
attribute vec3 position;
#ifdef NORMAL
attribute vec3 normal;
#endif
#ifdef UV1
attribute vec2 uv;
#endif
#ifdef UV2
attribute vec2 uv2;
#endif
#ifdef VERTEXCOLOR
attribute vec4 color;
#endif
#include<helperFunctions>
#include<bonesDeclaration>
#include<bakedVertexAnimationDeclaration>
#include<instancesDeclaration>
varying vec3 vPositionW;varying vec3 vNormalW;varying vec3 ltL;varying vec4 ltE;varying vec2 ltU;varying vec3 ltS;varying vec3 ltQ;uniform mat4 ltM;uniform vec4 ltK;
#ifdef EMISSIVE
varying vec2 ltV;
#endif
#if defined(VERTEXCOLOR) || defined(INSTANCESCOLOR) && defined(INSTANCES)
varying vec4 vColor;
#endif
uniform vec3 ltSun;uniform vec3 ltDir;uniform vec3 ltTop;uniform vec3 ltBot;uniform vec3 ltZen;uniform vec3 ltHor;uniform vec4 ltP;
#define CUSTOM_VERTEX_DEFINITIONS
void main(void){
#define CUSTOM_VERTEX_MAIN_BEGIN
vec3 positionUpdated=position;
#ifdef NORMAL
vec3 normalUpdated=normal;
#else
vec3 normalUpdated=vec3(0.,1.,0.);
#endif
vec2 uvUpdated=vec2(0.);
#ifdef UV1
uvUpdated=uv;
#endif
#ifdef VERTEXCOLOR
vec4 colorUpdated=color;
#endif
#include<instancesVertex>
#include<bonesVertex>
#include<bakedVertexAnimation>
vec4 worldPos=finalWorld*vec4(positionUpdated,1.);vPositionW=worldPos.xyz;gl_Position=viewProjection*worldPos;
vec3 n=normalize(mat3(finalWorld)*normalUpdated);vNormalW=n;
vec2 u0=uvUpdated,u1=u0;
#ifdef UV2
u1=uv2;
#endif
#ifdef ALBEDO
ltU=vec2(albedoMatrix*vec4(vAlbedoInfos.x==0.?u0:u1,1.,0.));
#else
ltU=u0;
#endif
#ifdef EMISSIVE
ltV=vec2(emissiveMatrix*vec4(vEmissiveInfos.x==0.?u0:u1,1.,0.));
#endif
ltS=ltSun*max(dot(n,ltDir),0.);ltL=mix(ltBot,ltTop,n.y*.5+.5);
vec4 sq=ltM*vec4(vPositionW+n*.16,1.);ltQ=vec3(sq.xy*.5+.5,(sq.z+ltK.y)/ltK.z);
vec3 V=vPositionW-vEyePosition.xyz;float d=length(V);V/=d;vec3 r=reflect(V,n);float f=1.-abs(dot(V,n));f*=f;f=mix(ltP.y,1.,f*f)*ltP.x;
ltE.rgb=(mix(ltHor,ltZen,clamp(r.y*1.6,0.,1.))*mix(.16,1.,smoothstep(-.12,.06,r.y))+ltSun*pow(max(dot(r,ltDir),0.),48.)*2.5)*f;ltE.a=ltP.z;
#include<vertexColorMixing>
#define CUSTOM_VERTEX_MAIN_END
}`;
const SNOWGL = (a, r) => `{float q=${a}.x*smoothstep(.55,.9,vNormalW.y);if(vPositionW.x>${r}.x&&vPositionW.x<${r}.z&&vPositionW.z>${r}.y&&vPositionW.z<${r}.w&&vPositionW.y<${a}.z)q=0.;float gk=smoothstep(.0,.05,surfaceAlbedo.g-max(surfaceAlbedo.r,surfaceAlbedo.b))*${a}.y;surfaceAlbedo=mix(surfaceAlbedo,vec3(surfaceAlbedo.g*1.7,surfaceAlbedo.g*.72,surfaceAlbedo.g*.16),gk);surfaceAlbedo=mix(surfaceAlbedo,vec3(.62,.67,.74),q);}`;
LT.snow = SNOWGL('ltSn', 'ltSr'); W.sq = [9e9, 9e9, 9e9, 9e9]; W.sn = W.au = W.sqh = 0;
LT.fs = `precision highp float;
#include<__decl__pbrFragment>
varying vec3 vPositionW;varying vec3 vNormalW;varying vec3 ltL;varying vec4 ltE;varying vec2 ltU;varying vec3 ltS;varying vec3 ltQ;uniform highp sampler2D ltSh;uniform vec4 ltK;
#ifdef EMISSIVE
varying vec2 ltV;uniform sampler2D emissiveSampler;
#endif
#if defined(VERTEXCOLOR) || defined(INSTANCESCOLOR) && defined(INSTANCES)
varying vec4 vColor;
#endif
#ifdef ALBEDO
uniform sampler2D albedoSampler;
#endif
uniform vec3 ltFog;uniform vec4 ltP;uniform vec4 ltSn;uniform vec4 ltSr;
#define CUSTOM_FRAGMENT_DEFINITIONS
void main(void){
#define CUSTOM_FRAGMENT_MAIN_BEGIN
vec3 surfaceAlbedo=vAlbedoColor.rgb;float alpha=vAlbedoColor.a;
#ifdef ALBEDO
vec4 at=texture2D(albedoSampler,ltU);
#if defined(ALPHAFROMALBEDO) || defined(ALPHATEST)
alpha*=at.a;
#endif
#ifdef GAMMAALBEDO
at.rgb*=at.rgb*(at.rgb*.3+.7);
#endif
surfaceAlbedo*=at.rgb*vAlbedoInfos.y;
#endif
#ifdef ALPHATEST
alpha=clamp((alpha-ALPHATESTVALUE)/max(fwidth(alpha),.001)+.5,0.,1.);if(alpha<.04)discard;
#endif
#if defined(VERTEXCOLOR) || defined(INSTANCESCOLOR) && defined(INSTANCES)
surfaceAlbedo*=vColor.rgb;
#endif
#ifndef SKINNED
if(ltSn.x+ltSn.y>.01)${LT.snow}
#endif
vec3 normalW=vNormalW;float microSurface=.2;
#define CUSTOM_FRAGMENT_UPDATE_ALBEDO
#define CUSTOM_FRAGMENT_UPDATE_MICROSURFACE
#ifdef UNLIT
vec3 c=surfaceAlbedo;
#else
vec3 finalEmissive=vEmissiveColor*vLightingIntensity.y;
#ifdef EMISSIVE
vec3 et=texture2D(emissiveSampler,ltV).rgb;finalEmissive*=et*et*vEmissiveInfos.y;
#endif
#define CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION
float sh=1.;
#ifndef SKINNED
if(ltK.x>0.){vec2 a=abs(ltQ.xy-.5);float e=max(a.x,a.y);if(e<.5){float z=ltQ.z-ltK.w;const float N=${MED ? '2048.' : '1536.'};vec2 q=ltQ.xy*N,b=(floor(q)+.5)/N,f=fract(q);vec3 wx=vec3(1.-f.x,1.,f.x),wy=vec3(1.-f.y,1.,f.y);const vec2 o=vec2(1./N,0.);
#define S3(v) dot(wx,step(vec3(z),vec3(texture2D(ltSh,b-o.xy+v).r,texture2D(ltSh,b+v).r,texture2D(ltSh,b+o.xy+v).r)))
sh=.25*(wy.x*S3(-o.yx)+wy.y*S3(vec2(0.))+wy.z*S3(o.yx));sh=mix(1.,sh,ltK.x*(1.-smoothstep(.4,.5,e)));}}
#endif
vec3 c=surfaceAlbedo*(ltL+ltS*sh)+ltE.rgb+finalEmissive;
if(ltSn.w>.5){float t=ltSn.w;vec2 p=vPositionW.xz;float D=distance(vEyePosition.xyz,vPositionW),n=1./(1.+D*.012);p+=vec2(sin(p.y*.21+t*.5),cos(p.x*.17-t*.4))*1.6;float a=sin(p.x*.62+t*1.25)+sin(p.y*.81-t*1.05)+sin((p.x+p.y)*.37+t*.8)*1.3,b=sin(p.x*2.1-p.y*1.3+t*2.3)+sin(p.y*2.7+p.x*.9-t*2.);float h=(a*.7+b*.3)*n;c*=1.+h*.13;c=mix(c,vec3(.03,.2,.27)*(ltL+ltS*.4),.38);c+=ltS*pow(clamp(h*.42,0.,1.),6.)*.55;float sx=vPositionW.x+68.+sin(vPositionW.z*.35+t*.6)*1.1+sin(vPositionW.z*.09)*1.5,f=smoothstep(-7.-2.*sin(t*.7),-1.,sx)*step(vPositionW.x,-60.);f*=.55+.45*sin(sx*2.6-t*1.8+sin(vPositionW.z*.8)*1.2);c=mix(c,(ltL+ltS)*.85,clamp(f,0.,1.)*.8+smoothstep(.93,1.25,h*.5)*.35*n);}
#endif
vec4 finalColor=vec4(c,alpha);
{float d=distance(vEyePosition.xyz,vPositionW)*ltE.a;c=mix(ltFog,finalColor.rgb,exp(-d*d))*ltP.w;}
c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);c=max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.12),0.);c=min(c,1.);c=mix(c,c*c*(3.-2.*c),.3);
gl_FragColor=vec4(sqrt(c),alpha);
}`;
LT.init = () => {
  if (!LT.on) return; LT.a2c(); const B = BABYLON, P = B.PBRMaterial.prototype, U = ['ltSun', 'ltDir', 'ltTop', 'ltBot', 'ltZen', 'ltHor', 'ltFog', 'ltP', 'ltM', 'ltK', 'ltSn', 'ltSr', 'ltR']; B.Effect.ShadersStore.liteVertexShader = LT.vs; B.Effect.ShadersStore.liteFragmentShader = LT.fs;
  const res = (n, u, ub, sm) => { for (const k of U) if (!u.includes(k)) u.push(k); if (!sm.includes('ltSh')) sm.push('ltSh'); if (!sm.includes('ltLm')) sm.push('ltLm'); return 'lite' }, rd = P.isReadyForSubMesh, bd = P.bindForSubMesh;
  P.isReadyForSubMesh = function (m, s, i) { if (!this._lt) { this._lt = 1; this.customShaderNameResolve = res; this.disableLighting = true; this.maxSimultaneousLights = 1; for (const k of ['bumpTexture', 'metallicTexture', 'ambientTexture', 'reflectionTexture', 'lightmapTexture', 'metallicReflectanceTexture', 'reflectanceTexture', 'microSurfaceTexture']) if (this[k]) this[k] = null; if (this.clearCoat) { this._cc = this.clearCoat.isEnabled ? 1 : 0; this.clearCoat.isEnabled = false } if (this.subSurface) this.subSurface.isRefractionEnabled = this.subSurface.isTranslucencyEnabled = this.subSurface.isScatteringEnabled = false } return rd.call(this, m, s, i) };
  P.bindForSubMesh = function (w, m, s) { bd.call(this, w, m, s); const e = s.effect; if (!e || !this._lt) return; if (s._a2 === undefined || s._a2e !== e) { s._a2e = e; s._a2 = /#define ALPHATEST\b/.test(e.defines + '') } LT.a2 = s._a2; const g = this._cc ? 1 : Math.max(0, .62 - (this.roughness ?? 1)) * 1.5, L = LT; this._nosun ? e.setFloat3('ltSun', 0, 0, 0) : e.setFloat3('ltSun', L.sun[0], L.sun[1], L.sun[2]); e.setFloat3('ltDir', L.dir[0], L.dir[1], L.dir[2]); e.setFloat3('ltTop', L.top[0], L.top[1], L.top[2]); e.setFloat3('ltBot', L.bot[0], L.bot[1], L.bot[2]); e.setFloat3('ltZen', L.zen[0], L.zen[1], L.zen[2]); e.setFloat3('ltHor', L.hor[0], L.hor[1], L.hor[2]); e.setFloat3('ltFog', L.hor[0], L.hor[1], L.hor[2]); e.setMatrix('ltM', L.smM || MX.IdentityReadOnly); e.setFloat4('ltK', L.smT ? L.smK : 0, L.sm0 || 0, L.sm1 || 1, .0022); e.setTexture('ltSh', L.smT || W.blackT); e.setTexture('ltLm', L.lm || W.blackT); e.setFloat4('ltR', L.nk || 0, W.inProbe ? 0 : 1, G.time % 900, W.wet || 0); e.setFloat4('ltP', g, lerp(.05, .5, this.metallic || 0), L.fog, L.ex); { const k = this._sn || 0, r = W.sq; e.setFloat4('ltSn', G.indoor2 ? 0 : W.sn * k, W.au * k, W.sqh, this === W.sea ? 1 + G.time % 900 : 0); e.setFloat4('ltSr', r[0], r[1], r[2], r[3]) } } };
// края листьев, волос и сеток сглаживаются вместе с остальными краями, а не режутся по точкам
LT.a2c = () => { const E = G.engine, gl = E._gl; for (const k of ['drawElementsType', 'drawArraysType']) { const f = E[k]; E[k] = function (...a) { if (!LT.a2) return f.apply(this, a); LT.a2 = 0; gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); f.apply(this, a); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE) } } };
// свет дня для лёгкого шейдера: вызывается вместе с небом
LT.sky = (zen, hor, sunP) => { const s = W.sun, h = W.hemi, k = s.intensity / Math.PI * 1.12, a = [s.diffuse.r, s.diffuse.g, s.diffuse.b], e = G.scene.environmentIntensity, i = h.intensity * .62; LT.sun = a.map(v => v * k); LT.dir = [sunP.x, sunP.y, sunP.z]; const z = [zen.r, zen.g, zen.b], f = [hor.r, hor.g, hor.b], t = [h.diffuse.r, h.diffuse.g, h.diffuse.b], b = [h.groundColor.r, h.groundColor.g, h.groundColor.b]; LT.top = t.map((v, j) => v * i + (z[j] * .5 + f[j] * .5) * .5 * e); LT.bot = b.map((v, j) => v * i * .8 + f[j] * .2 * e); LT.zen = z; LT.hor = f; LT.ex = G.exposure; LT.fog = G.scene.fogDensity };
// небо рисуется в куб раз в пару секунд, а на экран попадает одной выборкой
LT.skyBox = b => { const S = G.scene, pr = W.probe = new BABYLON.ReflectionProbe('sky', 512, S, false, false); pr.renderList.push(b); pr.refreshRate = 0; pr.position.set(0, 0, 0); b.infiniteDistance = false; const T = pr.cubeTexture; S.customRenderTargets.push(T); W.filterEnv = () => { }; W._envH = -99; const sh = BABYLON.Effect.ShadersStore; sh.skyCVertexShader = 'precision highp float;attribute vec3 position;uniform mat4 worldViewProjection;varying vec3 vD;void main(){vD=position;gl_Position=worldViewProjection*vec4(position,1.);}'; sh.skyCFragmentShader = 'precision mediump float;varying vec3 vD;uniform samplerCube cub;void main(){gl_FragColor=vec4(textureCube(cub,vD*vec3(1.,-1.,-1.)).rgb,1.);}'; const m = new BABYLON.ShaderMaterial('skyC', S, { vertex: 'skyC', fragment: 'skyC' }, { attributes: ['position'], uniforms: ['worldViewProjection'], samplers: ['cub'] }); m.setTexture('cub', T); m.backFaceCulling = false; const q = LT.box = BABYLON.MeshBuilder.CreateBox('skyBox2', { size: 2400 }, S); q.material = m; q.infiniteDistance = true; q.isPickable = false; q.applyFog = false };
// дальний город: каждый дом заодно стоит простой коробкой, поэтому вдали ничего не пропадает
LT.far = () => { const p = [], n = [], c = [], ix = [], uv = [],  R = seeded(9), pal = ['#6d5a4c', '#7c6a5a', '#8b8176', '#5f6063', '#77706a', '#6a4a40', '#85807a', '#59626c'].map(h => VB.col(h)); for (const b of W.statics) { const w = b.x1 - b.x0, d = b.z1 - b.z0; if (b.h < 3.4 || b.pole || b.low || b.nf || w * d < 40 || w > 70 || d > 70) continue; const mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2, pv = b.pv || [(Math.floor(mx / PITCH) + .5) * PITCH, (Math.floor(mz / PITCH) + .5) * PITCH], o = 1, x0 = b.x0 + o, x1 = b.x1 - o, z0 = b.z0 + o, z1 = b.z1 - o, h = b.h * .96, q = b.col || pal[R() * pal.length | 0], F = (P, N) => { const k = p.length / 3; for (const v of P) { p.push(...v); n.push(...N); c.push(q[0], q[1], q[2], 1); uv.push(pv[0], pv[1]) } ix.push(k, k + 2, k + 1, k, k + 3, k + 2) }; F([[x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]], [0, 0, 1]); F([[x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0]], [0, 0, -1]); F([[x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1]], [1, 0, 0]); F([[x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0]], [-1, 0, 0]); F([[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]], [0, 1, 0]) } const m = LT.farM = new BABYLON.Mesh('far', G.scene), v = new BABYLON.VertexData(); v.positions = p; v.normals = n; v.colors = c; v.uvs = uv; v.indices = ix; v.applyToMesh(m); const t = new BABYLON.PBRMaterial('far', G.scene); t.albedoColor = C3.White(); t.metallic = 0; t.roughness = 1; t.backFaceCulling = false; new FarPlugin(t); m.material = t; m.hasVertexAlpha = false; m.isPickable = false; m.freezeWorldMatrix(); LT.farN = ix.length / 3 };
class FarPlugin extends BABYLON.MaterialPluginBase {
  constructor(m) { super(m, 'Far', 206, { FARB: false }); this._enable(true) }
  getClassName() { return 'FarPlugin' } prepareDefinesBeforeAttributes(d) { d._needUVs = true; d.MAINUV1 = true } prepareDefines(d) { d.FARB = true } isCompatible() { return true }
  getUniforms() { return { ubo: [{ name: 'farN', size: 4, type: 'vec4' }], fragment: 'uniform vec4 farN;', vertex: 'uniform vec4 farN;' } } bindForSubMesh(u) { const f = LT.foc || G.focus; u.updateFloat4('farN', W.night || 0, f.x, f.z, (LT.R - 1) * W.far) }
  getCustomCode(t) { return t === 'vertex' ? { CUSTOM_VERTEX_MAIN_END: 'if(distance(uv,farN.yz)<farN.w)gl_Position=vec4(2.,2.,2.,1.);' } : t === 'fragment' ? { CUSTOM_FRAGMENT_UPDATE_ALBEDO: 'float fw=0.,fh=0.;if(abs(vNormalW.y)<.4){vec2 q=vec2((vPositionW.x+vPositionW.z)/2.6,vPositionW.y/3.3),f=fract(q);vec2 w=max(fwidth(q),vec2(.001));vec2 e1=clamp((f-vec2(.24,.28))/w+.5,0.,1.),e2=clamp((vec2(.76,.78)-f)/w+.5,0.,1.);fw=e1.x*e2.x*e1.y*e2.y*(1.-smoothstep(.5,1.1,max(w.x,w.y))*.8);fh=fract(sin(dot(floor(q),vec2(12.98,78.23)))*43758.5);surfaceAlbedo*=mix(1.,.35,fw);}', CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: 'finalEmissive+=vec3(1.,.66,.34)*fw*step(.62,fh)*farN.x*.4;' } : null }
}
// кадр не перебирает тысячи спрятанных сеток
LT.cand = () => { const S = G.scene, set = new Set(W.cull.map(c => c[0])); let L = { data: [], length: 0 }, dirty = 1; LT.dirty = () => { dirty = 1 }; S.onNewMeshAddedObservable.add(LT.dirty); S.onMeshRemovedObservable.add(LT.dirty); S.getActiveMeshCandidates = () => { if (dirty) { dirty = 0; L.data.length = 0; for (const m of S.meshes) if (m !== W.skyBox && (!set.has(m) || m._on !== false)) L.data.push(m); L.length = L.data.length } return L } };
