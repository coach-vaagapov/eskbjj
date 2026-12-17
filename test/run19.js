// Ученик: нижнее меню как в WhatsApp, шестерёнка → окно настроек (язык, уведомления, контакты), «Изменить профиль», выход, удаление учётной записи.
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844}});const pg=await ctx.newPage();require('./compat')(pg);
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/auth\/invalid-credential/.test(m.text()))errs.push('console '+m.text())});
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};const W=ms=>pg.waitForTimeout(ms||400);
const vtxt=()=>pg.evaluate(()=>document.getElementById('view').innerText.replace(/\u00a0/g,' '));const txt=()=>pg.evaluate(()=>document.body.innerText.replace(/\u00a0/g,' '));
const dump=()=>pg.evaluate(()=>__mock.dump());
const signup=async(f,l,u,e)=>{await pg.click('[data-act=a_view][data-v=signup]');await pg.fill('#a_f',f);await pg.fill('#a_l',l);await pg.fill('#a_u',u);await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.click('[data-act=a_signup]');await W(600)};
const login=async e=>{await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.click('[data-act=a_login]');await W(700)};
const cOut=async()=>{await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=a_out]');await W(500)};
await pg.goto('http://localhost:8766/index.html');await pg.evaluate(()=>{localStorage.clear();localStorage.setItem('bjjlang','ru')});await pg.reload();await W();
ok(!!(await pg.$('#lang [data-act=lang]')),'login screen keeps the language switch');
await signup('K','V','k','coach@test.dev');await pg.evaluate(()=>__mock.verify('coach@test.dev'));await pg.click('[data-act=a_vdone]');await W(700);
await pg.click('.tab:nth-child(3)');await W();
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act=imp]')]);await fc.setFiles('test/imp.json');await W(1000);
await cOut();
await signup('Али','Алиев','ali','ali@test.dev');await pg.click('[data-act=a_sel][data-id=a]');await pg.click('[data-act=a_pick]');await W(400);await pg.click('[data-act=a_out]');await W(500);
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();await pg.click('[data-act=lnk_ok]');await W(500);await cOut();

// 1) нижнее меню и шапка
await login('ali@test.dev');await pg.click('[data-act=guide_ok]');await W();
const nav=await pg.$$eval('#bnav .bt',L=>L.map(b=>b.dataset.v+':'+b.querySelector('.bl').innerText.trim()+':'+!!b.querySelector('.bi svg')));
ok(JSON.stringify(nav)===JSON.stringify(['inbox:События:true','duel:Вызовы:true','rank:Рейтинг:true','chat:Чат:true','me:Профиль:true']),'bottom menu: События, Вызовы, Рейтинг, Чат, Профиль with icons '+JSON.stringify(nav));
ok(await pg.$eval('#bnav .bt.on',b=>b.dataset.v)==='rank','starts on Рейтинг');
ok(!(await pg.$('#tabs .tab'))&&!(await pg.$('#lang button'))&&!!(await pg.$('#gear [data-act=sset]')),'header: only the gear');
const box=await pg.$eval('#bnav',e=>{const r=e.getBoundingClientRect();return{b:Math.round(r.bottom),h:Math.round(r.height),pos:getComputedStyle(e).position}});ok(box.pos==='fixed'&&box.b===844,'menu fixed at the bottom '+JSON.stringify(box));
await pg.click('#bnav .bt[data-v=duel]');await W();ok((await vtxt()).startsWith('Вызовы')&&await pg.$eval('#bnav .bt.on',b=>b.dataset.v)==='duel','tap Вызовы');
await pg.click('#bnav .bt[data-v=inbox]');await W();ok(await pg.$eval('#bnav .bt.on',b=>b.dataset.v)==='inbox','tap События');

// 2) окно настроек
await pg.click('[data-act=sset]');await W();let t=await txt();
ok(!!(await pg.$('.sh.half'))&&t.includes('Настройки')&&t.includes('Язык')&&t.includes('Русский')&&t.includes('Контакты'),'gear → half-page settings');
const hh=await pg.$eval('.sh.half',e=>e.getBoundingClientRect().height);ok(hh>=844*0.49,'about half the screen '+hh);
const order=await pg.$$eval('.sh .srow',L=>L.map(b=>b.dataset.v));ok(order[order.length-1]==='ct','Контакты at the very bottom '+JSON.stringify(order));
await pg.click('[data-act=ssec][data-v=lang]');await W();await pg.click('.ssub [data-act=lang][data-v=en]');await W();t=await txt();
ok(t.includes('Settings')&&t.includes('Language')&&t.includes('English')&&(await pg.$$eval('#bnav .bl',L=>L.map(x=>x.innerText).join(',')))==='Events,Duels,Ranking,Chat,Profile','language switched to English in the sheet');
await pg.click('.ssub [data-act=lang][data-v=ru]');await W();
await pg.click('[data-act=ssec][data-v=ct]');await W();t=await txt();
const hrefs=await pg.$$eval('.ssub a.ct',L=>L.map(a=>a.href));ok(t.includes('Чат с тренером')&&hrefs.includes('https://instagram.com/eskbjj')&&hrefs.includes('https://wa.me/79380232005'),'contacts: chat, Instagram, WhatsApp '+JSON.stringify(hrefs));
await pg.screenshot({path:'test/st_sheet.png'});
await pg.click('[data-act=sl_chat]');await W();ok(!(await pg.$('.sh.half'))&&await pg.$eval('#bnav .bt.on',b=>b.dataset.v)==='chat'&&(await vtxt()).includes('Чат с тренером'),'contacts → chat with the coach');
await pg.click('[data-act=sset]');await W();await pg.click('.ov[data-act=sset_close]',{position:{x:200,y:100}});await W();ok(!(await pg.$('.sh.half')),'tap outside closes the sheet');

// 3) профиль: «Изменить профиль», выход
await pg.click('#bnav .bt[data-v=me]');await W();t=await vtxt();ok(t.includes('Изменить профиль')&&t.includes('Удалить учётную запись навсегда')&&t.includes('Выйти'),'profile: edit, logout, delete');
await pg.click('[data-act=set_open]');await W();t=await vtxt();ok(t.includes('Изменить профиль')&&!!(await pg.$('#ac_w'))&&!t.includes('Instagram'),'edit page: profile fields only');
await pg.fill('#ac_w','71');await W(1200);let D=await dump();ok(D.docs['people/a'].w===71,'edit saves weight');
await pg.click('[data-act=set_back]');await W();
await pg.click('[data-act=a_out]');await W(600);ok(!!(await pg.$('#a_e'))&&!(await pg.$('#bnav .bt')),'logout from profile');

// 4) удаление учётной записи
await login('ali@test.dev');await pg.click('#bnav .bt[data-v=me]');await W();
await pg.click('[data-act=del_open]');await W();t=await vtxt();ok(t.includes('Учётная запись удалится навсегда')&&!!(await pg.$('#del_p')),'delete: warning + password');
await pg.click('[data-act=del_go]');await W();ok((await txt()).includes('Введи пароль'),'password required');
await pg.fill('#del_p','wrong');await pg.click('[data-act=del_go]');await W(600);D=await dump();ok((await txt()).includes('Неверный пароль.')&&D.users['ali@test.dev'],'wrong password: nothing deleted');
const uid=D.users['ali@test.dev'].uid;
await pg.fill('#del_p','secret1');await pg.click('[data-act=del_go]');await W(1500);D=await dump();
ok(!D.users['ali@test.dev']&&!D.docs['users/'+uid],'login and account doc deleted');
ok(D.docs['people/a']&&D.docs['people/a'].name==='Али Алиев'&&D.docs['people/a'].uid===null&&D.docs['people/a'].hp===false,'card kept, unlinked, history hidden');
ok(D.docs['gone/'+uid]&&D.docs['gone/'+uid].name==='Али Алиев','coach gets a note');
ok(!!(await pg.$('#a_e'))&&(await txt()).includes('Учётная запись удалена.'),'back to sign-in, toast');
await login('ali@test.dev');ok(!!(await pg.$('#a_e'))&&!(await pg.$('#bnav .bt')),'cannot sign in any more');

// 5) тренер видит отметку, карточка и история на месте
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();t=await vtxt();
ok(t.toLowerCase().includes('удалённые аккаунты')&&t.includes('Али Алиев удалил свою учётную запись'),'coach inbox: deleted account');
await pg.click('[data-act=gone_ok]');await W(500);D=await dump();ok(!D.docs['gone/'+uid],'coach dismisses the note');
await pg.click('.tab:nth-child(1)');await W();await pg.click('[data-act=open][data-id=a]');await W();t=await vtxt();
ok(!(await pg.$('#view .vtl'))&&t.includes('12.12.26'),'card without tick, fight history kept');
// 6) карточку убрали из журнала: профиль всё равно даёт выйти и удалить учётную запись
await cOut();await signup('Бек','Беков','bek','bek@test.dev');await pg.click('[data-act=a_sel][data-id=b]');await pg.click('[data-act=a_pick]');await W(400);await pg.click('[data-act=a_out]');await W(500);
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();await pg.click('[data-act=lnk_ok]');await W(500);await cOut();
await pg.evaluate(()=>{const d=__mock.dump().docs;__mock.setDoc('people/b',undefined)});await W(300);
await login('bek@test.dev');await pg.click('[data-act=guide_ok]').catch(()=>{});await W();await pg.click('#bnav .bt[data-v=me]');await W();t=await vtxt();
ok(t.toLowerCase().includes('карточка не найдена')&&!!(await pg.$('#view [data-act=a_out]'))&&!!(await pg.$('#view [data-act=del_open]')),'missing card: profile still offers logout and delete');
await pg.click('[data-act=del_open]');await W();await pg.fill('#del_p','secret1');await pg.click('[data-act=del_go]');await W(1500);D=await dump();
ok(!D.users['bek@test.dev']&&!!(await pg.$('#a_e')),'missing card: account deletion works');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
