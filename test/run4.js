// Индивидуальные тренировки: раздел при добавлении и регистрации, пакет занятий, подарок за пропуски подряд, заявка на переход.
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844}});const pg=await ctx.newPage();require('./compat')(pg);
await pg.clock.install({time:new Date('2026-12-17T16:00:00')});
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};const W=ms=>pg.waitForTimeout(ms||400);const txt=()=>pg.evaluate(()=>document.body.innerText.replace(/\u00a0/g," "));
const dump=()=>pg.evaluate(()=>__mock.dump().docs);
const signup=async(f,l,u,e,p,prog)=>{await pg.click('[data-act=a_view][data-v=signup]');await pg.fill('#a_f',f);await pg.fill('#a_l',l);await pg.fill('#a_u',u);await pg.fill('#a_e',e);await pg.fill('#a_p',p);if(prog)await pg.check(`input[name=a_prog][value=${prog}]`);await pg.click('[data-act=a_signup]');await W(500)};
const login=async(e,p)=>{await pg.fill('#a_e',e);await pg.fill('#a_p',p);await pg.click('[data-act=a_login]');await W(700)};
const cOut=async()=>{await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=a_out]');await W(500)};
const sOut=async()=>{await pg.click('[data-act=set_open]');await W();await pg.click('[data-act=a_out]');await W(500)};
const tabs=()=>pg.evaluate(()=>[...document.querySelectorAll('#tabs .tab, #bnav .bt')].map(b=>b.dataset.v));
await pg.goto('http://localhost:8766/index.html');await pg.evaluate(()=>{localStorage.clear();localStorage.setItem('bjjlang','ru')});await pg.reload();await W();
// --- тренер: импорт и новый индивидуальный ученик
await signup('K','V','k','coach@test.dev','secret1');await pg.evaluate(()=>__mock.verify('coach@test.dev'));await pg.click('[data-act=a_vdone]');await W(700);
await pg.click('.tab:nth-child(3)');await W();
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act=imp]')]);await fc.setFiles('test/imp.json');await W(1000);
await pg.click('.tab:nth-child(1)');await W();
await pg.click('[data-act=add]');await W();
const og=await pg.evaluate(()=>[...document.querySelectorAll('#ng optgroup')].map(g=>g.label));ok(og.length===2&&og[1]==='Индивидуальные тренировки','two sections in add form '+JSON.stringify(og));
await pg.fill('#nn','Инд Индов');await pg.selectOption('#ng','ind');await pg.fill('#nw','90');await pg.fill('#np','2026-10-06');await pg.click('[data-act=addSt]');await W(500);
let d=await dump();const pid=Object.keys(d).filter(k=>k.startsWith('people/')&&d[k].name==='Инд Индов').map(k=>k.slice(7))[0];
ok(pid&&d['people/'+pid].prog==='ind','people prog ind');
ok(d['private/'+pid].ps==='2026-10-06'&&d['private/'+pid].pays.length===1&&d['private/'+pid].pays[0].n===10&&d['private/'+pid].pays[0].a===15000,'package saved '+JSON.stringify(d['private/'+pid]));
ok(d['roster/main'].list.some(x=>x.id===pid&&x.p==='i'),'roster marks individual');
// старые отметки (октябрь вне загруженных месяцев) и ноябрь/декабрь
const A=(dd,s)=>pg.evaluate(([p,dd,s])=>__mock.setDoc('att/'+p+'_'+dd,{pid:p,d:dd,s,t:'',st:'ok',by:'coach'}),[pid,dd,s]);
await A('2026-10-06',1);await A('2026-10-08',0);await A('2026-10-13',0);await A('2026-11-10',0);await A('2026-11-12',0);await A('2026-12-01',0);await A('2026-12-08',0);await W(500);
await pg.reload();await W(1000);
await pg.waitForSelector(`[data-act=open][data-id="${pid}"]`,{timeout:8000});await pg.click(`[data-act=open][data-id="${pid}"]`);await W();
await pg.click('[data-act=cmv][data-v="-1"]');await W(600);
const hd=await pg.evaluate(()=>[...document.querySelectorAll('.cal .h.tr')].length);ok(hd===2,'calendar: 2 training days a week');
await pg.click('[data-act=day][data-v="2026-11-03"]');await pg.click('[data-act=mark][data-v="1"]');await W(300);
await pg.click('[data-act=day][data-v="2026-11-05"]');await pg.click('[data-act=mark][data-v="0"]');await W(500);
let t=await txt();
// был: 10-06, 11-03 = 2; пропуски: 10-08+10-13 (пара, -1), 11-05+11-10+11-12 (три подряд, -2), 12-01 и 12-08 (между ними 12-03 без отметки, -2) = 7, списано 5, подарено 2, осталось 10-2-5=3
ok(t.includes('Осталось занятий: 3')&&t.includes('пропусков: 7 (списано 5, в подарок 2)'),'package math');
ok(t.includes('3 зан.'),'amber badge');
await pg.screenshot({path:'test/i_coach_prof.png',fullPage:true});
await pg.fill('#pd','2026-12-17');await pg.click('[data-act=pay]');await W(400);t=await txt();ok(t.includes('Осталось занятий: 13'),'new package adds 10');
d=await dump();ok(d['private/'+pid].pays.length===2,'two packages');
const lastPay=d['private/'+pid].pays.find(p=>p.d==='2026-12-17').id;await pg.click(`[data-act=delPay][data-id="${lastPay}"]`);await W(400);t=await txt();ok(t.includes('Осталось занятий: 3'),'package removed');
d=await dump();ok(!(d['stats/att_2026-11'].ok||{})[pid]&&!(d['stats/att_2026-11'].no||{})[pid],'individual not in group stats');
await pg.click('[data-act=back]');await W();
await pg.click('[data-act=fopen]');await W(200);await pg.click('[data-act=flt][data-v=ind]');await W();t=await txt();
ok(t.includes('Инд Индов')&&!t.includes('Али Алиев')&&t.includes('20:00–21:00'),'list filter individual');
await pg.click('[data-act=fopen]');await W(200);await pg.click('[data-act=flt][data-v=all]');await W();
await pg.click('.tab:nth-child(2)');await W();t=await txt();ok(!t.includes('Инд Индов'),'not in superfights');
await cOut();
// --- индивидуальный ученик регистрируется
await signup('Инд','Индов','ind','ind@test.dev','secret1','ind');
t=await txt();ok(t.includes('Инд Индов')&&!t.includes('Али Алиев'),'pick list shows only individual');
d=await dump();ok(Object.values(d).some(x=>x.email==='ind@test.dev'&&x.prog==='ind'),'users prog ind');
await pg.click(`[data-act=a_sel][data-id="${pid}"]`);await pg.click('[data-act=a_pick]');await W(400);await pg.click('[data-act=a_out]');await W(500);
// --- групповой ученик
await signup('Али','Алиев','ali','ali@test.dev','secret1');
t=await txt();ok(t.includes('Али Алиев')&&!t.includes('Инд Индов'),'group pick list');
await pg.click('[data-act=a_sel][data-id=a]');await pg.click('[data-act=a_pick]');await W(400);await pg.click('[data-act=a_out]');await W(500);
await login('coach@test.dev','secret1');await pg.click('.tab:nth-child(4)');await W();t=await txt();
ok(t.includes('Раздел: Индивидуальные')&&t.includes('Раздел: Группа'),'link lines show program');
await pg.click('[data-act=lnk_ok]');await W(400);await pg.click('[data-act=lnk_ok]');await W(400);await cOut();
// --- индивидуальный ученик внутри
await login('ind@test.dev','secret1');t=await txt();ok(t.includes('Пакет')&&t.includes('Два пропуска подряд'),'individual guide');
await pg.clock.setSystemTime(new Date('2026-12-17T20:30:00'));await pg.click('[data-act=guide_ok]');await W();await pg.clock.fastForward(31000);await W();
ok(JSON.stringify(await tabs())==='["inbox","chat","me"]','individual tabs');
t=await txt();ok(t.includes('Осталось занятий: 3')&&!t.includes('Индивидуальные занятия')&&!t.toLowerCase().includes('схватки'),'individual profile');
await pg.screenshot({path:'test/i_student_me.png',fullPage:true});
await pg.click('.bt[data-v=inbox]');await W();await pg.click('[data-act=smark][data-v="1"]');await W(400);d=await dump();ok(d['att/'+pid+'_2026-12-17']&&d['att/'+pid+'_2026-12-17'].st==='pending','individual self mark');
await sOut();
// --- групповой ученик просит индивидуальные
await login('ali@test.dev','secret1');await pg.click('[data-act=guide_ok]');await W();
ok((await tabs()).length===4,'group tabs');
await pg.click('.tab:nth-child(3)');await W();t=await txt();ok(!t.includes('Инд Индов'),'individual not in challenge list');
await pg.click('.tab:nth-child(2)');await W();t=await txt();ok(t.toLowerCase().includes('индивидуальные занятия'),'ind card for group');
await pg.click('[data-act=ind_more]');await W();t=await txt();ok(t.includes('10 занятий за 15 000 ₺')&&t.includes('20:00–21:00'),'ind info');
await pg.screenshot({path:'test/i_group_card.png',fullPage:true});
await pg.click('[data-act=ind_ask]');await W(600);t=await txt();ok(t.includes('Хочу узнать подробнее об индивидуальных'),'ask goes to chat');
d=await dump();ok(Object.values(d).some(x=>x.pid==='a'&&x.from==='s'&&/индивидуальных/.test(x.tx||'')),'ask message saved');
await pg.click('.tab:nth-child(2)');await W();await pg.click('[data-act=ind_go]');await W(400);
d=await dump();ok(d['reqs/a']&&d['reqs/a'].st==='sent','request saved');
t=await txt();ok(t.includes('Заявка на переход отправлена'),'request status shown');
await sOut();
// --- тренер переводит
await login('coach@test.dev','secret1');t=await txt();await pg.click('.tab:nth-child(4)');await W();t=await txt();
ok(t.toLowerCase().includes('заявки на индивидуальные')&&t.includes('Али Алиев хочет перейти'),'coach sees request');
await pg.screenshot({path:'test/i_coach_inbox.png',fullPage:true});
await pg.click('[data-act=req_ok]');await W(500);d=await dump();
ok(d['people/a'].prog==='ind'&&d['private/a'].ps==='2026-12-17'&&d['reqs/a'].st==='ok','switched to individual');
await pg.click('.tab:nth-child(1)');await W();await pg.click('[data-act=open][data-id=a]');await W();t=await txt();
ok(t.toLowerCase().includes('пакет занятий')&&t.includes('Пакетов ещё не было'),'coach sees package card for switched');
await cOut();
await login('ali@test.dev','secret1');ok(JSON.stringify(await tabs())==='["inbox","chat","me"]','switched student tabs');
await pg.click('.bt[data-v=inbox]');await W();t=await txt();ok(t.includes('перевёл тебя на индивидуальные'),'student event');
await sOut();
// --- тренер возвращает в группу
await login('coach@test.dev','secret1');await pg.click('[data-act=open][data-id=a]');await W();
await pg.selectOption('[data-f=g]','v');await W(400);d=await dump();ok(d['people/a'].prog==='grp'&&d['private/a'].g==='v','back to group');
t=await txt();ok(t.toLowerCase().includes('оплата')&&!t.toLowerCase().includes('пакет занятий'),'monthly card again');
await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=lang][data-v=en]');await W(200);await pg.click('.tab:nth-child(1)');await W();await pg.click('[data-act=back]');await W();await pg.click(`[data-act=open][data-id="${pid}"]`);await W();
t=await txt();ok(t.includes('Sessions left: 3')&&t.toLowerCase().includes('session package'),'EN texts');
await pg.click('[data-act=lang][data-v=tr]');await W(200);t=await txt();ok(t.includes('Kalan ders: 3'),'TR texts');
await pg.click('[data-act=lang][data-v=ru]');await W(200);await pg.click('[data-act=share]');await W(2500);
const im=await pg.evaluate(()=>{const i=document.querySelector('#sheet img');return i?[i.naturalWidth,i.naturalHeight]:null});ok(im&&im[1]>800,'share image for individual '+JSON.stringify(im));
await pg.locator('#sheet img').screenshot({path:'test/i_share.png'}).catch(()=>{});
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
