// Оплата: за 3 дня до конца абонемента красное напоминание, «Я оплатил» → тренер подтверждает → напоминание пропадает.
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844}});const pg=await ctx.newPage();require('./compat')(pg);
await pg.clock.install({time:new Date('2026-12-17T08:00:00')});
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};const W=ms=>pg.waitForTimeout(ms||400);
const txt=()=>pg.evaluate(()=>document.body.innerText.replace(/\u00a0/g,' '));const dump=()=>pg.evaluate(()=>__mock.dump().docs);
const signup=async(f,l,u,e)=>{await pg.click('[data-act=a_view][data-v=signup]');await pg.fill('#a_f',f);await pg.fill('#a_l',l);await pg.fill('#a_u',u);await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.click('[data-act=a_signup]');await W(600)};
const login=async e=>{await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.click('[data-act=a_login]');await W(700)};
const cOut=async()=>{await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=a_out]');await W(500)};
const sOut=async()=>{await pg.click('[data-act=set_open]');await W();await pg.click('[data-act=a_out]');await W(500)};
await pg.goto('http://localhost:8766/index.html');await pg.evaluate(()=>{localStorage.clear();localStorage.setItem('bjjlang','ru')});await pg.reload();await W();
await signup('K','V','k','coach@test.dev');await pg.evaluate(()=>__mock.verify('coach@test.dev'));await pg.click('[data-act=a_vdone]');await W(700);
await pg.click('.tab:nth-child(3)');await W();
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act=imp]')]);await fc.setFiles('test/imp.json');await W(1000);
await pg.evaluate(()=>{__mock.setDoc('private/a',{g:'v',pays:[{id:'pa',d:'2026-11-19',a:2000}]});__mock.setDoc('private/b',{g:'o',pays:[{id:'pb',d:'2026-11-10',a:3500}]})});await W(400);
await cOut();
for(const [f,l,u,e,id] of [['Али','Алиев','ali','ali@test.dev','a'],['Бек','Беков','bek','bek@test.dev','b'],['Вахид','Вахидов','vah','vah@test.dev','c']]){await signup(f,l,u,e);await pg.click(`[data-act=a_sel][data-id=${id}]`);await pg.click('[data-act=a_pick]');await W(400);await pg.click('[data-act=a_out]');await W(500)}
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();for(let i=0;i<3;i++){await pg.click('[data-act=lnk_ok]');await W(400)}await cOut();
// Али: до конца 2 дня
await login('ali@test.dev');await pg.click('[data-act=guide_ok]');await W();let t=await txt();
ok(t.includes('Абонемент заканчивается через 2 дня (19.12.26). Нужно оплатить.'),'red card 2 days before');
ok(/1\s*События/.test(t),'red badge');
await pg.screenshot({path:'test/pay_due.png',fullPage:true});
await pg.click('.tab:nth-child(5)');await W(2200);await pg.click('.tab:nth-child(2)');await W();t=await txt();ok(/1\s*События/.test(t),'badge stays after viewing events');
await pg.click('.card.due [data-act=pay_claim]');await W(500);let d=await dump();ok(d['payreq/a']&&d['payreq/a'].st==='sent','claim saved');
t=await txt();ok(t.includes('Ждёт подтверждения тренера')&&/1\s*События/.test(t),'pending, badge still red');
await sOut();
// Бек: просрочено на 7 дней, отметит оплату, тренер отклонит
await login('bek@test.dev');await pg.click('[data-act=guide_ok]');await W();t=await txt();ok(t.includes('Абонемент закончился 7 дней назад'),'overdue text');
await pg.click('.tab:nth-child(5)');await W();await pg.click('.li.due [data-act=pay_claim]');await W(500);await sOut();
// Вахид (Элита) — без напоминания
await login('vah@test.dev');await pg.click('[data-act=guide_ok]');await W();t=await txt();ok(!t.includes('Нужно оплатить'),'elite: no reminder');await sOut();
// тренер
await login('coach@test.dev');t=await txt();ok(/Входящие\s*2/.test(t),'coach badge for 2 payment notes');
await pg.click('.tab:nth-child(4)');await W();t=await txt();
ok(t.toLowerCase().includes('оплаты на подтверждение')&&t.includes('Али Алиев отметил, что оплатил: абонемент Вайнахи, 2 000 ₺'),'coach sees payment note');
await pg.screenshot({path:'test/pay_coach.png',fullPage:true});
await pg.click('[data-act=pay_ok][data-id=a]');await W(500);d=await dump();
ok(d['private/a'].pays.some(p=>p.d==='2026-12-19'&&p.a===2000)&&d['payreq/a'].st==='ok','payment recorded from end of period');
await pg.click('[data-act=pay_no][data-id=b]');await W(500);d=await dump();ok(d['payreq/b'].st==='rejected'&&d['private/b'].pays.length===1,'rejected, nothing recorded');
await cOut();
await login('ali@test.dev');t=await txt();ok(!t.includes('Нужно оплатить'),'red card gone after confirm');
await pg.click('.tab:nth-child(5)');await W();t=await txt();ok(t.includes('Тренер подтвердил оплату'),'confirm event');await W(2000);await pg.click('.tab:nth-child(2)');await W();t=await txt();ok(!/События\s*\d/.test(t),'no badge');
await sOut();
await login('bek@test.dev');t=await txt();ok(t.includes('Тренер не подтвердил оплату')&&!!(await pg.$('.card.due [data-act=pay_claim]')),'rejected: note + button again');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
