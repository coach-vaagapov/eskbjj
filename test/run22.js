// Отметка «был / не был» — только в день тренировки с 20:00.
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844}});const pg=await ctx.newPage();require('./compat')(pg);
await pg.clock.install({time:new Date('2026-12-17T19:59:00')}); // четверг, тренировочный день
pg.on('pageerror',e=>errs.push(e.message));
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};const W=ms=>pg.waitForTimeout(ms||400);
const vtxt=()=>pg.evaluate(()=>document.getElementById('view').innerText.replace(/\u00a0/g,' '));
const signup=async(f,l,u,e)=>{await pg.click('[data-act=a_view][data-v=signup]');await pg.fill('#a_f',f);await pg.fill('#a_l',l);await pg.fill('#a_u',u);await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.click('[data-act=a_signup]');await W(600)};
const login=async e=>{await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.click('[data-act=a_login]');await W(800)};
await pg.goto('http://localhost:8766/index.html');await pg.evaluate(()=>{localStorage.clear();localStorage.setItem('bjjlang','ru')});await pg.reload();await W();
await signup('K','V','k','coach@test.dev');await pg.evaluate(()=>__mock.verify('coach@test.dev'));await pg.click('[data-act=a_vdone]');await W(700);
await pg.click('.bt[data-v=coach]');await W();
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act=imp]')]);await fc.setFiles('test/imp.json');await W(1000);
await pg.click('[data-act=a_out]');await W(500);
await signup('Али','Алиев','ali','ali@test.dev');await pg.click('[data-act=a_sel][data-id=a]');await pg.click('[data-act=a_pick]');await W(400);await pg.click('[data-act=a_out]');await W(500);
await login('coach@test.dev');await pg.click('.bt[data-v=inbox]');await W();await pg.click('[data-act=lnk_ok]');await W(400);await pg.click('.bt[data-v=coach]');await W();await pg.click('[data-act=a_out]');await W(500);
await login('ali@test.dev');await pg.click('[data-act=guide_ok]');await W();await pg.click('.bt[data-v=me]');await W();
let t=await vtxt();ok(t.includes('Отметиться «был» или «не был» можно сегодня с 20:00.')&&!(await pg.$('[data-act=smark]')),'19:59: no mark buttons, explains 20:00');
await pg.clock.fastForward(61000);await W(600);
t=await vtxt();ok(!!(await pg.$('[data-act=smark]'))&&t.includes('Я был на тренировке'),'20:00: buttons appear by themselves');
await pg.click('[data-act=smark][data-v="1"]');await W(500);
const d=await pg.evaluate(()=>__mock.dump().docs['att/a_2026-12-17']);ok(d&&d.st==='pending'&&d.s===1,'mark saved after 20:00');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
