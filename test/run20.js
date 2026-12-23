// Общий чат «FIRTINA GYM BJJ», нижнее меню тренера, рекомендации для вызова (вес, возраст, пояс).
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844}});const pg=await ctx.newPage();
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};const W=ms=>pg.waitForTimeout(ms||400);
const vtxt=()=>pg.evaluate(()=>document.getElementById('view').innerText.replace(/\u00a0/g,' '));
const dump=()=>pg.evaluate(()=>__mock.dump().docs);
const gm=async()=>Object.entries(await dump()).filter(([k])=>k.startsWith('gmsg/')).map(([k,v])=>Object.assign({id:k.slice(5)},v)).sort((a,b)=>a.at-b.at);
const signup=async(f,l,u,e)=>{await pg.click('[data-act=a_view][data-v=signup]');await pg.fill('#a_f',f);await pg.fill('#a_l',l);await pg.fill('#a_u',u);await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.click('[data-act=a_signup]');await W(600)};
const login=async e=>{await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.click('[data-act=a_login]');await W(800)};
const cOut=async()=>{await pg.click('#bnav .bt[data-v=coach]');await W();await pg.click('[data-act=a_out]');await W(500)};
const sOut=async()=>{await pg.click('#bnav .bt[data-v=me]');await W();await pg.click('[data-act=a_out]');await W(500)};
await pg.goto('http://localhost:8766/index.html');await pg.evaluate(()=>{localStorage.clear();localStorage.setItem('bjjlang','ru')});await pg.reload();await W();
await signup('K','V','k','coach@test.dev');await pg.evaluate(()=>__mock.verify('coach@test.dev'));await pg.click('[data-act=a_vdone]');await W(700);

// 1) нижнее меню тренера
const nav=await pg.$$eval('#bnav .bt',L=>L.map(b=>b.dataset.v+':'+b.querySelector('.bl').innerText.trim()+':'+!!b.querySelector('.bi svg')));
ok(JSON.stringify(nav)===JSON.stringify(['st:Ученики:true','fight:Схватки:true','inbox:Входящие:true','coach:Тренер:true']),'coach bottom menu '+JSON.stringify(nav));
ok(!(await pg.$('#tabs .tab'))&&!!(await pg.$('#gear [data-act=sset]')),'coach: no top tabs, gear for settings');
await pg.click('#bnav .bt[data-v=coach]');await W();
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act=imp]')]);await fc.setFiles('test/imp.json');await W(1000);
// ещё ученики для проверки рекомендаций (возраст хранится только у тренера)
await pg.evaluate(()=>{const P=(id,n,b,w,age)=>{__mock.setDoc('people/'+id,{name:n,belt:b,w});__mock.setDoc('private/'+id,{g:'o',pays:[],age})};
  P('d','Дауд Д','Белый',70,40);P('e','Ерлан Е','Белый',71,25);P('f','Фарид Ф','Чёрный',95,25);P('g','Гусейн Г','Синий',69,26);P('h','Хасан Х','Белый',75,24);P('i','Ислам И','Фиолетовый',60,30);
  const a=__mock.dump().docs['private/a']||{};__mock.setDoc('private/a',Object.assign({},a,{age:25}))});
await W(2000);let D=await dump();const F=JSON.parse(D['fights/state'].v);
ok(F.rec&&JSON.stringify(F.rec.a)===JSON.stringify(['e','h','g','b','d']),'coach app computes 5 closest for Ali '+JSON.stringify(F.rec&&F.rec.a));
await cOut();
for(const [f,l,u,e,id] of [['Али','Алиев','ali','ali@test.dev','a'],['Бек','Беков','bek','bek@test.dev','b']]){await signup(f,l,u,e);await pg.click(`[data-act=a_sel][data-id=${id}]`);await pg.click('[data-act=a_pick]');await W(400);await pg.click('[data-act=a_out]');await W(500)}
await login('coach@test.dev');await pg.click('#bnav .bt[data-v=inbox]');await W();await pg.click('[data-act=lnk_ok]');await W(400);await pg.click('[data-act=lnk_ok]');await W(400);

// 2) тренер пишет в общий чат
ok(!!(await pg.$('[data-act=chat_open][data-id=__grp]')),'coach inbox: group chat row');
await pg.click('[data-act=chat_open][data-id=__grp]');await W();let t=await vtxt();ok(t.includes('FIRTINA GYM BJJ')&&t.includes('Участников: 3'),'group chat open, 3 members');
await pg.fill('#gmsg','Всем привет! Завтра спарринги');await pg.click('[data-act=gsend]');await W(500);
let G=await gm();ok(G.length===1&&G[0].pid==='coach'&&G[0].tx==='Всем привет! Завтра спарринги','coach message saved');
await pg.click('[data-act=chat_back]');await W();await cOut();

// 3) Бек: список чатов, непрочитанные, ответ в общий чат
await login('bek@test.dev');await pg.click('[data-act=guide_ok]');await W();
ok(await pg.$eval('#bnav .bt[data-v=chat] .cnt',e=>e.innerText)==='1','chat tab badge: 1 unread in group');
await pg.click('#bnav .bt[data-v=chat]');await W();t=await vtxt();
ok(t.includes('FIRTINA GYM BJJ')&&t.includes('Khamzat Vagapov: Всем привет')&&t.includes('ТРЕНЕР')&&t.includes('Лично можно переписываться только с тренером'),'chat list: group + coach');
const rows=await pg.$$eval('#view .si.chr',L=>L.map(r=>r.dataset.act));ok(JSON.stringify(rows)==='["schat_g","schat_c"]','only two chats: group and coach');
await pg.click('[data-act=schat_g]');await W();t=await vtxt();ok(t.includes('Всем привет! Завтра спарринги')&&t.includes('ТРЕНЕР')&&!(await pg.$('[data-act=gdel]')),'student sees message, cannot delete');
await pg.fill('#gmsg','Я буду!');await pg.click('[data-act=gsend]');await W(500);G=await gm();ok(G.length===2&&G[1].pid==='b'&&G[1].tx==='Я буду!','student message saved');
await pg.click('[data-act=chat_back]');await W();ok(!(await pg.$('#bnav .bt[data-v=chat] .cnt')),'read: badge cleared');
await pg.click('[data-act=schat_c]');await W();ok((await vtxt()).includes('Чат с тренером')&&!!(await pg.$('#msg')),'coach private chat still there');
await pg.click('[data-act=chat_back]');await W();await sOut();

// 4) Али: рекомендации и общий чат
await login('ali@test.dev');await pg.click('[data-act=guide_ok]');await W();
ok(await pg.$eval('#bnav .bt[data-v=chat] .cnt',e=>e.innerText)==='2','Ali: 2 unread in group');
await pg.click('#bnav .bt[data-v=rank]');await W();await pg.click('#rkcard [data-act=frt]');await W();t=await vtxt();
const ids=await pg.$$eval('#rkcard [data-rk]:not(.mine) [data-act=peer]',L=>L.map(e=>e.dataset.id));
ok(t.includes('Подходит тебе')&&JSON.stringify(ids.slice(0,5))===JSON.stringify(['b','e','h','g','d']),'recommended first (with a record on top) '+JSON.stringify(ids));
ok(ids.length===9&&['c','f','i','coach'].every(x=>ids.slice(5).includes(x)),'then all others, anyone can be challenged');
await pg.screenshot({path:'test/rec_duel.png',fullPage:true});
await pg.click('#bnav .bt[data-v=chat]');await W();await pg.click('[data-act=schat_g]');await W();t=await vtxt();ok(t.includes('Бек Беков')&&t.includes('Я буду!'),'Ali sees Bek in group');
await pg.screenshot({path:'test/group_chat.png'});
await sOut();

// 5) тренер видит ответ и удаляет сообщение (два нажатия)
await login('coach@test.dev');t=await pg.$eval('#bnav .bt[data-v=inbox]',e=>e.innerText);ok(/\d/.test(t),'coach inbox badge');
await pg.click('#bnav .bt[data-v=inbox]');await W();t=await vtxt();ok(t.includes('Бек Беков: Я буду!'),'coach chat list shows last group message');
await pg.click('[data-act=chat_open][data-id=__grp]');await W();
const bid=(await gm())[1].id;await pg.click(`[data-act=gdel][data-id="${bid}"]`);await W();ok((await vtxt()).includes('Точно удалить?')&&(await gm()).length===2,'first tap asks');
await pg.click(`[data-act=gdel][data-id="${bid}"]`);await W(500);ok((await gm()).length===1,'second tap deletes');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
