'use strict';
// Послушание отряда: сказали ждать — ждут. Без приказа не штурмуют, после приказа остаются на месте
const OBEY = { STAY: new Set(['hold', 'face', 'cover', 'door', 'go', 'wait', 'act', 'look', 'nade']) };
// новые фразы и те, что раньше делали не то
for (const [a, g, L] of [
  ['order', 'stack', 'Ждать у двери|Ждите у двери|Стойте у двери|Встаньте у двери|К двери|Построиться у двери|Приготовиться к штурму'],
  ['order', 'hold', 'Ждите приказа|Стоять на месте|Без команды не входить|Не входить|Никому не заходить|Отставить|Отставить штурм'],
  ['order', 'assault', 'Начинаем штурм|Штурмуйте здание']]) for (const t of L.split('|')) if (!CMD.L.some(c => c.t === t)) CMD.L.push({ t, a, g, k: CMD.tok(t) });
OBEY.fix = { 'Готовьтесь, переговоры сорвались': ['order', 'stack'], 'Меняем план': ['order', 'hold'], 'Ждём, пока приедут все': ['order', 'hold'], 'Держите этот этаж': ['order', 'hold'], 'Подай знак': ['say', '', 'Я здесь, вижу тебя.'], 'Действуем быстро': ['pace'], 'Раскрываемся': ['pace'], 'Газ по моей команде': ['gasw'], 'Обойди через двор': ['order', 'left'], 'Он вооружён': ['order', 'cover'], 'Он спрятался': ['face', 'sus'], 'Цель слева': ['tgt', 'left'], 'Цель справа': ['tgt', 'right'], 'Цель наверху': ['tgt', 'up'], 'Следи за улицей': ['face', 'back'], 'Все из кузова': ['order', 'follow'],
  'Один к двери': ['part', 'one'], 'Двое со мной': ['part', 'with'], 'Двое остаются здесь': ['part', 'stay'], 'Разделитесь': ['part', 'half'], 'Первая группа, вперёд': ['part', 'g1'], 'Вторая группа, вперёд': ['part', 'g2'], 'Первая прикрывает вторую': ['part', 'cov'], 'Поменяйте группы': ['part', 'swap'], 'Поменяйтесь местами': ['part', 'swap'] };
for (const c of CMD.L) { const f = OBEY.fix[c.t]; if (f) { c.a = f[0]; c.g = f[1]; if (f[2]) c.r = f[2] } }
CMD.w = {}; for (const c of CMD.L) for (const w of new Set(c.k)) CMD.w[w] = (CMD.w[w] || 0) + 1;
// «не»: «не открывай дверь» больше не открывает дверь
OBEY.not = t => / не (?!двиг)/.test(' ' + VOX.norm(t) + ' ');
{ const f = CMD.score; CMD.score = (c, T) => f(c, T) * (c.k.includes('не') === T.includes('не') ? 1 : .45) }
{ const f = VOX.find; VOX.find = t => { const L = f(t); if (!/ не (вход|заход|войд|зайд|штурм|врыв|лом|взры|взор|выби|вскры|откры|лез|ид)/.test(t)) return L; const R = L.filter(k => !['assault', 'clear', 'kick', 'blast', 'open', 'go', 'window', 'sky', 'quietgo'].includes(k)); return R.length ? R : ['hold'] } }
Object.assign(CMD.do, {
  pace: () => { TAC.quiet = 0; for (const p of SQ.ready()) p.low = 0; return 'Понял, работаем быстро. Жду приказа.' },
  gasw: M => { SQ.set(M, () => ({ k: 'wait', s: TAC.sig })); SQ.order(M, 'gas', {}, 1); return 'Газ готов. Жду сигнал «Пошли!».' },
  tgt: (M, g) => { TAC.rules = 'free'; TAC.rset = 1; return CMD.do.face(M, g) && 'Вижу направление!' },
  part: (M, g) => { if (['g1', 'g2', 'cov', 'swap', 'half'].includes(g)) { const L = SQ.ready().filter(p => p.grp && near(p, G.player) < 90); if (g === 'half' && new Set(L.map(p => p.grp)).size < 2) L.forEach((p, i) => GRP.set(p, i < Math.ceil(L.length / 2) ? 1 : 2)); if (L.length) M = L.sort((a, b) => a.grp - b.grp) } if (g === 'one') { SQ.order(M.slice(0, 1), 'stack', {}); if (M.length > 1) SQ.order(M.slice(1), 'hold', {}); return 'Иду к двери.' } if (M.length < 2) return 'Я тут один.'; const P = G.player, n1 = M.filter(p => p.grp === 1).length, h = n1 && n1 < M.length ? n1 : Math.ceil(M.length / 2), A = M.slice(0, h), B = M.slice(h), a = P.h, go = (L, s, f = 0) => { const q = { x: P.x + Math.sin(a + s * 1.57) * (s ? 4.5 : 0) + Math.sin(a) * f, z: P.z + Math.cos(a + s * 1.57) * (s ? 4.5 : 0) + Math.cos(a) * f }; SQ.order(L, 'go', q) };
    if (g === 'with') { SQ.order(M.slice(0, 2), 'follow', {}); if (M.length > 2) SQ.order(M.slice(2), 'hold', {}); return 'Двое с тобой, остальные ждут.' } if (g === 'stay') { SQ.order(M.slice(0, 2), 'hold', {}); if (M.length > 2) SQ.order(M.slice(2), 'follow', {}); return 'Двое остаются.' } if (g === 'half') { go(A, 1); go(B, -1); return 'Разделились на две группы. Ждём.' } if (g === 'g1' || g === 'g2') { const [X, Y] = g === 'g1' ? [A, B] : [B, A]; go(X, 0, 7); SQ.order(Y, 'hold', {}); return 'Группа пошла, вторая ждёт.' } if (g === 'cov') { SQ.order(A, 'cover', {}); SQ.order(B, 'follow', {}); return 'Прикрываем.' }
    const pos = M.map(p => ({ x: p.x, z: p.z })); SQ.set(M, (p, i, n) => { const q = pos[(i + h) % n]; return [{ k: 'go', x: q.x, z: q.z }, { k: 'hold' }] }); return 'Меняемся.' } });
for (const k of ['pace']) CMD.solo.add(k);
// слова для людей не гонят отряд внутрь
{ const f = CMD.do.civ; CMD.do.civ = (M, g, c, t) => g === 'out' && /^(Всем покинуть|Уведи людей|Бегите к|Идите за мной)/.test(c.t) && !OBEY.in(G.player) && G.people.some(h => h.hostage && h.st === 'surr') ? 'Люди внутри. Скажи «Выводи людей», и отряд зайдёт за ними.' : f(M, g, c, t) }
// путь в обход: если дверь трогать нельзя, она считается стеной
{ const f = TAC.path; TAC.path = (a, b) => { const g = TAC.grid; if (!a.noopen || a.kind !== 'cop' || !g || g.row < g.m) return f(a, b); const L = []; for (const d of BANK.doors) { if (!d.lock || d.brk) continue; const w = (d.w || 1.2) / 2 + .4, x = d.ax === 'x' ? w : .45, z = d.ax === 'x' ? .45 : w; for (let i = -x; i <= x; i += .25) for (let j = -z; j <= z; j += .25) { const c = TAC.cell({ x: d.cx + i, z: d.cz + j }); if (c >= 0 && g.w[c]) { g.w[c] = 0; L.push(c) } } } const r = f(a, b); for (const c of L) g.w[c] = 1; return r } }
// приказ запоминается: после дела боец остаётся, где поставили, или снова идёт за командиром
{ const f = SQ.set; SQ.set = (men, L, add) => { f(men, L, add); for (const p of men) { const l = p.q.at(-1); p.cmd = 1; p.std = !l ? null : l.k === 'follow' ? { k: 'follow', i: l.i } : OBEY.STAY.has(l.k) ? { k: 'hold' } : null } } }
{ const f = SQ.order; SQ.order = (men, k, A = {}, add) => { const run = k === 'cuff' && men.length && !G.people.some(s => s.kind === 'sus' && ['surr', 'stun'].includes(s.st) && !s.car && near(s, men[0]) < 45) && G.people.some(s => s.kind === 'sus' && s.st === 'run' && !s.car && !s.gone && near(s, men[0]) < 60); // «к двери», когда смотришь мимо: берём ближайшую
  if (['stack', 'check', 'kick', 'blast', 'open'].includes(k) && A.x === undefined && !A.d && !(TAC.doorAt(TAC.look()) || TAC.near(G.player, 9))) { const d = TAC.near(G.player, 45); if (d) A = { d } }
  const r = f(men, k, A, add);
  if (r && (run || k === 'assault' && !SQ.inBank())) for (const p of men) { if (run) p.q = []; p.cmd = 1; p.std = { k: 'free' } }
  if (r && ['stack', 'check', 'hold', 'cover', 'ring', 'left', 'right', 'back'].includes(k)) for (const p of men) for (const o of p.q) o.nf = 1; return r } }
{ const f = SQ.idle; SQ.idle = (p, dt) => { const s = p.std; if (s && s.k === 'follow') { p.q.push({ k: 'follow', i: s.i }); return } if (s && s.k === 'hold') { if (s.x !== undefined && d2(s.x, s.z, p.x, p.z) > 1.2) p.q.push({ k: 'go', x: s.x, z: s.z, nf: 1 }); p.q.push({ k: 'hold' }); return SQ.still(p, dt) } f(p, dt);
  // сами вяжут, лечат и выводят только тех, кого видят: дверь ради этого не ломают
  const o = p.q[0]; if (o && ['cuff', 'aid', 'lead'].includes(o.k)) { const t = o.s || G.people.find(q => q.hostage && q.st === 'surr' && near(q, p) < 11); o.nf = 1; o.max = 25; if (t && t !== G.player && (!TAC.los(p, t) || OBEY.in(p) !== OBEY.in(t))) { if (t.cuffer === p) t.cuffer = null; if (t.helper === p) t.helper = null; p.q = []; p.nt = 2 } } } }
OBEY.in = p => SITE.has(SITE.cur, p);
OBEY.free = p => { const u = p.unit; return u.bye || u.ord || u.back || u.leaving };
{ const f = SQ.use; SQ.use = p => { if (f(p)) return true; if (!p.cs || p.car || p.busy || p.st === 'dead' || p.st === 'stun' || OBEY.free(p) || !['swat', 'backup'].includes(p.unit.kind) || p.std?.k === 'free') return false; return !!(p.cmd || TAC.on || p.unit.kind === 'swat') } }
{ const f = UNIT.member; UNIT.member = (p, dt) => { const o = p.q?.[0], u = p.unit; if (o && p.cs) { p.noopen = o.nf && !OBEY.in(p) ? 1 : 0; if (o.stay && p.std?.k === 'hold' && p.v < .3) { p.std.x = p.x; p.std.z = p.z } if (o.nf && o.k === 'go' && p.v < .2 && (o.nt = (o.nt || 0) + dt) > 3) { p.q.shift(); return } }
  // командир уехал или вызов давно закрыт: отряд свободен
  if (p.cmd && !p.car && (p.partner ? G.player.car && G.player.car.sp > 4 : near(u.c, G.player) > 90 && near(p, G.player) > 90 || u.back && u.t > 180)) { p.cmd = 0; p.std = null; if (!p.partner) p.q = [] } return f(p, dt) } }
{ const f = ORD.give; ORD.give = (us, k) => { const r = f(us, k); if (r) for (const u of us) if (u.ord || u.bye || u.leaving) for (const p of u.crew) { p.q = []; p.cmd = 0; p.std = null; p.noopen = 0 } return r } }
// любой приказ бойцам ставит их под команду; «стоячие» приказы не открывают двери
OBEY.quiet = new Set(['door', 'face', 'low', 'reload', 'gun', 'say', 'photo', 'part']);
{ const f = CMD.run; CMD.run = (c, text) => { const M = CMD.men(text); if (!M.length && !CMD.solo.has(c.a) && UNIT.list.some(u => ['swat', 'backup'].includes(u.kind) && !u.leaving && u.st === 'go')) { OBEY.pend = { c, text }; UI.radioLine('Вы', text); UI.toast(`Приказ «${c.t}» передан: отряд выполнит, как приедет`, 'ok'); return true } const r = f(c, text); if (!CMD.solo.has(c.a)) for (const p of M) { p.cmd = 1; if (OBEY.quiet.has(c.a)) for (const o of p.q || []) o.nf = 1 } return r } }
{ const f = UNIT.update; let t = 0; UNIT.update = dt => { f(dt); if (OBEY.pend && (t += dt) > .5) { t = 0; if (!UNIT.list.length) OBEY.pend = null; else if (SQ.ready().some(p => !p.partner && p.cs && near(p, G.player) < 90)) { const o = OBEY.pend; OBEY.pend = null; CMD.run(o.c, o.text) } } } }
