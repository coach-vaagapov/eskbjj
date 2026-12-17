// Серия «победы-поражения-ничьи», ничья в схватке, вызов только тем, кто в приложении, удаление чата тренером.
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844}});const pg=await ctx.newPage();require('./compat')(pg);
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
let t=await txt();ok(t.includes('0-0-0')&&t.toLowerCase().includes('победы-поражения-ничьи'),'coach card shows record 0-0-0');
// серия у ученика a (победа над b)
await pg.click('.tab:nth-child(1)');await W();await pg.click('[data-act=open][data-id=a]');await W();
t=await txt();ok(t.includes('1-0-0')&&t.includes('Серия 1-0-0'),'profile a: 1-0-0');
await pg.click('[data-act=back]');await W();await pg.click('[data-act=open][data-id=b]');await W();ok((await txt()).includes('0-1-0'),'profile b: 0-1-0');
await pg.click('[data-act=back]');await W();
// ничья в схватке b — c
await pg.click('.tab:nth-child(2)');await W();
await pg.evaluate(()=>{});
await pg.evaluate(()=>{document.querySelector('[data-act=fgen]')&&document.querySelector('[data-act=fgen]').click()});await W(500);
const pairs=await pg.evaluate(()=>[...document.querySelectorAll('[data-act=bout]')].map(x=>x.dataset.k));ok(pairs.length>0,'pairs made '+JSON.stringify(pairs));
const k=pairs.find(x=>!x.includes('coach'))||pairs[0];await pg.click(`[data-act=bout][data-k="${k}"]`);await W();
await pg.click('[data-act=bdraw]');await W(400);
let d=await dump();let res=Object.values(d).filter(x=>x&&x.k===k);ok(res.length===1&&res[0].m==='draw'&&res[0].w==='','draw saved '+JSON.stringify(res[0]));
t=await txt();ok(t.includes('Ничья: каждому +2 очка'),'draw line');
await pg.screenshot({path:'test/r_draw.png',fullPage:true});
// ничья → победитель: нужен способ
const [x1,x2]=k.split('|');await pg.click(`[data-act=win][data-id="${x1}"]`);await W(300);d=await dump();ok(!Object.values(d).some(x=>x&&x.k===k&&x.m==='draw'),'draw removed when winner picked');
t=await txt();ok(t.includes('выбери, как он победил'),'method needed');
await pg.click('[data-act=how][data-v=pts]');await W(300);await pg.click('[data-act=bdraw]');await W(300);d=await dump();res=Object.values(d).filter(x=>x&&x.k===k);ok(res.length===1&&res[0].m==='draw','win → draw');
await pg.click('[data-act=bdraw]');await W(300);d=await dump();ok(!Object.values(d).some(x=>x&&x.k===k&&x.id&&x.a),'draw undone');
await pg.click('[data-act=bdraw]');await W(300);
await pg.click('[data-act=bback]');await W();t=await txt();ok(t.includes('Ничья · каждому +2'),'pair shows draw');
await pg.click('[data-act=rkq]');await W();t=await txt();ok(t.includes('Ничья: каждому 2 очка.'),'rule about draw');await pg.click('[data-act=rkq]');await W();
const rk=await pg.evaluate(()=>[...document.querySelectorAll('.card')].find(c=>/рейтинг схваток/i.test(c.innerText)).innerText.replace(/\u00a0/g,' '));
ok(/0-0-1/.test(rk)||/0-1-1/.test(rk)||/1-0-1/.test(rk),'rank shows draws '+rk.slice(0,300).replace(/\n/g,' | '));
await pg.screenshot({path:'test/r_rank.png',fullPage:true});
await cOut();
// ученик a: вызов только тем, кто в приложении
await signup('Али','Алиев','ali','ali@test.dev');await pg.click('[data-act=a_sel][data-id=a]');await pg.click('[data-act=a_pick]');await W(400);await pg.click('[data-act=a_out]');await W(500);
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();await pg.click('[data-act=lnk_ok]');await W(500);await cOut();
await login('ali@test.dev');await pg.click('[data-act=guide_ok]');await W();
await pg.click('.tab:nth-child(2)');await W();t=await txt();ok(/1-0-0/.test(t)&&t.toLowerCase().includes('победы-поражения-ничьи'),'student own profile record');
await pg.click('.tab:nth-child(1)');await W();
await pg.click('.tab:nth-child(3)');await W();t=await txt();
ok(!t.includes('нет в приложении')&&t.includes('уже в своём аккаунте')&&t.includes('Вызвать можно любого'),'anyone callable + tick legend');
const callable=await pg.evaluate(()=>[...document.querySelectorAll('[data-act=c_new]')].map(b=>b.dataset.id));ok(callable.length===3&&['b','c','coach'].every(x=>callable.includes(x)),'all callable '+JSON.stringify(callable));
await pg.screenshot({path:'test/r_duel.png',fullPage:true});
// сообщения тренеру
await pg.click('.tab:nth-child(4)');await W();ok(!(await pg.$('[data-act=chat_del]')),'student has no delete');
await pg.fill('#msg','Первое');await pg.click('[data-act=send]');await W(300);await pg.fill('#msg','Второе');await pg.click('[data-act=send]');await W(400);
await pg.evaluate(()=>{const p=window.__mock;});
d=await dump();ok(Object.values(d).filter(x=>x&&x.tx).length===2,'two messages');
await sOut();
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();await pg.click('[data-act=chat_open][data-id=a]');await W();
await pg.click('[data-act=chat_del]');await W(300);t=await txt();ok(t.includes('Точно удалить всю переписку'),'first tap asks');
d=await dump();ok(Object.values(d).filter(x=>x&&x.tx).length===2,'nothing deleted after first tap');
await pg.screenshot({path:'test/r_chatdel.png',fullPage:true});
await pg.click('[data-act=chat_del]');await W(800);d=await dump();
ok(Object.values(d).filter(x=>x&&x.tx).length===0&&!d['chat/a'],'chat deleted');
t=await txt();ok(t.includes('Чат удалён')&&t.includes('Входящие'),'back to inbox with toast');
await cOut();await login('ali@test.dev');await pg.click('.tab:nth-child(4)');await W();t=await txt();ok(t.includes('Напиши первым')||!t.includes('Первое'),'student chat empty');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
