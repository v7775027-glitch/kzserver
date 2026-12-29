'use strict';
// Фотоповерхности: асфальт, плитка, трава, песок, кирпич, доски, штукатурка, металл. Материалы Poly Haven и ambientCG, CC0
const SURF = { im: {}, L: 8, on: 0 };
SURF.img = n => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { console.log('нет текстуры', n); ok(null) }; i.src = 'models/tex/' + n + '.webp' });
SURF.load = async () => { const K = ['asph', 'conc', 'grass', 'sand', 'soil'], A = await Promise.all([...K, LITE ? 'surf_l' : 'surf'].map(SURF.img)); K.forEach((k, i) => A[i] && (SURF.im[k] = A[i])); const s = A[5], n = LITE ? 256 : 512, L = SURF.L; if (!s) return;
  const c = document.createElement('canvas'); c.width = n; c.height = n * (LITE ? 1 : 3); const g = c.getContext('2d', { willReadFrequently: true }), q = LITE ? 1 : 4, D = new Uint8Array(n * n * L * q);
  for (let l = 0; l < L; l++) { g.drawImage(s, l * n, 0, n, c.height, 0, 0, n, c.height); const d = g.getImageData(0, 0, n, c.height).data, o = l * n * n * q, z = n * n; for (let i = 0; i < z; i++) if (LITE) D[o + i] = d[i * 4]; else { const k = o + i * 4; D[k] = d[i * 4]; D[k + 1] = d[(i + z) * 4]; D[k + 2] = d[(i + 2 * z) * 4]; D[k + 3] = 255 } }
  const E = BABYLON.Constants, t = SURF.t = new BABYLON.RawTexture2DArray(D, n, n, L, LITE ? E.TEXTUREFORMAT_R : E.TEXTUREFORMAT_RGBA, G.scene, true, false, BABYLON.Texture.TRILINEAR_SAMPLINGMODE); t.wrapU = t.wrapV = 1; t.anisotropicFilteringLevel = LITE ? 2 : 6; SURF.on = 1 };
{ const f = W.build; W.build = async l => { await SURF.load(); return f(l) } }
// старый рисунок всё равно выполняется: от его случайных чисел зависит расстановка домов
{ const f = canvasTex; canvasTex = (n, w, h, p, o) => { const i = SURF.im[n]; if (!i) return f(n, w, h, p, o); const z = document.createElement('canvas'); z.width = w; z.height = h; p(z.getContext('2d', { willReadFrequently: true }), w, h); z.width = z.height = 1; delete SURF.im[n]; const e = LITE && !MED ? 512 : 1024; return f(n, e, e, g => { g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, e, e) }, o) } }
// слой, размер и сила узора выбираются по типу детали прямо в вершинах
SURF.vs = `{float t=floor(color.a*16.+.5);vec3 a=abs(normal);bool u=a.y>.7,b=color.r>color.b*2.2;vec2 q=u?position.xz:a.x>a.z?position.zy:position.xy;vec3 k=t==1.?vec3(1.,1.2,1.):t==2.?(b?vec3(2.,1.1,.9):vec3(7.,1.3,.8)):t==3.?vec3(3.,1.4,.8):t==4.?vec3(4.,.88,1.):t==7.?vec3(0.,2.6,.8):t==9.?vec3(7.,1.1,.7):t==10.?vec3(5.,2.2,1.):t==11.?vec3(6.,1.9,1.):t==0.?vec3(0.,2.1,.35):vec3(0.,2.,0.);svU=vec4(q.x/k.y,-q.y/k.y,k.x,k.z);svB=b?1.:0.;}`;
{ const P = DetailPlugin.prototype, code = P.getCustomCode, bind = P.bindForSubMesh; P.getSamplers = function (s) { if (SURF.on) s.push('svT') }; P.bindForSubMesh = function (u) { bind.call(this, u); if (SURF.on) u.setTexture('svT', SURF.t) };
  P.getCustomCode = function (t) { const C = code.call(this, t); if (!C || !SURF.on) return C; if (t === 'vertex') return { ...C, CUSTOM_VERTEX_DEFINITIONS: C.CUSTOM_VERTEX_DEFINITIONS + 'varying vec4 svU;varying float svB;', CUSTOM_VERTEX_MAIN_END: C.CUSTOM_VERTEX_MAIN_END + SURF.vs };
    C.CUSTOM_FRAGMENT_DEFINITIONS += 'varying vec4 svU;varying float svB;uniform highp sampler2DArray svT;vec4 svC;';
    C.CUSTOM_FRAGMENT_MAIN_BEGIN += 'svC=texture(svT,vec3(svU.xy,floor(svU.z+.5)));';
    // кирпич и доски теперь с фотографии, остальному фото добавляет фактуру
    C.CUSTOM_FRAGMENT_UPDATE_ALBEDO = C.CUSTOM_FRAGMENT_UPDATE_ALBEDO.replace('if(dvT==1.)', 'surfaceAlbedo*=mix(1.,pow(svC.r*2.,1.6),svU.w);if(dvT==1.||dvT==4.||dvT==2.&&svB>.5)k=0.;else if(dvT==1.)');
    if (Q0 > 0) C.CUSTOM_FRAGMENT_BEFORE_LIGHTS = '{vec3 a=abs(normalW);bool u=a.y>.7;vec2 m=(svC.gb-.5)*2.*svU.w;normalW=normalize(normalW+(u||a.z>=a.x?vec3(1.,0.,0.):vec3(0.,0.,1.))*m.x+(u?vec3(0.,0.,1.):vec3(0.,1.,0.))*m.y);}' + C.CUSTOM_FRAGMENT_BEFORE_LIGHTS.replace('dvT==2.', 'dvT==2.&&svB<.5');
    return C } }
// полы: паркет, плитка или бетон по цвету и месту
SURF.floor = (id, c) => { if (['ware', 'gang', 'fact', 'hotel', 'club', 'cine', 'arc', 'theat', 'aqua', 'tv'].includes(id)) return 7; const [r, g, b] = VB.col(c); return r > b * 2.2 ? 10 : r + g + b > 1 ? 11 : 7 };
// «Лайт»: днём солнце сильнее рассеянного света, тени глубже, дымка тоньше
if (LITE) { const f = W.updateSky; W.updateSky = q => { f(q); const d = (1 - (W.night || 0)) * (1 - G.rain * .7), t = lerp(1, .62, d); LT.top = LT.top.map((v, i) => v * t * 1); LT.bot = LT.bot.map((v, i) => v * lerp(1, .74, d)); LT.sun = LT.sun.map((v, i) => v * lerp(1, [1.02, 1.04, 1.04][i], d)); LT.top0 = [LT.top, LT.bot]; LT.fog *= lerp(1, .66, d) } }
