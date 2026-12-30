'use strict';
// 10.0: серый броневик спецназа. Тот же кузов, что у «Тарана», но без тарана: рисованные панели и объёмный обвес
const GROM = { K: {} };
// борт: X(z), Y(y) переводят метры в точки рисунка; side 0 левый, 1 правый
GROM.side = (g, X, Y, l, px, py, no, txt) => {
  const bk = GROM.b, DK = bk ? '#0d0f11' : '#24292e', LN = bk ? 'rgba(4,5,6,.95)' : 'rgba(18,22,26,.85)', HI = bk ? 'rgba(176,187,198,.6)' : 'rgba(222,229,235,.42)', R = seeded(5);
  const path = P => { g.beginPath(); P.forEach(([z, y]) => g.lineTo(X(z), Y(y))); g.closePath() }, fill = (P, c) => { path(P); g.fillStyle = c; g.fill() }, seam = (P, w = .016) => { g.save(); g.translate(1.5, 2.5); path(P); g.strokeStyle = HI; g.lineWidth = w * px * .7; g.stroke(); g.restore(); path(P); g.strokeStyle = LN; g.lineWidth = w * px; g.stroke() }, dot = (z, y, r, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(X(z), Y(y), r * px, r * py, 0, 0, 6.3); g.fill() }, bolt = (z, y) => { dot(z, y, .017, 'rgba(16,20,24,.8)'); dot(z, y + .004, .011, 'rgba(205,213,220,.85)') };
  // тени: книзу темнее, сверху чуть светлее
  const sh = g.createLinearGradient(0, Y(2.3), 0, Y(.4)); sh.addColorStop(0, bk ? 'rgba(190,205,220,.2)' : 'rgba(255,255,255,.08)'); sh.addColorStop(.45, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(10,12,14,.5)'); g.fillStyle = sh; g.fillRect(0, 0, 2048, 768);
  // тёмный низ, передний и задний бампер
  fill([[1.15, .72], [-1, .72], [-1, 0], [1.15, 0]], DK); fill([[l / 2, .93], [2.82, .93], [2.72, .4], [l / 2, .4]], DK); fill([[-l / 2, .84], [-2.35, .84], [-2.35, .4], [-l / 2, .4]], DK);
  // арки колёс: чёрная накладка с болтами
  for (const [z, r] of [[2.04, .56], [-1.64, .56]]) { g.strokeStyle = bk ? '#363c43' : '#1d2125'; g.lineWidth = .17 * py; g.beginPath(); g.ellipse(X(z), Y(.56), (r + .2) * px, (r + .2) * py, 0, Math.PI, 6.2832); g.stroke(); for (let i = 1; i < 12; i++) { const a = i / 12 * Math.PI; bolt(z + Math.cos(a) * (r + .24), .56 + Math.sin(a) * (r + .24)) } }
  // двери: шов, усиленная плита, петли
  for (const [a, b] of [[.92, .06], [-.1, -.8]]) { fill([[a, 1.14], [b, 1.14], [b, .82], [a, .82]], bk ? 'rgba(92,101,110,.55)' : 'rgba(30,35,40,.55)'); for (let i = 0; i < 5; i++) bolt(lerp(a, b, .06 + i * .22), 1.1); for (const y of [1.24, 1.8]) { fill([[a + .02, y + .07], [a - .1, y + .07], [a - .1, y - .05], [a + .02, y - .05]], bk ? 'rgba(118,128,138,.75)' : 'rgba(28,33,38,.8)'); bolt(a - .01, y + .04); bolt(a - .01, y - .02) } }
  // ящики сзади
  for (const P of [[[-1.16, 1.95], [-2.08, 1.95], [-2.08, 1.7], [-1.16, 1.7]], [[-2.14, 1.95], [-2.86, 1.95], [-2.86, 1.7], [-2.14, 1.7]], [[-2.26, 1.6], [-2.86, 1.6], [-2.86, 1.1], [-2.42, 1.1]]]) { fill(P, bk ? 'rgba(84,93,102,.4)' : 'rgba(24,29,34,.42)'); seam(P, .02); for (const [z, y] of P) bolt(z + (z > P[1][0] + .3 ? -.06 : .06), y + (y > 1.6 || y === 1.47 ? -.05 : .05)) }
  // решётка выпуска воздуха на крыле
  for (let i = 0; i < 6; i++) fill([[1.56 - i * .012, 1.27 - i * .045], [1.2 - i * .012, 1.27 - i * .045], [1.2 - i * .012, 1.247 - i * .045], [1.56 - i * .012, 1.247 - i * .045]], 'rgba(14,17,20,.85)');
  seam([[2.95, 1.28], [1.68, 1.36], [1.68, 1.33], [2.95, 1.25]], .01);
  // мелкие надписи и знаки
  txt(g, 'В-' + no, X(2.35), Y(1.3), .13 * py, '#e9edf0', 2); txt(g, 'ДАВЛЕНИЕ 6,5', X(-1.64), Y(1.43), .055 * py, '#e9edf0', 2, 0, 700); txt(g, 'ТОПЛИВО', X(-2.6), Y(1.52), .05 * py, '#f0b92c', 2, 0, 800);
  { const z = -2.66, y = 1.3, s = .09; fill([[z + s, y - s * .8], [z - s, y - s * .8], [z, y + s]], '#f0b92c'); fill([[z + .012, y + .05], [z - .012, y + .05], [z - .008, y - .02], [z + .008, y - .02]], '#1b1f23'); dot(z, y - .05, .012, '#1b1f23') }
  // светоотражающая полоса по низу дверей
  for (let i = 0; i < 14; i++) fill([[.95 - i * .132, .775], [.95 - (i + 1) * .132, .775], [.95 - (i + 1) * .132, .735], [.95 - i * .132, .735]], i % 2 ? '#d7dde2' : '#b3272b');
  // потёртости и пыль у порогов
  for (let i = 0; i < 150; i++) { const z = (R() - .5) * l, y = .42 + R() * R() * .9; g.fillStyle = R() < .5 ? `rgba(140,122,98,${.05 + R() * .1})` : `rgba(215,221,226,${.08 + R() * .16})`; g.fillRect(X(z), Y(y), 2 + R() * 26, 1 + R() * 2.5) }
};
// крыша: швы, люк, шершавые дорожки, номер борта целиком на задней части
GROM.top = (g, l, w, no) => {
  const bk = GROM.b, HL = bk ? 'rgba(140,151,162,.6)' : 'rgba(18,22,26,.8)', T = (z, x) => [(z / l + .5) * 1024, 1536 + (.5 - x / w) * 512], q = (z0, z1, x0, x1, c, line) => { const [a, b] = T(z0, x0), [d, e] = T(z1, x1), r = [Math.min(a, d), Math.min(b, e), Math.abs(a - d), Math.abs(b - e)]; if (line) { g.strokeStyle = c; g.lineWidth = line; g.strokeRect(...r) } else { g.fillStyle = c; g.fillRect(...r) } }, R = seeded(9);
  for (const [a, b, c, d] of [[.9, -.85, -.85, -.35], [.9, -.85, .35, .85], [-1.25, -2.95, -.95, -.55], [-1.25, -2.95, .55, .95]]) { q(a, b, c, d, bk ? 'rgba(78,86,94,.5)' : 'rgba(26,31,36,.62)'); for (let i = 0; i < 260; i++) { const [x, y] = T(lerp(a, b, R()), lerp(c, d, R())); g.fillStyle = R() < .5 ? 'rgba(0,0,0,.4)' : 'rgba(200,208,215,.25)'; g.fillRect(x, y, 2, 2) } }
  q(.98, -.92, -.98, .98, HL, 4); q(-1.12, -3.08, -1.05, 1.05, HL, 4); q(.55, -.35, -.3, .3, HL, 5); q(.5, -.3, -.26, .26, 'rgba(210,218,225,.3)', 2);
  // капот
  q(2.85, 1.75, -.55, .55, HL, 4); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) q(2.4 - i * .09, 2.36 - i * .09, s * .16, s * .46, 'rgba(12,15,18,.85)');
  g.save(); g.translate(...T(-2.1, 0)); g.rotate(Math.PI / 2); g.scale(1, 1024 / l / (512 / w)); g.font = `900 ${512 / w * .5}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#eef1f3'; g.fillText(String(no), 0, 0); g.restore()
};
// объёмный обвес: один образец на все машины
GROM.make = (nose, bk) => {
  const g = new VB(0, 0), DK = bk ? '#343a40' : '#22272c', ST = bk ? '#6a737b' : '#3a4147', SV = bk ? '#b3bcc4' : '#9aa3ab', T = bk ? '#5b636b' : '#4d555c'; g.at(0, 0, 0, 0); const l = 3.23, B = (a, b, r = .035, c = DK) => g.beam(a, b, r, c);
  for (const s of [-1, 1]) {
    // подножка с рёбрами, поручень, шноркель
    g.box(s * 1.24, .4, .05, .26, .07, 1.85, DK, 9); for (let i = 0; i < 8; i++) g.box(s * 1.25, .47, .85 - i * .23, .2, .012, .06, SV, 9); for (const z of [.7, -.6]) B([s * 1.05, .62, z], [s * 1.22, .43, z], .03);
    B([s * .84, 2.45, .6], [s * .84, 2.45, -.8], .02, ST); for (const z of [.6, -.1, -.8]) B([s * .84, 2.32, z], [s * .84, 2.45, z], .018, ST);
    // решётки на задних окнах
    for (const [a, b] of [[-1.18, -1.86], [-2.02, -2.62]]) { for (const y of [2.2, 2.31, 2.42]) B([s * 1.0, y, a], [s * 1.0, y, b], .012, ST); for (let i = 0; i < 4; i++) B([s * 1.005, 2.11, lerp(a, b, .08 + i * .28)], [s * .99, 2.5, lerp(a, b, .08 + i * .28)], .012, ST) }
    // багажник на крыше: рейлинги и стойки
    B([s * .8, 2.76, -1.2], [s * .8, 2.76, -2.6], .024, ST); for (const z of [-1.2, -1.9, -2.6]) B([s * .8, 2.5, z], [s * .8, 2.76, z], .022, ST);
    // прожекторы
    g.box(s * .7, 2.38, .62, .2, .15, .13, DK, 9); g.box(s * .7, 2.4, .69, .16, .11, .012, '#fff3d6', 8)
  }
  for (const z of [-1.2, -1.67, -2.13, -2.6]) B([-.8, 2.65, z], [.8, 2.65, z], .02, ST);
  g.at(0, 0, 0, .23); // груз: ящик, канистры, скатка
  g.box(-.38, 2.44, -1.6, .66, .24, .66, T, 9); for (const x of [-.6, -.16]) g.box(x, 2.44, -1.6, .05, .255, .68, DK, 9); for (const s of [0, 1]) { g.box(.3 + s * .26, 2.44, -1.55, .2, .3, .42, '#4a5338', 9); g.box(.3 + s * .26, 2.74, -1.5, .07, .04, .1, DK, 9) } B([-.6, 2.52, -2.55], [.6, 2.52, -2.55], .1, '#5a5f55'); for (const x of [-.35, .35]) g.box(x, 2.41, -2.55, .05, .22, .22, DK, 9);
  g.at(0, 0, 0, 0); // световая балка над лобовым стеклом
  g.box(0, 2.38, .64, 1.14, .09, .08, DK, 9); for (let i = 0; i < 10; i++) g.box(-.5 + i * .111, 2.4, .684, .085, .055, .01, '#fff3d6', 8);
  if (!nose) { // кенгурятник, лебёдка, крюки
    for (const s of [-1, 1]) { B([s * .42, .5, l + .02], [s * .42, 1.3, l + .1], .045); B([s * .42, 1.3, l + .1], [s * .3, 1.44, l - .06], .04); B([s * .42, .62, l + .06], [s * 1.02, .66, l + .02], .035); B([s * 1.02, .66, l + .02], [s * 1.02, 1.12, l - .02], .035); B([s * 1.02, 1.12, l - .02], [s * .42, 1.2, l + .09], .035); B([s * .72, .64, l + .04], [s * .72, 1.16, l + .04], .02, ST); g.box(s * .62, .58, l + .05, .06, .1, .1, '#b3272b', 9); g.box(s * .27, .92, l + .12, .2, .15, .1, DK, 9); g.box(s * .27, .94, l + .175, .16, .11, .012, '#fff3d6', 8) }
    for (const y of [.66, .88, 1.12, 1.3]) B([-.42, y, l + .03 + (y - .5) * .09], [.42, y, l + .03 + (y - .5) * .09], .03); g.box(0, .56, l + .02, .62, .17, .16, ST, 9); for (let i = 0; i < 9; i++) g.box(-.2 + i * .05, .585, l + .1, .03, .12, .03, i % 2 ? SV : '#737c84', 9); g.box(0, .52, l + .12, .05, .08, .05, '#b3272b', 9)
  }
  const m = g.raw('grk' + (nose ? 1 : 0) + (bk ? 'b' : '')); m.isVisible = false; m.isPickable = false; return m
};
{ const f = G.fleetCar; G.fleetCar = (id, ...a) => { const c = f(id, ...a); if (c.body === 'grom' && /^swatb?$/.test(c.o.livery)) { const k = c.nose ? 1 : 0, bk = c.o.livery === 'swatb'; c.add(GROM.K[k + (bk ? 'b' : '')] ||= GROM.make(k, bk)) } return c } }
// чёрная версия: тот же рисунок, но швы, плиты и болты светлее краски, чтобы детали читались
{ const f = CARS.livery; CARS.livery = (kind, body) => { if (kind !== 'swatb') return f(kind, body); const L = CARS.liv, k = 'swat' + body, q = 'swatb' + body; if (L[q]) return L[q]; const old = L[k]; delete L[k]; GROM.b = 1; try { L[q] = f('swat', body) } finally { GROM.b = 0; if (old) L[k] = old; else delete L[k] } return L[q] } }
// гараж: на месте «Грома» можно взять серый или чёрный
{ const n = 14, f = DEPOT.menu; DEPOT.menu = () => { DEPOT.slots[n - 1].id = 'grom'; f(); const e = $('garage').querySelector('.cards'), F = FLEET.gromb; e.insertAdjacentHTML('beforeend', `<button data-dep="14b"><b>14. ${F.name}</b><span>${F.sub}</span></button>`) }; const g = DEPOT.bring; DEPOT.bring = q => { if (parseInt(q) === n) { const c = DEPOT.car(DEPOT.slots[n - 1]), id = String(q).endsWith('b') ? 'gromb' : 'grom'; if (c && c.fleet !== id && !c.occ.length) c.dispose(); DEPOT.slots[n - 1].id = id } return g(parseInt(q)) } }
