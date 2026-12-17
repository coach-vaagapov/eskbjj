// Тренер: вызывает учеников (окно Gi/No-Gi, дата, отдых, реванш), ставит своё фото; значок «ТРЕНЕР» у имени тренера на трёх языках.
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844}});const pg=await ctx.newPage();require('./compat')(pg);
await pg.clock.install({time:new Date('2026-12-15T10:00:00')});
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};const W=ms=>pg.waitForTimeout(ms||400);
const vtxt=()=>pg.evaluate(()=>document.getElementById('view').innerText.replace(/\u00a0/g,' '));const txt=()=>pg.evaluate(()=>document.body.innerText.replace(/\u00a0/g,' '));
const dump=()=>pg.evaluate(()=>__mock.dump().docs);
const chal=async()=>Object.entries(await dump()).filter(([k])=>k.startsWith('challenges/')).map(([k,v])=>Object.assign({id:k.slice(11)},v));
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

// 1) профиль тренера: значок, фото, блок «Мои суперсхватки»
await pg.click('.tab:nth-child(3)');await W();let t=await vtxt();
ok(t.includes('ТРЕНЕР')&&!!(await pg.$('#view .ctag svg')),'coach profile: bold badge with icon');
ok(t.includes('МОИ СУПЕРСХВАТКИ')||t.toLowerCase().includes('мои суперсхватки'),'coach: "Мои суперсхватки" card');
await pg.setInputFiles('#cphf','test/icon.png');await W(900);let D=await dump();
ok(D['photos/coach']&&D['photos/coach'].d&&D['people/coach'].ph>0,'coach photo saved');
ok(!!(await pg.$('#view .card label.avw img')),'coach photo shown in profile');

// 2) тренер вызывает Али из своего блока: окно Gi/No-Gi
await pg.click('#view [data-act=c_new][data-id=a]');await W();t=await txt();
ok(t.includes('Вызов: Али Алиев')&&t.includes('Как хотите провести схватку?')&&t.includes('Дата схватки: вт, 15.12.26'),'coach: sheet with Gi/No-Gi and date');
await pg.screenshot({path:'test/c_sheet.png'});
await pg.click('.sh [data-act=c_fmt][data-v=gi]');await pg.click('.sh [data-act=c_send]');await W(500);
let C=await chal();ok(C.length===1&&C[0].from==='coach'&&C[0].to==='a'&&C[0].f==='gi'&&C[0].fd==='2026-12-15'&&C[0].st==='sent','coach challenge saved');
t=await vtxt();ok(t.includes('Али Алиев')&&t.includes('ждёт ответа соперника · Gi · вт, 15.12.26'),'coach: my calls list');
// и Бека из его профиля
await pg.click('.tab:nth-child(1)');await W();await pg.click('[data-act=open][data-id=b]');await W();
ok(!!(await pg.$('#view [data-act=c_new][data-id=b]')),'student profile: challenge button for coach');
await pg.click('#view [data-act=c_new][data-id=b]');await W();await pg.click('.sh [data-act=c_fmt][data-v=nogi]');await pg.click('.sh [data-act=c_send]');await W(500);
C=await chal();ok(C.some(c=>c.from==='coach'&&c.to==='b'&&c.f==='nogi'),'coach challenge from profile');t=await vtxt();ok(t.includes('Вызов уже есть'),'profile shows challenge exists');
await pg.click('[data-act=back]');await W();await cOut();

// 3) Али: видит вызов от тренера со значком, принимает — сразу подтверждено
await login('ali@test.dev');await pg.click('[data-act=guide_ok]');await W();await pg.click('.tab:nth-child(3)');await W();t=await vtxt();
ok(t.includes('Khamzat Vagapov')&&t.includes('ТРЕНЕР')&&t.includes('Gi · вт, 15.12.26'),'student sees coach challenge with badge');
const coachRow=await pg.$('#view .li:has([data-act=peer][data-id=coach]) img');ok(!!coachRow,'coach photo in challenge list');
await pg.screenshot({path:'test/c_student_in.png',fullPage:true});
await pg.click('[data-act=c_resp][data-v=accepted]');await W(500);
C=await chal();const ca=C.find(c=>c.to==='a');ok(ca.st==='approved'&&ca.fd==='2026-12-15','accepting coach challenge → confirmed at once');
t=await txt();ok(t.includes('Схватка назначена на вт, 15.12.26')&&t.includes('подтверждена тренером'),'student: fight confirmed');
await pg.click('.tab:nth-child(4)');await W();t=await vtxt();ok(t.includes('Khamzat Vagapov')&&t.includes('ТРЕНЕР')&&!!(await pg.$('#view .row img')),'chat header: coach photo, name, badge');
await pg.click('[data-act=lang][data-v=en]');await W();t=await vtxt();ok(t.includes('COACH'),'badge in English: COACH');
await pg.click('[data-act=lang][data-v=tr]');await W();t=await vtxt();ok(t.includes('ANTRENÖR'),'badge in Turkish: ANTRENÖR');
await pg.click('[data-act=lang][data-v=ru]');await W();await sOut();

// 4) тренер проводит схватку и побеждает; потом отдых тренера и реванш для Али
await login('coach@test.dev');await pg.click('.tab:nth-child(3)');await W();t=await vtxt();ok(t.includes('Али Алиев')&&t.includes('Сегодня')&&t.includes('подтверждена тренером · Gi · вт, 15.12.26'),'coach card: agreed fight today');
await pg.click('.tab:nth-child(2)');await W();await pg.click('.card:has-text("Вызовы на схватку") [data-act=bout]');await W(500);
ok(!!(await pg.$('[data-act=bfmt][data-v=gi].on')),'scoreboard in Gi');
const ids=await pg.evaluate(()=>[...document.querySelectorAll('[data-act=win]')].map(b=>b.dataset.id));
await pg.click('[data-act=win][data-id=coach]');await pg.click('[data-act=how][data-v=pts]');await W(600);
C=await chal();ok(C.find(c=>c.to==='a').st==='done','fight done '+JSON.stringify(ids));
await pg.click('[data-act=bback]');await W();
let rk=await pg.evaluate(()=>{const c=[...document.querySelectorAll('.card')].find(c=>/рейтинг схваток/i.test(c.innerText));return c?c.innerText:''});ok(/Khamzat Vagapov\s*ТРЕНЕР/.test(rk),'rank: coach name with badge');
await pg.click('.tab:nth-child(3)');await W();t=await vtxt();ok(t.includes('Вы боролись в суперсхватке 15.12.26')&&!(await pg.$('#view [data-act=c_new]')),'coach rests: no challenge buttons');
await cOut();
await login('ali@test.dev');await pg.click('.tab:nth-child(3)');await W();
ok(!!(await pg.$('[data-act=c_new][data-id=coach][data-rm="1"]')),'Ali can call a rematch against the coach');
await pg.click('[data-act=c_new][data-id=coach]');await W();t=await txt();ok(t.includes('Реванш: Khamzat Vagapov')&&t.includes('Дата схватки: чт, 17.12.26'),'rematch sheet vs coach');
await pg.click('.sh button.g[data-act=c_back]');await W();await sOut();

// 5) тренер удаляет фото
await login('coach@test.dev');await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=cphdel]');await W(700);D=await dump();
ok(!D['photos/coach']&&!D['people/coach'].ph,'coach photo deleted');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
