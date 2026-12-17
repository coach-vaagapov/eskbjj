// Утренний опрос в день тренировки (с 9:00): Gi / No-Gi / Не приду, сводка у тренера во «Входящих».
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844}});const pg=await ctx.newPage();require('./compat')(pg);
await pg.clock.install({time:new Date('2026-12-17T08:30:00')});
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
await cOut();
for(const [f,l,u,e,id] of [['Али','Алиев','ali','ali@test.dev','a'],['Бек','Беков','bek','bek@test.dev','b']]){await signup(f,l,u,e);await pg.click(`[data-act=a_sel][data-id=${id}]`);await pg.click('[data-act=a_pick]');await W(400);await pg.click('[data-act=a_out]');await W(500)}
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();await pg.click('[data-act=lnk_ok]');await W(400);await pg.click('[data-act=lnk_ok]');await W(500);
let t=await txt();ok(t.toLowerCase().includes('сегодня на тренировке')&&t.includes('Ученики увидят вопрос в 9:00'),'coach: summary before 9');
await cOut();
// 8:30 — опроса ещё нет
await login('ali@test.dev');await pg.click('[data-act=guide_ok]');await W();t=await txt();ok(!t.includes('Будешь сегодня в зале'),'no poll before 9:00');
// 10:00 — опрос появился сам
await pg.clock.fastForward('01:31:00');await W(800);await pg.click('.bt[data-v=me]');await W();t=await txt();
ok(t.toLowerCase().includes('сегодня тренировка в 18:30')&&t.includes('Будешь сегодня в зале'),'poll appears at 9:00 by itself');
ok(/1\s*События/.test(t),'events badge while unanswered');
await pg.screenshot({path:'test/p_poll.png',fullPage:true});
await pg.click('.poll [data-act=poll][data-v=gi]');await W(500);
let d=await dump();ok(d['plan/a_2026-12-17']&&d['plan/a_2026-12-17'].a==='gi','answer saved');
t=await txt();ok(t.includes('Ответ сохранён')&&!/1\s*События/.test(t),'saved, badge gone');
await sOut();
await login('bek@test.dev');await pg.click('[data-act=guide_ok]');await W();await pg.click('.tab:nth-child(5)');await W();t=await txt();
ok(t.includes('Тренер спрашивает'),'poll in events');await pg.click('.li [data-act=poll][data-v=nogi]');await W(500);
d=await dump();ok(d['plan/b_2026-12-17'].a==='nogi','answer from events');await sOut();
// тренер видит сводку
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();t=await txt();
const sum=await pg.evaluate(()=>[...document.querySelectorAll('.card')].find(c=>/сегодня на тренировке/i.test(c.innerText)).innerText.replace(/\u00a0/g,' '));
ok(/Gi\s*1\s*Али Алиев/.test(sum)&&/No-Gi\s*1\s*Бек Беков/.test(sum)&&/Не ответили\s*0/.test(sum),'coach summary '+sum.replace(/\n/g,' | '));
await pg.screenshot({path:'test/p_coach.png',fullPage:true});
await cOut();
await login('ali@test.dev');await pg.click('.bt[data-v=me]');await W();await pg.click('.poll [data-act=poll][data-v=no]');await W(500);await sOut();
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();
const sum2=await pg.evaluate(()=>[...document.querySelectorAll('.card')].find(c=>/сегодня на тренировке/i.test(c.innerText)).innerText.replace(/\u00a0/g,' '));
ok(/Gi\s*0/.test(sum2)&&/Не придут\s*1\s*Али Алиев/.test(sum2),'changed answer updates summary');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
