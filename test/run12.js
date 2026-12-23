// Отказ от договорённой схватки: причина обязательна; после согласия соперника −2, после подтверждения тренером −3; сопернику +1.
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
const rankTxt=()=>pg.evaluate(()=>{const c=[...document.querySelectorAll('.card')].find(c=>/рейтинг схваток/i.test(c.innerText));return c?c.innerText.replace(/\u00a0/g,' ').replace(/\n/g,' | '):''});
const chal=async()=>Object.entries(await dump()).filter(([k])=>k.startsWith('challenges/')).map(([k,v])=>Object.assign({id:k.slice(11)},v));
await pg.goto('http://localhost:8766/index.html');await pg.evaluate(()=>{localStorage.clear();localStorage.setItem('bjjlang','ru')});await pg.reload();await W();
await signup('K','V','k','coach@test.dev');await pg.evaluate(()=>__mock.verify('coach@test.dev'));await pg.click('[data-act=a_vdone]');await W(700);
await pg.click('.tab:nth-child(3)');await W();
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act=imp]')]);await fc.setFiles('test/imp.json');await W(1000);
await cOut();
for(const [f,l,u,e,id] of [['Али','Алиев','ali','ali@test.dev','a'],['Бек','Беков','bek','bek@test.dev','b']]){await signup(f,l,u,e);await pg.click(`[data-act=a_sel][data-id=${id}]`);await pg.click('[data-act=a_pick]');await W(400);await pg.click('[data-act=a_out]');await W(500)}
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();await pg.click('[data-act=lnk_ok]');await W(400);await pg.click('[data-act=lnk_ok]');await W(500);await cOut();
// 1) бесплатная отмена до принятия
await login('ali@test.dev');await pg.click('[data-act=guide_ok]');await W();await pg.click('.tab:nth-child(3)');await W();
await pg.click('[data-act=c_new][data-id=b]');await W(200);await pg.click('[data-act=c_fmt][data-v=gi]');await W(150);await pg.click('[data-act=c_send]');await W(400);await pg.click('[data-act=c_cancel]');await W(400);
let C=await chal();ok(C.length===1&&C[0].st==='cancelled','free cancel before accept');
// 2) Али вызывает, Бек принимает и отказывается
await pg.click('[data-act=c_new][data-id=b]');await W(200);await pg.click('[data-act=c_fmt][data-v=gi]');await W(150);await pg.click('[data-act=c_send]');await W(400);await sOut();
await login('bek@test.dev');await pg.click('[data-act=guide_ok]');await W();await pg.click('.tab:nth-child(3)');await W();
await pg.click('[data-act=c_resp][data-v=accepted]');await W(500);let t=await txt();
ok(t.toLowerCase().includes('мои схватки')&&t.includes('Али Алиев — Бек Беков')&&!!(await pg.$('[data-act=wd_open]')),'agreed fight with withdraw button');
await pg.click('[data-act=wd_open]');await W();t=await txt();ok(t.includes('Соперник уже согласился, тренер ещё не подтвердил.')&&t.includes('потеряешь 2 очка')&&t.includes('+1 за готовность')&&t.includes('(обязательно)'),'warning shown (−2 before coach)');
await pg.screenshot({path:'test/wd_form.png',fullPage:true});
await pg.click('[data-act=c_wd]');await W(500);C=await chal();t=await txt();ok(!C.some(c=>c.st==='withdrawn')&&t.includes('Напиши причину отказа.'),'empty reason blocked');
await pg.fill('#wd_r','   ');await pg.click('[data-act=c_wd]');await W(500);C=await chal();ok(!C.some(c=>c.st==='withdrawn'),'spaces-only reason blocked');
await pg.fill('#wd_r','травма колена');await pg.click('[data-act=c_wd]');await W(600);
C=await chal();const w=C.find(c=>c.st==='withdrawn');ok(w&&w.by==='b'&&w.why==='травма колена'&&w.wst==='accepted','withdrawn with reason, wst=accepted');
t=await txt();ok(t.includes('Схватка отменена: −2 очка'),'toast −2');
await pg.click('.tab:nth-child(1)');await W();let r=await rankTxt();
ok(/Али Алиев \| 2-0-0 [^|]*\| болевым 1 · за готовность \+1 \|( [^|]*\|)? 7 очк/.test(r)&&/Бек Беков \| 0-2-0 [^|]*\| отказов 1 \(−2\) \|( [^|]*\|)? −1 очк/.test(r),'rank: Ali 6+1=7, Bek 1−2=−1 :: '+r);
await pg.click('.tab:nth-child(2)');await W();t=await txt();ok(t.includes('отказ от схватки с Али Алиев')&&t.includes('−2')&&t.includes('Поражение · отказ')&&t.includes('0-2-0'),'Bek profile shows withdrawal −2 as loss, record 0-2-0');
await pg.click('.tab:nth-child(5)');await W();t=await txt();ok(t.includes('Ты отказался от схватки с Али Алиев: −2'),'Bek event −2');
await sOut();
await login('ali@test.dev');await pg.click('.tab:nth-child(5)');await W();t=await txt();ok(t.includes('Бек Беков отказался от схватки с тобой. Причина: травма колена. Тебе +1'),'Ali event');await sOut();
// 3) тренер видит отказ
await login('coach@test.dev');t=await txt();ok(/1\s*Входящие/.test(t),'coach badge');
await pg.click('.tab:nth-child(4)');await W();t=await txt();ok(t.toLowerCase().includes('отказы от схваток')&&t.includes('Бек Беков отказался от схватки с Али Алиев')&&t.includes('Причина: травма колена')&&t.includes('ему −2, сопернику +1'),'coach sees withdrawal −2');
await pg.screenshot({path:'test/wd_coach.png',fullPage:true});
// 4) отказ после подтверждения тренером — отказывается вызвавший
await cOut();await login('ali@test.dev');await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=c_new][data-id=b]');await W(200);await pg.click('[data-act=c_fmt][data-v=gi]');await W(150);await pg.click('[data-act=c_send]');await W(400);await sOut();
await login('bek@test.dev');await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=c_resp][data-v=accepted]');await W(400);await sOut();
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();await pg.click('[data-act=ch_set][data-v=approved]');await W(400);await cOut();
await login('ali@test.dev');await pg.click('.tab:nth-child(3)');await W();t=await txt();ok(t.includes('подтверждена тренером'),'approved shown');
await pg.click('[data-act=wd_open]');await W();t=await txt();ok(t.includes('Схватку подтвердили и соперник, и тренер.')&&t.includes('потеряешь 3 очка'),'warning shown (−3 after coach)');
await pg.click('[data-act=c_wd]');await W(500);C=await chal();ok(C.filter(c=>c.st==='withdrawn').length===1,'approved: empty reason blocked');
await pg.fill('#wd_r','семейные обстоятельства');await pg.click('[data-act=c_wd]');await W(600);C=await chal();ok(C.filter(c=>c.st==='withdrawn').length===2&&C.some(c=>c.st==='withdrawn'&&c.by==='a'&&c.why==='семейные обстоятельства'&&c.wst==='approved'),'withdraw after approval with reason, wst=approved');
t=await txt();ok(t.includes('Схватка отменена: −3 очка'),'toast −3');
await pg.click('.tab:nth-child(1)');await W();r=await rankTxt();ok(/Али Алиев \| 2-1-0 [^|]*\| болевым 1 · отказов 1 \(−3\) · за готовность \+1 \|( [^|]*\|)? 4 очк/.test(r)&&/Бек Беков \| 1-2-0 [^|]*\| отказов 1 \(−2\) · за готовность \+1 \|( [^|]*\|)? 0 очк/.test(r),'after 2nd: Ali 7−3=4, Bek −1+1=0 :: '+r);
await pg.click('[data-act=rkq]');await W();t=await txt();ok(t.includes('Отказ от схватки после согласия соперника: −2 очка. Если схватку уже подтвердил и тренер: −3. Причина обязательна.'),'rule text');
await sOut();await login('bek@test.dev');await pg.click('.tab:nth-child(5)');await W();t=await txt();ok(t.includes('Али Алиев отказался от схватки с тобой. Причина: семейные обстоятельства. Тебе +1'),'Bek event with reason');await sOut();
// 5) неявка: договорились, тренер подтвердил, Бек не пришёл
await login('ali@test.dev');await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=c_new][data-id=b]');await W(200);await pg.click('[data-act=c_fmt][data-v=gi]');await W(150);await pg.click('[data-act=c_send]');await W(400);await sOut();
await login('bek@test.dev');await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=c_resp][data-v=accepted]');await W(400);await sOut();
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();t=await txt();ok(t.includes('Причина: семейные обстоятельства')&&t.includes('ему −3, сопернику +1')&&t.includes('ему −2, сопернику +1'),'coach: both withdrawals with −3 and −2');
await pg.click('[data-act=ch_set][data-v=approved]');await W(400);
await pg.click('.tab:nth-child(2)');await W();await pg.click('[data-act=bout][data-k="a|b"]');await W();
await pg.click('[data-act=bns][data-id=b]');await W(500);let D=await dump();let R2=Object.values(D).filter(x=>x&&x.k==='a|b'&&x.m==='ns');
ok(R2.length===1&&R2[0].w==='a','no-show result: win for Ali');t=await txt();ok(t.includes('Неявка: Бек Беков не пришёл и не отменил схватку. Али Алиев +2 (победа), Бек Беков −4.'),'no-show line');
await pg.screenshot({path:'test/ns_bout.png',fullPage:true});
C=await chal();ok(C.some(c=>c.st==='done'),'challenge closed');
await pg.click('[data-act=bns][data-id=b]');await W(400);D=await dump();ok(!Object.values(D).some(x=>x&&x.k==='a|b'&&x.m==='ns'),'no-show undone');
await pg.click('[data-act=bns][data-id=b]');await W(400);
await pg.click('[data-act=bback]');await W();r=await rankTxt();
ok(/Али Алиев \| 3-1-0 .*\| 6/.test(r)&&/Бек Беков \| 1-3-0 .*\| −4/.test(r),'rank after no-show: Ali 4+2=6, Bek 0−4=−4 :: '+r);
await pg.click('.tab:nth-child(1)');await W();await pg.click('[data-act=open][data-id=b]');await W();t=await txt();ok(t.includes('Неявка')&&t.includes('−4')&&t.includes('Победа · отказ соперника')&&t.includes('Поражение · отказ')&&t.includes('1-3-0'),'Bek profile: no-show −4, both withdrawals, record 1-3-0');
await pg.screenshot({path:'test/wd_rec.png',fullPage:true});
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
