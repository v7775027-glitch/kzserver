'use strict';
// 500 голосовых команд: фразы сравниваются по словам, а не буква в букву. Если непонятно, напарник переспрашивает
const CMD = { L: [], w: {} };
// действие ~ ответ: фразы через |
CMD.T = `
room:any: Проверь комнату|Осмотри ряды=cash|Проверь склад=b0|Проверь холодильную комнату=b1|Проверь подвал=vault|Проверь палаты=of1|Проверь классы=of1|Проверь VIP-комнату=of1|Проверь серверную=of2|Проверь за баром=east|Проверь балкон=gal|Проверь лестницу=gal|Проверь пожарную лестницу=gal|Проверь туалет=west|Заговори с ним=hall|Проверь кассы=hall
floor: Проверь этаж|Держите этот этаж|Все на второй этаж
clearall: Проверь, все ли вышли|Проверьте на ловушки
look: Проверь шкаф|Проверь под кроватью|Проверь лифт|Проверь этот угол|Проверь сумку|Осмотри тело|Ищи улики|Забери улику|Подбери оружие|Проверь ящики|Проверь угнанные машины|Соберите оружие|Проверь его телефон|Сними отпечатки|Возьми образец на анализ|Проверь карманы|Опечатай помещение|Проверь за спиной
photo: Сфотографируй это|Сними их на камеру|Составь фоторобот
cams: Посмотри камеры|Подключись к камерам|Скопируй запись с камер
order:roof: Проверь крышу|Спускайтесь на тросе=sky|Займи высоту|Он на крыше
order:check: Просунь камеру под дверь|Послушай, что за дверью|Приоткрой дверь|Проверь, кто за стеной
order:kick: Бей тараном|Разбей окно=window|Уберите баррикаду|Открой камеру
order:open: Взломай замок|Открой дверь
order:blast: Ставь заряд на стену
order:assault: Заходите с двух сторон|Берём всех сразу|Действуем быстро|Заходим через пролом|Готовьтесь, переговоры сорвались|Раскрываемся
order:follow: Соберитесь вместе|Двое со мной|Не заходить без меня|Прикрой сзади|Прикрой слева|Прикрой справа|Пойдём выпьем кофе|Идите в два ряда|Стройся в линию|Щиты сомкнуть|Держать линию
order:hold: Ждать подмогу|Спрячься и наблюдай|Таран, жди сигнала|Двое остаются здесь|Замри здесь|Медленно тесним толпу=follow
order:back: Отойди подальше|Отойдите на сто метров|Все к выходу|Уходим незаметно|Отходим за щиты|Все из кузова|Возвращаемся на базу
order:quiet: Действуем скрытно|Соблюдать тишину в эфире|Поставь глушитель|Медленно вперёд
order:cover: Прижмитесь к стене|Щит вперёд|Встань за колонну|Встань за стойку
order:cuff: Берите зачинщика|Найди главаря|Он спрятался=clear|Вали его на землю|Бей шокером|Отрежь им путь|Беги наперерез|Лезь через забор|Обойди через двор|Проверь наручники
order:car: Посади его в камеру|Выгружайте заключённого|Везём в тюрьму|Экипаж, заберите задержанного
order:aid: Дай аптечку|Останови кровь|Делай массаж сердца|Проверь пульс|Положи его на бок|Накрой его одеялом|Оставайся с раненым|Иди к раненому|Врача внутрь|Перевяжи себя|Вытащи его из машины|Проверь водителя
order:fire: Огонь на подавление|Стреляй первым|Очередями|Цель слева|Цель справа|Цель наверху|Цель за укрытием|Он вооружён
order:alive: Стреляй по ногам|Возьми шокер|Возьми резиновые пули|Возьми дубинку|Стреляй только в ответ|Одиночными
order:nofire: Опусти оружие|Убери оружие|Береги патроны|Стреляй после меня|Не трогай сумку|Отвлеки его
order:flash: Ослепи их гранатой
order:smoke: Кидай дым в пролом
order:gas: Газ по моей команде
order:ring: Перекрой чёрный ход|Рассредоточьтесь|Заблокируй выходы|Встань за зданием|Экипаж, перекройте выходы|Никого не выпускать|Займите позиции вокруг
order:sup: Прикрывайте меня огнём
sig: Меняем план|Подай знак
door:hold: Держи дверь|Никого не впускать|Держи коридор|Держи лестницу|Держи окно|Встань у входа|Встань у чёрного хода|Держи пролом|Охраняй палату|Следи за улицей|Один к двери|Встань у двери слева|Встань у двери справа
door:close: Закрой дверь|Закрой магазин|Закрой камеру|Опусти жалюзи
door:lock: Запри дверь|Закрой все двери=all|Заблокируй дверь мебелью
knock: Постучи в дверь|Позвони в квартиру|Скажи, что мы из полиции|Обойди соседей
split: Разделитесь|Первая группа, вперёд|Вторая группа, вперёд|Первая прикрывает вторую|Поменяйте группы|Поменяйтесь местами
go:ahead: Иди первым|Веди вперёд|Шаг вперёд|Подойди ближе|Беги|Иди шагом|Ползи|Перелезь через это
go:last: Иди последним|Шаг назад|Вернись на прошлое место
go:left: Шаг влево|Встань слева
go:right: Шаг вправо|Встань справа
go:stairs: Иди к лестнице|Иди к лифту
go:down: Все вниз
go:car: Встань у машины|Все в кузов
go:cellar: Заходите через подвал|Он в подвале
low: Пригнись|Сядь за столик|Спрячьтесь пониже
up: Встань|Встань в полный рост
face:left: Смотри налево
face:right: Смотри направо
face:back: Смотри назад|Проверь тыл
face:door: Смотри на дверь
face:win: Смотри на окна
face:sus: Держи его на прицеле|Следи за ним|Смотри на его руки|Не отводи глаз|Охраняй его|Проследи за ним тайно|Не потеряй его
face:me: Смотри на меня
face:up: Смотри наверх|Смотри вниз
lights:off: Выруби свет|Погаси лампу|Отключи электричество
lights:on: Включи свет|Включи резервный свет|Поставь генератор|Включи общий свет
torch: Включи фонарь|Посвети в пролом|Посвети сюда|Включи лазер
reload: Перезарядись|Проверь оружие|Дай патроны|Выдай оружие
gun:pistol: Возьми пистолет|Поменяемся оружием
gun:carbine: Возьми автомат
gun:shotgun: Возьми дробовик
air: Стреляй в воздух
tires: Стреляй по колёсам
cmd:down: Прикажи ему лечь|Лечь на пол|Вы окружены|Последнее предупреждение|Повернись спиной|Руки за голову|Встань на колени|Не двигайся|Иди ко мне медленно|Отпусти человека|Выходи по одному|Открой дверь сам|Прикажи поднять руки
uncuff: Сними наручники|Отпусти его|Пусть едет дальше|Развяжи его
rights: Зачитай права
ask: Допроси его|Спроси, где остальные|Спроси имя|Как тебя зовут?|Чего ты хочешь?|Покажи ему фото|Кто у них главный?
seat: Посади его у стены
civ:out: Выводи людей на улицу|Всем покинуть здание|Выведи детей на улицу|Уведи людей от стены|Бегите к выходу|Идите за мной к выходу|Уберите людей из здания
civ:calm: Успокой человека|Вы в безопасности|Не кричите|Успокой пациента|Разними их|Попроси сделать музыку тише|Никто не пострадает|Врач тебе поможет|Подумай о семье|Мы можем договориться|Суд это учтёт|Дай мне пять минут
civ:ask: Опроси свидетеля|Собери показания|Куда он убежал?|Кто-нибудь ранен?|Спроси директора|Узнай, кто здесь живёт|Проверь список гостей|Попроси документы
civ:hold: Лежать всем на полу|Всем оставаться на местах|Спрячьтесь под стол|Держитесь за руки|Закройте двери и ждите|Собери детей в спортзале|Останови того человека
civ:push: Прогони толпу|Убери журналистов|Останови движение толпы|Экипаж, отгоните толпу
child: Найди ребёнка|Позвони родителям
docs: Проверь документы у всех|Проверь пропуск|Проверь, есть ли розыск|Проверь на алкоголь|Проверь страховку
unit:medic: Вызови скорую|Готовьте носилки|Позови врача|Привези каталку|Несите к машине скорой|Отведи его к скорой|Неси раненого|Кому хуже всех?|Везём в больницу
unit:swat: Вызови ещё спецназ
unit:backup: Вызови подмогу|Все машины ко мне|Экипаж, смените нас|Вызови ещё экипаж|Собери всех сюда
unit:heli: Вызови вертолёт|Вертолёт, посвети сюда|Вертолёт, ищи беглеца
unit:tow: Вызови эвакуатор|Забери машину на стоянку|Убери обломки|Отгони машину
unit:spikes: Поставь шипы|Зажми его с двух сторон|Перекройте следующий перекрёсток
unit:transport: Вызови автозак
helioff: Вертолёт, возвращайся
firemen: Вызови пожарных|Перекрой газ|Нажми пожарную тревогу
spray: Потуши огонь|Возьми огнетушитель
sapper: Вызови сапёров|Отправь робота|Проверь устройство роботом
block: Перекрой дорогу|Перекрой улицу слева|Перекрой улицу справа|Поставь конусы|Растяни ленту|Поставь знак|Открой одну полосу=off|Регулируй движение|Останови движение|Пропусти скорую=off|Снять оцепление=off
plate: Пробей номер|Проверь, не в угоне ли машина|Проверь его по базе
pull: Прижми ту машину|Попроси выйти из машины|Обгони его
trunk: Проверь машину|Открой багажник
fineit: Выпиши штраф|Сделай предупреждение|Замерь скорость|Составь протокол
car:go: Езжай на вызов|Срежь через двор|Держи дистанцию|Патрулируй этот район|Разрешаю таранить|Не таранить
car:home: Езжай в участок|Поехали домой|Отвези улики в лабораторию|Едем на заправку
car:stop: Встань у обочины|Припаркуйся задом|Заезжай в гараж
car:turn: Развернись|Поверни налево|Поверни направо
car:bring: Подгони машину сюда|Уберите машины от здания
car:stay: Останься в машине
car:fix: Почини машину
car:lamp: Включи дальний свет|Осветите фарами вход|Включи аварийку
car:horn: Поговори в громкоговоритель
siren:off: Экипаж, выключите сирены
endchase: Прекратить погоню|Операция закончена|Экипаж, возвращайтесь к патрулю
ram: Таран, ломай стену|Таран, ломай ворота|Таран, бей здесь|Таран, ещё раз|Веди «Таран» ты|Таран, вперёд
ramcall: Вызови «Таран»|Я сам поведу «Таран»|Таран, закрой нас бортом|Таран, подними лестницу
ramback: Таран, назад|Расчисти проход
neg: Позвони преступнику|Тяни время|Предложи обмен|Попроси отпустить раненых|Пообещай машину|Передай им еду|Приведи родных|Дай поговорить с заложником|Я захожу без оружия
count: Сколько там заложников?|Сколько их осталось?|Пересчитай задержанных|Покажи, где враги
sniper: Снайпер, займи крышу|Снайпер, кого видишь?|Снайпер, смени позицию|Снайпер, следи за окном
drone: Дрон, облети здание|Дрон, залети внутрь|Дрон, следи за ним|Отследи телефон
plan: Покажи план здания|Покажи, где отряд
report: Всем доложить|Назови своё место|Все живы?|Кто отличился?
where: Куда он поехал?|Мы его потеряли|Объяви в розыск
mark: Поставь метку здесь|Убери метку=off
task: Повтори задание|Что говорит штаб?|Что будем делать?|Где ближайший вызов?
dog:sit: Собака, сидеть|Собака, лежать
dog:follow: Собака, рядом
dog:bark: Собака, голос
dog:search: Ищи человека|Ищи взрывчатку|Ищи запрещённое
dog:guard: Собака, охраняй его
dog:off: Собака, отпусти его
dog:car: Собака, прыгай в машину
convoy: Собери кортеж|Встань впереди кортежа|Встань сзади кортежа|Не пропускать чужих|Меняем маршрут|Увеличить скорость кортежа
music:off: Выключи музыку|Выключи радио|Выключи тревогу|Отключи сигнализацию
music:on: Включи радио|Включи музыку
water: Водомёт, вперёд|Водомёт, стоп
ops: Собери всех на брифинг|Хочу операцию|Начнём операцию
time: Который час?
ammo: Сколько у тебя патронов?
hp: Ты ранен?
rank: Какой у нас рейтинг?
cancel: Отменить последний приказ|Возьми перерыв
again: Повтори, что ты сказал
shift: Конец смены|Сдайте отчёт
lift: Останови лифт|Поедем на лифте
warrant: Попроси ордер
say~Слышу отлично.: Как слышно?
say~Нормально. С тобой спокойнее.: Как настроение?|Как прошёл день?
say~Стараемся! Спасибо.: Отличная работа|Дай пять
say~Буду. Ты тоже.: Будь осторожен|Не спеши
say~Собрался. Работаем.: Соберись
say~Понял, исправлюсь.: Ты ошибся
say~Ничего, бывает.: Извини
say~Как-то раз вор спрятался в нашей же машине. Сам себя привёз.: Расскажи что-нибудь
say~Район шумный, но люди тут хорошие.: Расскажи про этот район
say~Окно открыл. Свежо!: Открой окно
say~Закрыл.: Закрой окно
say~Уже пристёгнут.: Пристегнись
say~Сделаю вид, что мы не знакомы.: Не показывай, что мы знакомы|Веди себя как обычный человек
say~Форму менять лучше в раздевалке участка.: Переоденься|Сними форму|Надень форму
say~Передал следователям.: Передай дело следователям|Отправь отчёт
say~Скажу пару слов прессе.: Поговори с журналистами
say~Начальник в своём кабинете. Зайдём в участок.: Позови начальника
say~Гараж открою с пульта внутри.: Открой гараж
say~Верну всё под расписку.: Верни товар продавцу
say~Охранник уже идёт.: Позови охранника
say~Ключ у меня.: Возьми ключ у администратора
say~Связь глушу. Телефоны внутри молчат.: Заглуши связь|Прослушай телефон|Отключи камеры
say~Взломать получится только в серверной.: Взломай компьютер
say~Прожектор на здании.: Направь прожектор на здание
say~Хорошо, ждём. Я слежу за входом.: Ждём, пока приедут все|Оставьте им проход|Пообещай им время
say~Вокруг чисто, можно заходить.: Можно возвращаться
say~Найду среди покупателей. Смотри, кто прячет руки.: Найди вора среди покупателей
`;
CMD.SYN = [[/^(глянь|посмотри|осмотри|загляни|обследуй|проверьте|проверить|осмотрите|посмотрите)$/, 'проверь'], [/^(тачк|тачила|авто$|автомобил)/, 'машин'], [/^(тормози|стопни)/, 'останови'], [/^(лампочк|светильник)/, 'лампу'], [/^(гаси|туши$|выключи|отключи|потуши)$/, 'выключи'], [/^(вруби|зажги)/, 'включи'], [/^(выруб|погаси)/, 'выключи'], [/^(тащи|неси|несите|донеси)/, 'неси'], [/^(окружи)/, 'окружите'], [/^(зови|вызывай|вызовите|нужн|пришли)/, 'вызови'], [/^(ребенок|пацан|малыш|ребенк)/, 'ребенка'], [/^(граждан|народ)/, 'людей'], [/^(охраняйте|сторожи|карауль)/, 'охраняй'], [/^(держите|удерживай)/, 'держи'], [/^(прикрывай|прикройте)/, 'прикрой'], [/^(глазок|гляди|глаз)$/, 'смотри'], [/^(бомб|взрывчатк)/, 'взрывчатку'], [/^(напарник|пожалуйста|давай|ка|ну|так|быстро|теперь|слушай|все-таки|там|вот|а|и|же|мне|нам)$/, '']];
CMD.STOP = new Set(['в', 'на', 'к', 'с', 'у', 'за', 'не', 'что', 'его', 'их', 'по', 'это', 'эту', 'ли', 'из', 'мы', 'он']);
CMD.tok = t => VOX.norm(t).replace(/[.,!?«»]/g, ' ').trim().split(/\s+/).map(w => { for (const [r, s] of CMD.SYN) if (r.test(w)) return s; return w }).filter(Boolean);
CMD.eq = (a, b) => { if (a === b) return 1; const n = Math.min(a.length, b.length); let i = 0; while (i < n && a[i] === b[i]) i++; return n > 3 && i >= Math.max(3, Math.max(a.length, b.length) - 3) ? .9 : n > 5 && i >= n - 2 ? .8 : 0 };
for (const l of CMD.T.trim().split('\n')) { const m = /^([a-z]+)(?::([a-z]+))?(?:~(.*?))?: (.*)$/.exec(l); if (!m) { console.log('CMD?', l); continue } for (const p of m[4].split('|')) { const [t, a] = p.split('='); CMD.L.push({ t, a: m[1], g: a || m[2], r: m[3], k: CMD.tok(t) }) } }
for (const c of CMD.L) for (const w of new Set(c.k)) CMD.w[w] = (CMD.w[w] || 0) + 1;
CMD.wt = w => CMD.STOP.has(w) ? .25 : 1 + Math.log(CMD.L.length / (CMD.w[w] || 1)) / 5;
CMD.score = (c, T) => { let s = 0, n = 0, used = new Set(); for (const w of c.k) { const q = CMD.wt(w); n += q; let b = 0, bi = -1; T.forEach((x, i) => { if (used.has(i)) return; const e = CMD.eq(w, x); if (e > b) { b = e; bi = i } }); if (bi >= 0) { used.add(bi); s += q * b } } let ex = 0; T.forEach((x, i) => { if (!used.has(i)) ex += CMD.STOP.has(x) ? .08 : .3 }); return (s / n) - ex * .28 };
CMD.find = t => { const T = CMD.tok(t); if (!T.length) return []; return CMD.L.map(c => [CMD.score(c, T), c]).filter(x => x[0] > .4).sort((a, b) => b[0] - a[0]).slice(0, 4) };

// ---------- исполнение
CMD.men = t => { const a = VOX.addr(VOX.norm(t)), M = a?.men?.filter(p => !p.gone && !p.car && p.st !== 'stun') || SQ.ready().filter(p => near(p, G.player) < 90); const c = CREW.p; if (!M.length && c && !c.gone && c.car && !G.player.car) { c.stay = 0; c.exit(-1); c.hidden = 0; c.q = []; return [c] } return M };
SQ.do.look = (p, o, dt) => { if (!o.on) { if (TAC.go(p, o.x, o.z, 3.4, dt, 1.1)) { o.on = 1; o.w = 1.8; p.once('Interact', false, 1) } return 0 } SQ.still(p, dt); if ((o.w -= dt) > 0) return 0; o.f(p); return 1 };
SQ.do.face = (p, o, dt) => { o.stay = 1; const t = o.at?.(); if (t) o.h = Math.atan2(t.x - p.x, t.z - p.z); p.post = 1; SQ.still(p, dt, o.h); if (o.gun && t) { p.aim = 1; p.upper(LONG[p.weapon] ? 'RifleAim' : 'PistolAim'); if (['dead', 'cuffed'].includes(t.st) || t.gone) { p.aim = 0; p.up = null; return 1 } } };
SQ.do.act = (p, o, dt) => { SQ.still(p, dt); if (!o.on) { o.on = 1; o.w = o.s || 1.4; if (o.clip) p.once(o.clip, false, 1) } if ((o.w -= dt) > 0) return 0; o.f?.(p); return 1 };
CMD.near = (f, R = 30) => { const P = G.player; return G.people.filter(p => !p.gone && !p.car && p !== P && near(p, P) < R && f(p)).sort((a, b) => near(a, P) - near(b, P))[0] };
CMD.do = {
  order: (M, g) => SQ.order(M, g, {}), sig: () => { TAC.sig++; return 1 },
  room: (M, g, c, t) => { if (!SITE.of(G.player) && !TAC.on?.bank) return 'Мы сейчас не в здании.'; let r = g === 'any' ? null : g; if (!r || !BANK.rooms[r]) { const P = G.player; r = Object.keys(BANK.rooms).filter(r => !TAC.cleared[r]).sort((a, b) => { const q = BANK.at(...BANK.rooms[a]), w = BANK.at(...BANK.rooms[b]); return d2(q.x, q.z, P.x, P.z) - d2(w.x, w.z, P.x, P.z) })[0] || 'hall' } CMD.say(M[0], 'Проверяю: ' + BANK.rn[r]); return CMD.sweep(M, [r]) },
  floor: M => CMD.sweep(M, Object.keys(BANK.rooms).filter(r => /^of|gal|^b\d/.test(r))), clearall: M => CMD.sweep(M, Object.keys(BANK.rooms)),
  look: M => { const k = CALL.cur, P = G.player, L = (k?.pts || []).filter(p => !p.done && !p.hide && !p.busy).sort((a, b) => near(a, P) - near(b, P)), q = L[0]; if (q && near(q, P) < 40) { q.busy = 1; M[0].q = [{ k: 'look', x: q.x, z: q.z, max: 45, brave: 0, f: () => { q.busy = 0; if (!q.done) q.f(q) } }]; return 'Осматриваю.' } const t = TAC.look() || P, d = CMD.near(p => p.st === 'dead' || p.st === 'cuffed', 12); const w = d || (near(t, P) < 15 ? t : P); M[0].q = [{ k: 'look', x: w.x, z: w.z, max: 20, f: p => { if (d && !d.srch) { d.srch = 1; const i = d.prof?.items; CMD.say(p, i ? 'Нашёл: ' + i + '.' : 'Ничего интересного.'); if (i) GAME.gain(15, 'Улика: ' + i) } else CMD.say(p, 'Здесь чисто.') } }]; return 'Смотрю.' },
  photo: M => { M[0].q = [{ k: 'act', clip: 'Interact', f: p => { G.shake = 0; AU.play('click'); CMD.say(p, 'Снимок готов.') } }]; return 1 }, cams: () => { if (!SITE.of(G.player) && !TAC.on?.bank) return 'Камер рядом нет.'; SIEGE.cams(0); return 1 },
  door: (M, g) => { const P = G.player, d = TAC.doorAt(TAC.look()) || TAC.near(P, 12); if (g === 'hold') { const q = d || SQ.near(BANK.doors.map(d => ({ x: d.cx, z: d.cz })), P), x = q.cx ?? q.x, z = q.cz ?? q.z; if (d2(x, z, P.x, P.z) > 60) return 'Двери рядом нет.'; const dx = P.x - x, dz = P.z - z, l = Math.hypot(dx, dz) || 1; SQ.set(M, (p, i, n) => [{ k: 'go', ...SQ.spread(p, x + dx / l * 1.8, z + dz / l * 1.8, i, n), run: 1, lead: 0 }, { k: 'face', at: () => ({ x, z }) }]); return 'Держу дверь.' } if (!d) return 'Двери рядом нет.'; const L = g === 'lock' && /все/.test(CMD.txt) ? BANK.doors : [d]; M[0].q = [{ k: 'look', x: d.cx + (P.x - d.cx) * .3, z: d.cz + (P.z - d.cz) * .3, max: 20, f: p => { for (const d of L) { if (d.brk) continue; d.open = 0; if (g === 'lock') d.lock = 1 } CMD.say(p, L[0].brk ? 'Дверь сломана, не закрыть.' : g === 'lock' ? 'Запер.' : 'Закрыл.') } }]; return 1 },
  knock: M => { const d = TAC.near(G.player, 14); if (!d) return 'Не вижу двери.'; M[0].q = [{ k: 'look', x: d.cx + (G.player.x - d.cx) * .4, z: d.cz + (G.player.z - d.cz) * .4, max: 20, f: p => { AU.at('step', d.cx, d.cz, 1.4); CMD.say(p, 'Полиция! Откройте!'); const s = CMD.near(s => s.kind === 'sus' && s.st === 'act' && near(s, { x: d.cx, z: d.cz }) < 9, 30); if (s) setTimeout(() => { if (s.st === 'act') s.peace || Math.random() < .5 ? SUS.surrender(s) : SUS.alert(s, 1) }, 1500); else if (!d.brk) { d.lock = 0; d.open = G.time + 12 } } }]; return 1 },
  split: M => { const h = Math.ceil(M.length / 2); if (M.length < 2) return 'Я тут один.'; SQ.set(M.slice(0, h), (p, i) => ({ k: 'follow', i })); return SQ.inBank() ? CMD.sweep(M.slice(h), Object.keys(BANK.rooms)) : SQ.order(M.slice(h), 'hold', {}) },
  go: (M, g) => { const P = G.player, a = G.camYaw, s = SITE.cur, D = { ahead: [0, 7], last: [Math.PI, 3], left: [Math.PI / 2, 2.5], right: [-Math.PI / 2, 2.5] }[g]; let q = D ? { x: P.x + Math.sin(a + D[0]) * D[1], z: P.z + Math.cos(a + D[0]) * D[1] } : null; if (g === 'car') { const c = GAME.mine; if (!c || c.dead) return 'Машины рядом нет.'; q = { x: c.x + 2, z: c.z } } if (g === 'stairs' || g === 'down') q = SITE.at(s, 16, 38); if (g === 'cellar') { if (!s.rooms.vault) return 'Подвала здесь нет.'; const h = SITE.at(s, 69, 31), i = SITE.at(s, 56, 33); SQ.set(M, (p, n) => [{ k: 'go', ...h, run: 1 }, { k: 'act', s: .8, f: p => { p.x = i.x + n * .6 - 1; p.z = i.z; p.pth = null; p.rig.first = 1 } }, { k: 'clear', g: { men: [p], n: 1, L: s.id === 'bank' ? ['vault'] : ['vault', 'cash', 'hall'] }, i: 0, max: 200 }]); return 'Заходим через подвал.' } if (d2(q.x, q.z, P.x, P.z) > 90) return 'Слишком далеко.'; return SQ.order(M, 'go', q) },
  low: M => { for (const p of M) p.low = 1; SQ.set(M, () => ({ k: 'hold', low: 1 })); return 1 }, up: M => { for (const p of M) p.low = 0; SQ.set(M, (p, i) => ({ k: 'follow', i })); return 1 },
  face: (M, g) => { const P = G.player, a = G.camYaw; if (g === 'sus') { const s = CMD.near(s => s.kind === 'sus' && s.st !== 'dead', 50); if (!s) return 'Некого держать на прицеле.'; SQ.set(M, () => ({ k: 'face', at: () => s, gun: s.st !== 'cuffed' })); return 'Не спускаю глаз.' } const d = g === 'door' ? TAC.near(P, 20) : null, w = g === 'win' ? SQ.near(SQ.windows(), P) : null; SQ.set(M, () => ({ k: 'face', h: { left: a + 1.57, right: a - 1.57, back: a + 3.14, up: a }[g] ?? a, at: d ? () => ({ x: d.cx, z: d.cz }) : w ? () => w : g === 'me' ? () => P : null })); return 'Смотрю.' },
  lights: (M, g) => { if (!SITE.of(G.player) && !TAC.on?.bank) return 'Щиток есть только в здании.'; SIEGE.dark(g === 'off'); return g === 'off' ? 'Свет выключен.' : 'Свет включён.' }, torch: () => { MOV.torch(); return G.torch ? 'Свечу.' : 'Выключил.' },
  reload: M => { const P = G.player; if (/дай|выдай/i.test(CMD.txt)) { for (const w in P.ammo) P.ammo[w] = WPN[w].mag; UI.wpn(); return 'Держи патроны.' } for (const p of M) p.once('Reload', true, 1); AU.play('reload'); return 'Заряжен.' }, gun: (M, g) => { for (const p of M) { p.wpn = g; if (p.weapon !== 'hands') { p.weapon = g; p.rig.hold(g) } } return 'Взял.' },
  air: M => { const p = M[0]; p.once('Interact', false, 1); AU.at('pistol', p.x, p.z, 1); TAC.noise(p, 30); const s = CMD.near(s => s.kind === 'sus' && ['run', 'act'].includes(s.st), 30); if (s && Math.random() < .5) SUS.surrender(s); return 'Предупредительный!' }, tires: M => { const c = CALL.cur?.chase || G.cars.find(c => c.brain === SUS.carBrain && near(c, G.player) < 60); if (!c) return 'Нет машины, по которой стрелять.'; const p = M[0]; AU.at('pistol', p?.x ?? c.x, p?.z ?? c.z, 1); if (Math.random() < .6) { c.flat = 1; return 'Попал! Колесо спущено.' } return 'Мимо!' },
  cmd: () => { GAME.command(); return 1 }, uncuff: M => { const s = CMD.near(s => s.st === 'cuffed', 8), c = G.cars.find(c => c.pulled && near(c, G.player) < 14); if (c) { c.pulled = null; c.keep = 0; return 'Пусть едет.' } if (!s) return 'Некого отпускать.'; if (s.prof?.wanted || s.weapon || s.fired) return 'Он опасен, отпускать нельзя.'; s.cuffed = 0; s.freed = 1; s.brain = null; s.kind = 'civ'; s.st = 'walk'; s.to = W.corners[0]; s.keep = 0; s.jailed = 0; return 'Снял наручники, отпускаю.' },
  rights: M => { const s = CMD.near(s => s.st === 'cuffed', 14); if (!s) return 'Сначала нужно кого-то задержать.'; if (!s.rt) { s.rt = 1; GAME.gain(10, 'Права зачитаны') } return 'Вы имеете право хранить молчание. Вам нужен адвокат?' }, ask: M => { const s = CMD.near(s => s.kind === 'sus' && ['cuffed', 'surr'].includes(s.st), 14); if (!s) return CALL.cur?.hos ? (SIEGE.hq(), 1) : 'Рядом некого спрашивать.'; if (/имя|зовут/.test(CMD.txt)) s.say('Меня зовут ' + s.name, 4); else { const o = G.people.filter(p => p.kind === 'sus' && !SIEGE.done(p) && p !== s && near(p, s) < 80); for (const p of o) if (Math.random() < .7) p.seen = G.time + 30; s.say(o.length ? `Ладно… Их ещё ${o.length}${SITE.has(SITE.cur, o[0]) ? ', внутри здания' : ''}.` : 'Больше никого. Я один.', 5) } return 1 }, seat: M => { const s = CMD.near(s => s.st === 'surr', 14); if (!s) return 'Некого сажать.'; s.kneel = 1; return 'Сидит у стены.' },
  civ: (M, g) => { const P = G.player, k = CALL.cur; if (g === 'out') { const n = HQ.evacAll(60); if (n) return `Вывожу людей: ${n}.`; if (G.people.some(h => h.hostage && h.st === 'surr')) return SQ.order(M, 'lead', {}); return VOX.crowd(' отойдите ') ? 1 : 'Выводить некого.' } if (g === 'push') return VOX.crowd(' отойдите ') ? 1 : 'Толпы рядом нет.'; if (g === 'calm') { const s = CMD.near(s => s.kind === 'sus' && s.peace && s.st === 'act', 9); if (s && k) { HQ.soothe(k, s, 26); return 1 } if (SIEGE.k?.phase === 'siege') { SIEGE.k.trust = clamp(SIEGE.k.trust + 3, 0, 100); SIEGE.k.heat = Math.max(0, SIEGE.k.heat - 2); return 'Кажется, он слушает.' } const c = CMD.near(p => p.kind === 'civ', 9); if (c) { c.say('Хорошо… Спасибо.'); return 1 } return 'Рядом все спокойны.' } if (g === 'ask') { const c = CMD.near(p => p.kind === 'civ' && !p.hostage, 14); if (!c) return 'Рядом нет свидетелей.'; const s = G.people.filter(s => s.kind === 'sus' && !SIEGE.done(s) && near(s, c) < 120)[0]; if (s) { s.seen = G.time + 30; if (k) k.mark = s; c.say(SITE.has(SITE.cur, s) ? 'Он внутри! Я его видел.' : 'Он побежал туда! Покажу на карте.', 5) } else c.say(pick(['Я ничего не видел.', 'Тут всё спокойно, офицер.']), 4); return 1 } if (g === 'hold') { let n = 0; for (const p of G.people) if (p.kind === 'civ' && !p.car && !p.hostage && ['idle', 'walk'].includes(p.st) && near(p, P) < 16) { p.st = 'idle'; p.kneel = 1; p.play('Crouch'); n++ } return n ? 'Все на местах.' : 'Людей рядом нет.' } },
  child: M => { const k = CALL.cur; if (!k?.kid) return 'Сейчас никто не потерялся.'; k.mark = k.kid; return 'Кажется, я слышал голос. Отметил на карте.' }, docs: M => { const s = CMD.near(s => ['civ', 'sus', 'crowd'].includes(s.kind) && ['walk', 'idle', 'surr', 'act'].includes(s.st) && !s.hostile, 9), v = G.cars.find(v => v.pulled && near(v, G.player) < 12); if (!s && !v) return 'Рядом некого проверять.'; GAME.talk(v ? null : s, v || undefined); return 1 },
  unit: (M, g) => { UNIT.request(g); return 1 }, helioff: () => { if (!G.heli) return 'Вертолёта сейчас нет.'; G.heli.t = 0; if (G.hcam) GAME.heliCam(0); return 'Вертолёт уходит.' }, firemen: () => HQ.firemen() || 'Сейчас нет пожара.', sapper: () => HQ.sappers() || 'Сапёры пока не нужны.',
  spray: M => { const f = CALL.cur?.fires?.filter(f => f.hp > 0).sort((a, b) => near(a, G.player) - near(b, G.player))[0]; if (!f) return 'Огня нет.'; const o = { k: 'look', x: f.x + 2, z: f.z + 1.5, max: 30, f: p => { f.hp -= 50; for (let i = 0; i < 10; i++) FX.add({ x: p.x, y: p.y + 1, z: p.z, vx: (f.x - p.x) + rnd(-.5, .5), vy: 0, vz: (f.z - p.z) + rnd(-.5, .5), t: 1, T: 1, s: .5, gr: 1.4, c: [.93, .95, .97], a: .6 }); CMD.say(p, f.hp > 0 ? 'Ещё горит!' : 'Потушил!'); if (f.hp > 0) p.q.push({ ...o, on: 0 }) } }; M[0].q = [o]; return 'Тушу!' },
  block: (M, g) => { const u = ORD.list(); if (!u.length) return 'Нужен экипаж. Вызови подмогу.'; ORD.give(u, g === 'off' ? 'follow' : 'block'); return g === 'off' ? 'Дорога открыта.' : 'Перекрываем.' }, plate: () => { GAME.runPlate(); return 1 }, pull: () => { const c = G.front || G.cars.find(c => c.traffic && near(c, G.player) < 18); if (!c) return 'Впереди никого.'; GAME.pull(c); return 'Прижимаю.' }, trunk: M => { const c = G.cars.filter(c => !c.police && !c.occ.length || c.pulled).sort((a, b) => near(a, G.player) - near(b, G.player))[0]; if (!c || near(c, G.player) > 14) return 'Рядом нет машины для осмотра.'; M[0].q = [{ k: 'look', x: c.x - Math.sin(c.h) * (c.l / 2 + .8), z: c.z - Math.cos(c.h) * (c.l / 2 + .8), max: 20, f: p => { const w = !c.chk && (c.stolen || c.evid || Math.random() < .2); c.chk = 1; CMD.say(p, w ? 'В багажнике улики!' : 'Багажник пустой.'); if (w) GAME.gain(25, 'Улика в багажнике') } }]; return 'Осматриваю машину.' }, fineit: () => { const v = G.cars.find(v => v.pulled && near(v, G.player) < 14); if (!v) return 'Сначала останови машину.'; GAME.talk(null, v); return 1 },
  car: (M, g) => { const P = G.player, c = P.car, p = CREW.p; if (g === 'stay') { if (!p?.car) return 'Я не в машине.'; p.stay = 1; return 'Жду в машине.' } if (g === 'bring') { const m = GAME.mine; if (!m || m.dead || m.occ.length) return 'Машины рядом нет.'; if (near(m, P) < 14) return 'Она уже рядом.'; const [i, j] = nearNode(P.x, P.z), L = UNIT.place(8, 60, P); if (!L) return 'Сюда не подъехать.'; m.x = L.x; m.z = L.z; m.h = Math.atan2(...DIR[L.d]); m.vx = m.vz = 0; m.sync(0); return 'Машина рядом.' } if (g === 'fix') { const m = c || GAME.mine; if (!m || near(m, P) > 12) return 'Машины рядом нет.'; if (m.sp > 1) return 'Сначала остановись.'; m.hp = Math.max(m.hp, 70); m.boom = 0; m.flat = 0; return 'Подлатал. До гаража доедем.' } if (!c) return 'Мы не в машине.'; if (g === 'lamp') { c.beamOn = 1; c.lights = 1; UI.hud(); return 'Свет включён.' } if (g === 'horn') { VOX.crowd(' проезжайте '); return 1 } if (g === 'home') { const s = STATION; UI.way?.(s.x, s.z + 24); G.way = { x: s.x, z: s.z + 24 }; if (P.pas) { P.halt = 0; return 'Едем в участок.' } return 'Участок отмечен.' } if (g === 'stop') { if (!P.pas) return 'Ты за рулём, останавливай сам.'; P.halt = 1; return 'Встаю.' } if (g === 'turn') return P.pas ? 'Разверну по маршруту на ближайшем перекрёстке.' : 'Поворачивай, я смотрю за дорогой.'; if (P.pas) { P.halt = 0; P.haste = 1; return 'Едем.' } return 'Маршрут на карте.' },
  siren: () => { for (const u of UNIT.list) { u.c.siren = 0 } return 'Сирены выключены.' }, endchase: () => { for (const u of ORD.list()) ORD.give([u], 'leave'); return 'Экипажи свободны.' },
  ram: () => HQ.ramGo() ? 1 : 'Рядом нет стены для тарана.', ramcall: () => HQ.ramCall() ? 1 : 'Сюда «Таран» не проедет.', ramback: () => { const c = G.cars.find(c => c.nose && !c.occ.length); if (!c) return '«Тарана» рядом нет.'; const q = { x: c.x - Math.sin(c.h) * 9, z: c.z - Math.cos(c.h) * 9 }; if (!W.push({ ...q }, 1)) { c.x = q.x; c.z = q.z; c.sync(0) } return 'Отъехал.' },
  neg: () => { if (!SIEGE.k) return 'Сейчас нет захвата.'; if (SIEGE.k.phase !== 'siege') return 'Поздно, переговоры кончились.'; SIEGE.neg(); return 1 }, count: M => { const L = G.people.filter(p => near(p, G.player) < 90 && !p.car), s = L.filter(p => p.kind === 'sus' && !SIEGE.done(p) && p.seen > G.time - 40).length, h = L.filter(p => p.hostage && !p.safe).length, c = L.filter(p => p.st === 'cuffed').length; return `Вижу противников: ${s}. Заложников: ${h}. Задержано: ${c}.` }, sniper: () => { SIEGE.sniper(VOX.norm(CMD.txt)); return 1 }, drone: () => { TAC.drone(); return 1 }, plan: () => { if (SIEGE.k) { SIEGE.plan(); return 1 } return 'План этажа на мини-карте.' }, report: () => VOX.report() || 1,
  where: () => { const k = CALL.cur, s = k?.sus.find(p => !SIEGE.done(p)); if (!s) return 'Искать некого.'; if (near(s, G.player) < 140) { k.mark = s; return 'Вижу его, отметил на карте.' } return 'Потеряли из виду. Проверь карту.' }, mark: (M, g) => { const q = TAC.look() || G.player; G.way = g === 'off' ? null : { x: q.x, z: q.z }; return g === 'off' ? 'Метку убрал.' : 'Метка стоит.' }, task: () => { const k = CALL.cur; return k ? k.txt ? k.txt() : CDEF[k.type].d : 'Вызовов нет, патрулируем.' },
  dog: (M, g) => { if (!DOG.on) return 'Собаки с нами нет.'; DOG.order({ sit: 'hold', follow: 'follow', bark: 'bark', search: 'search', guard: 'hold', off: 'follow', car: 'follow' }[g], VOX.norm({ sit: 'сидеть', follow: 'рядом', bark: 'голос', search: 'ищи', guard: 'охраняй', off: 'отпусти', car: 'рядом' }[g])); return 1 }, convoy: () => { ESC.call({}); return 1 }, music: (M, g) => { CMD.mus = g === 'on' ? 0 : 1; if (AU.club) AU.club.gain.value = 0; return g === 'on' ? 'Включил.' : 'Выключил.' }, water: () => typeof RIOT !== 'undefined' && RIOT.k ? 'Водомёт у ворот тюрьмы, садись за пульт.' : 'Водомёт работает только при бунте.', ops: () => { HQ.ops(); return 1 },
  time: () => `Сейчас ${G.hour | 0}:${String(G.hour % 1 * 60 | 0).padStart(2, '0')}.`, ammo: M => `Хватит на бой. Гранат: ${M[0]?.nade ? M[0].nade.flash : 0}.`, hp: M => { const p = M[0] || CREW.p; return !p || p.hp > 70 ? 'Я цел.' : p.hp > 35 ? 'Царапина, держусь.' : 'Мне плохо, нужен медик.' }, rank: () => `Ты ${RANKS[rankOf(GAME.xp)][1].toLowerCase()}, опыт ${GAME.xp}. Медалей: ${HQ.medals.length}.`, cancel: M => { for (const p of M) { p.q = []; p.busy = null } return 'Отменил.' }, again: () => RADIO.log.filter(l => l.who !== 'Вы').at(-1)?.txt || 'Я молчал.', shift: () => 'Смену сдают в меню: кнопка «Меню», затем «Закончить смену».', lift: () => { const s = SITE.of(G.player); return s?.lift ? 'Лифт в холле, у двери подвала.' : 'Лифта здесь нет.' }, warrant: () => 'Ордер запросил, судья подпишет.', say: (M, g, c) => c.r };
CMD.sweep = (M, L) => { if (!SQ.inBank() && !SITE.of(G.player)) return 'Мы не в здании.'; L = L.filter(r => BANK.rooms[r]); if (!L.length) return 'Здесь нет такой комнаты.'; for (const r of L) delete TAC.cleared[r]; const g = { men: M, n: M.length, L }; SQ.set(M, (p, i) => ({ k: 'clear', g, i, max: 300 })); return 'Проверяем.' };
CMD.say = (p, t) => { if (!t) return; if (AU.on && AU.meta) { CMD.vk ||= Object.fromEntries(Object.entries(AU.meta).filter(e => e[0].startsWith('cm')).map(([k, v]) => [v[2], k.replace(/_\d$/, '')])); const v = CMD.vk[t]; if (v) AU.voice(v, { radio: p && near(p, G.player) > 25 }); else if (p && p !== CREW.p) AU.voice('sq_ok') } if (p?.say) p.say(t, 4); UI.radioLine(p ? p.cs || p.name : 'Штаб', t); RADIO.log.push({ who: p ? p.cs || p.name : 'Штаб', txt: t, h: G.hour }) };
CMD.solo = new Set(['unit', 'lights', 'torch', 'cams', 'sapper', 'firemen', 'ram', 'ramcall', 'ramback', 'neg', 'count', 'sniper', 'drone', 'plan', 'where', 'mark', 'task', 'ops', 'time', 'rank', 'again', 'shift', 'lift', 'cmd', 'plate', 'helioff', 'convoy', 'music', 'civ', 'docs', 'fineit', 'pull', 'car', 'dog', 'block', 'siren', 'endchase', 'child', 'uncuff', 'rights', 'ask', 'seat', 'report', 'say', 'sig', 'hp', 'water', 'warrant', 'tires']);
CMD.run = (c, text) => { let M = CMD.men(text); if (!M.length && /жд(ать|и|ите|ем) подмогу/i.test(text)) M = SQ.ready(); const p = M.includes(CREW.p) ? CREW.p : M[0] || (CREW.p && !CREW.p.gone ? CREW.p : null); CMD.txt = text; UI.radioLine('Вы', text); RADIO.log.push({ who: 'Вы', txt: text, h: G.hour }); if (!M.length && !CMD.solo.has(c.a)) { UI.toast(`«${c.t}»: рядом нет бойцов или напарника`, 'bad'); return true } VOX.nope = 0; const r = CMD.do[c.a](M, c.g, c, text); if (typeof r === 'string') CMD.say(p, r); else if (r && p && !CMD.solo.has(c.a)) TAC.say(p, 'ok', pick(VOX.ok)); return true };
// «проверь» без уточнения: по тому, что рядом
CMD.ctx = t => { if (!/^ *(проверь|глянь|посмотри|осмотри)( это| тут| здесь| там)? *$/.test(VOX.norm(t).trim())) return null; const P = G.player, k = CALL.cur; const f = s => CMD.L.find(c => c.t === s); if (k?.pts?.some(p => !p.done && near(p, P) < 8)) return f('Проверь этот угол'); if (TAC.near(P, 4)) return f('Приоткрой дверь'); if (G.cars.some(c => c.pulled && near(c, P) < 10)) return f('Попроси документы'); if (SITE.of(P)) return f('Проверь комнату'); return f('Попроси документы') };
CMD.ask = (L, text) => { UI.dialog({ title: 'Уточни приказ', lines: [['Телефон услышал', text]], opts: [...L.slice(0, 3).map(([, c]) => [c.t, () => { UI.close(); CMD.run(c, c.t) }]), ['Ничего из этого', () => UI.close()]] }) };
{ const f = VOX.hear; VOX.hear = (text, src) => { if (!G.player || G.player.st === 'dead' || CALL.offer && /принима|беру|отказ/.test(text)) return f(text, src); const c0 = CMD.ctx(text), L = CMD.find(text), b = L[0]; if (c0 && !L.some(x => x[0] > .95)) return CMD.run(c0, text); if (b && b[0] > .88) return CMD.run(b[1], text); if (f(text, src)) return true; if (RADIO.parse(text).length) return false; if (b && b[0] > .66 && (!L[1] || b[0] - L[1][0] > .06 || L[1][1].a === b[1].a && L[1][1].g === b[1].g)) return CMD.run(b[1], text); if (b && b[0] > .5 && L.every(x => x[1].a === b[1].a && x[1].g === b[1].g)) return CMD.run(b[1], text); if (src === 'mic' && b && b[0] > .5 && !UI.modal) { CMD.ask(L, text); return true } return false } }
{ const f = VOX.knows; VOX.knows = s => f(s) || (CMD.find(s)[0]?.[0] || 0) > .66; const g = VOX.best; VOX.best = s => { const L = String(s || '').split('\n').map(x => x.trim()).filter(Boolean); let b = '', bs = .88; for (const x of L) { const q = CMD.find(x)[0]?.[0] || 0; if (q > bs) { bs = q; b = x } } return b || g(s) } }
// по рации или голосом: «захват банка», «бунт в тюрьме» — диспетчер начинает операцию
CMD.op = t => { if (CALL.cur || !G.player) return null; const T = CMD.tok(t); let b = null, bs = .74; for (const [k, n] of HQ.OPS) { const s = CMD.score({ k: CMD.tok(n) }, T); if (s > bs) { bs = s; b = k } } if (!b && /захват|ограблен/.test(VOX.norm(t))) b = /банк/.test(t) ? 'bank' : /магазин|маркет/i.test(t) ? (/захват/i.test(t) ? 'h_market' : 's_rob') : null; return b };
{ const f = RADIO.parse; RADIO.parse = t => { const o = CMD.op(t); return o ? ['op|' + o] : f(t) }; const g = RADIO.exec; RADIO.exec = L => { const o = L.find(c => c.startsWith('op|')); if (!o) return g(L); HQ.launch(o.slice(3)) } }
// список всех команд с поиском
CMD.menu = () => { const row = q => { const n = VOX.norm(q || '').trim(); return CMD.L.map((c, i) => [c, i]).filter(([c]) => !n || VOX.norm(c.t).includes(n)).map(([c, i]) => `<button data-n="${i}">${esc(c.t)}</button>`).join('') }; PANE(`<h3>Все команды: ${CMD.L.length}</h3><input id="cmq" placeholder="Найти команду" style="width:100%;padding:10px;font-size:16px"><div class="wrap" id="cml">${row('')}</div><button class="gh" data-x>Закрыть</button>`, d => { if (d.n) { UI.close(); CMD.run(CMD.L[d.n], CMD.L[d.n].t) } }, 'w'); $('cmq').addEventListener('input', e => { $('cml').innerHTML = row(e.target.value) }) };
// меню кнопки «Голос»: сверху поиск, ниже быстрые приказы и сразу весь список, по разделам
CMD.CAT = [['Осмотр и улики', /^(room|floor|clearall|look|photo|cams|docs|plate|srch|knock|where|plan|mark)$/], ['Приказы бойцам', /^order$/], ['Рация и подмога', /^(unit|sapper|firemen|ram|ramcall|ramback|convoy|helioff|block|sniper|drone|count|report|siren|endchase|pull)$/], ['Переговоры и люди', /^(neg|civ|child|uncuff|rights|ask|fineit|seat|car)$/], ['Свет, музыка, разное', /./]];
CMD.rows = q => { const n = VOX.norm(q || '').trim(), B = CMD.CAT.map(() => []); CMD.L.forEach((c, i) => { if (!n || VOX.norm(c.t).includes(n)) B[CMD.CAT.findIndex(k => k[1].test(c.a))].push(`<button data-n="${i}">${esc(c.t)}</button>`) }); return B.map((b, i) => b.length ? `<h4>${CMD.CAT[i][0]}: ${b.length}</h4><div class="grid">${b.join('')}</div>` : '').join('') || '<p class="note">Такой команды нет. Попробуй другое слово.</p>' };
{ const f = VOX.menu; VOX.menu = (...a) => { f(...a); const e = $('cmds'); if (!e || UI.modal !== 'cmds') return; e.querySelector('h3').textContent = `Все команды: ${CMD.L.length}`; const s = document.createElement('input'); s.id = 'cmq2'; s.placeholder = 'Найти команду'; s.style.cssText = 'width:100%;padding:10px;font-size:16px'; e.querySelector('h3').after(s); const l = document.createElement('div'); l.id = 'cml2'; l.innerHTML = CMD.rows(''); e.querySelector(':scope>.gh').before(l); const q = [...e.children].filter(x => x !== s && x !== l && x.tagName !== 'H3' && !x.matches('.gh')); s.addEventListener('input', () => { for (const x of q) x.hidden = !!s.value.trim(); l.innerHTML = CMD.rows(s.value) }); e.scrollTop = 0 };
  const g = VOX.press; VOX.press = b => { const n = b.dataset.n; if (n === undefined) return g(b); UI.close(); CMD.run(CMD.L[n], CMD.L[n].t) } }
