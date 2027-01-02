'use strict';
// Правила игры. Экран рисует ui.js, скрытая панель лежит в admin.js.
let S=null;const KEY='trubka.save.1';
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),pick=a=>a[Math.floor(Math.random()*a.length)],hit=p=>Math.random()<p,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const nice=x=>{const k=x>=1e6?1e4:x>=1e5?1e3:x>=1e4?100:50;return Math.max(50,Math.round(x/k)*k)};
const rub=x=>{x=Math.round(x);const a=Math.abs(x);return(a>=1e15?(x/1e15).toLocaleString('ru',{maximumFractionDigits:2})+' квадрлн':a>=1e12?(x/1e12).toLocaleString('ru',{maximumFractionDigits:2})+' трлн':x.toLocaleString('ru').replace(/\s/g,' '))+' ₽'};
const pl=(n,a,b,c)=>{const d=n%10,h=n%100;return n+' '+(d===1&&h!==11?a:d>1&&d<5&&(h<12||h>14)?b:c)};
const memT=m=>!m?'':m>=1024?m/1024+' ТБ':m+' ГБ',nm=it=>M[it.m].n+(it.mem?' '+memT(it.mem):'');
const clock=()=>String(Math.floor(S.min/60)).padStart(2,'0')+':'+String(Math.floor(S.min%60)).padStart(2,'0');
const need=l=>45*l*(l-1),level=()=>{let l=1;while(l<999&&S.xp>=need(l+1))l++;return l};
const TIT=['Новичок','Барахольщик','Перекуп','Свой на рынке','Мастер торга','Оптовик','Магнат','Король рынка'],title=()=>TIT[Math.min(7,Math.floor((level()-1)/3))];
const sk=k=>S.sk[k]||0,up=k=>S.up[k]||0,adm=k=>S.adm[k];
const points=()=>level()-1+S.spt-Object.values(S.sk).reduce((a,b)=>a+b,0);
const slots=()=>adm('room')?9999:8+up('rack')*6+sk('shelf')*3+S.xs;
const CITY={'Москва':[1,0],'Петербург':[.97,3000],'Казань':[.92,2500],'Новосибирск':[.89,6000],'Сочи':[1.05,4500]};

function fresh(){S={v:1,id:1,day:1,min:540,money:1e4,dep:0,loan:0,xp:0,name:'Перекуп',city:'Москва',ads:[],stock:[],chats:[],log:[],hist:[1e4],rev:[],up:{},sk:{},spt:0,xs:0,biz:{},room:{},parts:{},boxes:{s:0,m:0,l:0},acc:0,salt:0,album:{},albR:0,ach:{},idx:{},prev:{},news:[],fav:{},st:{buy:0,sell:0,fix:0,profit:0,best:0,scam:0,casino:0},q:[],auc:[],want:[],orders:[],opt:[],black:[],tax:{mode:0,due:0,turn:0},fine:0,promo:0,gift:0,set:{snd:1,light:0},adm:{},bots:['Костян','Лиса','Дед Мобил','Марго','Шустрый'].map(n=>({n,v:ri(2e3,2e4)}))};
  BR.forEach(b=>{S.idx[b]=rnd(.95,1.05);S.prev[b]=S.idx[b]});
  addItem({m:'m31',mem:32,col:'blue',c:52,def:['batt']},0,{known:['batt'],main:1});for(let i=0;i<70;i++)S.ads.push(mkAd());for(let i=0;i<5;i++)S.ads.push(mkAd({cheap:1}));newDay();save()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function migrate(o){if(!o||o.v!==1||!Array.isArray(o.stock))return null;const old=S;fresh();const base=S;S=old;const r={...base,...o};for(const k of['set','st','tax','boxes','adm','idx','prev'])r[k]={...base[k],...o[k]};r.stock=r.stock.filter(i=>M[i.m]);r.ads=r.ads.filter(i=>M[i.it.m]);return r}
function load(){let o=null;try{o=JSON.parse(localStorage.getItem(KEY))}catch(e){}const r=migrate(o);if(r){S=r;return 1}fresh();return 0}

// Деньги
const can=x=>adm('inf')||S.money>=x;
function pay(x){if(!can(x)){toast('Не хватает '+rub(x-S.money),'r');return false}if(!adm('inf'))S.money-=x;return true}
function earn(x){S.money+=x}
function xp(n){const a=level();S.xp+=n;const b=level();if(b>a){let g=0;for(let l=a+1;l<=b;l++)g+=l*1500;earn(g);toast(`Уровень ${b}! Очко навыков и ${rub(g)}`,'g');snd('win')}}
const note=(t,s=0)=>{S.log.unshift({d:S.day,h:clock(),t,s});S.log.length>150&&(S.log.length=150)};

// Вещи и цены
function mkPhone(o={}){const cap=Math.max(15e3,S.money*1.6,level()*9e3);let m=o.m&&M[o.m];if(!m){let L=CAT.filter(x=>x.p<=(o.max||cap)&&x.p>=(o.min||0));if(!L.length)L=CAT.filter(x=>x.b!=='Люкс').slice(0,20);if(!o.any&&L.length>12&&hit(.6))L=L.sort((a,b)=>b.p-a.p).slice(0,Math.ceil(L.length*.55));m=pick(L)}
  const c=o.c||ri(25,98),def=[];if(!o.clean){const P=defsFor(m),n=hit(.42)?0:hit(.65)?1:hit(.7)?2:3;for(let i=0;i<n;i++){const d=pick(P);if(!def.includes(d)&&!((d==='lock'||d==='imei')&&hit(.6))&&!(d==='copy'&&def.includes('scr')))def.push(d)}}
  return{m:m.id,mem:o.mem??pick(m.mem),col:o.col||pick(m.c),c,def}}
function worth(it,def=it.def){const m=M[it.m];let v=m.p*(1+Math.max(0,m.mem.indexOf(it.mem))*.11)*(S.idx[m.b]||1)*(CITY[S.city][0])*(.55+it.c*.005);for(const d of def)v*=1-DEF[d][1];return Math.max(100,v)}
const known=it=>worth(it,it.known||[]);
function addItem(p,cost,o={}){const it={...p,def:[...p.def],id:S.id++,cost,day:S.day,known:o.known||[],chk:o.chk||0,main:o.main||0,sale:null};S.stock.push(it);if(!S.album[p.m]){S.album[p.m]=1}return it}
const hasRoom=(n=1)=>S.stock.length+n<=slots()||(toast('На складе нет места. Продай что-нибудь или купи стеллаж','r'),false);

// Объявления
function mkAd(o={}){let t=o.t;if(!t){let w=Object.entries(SELL).map(([k,v])=>[k,k==='scam'?(adm('fair')?0:v.w*(1-sk('luck')*.15)):v.w]),r=rnd(w.reduce((a,b)=>a+b[1],0));t=w.find(x=>(r-=x[1])<=0)?.[0]||'norm'}
  const T=SELL[t],it=o.it||mkPhone(o),said=it.def.filter(()=>hit(T.hon)),v=worth(it,said);
  const price=nice(v*T.k*rnd(.86,1.08)*(o.cheap?.72:1)),lo=nice(Math.min(price,price*T.lo*rnd(.95,1.04)*(1-sk('talk')*.012)));
  return{id:S.id++,it,t,who:pick(NAMES),place:S.city+', '+pick(PLACES),txt:pick(T.t),said,eye:hit(sk('eye')*.14)?it.def.find(d=>!said.includes(d))||'':'',price,lo,mood:T.mood+sk('psy'),h:S.day*1440+S.min-(o.old||0),left:ri(1,3)}}
const refresh=(n=18)=>{S.ads=S.ads.slice(0,90);for(let i=0;i<n;i++)S.ads.unshift(mkAd())};
const adOf=c=>c.ad;

// Чаты. kind: buy (я покупаю) или sell (у меня покупают)
const chat=id=>S.chats.find(c=>c.id===+id);
const say=(c,t,me=0)=>{c.log.push({t,me,h:clock()});c.log.length>60&&c.log.shift();if(!me)c.new=1};
function openBuy(ad){let c=S.chats.find(x=>x.ad&&x.ad.id===ad.id);if(!c){c={id:S.id++,kind:'buy',who:ad.who,ad,cur:ad.price,lo:ad.lo,mood:ad.mood,st:'talk',log:[],found:[]};say(c,pick(['Здравствуйте. ','Привет! ','Да, слушаю. '])+pick(['Ещё продаю.','Объявление актуально.','Спрашивайте.']));S.chats.unshift(c)}c.new=0;return c}
function offer(c,x){x=Math.round(x);if(!(x>0)||c.st!=='talk')return;say(c,rub(x)+'?',1);
  if(c.kind==='sell')return offerSell(c,x);
  if(x>=c.cur){say(c,`Договорились, ${rub(c.cur)}.`);c.ok=1;return}
  if(c.ok&&x<c.cur){c.ok=0}
  if(x>=c.lo){if(hit(.35+.6*(x-c.lo)/Math.max(1,c.cur-c.lo))||c.mood<=2||c.cur-x<c.cur*.02){c.cur=x;c.ok=1;say(c,pick(['Ладно, забирайте за ','Уговорили: ','По рукам, '])+rub(x)+'.')}else{c.cur=nice(Math.max(c.lo,(c.cur+x)/2));c.mood--;say(c,`Давайте ${rub(c.cur)}, и договорились.`)}}
  else if(x<c.lo*.7){c.mood-=2;if(c.mood>0)say(c,pick(['Это несерьёзно.','За такие деньги сам оставлю.','Вы цену вообще видели?']))}
  else{c.mood--;const was=c.cur;c.cur=nice(Math.max(c.lo,c.cur-(c.cur-x)*rnd(.15,.4)));if(c.mood>0)say(c,was===c.cur?'Ниже уже никак.':`Мало. Могу ${rub(c.cur)}.`)}
  if(c.mood<=0&&!c.ok)kill(c,pick(['Всё, надоело. До свидания.','Продал другому, извините.','С вами каши не сваришь.']))}
function kill(c,t){if(t)say(c,t);c.st='dead';if(c.ad)S.ads=S.ads.filter(a=>a.id!==c.ad.id)}
function talk(c,raw){const x=raw.toLowerCase().replace(/ё/g,'е'),n=x.match(/(\d[\d\s.,]*)\s*(к(?![а-я])|тыс|млн|т(?![а-я]))?/);
  if(n){let v=parseFloat(n[1].replace(/\s/g,'').replace(',','.'));if(n[2])v*=n[2]==='млн'?1e6:1e3;if(v>=100)return offer(c,v)}
  say(c,raw,1);if(c.st!=='talk')return;const it=c.kind==='buy'?c.ad.it:S.stock.find(i=>i.id===c.item);
  if(/дурак|идиот|лох|туп|урод|козел|бля|сук|нах/.test(x)){c.mood-=3;say(c,pick(['Повежливее, пожалуйста.','Не надо грубить.']));if(c.mood<=0)kill(c,'Разговор окончен.');return}
  if(c.kind==='sell'){if(/состоян|работа|полом|батар|экран/.test(x))return say(c,'Вопросы тут задаю я. Всё ли исправно?');if(/^(да|ага|ок|хорошо|забирай|отдам|продано|договор)/.test(x))return accept(c);if(/^(нет|не )/.test(x))return say(c,`Тогда подумайте. Мои ${rub(c.cur)} в силе.`);return say(c,pick(['Меня больше цена волнует.',`Так что, ${rub(c.cur)}?`,'Понял. По цене договоримся?']))}
  const T=SELL[c.ad.t],hid=it.def.filter(d=>!c.ad.said.includes(d));
  if(/дешев|скид|торг|уступ|ниже|сброс|скин/.test(x)){if(c.cur>c.lo&&hit(.55+sk('talk')*.05)){c.cur=nice(Math.max(c.lo,c.cur*rnd(.93,.98)));say(c,`Ну давайте ${rub(c.cur)}.`)}else{c.mood--;c.mood>0?say(c,'Назовите свою цену, подумаю.'):kill(c,'Всё, не продаю.')}return}
  if(/состоян|полом|дефект|работа|проблем|экран|батар|аккум|камер|вод|ремонт|менял|аккаунт|розыск|имей|imei/.test(x)){if(hid.length&&hit(T.hon*.6)){const d=hid[0];c.ad.said.push(d);c.lo=nice(c.lo*(1-DEF[d][1]*.6));return say(c,'Если честно, есть нюанс: '+DEF[d][0].toLowerCase()+'.')}return say(c,hid.length?pick(['Да всё нормально, приезжайте и проверяйте.','Вроде работает, я не специалист.','Что вы всё спрашиваете? Берёте?']):c.ad.said.length?'Всё написал в объявлении: '+c.ad.said.map(d=>DEF[d][0].toLowerCase()).join(', ')+'.':pick(['Полностью рабочий, проверяйте что угодно.','Без нареканий.']))}
  if(/почему|зачем|причин/.test(x))return say(c,c.ad.txt);if(/документ|чек|коробк/.test(x))return say(c,hit(.5)?'Коробка есть, чек потерялся.':'Только сам аппарат.');
  if(/где|адрес|встре|приед|подъед/.test(x))return say(c,c.ad.place+'. Жмите «Встретиться», буду на месте.');if(/достав|почт|отправ/.test(x))return say(c,'Отправить могу, оплата сразу.');
  if(/привет|здрав|добр|салам/.test(x))return say(c,'Здравствуйте!');if(/спасиб/.test(x))return say(c,'Не за что.');if(/^(да|беру|ок|договор|согл)/.test(x)){c.ok=1;return say(c,`Отлично, ${rub(c.cur)}. Встретимся?`)}
  say(c,pick(['Не совсем понял. Берёте?',`Телефон хороший, ${rub(c.cur)}.`,'Давайте ближе к делу.','Можно встретиться и посмотреть.']))}
const spend=m=>{if(!adm('stop'))S.min+=m;if(S.min>=1380)S.min=1380};
function meet(c){if(S.min>=1320)return toast('Поздно для встреч. Закончи день','r');spend(Math.max(8,45-up('wheels')*11));c.st='meet';c.left=adm('xray')?99:3+up('tester')+(sk('eye')>2?1:0);c.zone={};if(adm('xray'))defsFor(M[c.ad.it.m]).forEach(d=>check(c,d))}
function check(c,d){if(c.zone[d]!==undefined||c.left<1)return;c.left--;const bad=c.ad.it.def.includes(d);c.zone[d]=bad?1:0;if(bad&&!c.ad.said.includes(d)){c.found.push(d);c.lo=nice(c.lo*(1-DEF[d][1]));c.mood+=1}}
function meetHaggle(c){if(!c.found.length||c.cut)return;c.cut=1;c.cur=Math.min(c.cur,nice(Math.max(c.lo,c.cur*(1-c.found.reduce((a,d)=>a+DEF[d][1]*.8,0)))))}
function buy(c,ship){if(!hasRoom()||!pay(c.cur+(ship?400:0)))return false;const it=c.ad.it;S.ads=S.ads.filter(a=>a.id!==c.ad.id);c.st='done';
  if(ship&&!adm('fair')&&(c.ad.t==='scam'?hit(.75-sk('luck')*.1):hit(.03))){S.salt++;S.st.scam++;note('Вместо '+nm(it)+' пришла пачка соли',-c.cur-400);say(c,'Отправил. Спасибо за покупку!');save();return'salt'}
  const n=addItem(it,c.cur,{known:[...new Set([...c.ad.said,...Object.keys(c.zone||{}).filter(d=>c.zone[d])])]});S.st.buy++;quest('buy');note('Куплено: '+nm(it),-c.cur);say(c,`Куплено за ${rub(c.cur)}.`);xp(6);ach();save();return n}

// Продажа
function putSale(it,p,tell){it.sale={p:nice(p),tell:tell??[...it.known]}}
function buyers(k=1){for(const it of S.stock){if(!it.sale||it.sale.kiosk)continue;const open=S.chats.filter(c=>c.item===it.id&&c.st==='talk').length;if(open>=3)continue;const v=worth(it,it.sale.tell),r=it.sale.p/v;let q=.05*Math.pow(clamp(1.75-r,0,1.1),2)*(1+up('photo')*.25+sk('fame')*.08+(S.biz.site||0)*.2+Object.entries(ROOM).reduce((a,[i,x])=>a+(S.room[i]?x[3]:0),0))*(S.promo>0?2:1)*(.6+rating()*.08)*(v>1e6?.4:1);if(adm('fast'))q=1;if(hit(q*k))mkBuyer(it)}}
function mkBuyer(it){const v=worth(it,it.sale.tell),max=v*rnd(.86,1.16)*(adm('rich')?3:1),p=it.sale.p,c={id:S.id++,kind:'sell',who:pick(NAMES),item:it.id,max,mood:4+sk('psy'),st:'talk',log:[],cur:0};
  if(max>=p&&hit(.55)||adm('rich')){c.cur=p;say(c,`Здравствуйте! Беру ${nm(it)} за ${rub(p)}.`)}else{c.cur=nice(Math.min(p,max)*rnd(.8,.96));say(c,pick(['Добрый день. ','Привет. ','Здравствуйте! '])+`Отдадите ${nm(it)} за ${rub(c.cur)}?`)}
  S.chats.unshift(c);if(up('bot')&&c.cur>=p){accept(c);return}ping(c)}
function offerSell(c,x){if(x<=c.cur){c.cur=x;return accept(c)}if(x<=c.max){if(hit(.65)||c.mood<2){c.cur=x;say(c,`Хорошо, ${rub(x)} и забираю.`)}else{c.cur=nice((c.cur+x)/2);c.mood--;say(c,`Давайте посередине: ${rub(c.cur)}.`)}}else{c.mood--;const n=nice(Math.min(c.max,c.cur+(x-c.cur)*rnd(.15,.4)));c.cur=Math.max(c.cur,n);c.mood>0?say(c,`Дорого. Мой предел ${rub(c.cur)}.`):kill(c,'Нашёл дешевле, спасибо.')}}
function accept(c){const it=S.stock.find(i=>i.id===c.item);if(!it||c.st!=='talk')return;const tell=it.sale?it.sale.tell:it.known,hid=it.def.filter(d=>!tell.includes(d));c.st='done';
  if(hid.length&&hit(.3)&&!adm('fair')){const d=hid[0];it.known.includes(d)||it.known.push(d);S.rev.push({n:c.who,s:2,t:'Скрыл проблему: '+DEF[d][0].toLowerCase()});say(c,`А вы не сказали: ${DEF[d][0].toLowerCase()}. Не возьму.`);toast('Покупатель нашёл скрытую поломку и ушёл','r');return}
  say(c,`Забираю за ${rub(c.cur)}. Спасибо!`);sold(it,c.cur,c.who);toast('Продано за '+rub(c.cur),'g');snd('coin');if(hit(.6))S.rev.push({n:c.who,s:hit(.85)?5:4,t:pick(['Быстро и честно.','Всё как в описании.','Хороший продавец, рекомендую.','Телефон отличный.'])})}
function sold(it,sum,who){let add=0;if(S.acc>0&&M[it.m].p<2e5){S.acc--;add=ri(5,14)*100}earn(sum+add);const pr=sum+add-it.cost;S.stock=S.stock.filter(i=>i.id!==it.id);S.chats.forEach(c=>{if(c.item===it.id&&c.st==='talk')kill(c,'Уже продано? Жаль.')});S.st.sell++;S.st.profit+=pr;if(pr>S.st.best)S.st.best=pr;S.tax.turn+=sum;if(S.tax.mode)S.tax.due+=Math.max(0,S.tax.mode===1?sum*.06:pr*.15)*(1-sk('book')*.1);note('Продано: '+nm(it)+(add?' и аксессуар':''),sum+add);quest('sell');pr>0&&quest('profit',pr);xp(8+Math.min(60,Math.max(0,pr/1500)|0));ach();save()}
const rating=()=>S.rev.length?S.rev.slice(-20).reduce((a,r)=>a+r.s,0)/Math.min(20,S.rev.length):5;

// Ремонт
const partP=(it,d)=>nice(Math.max(DEF[d][3],M[it.m].p*DEF[d][2])*(1-sk('hand')*.06)),servP=(it,d)=>nice(partP(it,d)*(S.biz.shop?1.35:1.9)+300);
function fixed(it,d){it.def=it.def.filter(x=>x!==d);it.known=it.known.filter(x=>x!==d);if(it.sale)it.sale.tell=it.sale.tell.filter(x=>x!==d);S.st.fix++;quest('fix');xp(7);ach();save()}
const cleanP=it=>nice(Math.max(300,worth(it)*.02));
function clean(it){if(it.cl)return toast('Уже почищен','r');if(!pay(cleanP(it)))return;it.cl=1;it.c=clamp(it.c+6+up('bath')*4,0,100);spend(15);toast('Почищен: состояние '+it.c+'%','g');save()}

// Задания, награды, день
const QT={buy:['Купи технику',[2,3,4],'шт.'],sell:['Продай технику',[2,3,4],'шт.'],fix:['Почини поломки',[1,2,3],'шт.'],profit:['Заработай на перепродаже',[3e3,8e3,2e4],'₽']};
function quest(k,n=1){for(const q of S.q)if(q.k===k&&!q.done){q.n+=n;if(q.n>=q.need){q.done=1;toast('Задание выполнено, забери награду','g')}}}
const ACH=[['b1','Первая покупка','Купи любую технику',1e3,()=>S.st.buy>=1],['s1','Первая продажа','Продай любую технику',1e3,()=>S.st.sell>=1],['s25','Поток','25 продаж',15e3,()=>S.st.sell>=25],['s100','Конвейер','100 продаж',8e4,()=>S.st.sell>=100],['f10','Паяльщик','10 ремонтов',12e3,()=>S.st.fix>=10],['m100','Шестизначный','100 000 ₽ на руках',5e3,()=>S.money>=1e5],['m1','Миллионер','1 000 000 ₽ на руках',5e4,()=>S.money>=1e6],['best','Вот это сделка','50 000 ₽ прибыли с одной вещи',2e4,()=>S.st.best>=5e4],['a20','Коллекционер','20 моделей в альбоме',2e4,()=>Object.keys(S.album).length>=20],['aall','Музей связи','Весь альбом',5e6,()=>CAT.every(m=>S.album[m.id])],['lux','Богатая жизнь','Вещь из люкс-салона',1e5,()=>S.stock.some(i=>M[i.m].b==='Люкс')],['salt','Солёный опыт','5 пачек соли вместо техники',1e4,()=>S.salt>=5],['brand','Своё имя на коробке','Купи «Свой бренд»',5e6,()=>S.biz.brand>0]];
function ach(){for(const a of ACH)if(!S.ach[a[0]]&&a[4]()){S.ach[a[0]]=S.day;earn(a[3]);toast(`Награда «${a[1]}»: ${rub(a[3])}`,'g')}}
function newDay(){const L=level();S.q=Object.keys(QT).sort(()=>Math.random()-.5).slice(0,3).map(k=>{const i=Math.min(2,Math.floor(L/4)+ri(0,1)),q=QT[k][1][i];return{k,need:k==='profit'?q*Math.ceil(L/3):q,n:0,r:nice(1200*(i+1)*(1+L*.3))}});
  const mk=(n,f)=>Array.from({length:n},f);
  S.auc=mk(4,()=>{const it=mkPhone({max:Math.max(6e4,S.money*3)});return{id:S.id++,it,start:nice(worth(it)*rnd(.3,.5)),max:worth(it)*rnd(.7,1.08)}});
  S.want=mk(5,()=>{const it=mkPhone();return{id:S.id++,it,who:pick(NAMES),p:nice(worth(it)*rnd(.62,.88))}});
  S.orders=mk(3,()=>{const m=pick(CAT.filter(x=>x.p<Math.max(4e4,S.money*2)&&x.b!=='Люкс'));return{id:S.id++,m:m.id,min:ri(3,7)*10,p:nice(m.p*rnd(1.02,1.25))}});
  S.opt=mk(2,()=>{const n=ri(4,8),L=mk(n,()=>mkPhone({max:3e4})),v=L.reduce((a,i)=>a+worth(i),0);return{id:S.id++,L,p:nice(v*rnd(.6,.78))}});
  S.black=mk(5,()=>{const it=mkPhone({max:Math.max(5e4,S.money*3)});if(hit(.45)&&!it.def.includes('imei'))it.def.push('imei');return{id:S.id++,it,p:nice(worth(it,[])*rnd(.42,.62))}})}
function endDay(){const R=[],add=(t,s)=>{if(s)R.push([t,Math.round(s)])},k=1+sk('night')*.08;
  Object.entries(S.biz).forEach(([b,l])=>{if(l&&BIZ[b][3][l-1]){const x=BIZ[b][3][l-1]*rnd(.8,1.2)*k;earn(x);add(BIZ[b][0],x)}});
  if(S.biz.kiosk)S.stock.filter(i=>i.sale&&i.sale.kiosk).slice(0,S.biz.kiosk*3).forEach(i=>{if(hit(.5+S.biz.kiosk*.1)){const x=nice(worth(i)*rnd(.86,1));sold(i,x);add('Островок продал '+nm(i),x)}});
  if(S.dep){const x=Math.min(S.dep*.01,5e6);S.dep+=x;add('Проценты по вкладу',x)}if(S.loan){const x=S.loan*.02;S.loan+=x;add('Проценты по кредиту, добавлены к долгу',-x)}
  if(S.day%7===0){if(S.tax.mode){const x=Math.round(S.tax.due);S.tax.due=0;if(x){if(S.money>=x)S.money-=x;else{S.loan+=x-S.money;S.money=0}add('Налог за неделю',-x)}}else if(S.tax.turn>6e4&&!adm('fair')&&hit(.5)){const x=S.tax.turn*.12*(1-sk('book')*.1);S.fine+=x;add('Штраф за торговлю без ИП (ждёт оплаты)',-x)}S.tax.turn=0}
  S.news=[];BR.forEach(b=>{S.prev[b]=S.idx[b];let f=rnd(.96,1.04);if(hit(.08)){f=hit(.5)?rnd(1.08,1.2):rnd(.82,.93);S.news.push([b,f>1])}S.idx[b]=clamp(S.idx[b]*f+(1-S.idx[b])*.06,.6,1.6)});
  S.bots.forEach(b=>b.v+=ri(1e3,6e3)*level());S.promo=Math.max(0,S.promo-1);S.day++;S.min=540;S.ads=S.ads.filter(a=>--a.left>=0);S.chats=S.chats.filter(c=>c.st==='talk'&&hit(.6)).slice(0,20);refresh(45);S.hist.push(Math.round(S.money));S.hist.length>30&&S.hist.shift();newDay();ach();save();return R}
function openBox(k){const V={s:1500,m:8e3,l:4e4}[k],r=rnd()+sk('luck')*.03;if(r<.15){S.salt++;return['Пачка соли. Бывает.']}if(r<.35){const n={s:3,m:9,l:30}[k];S.acc+=n;return['Аксессуары, '+n+' шт.']}if(r<.6||S.stock.length>=slots()){const x=nice(V*rnd(.4,2.2));earn(x);return['Деньги: '+rub(x)]}const it=addItem(mkPhone({min:V*.5,max:Math.max(V*3.2,4500),any:1}),0);return[nm(it),it]}
const capital=()=>S.money+S.dep-S.loan+S.stock.reduce((a,i)=>a+known(i),0);
