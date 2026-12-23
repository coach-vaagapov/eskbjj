// Галочка у привязанных аккаунтов, анкета «Меня нет в списке», правила рейтинга за «?».
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844}});const pg=await ctx.newPage();require('./compat')(pg);
await pg.clock.install({time:new Date('2026-12-17T16:00:00')});
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};const W=ms=>pg.waitForTimeout(ms||400);
const txt=()=>pg.evaluate(()=>document.body.innerText.replace(/\u00a0/g,' '));const dump=()=>pg.evaluate(()=>__mock.dump().docs);
const signup=async(f,l,u,e,prog)=>{await pg.click('[data-act=a_view][data-v=signup]');await pg.fill('#a_f',f);await pg.fill('#a_l',l);await pg.fill('#a_u',u);await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');if(prog)await pg.check(`input[name=a_prog][value=${prog}]`);await pg.click('[data-act=a_signup]');await W(600)};
const login=async e=>{await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.click('[data-act=a_login]');await W(700)};
const cOut=async()=>{await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=a_out]');await W(500)};
const sOut=async()=>{await pg.click('[data-act=set_open]');await W();await pg.click('[data-act=a_out]');await W(500)};
const ticks=()=>pg.evaluate(()=>document.querySelectorAll('#view svg.vt').length);
await pg.goto('http://localhost:8766/index.html');await pg.evaluate(()=>{localStorage.clear();localStorage.setItem('bjjlang','ru')});await pg.reload();await W();
await signup('K','V','k','coach@test.dev');await pg.evaluate(()=>__mock.verify('coach@test.dev'));await pg.click('[data-act=a_vdone]');await W(700);
await pg.click('.tab:nth-child(3)');await W();
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act=imp]')]);await fc.setFiles('test/imp.json');await W(1000);
await pg.click('.tab:nth-child(1)');await W();ok(await ticks()===0,'no ticks before accounts');
await cOut();
// --- регистрация: без цен
let t=await txt();
await pg.click('[data-act=a_view][data-v=signup]');await W();t=await txt();ok(!t.includes('₺')&&!/оплата/i.test(t)&&t.includes('18:30–20:00')&&t.includes('20:00–21:00'),'signup has no prices');
await pg.click('[data-act=a_view][data-v=login]');await W();
// --- Али выбирает свой профиль
await signup('Али','Алиев','ali','ali@test.dev');await pg.click('[data-act=a_sel][data-id=a]');await pg.click('[data-act=a_pick]');await W(400);await pg.click('[data-act=a_out]');await W(500);
// --- новичок: его нет в списке
await signup('Новый','Новиков','novy','new@test.dev');
t=await txt();ok(t.includes('Меня нет в списке'),'join button on pick screen');
await pg.click('[data-act=a_join]');await W();t=await txt();
ok(t.includes('Запись на тренировки')&&!t.includes('₺')&&!t.includes('Вайнахи')&&!t.includes('Остальные')&&!t.includes('Элита'),'join form: no prices, no group names');
ok((await pg.inputValue('#j_f'))==='Новый'&&(await pg.inputValue('#j_l'))==='Новиков','join form prefilled');
await pg.screenshot({path:'test/j_form.png',fullPage:true});
await pg.fill('#j_w','');await pg.fill('#j_a','19');await pg.click('[data-act=a_jsend]');await W(300);ok((await dump())['users/'+(await pg.evaluate(()=>Object.values(__mock.dump().users).find(u=>u.email==='new@test.dev').uid))].st==='new','empty weight not sent');
await pg.fill('#j_w','500');await pg.click('[data-act=a_jsend]');await W(300);t=await txt();ok((await pg.inputValue('#j_w'))==='500','form kept after bad weight');
await pg.fill('#j_w','74.5');await pg.selectOption('#j_b','Синий');await pg.check('input[name=j_prog][value=grp]');await pg.click('[data-act=a_jsend]');await W(600);
let d=await dump();const nu=Object.entries(d).find(([k,v])=>k.startsWith('users/')&&v.email==='new@test.dev');
ok(nu&&nu[1].st==='join'&&nu[1].w===74.5&&nu[1].age===19&&nu[1].belt==='Синий'&&nu[1].prog==='grp'&&nu[1].pid==='','join saved '+JSON.stringify(nu&&nu[1]));
t=await txt();ok(t.includes('Анкета отправлена')&&t.includes('Новый Новиков'),'join wait screen');
await pg.screenshot({path:'test/j_wait.png',fullPage:true});
await pg.click('[data-act=a_join]');await W();ok((await pg.inputValue('#j_w'))==='74.5'&&(await pg.inputValue('#j_a'))==='19','edit form keeps values');
await pg.click('[data-act=a_repick]');await W();await pg.click('[data-act=a_out]');await W(500);
// --- индивидуальная анкета
await signup('Инди','Видов','indi','indi@test.dev','ind');await pg.click('[data-act=a_join]');await W();
ok(await pg.isChecked('input[name=j_prog][value=ind]'),'join form remembers individual choice');
await pg.fill('#j_w','82');await pg.fill('#j_a','27');await pg.click('[data-act=a_jsend]');await W(600);await pg.click('[data-act=a_out]');await W(500);
// --- тренер
await login('coach@test.dev');t=await txt();ok(/3\s*Входящие/.test(t),'coach badge counts forms + link');
await pg.click('.tab:nth-child(4)');await W();t=await txt();
ok(t.includes('Новый Новиков')&&t.includes('74.5 кг · 19 лет · пояс: Синий · Группа')&&t.includes('82 кг · 27 лет')&&t.includes('Индивидуальные'),'coach sees forms');
await pg.screenshot({path:'test/j_inbox.png',fullPage:true});
await pg.click(`[data-act=join_ok][data-id="${nu[0].slice(6)}"]`);await W(400);d=await dump();ok(d[nu[0]].st==='join','group must be chosen first');
await pg.selectOption(`#jg_${nu[0].slice(6)}`,'v');await pg.click(`[data-act=join_ok][data-id="${nu[0].slice(6)}"]`);await W(600);
d=await dump();const np=Object.entries(d).find(([k,v])=>k.startsWith('people/')&&v.name==='Новый Новиков');
ok(np&&np[1].uid===nu[0].slice(6)&&np[1].belt==='Синий'&&np[1].w===74.5&&np[1].un==='novy','people created '+JSON.stringify(np&&np[1]));
const npid=np[0].slice(7);ok(d['private/'+npid].g==='v'&&d['private/'+npid].age===19,'private group + age');
ok(d[nu[0]].st==='ok'&&d[nu[0]].pid===npid,'account linked');ok(d['roster/main'].list.some(x=>x.id===npid),'in roster');
const iu=Object.entries(d).find(([k,v])=>k.startsWith('users/')&&v.email==='indi@test.dev');
await pg.click(`[data-act=join_ok][data-id="${iu[0].slice(6)}"]`);await W(600);d=await dump();
const ip=Object.entries(d).find(([k,v])=>k.startsWith('people/')&&v.name==='Инди Видов');ok(ip&&ip[1].prog==='ind'&&d['private/'+ip[0].slice(7)].ps==='2026-12-17','individual created');
await pg.click('[data-act=lnk_ok]');await W(500);
await pg.click('.tab:nth-child(1)');await W();
const lt=await pg.evaluate(()=>document.querySelectorAll('#view .si svg.vt').length);ok(lt===3,'ticks in list rows: '+lt);
await pg.click(`[data-act=open][data-id="${npid}"]`);await W();t=await txt();ok(t.includes('Аккаунт подтверждён')&&t.includes('19 лет'),'profile shows verified + age');
await pg.fill('[data-f=age]','20');await pg.press('[data-f=age]','Tab');await W(400);d=await dump();ok(d['private/'+npid].age===20,'coach edits age');
await pg.fill('[data-f=w]','76');await W(1300);d=await dump();ok(d['people/'+npid].w===76,'coach weight saved while typing');
await pg.fill('.nm[data-f=name]','');await W(1300);d=await dump();ok(d['people/'+npid].name==='Новый Новиков','empty name not saved');await pg.fill('.nm[data-f=name]','Новый Новиков');await W(1300);
await pg.click('[data-act=back]');await W();
// рейтинг схваток: правила за «?»
await pg.click('.tab:nth-child(2)');await W();t=await txt();ok(!t.includes('Победа: болевой 5'),'fight rules hidden');
ok(await pg.evaluate(()=>[...document.querySelectorAll('#view svg.vt')].length>=1),'coach tick in fight rank');
await pg.click('[data-act=rkq]');await W();t=await txt();ok(t.includes('Победа: болевой 5')&&t.includes('5 + 1 + 3 = 9'),'rules after ?');
await pg.screenshot({path:'test/j_rank.png',fullPage:true});
await pg.click('[data-act=rkq]');await W();
await cOut();
// --- новичок входит
await login('new@test.dev');t=await txt();ok(t.includes('Как пользоваться приложением'),'new student enters app');
await pg.click('[data-act=guide_ok]');await W();t=await txt();ok(!t.includes('Победа: болевой 5'),'student rank: rules hidden');
await pg.click('.tab:nth-child(3)');await W();t=await txt();ok(!t.includes('5 + 1 + 3 = 9'),'duel help hidden');
await pg.click('[data-act=rkq]');await W();t=await txt();ok(t.includes('5 + 1 + 3 = 9'),'duel help after ?');
ok(await pg.evaluate(()=>document.querySelectorAll('#view svg.vt').length)>=2,'ticks in challenge list');
await pg.click('.tab:nth-child(2)');await W();t=await txt();ok(await pg.evaluate(()=>!!document.querySelector('#view .big svg.vt')),'own profile tick');
await pg.screenshot({path:'test/j_me.png',fullPage:true});
await pg.click('[data-act=lang][data-v=en]');await W(200);await pg.click('.tab:nth-child(1)');await W();await pg.click('[data-act=rkq]');await W();t=await txt();ok(t.toLowerCase().includes('how challenges and points work'),'EN');
await pg.click('[data-act=lang][data-v=tr]');await W(200);t=await txt();ok(t.toLocaleLowerCase('tr').includes('meydan okuma ve puanlar nasıl işler'),'TR');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
