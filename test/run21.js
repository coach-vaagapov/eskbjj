// Заставка с эмблемой ESKBJJ 3 секунды и запрет увеличения экрана.
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const pg=await ctx.newPage();
pg.on('pageerror',e=>errs.push(e.message));
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};
await pg.route('**/config.js',r=>r.fulfill({contentType:'application/javascript',body:"window.ESK={coachEmail:'coach@test.dev',firebase:{apiKey:'mock'}};"}));
await pg.goto('http://localhost:8766/index.html');await pg.evaluate(()=>{localStorage.clear();localStorage.setItem('bjjlang','ru')});
await pg.reload();await pg.waitForTimeout(1500);
let s=await pg.evaluate(()=>{const e=document.getElementById('splash');return e&&{vis:getComputedStyle(e).visibility,op:getComputedStyle(e).opacity,logo:!!e.querySelector('img'),txt:e.innerText,ready:!!document.getElementById('a_e')}});
ok(s&&s.vis==='visible'&&s.op==='1'&&s.logo&&s.txt.includes('ESKBJJ'),'splash with logo at 1.5 s');
ok(s&&s.ready,'app already prepared behind the splash');
await pg.screenshot({path:'test/splash.png'});
await pg.waitForTimeout(1300);ok(!!(await pg.$('#splash'))&&!(await pg.$('#splash.out')),'still there before 3 s');
await pg.waitForTimeout(1000);ok(!(await pg.$('#splash'))||!!(await pg.$('#splash.out')),'gone after 3 s');
await pg.waitForTimeout(500);ok(!(await pg.$('#splash')),'removed');
const m=await pg.evaluate(()=>({vp:document.querySelector('meta[name=viewport]').content,ta:getComputedStyle(document.documentElement).touchAction,fs:getComputedStyle(document.getElementById('a_e')).fontSize}));
ok(/maximum-scale=1/.test(m.vp)&&/user-scalable=no/.test(m.vp)&&m.ta==='manipulation','no zoom: viewport + touch-action '+JSON.stringify(m));
ok(m.fs==='16px','inputs 16px so iPhone does not zoom on focus');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
