// Опрос поверх всего, живой счёт и отсчёт в «Событиях», порядок рейтингов, подсказки внизу, темы оформления.
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844}});const pg=await ctx.newPage();require('./compat')(pg);
await pg.clock.install({time:new Date('2026-12-17T16:00:00')}); // четверг, тренировка в 18:30
pg.on('pageerror',e=>errs.push(e.message));
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};const W=ms=>pg.waitForTimeout(ms||400);
await pg.route('**/config.js',r=>r.fulfill({contentType:'application/javascript',body:"window.ESK={splash:0,coachEmail:'coach@test.dev',firebase:{apiKey:'mock'}};"}));
const vtxt=()=>pg.evaluate(()=>document.getElementById('view').innerText.replace(/\u00a0/g,' '));
const signup=async(f,l,u,e)=>{await pg.click('[data-act=a_view][data-v=signup]');await pg.fill('#a_f',f);await pg.fill('#a_l',l);await pg.fill('#a_u',u);await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.click('[data-act=a_signup]');await W(600)};
const login=async e=>{await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.click('[data-act=a_login]');await W(800)};
await pg.goto('http://localhost:8766/index.html');await pg.evaluate(()=>{localStorage.clear();localStorage.setItem('bjjlang','ru')});await pg.reload();await W();
await signup('K','V','k','coach@test.dev');await pg.evaluate(()=>__mock.verify('coach@test.dev'));await pg.click('[data-act=a_vdone]');await W(700);
ok(!!(await pg.$('#gear [data-act=sset]'))&&!(await pg.$('#lang button')),'coach: gear instead of language switch');
await pg.click('.bt[data-v=coach]');await W();
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act=imp]')]);await fc.setFiles('test/imp.json');await W(1000);
await pg.click('[data-act=a_out]');await W(500);
for(const [f,l,u,e,id] of [['Али','Алиев','ali','ali@test.dev','a'],['Бек','Беков','bek','bek@test.dev','b']]){await signup(f,l,u,e);await pg.click(`[data-act=a_sel][data-id=${id}]`);await pg.click('[data-act=a_pick]');await W(400);await pg.click('[data-act=a_out]');await W(500)}
await login('coach@test.dev');await pg.click('.bt[data-v=inbox]');await W();await pg.click('[data-act=lnk_ok]');await W(400);await pg.click('[data-act=lnk_ok]');await W(400);
await pg.click('.bt[data-v=coach]');await W();await pg.click('[data-act=a_out]');await W(500);

// 1) Али: опрос поверх всего
await login('ali@test.dev');await pg.click('[data-act=guide_ok]');await W(600);
let g=await pg.evaluate(()=>{const e=document.querySelector('.pgate');return e&&{bg:getComputedStyle(e).backgroundColor,z:getComputedStyle(e).zIndex,txt:e.innerText}});
ok(g&&g.bg==='rgb(255, 212, 0)'&&+g.z>=150&&g.txt.includes('Будешь сегодня в зале')&&g.txt.includes('18:30'),'yellow poll screen over everything');
await pg.screenshot({path:'test/gate.png'});
let blocked=false;try{await pg.click('.bt[data-v=rank]',{timeout:1500})}catch(e){blocked=true}ok(blocked,'app blocked until answered');
await pg.click('.pgate [data-act=poll][data-v=gi]');await W(600);
ok(!(await pg.$('.pgate')),'answer → screen disappears');
let D=await pg.evaluate(()=>__mock.dump().docs['plan/a_2026-12-17']);ok(D&&D.a==='gi','answer saved');
await pg.click('.bt[data-v=me]');await W();let t=await vtxt();ok(t.toLowerCase().includes('сегодня тренировка в 18:30')&&!!(await pg.$('#view [data-act=poll][data-v=no]')),'can change the answer in profile');
await pg.click('#view [data-act=poll][data-v=nogi]');await W(500);D=await pg.evaluate(()=>__mock.dump().docs['plan/a_2026-12-17']);ok(D.a==='nogi','changed in profile');
// 2) рейтинг: схватки выше посещаемости, подсказки внизу
await pg.click('.bt[data-v=rank]');await W();t=(await vtxt()).toLowerCase();
const iF=t.indexOf('рейтинг схваток'),iA=t.indexOf('рейтинг посещаемости'),iH1=t.indexOf('как работают вызовы и очки'),iH2=t.indexOf('как считается рейтинг посещаемости');
ok(iF>0&&iF<iA,'fights ranking above attendance');ok(iH1>iA&&iH2>iA,'help blocks at the bottom');
await pg.click('#view [data-act=rkq]');await W(500);ok((await vtxt()).includes('Победа: болевой 5'),'"?" opens rules at the bottom');
await pg.click('.bt[data-v=rank]');await W();t=(await vtxt()).toLowerCase();ok(t.lastIndexOf('как работают вызовы')>t.indexOf('рейтинг схваток'),'duel help at the bottom');
// 3) «События»: отсчёт и счёт
await pg.click('.bt[data-v=inbox]');await W();t=await vtxt();
ok(/Придут\s*1\/3/.test(t)&&/Не идут\s*0\/3/.test(t)&&/Воздержались\s*2\/3/.test(t)&&/02:29:\d\d/.test(t),'events: live count + countdown '+(t.match(/\d\d:\d\d:\d\d/)||[''])[0]);
const c1=await pg.$eval('[data-cd]',e=>e.textContent);await pg.waitForTimeout(2100);const c2=await pg.$eval('[data-cd]',e=>e.textContent);ok(c1!==c2,'countdown ticks '+c1+' → '+c2);
await pg.screenshot({path:'test/live.png'});
// 4) темы
await pg.click('[data-act=sset]');await W();await pg.click('[data-act=ssec][data-v=theme]');await W();
const opts=await pg.$$eval('.ssub [data-act=theme]',L=>L.map(b=>b.innerText.trim()));ok(JSON.stringify(opts)==='["Классическая","Спортивная","Чёрно-белая","Со смайликами"]','4 themes '+JSON.stringify(opts));
await pg.click('.ssub [data-act=theme][data-v=sport]');await W();ok(await pg.evaluate(()=>document.documentElement.dataset.theme==='sport'&&getComputedStyle(document.documentElement).getPropertyValue('--ac').trim()==='#e10600'),'sport theme applied');
await pg.click('.sh button.x[data-act=sset_close]');await W();await pg.screenshot({path:'test/th_sport.png'});
await pg.click('[data-act=sset]');await W();await pg.click('[data-act=ssec][data-v=theme]');await W();await pg.click('.ssub [data-act=theme][data-v=emoji]');await W();await pg.click('.sh button.x[data-act=sset_close]');await W();
ok((await pg.$$eval('#bnav .emo',L=>L.map(e=>e.textContent).join('')))==='🔔🏆💬👤','emoji theme: emoji menu');await pg.screenshot({path:'test/th_emoji.png'});
await pg.reload();await W(900);ok(await pg.evaluate(()=>document.documentElement.dataset.theme)==='emoji','theme kept after reload');
await pg.click('[data-act=sset]');await W();await pg.click('[data-act=ssec][data-v=theme]');await W();await pg.click('.ssub [data-act=theme][data-v=bw]');await W();await pg.click('.sh button.x[data-act=sset_close]');await W();await pg.screenshot({path:'test/th_bw.png'});
// 5) Бек: видит общий счёт с ответом Али
await pg.click('[data-act=sset]');await W();await pg.click('[data-act=ssec][data-v=theme]');await W();await pg.click('.ssub [data-act=theme][data-v=classic]');await W();await pg.click('.sh button.x[data-act=sset_close]');await W();
await pg.click('.bt[data-v=me]');await W();await pg.click('[data-act=a_out]');await W(500);
await login('bek@test.dev');await pg.click('[data-act=guide_ok]');await W(600);await pg.click('.pgate [data-act=poll][data-v=no]');await W(600);
await pg.click('.bt[data-v=inbox]');await W();t=await vtxt();ok(/Придут\s*1\/3/.test(t)&&/Не идут\s*1\/3/.test(t)&&/Воздержались\s*1\/3/.test(t),'Bek sees shared count');
// 6) после начала тренировки опроса поверх нет
await pg.clock.setSystemTime(new Date('2026-12-17T18:31:00'));await pg.reload();await W(900);await pg.click('.bt[data-v=inbox]');await W();t=await vtxt();ok(!(await pg.$('.pgate'))&&t.includes('Тренировка началась'),'after start: no gate, started note');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
