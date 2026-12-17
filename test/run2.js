const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:420,height:900}});const pg=await ctx.newPage();require('./compat')(pg);
await pg.clock.install({time:new Date('2026-12-17T16:00:00')});
pg.on('pageerror',e=>errs.push(e.message));
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};const W=ms=>pg.waitForTimeout(ms||400);
await pg.goto('http://localhost:8766/index.html');await W();
// данные остались после run1 (тот же localStorage недоступен в новом контексте) — готовим заново
await pg.evaluate(()=>localStorage.clear());await pg.reload();await W();await pg.click('[data-act=pick_lang][data-v=ru]');await W(200);
await pg.click('[data-act=a_view][data-v=signup]');for(const [k,v] of [['#a_f','K'],['#a_l','V'],['#a_u','k'],['#a_e','coach@test.dev'],['#a_p','secret1']])await pg.fill(k,v);
await pg.click('[data-act=a_signup]');await W();await pg.evaluate(()=>__mock.verify('coach@test.dev'));await pg.click('[data-act=a_vdone]');await W(700);
await pg.click('.tab:nth-child(3)');await W();
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act=imp]')]);await fc.setFiles('test/imp.json');await W(1000);
await pg.click('.tab:nth-child(1)');await W();
await pg.click('[data-act=open][data-id=a]');await W();
await pg.click('[data-act=cmv][data-v="-1"]');await W(100);
let t=await pg.evaluate(()=>document.body.innerText.replace(/\u00a0/g," "));console.log('loading shown:',t.includes('Загрузка'));
await W(600);
await pg.click('[data-act=day][data-v="2026-11-03"]');await pg.click('[data-act=mark][data-v="1"]');await W(500);
let d=await pg.evaluate(()=>__mock.dump().docs);ok(d['att/a_2026-11-03']&&d['att/a_2026-11-03'].st==='ok','november mark saved');ok(d['stats/att_2026-11']&&d['stats/att_2026-11'].ok.a===1,'november stats');
ok(d['att/a_2026-12-15'],'december doc intact');
// оплата
await pg.click('[data-act=pay]');await W();d=await pg.evaluate(()=>__mock.dump().docs['private/a'].pays.length);ok(d===2,'payment added');
await pg.click('[data-act=back]');await W(500);
// удаление ученика
await pg.click('[data-act=open][data-id=c]');await W();await pg.click('[data-act=del]');await pg.click('[data-act=del]');await W(600);
d=await pg.evaluate(()=>Object.keys(__mock.dump().docs));ok(!d.includes('people/c')&&!d.includes('private/c')&&!d.some(k=>k.startsWith('att/c_')),'student c deleted');
ok(d.includes('people/a')&&d.includes('people/b')&&d.includes('att/a_2026-12-15'),'others intact');
// фото: удалить и добавить
await pg.click('[data-act=open][data-id=a]');await W();await pg.click('[data-act=phdel]');await W();
d=await pg.evaluate(()=>Object.keys(__mock.dump().docs));ok(!d.includes('photos/a'),'photo removed');
await pg.setInputFiles('#phf','/tmp/claude-0/s/977200598434/scratchpad/face.jpg');await W(800);
d=await pg.evaluate(()=>__mock.dump().docs['photos/a']);ok(d&&d.d.startsWith('data:image/jpeg'),'photo uploaded');
// табло и подбор пар
await pg.click('.tab:nth-child(2)');await W();await pg.click('[data-act=fgen]');await W(400);
d=await pg.evaluate(()=>JSON.parse(__mock.dump().docs['fights/state'].v).pairs);ok(d.length>=1,'pairs saved '+JSON.stringify(d));
// зал
await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=sstart]');await W();await pg.click('[data-act=sall]');await pg.click('[data-act=sfin]');await W(400);
d=await pg.evaluate(()=>JSON.parse(__mock.dump().docs['coach/gym'].v).log.length);ok(d===1,'gym session saved');
// перезагрузка: всё на месте
await pg.reload();await W(900);t=await pg.evaluate(()=>document.body.innerText.replace(/\u00a0/g," "));ok(t.includes('Али Алиев')&&t.includes('Бек Беков')&&!t.includes('Вахид'),'after reload');
console.log('ERRORS',errs);await br.close()})();
