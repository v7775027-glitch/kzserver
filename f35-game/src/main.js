import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { STAR_DIR, bakeSky, makeStars, makeStar, makePlanet, makeDust, makeHaze } from './sky.js';
import { RockField } from './rocks.js';
import { Jet } from './jet.js';
import { Particles, Waves, Bolts, CinemaShader } from './fx.js';
import { Sound } from './audio.js';

const $ = (id) => document.getElementById(id), { clamp, lerp, damp, smoothstep } = THREE.MathUtils, rnd = (a, b) => a + Math.random() * (b - a);
const TOUCH = matchMedia('(pointer:coarse)').matches; document.body.classList.toggle('touch', TOUCH);

// ───────── Рендер
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
let ratio = Math.min(devicePixelRatio || 1, TOUCH ? 1.25 : 1.5);
const ROCKS = { n: TOUCH ? 150 : 380 };
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x0b1a30, 0.0031);
const camera = new THREE.PerspectiveCamera(62, 1, 0.5, 6000);
const sky = bakeSky(renderer, TOUCH ? 512 : 1024);
scene.background = sky.background; scene.environment = sky.envMap; scene.environmentIntensity = 0.62;

// Далёкая звезда светит из глубины кадра навстречу камере: даёт контур, остальные источники раскрывают объём
const L = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); return l; };
L(0xffdcb8, 2.3, STAR_DIR.x * 10, STAR_DIR.y * 10, STAR_DIR.z * 10);
L(0x4d9dff, 2.4, -9, 2.5, -4.5);
L(0xb9d2ff, 0.8, -3, 7, 9);

const far = new THREE.Group(); scene.add(far);
const stars = makeStars(TOUCH ? 2200 : 4200), star = makeStar(), planet = makePlanet(renderer); far.add(stars, star, planet);
const dust = makeDust(TOUCH ? 500 : 1000), haze = makeHaze(TOUCH ? 5 : 16); scene.add(dust, haze);

const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: TOUCH ? 2 : 4 });
const composer = new EffectComposer(renderer, target);
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.5, 0.55, 1.0), cinema = new ShaderPass(CinemaShader(TOUCH ? 8 : 24, TOUCH ? 4 : 7));
bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace(/gl_FragColor = ([^;]+);/, 'vec4 o = $1; float k = o.r + o.g + o.b; gl_FragColor = (k >= 0. && k < 1e4) ? min(o, 14.) : vec4(0.);');
cinema.uniforms.tRays.value = bloom.renderTargetsVertical[2].texture; // лучи берём из уже размытых ярких областей
composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(cinema); composer.addPass(new OutputPass());

const fire = new Particles(scene, TOUCH ? 260 : 900, true, TOUCH ? 150 : 300), sparks = new Particles(scene, TOUCH ? 400 : 1200, false), waves = new Waves(scene), bolts = new Bolts(scene);
const blast = new THREE.PointLight(0xff8a45, 0, 160, 1.4); scene.add(blast);
const sound = new Sound(), hudc = $('hudc'), hx = hudc.getContext('2d');

let W = 1, H = 1, limX = 20, limY = 10.5, portrait = 0, hdpr = 1;
function resize() {
  W = innerWidth; H = innerHeight; camera.aspect = W / H; portrait = smoothstep(1.35 - W / H, 0, 0.9);
  renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); composer.setPixelRatio(ratio); composer.setSize(W, H);
  { const k = 2; bloom.setSize(W * ratio / k, H * ratio / k); } // свечение считаем в половинном разрешении
  hdpr = Math.min(devicePixelRatio || 1, TOUCH ? 1.5 : 2); hudc.width = W * hdpr; hudc.height = H * hdpr;
  limX = lerp(20, 9, portrait); limY = lerp(10.5, 13, portrait);
  const ph = H * ratio / (2 * Math.tan(THREE.MathUtils.degToRad(31))); fire.m.uniforms.h.value = sparks.m.uniforms.h.value = ph; stars.material.uniforms.dpr.value = ratio * 1.25; cinema.uniforms.asp.value = W / H;
}
let dirty = false; // размер меняем только перед отрисовкой кадра: так экран не мигает чёрным
addEventListener('resize', () => { if (innerWidth !== W || innerHeight !== H) dirty = true; }); resize();
$('gl').addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (mode === 'play') pause(true); });
$('gl').addEventListener('webglcontextrestored', () => location.reload());

// ───────── Состояние
let rocks, jet, mode = 'load', time = 0, best = 0; try { best = +localStorage.getItem('f35-best') || 0; } catch {}
const S = {}, P = { x: 0, y: 0, vx: 0, vy: 0, roll: 0, pitch: 0, yaw: 0 }, aim = new THREE.Vector3(0, 0, -1), aimPt = new THREE.Vector3(), cam = { trauma: 0, fov: 62, k: 0, roll: 0 };
const floats = [], FX = TOUCH ? 0.55 : 1; let blastT = 0, slow = 1;
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
$('best').textContent = best.toLocaleString('ru');

function reset() {
  Object.assign(S, { hp: 100, fuel: 1, score: 0, kills: 0, combo: 0, comboT: 0, bestCombo: 1, t: 0, cool: 0, inv: 2.5, hurt: 0, triple: 0, roll: 0, rollDir: 1, rollCd: 0, sector: 1, spawnF: 0, spawnS: 1.5, boss: null, locked: null, burnt: false, speed: 72, alarm: 0, dead: 0, side: 1, over: false });
  Object.assign(P, { x: 0, y: 0, vx: 0, vy: 0 }); floats.length = 0; slow = 1;
  rocks.list = rocks.list.filter((a) => !a.threat && !a.pick && Math.hypot(a.pos.x, a.pos.y) > 34); jet.root.visible = true; for (const o of orbs) o.on = o.m.visible = false;
}
const mult = () => Math.min(8, 1 + Math.floor(S.combo / 4));

// ───────── Ремонтные и оружейные капсулы
const orbs = [0, 1].map((kind) => { const m = new THREE.Group(), c = kind ? new THREE.Color(0.25, 0.75, 1) : new THREE.Color(0.3, 1, 0.5);
  m.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 0), new THREE.MeshPhysicalMaterial({ color: 0x223, emissive: c, emissiveIntensity: 3.2, roughness: 0.15, clearcoat: 1, flatShading: true })));
  for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.06, 8, 40), new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(2.4), fog: false })); r.rotation.x = i * 1.57; m.add(r); }
  m.visible = false; scene.add(m); return { m, kind, on: false }; });

// ───────── Метеориты
function ambient(z = rnd(-430, -400)) { // плотный фон вокруг коридора полёта
  const a = rnd(0, 6.283), r = 30 + Math.pow(Math.random(), 0.75) * 190;
  const big = Math.random() < 0.09; const s = big ? rnd(7, 15) : 0.5 + Math.pow(Math.random(), 2.4) * 4.2; const R = r + s * 2;
  const o = rocks.add({ r: s, hp: Math.ceil(s * 1.6), max: Math.ceil(s * 1.6), heat: Math.random() < 0.35 ? rnd(0.5, 1) : rnd(0, 0.22), spin: rnd(-1.6, 1.6) / Math.sqrt(s) });
  if (o) { o.pos.set(Math.cos(a) * R, Math.sin(a) * R * 0.72, z); o.vel.set(rnd(-3, 3), rnd(-2, 2), rnd(-8, 14)); }
}
function threat(side) {
  const u = Math.random(), s = u < 0.52 ? rnd(1.1, 1.9) : u < 0.87 ? rnd(2.2, 3.4) : rnd(4, 5.6), hp = s < 2 ? 1 : s < 3.6 ? 3 : 7;
  const o = rocks.add({ r: s, hp, max: hp, threat: true, heat: rnd(0.55, 0.95), spin: rnd(-3.2, 3.2) / Math.sqrt(s) }); if (!o) return;
  const lead = Math.random() < 0.6, tx = lead ? P.x + rnd(-5, 5) : rnd(-limX, limX), ty = lead ? P.y + rnd(-3.5, 3.5) : rnd(-limY, limY);
  if (side) { // диагональный заход слева или справа
    o.pos.set(side * rnd(110, 190), rnd(-26, 34), rnd(-300, -210)); const T = -o.pos.z / (S.speed + 26); o.vel.set((tx - o.pos.x) / T, (ty - o.pos.y) / T, 26); o.diag = side;
  } else { o.pos.set(lerp(tx, rnd(-44, 44), 0.5), lerp(ty, rnd(-24, 24), 0.5), -400); o.vel.z = rnd(4, 26 + S.sector * 5); const T = 400 / (S.speed + o.vel.z); o.vel.x = (tx - o.pos.x) / T; o.vel.y = (ty - o.pos.y) / T; }
}
function boss() {
  const hp = 40 + S.sector * 14, o = rocks.add({ r: 13, hp, max: hp, threat: true, boss: true, heat: 1, spin: 0.35 }); if (!o) return;
  o.pos.set(rnd(-10, 10), rnd(-4, 6), -420); o.vel.z = -S.speed + 34; S.boss = o; message('Гигант на курсе', 'Уничтожьте ядро до столкновения'); sound.sector();
}
function explode(a, size) {
  const k = size / 5, p = a.pos, n = Math.min(1.7, 0.45 + k * 0.55), flow = S.speed * 0.25;
  for (let i = 0; i < 16 * n * FX; i++) { v1.randomDirection(); const s = rnd(2, 11) * (0.6 + k); fire.emit(p.x + v1.x * size * 0.4, p.y + v1.y * size * 0.4, p.z + v1.z * size * 0.4, v1.x * s, v1.y * s, v1.z * s + flow, rnd(1.6, 3.2), rnd(0.45, 1.1), 0.22, size * rnd(1.3, 2.7), rnd(0.35, 0.95), 1.3, 2.2); }
  for (let i = 0; i < 34 * n * FX; i++) { v1.randomDirection(); const s = rnd(14, 62) * (0.7 + k * 0.4); sparks.emit(p.x, p.y, p.z, v1.x * s, v1.y * s, v1.z * s + flow, 7, 3.2, 1, rnd(0.25, 0.75), rnd(0.4, 1.4), 0, 1.5); }
  fire.emit(p.x, p.y, p.z, 0, 0, flow, 7, 4.6, 2.6, size * 5, 0.16, 0.5, 0);
  waves.spawn(p, size * 5.5, 0.55 + k * 0.25, 0xff7a3a, 2.4);
  for (let i = 0; i < Math.min(16, 5 + size * 1.5); i++) { // раскалённые осколки
    const o = rocks.add({ r: size * rnd(0.09, 0.26), debris: true, life: rnd(1.1, 2.4), heat: 2.4, spin: rnd(-12, 12), kind: a.kind, born: 1 }); if (!o) break;
    v1.randomDirection(); o.pos.copy(p).addScaledVector(v1, size * 0.5); o.vel.copy(v1).multiplyScalar(rnd(8, 30)); o.vel.z -= S.speed * 0.6; }
  blast.position.copy(p); blast.position.z += size * 1.5; blastT = 1; blast.userData.k = Math.min(1800, 250 + size * 420, 14 + p.distanceToSquared(jet.root.position) * 1.6);
  sound.boom(clamp(size / 8, 0, 1), clamp((p.x - P.x) / 30, -1, 1));
  cam.trauma = Math.min(1, cam.trauma + clamp(size * 7 / Math.max(22, p.distanceTo(jet.root.position)), 0, 0.75));
}
function kill(a, byShot) {
  a.dead = true; explode(a, a.r); if (a === S.boss) { S.boss = null; cam.trauma = 1; fxFlash = 0.25; message('Гигант расколот', `Сектор ${S.sector + 1}`); S.sector++; S.nextBoss = S.t + 45; for (let i = 0; i < 5; i++) { const o = rocks.add({ r: rnd(2, 3.4), hp: 3, max: 3, threat: true, heat: 1.1, born: 1 }); if (o) { o.pos.copy(a.pos).add(v1.randomDirection().multiplyScalar(8)); o.vel.set(rnd(-14, 14), rnd(-9, 9), rnd(-20, 10)); } } }
  if (!byShot) return;
  S.kills++; S.combo++; S.comboT = 3; const m = mult(); S.bestCombo = Math.max(S.bestCombo, m); const pts = Math.round((a.boss ? 2500 : 50 + a.r * 45)) * m; S.score += pts; S.fuel = Math.min(1, S.fuel + 0.035);
  floats.push({ p: a.pos.clone(), t: 0, s: '+' + pts, big: m > 1 || a.boss });
  if (a.r > 3.8 && !a.boss) for (let i = 0; i < 3; i++) { const s = a.r * rnd(0.28, 0.42), o = rocks.add({ r: s, hp: 1, max: 1, threat: true, heat: 1.15, kind: a.kind, born: 1, spin: rnd(-5, 5) }); if (o) { v1.randomDirection(); o.pos.copy(a.pos).addScaledVector(v1, a.r * 0.6); o.vel.copy(v1).multiplyScalar(10); o.vel.z += 6; } }
  const need = S.hp < 55 ? 0.13 : 0.05; if (Math.random() < need) orb(0, a.pos); else if (Math.random() < 0.045) orb(1, a.pos); else if (a.boss) orb(0, a.pos);
}
function orb(k, p) { const o = orbs[k]; if (o.on) return; o.on = o.m.visible = true; o.m.position.copy(p); o.m.position.x = clamp(p.x, -limX, limX); o.m.position.y = clamp(p.y, -limY, limY); }
let fxFlash = 0;
function hurt(d, p) {
  if (S.inv > 0 || S.roll > 0) return false;
  S.hp = Math.max(0, S.hp - d); S.inv = 0.9; S.hurt = 1; S.combo = 0; cam.trauma = 1; sound.damage(); navigator.vibrate?.(80);
  if (S.hp <= 0) { S.hurt = 0.35; die(); } return true;
}
function die() {
  S.dead = 0.001; explode({ pos: jet.root.position, kind: 0 }, 5); explode({ pos: v2.copy(jet.root.position).setZ(-3).clone(), kind: 1 }, 4); jet.root.visible = false; slow = 0.28; fxFlash = 0.3; sound.boom(1, 0); sound.engine(false, 0);
}
function gameOver() {
  S.over = true; mode = 'over'; slow = 1; document.body.classList.remove('play'); const rec = S.score > best; if (rec) { best = S.score; try { localStorage.setItem('f35-best', best); } catch {} }
  $('new').hidden = !rec; $('oScore').textContent = S.score.toLocaleString('ru'); $('oKills').textContent = S.kills; $('oCombo').textContent = '×' + S.bestCombo; $('oBest').textContent = $('best').textContent = best.toLocaleString('ru'); $('over').hidden = false; overAt = performance.now();
}
let overAt = 0;
function message(a, b) { const m = $('msg'); m.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; m.append(s); } m.classList.remove('show'); void m.offsetWidth; m.classList.add('show'); }

// ───────── Управление
const keys = new Set(), stick = { x: 0, y: 0, id: null, ox: 0, oy: 0 }, btn = { fire: false, boost: false }, taps = {};
const USED = /^(Key[WASDPMR]|Arrow|Space|Shift|Enter|Escape)/;
addEventListener('keydown', (e) => {
  if (!USED.test(e.code) || e.ctrlKey || e.metaKey) return; if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys.add(e.code);
  const go = e.code === 'Enter' || e.code === 'Space';
  if (e.code === 'KeyM') mute(); else if (e.code === 'KeyP' || e.code === 'Escape') pause(mode === 'play');
  else if (mode === 'menu' && go) { e.preventDefault(); start(); } else if (mode === 'over' && (go || e.code === 'KeyR') && performance.now() - overAt > 500) { e.preventDefault(); start(); } else if (mode === 'pause' && go) { e.preventDefault(); pause(false); }
  const d = /^(KeyA|ArrowLeft)$/.test(e.code) ? -1 : /^(KeyD|ArrowRight)$/.test(e.code) ? 1 : 0;
  if (d && mode === 'play') { const n = performance.now(); if (n - (taps[d] || 0) < 260 && S.rollCd <= 0 && !S.dead) { S.roll = 0.55; S.rollDir = d; S.rollCd = 1.1; sound.roll(); } taps[d] = n; }
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); btn.fire = btn.boost = false; });
document.addEventListener('visibilitychange', () => document.hidden && pause(true));
addEventListener('contextmenu', (e) => e.preventDefault());
const zone = $('zone'), knob = $('knob'), stickEl = $('stick');
zone.addEventListener('pointerdown', (e) => { if (stick.id !== null) return; stick.id = e.pointerId; try { zone.setPointerCapture(e.pointerId); } catch {} stick.ox = e.clientX; stick.oy = e.clientY; Object.assign(stickEl.style, { left: e.clientX + 'px', top: e.clientY + 'px', bottom: 'auto', margin: '-66px' }); });
zone.addEventListener('pointermove', (e) => { if (e.pointerId !== stick.id) return; let x = (e.clientX - stick.ox) / 54, y = (e.clientY - stick.oy) / 54; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = -y; knob.style.transform = `translate(${x * 42}px,${y * 42}px)`; });
const free = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; stickEl.removeAttribute('style'); };
zone.addEventListener('pointerup', free); zone.addEventListener('pointercancel', free);
for (const k of ['fire', 'boost']) { const b = $(k), s = (v) => (e) => { e.preventDefault(); btn[k] = v; b.classList.toggle('on', v); if (v) try { b.setPointerCapture(e.pointerId); } catch {} }; b.addEventListener('pointerdown', s(true)); b.addEventListener('pointerup', s(false)); b.addEventListener('pointercancel', s(false)); }
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') document.body.classList.add('touch'); });
for (const id of ['start', 'again', 'again2']) $(id).onclick = () => start(); $('resume').onclick = () => pause(false); $('pause').onclick = () => pause(true); $('mute').onclick = mute;
function mute() { sound.mute(!sound.muted); $('wave').style.display = sound.muted ? 'none' : ''; document.activeElement?.blur?.(); }
function pause(v) { if (v && mode === 'play') { mode = 'pause'; sound.engine(false, 0); } else if (!v && mode === 'pause') mode = 'play'; $('paused').hidden = mode !== 'pause'; document.body.classList.toggle('play', mode === 'play'); document.activeElement?.blur?.(); }
function start() {
  const first = mode === 'menu'; sound.start(); reset(); S.nextBoss = 42; if (first) sound.boost(); else { cam.k = 1; jet.setGear(0); }
  mode = 'play'; for (const i of ['menu', 'over', 'paused']) $(i).hidden = true; document.body.classList.add('play'); document.activeElement?.blur?.(); message('Сектор 1', 'Расчистите коридор');
}

// ───────── Игровая логика
function play(dt) {
  S.t += dt; for (const k of ['inv', 'cool', 'rollCd', 'roll', 'triple']) S[k] = Math.max(0, S[k] - dt); S.hurt = damp(S.hurt, 0, 3, dt);
  const K = (...c) => c.some((x) => keys.has(x)); let ix = K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft') + stick.x, iy = K('KeyW', 'ArrowUp') - K('KeyS', 'ArrowDown') + stick.y;
  const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; } if (S.dead) ix = iy = 0;
  // Форсаж
  if (S.fuel <= 0.01) S.burnt = true; if (S.fuel > 0.22) S.burnt = false;
  const want = (K('ShiftLeft', 'ShiftRight') || btn.boost) && !S.burnt && !S.dead; if (want && !S.boosting) sound.boost(); S.boosting = want;
  S.fuel = clamp(S.fuel + (want ? -0.26 : 0.13) * dt, 0, 1);
  S.speed = damp(S.speed, (72 + S.sector * 6) * (want ? 2.05 : 1), 2.6, dt); if (!S.dead) { sound.engine(true, want ? 1 : 0); S.score += Math.round(dt * 60) * (want ? 2 : 1) * mult() ; }
  // Манёвр: инерция, крен, тангаж
  const sp = want ? 34 : 28; P.vx = damp(P.vx, ix * sp + (S.roll > 0 ? S.rollDir * 24 : 0), 7, dt); P.vy = damp(P.vy, iy * sp * 0.8, 7, dt);
  P.x += P.vx * dt; P.y += P.vy * dt; if (Math.abs(P.x) > limX) { P.x = Math.sign(P.x) * limX; P.vx *= 0.5; } if (Math.abs(P.y) > limY) { P.y = Math.sign(P.y) * limY; P.vy *= 0.5; }
  P.roll = damp(P.roll, -P.vx * 0.034, 8, dt); P.pitch = damp(P.pitch, P.vy * 0.0135, 8, dt); P.yaw = damp(P.yaw, -P.vx * 0.0085, 8, dt);
  const j = jet.root; j.position.set(P.x, P.y + Math.sin(time * 1.7) * 0.12, damp(j.position.z, want ? -2.6 : 0, 3, dt)); const q = S.roll > 0 ? smoothstep(1 - S.roll / 0.55, 0, 1) : 0;
  j.rotation.set(P.pitch, P.yaw, P.roll - S.rollDir * q * 6.283 + Math.sin(time * 1.1) * 0.015);

  // Захват цели: мягкая доводка с упреждением
  v1.set(Math.sin(-P.yaw) * 0.55, Math.sin(P.pitch) * 0.6, -1).normalize(); let bs = 0.075, lock = null; const BV = 430;
  for (const a of rocks.list) { if (a.debris || a.pos.z > -18 || a.pos.z < -330 || a.born < 0.3) continue; v2.copy(a.pos).sub(j.position); const d = v2.length(), T = d / (BV + S.speed); v2.addScaledVector(a.vel, T); v2.z += S.speed * T; const D = v2.length(); v2.divideScalar(D); const ang = v2.angleTo(v1) - (a.r / D) * 0.8 - (a.threat ? 0.03 : 0) + D * 0.00006; if (ang < bs) { bs = ang; lock = a; v3.copy(v2); } }
  S.locked = lock; aim.lerp(lock ? v3 : v1, 1 - Math.exp(-(lock ? 16 : 9) * dt)).normalize(); aimPt.copy(j.position).addScaledVector(aim, lock ? lock.pos.distanceTo(j.position) : 130);
  // Огонь
  if ((K('Space') || btn.fire) && S.cool <= 0 && !S.dead && S.t > 0.35) {
    S.cool = 0.092; S.side *= -1; jet.flash = 1; const side = S.triple > 0 ? [-1, 0, 1] : [S.side];
    for (const s of side) { v2.set(s * 1.1, -0.2, -1.5).applyEuler(j.rotation).add(j.position); v3.copy(aimPt).sub(v2).normalize(); bolts.fire(v2, v3, BV); } cam.trauma = Math.max(cam.trauma, 0.13); sound.laser(clamp(P.x / 40 + S.side * 0.12, -1, 1)); }

  // Волны угроз
  if (!S.dead && S.t > 1.4) { const d = 1 + S.sector * 0.16 + S.t * 0.004, k = S.boss ? 0.45 : 1;
    S.spawnF -= dt * d * k * (S.speed / 78); if (S.spawnF <= 0) { S.spawnF = rnd(0.2, 0.5); threat(0); }
    S.spawnS -= dt * d * k; if (S.spawnS <= 0) { S.spawnS = rnd(0.65, 1.35); const s = Math.random() < 0.5 ? -1 : 1; threat(s); if (Math.random() < 0.28) threat(-s); }
    if (!S.boss && S.t > S.nextBoss) { S.nextBoss = 1e9; boss(); } }
  if (S.comboT > 0 && (S.comboT -= dt) <= 0) S.combo = 0;
  // Капсулы
  for (const o of orbs) if (o.on) { const m = o.m; m.position.z += S.speed * 0.62 * dt; m.rotation.y += dt * 2.4; m.rotation.z += dt * 1.3; const dz = -m.position.z; if (dz < 60) { m.position.x = damp(m.position.x, P.x, 1.1, dt); m.position.y = damp(m.position.y, P.y, 1.1, dt); }
    if (m.position.distanceTo(j.position) < 4.4 && !S.dead) { o.on = m.visible = false; sound.pickup(); if (o.kind) { S.triple = 9; message('Тройной залп'); } else { S.hp = Math.min(100, S.hp + 30); message('Ремонт +30'); } waves.spawn(j.position, 9, 0.5, o.kind ? 0x3aa8ff : 0x4dff90, 2.2); }
    else if (m.position.z > 14) o.on = m.visible = false; }
  if (S.hp < 30 && !S.dead && (S.alarm -= dt) <= 0) { S.alarm = 0.9; sound.alarm(); }
  if (S.dead && (S.dead += dt) > 0.6) gameOver();
}

function world(dt, speed) {
  const dz = speed * dt, live = mode === 'play' && !S.dead; dust.material.uniforms.dist.value += dz * 1.15; dust.material.uniforms.len.value = 0.35 + speed * 0.035; dust.material.uniforms.k.value = 0.22 + speed * 0.002; haze.userData.update(dz, dt);
  bolts.update(dt);
  let bg = 0; const J = jet.root.position;
  for (const a of rocks.list) {
    a.born += dt; a.ang += a.spin * dt; a.flash = Math.max(0, a.flash - dt * 5); a.pos.addScaledVector(a.vel, dt); a.pos.z += dz;
    if (a.debris) { a.life -= dt; a.heat = Math.max(0, a.heat - dt * 0.9); if (a.life < 0.3) a.r *= Math.exp(-dt * 9); if (a.life <= 0 || a.pos.z > 16) a.dead = true; if (Math.random() < dt * 9) fire.emit(a.pos.x, a.pos.y, a.pos.z, 0, 0, speed * 0.3, 1.3, 0.42, 0.1, a.r * 3, 0.4, 0.6, 1); continue; }
    if (!a.threat) bg++; if (a.pos.z > 30) { a.dead = true; if (a === S.boss) { S.boss = null; S.nextBoss = S.t + 25; } continue; }
    // Попадания: сфера против пройденного выстрелом отрезка
    for (const b of bolts.list) { if (b.life <= 0) continue; const z = a.pos.z, R = a.r * 1.12 + 0.5; if (z < b.pos.z - R || z > b.pz + R + dz) continue; const k = clamp((z - b.pos.z) / -b.dir.z, -99, 99), x = b.pos.x - b.dir.x * k - a.pos.x, y = b.pos.y - b.dir.y * k - a.pos.y; if (x * x + y * y > R * R) continue;
      b.life = 0; a.hp--; a.flash = 1; a.heat = Math.max(a.heat, 0.5 + 1.0 * (1 - a.hp / a.max)); for (let i = 0; i < 7; i++) { v1.randomDirection(); sparks.emit(b.pos.x, b.pos.y, a.pos.z + a.r, v1.x * 22, v1.y * 22, Math.abs(v1.z) * 26, 2, 5, 8, 0.42, rnd(0.15, 0.4), 0, 2); } sound.hit(clamp((a.pos.x - J.x) / 30, -1, 1)); if (a.hp <= 0) { kill(a, true); break; } }
    if (a.dead || !live) continue;
    // Столкновение с истребителем
    const x = a.pos.x - J.x, y = a.pos.y - J.y, z = Math.abs(a.pos.z - J.z), R = a.r * 0.92;
    if (z < R + 2.6 + dz * 0.5) { const d = Math.hypot(Math.max(0, Math.abs(x) - 1.7), y); if (d < R + 0.55) { if (hurt(a.boss ? 60 : clamp(6 + a.r * 5.5, 12, 38), a.pos) && !a.boss) kill(a, false); }
      else if (!a.near && d < R + 3 && a.pos.z > J.z && a.threat) { a.near = true; S.score += 75 * mult(); floats.push({ p: a.pos.clone().setZ(-6), t: 0, s: 'Впритирку +' + 75 * mult() }); cam.trauma = Math.min(1, cam.trauma + 0.2); } }
  }
  rocks.list = rocks.list.filter((a) => !a.dead); for (const n = ROCKS.n; bg < n; bg++) ambient();
  fire.update(dt, dz * 0.35); sparks.update(dt, dz * 0.35); waves.update(dt, dz * 0.35);
  blastT = Math.max(0, blastT - dt * 3.6); blast.intensity = blastT * blastT * (blast.userData.k || 0);
}

function shoot(dt, boost) { // камера
  const j = jet.root.position, menu = mode === 'menu'; cam.k = damp(cam.k, menu ? 0 : 1, 2.1, dt); if (!menu && cam.k > 0.995) cam.k = 1;
  if (menu) jet.setGear(Math.min(1, jet.gearT + dt * 0.2)); else if (jet.gearT > 0) jet.setGear(Math.max(0, jet.gearT - dt * 0.75));
  if (menu) { P.x = P.y = 0; j.set(0, Math.sin(time * 0.8) * 0.18, 0); jet.root.rotation.set(0.03, 0, Math.sin(time * 0.5) * 0.09); }
  const a = 0.62 + Math.sin(time * 0.16) * 0.5, D = lerp(9.4, 15.5, portrait), e = cam.k * cam.k * (3 - 2 * cam.k);
  v1.set(Math.sin(a) * D, 1.9 + Math.sin(time * 0.21) * 0.7, Math.cos(a) * D); v2.set(lerp(-1.8, 0, portrait), lerp(-0.9, -2.6, portrait), 0); // облёт в меню
  const back = lerp(13.2, 18.5, portrait) + boost * 2.4;
  v3.set(P.x * 0.72, P.y * 0.7 + 3.1, back); camera.position.lerpVectors(v1, v3, e);
  v2.lerp(v3.set(P.x * 0.86, P.y * 0.8 + 1.2, -34), e);
  cam.trauma = Math.max(0, cam.trauma - dt * 1.5); const s = cam.trauma * cam.trauma, w = time * 34, n = (o) => Math.sin(w + o) * 0.6 + Math.sin(w * 1.73 + o * 2.3) * 0.4;
  camera.position.x += n(0) * s * 0.85; camera.position.y += n(5) * s * 0.7; camera.lookAt(v2); cam.roll = damp(cam.roll, P.vx * -0.0042 * e, 5, dt); camera.rotateZ(cam.roll + n(9) * s * 0.035 + boost * n(3) * 0.002);
  cam.fov = damp(cam.fov, lerp(menu ? 46 : 60, 72, portrait) + boost * 23, 4, dt); camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  far.position.copy(camera.position); star.material.uniforms.t.value = stars.material.uniforms.t.value = time;
}

// ───────── HUD
const proj = new THREE.Vector3(); const toS = (p) => { proj.copy(p).project(camera); return [(proj.x * 0.5 + 0.5) * W, (0.5 - proj.y * 0.5) * H, proj.z < 1]; };
function drawHud(dt) {
  hx.setTransform(hdpr, 0, 0, hdpr, 0, 0); hx.clearRect(0, 0, W, H); if (mode !== 'play' || S.dead || cam.k < 0.9) return;
  const G = '#b9ffd0', path = (c, w, f) => { hx.strokeStyle = c; hx.lineWidth = w; hx.beginPath(); f(); hx.stroke(); }, ln = (a, b, c, d) => { hx.moveTo(a, b); hx.lineTo(c, d); };
  if (!TOUCH) { hx.shadowColor = '#000a'; hx.shadowBlur = 3; } const [x, y] = toS(aimPt), [nx, ny] = toS(v1.copy(jet.root.position).addScaledVector(aim, 42)), lk = S.locked, c = lk ? '#ffc27a' : G;
  // Прицел: дальняя марка с упреждением и ближняя рамка
  path(c, 2, () => { hx.arc(x, y, 17, 0, 6.29); for (let i = 0; i < 4; i++) { const a = i * 1.5708; ln(x + Math.cos(a) * 12, y + Math.sin(a) * 12, x + Math.cos(a) * 26, y + Math.sin(a) * 26); } }); hx.fillStyle = c; hx.fillRect(x - 1.5, y - 1.5, 3, 3);
  hx.globalAlpha = 0.55; path(G, 1.5, () => { for (const sx of [-1, 1]) for (const sy of [-1, 1]) { hx.moveTo(nx + sx * 30, ny + sy * 16); hx.lineTo(nx + sx * 30, ny + sy * 26); hx.lineTo(nx + sx * 18, ny + sy * 26); } });
  // Авиагоризонт
  hx.save(); hx.translate(W / 2, H / 2); hx.rotate(P.roll * 0.6); const off = P.pitch * 260, g = Math.min(W * 0.36, 330); hx.globalAlpha = 0.32; path(G, 1.5, () => { for (const sx of [-1, 1]) for (let i = -1; i < 2; i++) { const yy = off + i * 74, L = i ? 34 : 74; ln(sx * g, yy, sx * (g - L), yy); if (i) ln(sx * g, yy, sx * g, yy + 8 * Math.sign(i) * -1); } }); hx.restore(); hx.globalAlpha = 1;
  // Рамка цели и предупреждения о боковых метеоритах
  if (lk) { const [a, b] = toS(lk.pos), r = clamp(lk.r * H * 0.62 / Math.max(10, camera.position.z - lk.pos.z) * 1.3, 13, 150); path('#ffc27a', 1.5, () => { for (const sx of [-1, 1]) for (const sy of [-1, 1]) { hx.moveTo(a + sx * r, b + sy * r * 0.6); hx.lineTo(a + sx * r, b + sy * r); hx.lineTo(a + sx * r * 0.6, b + sy * r); } }); if (lk.max > 2) { hx.fillStyle = '#0008'; hx.fillRect(a - r, b - r - 9, r * 2, 4); hx.fillStyle = '#ff8a4a'; hx.fillRect(a - r, b - r - 9, r * 2 * lk.hp / lk.max, 4); } }
  for (const a of rocks.list) { if (!a.diag || a.pos.z > -14 || a.pos.z < -190) continue; const [px, py, ok] = toS(a.pos); if (ok && px > 0 && px < W) continue; const s = a.diag, X = s > 0 ? W - 16 : 16, Y = clamp(py, 150, H - 120); hx.fillStyle = `rgba(255,106,58,${0.55 + 0.45 * Math.sin(time * 16)})`; hx.beginPath(); hx.moveTo(X, Y - 15); hx.lineTo(X - s * 17, Y); hx.lineTo(X, Y + 15); hx.fill(); }
  hx.textAlign = 'center'; for (const f of floats) { f.t += dt; const [a, b] = toS(f.p); hx.globalAlpha = clamp(2 - f.t * 2, 0, 1); hx.fillStyle = f.big ? '#ffd08a' : '#fff'; hx.font = `700 ${f.big ? 27 : 21}px Sofia,sans-serif`; hx.fillText(f.s, a, b - f.t * 46); } hx.globalAlpha = 1; while (floats[0]?.t > 1) floats.shift();
}
const put = (() => { const c = {}; return (k, v, f) => { if (c[k] !== v) { c[k] = v; f(v); } }; })();
const bar = (id, v, low) => put(id, Math.ceil(v * 100), (n) => { const b = $(id); b.querySelector('i').style.transform = `scaleX(${v})`; b.querySelector('b').textContent = n; b.classList.toggle('low', low); });
function dom() {
  put('sc', S.score, (v) => ($('score').textContent = v.toLocaleString('ru'))); put('ki', S.kills, (v) => ($('kills').textContent = v)); bar('hp', S.hp / 100, S.hp < 30); bar('fuel', S.fuel, S.burnt);
  const m = mult(), on = S.combo > 0; put('co', on ? m * 1000 + S.combo : 0, () => { const e = $('combo'); e.textContent = on ? `×${m}  комбо ${S.combo}` : ''; if (on) e.append(document.createElement('i')); e.classList.toggle('on', m > 1); if (on) e.animate([{ transform: 'scale(1.25)' }, { transform: 'none' }], 180); }); const i = $('combo').firstElementChild; if (i) i.style.transform = `scaleX(${Math.max(0, S.comboT / 3)})`;
}

// ───────── Цикл, динамическое качество
let last = 0, slowN = 0, acc = 0, frames = 0, tier = 0;
// Если кадров мало, сначала убираем второстепенные эффекты, разрешение снижаем в последнюю очередь и не ниже 1:1
const TIERS = [
  () => { cinema.uniforms.rays.value = 0; haze.children.forEach((s, i) => (s.visible = i % 2 === 0)); },
  () => { ROCKS.n = Math.round(ROCKS.n * 0.65); star.scale.setScalar(0.6); },
  () => { ratio = Math.max(1, ratio - 0.25); dirty = true; },
  () => { ratio = 1; dirty = true; haze.visible = false; },
  () => { bloom.enabled = false; },
];
function quality(raw) {
  if (raw > 0.25) return; acc += raw; if (++frames < 60) return; const f = frames / acc; acc = frames = 0; slowN = f < 45 ? slowN + 1 : 0;
  if (slowN >= 2 && tier < TIERS.length) { slowN = 0; TIERS[tier++](); }
}
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; if (mode === 'pause' || mode === 'load') return; quality(raw); if (dirty) { dirty = false; resize(); } step(Math.min(raw, 0.05)); render();
}
function step(dt0) {
  const dt = dt0 * slow; time += dt; if (mode === 'play') play(dt); const flying = mode === 'play' ? S.speed : mode === 'menu' ? 26 : 34;
  jet.update(dt, time, mode === 'play' && S.boosting ? 1 : 0); world(dt, flying); shoot(dt0, jet.power); fxFlash = damp(fxFlash, 0, 7, dt0); drawHud(dt); dom();
}
function render() {
  const u = cinema.uniforms; v1.copy(STAR_DIR).multiplyScalar(2300).add(camera.position); v2.copy(STAR_DIR).transformDirection(camera.matrixWorldInverse); const [a, b] = toS(v1); u.star.value.set(a / W, 1 - b / H);
  u.vis.value = u.rays.value * smoothstep(-v2.z, 0.35, 0.75); u.boost.value = jet.power; u.hurt.value = mode === 'play' ? S.hurt : 0; u.flash.value = fxFlash; u.time.value = time; rocks.sync(time); composer.render();
}

// ───────── Загрузка
async function boot() {
  const loader = new GLTFLoader(); loader.register((parser) => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'img' }; });
  const i = $('load').querySelector('i');
  const [gltf, src] = await Promise.all([loader.loadAsync('./f35.glb', (e) => { i.style.transform = `scaleX(${clamp(e.loaded / (e.total || 4.1e6), 0, 1)})`; }), RockField.sources(loader, './asteroids.glb')]);
  rocks = new RockField(scene, src, 560, camera); jet = new Jet(gltf); scene.add(jet.root); reset(); S.nextBoss = 42;
  for (let k = 0, n = ROCKS.n; k < n; k++) { ambient(rnd(-420, 25)); } for (const a of rocks.list) a.born = 1;
  mode = 'menu'; step(0.016); 
  // Прогрев: один кадр со всеми эффектами сразу, чтобы первый взрыв не вызывал подвисания
  const hidden = []; scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  bolts.fire(v1.set(0, 0, -50), v2.set(0, 0, -1), 0); bolts.update(0); rocks.add({ r: 1, born: 1 }).pos.set(3, 0, -10); fire.emit(0, 0, -60, 0, 0, 0, 1, 1, 1, 1, 0.1); sparks.emit(0, 0, -60, 0, 0, 0, 1, 1, 1, 1, 0.1);
  renderer.setRenderTarget(composer.readBuffer); await renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); render();
  hidden.forEach((o) => (o.visible = false)); bolts.list = []; bolts.update(0); rocks.list.pop(); $('load').hidden = true; $('go').hidden = false; last = performance.now(); requestAnimationFrame(frame);
}
boot().catch((e) => { console.error(e); $('load').firstElementChild.textContent = 'Не удалось загрузить модель. Откройте игру через веб-сервер, а не как файл с диска.'; });
if (location.hash === '#debug') window.game = { TIERS, frame, S, P, keys, step, render, bolts, camera, renderer, get rocks() { return rocks; }, get mode() { return mode; }, set mode(v) { mode = v; }, start, hurt, boss };
