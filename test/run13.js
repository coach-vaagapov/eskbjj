// Рассылка тренера всем: перевод на язык сайта каждого спортсмена, отметка «рассылка», прочитали N из M.
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844}});const pg=await ctx.newPage();require('./compat')(pg);
await pg.clock.install({time:new Date('2026-12-17T08:00:00')});
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
let failTr=false;
await pg.route('https://api.mymemory.translated.net/**',route=>{const u=new URL(route.request().url()),q=u.searchParams.get('q'),lp=u.searchParams.get('langpair').split('|');
  if(failTr&&lp[1]==='tr')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({responseStatus:429,responseData:{translatedText:'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY'}})});
  route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({responseStatus:200,responseData:{translatedText:'['+lp[1]+'] '+q}})})});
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
// тренер: закреплённый чат «Рассылка всем»
let t=await txt();ok(t.includes('Рассылка всем')&&t.includes('Одно сообщение для всех спортсменов'),'pinned broadcast chat');
await pg.click('[data-act=chat_open][data-id=__all]');await W();
await pg.fill('#bmsg','Завтра тренировка в 19:00. Возьмите кимоно.');await pg.click('[data-act=bsend]');await W(900);
let d=await dump();let B=Object.entries(d).filter(([k])=>k.startsWith('bcast/'));
ok(B.length===1&&B[0][1].src==='ru'&&B[0][1].tx.ru.startsWith('Завтра')&&B[0][1].tx.en.startsWith('[en] Завтра')&&B[0][1].tx.tr.startsWith('[tr] '),'broadcast saved in 3 languages '+JSON.stringify(B[0]&&B[0][1].tx));
t=await txt();ok(t.includes('прочитали 0 из 2')&&t.includes('EN [en]')&&t.includes('TR [tr]'),'coach view: read 0 of 2 + translations');
await pg.screenshot({path:'test/bc_coach.png',fullPage:true});
await pg.click('[data-act=chat_back]');await W();await cOut();
// Али (RU)
await login('ali@test.dev');await pg.click('[data-act=guide_ok]');await W();t=await txt();ok(/1\s*Чат/.test(t),'student chat badge');
await pg.click('.tab:nth-child(4)');await W(600);t=await txt();
ok(t.toLowerCase().includes('рассылка для всех спортсменов')&&t.includes('Завтра тренировка в 19:00. Возьмите кимоно.')&&!t.includes('[en]'),'Ali sees broadcast in RU with label');
await pg.screenshot({path:'test/bc_student.png',fullPage:true});
d=await dump();ok(d['chat/a']&&d['chat/a'].sRead>0,'read mark saved');
await sOut();
// Бек (TR)
await pg.click('[data-act=lang][data-v=tr]');await W(200);await login('bek@test.dev');await pg.click('[data-act=guide_ok]');await W();await pg.click('.tab:nth-child(4)');await W(600);t=await txt();
ok(t.toLowerCase().includes('tüm sporculara mesaj')&&t.includes('[tr] Завтра'),'Bek sees TR version');
await sOut();await pg.click('[data-act=lang][data-v=ru]');await W(200);
// тренер: прочитали 2 из 2; вторая рассылка без турецкого перевода
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();await pg.click('[data-act=chat_open][data-id=__all]');await W();
t=await txt();ok(t.includes('прочитали 2 из 2'),'read 2 of 2');
failTr=true;await pg.fill('#bmsg','Тренировка отменена.');await pg.click('[data-act=bsend]');await W(900);
t=await txt();ok(t.includes('Перевод на TR не получился'),'toast about failed TR');d=await dump();B=Object.values(d).filter(x=>x&&x.tx&&x.src).sort((a,b)=>a.at-b.at);ok(B.length===2&&!B[1].tx.tr&&B[1].tx.en,'saved without TR');
// удаление рассылки
const ids=await pg.evaluate(()=>[...document.querySelectorAll('[data-act=bdel]')].map(b=>b.dataset.id));
await pg.click(`[data-act=bdel][data-id="${ids[1]}"]`);await W(300);t=await txt();ok(t.includes('Точно удалить у всех'),'delete asks');
await pg.click(`[data-act=bdel][data-id="${ids[1]}"]`);await W(500);d=await dump();ok(Object.keys(d).filter(k=>k.startsWith('bcast/')).length===1,'broadcast deleted');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
