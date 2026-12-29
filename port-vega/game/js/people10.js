'use strict';
// 10.0, люди: у каждого свои одежда, волосы, рост и походка; ровная кожа и мягкий свет на теле; шаг без рывков, ноги стоят на ступенях
const PL = {
  // модель: средняя яркость верха и низа, высота пояса от рта (м), 1 — костюм одного цвета
  D: { marko: [.036, .024, -.62], casual: [.038, .2, -.55], hero: [.042, .003, -.62], eric: [.39, .0065, -.6], nathan: [.415, .05, -.58], bizman: [.155, .147, -.6, 1], carla: [.041, .143, -.55], claudia: [.63, .48, -.55], sophia: [.64, .127, -.55], bobby: [.19, .118, -.56] },
  top: { m: ['.613,.601,.576', '.045,.06,.103', '.021,.022,.024', '.156,.054,.054', '.07,.11,.08', '.143,.168,.199', '.311,.256,.187', '.149,.248,.348', '.34,.16,.11', '.281,.281,.293', '.456,.381,.195', '.105,.185,.185'], f: ['.665,.634,.603', '.328,.111,.123', '.021,.022,.026', '.136,.198,.334', '.433,.272,.309', '.115,.202,.164', '.506,.426,.289', '.211,.124,.248', '.304,.31,.329', '.408,.203,.141', '.221,.357,.395'] },
  bot: ['.02,.03,.06', '.015,.016,.02', '.075,.095,.15', '.2,.16,.11', '.06,.065,.07', '.085,.075,.045', '.3,.28,.25'],
  suit: ['.03,.035,.055', '.02,.021,.024', '.14,.15,.16', '.1,.075,.055', '.06,.075,.12'],
  hair: ['.012,.009,.008', '.035,.018,.01', '.09,.045,.02', '.2,.12,.05', '.14,.035,.014', '.3,.3,.31'],
  c: s => s.split(',').map(Number), O: [0, 0, 0]
};
PL.D.casual.o = 1;
PL.make = p => {
  const R = seeded(p.id * 7919 + 13), D = PL.D[p.ch], q = p.rig.pl = { g: p.gender === 'f' ? 1 : 0 }; for (let i = 0; i < 4; i++) R();
  q.old = p.kind === 'civ' && !p.hostage && R() < .16 ? 1 : 0; q.pace = .92 + R() * .16; q.arm = .75 + R() * .55; q.sway = q.g ? .055 + R() * .04 : .018 + R() * .02; q.lean = (R() - .4) * .05; q.side = R() < .5 ? 1 : -1; q.ph = R() * 6.28; q.wide = R();
  if (D && p.look?.wear) { [q.T, q.B] = p.look.wear.map(PL.c); return q }
  if (!D || p === G.player || p.look || p.keep && p.name && p.st7) return q;
  const L = PL.top[q.g ? 'f' : 'm'], pk = a => PL.c(a[R() * a.length | 0]); if (R() < .86) { q.T = pk(D[3] ? PL.suit : L); q.B = D[3] ? q.T : R() < .75 ? pk(PL.bot) : null } if (q.old) q.H = PL.c('.42,.42,.43'); else if (R() < .6) q.H = PL.c(PL.hair[R() * 5 | 0]);
  const tn = .9 + R() * .2; q.S = [tn, tn * (.97 + R() * .05), tn * (.95 + R() * .08)]; const h = (.955 + R() * .085) * (q.old ? .97 : 1), w = .96 + R() * .1; q.h = h; p.rig.root.scaling.set(p.rig.scale * h * w, p.rig.scale * h, p.rig.scale * h * w); return q
};
class LookPlugin extends BABYLON.MaterialPluginBase {
  constructor(m, o = {}) { super(m, 'Look10', 229, { LOOK10: false, LKCL: false, LKHR: false }); this.o = o; this.registerForExtraEvents = true; this._enable(true) }
  getClassName() { return 'LookPlugin' } prepareDefines(d) { d.LOOK10 = true; d.LKCL = !!this.o.cloth; d.LKHR = !!this.o.hair } isCompatible() { return true }
  getUniforms() { const u = ['lkA', 'lkT', 'lkB', 'lkH', 'lkS', 'lkR', 'lkE']; return { ubo: u.map(name => ({ name, size: 4, type: 'vec4' })), fragment: u.map(n => `uniform vec4 ${n};`).join('') } }
  hardBindForSubMesh(u, sc, en, sm) { const r = sm.getMesh()._rg, b = r && FACE.base(r), q = r?.pl, D = r && PL.D[r.ch]; if (!b) { u.updateFloat4('lkA', 0, 0, 0, 0); return } const O = PL.O, T = q?.T || O, B = q?.B || O, H = q?.H || O, S = q?.S; u.updateFloat4('lkA', b.m[0], b.m[1], b.z, b.m[2]); u.updateFloat4('lkT', T[0], T[1], T[2], q?.T && D ? 1 : 0); u.updateFloat4('lkB', B[0], B[1], B[2], q?.B && D ? 1 : 0); u.updateFloat4('lkH', H[0], H[1], H[2], q?.H ? 1 : 0); S ? u.updateFloat4('lkS', S[0], S[1], S[2], 0) : u.updateFloat4('lkS', 1, 1, 1, 0); u.updateFloat4('lkR', D ? D[0] : 1, D ? D[1] : 1, D ? D[2] : -.6, D && D.o ? 1 : 0); u.updateFloat4('lkE', b.e[0], b.e[1], b.e[2], b.g ? 0 : 1) }
  getCustomCode(t) { return t === 'vertex' ? { CUSTOM_VERTEX_DEFINITIONS: 'varying vec3 vLK;', CUSTOM_VERTEX_MAIN_END: 'vLK=position;' } : { CUSTOM_FRAGMENT_DEFINITIONS: 'varying vec3 vLK;float lkSk=0.;', CUSTOM_FRAGMENT_UPDATE_ALBEDO: `
if(lkA.w>0.){vec3 q=(vLK-lkA.xyz)/lkA.w;float lm=dot(surfaceAlbedo,vec3(.3,.55,.15)),rb=surfaceAlbedo.r/(surfaceAlbedo.b+.012);
lkSk=smoothstep(1.25,1.6,rb)*smoothstep(.015,.05,lm);
#ifdef LKCL
lkSk=0.;
#endif
#ifdef LKHR
lkSk=0.;if(lkH.w>.5)surfaceAlbedo=lkH.rgb*clamp(.55+lm*18.,.6,1.7);
#else
if(q.y<.0||q.z<-.02&&q.y<.02){float cl=1.-lkSk;
#ifndef LKCL
cl*=1.-smoothstep(.6,.66,abs(q.x))*step(-.4,q.y);cl*=1.-smoothstep(-.1,-.06,q.y);
#endif
float w=smoothstep(lkR.z-.004,lkR.z+.004,q.y),sh=smoothstep(-1.42,-1.38,q.y);
if(lkT.w>.5)surfaceAlbedo=mix(surfaceAlbedo,lkT.rgb*clamp(pow(lm/lkR.x,.6),.35,1.7),cl*w);
if(lkB.w>.5)surfaceAlbedo=mix(surfaceAlbedo,lkB.rgb*clamp(pow(lm/lkR.y,.6),.35,1.7),cl*(1.-w)*sh);}
else if(lkH.w>.5&&q.y>.035){float hr=(1.-smoothstep(.035,.085,lm))*(1.-smoothstep(.045,.075,length(vec2(abs(vLK.x-lkE.x)-lkE.z,vLK.y-lkE.y)/lkA.w)));surfaceAlbedo=mix(surfaceAlbedo,lkH.rgb*clamp(.6+lm*14.,.6,1.6),hr);}
#endif
surfaceAlbedo*=mix(vec3(1.),lkS.rgb*mix(1.,min(1.,.33/max(lm,.01)),.8),lkSk);
if(lkE.w>.5&&q.z>.04){vec2 e=vec2(abs(vLK.x-lkE.x)-lkE.z,vLK.y-lkE.y)/lkA.w;float g=1.-smoothstep(.0009,.0017,length(e-vec2(.0012,.0022)));surfaceAlbedo=mix(surfaceAlbedo,vec3(.95),g*.75);}
}
` } }
}
{ const f = FACE.on; FACE.on = r => { f(r); if (!FACE.D[r.ch]) return r; for (const m of r.meshes) { const a = m.material; if (!a || a._lkp || /Eye|glass|lash|brow|must/i.test(a.name) && !/Eyewear0/.test(a.name)) continue; const hair = /hair/i.test(a.name), cloth = /Outfit_(Top|Bottom)|look/i.test(a.name); if (/Footwear|shoes|Hat/i.test(a.name)) continue; a._lkp = new LookPlugin(a, { hair, cloth }) } return r } }
// ---------- «Лайт»: свет на людях считается по пикселям, мягко заворачивает за край; кожа без рыжины
if (LITE) {
  LT.fs = LT.fs.replace('uniform vec4 ltSr;', 'uniform vec4 ltSr;\nuniform highp vec3 ltSun;uniform highp vec3 ltDir;uniform highp vec3 ltTop;uniform highp vec3 ltBot;uniform highp vec3 ltHor;uniform highp vec3 ltZen;')
    .replace('vec3 c=surfaceAlbedo*(ltL+ltS*sh)+ltE.rgb+finalEmissive;', `
#if defined(NUM_BONE_INFLUENCERS)&&NUM_BONE_INFLUENCERS>0
vec3 pN=normalize(vNormalW),pV=normalize(vEyePosition.xyz-vPositionW);float nl=dot(pN,ltDir),nv0=clamp(dot(pN,pV),0.,1.),rim=pow(1.-nv0,3.);
#ifdef LOOK10
float sk0=lkSk;
#else
float sk0=0.;
#endif
vec3 wr=max(vec3(nl)+vec3(.34,.2,.14)*(.35+sk0*.65),0.)/(vec3(1.)+vec3(.34,.2,.14)*(.35+sk0*.65));
vec3 amb=mix(ltBot,ltTop,pN.y*.5+.5);
vec3 c=surfaceAlbedo*(amb*1.12+ltSun*wr*mix(sh,1.,.12))+ltHor*rim*(.05+.1*pN.y+.05)*(1.-sk0*.4)+finalEmissive;
{vec3 hh=normalize(ltDir+pV);float sp=pow(max(dot(pN,hh),0.),mix(14.,26.,sk0));c+=ltSun*sp*mix(.006,.03,sk0)*sh;}
#else
vec3 c=surfaceAlbedo*(ltL+ltS*sh)+ltE.rgb+finalEmissive;
#endif`)
    .replace('gl_FragColor=vec4(sqrt(c),alpha);', '\n#if defined(LOOK10)\n{float l=dot(c,vec3(.3,.59,.11));vec3 s=mix(vec3(l),c,.74);s=mix(s,sqrt(max(s,0.))*sqrt(l+.02)*1.02,.3);c=mix(c,s,lkSk);}\n#endif\ngl_FragColor=vec4(sqrt(c),alpha);');
}
{ const f = FacePlugin.prototype.getCustomCode; FacePlugin.prototype.getCustomCode = function (t) { const o = f.call(this, t); if (t !== 'vertex') { o.CUSTOM_FRAGMENT_DEFINITIONS = o.CUSTOM_FRAGMENT_DEFINITIONS.replace('vec3(.74,.66,.62)', 'vec3(.9,.86,.86)').replace('vec3(.96,.92,.9)', 'vec3(1.,.97,.96)'); o.CUSTOM_FRAGMENT_UPDATE_ALBEDO = o.CUSTOM_FRAGMENT_UPDATE_ALBEDO.replace('vec3(1.02,.74,.66)', 'vec3(1.02,.88,.83)') } return o } }
// ---------- движения: шаг, бег и смена хода без рывков
PL.PH = { Walk: .44, CuffedWalk: .44, RifleWalk: .44, Jog: .35, RifleJog: .35, Run: .31 };
PL.phase = p => (p.ct / RIG.A.clips[p.clip].dur - PL.PH[p.clip]) * 6.2832;
{ const f = Person.prototype.play; Person.prototype.play = function (c, fade) { const a = this.clip, A = PL.PH; if (a !== c && A[a] && A[c] && RIG.A.clips[a]) { const k = ((this.ct / RIG.A.clips[a].dur - A[a] + A[c]) % 1 + 1) % 1; f.call(this, c, fade ?? .28); this.ct = k * RIG.A.clips[c].dur; return } f.call(this, c, fade ?? (A[a] && c === 'Idle' ? .3 : undefined)) } }
{ const f = Person.prototype.loco; Person.prototype.loco = function (dt) { f.call(this, dt); if (this.clip === 'Idle' && !this.car && this._tw > .5 && this !== G.player) this.play('Walk', .2) } }
{ const f = Person.prototype.speedOf; Person.prototype.speedOf = function () { const v = f.call(this); return PL.PH[this.clip] ? this.clip === 'Walk' && Math.abs(this.v) < .25 ? .55 : v * (this.rig.pl?.pace || 1) / (this.rig.pl?.h || 1) : v } }
PL.q = [new QT, new QT, new QT, new QT];
// поворот кости вокруг осей всего тела: вправо-влево, вперёд-назад, набок
PL.turn = (nd, root, yaw, pitch, roll) => { if (!nd) return; const [a, b, c, d] = PL.q; a.copyFromFloats(0, 0, 0, 1); const ch = PL.ch ||= []; ch.length = 0; for (let p = nd.parent; p && p !== root; p = p.parent) ch.push(p); for (let i = ch.length; i--;) { const r = ch[i].rotationQuaternion; if (r) a.multiplyToRef(r, a) } QT.RotationYawPitchRollToRef(yaw, pitch, roll, b); a.conjugateToRef(c); c.multiplyToRef(b, d); d.multiplyToRef(a, d); d.multiplyToRef(nd.rotationQuaternion, nd.rotationQuaternion) };
PL.STAND = { Idle: 1, Talk: 1, Phone: 1, RadioIdle: 1, Fold: 1 };
PL.body = (p, dt) => {
  const r = p.rig, q = r.pl || PL.make(p), N = r.nodes, I = PL.I ||= Object.fromEntries(RIG.A.bones.map((b, i) => [b, i])), n = k => N[I[k]], T = PL.turn, root = r.root; if (!r._p10) return; r._p10 = 0;
  const dh = dt > 0 ? wrap(p.h - (p._h0 ?? p.h)) / dt : 0; p._h0 = p.h; p._tr = damp(p._tr || 0, clamp(dh, -5, 5), 7, dt); p._tw = Math.abs(p._tr) > 1.1 && Math.abs(p.v) < .25 ? (p._tw || 0) + dt * 6 : 0; const ac = dt > 0 ? (p.v - (p._v0 ?? p.v)) / dt : 0; p._v0 = p.v; p._ac = damp(p._ac || 0, clamp(ac, -8, 8), 6, dt);
  if (p.down || p.car || p.one && !p.one.up) return; const st = PL.STAND[p.clip] || 0, wk = PL.PH[p.clip] && Math.abs(p.v) > .2 ? 1 : 0; q.st = damp(q.st || 0, st, 6, dt); q.wk = damp(q.wk || 0, wk, 6, dt);
  // стойка: ноги ближе, вес на одной ноге, плечи и бёдра в разные стороны
  if (q.st > .03) { const k = q.st, a = -k * (q.g ? .125 : .115 + .045 * q.wide), t = Math.sin(G.time * .23 + q.ph), w = k * .035 * (t > 0 ? Math.min(1, t * 3) : Math.max(-1, t * 3)); T(n('hips'), root, 0, 0, w); T(n('thighL'), root, 0, 0, a - w * 1.2); T(n('thighR'), root, 0, 0, -a - w * 1.2); T(n('footL'), root, 0, 0, -a * .8); T(n('footR'), root, 0, 0, a * .8); T(n('spine1'), root, 0, 0, -w * 1.5); T(n('spine3'), root, k * .05 * Math.sin(G.time * .31 + q.ph * 2), 0, w * .4) }
  if (q.wk > .03) { const run = Math.abs(p.v) > 2.4, ph = PL.phase(p), s = Math.sin(ph), c = Math.cos(ph), k = q.wk, tl = clamp(-p._tr * Math.abs(p.v) * .028, -.24, .24) * k; T(n('hips'), root, c * .05 * k, 0, tl + s * q.sway * k * (run ? .5 : 1)); T(n('spine1'), root, -c * .07 * k, clamp(p._ac * .02, -.1, .14) * k + q.lean * k, -s * q.sway * k * .9); if (!p.aim && !p.up && !p.one && p.clip === 'Walk') { const e = (q.arm - 1) * .3 * k; T(n('armL'), root, 0, c * e, 0); T(n('armR'), root, 0, -c * e, 0) } }
  if (q.old && !p.aim) { const k = 1; T(n('spine1'), root, 0, .13 * k, 0); T(n('spine3'), root, 0, .13 * k, 0); T(n('neck'), root, 0, -.16 * k, 0) }
};
// стопы на ступенях, бордюрах и склонах
PL.feet = (p, dt) => {
  const r = p.rig, I = PL.I, N = r.nodes; if (!I || p.car || p.down || p.roof || p.yo) return; const y0 = p.y, s = Math.sin(p.h), c = Math.cos(p.h), o = p._ft ||= [0, 0, 0], run = Math.abs(p.v) > 2.4; const g = [0, 0], S = r.root.scaling.y; let any = 0;
  for (let i = 0; i < 2; i++) { const f = N[I[i ? 'footR' : 'footL']]; if (!f) return; f.computeWorldMatrix(true); const P = f.getAbsolutePosition(); const d = groundY(P.x, P.z, y0) - y0; g[i] = Math.abs(d) < .36 ? d : 0; if (Math.abs(g[i]) > .015) any = 1 } const k = run ? .4 : 1; o[0] = damp(o[0], g[0] * k, 16, dt); o[1] = damp(o[1], g[1] * k, 16, dt); const lo = Math.min(o[0], o[1], 0); o[2] = damp(o[2], lo, 14, dt); if (Math.abs(o[0]) + Math.abs(o[1]) + Math.abs(o[2]) < .012) return;
  r.hip.position.y += o[2] / S; for (let i = 0; i < 2; i++) { const up = clamp((o[i] - o[2]) / S, 0, .42); if (up < .008) continue; const L = .92, a = Math.acos(clamp(1 - up / L, -1, 1)); const e = i ? 'R' : 'L'; PL.turn(N[I['thigh' + e]], r.root, 0, -a, 0); PL.turn(N[I['shin' + e]], r.root, 0, a * 2, 0); PL.turn(N[I['foot' + e]], r.root, 0, -a, 0) }
};
{ const f = Rig.prototype.pose, R0 = Object.getPrototypeOf(Rig.prototype), O = Object.prototype.hasOwnProperty.call(R0, 'pose') ? R0 : Rig.prototype, g = O.pose; O.pose = function (...a) { this._p10 = 1; return g.apply(this, a) } }
{ const f = Person.prototype.render; Person.prototype.render = function (dt) { if (!this.rig.pl) PL.make(this); f.call(this, dt); if (!this.rig._v || this.hidden) return; const d = Math.max(Math.abs(this.x - G.cam.x), Math.abs(this.z - G.cam.z)); if (d < (LITE ? 20 : 34)) { const on = this.rig._p10; PL.body(this, dt); if (on && (this === G.player || d < (LITE ? 7 : 16))) PL.feet(this, dt) } } }
