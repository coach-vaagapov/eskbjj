// Тренер сразу видит вызовы между учениками, ещё до ответа соперника.
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844}});const pg=await ctx.newPage();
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
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();await pg.click('[data-act=lnk_ok]');await W(400);await pg.click('[data-act=lnk_ok]');await W(500);await cOut();
// Али вызывает Бека
await login('ali@test.dev');await pg.click('[data-act=guide_ok]');await W();await pg.click('.tab:nth-child(3)');await W();
await pg.click('[data-act=c_new][data-id=b]');await W(500);await sOut();
// тренер видит вызов сразу
await login('coach@test.dev');let t=await txt();ok(/Входящие\s*1/.test(t),'coach badge for new challenge');
await pg.click('.tab:nth-child(4)');await W();t=await txt();
ok(t.toLowerCase().includes('вызовы между учениками')&&t.includes('Али Алиев вызвал Бек Беков')&&t.includes('ждёт ответа: Бек Беков'),'coach sees pending challenge');
await pg.screenshot({path:'test/w_inbox.png',fullPage:true});
await W(2000);t=await txt();ok(!/Входящие\s*\d/.test(t)&&t.includes('Али Алиев вызвал Бек Беков'),'badge cleared after viewing, item stays');
await pg.click('.tab:nth-child(2)');await W();t=await txt();ok(t.includes('Али Алиев вызвал Бек Беков'),'fights page shows pending');
await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=a_out]');await W(500);
// Бек принимает — вызов уходит тренеру на подтверждение
await login('bek@test.dev');await pg.click('[data-act=guide_ok]');await W();await pg.click('.tab:nth-child(3)');await W();
await pg.click('[data-act=c_resp][data-v=accepted]');await W(500);await sOut();
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();t=await txt();
ok(!t.includes('ждёт ответа: Бек Беков')&&t.includes('Подтвердить'),'after accept: moves to confirm list');
// второй вызов: тренер отменяет до ответа
await pg.click('[data-act=ch_set][data-v=approved]');await W(400);await cOut();
await login('bek@test.dev');await pg.click('.tab:nth-child(3)');await W();
const can=await pg.evaluate(()=>[...document.querySelectorAll('[data-act=c_new]')].map(b=>b.dataset.id));
await sOut();
let d=await dump();const id2='zz'+Date.now();await pg.evaluate(id=>__mock.setDoc('challenges/'+id,{from:'b',to:'a',st:'sent',d:'2026-12-17',at:Date.now()}),id2);
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();
await pg.click(`[data-act=ch_set][data-id="${id2}"][data-v=rejected]`);await W(400);d=await dump();ok(d['challenges/'+id2].st==='rejected','coach cancels pending challenge');
t=await txt();ok(!t.includes('Бек Беков вызвал Али Алиев'),'cancelled disappears');
// вызов тому, кого ещё нет в приложении: дождётся его входа
await cOut();await login('ali@test.dev');await pg.click('.tab:nth-child(3)');await W();
ok(!!(await pg.$('[data-act=c_new][data-id=c]')),'can challenge student without account');
await pg.click('[data-act=c_new][data-id=c]');await W(500);await sOut();
await login('coach@test.dev');t=await txt();ok(/Входящие\s*1/.test(t),'coach notified at once');
await pg.click('.tab:nth-child(4)');await W();t=await txt();ok(t.includes('Али Алиев вызвал Вахид Вахидов'),'coach sees challenge to student without account');await cOut();
await signup('Вахид','Вахидов','vah','vah@test.dev');await pg.click('[data-act=a_sel][data-id=c]');await pg.click('[data-act=a_pick]');await W(400);await pg.click('[data-act=a_out]');await W(500);
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();await pg.click('[data-act=lnk_ok]');await W(500);await cOut();
await login('vah@test.dev');t=await txt();ok(/События\s*1/.test(t),'new student has event badge');
await pg.click('[data-act=guide_ok]');await W();await pg.click('.tab:nth-child(3)');await W();t=await txt();
ok(t.includes('Али Алиев')&&!!(await pg.$('[data-act=c_resp][data-v=accepted]')),'challenge waits for him after sign-in');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
