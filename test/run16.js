// Суперсхватки: формат Gi/No-Gi, дата, вызов до 17:00, не больше 2 в день, отдых 2 тренировки, реванш, история поединков.
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844}});const pg=await ctx.newPage();require('./compat')(pg);
await pg.clock.install({time:new Date('2026-12-15T10:00:00')}); // вторник, тренировочный день
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};const W=ms=>pg.waitForTimeout(ms||400);
const txt=()=>pg.evaluate(()=>document.body.innerText.replace(/\u00a0/g,' '));const dump=()=>pg.evaluate(()=>__mock.dump().docs);
const signup=async(f,l,u,e)=>{await pg.click('[data-act=a_view][data-v=signup]');await pg.fill('#a_f',f);await pg.fill('#a_l',l);await pg.fill('#a_u',u);await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.click('[data-act=a_signup]');await W(600)};
const login=async e=>{await pg.fill('#a_e',e);await pg.fill('#a_p','secret1');await pg.click('[data-act=a_login]');await W(700)};
const cOut=async()=>{await pg.click('.tab:nth-child(3)');await W();await pg.click('[data-act=a_out]');await W(500)};
const sOut=async()=>{await pg.click('[data-act=set_open]');await W();await pg.click('[data-act=a_out]');await W(500)};
const chal=async()=>Object.entries(await dump()).filter(([k])=>k.startsWith('challenges/')).map(([k,v])=>Object.assign({id:k.slice(11)},v));
const duel=async()=>{await pg.click('.tab:nth-child(3)');await W()};
await pg.goto('http://localhost:8766/index.html');await pg.evaluate(()=>{localStorage.clear();localStorage.setItem('bjjlang','ru')});await pg.reload();await W();
await signup('K','V','k','coach@test.dev');await pg.evaluate(()=>__mock.verify('coach@test.dev'));await pg.click('[data-act=a_vdone]');await W(700);
await pg.click('.tab:nth-child(3)');await W();
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act=imp]')]);await fc.setFiles('test/imp.json');await W(1000);
await cOut();
for(const [f,l,u,e,id] of [['Али','Алиев','ali','ali@test.dev','a'],['Бек','Беков','bek','bek@test.dev','b'],['Вахид','Вахидов','vah','vah@test.dev','c']]){await signup(f,l,u,e);await pg.click(`[data-act=a_sel][data-id=${id}]`);await pg.click('[data-act=a_pick]');await W(400);await pg.click('[data-act=a_out]');await W(500)}
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();for(let i=0;i<3;i++){await pg.click('[data-act=lnk_ok]');await W(400)}await cOut();

// 1) форма вызова: формат обязателен, дата, вызов после 17:00, лимит 2 в день
await login('ali@test.dev');await pg.click('[data-act=guide_ok]');await W();await duel();
await pg.click('[data-act=c_new][data-id=b]');await W();let t=await txt();
ok(!!(await pg.$('.sh [data-act=c_fmt][data-v=gi]'))&&!!(await pg.$('.sh [data-act=c_fmt][data-v=nogi]'))&&t.includes('Как хочешь провести схватку?')&&t.includes('Дата схватки: вт, 15.12.26'),'sheet pops up: Gi/No-Gi + date today (before 17:00)');
await pg.screenshot({path:'test/sf_form.png',fullPage:true});
await pg.click('[data-act=c_send]');await W();t=await txt();ok((await chal()).length===0&&t.includes('Выбери формат: Gi или No-Gi.'),'format required');
await pg.clock.setSystemTime(new Date('2026-12-15T18:00:00'));await pg.click('.sh button.g[data-act=c_back]');await pg.click('[data-act=c_new][data-id=b]');await W();t=await txt();
ok(t.includes('Дата схватки: чт, 17.12.26'),'after 17:00 → next training');
await pg.clock.setSystemTime(new Date('2026-12-15T10:00:00'));
await pg.evaluate(()=>{__mock.setDoc('challenges/zz1',{from:'x1',to:'x2',st:'approved',d:'2026-12-14',fd:'2026-12-15',at:1});__mock.setDoc('challenges/zz2',{from:'x3',to:'x4',st:'accepted',d:'2026-12-14',fd:'2026-12-15',at:1})});await W(500);
await pg.click('.sh button.g[data-act=c_back]');await pg.click('[data-act=c_new][data-id=b]');await W();t=await txt();
ok(t.includes('Дата схватки: чт, 17.12.26')&&t.includes('На вт, 15.12.26 уже назначены 2 суперсхватки'),'day full → next training');
await pg.evaluate(()=>{__mock.setDoc('challenges/zz1',{from:'x1',to:'x2',st:'cancelled',d:'2026-12-14',fd:'2026-12-15',at:1});__mock.setDoc('challenges/zz2',{from:'x3',to:'x4',st:'declined',d:'2026-12-14',fd:'2026-12-15',at:1})});await W(500);
await pg.click('.sh button.g[data-act=c_back]');await pg.click('[data-act=c_new][data-id=b]');await W();
await pg.click('[data-act=c_fmt][data-v=nogi]');await W(200);t=await txt();ok(t.includes('Дата схватки: вт, 15.12.26'),'slots free again');
await pg.click('[data-act=c_send]');await W(500);
let C=(await chal()).filter(c=>c.from==='a');ok(C.length===1&&C[0].f==='nogi'&&C[0].fd==='2026-12-15'&&C[0].st==='sent','challenge saved with No-Gi + date');
t=await txt();ok(t.includes('No-Gi · вт, 15.12.26'),'my calls show format/date');await sOut();

// 2) Бек принимает, тренер подтверждает, табло открывается в No-Gi, Бек побеждает болевым
await login('bek@test.dev');await pg.click('[data-act=guide_ok]');await W();await duel();t=await txt();
ok(t.includes('Али Алиев')&&t.includes('No-Gi · вт, 15.12.26'),'incoming shows format/date');
await pg.click('[data-act=c_resp][data-v=accepted]');await W(500);t=await txt();ok(t.includes('Схватка назначена на вт, 15.12.26'),'accept toast with date');
C=await chal();ok(C.find(c=>c.from==='a').fd==='2026-12-15','fd kept on accept');await sOut();
await login('coach@test.dev');await pg.click('.tab:nth-child(4)');await W();t=await txt();ok(t.includes('Али Алиев')&&t.includes('No-Gi · вт, 15.12.26'),'coach inbox shows format/date');
await pg.click('[data-act=ch_set][data-v=approved]');await W(400);
await pg.click('.tab:nth-child(2)');await W();t=await txt();ok(t.includes('Сегодня')&&t.includes('No-Gi · вт, 15.12.26'),'fights page: today + format');
await pg.click('.card:has-text("Вызовы на схватку") [data-act=bout]');await W(500);
ok(!!(await pg.$('[data-act=bfmt][data-v=nogi].on')),'scoreboard opens in No-Gi');
await pg.click('[data-act=win][data-id=b]');await pg.click('[data-act=how][data-v=sub]');await W(600);
C=await chal();const D0=await dump();const R1=Object.values(D0).find(x=>x&&x.k==='a|b'&&x.m==='sub'&&x.d==='2026-12-15');
ok(C.find(c=>c.from==='a').st==='done'&&R1&&R1.w==='b'&&R1.f==='nogi','done: Bek wins by sub in No-Gi');
await pg.click('[data-act=bback]');await W();await cOut();

// 3) отдых: Али не может вызывать, но может реванш; Бек отдыхает без реванша
await login('ali@test.dev');await duel();t=await txt();
ok(t.includes('Ты боролся в суперсхватке 15.12.26')&&t.includes('бросать вызовы можно с вт, 22.12.26')&&t.includes('Ты проиграл Бек Беков'),'Ali rest card + rematch hint');
let btns=await pg.evaluate(()=>[...document.querySelectorAll('[data-act=c_new]')].map(b=>b.dataset.id+(b.dataset.rm?':rm':'')));ok(JSON.stringify(btns)==='["b:rm"]','Ali: only rematch button '+JSON.stringify(btns));
await pg.screenshot({path:'test/sf_rest.png',fullPage:true});await sOut();
await login('bek@test.dev');await duel();t=await txt();btns=await pg.evaluate(()=>[...document.querySelectorAll('[data-act=c_new]')].length);
ok(t.includes('Ты боролся в суперсхватке 15.12.26')&&!t.includes('Ты проиграл')&&btns===0,'Bek rests, no buttons');await sOut();

// 4) Вахид видит, что Бек отдыхает, вызывает его на дату после отдыха
await login('vah@test.dev');await pg.click('[data-act=guide_ok]');await W();await duel();t=await txt();
ok(t.includes('боролся 15.12.26 · свободен с вт, 22.12.26'),'Vahid sees rest of opponents');
await pg.click('[data-act=c_new][data-id=b]');await W();t=await txt();
ok(t.includes('Дата схватки: вт, 22.12.26')&&t.includes('Бек Беков боролся в суперсхватке 15.12.26 и отдыхает 2 тренировки'),'Vahid form: date after rest + note');
await pg.click('[data-act=c_fmt][data-v=gi]');await pg.click('[data-act=c_send]');await W(500);
C=await chal();ok(C.some(c=>c.from==='c'&&c.to==='b'&&c.fd==='2026-12-22'&&c.f==='gi'),'Vahid challenge on 22.12');await sOut();

// 5) реванш: Али на ближайшую тренировку (чт 17.12)
await login('ali@test.dev');await duel();await pg.click('[data-act=c_new][data-id=b]');await W();t=await txt();
ok(t.includes('Дата схватки: чт, 17.12.26')&&t.includes('Реванш за поражение 15.12.26'),'rematch form: next training');
await pg.click('[data-act=c_fmt][data-v=gi]');await pg.click('[data-act=c_send]');await W(500);
C=await chal();const rmc=C.find(c=>c.rm);ok(rmc&&rmc.from==='a'&&rmc.to==='b'&&rmc.rof===R1.id&&rmc.fd==='2026-12-17'&&rmc.f==='gi','rematch saved');
t=await txt();ok(t.includes('Реванш')&&t.includes('Gi · чт, 17.12.26'),'rematch shown in my calls');await sOut();

// 6) Бек принимает оба: реванш 17.12, Вахид после отдыха от реванша (чт 24.12)
await login('bek@test.dev');await duel();t=await txt();ok(t.includes('Реванш'),'Bek sees rematch label');
await pg.screenshot({path:'test/sf_bek_in.png',fullPage:true});
await pg.click(`[data-act=c_resp][data-id="${rmc.id}"][data-v=accepted]`);await W(500);
const vc=(await chal()).find(c=>c.from==='c');await pg.click(`[data-act=c_resp][data-id="${vc.id}"][data-v=accepted]`);await W(500);
C=await chal();ok(C.find(c=>c.rm).fd==='2026-12-17'&&C.find(c=>c.from==='c').fd==='2026-12-24','accepted dates: rematch 17.12, Vahid 24.12 :: '+C.map(c=>c.from+'>'+c.to+':'+c.fd).join(','));
t=await txt();ok(t.indexOf('чт, 17.12.26')<t.indexOf('чт, 24.12.26'),'my fights sorted by date');

// 7) история: по умолчанию скрыта, переключатель в профиле
await pg.click('.tab:nth-child(1)');await W();await pg.click('[data-act=peer][data-id=a]');await W();t=await txt();
ok(t.includes('Али Алиев')&&t.includes('Это скрытый профиль'),'Ali history hidden for Bek');
await pg.click('[data-act=peer_back]');await W();
await pg.click('.tab:nth-child(2)');await W();t=await txt();ok(t.includes('Показывать мою историю поединков всем')&&t.includes('Сейчас историю видят только ты и тренер.'),'toggle in own profile');
await pg.click('[data-act=hp_tg]');await W(500);let D1=await dump();ok(D1['people/b'].hp===true,'hp saved');t=await txt();ok(t.includes('Историю видят все спортсмены.'),'toggle on text');
await sOut();
await login('ali@test.dev');await pg.click('.tab:nth-child(1)');await W();await pg.click('[data-act=peer][data-id=b]');await W();t=await txt();
ok(t.includes('Бек Беков')&&t.includes('против Али Алиев')&&t.includes('Победа · болевой'),'Bek history visible to Ali');
await pg.screenshot({path:'test/sf_peer.png',fullPage:true});
await pg.click('[data-act=peer_back]');await W();await pg.click('[data-act=peer][data-id=a]');await W();t=await txt();ok(!t.includes('Это скрытый профиль')&&t.includes('Поражение · болевой'),'own history always visible');
await pg.click('.tab:nth-child(3)');await W();t=await txt();ok(!t.includes('Это скрытый профиль'),'tab switch closes peer view');await sOut();
await login('coach@test.dev');await pg.click('[data-act=open][data-id=a]');await W();t=await txt();ok(t.includes('История поединков видна только ему и тренеру.'),'coach sees privacy state');
await pg.click('[data-act=back]').catch(()=>{});
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
