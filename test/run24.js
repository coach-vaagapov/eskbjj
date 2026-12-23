// Рейтинг вместе с вызовами, удаление истории поединков тренера, плавные переходы.
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const pg=await ctx.newPage();
await pg.clock.install({time:new Date('2026-12-23T12:00:00')});
pg.on('pageerror',e=>errs.push(e.message));
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};const W=ms=>pg.waitForTimeout(ms||650);
const vtxt=()=>pg.evaluate(()=>document.getElementById('view').innerText.replace(/\u00a0/g,' ').replace(/\s*\n\s*/g,' | '));
const docs=()=>pg.evaluate(()=>__mock.dump().docs);
const login=async e=>{await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.click('[data-act=a_login]');await W(1000)};
const tab=async v=>{await pg.click(`#bnav .bt[data-v=${v}]`);await W()};
await pg.goto('http://localhost:8766/index.html');
await pg.evaluate(()=>{localStorage.clear();localStorage.setItem('bjjlang','ru');const docs={},users={};
 docs['people/coach']={name:'Khamzat Vagapov',belt:'Коричневый',w:85,ach:[],ph:0,coach:true,hp:true};
 for(let i=0;i<11;i++){docs['people/s'+i]={name:'Спортсмен '+String.fromCharCode(1040+i),belt:'Белый',w:70+i,ach:[],ph:0,uid:i?null:'u0',un:''};docs['private/s'+i]={g:'e',pays:[]}}
 [['s0','s1','s0','sub','gi'],['coach','s0','coach','sub','gi'],['s2','coach','s2','pts','nogi'],['coach','s1','coach','pts','gi']].forEach((r,i)=>{docs['results/r'+i]={id:'r'+i,a:r[0],b:r[1],w:r[2],m:r[3],f:r[4],d:'2026-12-0'+(i+1),ta:2,tb:0,ts:1000+i}});
 docs['challenges/w']={from:'s3',to:'coach',st:'withdrawn',by:'s3',wst:'approved',why:'болею',d:'2026-12-10',at:1765400000000,f:'gi'};
 docs['challenges/open']={from:'s4',to:'coach',st:'sent',d:'2026-12-22',at:Date.now()-1e6,f:'gi',fd:'2026-12-24'};
 docs['fights/state']={v:'{}'};docs['coach/gym']={v:'{}'};docs['roster/main']={list:[]};
 docs['users/u0']={first:'С',last:'А',un:'s0',email:'s@t.dev',pid:'s0',st:'ok',at:1,prog:'grp'};
 users['s@t.dev']={uid:'u0',email:'s@t.dev',pass:'secret1',verified:true};users['coach@test.dev']={uid:'uc',email:'coach@test.dev',pass:'secret1',verified:true};
 localStorage.setItem('eskguide_u0','1');localStorage.setItem('eskmock',JSON.stringify({docs,users,cur:null}))});
await pg.reload();await W(1200);
// 1) ученик: один список
await login('s@t.dev');
ok((await pg.$$eval('#bnav .bt',L=>L.map(b=>b.dataset.v).join()))==='inbox,rank,chat,me','menu: 4 tabs, no separate challenges');
await tab('rank');
const rows=()=>pg.$$eval('#rkcard [data-rk]',L=>L.map(e=>({id:e.dataset.rk,rk:!!e.querySelector('.rk'),btn:!!e.querySelector('[data-act=c_new]')})));
let R=await rows();ok(R.length===8,'first 8 shown');await pg.click('#rkcard [data-act=frt]');await W();R=await rows();
ok(R.length===12,'everyone in one list '+R.length);const lastRk=R.map(x=>x.rk).lastIndexOf(true),firstNo=R.findIndex(x=>!x.rk);ok(firstNo>lastRk,'those with a record are on top');
ok(R.every(x=>x.id==='s0'?!x.btn:x.btn||x.id==='coach'),'challenge button on every row except mine');
ok((await vtxt()).includes('Пока без схваток'),'group without fights is labelled');
await pg.click('#rkcard [data-rk=s7] [data-act=c_new]');await W();ok(!!(await pg.$('#csheet .sh')),'sheet opens from the ranking');
await pg.click('#csheet [data-act=c_fmt][data-v=gi]');await pg.click('#csheet [data-act=c_send]');await W(800);
ok(Object.values(await docs()).some(d=>d.from==='s0'&&d.to==='s7'&&d.st==='sent'),'challenge sent');ok(!(await pg.$('.shx')),'closed sheet leaves nothing behind');
ok((await vtxt()).includes('Мои вызовы'),'my challenge shown above the ranking');
// 2) вызов со страницы спортсмена и переходы
await pg.click('#rkcard [data-rk=s5] [data-act=peer]');await W();ok(!!(await pg.$('#view [data-act=c_new][data-id=s5]')),'challenge from athlete page');
await pg.click('#view [data-act=c_new]');await W();ok(!!(await pg.$('#csheet .sh')),'sheet on athlete page');await pg.click('#csheet .x');await W();
const y0=await pg.evaluate(()=>scrollY);await pg.click('[data-act=peer_back]');await W(800);
ok(await pg.evaluate(()=>!document.querySelector('.ghost')&&document.getElementById('view').className===''&&getComputedStyle(document.getElementById('view')).clipPath==='none'),'transition cleaned up');
for(const v of ['me','chat','inbox','rank','me','rank'])await pg.click(`#bnav .bt[data-v=${v}]`);await W();ok((await vtxt()).startsWith('Рейтинг')&&!(await pg.$('.ghost')),'fast tab switching is fine');
const ptsS0=await pg.$eval('#rkcard [data-rk=s0] .ptsv b',e=>e.textContent);
await tab('me');await pg.click('[data-act=a_out]');await W();
// 3) тренер: обнулить только у себя, вернуть
await login('coach@test.dev');await tab('coach');let t=await vtxt();ok(t.includes('3-1-0')&&t.includes('Удалить историю моих поединков'),'coach record before');
await pg.click('[data-act=chd][data-v=ask]');await W();t=await vtxt();ok(t.includes('Только у меня')&&t.includes('Полностью, и у соперников'),'two options');
await pg.click('[data-act=chd][data-v=me]');await W();ok(+((await docs())['people/coach'].hcut||0)===0,'nothing happens before confirmation');
await pg.click('[data-act=chd_go][data-v=me]');await W();t=await vtxt();let D=await docs();
ok(t.includes('0-0-0')&&Object.keys(D).filter(k=>k.startsWith('results/')).length===4,'coach 0-0-0, fights of students kept');
await tab('fight');const cr=await pg.evaluate(()=>{const e=document.querySelector('#rkcard [data-rk=s1] .rk2');return e&&e.textContent});ok(cr==='0-2-0','opponent record unchanged '+cr);
ok(!(await pg.$('#rkcard [data-rk=coach] .rk')),'coach moved out of the ranked part');
await tab('coach');await pg.click('[data-act=chd_undo]');await W();ok((await vtxt()).includes('3-1-0'),'undo brings the history back');
// 4) удалить полностью: три подтверждения
await pg.click('[data-act=chd][data-v=ask]');await W();await pg.click('[data-act=chd][data-v=all]');await W();ok((await vtxt()).includes('удалено записей: 4'),'count shown');
await pg.click('[data-act=chd][data-v=all2]');await W();ok(Object.keys(await docs()).filter(k=>k.startsWith('results/')).length===4,'still nothing deleted');
await pg.click('[data-act=chd_go][data-v=all]');await W(900);D=await docs();
ok(JSON.stringify(Object.keys(D).filter(k=>k.startsWith('results/')))==='["results/r0"]','only the coach fights deleted');
ok(!D['challenges/w']&&!!D['challenges/open'],'finished challenges deleted, the open one stays');
ok(Object.keys(D).filter(k=>k.startsWith('people/')).length===12&&(await vtxt()).includes('0-0-0'),'students untouched, coach 0-0-0');
await pg.click('[data-act=a_out]');await W();await login('s@t.dev');await tab('rank');
ok(ptsS0==='7'&&(await pg.$eval('#rkcard [data-rk=s0] .ptsv b',e=>e.textContent))==='6','student points recalculated '+ptsS0+' → 6');
ok(!(await pg.$('[data-act^=chd]')),'students have no delete button');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
