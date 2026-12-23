const {chromium}=require('playwright');const fs=require('fs');
const URL0='http://localhost:8766/index.html';
(async()=>{
const br=await chromium.launch();const errs=[];
const ctx=await br.newContext({viewport:{width:420,height:900},acceptDownloads:true});
const pg=await ctx.newPage();require('./compat')(pg);
await pg.clock.install({time:new Date('2026-12-17T16:00:00')}); // четверг
pg.on('pageerror',e=>errs.push('pageerror '+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};
const txt=()=>pg.evaluate(()=>document.body.innerText.replace(/\u00a0/g," "));
const W=ms=>pg.waitForTimeout(ms||350);
// данные для импорта (формат старого приложения)
const ph='data:image/jpeg;base64,'+fs.readFileSync('/tmp/claude-0/s/977200598434/scratchpad/face.jpg').toString('base64');
const st=(id,name,g,belt,w,ach)=>({id,name,g,belt,w,pays:[{id:'p'+id,d:'2026-12-05',a:g==='v'?2000:3500}],att:[{id:'x'+id,d:'2026-12-15',s:1,t:'gi',r:''},{id:'y'+id,d:'2026-12-10',s:0,t:'',r:'Болел'}],ach:ach||[],ph:id==='a'?5:0});
const IMP={app:'eskbjj-journal',v:1,at:'x',S:{st:[st('a','Али Алиев','v','Белый',70,[{id:'q',t:'Кубок Стамбула',p:'1',y:'2025'}]),st('b','Бек Беков','o','Белый',72),st('c','Вахид Вахидов','e','Синий',80)],coach:{name:'Khamzat Vagapov',w:85,belt:'Коричневый',log:[],cur:null,ach:[{id:'e1',t:'European Champion',p:'1',y:''}]},fight:{cnt:3,pairs:[],ex:[],sb:{},res:[{id:'r1',k:'a|b',d:'2026-12-12',a:'a',b:'b',ta:4,tb:2,w:'a',m:'sub',f:'gi',ab:0,bb:0}]}},PH:{a:ph}};
fs.writeFileSync('test/imp.json',JSON.stringify(IMP));
await pg.goto(URL0);await pg.evaluate(()=>{localStorage.clear()});await pg.reload();await W(500);
ok((await txt()).includes('Choose language'),'first-launch language screen');await pg.click('[data-act=pick_lang][data-v=ru]');await W(300);
let t=await txt();ok(t.includes('Вход')&&t.includes('Нет аккаунта'),'login screen');
await pg.click('[data-act=lang][data-v=en]');t=await txt();ok(t.includes('Sign in'),'EN on login');await pg.click('[data-act=lang][data-v=ru]');
// --- тренер регистрируется
const signup=async(f,l,u,e,p)=>{await pg.click('[data-act=a_view][data-v=signup]');await pg.fill('#a_f',f);await pg.fill('#a_l',l);await pg.fill('#a_u',u);await pg.fill('#a_e',e);await pg.fill('#a_p',p);await pg.click('[data-act=a_signup]');await W(500)};
const login=async(e,p)=>{await pg.fill('#a_e',e);await pg.fill('#a_p',p);await pg.click('[data-act=a_login]');await W(600)};
const logout=async()=>{await pg.evaluate(()=>A.a_out?0:0);await pg.evaluate(()=>window.__mock&&0);await pg.click('[data-act=a_out]');await W(500)};
await signup('Khamzat','Vagapov','khamzat','coach@test.dev','secret1');
t=await txt();ok(t.includes('Подтвердите почту'),'coach verify screen');
await pg.evaluate(()=>__mock.verify('coach@test.dev'));await pg.click('[data-act=a_vdone]');await W(800);
t=await txt();ok(t.includes('Ученики')&&t.includes('Входящие'),'coach UI');
// импорт
await pg.click('.tab:nth-child(3)');await W();
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act=imp]')]);await fc.setFiles('test/imp.json');await W(1200);
t=await txt();ok(t.includes('Загружено учеников: 3'),'import toast');
await pg.click('.tab:nth-child(1)');await W(500);
t=await txt();ok(t.includes('Али Алиев')&&t.includes('Бек Беков')&&t.includes('Вахид Вахидов'),'students imported');
ok(await pg.locator('.si .av img').count()===1,'photo imported');
const D=await pg.evaluate(()=>Object.keys(__mock.dump().docs).sort());console.log(D.join(' '));
ok(D.includes('private/a')&&D.includes('att/a_2026-12-15')&&D.includes('attNote/a_2026-12-10')&&D.includes('results/r1')&&D.includes('stats/att_2026-12')&&D.includes('roster/main')&&D.includes('photos/a'),'docs written');
// тренер ставит оплату и отметку
await pg.click('[data-act=open][data-id=b]');await W(500);
await pg.click('[data-act=day][data-v="2026-12-17"]');await pg.click('[data-act=mark][data-v="1"]');await W(400);
let doc=await pg.evaluate(()=>__mock.dump().docs['att/b_2026-12-17']);ok(doc&&doc.st==='ok'&&doc.by==='coach','coach mark saved');
await pg.click('[data-act=back]');await W(500);
// --- ученик Али регистрируется
await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=a_out]');await W(500);
await signup('Али','Алиев','ali','ali@test.dev','secret1');
t=await txt();ok(t.includes('Выберите свой профиль'),'pick screen');
await pg.click('[data-act=a_sel][data-id=a]');await pg.click('[data-act=a_pick]');await W(500);
t=await txt();ok(t.includes('Ждём подтверждения')&&t.includes('Али Алиев'),'wait screen');
await pg.click('[data-act=a_out]');await W(500);
// --- ученик Бек
await signup('Бек','Беков','bek','bek@test.dev','secret1');await pg.click('[data-act=a_sel][data-id=b]');await pg.click('[data-act=a_pick]');await W(400);await pg.click('[data-act=a_out]');await W(500);
// --- тренер подтверждает аккаунты
await login('coach@test.dev','secret1');
t=await txt();ok(/2\s*Входящие/.test(t),'coach inbox badge 2');
await pg.click('.tab:nth-child(4)');await W();
t=await txt();ok(t.toLowerCase().includes('новые аккаунты')&&t.includes('@ali'),'link requests');
await pg.screenshot({path:'test/s_inbox.png',fullPage:true});
await pg.click('[data-act=lnk_ok]>>nth=0');await W(400);await pg.click('[data-act=lnk_ok]>>nth=0');await W(500);
doc=await pg.evaluate(()=>__mock.dump().docs);ok(doc['users/'+Object.keys(doc).find(k=>k.startsWith('users/')&&doc[k].pid==='a').slice(6)].st==='ok'&&doc['people/a'].uid&&doc['people/a'].un==='ali','link approved');
await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=a_out]');await W(500);
// --- Али: рейтинг, профиль, отметка, вызов
await login('ali@test.dev','secret1');
t=await txt();ok(t.includes('Как пользоваться приложением'),'welcome guide');await pg.click('[data-act=guide_ok]');await W(300);
t=await txt();ok(t.includes('Рейтинг')&&t.includes('Профиль')&&!t.includes('Вызовы\n')&&t.includes('Вызвать'),'student tabs');
await pg.screenshot({path:'test/s_rank.png',fullPage:true});
ok(t.toLowerCase().includes('рейтинг посещаемости')&&t.toLowerCase().includes('рейтинг схваток'),'student rankings');
await pg.clock.setSystemTime(new Date('2026-12-17T20:30:00'));await pg.click('.tab:nth-child(2)');await W();
t=await txt();ok(t.includes('Осталось')&&!(await pg.$('#view .cal')),'student me: days left, no calendar');
ok(!t.includes('3 500')&&!t.includes('2 000 ₺'),'no prices of others shown');
await pg.click('.tab:nth-child(5)');await W();await pg.fill('#sm_r','');await pg.selectOption('#sm_t','gi');await pg.click('[data-act=smark][data-v="1"]');await W(500);
t=await txt();ok(t.includes('Ждёт подтверждения тренера'),'student mark pending');
await pg.screenshot({path:'test/s_me.png',fullPage:true});
await pg.click('.tab:nth-child(3)');await W();
await pg.click('[data-act=c_new][data-id=b]');await W(200);await pg.click('[data-act=c_fmt][data-v=gi]');await W(150);await pg.click('[data-act=c_send]');await W(400);
t=await txt();ok(t.includes('ждёт ответа соперника'),'challenge sent');
await pg.screenshot({path:'test/s_duel.png',fullPage:true});
await pg.click('[data-act=set_open]');await W();await pg.click('[data-act=a_out]');await W(500);
// --- Бек принимает вызов
await login('bek@test.dev','secret1');await pg.click('[data-act=guide_ok]');await W(300);
t=await txt();ok(/2\s*События/.test(t),'bek inbox badge (challenge + morning poll)');
await pg.click('.tab:nth-child(5)');await W();t=await txt();ok(t.includes('вызывает тебя'),'bek sees challenge');
await pg.click('[data-act=c_resp][data-v=accepted]');await W(400);
await pg.click('[data-act=set_open]');await W();await pg.click('[data-act=a_out]');await W(500);
// --- тренер: подтверждает отметку и схватку, проводит схватку
await login('coach@test.dev','secret1');
await pg.click('.tab:nth-child(4)');await W();
t=await txt();ok(t.toLowerCase().includes('отметки учеников')&&t.toLowerCase().includes('вызовы'),'coach inbox marks + challenge');
await pg.click('[data-act=apr][data-v=ok]');await W(400);
doc=await pg.evaluate(()=>__mock.dump().docs['att/a_2026-12-17']);ok(doc.st==='ok'&&doc.ct,'mark confirmed');
await pg.click('[data-act=ch_set][data-v=approved]');await W(400);
await pg.click('.tab:nth-child(2)');await W(500);
t=await txt();ok(t.toLowerCase().includes('вызовы на схватку'),'approved challenge card');
await pg.click('.card:has-text("Вызовы на схватку") [data-act=bout]');await W(500);
await pg.click('[data-act=win][data-id=a]');await pg.click('[data-act=how][data-v=pts]');await W(500);
doc=await pg.evaluate(()=>{const d=__mock.dump().docs;return Object.keys(d).filter(k=>k.startsWith('challenges/')).map(k=>d[k].st)});ok(doc.includes('done'),'challenge done');
const st17=await pg.evaluate(()=>__mock.dump().docs['stats/att_2026-12']);ok(st17.ok.a===2&&st17.ok.b===2,'stats updated '+JSON.stringify(st17));
await pg.click('[data-act=bback]');await W(400);
await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=a_out]');await W(500);
// --- Али видит события
await login('ali@test.dev','secret1');await pg.click('.tab:nth-child(5)');await W();
t=await txt();ok(t.includes('подтвердил твою отметку')&&t.includes('подтвердил схватку'),'student events');
await pg.screenshot({path:'test/s_events.png',fullPage:true});
await pg.click('[data-act=lang][data-v=tr]');await W(500);t=await txt();const left=(t.match(/[А-Яа-яЁё]+/g)||[]).filter(w=>!['Али','Алиев','Бек','Беков','Вахид','Вахидов'].includes(w));ok(left.length===0,'TR no Russian: '+left.slice(0,10));
await pg.click('[data-act=lang][data-v=ru]');
console.log('ERRORS:',errs);await br.close()})();
