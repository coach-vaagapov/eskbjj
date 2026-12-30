// Проверка логики уведомлений: node test-logic.js
const L=require('./logic');let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
const n=L.nowIst(new Date('2026-12-16T21:30:00Z'));ok(n.date==='2026-12-17'&&n.hour===0&&n.wd===4,'Istanbul time '+JSON.stringify(n));
ok(L.addMonth('2026-01-31')==='2026-02-28'&&L.addMonth('2026-11-19')==='2026-12-19','addMonth');
ok(JSON.stringify(L.payDue({},{g:'v',pays:[{d:'2026-11-19',a:2000}]},[],'2026-12-17'))==='{"kind":"grp","n":2,"until":"2026-12-19"}','due 2 days');
ok(L.payDue({},{g:'v',pays:[{d:'2026-12-05',a:2000}]},[],'2026-12-17')===null,'not due');
ok(L.payDue({},{g:'e',pays:[]},[],'2026-12-17')===null,'elite never');
ok(L.payDue({},{g:'o',pays:[{d:'2026-11-10'}]},[],'2026-12-17').n===-7,'overdue 7');
ok(L.payDue({},{g:'o',pays:[]},[],'2026-12-17').kind==='none','no payments');
// тот же пакет, что в тесте приложения run4: остаток 3
const att=[['2026-10-06',1],['2026-10-08',0],['2026-10-13',0],['2026-11-03',1],['2026-11-05',0],['2026-11-10',0],['2026-11-12',0],['2026-12-01',0],['2026-12-08',0]].map(([d,s])=>({d,s,st:'ok'}));
ok(L.pkgLeft({ps:'2026-10-06',pays:[{d:'2026-10-06',a:15000,n:10}]},att)===3,'package left 3 (same as app)');
ok(L.payDue({prog:'ind'},{ps:'2026-10-06',pays:[{d:'2026-10-06',n:10}]},att,'2026-12-17')===null,'ind with 3 left: no reminder');
ok(L.payDue({prog:'ind'},{pays:[]},[],'2026-12-17').kind==='ind','ind with no package: reminder');
ok(L.isTrainDay({},6)&&!L.isTrainDay({prog:'ind'},6)&&L.isTrainDay({prog:'ind'},2),'training days');
const nm=id=>({a:'Али',b:'Бек',coach:'Тренер'}[id]);
let e=L.chalEvents(null,{from:'a',to:'b',st:'sent'},nm);ok(e.length===2&&e[0].to==='b'&&e[1].to==='coach','sent → target + coach');
e=L.chalEvents({st:'sent'},{from:'a',to:'b',st:'accepted'},nm);ok(e.length===2&&e[0].to==='a'&&e[1].c[0]==='c_acc','accepted → challenger + coach');
e=L.chalEvents({st:'approved'},{from:'a',to:'b',st:'withdrawn',by:'b',why:'травма'},nm);ok(e.length===2&&e[0].to==='a'&&L.tr('ru',...e[1].c)[1]==='Бек отказался от схватки с Али. Причина: травма','withdrawn');
e=L.chalEvents(null,{from:'a',to:'coach',st:'sent'},nm);ok(e.length===1&&e[0].to==='coach'&&e[0].c[0]==='c_ch_me','challenge to coach');
e=L.chalEvents(null,{from:'coach',to:'b',st:'sent'},nm);ok(e.length===1&&e[0].to==='b'&&e[0].s[0]==='ch_in','coach challenge → only student');
e=L.chalEvents({st:'sent'},{from:'coach',to:'b',st:'approved'},nm);ok(e.length===1&&e[0].to==='coach'&&L.tr('ru',...e[0].c)[1]==='Бек принял ваш вызов. Схватка подтверждена','student accepted coach challenge → coach');
e=L.chalEvents({st:'sent'},{from:'coach',to:'b',st:'declined'},nm);ok(e.length===1&&e[0].to==='coach'&&e[0].c[0]==='c_dec_me','student declined coach challenge → coach');
e=L.chalEvents({st:'accepted'},{from:'a',to:'coach',st:'approved'},nm);ok(e.length===1&&e[0].to==='a','approved with coach: only student');
ok(L.tr('tr','due',{kind:'grp',n:2,until:'2026-12-19'})[1]==='Üyeliğin 2 gün sonra bitiyor (19.12). Ödeme yap','TR text');
ok(L.tr('ru','due',{kind:'grp',n:-5,until:'2026-12-12'})[1]==='Абонемент закончился 5 дней назад. Нужно оплатить','RU plural');
// итоги месяца: декабрь 2026, 14 тренировок
ok(L.lastOfMonth('2026-12-31')&&!L.lastOfMonth('2026-12-30')&&L.lastOfMonth('2027-02-28')&&!L.lastOfMonth('2028-02-28')&&L.lastOfMonth('2028-02-29'),'last day of month');
{const D=['01','03','05','08','10','12'].map(x=>'2026-12-'+x),mk=(pid,y,n,st)=>D.slice(0,y).map(d=>({pid,d,s:1,st:st||'ok'})).concat(D.slice(y,y+n).map(d=>({pid,d,s:0,st:'ok'})));
const P=[['a','Али'],['b','Бек'],['v','Вахид'],['g','Гость'],['e','Элита'],['i','Инд','ind']].map(([_id,name,prog])=>({_id,name,prog})),G={e:{g:'e'},a:{g:'v'}};
let R=L.monthTop(P,G,[...mk('a',4,1),...mk('b',5,0),...mk('v',4,2),...mk('g',1,0),...mk('e',6,0),...mk('i',6,0)],'2026-12');
ok(R.M===14&&R.top.map(r=>r.place+r.id+r.ok).join()==='1b5,2a4'&&R.pend===0,'top 2, no Elite, no individual, fewer absences first');
R=L.monthTop(P,G,[...mk('a',4,1),...mk('b',5,0),...mk('v',4,1),...mk('g',4,1)],'2026-12');ok(R.top.map(r=>r.place+r.id).join()==='1b,2a,2v,2g','tie for second: all named');
R=L.monthTop(P,G,[...mk('a',5,0),...mk('b',5,0),...mk('v',4,0)],'2026-12');ok(R.top.map(r=>r.place+r.id).join()==='1a,1b','tie for first: two names, third is out');
R=L.monthTop(P,G,[...mk('a',2,0),...mk('b',3,0,'pending'),...mk('v',3,0,'rejected'),{pid:'a',d:'2026-12-02',s:1,st:'ok'},{pid:'a',d:'2026-11-03',s:1}],'2026-12');ok(R.top.map(r=>r.id+r.ok).join()==='a2'&&R.pend===3,'pending, rejected, other days and months do not count');
const m=L.tr('ru','c_month','2026-12',R);ok(m[0]==='Итоги декабря: кому скидка'&&m[1]==='1. Али (2 из 14)\nЖдут подтверждения отметок: 3, места могут измениться','month text '+m[1]);
ok(L.tr('ru','c_month','2026-02',L.monthTop(P,G,[],'2026-02'))[1]==='Подтверждённых посещений за месяц нет','empty month')}
process.exit(bad?1:0);
