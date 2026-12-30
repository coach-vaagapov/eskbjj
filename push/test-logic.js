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
// ---------- автоподбор суперсхваток ----------
{ const P = require('./pick.js'), A = (id, w, belt, o) => Object.assign({ id, w, belt: belt || 'Белый', uid: 'u' + id, g: 'o', ach: [] }, o), J = x => JSON.stringify(x);
const D = '2026-12-31', base = { people: [A('a', 70), A('b', 72), A('c', 85), A('d', 90), A('e', 71, 'Синий')], fs: {}, res: [], chal: [], date: D, max: 2 };
const go = o => P.pick(Object.assign({}, base, o)), S = r => J(r.map(x => P.pk(x[0], x[1])).sort());
ok(S(go({})) === J(['a|b', 'c|d']), 'подбор: вес, потом пояс ' + S(go({})));
ok(S(go({ max: 1 })) === J(['a|b']), 'подбор: одна схватка'); ok(go({ max: 0 }).length === 0, 'подбор: мест нет');
ok(S(go({ max: 1, skip: ['a|b'] })) === J(['c|d']), 'другая пара: отклонённая не повторяется');
ok(!J(go({ people: base.people.map(x => x.id === 'a' ? Object.assign({}, x, { uid: null }) : x) })).includes('"a"'), 'без аккаунта не попадает');
ok(!J(go({ no: ['b'] })).includes('"b"'), 'кто ответил «Не приду», не попадает'); ok(S(go({ fs: { ex: ['a', 'b', 'c'] } })) === J(['a|b', 'c|d']), 'отметки ручного подбора не ограничивают автоподбор');
ok(!J(go({ people: base.people.map(x => x.id === 'd' ? Object.assign({}, x, { prog: 'ind' }) : x) })).includes('"d"'), 'индивидуальные не попадают');
ok(S(go({ hist: ['a|b'], max: 1 })) === J(['c|d']), 'пара прошлого подбора не повторяется');
const r1 = { id: 'r1', d: '2026-12-29', a: 'a', b: 'b', w: 'a', m: 'pts' }, c1 = { from: 'a', to: 'b', st: 'done', rid: 'r1', fd: '2026-12-29' };
ok(S(go({ res: [r1], chal: [c1] })) === J(['c|d']) || !/"[ab]"/.test(J(go({ res: [r1], chal: [c1] }))), 'после схватки отдых 2 тренировки');
ok(P.tdAdd('2026-12-24', 3) === '2026-12-31', 'отдых: чт 24 → сб, вт, снова можно чт 31');
ok(!/"[ab]"/.test(J(go({ chal: [{ from: 'a', to: 'b', st: 'approved', fd: '2027-01-02' }] }))), 'у кого назначена схватка, не попадает');
ok(S(go({ res: [{ id: 'q', d: '2026-12-26', a: 'c', b: 'd', w: 'c', m: 'sub' }] })) === J(['a|b']), 'круг: кто боролся, ждёт остальных');
ok(go({ res: [{ id: 'q', d: '2026-12-26', a: 'a', b: 'c', w: 'c', m: 'sub' }, { id: 'q2', d: '2026-12-19', a: 'b', b: 'd', w: 'b', m: 'pts' }], max: 1 }).some(x => x.includes('e')), 'круг: последний, кто не боролся, попадает первым');
const co = go({ people: [A('x', 84, 'Коричневый')], coach: { w: 85, belt: 'Коричневый', ach: [] } }); ok(J(co) === J([['coach', 'x']]), 'тренер в подборе и стоит первым');
ok(go({ people: [A('x', 80)] }).length === 0, 'один человек: пары нет');
const big = Array.from({ length: 40 }, (_, i) => A('p' + i, 60 + i % 30, i % 3 ? 'Белый' : 'Синий')); const t0 = process.hrtime.bigint(); ok(go({ people: big }).length === 2, '40 человек: ' + Number(process.hrtime.bigint() - t0) / 1e6 + ' мс');
const E = (p, o) => J(L.offerEvents(p, Object.assign({ a: 'a', b: 'b', f: 'gi', st: 'sent', ra: '', rb: '' }, o), x => x.toUpperCase()).map(e => e.to + ':' + (e.s || e.c)[0]));
ok(E('', {}) === J(['a:of_in', 'b:of_in']), 'схватка отправлена: обоим'); ok(E('sent..', { ra: 'y' }) === J(['coach:c_of_y']), 'один согласен: тренеру');
ok(E('sent.y.', { ra: 'y', rb: 'y' }) === J(['a:of_ok', 'b:of_ok', 'coach:c_of_ok']), 'оба согласны: всем троим'); ok(E('sent.y.', { ra: 'y', rb: 'n' }) === J(['coach:c_of_no', 'a:of_no']), 'отказ: тренеру и сопернику');
ok(E('', { a: 'coach', ra: 'y' }) === J(['b:of_in']), 'пара с тренером: вопрос только ученику'); ok(E('sent.y.', { st: 'off', ra: 'y' }) === J(['a:of_off', 'b:of_off']), 'тренер отменил: обоим');
ok(/Соперник: Б, No-Gi/.test(L.tr('ru', 'of_in', 'Б', 'No-Gi')[1]) && /Gi/.test(L.tr('tr', 'of_in', 'Б', 'Gi')[1]) && /Opponent/.test(L.tr('en', 'of_in', 'Б', 'Gi')[1]), 'тексты на трёх языках'); }

{ const Q = require('./pick.js'), T = [[59, 1], [66, 2], [70, 3], [77, 3], [77.5, 4], [85, 5], [94, 6], [100, 6], [101, 7], [130, 7], ['', -1], [undefined, -1]];
  ok(T.every(([w, c]) => Q.cat(w) === c), 'вес попадает в свою категорию');
  const P = (id, w, belt) => ({ id, w, belt, uid: 'u', g: 'o', prog: 'grp', ach: [] }), run = p => Q.pick({ people: p, coach: null, fs: {}, res: [], chal: [], date: '2026-12-31', max: 1 }).map(x => x.slice().sort().join('|')).join();
  ok(run([P('x', 77, 'Белый'), P('y', 75, 'Синий'), P('z', 84, 'Белый')]) === 'x|y', 'своя категория важнее пояса');
  ok(run([P('x', 77, 'Белый'), P('y', 84, 'Белый'), P('z', 101, 'Белый')]) === 'x|y', 'нет своей: берётся соседняя'); }
process.exit(bad?1:0);
