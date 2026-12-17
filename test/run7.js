// Чат как в WhatsApp: «печатает…», часы → одна галочка → две серые (доставлено) → две синие (прочитано).
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const errs=[];const ctx=await br.newContext({viewport:{width:390,height:844}});
const A=await ctx.newPage(),B=await ctx.newPage();require('./compat')(A);
for(const [n,p] of [['coach',A],['student',B]]){p.on('pageerror',e=>errs.push(n+': '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(n+' console '+m.text())})}
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};const W=(p,ms)=>p.waitForTimeout(ms||400);
const txt=p=>p.evaluate(()=>document.body.innerText.replace(/\u00a0/g,' '));
const lastTick=p=>p.evaluate(()=>{const L=[...document.querySelectorAll('#chatbox .msg.me')];const m=L[L.length-1];if(!m)return null;const s=m.querySelector('svg.tk');return s?{label:s.getAttribute('aria-label'),read:s.classList.contains('rd'),paths:s.querySelectorAll('path').length}:null});
const signup=async(p,f,l,u,e)=>{await p.click('[data-act=a_view][data-v=signup]');await p.fill('#a_f',f);await p.fill('#a_l',l);await p.fill('#a_u',u);await p.fill('#a_e',e);await p.fill('#a_p','secret1');await p.click('[data-act=a_signup]');await W(p,700)};
await A.goto('http://localhost:8766/index.html');await A.evaluate(()=>{localStorage.clear();localStorage.setItem('bjjlang','ru')});await A.reload();await W(A);
await signup(A,'K','V','k','coach@test.dev');await A.evaluate(()=>__mock.verify('coach@test.dev'));await A.click('[data-act=a_vdone]');await W(A,700);
await A.click('.tab:nth-child(3)');await W(A);
const [fc]=await Promise.all([A.waitForEvent('filechooser'),A.click('[data-act=imp]')]);await fc.setFiles('test/imp.json');await W(A,1000);
await B.goto('http://localhost:8766/index.html');await W(B,700);
await signup(B,'Али','Алиев','ali','ali@test.dev');await B.click('[data-act=a_sel][data-id=a]');await B.click('[data-act=a_pick]');await W(B,500);
await A.click('.tab:nth-child(4)');await W(A,500);await A.click('[data-act=lnk_ok]');await W(A,800);
await W(B,800);await B.click('[data-act=guide_ok]');await W(B);
ok((await txt(B)).includes('Профиль'),'student inside');
// оба открывают чат
await B.click('.tab:nth-child(4)');await W(B);
await A.click('.tab:nth-child(1)');await W(A);await A.click('[data-act=open][data-id=a]');await W(A);await A.click('.card:has-text("Аккаунт ученика") [data-act=chat_open]');await W(A);
ok((await txt(A)).includes('Чат: Али Алиев'),'coach chat open');
// ученик печатает
await B.click('#msg');await B.keyboard.type('Здравствуйте, тренер',{delay:30});await W(A,900);
let t=await txt(A);ok(t.includes('печатает…')&&await A.evaluate(()=>!!document.querySelector('#chatbox .msg.typ .dots')),'coach sees typing');
await A.screenshot({path:'test/c_typing.png',fullPage:true});
ok((await B.inputValue('#msg'))==='Здравствуйте, тренер','student text kept while screen updates');
await B.click('[data-act=send]');await W(B,900);
ok((await B.inputValue('#msg'))==='','field cleared after send');
t=await txt(A);ok(t.includes('Здравствуйте, тренер')&&!t.includes('печатает…'),'message arrived, typing gone');
let k=await lastTick(B);ok(k&&k.read&&k.label==='Прочитано','student sees blue ticks (coach reading) '+JSON.stringify(k));
await B.screenshot({path:'test/c_read.png',fullPage:true});
// тренер уходит из чата: следующее сообщение — «доставлено»
await A.click('[data-act=chat_back]');await W(A);
await B.fill('#msg','Завтра опоздаю на 10 минут');await B.click('[data-act=send]');await W(B,900);
k=await lastTick(B);ok(k&&!k.read&&k.label==='Доставлено'&&k.paths===2,'two grey ticks when delivered '+JSON.stringify(k));
t=await txt(A);ok(/новых: 1/.test(t),'coach unread counter');
await B.screenshot({path:'test/c_deliv.png',fullPage:true});
await A.click('[data-act=chat_open][data-id=a]');await W(A,900);
k=await lastTick(B);ok(k&&k.read,'blue after coach opens chat');
// тренер печатает и отвечает
await A.click('#msg');await A.keyboard.type('Хорошо',{delay:40});await W(B,900);
t=await txt(B);ok(t.includes('Тренер печатает…'),'student sees coach typing');
await B.screenshot({path:'test/c_typing_s.png',fullPage:true});
await A.click('[data-act=send]');await W(A,900);
k=await lastTick(A);ok(k&&k.read,'coach message read by student (chat open)');
// «печатает» исчезает само, если человек перестал печатать
await B.click('#msg');await B.keyboard.type('Ещё вопрос',{delay:30});await W(A,800);ok((await txt(A)).includes('печатает…'),'typing again');
await W(A,7000);ok(!(await txt(A)).includes('печатает…'),'typing disappears after pause');
// ученик ушёл с вкладки чата — поле очищается, «печатает» стирается
await B.fill('#msg','');await W(A,800);
// только отправлено (одна галочка): получатель ещё не открывал приложение — проверяем на чистом сообщении без отметок
const d=await A.evaluate(()=>__mock.dump().docs['chat/a']);ok(d&&d.sRead>0&&d.cRead>0&&d.sDel>0&&d.cDel>0,'chat marks saved '+JSON.stringify(d));
await A.evaluate(()=>__mock.setDoc('chat/a',{cT:0,cDel:0,cRead:0,sT:0,sDel:0,sRead:0}));
await A.click('[data-act=chat_back]');await W(A,300);
await B.evaluate(()=>{const m=document.querySelector('#msg');m.value='Проверка';});
await B.click('[data-act=send]');await W(B,700);
const d2=await A.evaluate(()=>__mock.dump().docs['chat/a']);ok(d2.cDel>0,'coach app marks delivered');
console.log('ERRORS',JSON.stringify(errs));await br.close()})();
