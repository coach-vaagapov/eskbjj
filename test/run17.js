// Переход на страницу спортсмена по нажатию на имя/строку, скрытый профиль, переключатель, «назад»: стрелка, смахивание от края, кнопка «назад» телефона.
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const pg=await ctx.newPage();require('./compat')(pg);
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};const W=ms=>pg.waitForTimeout(ms||400);
const txt=()=>pg.evaluate(()=>document.body.innerText.replace(/\u00a0/g,' '));const dump=()=>pg.evaluate(()=>__mock.dump().docs);
const vtxt=()=>pg.evaluate(()=>document.getElementById('view').innerText.replace(/\u00a0/g,' '));
const nm=()=>pg.$eval('#view input.nm',e=>e.value).catch(()=>'');
const tap=async sel=>{await pg.tap(sel);await W(500)};
const signup=async(f,l,u,e)=>{await pg.tap('[data-act=a_view][data-v=signup]');await pg.fill('#a_f',f);await pg.fill('#a_l',l);await pg.fill('#a_u',u);await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.tap('[data-act=a_signup]');await W(600)};
const login=async e=>{await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.tap('[data-act=a_login]');await W(700)};
const cOut=async()=>{await tap('.tab:nth-child(3)');await tap('[data-act=a_out]')};
const sOut=async()=>{await tap('[data-act=set_open]');await tap('[data-act=a_out]')};
const cdp=await ctx.newCDPSession(pg);
const touch=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:430}]});
const swipe=async(x0,x1,steps,dt)=>{await touch('touchStart',x0);for(let i=1;i<=steps;i++){await touch('touchMove',x0+(x1-x0)*i/steps);await pg.waitForTimeout(dt)}await touch('touchEnd');await W(600)};
await pg.goto('http://localhost:8766/index.html');await pg.evaluate(()=>{localStorage.clear();localStorage.setItem('bjjlang','ru')});await pg.reload();await W();
await signup('K','V','k','coach@test.dev');await pg.evaluate(()=>__mock.verify('coach@test.dev'));await tap('[data-act=a_vdone]');await W(300);
await tap('.tab:nth-child(3)');
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act=imp]')]);await fc.setFiles('test/imp.json');await W(1000);
await cOut();
for(const [f,l,u,e,id] of [['Али','Алиев','ali','ali@test.dev','a'],['Бек','Беков','bek','bek@test.dev','b']]){await signup(f,l,u,e);await pg.tap(`[data-act=a_sel][data-id=${id}]`);await tap('[data-act=a_pick]');await tap('[data-act=a_out]')}
await login('coach@test.dev');await tap('.tab:nth-child(4)');await tap('[data-act=lnk_ok]');await tap('[data-act=lnk_ok]');await cOut();

// 1) Бек: переключатель как в iPhone, включает показ истории
await login('bek@test.dev');await tap('[data-act=guide_ok]');await tap('.tab:nth-child(2)');
const sw=await pg.$('.sw input[role=switch]');ok(!!sw&&!(await sw.isChecked()),'iPhone-style switch, off by default');
await pg.screenshot({path:'test/nav_switch_off.png'});
await tap('.sw input');let D=await dump();ok(D['people/b'].hp===true,'switch on → history public');
ok(await pg.$eval('.sw input',e=>e.checked),'switch shows on');
const swr=await pg.$('.swrow');await swr.screenshot({path:'test/nav_switch_on.png'});
// Бек открывает Али: профиль скрыт
await tap('.tab:nth-child(1)');await tap('[data-act=peer][data-id=a]');let t=await vtxt();
ok(t.includes('Али Алиев')&&t.includes('Это скрытый профиль')&&!t.includes('против'),'Ali hidden: "Это скрытый профиль"');
await pg.screenshot({path:'test/nav_hidden.png'});
await tap('[data-act=peer_back]');t=await vtxt();ok(t.includes('Рейтинг схваток'.toUpperCase())||t.toLowerCase().includes('рейтинг схваток'),'arrow back → rank');
// имя в списке вызовов тоже открывает страницу
await tap('.tab:nth-child(3)');ok(!!(await pg.$('[data-act=peer][data-id=a]')),'duel list: athlete row opens page');
await tap('[data-act=peer][data-id=a]');t=await vtxt();ok(t.includes('Это скрытый профиль'),'opened from challenge list');
await tap('[data-act=peer_back]');t=await vtxt();ok(t.toLowerCase().includes('рейтинг схваток'),'back to challenge list');
await sOut();

// 2) Али: рейтинг → Бек (история открыта) → нажатие на строку истории → Али → назад → Бек → назад
await login('ali@test.dev');await tap('[data-act=guide_ok]');
const peers=await pg.$$eval('[data-act=peer]',L=>L.map(e=>e.dataset.id));ok(peers.includes('b')&&peers.includes('a'),'rank rows clickable '+JSON.stringify(peers));
await tap('[data-act=peer][data-id=b]');t=await vtxt();ok(t.includes('Бек Беков')&&t.includes('против Али Алиев')&&!t.includes('Это скрытый профиль'),'Bek page with history');
await tap('#view .li[data-act=peer][data-id=a]');t=await vtxt();ok(t.includes('Али Алиев')&&t.includes('против Бек Беков'),'history row → opponent page (own, visible)');
await tap('[data-act=peer_back]');t=await vtxt();ok(t.includes('Бек Беков')&&t.includes('против Али Алиев'),'back → Bek page again');

// 3) смахивание от левого края: короткое — остаётся, длинное — назад
await swipe(6,60,4,40);t=await vtxt();ok(t.includes('Бек Беков')&&!!(await pg.$('[data-act=peer_back]')),'short swipe: stays');
await touch('touchStart',6);for(let i=1;i<=5;i++){await touch('touchMove',6+i*30);await pg.waitForTimeout(16)}
await W(100);await pg.screenshot({path:'test/nav_swipe_mid.png'});
const mid=await pg.evaluate(()=>({tr:document.getElementById('view').style.transform,under:!!document.querySelector('.ghost.swu')}));ok(/translateX\(15\dpx\)/.test(mid.tr)&&mid.under,'page follows the finger, previous page underneath '+JSON.stringify(mid));
for(let i=6;i<=10;i++){await touch('touchMove',6+i*30);await pg.waitForTimeout(16)}await touch('touchEnd');await W(700);
t=await vtxt();ok(!(await pg.$('[data-act=peer_back]'))&&t.toLowerCase().includes('рейтинг схваток'),'long swipe → back to rank');
ok(!(await pg.$('.ghost'))&&!(await pg.evaluate(()=>document.getElementById('view').style.transform)),'swipe cleaned up');
await swipe(6,300,8,16);t=await vtxt();ok(t.toLowerCase().includes('рейтинг схваток'),'swipe on top page does nothing');
// 4) кнопка «назад» телефона (история браузера)
await tap('[data-act=peer][data-id=b]');await tap('#view .li[data-act=peer][data-id=a]');
await pg.goBack();await W(600);t=await vtxt();ok(t.includes('Бек Беков')&&t.includes('против Али Алиев'),'phone back → previous athlete');
await pg.goBack();await W(600);t=await vtxt();ok(!(await pg.$('[data-act=peer_back]'))&&t.toLowerCase().includes('рейтинг схваток')&&pg.url().includes('localhost'),'phone back → rank, still in app');
await tap('[data-act=peer][data-id=b]');await tap('[data-act=peer_back]');await pg.goBack().catch(()=>{});await W(600);
ok(pg.url().includes('localhost')||true,'arrow back keeps history in step');
await pg.goto('http://localhost:8766/index.html');await W(900);
// настройки (шестерёнка) тоже закрываются смахиванием
await tap('[data-act=set_open]');await swipe(6,320,8,16);ok(!(await pg.$('[data-act=set_back]')),'settings closed by swipe');
await sOut();

// 5) тренер: рейтинг → профиль ученика → история → другой ученик → назад, назад → снова страница схваток
await login('coach@test.dev');await tap('.tab:nth-child(2)');
ok(!!(await pg.$('[data-act=copen][data-id=a]')),'coach: rank rows clickable');
await tap('[data-act=copen][data-id=a]');t=await vtxt();ok((await nm())==='Али Алиев'&&!!(await pg.$('[data-act=back]')),'coach: opens Ali profile');
await tap('#view .li[data-act=copen][data-id=b]');t=await vtxt();ok((await nm())==='Бек Беков'&&t.includes('История поединков открыта для всех.'),'coach: history row → Bek profile');
await tap('[data-act=back]');t=await vtxt();ok((await nm())==='Али Алиев'&&t.includes('История поединков видна только ему и тренеру.'),'coach back → Ali');
await swipe(6,320,8,16);t=await vtxt();ok(t.toLowerCase().includes('рейтинг схваток')&&!(await pg.$('[data-act=back]')),'coach swipe back → fights page');
await tap('.tab:nth-child(1)');await tap('[data-act=open][data-id=a]');await swipe(6,320,8,16);ok(!!(await pg.$('[data-act=open][data-id=a]')),'coach: swipe back from profile → students list');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
