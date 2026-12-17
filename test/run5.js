// Выгрузка данных: посещения и причины пропусков за всё время, а не только за загруженные месяцы.
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const br=await chromium.launch();const errs=[];const pg=await (await br.newContext({viewport:{width:390,height:844},acceptDownloads:true})).newPage();require('./compat')(pg);
await pg.clock.install({time:new Date('2026-12-17T16:00:00')});
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};const W=ms=>pg.waitForTimeout(ms||400);
await pg.goto('http://localhost:8766/index.html');await pg.evaluate(()=>{localStorage.clear();localStorage.setItem('bjjlang','ru')});await pg.reload();await W();
await pg.click('[data-act=a_view][data-v=signup]');await pg.fill('#a_f','K');await pg.fill('#a_l','V');await pg.fill('#a_u','k');await pg.fill('#a_e','coach@test.dev');await pg.fill('#a_p','secret1');await pg.click('[data-act=a_signup]');await W(500);
await pg.evaluate(()=>__mock.verify('coach@test.dev'));await pg.click('[data-act=a_vdone]');await W(700);
await pg.click('.tab:nth-child(3)');await W();
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act=imp]')]);await fc.setFiles('test/imp.json');await W(1000);
// старые месяцы, которых нет на экране тренера
await pg.evaluate(()=>{__mock.setDoc('att/a_2026-06-02',{pid:'a',d:'2026-06-02',s:0,t:'',st:'ok',by:'coach'});__mock.setDoc('attNote/a_2026-06-02',{pid:'a',d:'2026-06-02',r:'болел'});__mock.setDoc('att/b_2026-03-07',{pid:'b',d:'2026-03-07',s:1,t:'gi',st:'ok',by:'coach'})});
await pg.reload();await W(1000);await pg.click('.tab:nth-child(3)');await W();
const exp=async()=>{const [dl]=await Promise.all([pg.waitForEvent('download'),pg.click('[data-act=exp]')]);return JSON.parse(fs.readFileSync(await dl.path(),'utf8'))};
let J=await exp();const A=id=>J.S.st.find(s=>s.id===id).att;
ok(A('a').some(x=>x.d==='2026-06-02'&&x.s===0&&x.r==='болел'),'June absence with reason exported');
ok(A('b').some(x=>x.d==='2026-03-07'&&x.s===1&&x.t==='gi'),'March mark exported');
ok(A('a').some(x=>x.d==='2026-12-15')&&A('c').length===2,'December marks exported');
ok(A('a').every((x,i,L)=>!i||L[i-1].d<=x.d),'sorted by date');
ok(J.S.st.every(s=>new Set(s.att.map(x=>x.d)).size===s.att.length),'no duplicates');
fs.writeFileSync('test/exp5.json',JSON.stringify(J));
// восстановление из файла в пустую базу
await pg.evaluate(()=>{__mock.reset();localStorage.setItem('bjjlang','ru')});await pg.reload();await W();
await pg.click('[data-act=a_view][data-v=signup]');await pg.fill('#a_f','K');await pg.fill('#a_l','V');await pg.fill('#a_u','k');await pg.fill('#a_e','coach@test.dev');await pg.fill('#a_p','secret1');await pg.click('[data-act=a_signup]');await W(500);
await pg.evaluate(()=>__mock.verify('coach@test.dev'));await pg.click('[data-act=a_vdone]');await W(700);
await pg.click('.tab:nth-child(3)');await W();
const [fc2]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act=imp]')]);await fc2.setFiles('test/exp5.json');await W(1000);
const d=await pg.evaluate(()=>__mock.dump().docs);
ok(d['att/a_2026-06-02']&&d['attNote/a_2026-06-02'].r==='болел'&&d['att/b_2026-03-07'],'restore brings old months back');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
