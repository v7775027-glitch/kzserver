'use strict';
// Port-Vega × Pacific Patrol — общие данные и утилиты
const G = { dt: 0, time: 0, hour: 15.6, dayLen: 1500, rain: 0, rainT: 0, mode: 'menu', cars: [], people: [], fx: [] };
const V3 = BABYLON.Vector3, C3 = BABYLON.Color3, C4 = BABYLON.Color4, QT = BABYLON.Quaternion, MX = BABYLON.Matrix;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0], ri = (a, b) => a + (Math.random() * (b - a + 1) | 0), d2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const wrap = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a }, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const dampA = (a, b, k, dt) => a + wrap(b - a) * (1 - Math.exp(-k * dt));
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const MOBILE = matchMedia('(pointer:coarse)').matches && !matchMedia('(pointer:fine)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('pv.' + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('pv.' + k, JSON.stringify(v)) } catch { } } };
// качество: 3 ультра, 2 высокая, 1 средняя, 0 низкая; на слабом телефоне сразу низкая
const MED = /[?&]med\b/.test(location.search), ONE = MOBILE && /[?&]max\b/.test(location.search), LITE = MED || /[?&]lite\b/.test(location.search) || ONE && store.get('qm', (navigator.deviceMemory || 8) < 4 ? 0 : 2) === 0; // сборки: «Лайт» и «Медиум» рисуют лёгким шейдером, «Макс» полным
const QKEY = MOBILE ? 'qm' : 'q', Q0 = LITE ? 0 : Math.max(0, Math.min(3, store.get(QKEY, MOBILE ? (navigator.deviceMemory || 8) < 4 ? 0 : /[?&]max\b/.test(location.search) ? 2 : 1 : 2)));
const MDIR = MED ? 'models/m/' : LITE ? 'models/l/' : !MOBILE ? 'models/' : Q0 ? 'models/h/' : 'models/m/'; // телефону свои наборы моделей
function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

// настройки игрока: управление, звук, экран
const SET = Object.assign({ ctl: 'stick', ez: 1, look: 1, steer: 1, btn: 1, vo: 1, fx: 1, si: 1, vib: 1 }, store.get('set', {}));
SET.save = () => { const { save, ...o } = SET; store.set('set', o) };
const LONG = { rifle: 1, carbine: 1, smg: 1, shotgun: 1, sniper: 1 }; // оружие, которое держат двумя руками

// Сетка города: 13 на 13 улиц. Квартал 6 это канал: через него только мосты. Ряды 6–11 это новая южная половина
const N = 13, NX = 13, NO = 7, CANAL = 6, BRIDGE = [1, 3, 5, 7, 9, 12], PITCH = 108, RW = 18, SW = 4.4, LANE = 3, PARK = 7.5, CURB = .15;
const VN = ['Прибрежная', 'Маячная', 'Рыночная', 'Вокзальная', 'Театральная', 'Заводская', 'Восточная', 'Причальная', 'Складская', 'Рябиновая', 'Кленовая', 'Луговая', 'Магистраль'];
const HN = ['Северная', 'Садовая', 'Университетская', 'Центральная', 'Портовая', 'Парковая', 'Южная', 'Соборная', 'Мостовая', 'Стадионная', 'Горная', 'Лётная', 'Дальняя'];
const CITY = (N - 1) * PITCH, CX = (NX - 1) * PITCH, node = (i, j) => ({ x: i * PITCH, z: j * PITCH });
// ближайший перекрёсток, до которого есть дорога: внутри леса, гор и аэропорта перекрёстков нет
const nearNode = (x, z) => { const i = clamp(Math.round(x / PITCH), 0, NX - 1), j = clamp(Math.round(z / PITCH), 0, N - 1); if (NLIVE(i, j)) return [i, j]; let b = null, m = 1e9; for (let a = Math.max(0, i - 3); a <= Math.min(NX - 1, i + 3); a++) for (let c = Math.max(0, j - 3); c <= Math.min(N - 1, j + 3); c++) if (NLIVE(a, c)) { const d = (a * PITCH - x) ** 2 + (c * PITCH - z) ** 2; if (d < m) { m = d; b = [a, c] } } return b || [i, j] };
const NLV = {}, NLIVE = (i, j) => NLV[i * N + j] ??= [0, 1, 2, 3].some(d => edge(i, j, d));
// каких улиц нет: набережная без мостов и развязки, куда с магистрали не съехать. h:i,j это отрезок на восток, v:i,j на юг
const NOEDGE = new Set(['h:6,0', 'h:6,2', 'h:6,4', 'h:6,6', 'v:8,0', 'v:10,0', 'v:11,0', 'h:11,1', 'h:11,2', 'h:11,4', 'h:11,5']);
const NOROAD = new Set(['h:6,0', 'h:6,2', 'h:6,4', 'h:6,6']);
// большие участки новой половины: внутри них обычных улиц нет
for (const k of ['h:6,8', 'h:6,10', 'h:6,11', 'v:4,6', 'v:4,8', 'v:4,9', 'h:3,9', 'h:4,9', ...[1, 2, 3, 4, 5].flatMap(i => [`v:${i},10`, `v:${i},11`]), ...[0, 1, 2, 3, 4, 5].map(i => `h:${i},11`), 'v:10,6', 'v:10,7', 'v:10,8', 'v:8,9', 'v:8,10', 'v:8,11', 'h:7,10', 'h:8,10', 'h:7,11', 'h:8,11', 'v:10,9', 'v:10,10', 'v:10,11', 'v:11,9', 'v:11,10', 'v:11,11', 'h:9,11', 'h:10,11', 'h:11,11']) { NOEDGE.add(k); NOROAD.add(k) }
// районы восточной половины
const CITYZ = { '7,0': 'ind', '7,1': 'ind', '7,2': 'jail', '1,3': 'depot', '3,2': 'bank', '8,0': 'ind', '7,3': 'port', '7,4': 'port', '7,5': 'port', '8,5': 'ind', '9,2': 'gas' }; for (const k of ['9,4', '9,5', '10,0', '10,1', '10,2', '10,4', '10,5', '11,0', '11,1', '11,2', '11,3', '11,4', '11,5', '9,0']) CITYZ[k] = 'sub';
const edge = (i, j, d) => { const [a, b, k] = d === 0 ? [i, j, 'h'] : d === 1 ? [i, j, 'v'] : d === 2 ? [i - 1, j, 'h'] : [i, j - 1, 'v']; return a >= 0 && b >= 0 && (k === 'h' ? a < NX - 1 && b < N : a < NX && b < N - 1) && !NOEDGE.has(k + ':' + a + ',' + b) };
const HWY = (x, z) => x > CX - 10 || z < 10 && x > (CANAL + 1) * PITCH + 12; // автомагистраль: север и восток новой части
// длины путей между всеми перекрёстками
const NAV = { t: new Map(), field(i, j) { const k = i * N + j; let f = NAV.t.get(k); if (f) return f; f = new Float32Array(NX * N).fill(1e9); f[k] = 0; const Q = [[i, j]]; while (Q.length) { const [a, b] = Q.shift(); for (let d = 0; d < 4; d++) if (edge(a, b, d)) { const x = a + [1, 0, -1, 0][d], z = b + [0, 1, 0, -1][d], n = x * N + z; if (f[n] > 1e8) { f[n] = f[a * N + b] + 1; Q.push([x, z]) } } } NAV.t.set(k, f); return f },
  path(a, b, d0) { const f = NAV.field(...b), P = [a]; let [i, j] = a, d = d0; while (f[i * N + j] > 0 && P.length < 90) { let bd = -1; for (let k = 0; k < 4; k++) if (edge(i, j, k)) { const n = (i + [1, 0, -1, 0][k]) * N + j + [0, 1, 0, -1][k]; if (f[n] < f[i * N + j] && (bd < 0 || k === d)) bd = k } if (bd < 0) break; d = bd; i += [1, 0, -1, 0][d]; j += [0, 1, 0, -1][d]; P.push([i, j]) } return P } };
const inBlock = (x, z) => { const h = RW / 2; if (x < -h || z < -h || x > CX + h || z > CITY + h) return false; const i = Math.round(x / PITCH), j = Math.round(z / PITCH), a = Math.abs(x - i * PITCH) > h, b = Math.abs(z - j * PITCH) > h; if (a && b) return true; if (!a && !b) return false; return a ? NOROAD.has('h:' + Math.floor(x / PITCH) + ',' + j) : NOROAD.has('v:' + i + ',' + Math.floor(z / PITCH)) };
const FLOORS = [], PLACES = [], LV = { y: undefined }; // LV.y: на какой высоте искать пол, если этажей несколько
const lvY = y => y ?? LV.y ?? G.player?.y ?? 0;
// // приподнятые полы и лестницы; свои помещения
const baseY = (x, z) => inBlock(x, z) || x < -RW / 2 || z < -RW / 2 || x > CX + RW / 2 || z > CITY + RW / 2 ? CURB : 0, TER = [], FLH = { n: -1, m: null };
// полы разложены по клеткам 54 на 54 метра: высоту спрашивают тысячи раз за кадр
const floorsAt = (x, z) => { if (FLH.n !== FLOORS.length) { FLH.n = FLOORS.length; FLH.m = new Map(); for (const f of FLOORS) for (let i = Math.floor(f.x0 / 54); i <= Math.floor(f.x1 / 54); i++) for (let j = Math.floor(f.z0 / 54); j <= Math.floor(f.z1 / 54); j++) { const k = i * 4096 + j, a = FLH.m.get(k); a ? a.push(f) : FLH.m.set(k, [f]) } } return FLH.m.get(Math.floor(x / 54) * 4096 + Math.floor(z / 54)) };
const terY = (x, z) => { for (const t of TER) if (x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1) return t.y(x, z) };
const groundY = (x, z, y) => { const L = floorsAt(x, z); if (L) for (const f of L) if (x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) return CURB + (f.f ? f.f(x, z, y) : f.y); if (z > 640 || x < -200 || z < -13.5) { const h = terY(x, z); if (h !== undefined) return CURB + h } return baseY(x, z) };
function streetAt(x, z) { const [i, j] = nearNode(x, z), dx = Math.abs(x - i * PITCH), dz = Math.abs(z - j * PITCH); return { i, j, name: dx < 16 && dz < 16 ? VN[i] + ' / ' + HN[j] : dx < dz ? 'ул. ' + VN[i] : 'ул. ' + HN[j] } }

const STATION = { bi: 2, bj: 3 };
STATION.x = STATION.bi * PITCH + PITCH / 2 - 21; STATION.z = STATION.bj * PITCH + PITCH / 2 + 18;
STATION.front = { x: STATION.x, z: STATION.z + 17 };
STATION.lot = { x: STATION.bi * PITCH + PITCH / 2 + 17, z: STATION.z + 1 };
STATION.garage = { x: STATION.lot.x + 14, z: STATION.lot.z - 13 };

// Роли, форма, техника
const ROLES = [
  { id: 'patrol', name: 'Патрульный', tag: 'Улицы, вызовы, проверка документов', weapons: ['hands', 'taser', 'pistol'], cars: ['strazh_p', 'marshal', 'vektor_p', 'dozor', 'rapid_p', 'strizh', 'kryazh_p', 'kadet_p'], calls: { theft: 3, robbery: 2, fight: 3, drunk: 2, suspicious: 3, crash: 2, escape: 2, hostage: .4 },
    looks: [{ n: 'Полевая, с рацией, женщина', ch: 'cop' }, { n: 'Полевая с фуражкой', ch: 'cadet' }, { n: 'Летняя тёмно-синяя', ch: 'off_m' }, { n: 'Летняя, офицер-женщина', ch: 'off_f' }, { n: 'Чёрная ночная', ch: 'off_m', tint: [.035, .036, .042], gain: 5 }, { n: 'Песочная шерифская', ch: 'off_m', tint: [.42, .33, .2], gain: 5 }, { n: 'Песочная, женщина', ch: 'off_f', tint: [.42, .33, .2], gain: 5 }] },
  { id: 'swat', name: 'Спецназ', tag: 'Заложники, вооружённые группы, штурм', weapons: ['hands', 'carbine', 'smg', 'shotgun', 'sniper', 'shield', 'pistol', 'flash'], cars: ['grom', 'gromb', 'tigr', 'bulat', 'strazh_t', 'bastion'], calls: { hostage: 4, robbery: 4, theft: 1, escape: 1 }, armor: 100,
    looks: [{ n: 'Оператор, тяжёлая броня', ch: 'swop' }, { n: 'Штурмовик с ночным прибором', ch: 'm4' }, { n: 'Синий комплект, маска', ch: 'sf' }, { n: 'Чёрный штурмовой комплект', ch: 'off_tac', gear: 'swat', back: 'СПЕЦНАЗ', tint: [.085, .092, .105], gain: 4 }, { n: 'Лесной комплект', ch: 'off_tac', gear: 'swatg', back: 'СПЕЦНАЗ', tint: [.1, .115, .07], gain: 4 }, { n: 'Без шлема, в кепке', ch: 'off_tac', back: 'СПЕЦНАЗ', tint: [.16, .135, .09], gain: 4 }] },
  { id: 'det', name: 'Детектив', tag: 'Под прикрытием, машины без маркировки', weapons: ['hands', 'pistol'], cars: ['strazh_u', 'vektor_u', 'rapid_u', 'vihr_u', 'bazalt_u', 'kryazh_u', 'shtorm_u', 'gurami', 'dozor_u'], calls: { suspicious: 4, theft: 3, robbery: 2, escape: 2, fight: 1 },
    looks: [{ n: 'Куртка и капюшон', ch: 'hero' }, { n: 'Футболка и джинсы', ch: 'marko' }, { n: 'Поло и очки', ch: 'casual' }, { n: 'Жилет и галстук', ch: 'eric' }, { n: 'Деловой костюм', ch: 'bizman' }, { n: 'Пиджак, женщина', ch: 'carla' }] },
  { id: 'dps', name: 'Дорожная полиция', tag: 'Скорость, пьяные водители, погони', weapons: ['hands', 'taser', 'pistol'], cars: ['dozor_d', 'vektor_d', 'rapid_d', 'strizh_d', 'shtorm_p'], calls: { drunk: 5, theft: 4, crash: 4, fight: .5 },
    looks: [{ n: 'Светоотражающий жилет', ch: 'off_heavy', hiviz: 1 }, { n: 'Жилет, офицер-женщина', ch: 'off_f', hiviz: 1 }, { n: 'Белая рубашка', ch: 'off_m', tint: [.75, .77, .8], gain: 3.2 }] }];
const RANKS = [[0, 'Стажёр'], [300, 'Рядовой'], [900, 'Сержант'], [1900, 'Лейтенант'], [3400, 'Капитан'], [5500, 'Майор'], [8500, 'Комиссар']];
const rankOf = xp => { let r = 0; RANKS.forEach((x, i) => { if (xp >= x[0]) r = i }); return r };

const BODY = { stz: { v: 63, a: 10, g: 10.8, m: 2.2 }, doz: { v: 60, a: 9.4, g: 10.6, m: 2.2 }, msh: { v: 61, a: 8.9, g: 10.2, m: 1.9 }, // кузов: максимум м/с, тяга, сцепление, масса
  shc: { v: 66, a: 10.5, g: 11.5, m: 1.9 }, urban: { v: 56, a: 8.6, g: 10, m: 2.1 }, kiri: { v: 54, a: 7.6, g: 10.6, m: 1.4 }, ext: { v: 74, a: 12.4, g: 11.6, m: 1.6 }, gour: { v: 64, a: 9.6, g: 10.6, m: 2.3 },
  grom: { v: 47, a: 7.4, g: 9.4, m: 5, s: 1.25 }, tigr: { v: 50, a: 8, g: 9.6, m: 4.4, s: 1.3 },
  armor: { v: 41, a: 5.6, g: 8.8, m: 6 }, ace: { v: 48, a: 6.6, g: 10.2, m: 1.2 }, sigil: { v: 52, a: 7.2, g: 10.6, m: 1.4 }, amb: { v: 45, a: 6.2, g: 8.8, m: 3.2 }, lct: { v: 35, a: 4.4, g: 8, m: 4.2 }, taxi: { v: 45, a: 6.2, g: 9, m: 1.8 }, shvan: { v: 43, a: 5.8, g: 8.8, m: 2.5 },
  // d: ведущие колёса (r задние, f передние, a все), snd: характер мотора
  com: { v: 78, a: 13.2, g: 12, m: 1.7, d: 'r', snd: 'sport' }, azu: { v: 72, a: 12.2, g: 11.8, m: 1.5, d: 'a', snd: 'turbo' }, svan: { v: 42, a: 6.2, g: 8.8, m: 4.6, s: 1.3, snd: 'diesel' }, pkp: { v: 56, a: 8.8, g: 9.8, m: 2.2, s: 1.15, d: 'r', snd: 'v8' }, moto: { v: 66, a: 11.6, g: 11, m: .45, d: 'r', snd: 'moto' },
  mini: { v: 44, a: 6.2, g: 10, m: 1, d: 'f', snd: 'i4' }, cup: { v: 60, a: 9.2, g: 10.6, m: 1.4, d: 'r', snd: 'i4' }, hat: { v: 50, a: 7, g: 10.2, m: 1.2, d: 'f', snd: 'i4' }, mvan: { v: 46, a: 6.2, g: 9.4, m: 1.9, d: 'f', snd: 'i4' }, off: { v: 48, a: 7.2, g: 9.4, m: 1.8, s: 1.15, d: 'a', snd: 'v8' }, puc: { v: 52, a: 7.8, g: 9.4, m: 2.3, s: 1.15, d: 'r', snd: 'v8' }, sed: { v: 56, a: 8, g: 10.4, m: 1.5, d: 'f', snd: 'i4' }, spt: { v: 76, a: 12.8, g: 12, m: 1.3, d: 'r', snd: 'sport' }, suv: { v: 58, a: 8.8, g: 10, m: 2.3, d: 'a', snd: 'v8' }, wag: { v: 54, a: 7.6, g: 10.2, m: 1.6, d: 'f', snd: 'i4' },
  bus: { v: 28, a: 3.6, g: 7.6, m: 11, s: 1.3, snd: 'diesel' }, gtr: { v: 27, a: 3.4, g: 7.6, m: 12, s: 1.3, snd: 'diesel' }, ftr: { v: 32, a: 4.4, g: 7.8, m: 12, s: 1.3, snd: 'diesel' }, pvan: { v: 38, a: 5, g: 8.8, m: 2.6, s: 1.15, snd: 'diesel' } };
{ const D = { stz: ['a', 'v8'], doz: ['a', 'v8'], msh: ['r', 'v8'], shc: ['a', 'v8'], urban: ['f', 'i4'], kiri: ['f', 'i4'], ext: ['r', 'sport'], gour: ['r', 'v8'], grom: ['a', 'diesel'], tigr: ['a', 'diesel'], armor: ['a', 'diesel'], ace: ['f', 'i4'], sigil: ['f', 'turbo'], amb: ['r', 'diesel'], lct: ['r', 'diesel'], taxi: ['r', 'i4'], shvan: ['r', 'diesel'] }; for (const k in D) [BODY[k].d, BODY[k].snd] = D[k] }
const FLEET = {
  vektor_p: { name: 'Вектор', sub: 'Патрульный седан, маркировка', body: 'shc', paint: '#0a0b0d', livery: 'patrol', bar: 1, bull: 1 },
  strazh_p: { name: 'Страж', sub: 'Тяжёлый внедорожник, маркировка', body: 'stz', paint: '#0a0b0d', livery: 'patrol', bar: 1 },
  marshal: { name: 'Маршал', sub: 'Классический седан, маркировка', body: 'msh', paint: '#ffffff', livery: 'classic', bar: 1 },
  dozor: { name: 'Дозор', sub: 'Белый внедорожник, маркировка', body: 'doz', paint: '#eef0f2', livery: 'city', bar: 1 },
  dozor_d: { name: 'Дозор ДП', sub: 'Дорожная полиция, маркировка', body: 'doz', paint: '#eef0f2', livery: 'road', bar: 1 },
  dozor_u: { name: 'Дозор', sub: 'Без маркировки, тёмно-синий', body: 'doz', paint: '#0c1a33', hide: 1 },
  kadet_p: { name: 'Кадет', sub: 'Городской седан, маркировка', body: 'kiri', paint: '#e8ebee', livery: 'city', bar: 1 },
  grom: { name: 'Гром', sub: 'Серый броневик спецназа', body: 'grom', paint: '#6d757d', livery: 'swat', bar: 1 },
  gromb: { name: 'Гром Чёрный', sub: 'Чёрный броневик спецназа', body: 'grom', paint: '#22262b', livery: 'swatb', bar: 1 },
  tigr: { name: 'Барс', sub: 'Лёгкий броневик, новый', body: 'tigr', paint: '#6b737b', livery: 'swat', bar: 1 },
  bastion: { name: 'Бастион', sub: 'Броневик старого образца', body: 'armor', paint: '#6f777f', livery: 'swat', bar: 1 },
  strazh_t: { name: 'Страж-Т', sub: 'Внедорожник, скрытая маркировка', body: 'stz', paint: '#0b0c0e', livery: 'ghost', hide: 1 },
  vektor_u: { name: 'Вектор', sub: 'Без маркировки, чёрный', body: 'shc', paint: '#08090b', hide: 1 },
  strazh_u: { name: 'Страж', sub: 'Без маркировки, графит', body: 'stz', paint: '#2b3036', hide: 1 },
  shtorm_u: { name: 'Шторм', sub: 'Купе без маркировки, вишнёвый', body: 'ext', paint: '#3a060b', hide: 1 },
  gurami: { name: 'Гурами', sub: 'Представительский, без маркировки', body: 'gour', paint: '#0b1630', hide: 1 },
  vektor_d: { name: 'Вектор ДП', sub: 'Дорожная полиция, маркировка', body: 'shc', paint: '#eef0f2', livery: 'road', bar: 1, bull: 1 },
  shtorm_p: { name: 'Шторм', sub: 'Скоростной перехватчик', body: 'ext', paint: '#0a0b0d', livery: 'patrol', slick: 1, hide: 1 },
  rapid_p: { name: 'Рапид', sub: 'Купе-перехватчик, маркировка', body: 'com', paint: '#0a0b0d', livery: 'patrol', bar: 1 },
  rapid_d: { name: 'Рапид ДП', sub: 'Купе дорожной полиции', body: 'com', paint: '#eef0f2', livery: 'road', bar: 1 },
  rapid_u: { name: 'Рапид', sub: 'Купе без маркировки, графит', body: 'com', paint: '#23272c', hide: 1 },
  vihr_u: { name: 'Вихрь', sub: 'Спорткар под прикрытием', body: 'azu', paint: '#0f3f6b', hide: 1 },
  kryazh_p: { name: 'Кряж', sub: 'Патрульный пикап, маркировка', body: 'pkp', paint: '#eef0f2', livery: 'city', bar: 1, bull: 1 },
  kryazh_u: { name: 'Кряж', sub: 'Пикап без маркировки', body: 'pkp', paint: '#31402f', hide: 1 },
  bazalt_u: { name: 'Базальт', sub: 'Чёрный внедорожник без маркировки', body: 'suv', paint: '#0b0c0f', hide: 1 },
  bulat: { name: 'Булат', sub: 'Фургон штурмовой группы', body: 'svan', paint: '#262b31', livery: 'swat', bar: 1 },
  strizh: { name: 'Стриж', sub: 'Полицейский мотоцикл', body: 'moto', paint: '#f2f4f5', kit: 'patrol' },
  strizh_d: { name: 'Стриж ДП', sub: 'Мотоцикл дорожной полиции', body: 'moto', paint: '#f2f4f5', kit: 'road' },
  amb: { name: 'Скорая', body: 'amb', bar: 0, builtin: 1 }, tow: { name: 'Эвакуатор', body: 'lct', paint: '#e8a80c', hide: 1 }, van: { name: 'Конвой', body: 'shvan', paint: '#0a0b0d', livery: 'patrol', bar: 1 } };
const CIV = [['kiri', 2], ['ace', 2], ['sigil', 2], ['urban', 2], ['shc', 1.2], ['ext', .7], ['taxi', 2], ['lct', .6], ['shvan', .7], ['gour', .5], ['mini', 2], ['cup', 1.3], ['hat', 2.4], ['mvan', 1.6], ['off', 1.4], ['puc', 1.6], ['sed', 2.6], ['spt', .5], ['suv', 1.8], ['wag', 1.8], ['azu', .7], ['com', .4], ['pkp', .8], ['bus', .9], ['gtr', .5], ['pvan', .7], ['moto', 1.1]], BIG = { bus: 1, gtr: 1, ftr: 1 };
const PAINTS = ['#c9ced3', '#8d9499', '#17191c', '#f1f2f2', '#6d1118', '#16325c', '#3d5a4a', '#a8a08c', '#b65a1e', '#2e4a6b', '#3b3d42', '#d9d4c4'];
const NAMES = { m: ['Артём Лосев', 'Марк Девин', 'Илья Норд', 'Виктор Салас', 'Лев Орлан', 'Денис Крамер', 'Роман Вельт', 'Тимур Асанов', 'Оскар Рейн', 'Павел Штерн', 'Камиль Дорин', 'Глеб Марлоу'], f: ['Алиса Верн', 'Мира Соль', 'Диана Крей', 'Ева Лантье', 'Софья Рид', 'Нина Арден', 'Лея Маркес', 'Вера Холт'] };
const plate = () => 'ABEKMHOPCT'[ri(0, 9)] + String(ri(100, 999)) + 'ABEKMHOPCT'[ri(0, 9)] + 'ABEKMHOPCT'[ri(0, 9)];
// загрузчик берёт границы модели из файла и после запекания размеров они остаются крошечными: считаем по настоящим вершинам, иначе дома пропадают из кадра
const fixBounds = m => { const g = m.geometry; if (!g) return; g.useBoundingInfoFromGeometry = false; const P = m.getVerticesData('position'); if (!P) return; const a = new BABYLON.Vector3(1e9, 1e9, 1e9), b = new BABYLON.Vector3(-1e9, -1e9, -1e9); for (let i = 0; i < P.length; i += 3) { a.minimizeInPlaceFromFloats(P[i], P[i + 1], P[i + 2]); b.maximizeInPlaceFromFloats(P[i], P[i + 1], P[i + 2]) } g._boundingInfo = new BABYLON.BoundingInfo(a, b); g._extend = { minimum: a.clone(), maximum: b.clone() }; m.setBoundingInfo(new BABYLON.BoundingInfo(a, b, m.computeWorldMatrix(true))) };
