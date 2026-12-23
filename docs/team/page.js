// Страница для гостей: тренер, спортсмены и их регалии, адрес зала, запись на тренировку.
// Берёт только открытую часть базы (show): имя, пояс, регалии, фото. Рекордов, посещаемости, веса и оплат там нет.
(function(){
const L={
tr:{sub:'Brezilya Jiu-Jitsu · <b>Eskişehir</b>',coach:'Antrenör',team:'Sporcular',ach:'Dereceler ve başarılar',none:'Henüz derece eklenmedi.',n:n=>n+' derece',place:{'1':'Birincilik','2':'İkincilik','3':'Üçüncülük','0':'Katılım'},belts:['Beyaz','Mavi','Mor','Kahverengi','Siyah'],belt:b=>b+' kuşak',
 gym:'Salon',map:'Haritada aç',copy:'Adresi kopyala',copied:'Kopyalandı',join:'ANTRENMANA KAYIT OL',how:'Hangi antrenman?',grp:'Grup antrenmanı',ind:'Bireysel antrenman',days:['Salı','Perşembe','Cumartesi'],wa:'WhatsApp’tan yaz',ig:'Instagram’dan yaz',close:'Kapat',
 msg:k=>'Merhaba! ESKBJJ '+(k==='grp'?'grup':'bireysel')+' antrenmanına kayıt olmak istiyorum.',app:'Zaten öğrenci misin? <a href="../">Uygulamaya gir</a>',soon:'Sporcu listesi yakında burada olacak.',err:'Liste yüklenemedi. İnterneti kontrol edip sayfayı yenile.',load:'Yükleniyor…'},
ru:{sub:'Бразильское джиу-джитсу · <b>Эскишехир</b>',coach:'Тренер',team:'Спортсмены',ach:'Регалии и достижения',none:'Регалий пока нет.',n:n=>'регалий: '+n,place:{'1':'1 место','2':'2 место','3':'3 место','0':'Участие'},belts:['Белый','Синий','Фиолетовый','Коричневый','Чёрный'],belt:b=>b+' пояс',
 gym:'Зал',map:'Открыть на карте',copy:'Скопировать адрес',copied:'Скопировано',join:'ЗАПИСАТЬСЯ НА ТРЕНИРОВКУ',how:'Какая тренировка?',grp:'Групповая',ind:'Индивидуальная',days:['Вторник','Четверг','Суббота'],wa:'Написать в WhatsApp',ig:'Написать в Instagram',close:'Закрыть',
 msg:k=>'Здравствуйте! Хочу записаться на '+(k==='grp'?'групповую':'индивидуальную')+' тренировку ESKBJJ.',app:'Уже занимаетесь у нас? <a href="../">Войти в приложение</a>',soon:'Список спортсменов скоро появится.',err:'Не получилось загрузить список. Проверьте интернет и обновите страницу.',load:'Загрузка…'},
en:{sub:'Brazilian Jiu-Jitsu · <b>Eskişehir</b>',coach:'Coach',team:'Athletes',ach:'Titles and achievements',none:'No titles yet.',n:n=>n+(n===1?' title':' titles'),place:{'1':'1st place','2':'2nd place','3':'3rd place','0':'Took part'},belts:['White','Blue','Purple','Brown','Black'],belt:b=>b+' belt',
 gym:'Gym',map:'Open in maps',copy:'Copy address',copied:'Copied',join:'SIGN UP FOR TRAINING',how:'Which training?',grp:'Group',ind:'Individual',days:['Tuesday','Thursday','Saturday'],wa:'Message on WhatsApp',ig:'Message on Instagram',close:'Close',
 msg:k=>'Hello! I would like to sign up for '+(k==='grp'?'group':'individual')+' training at ESKBJJ.',app:'Already training with us? <a href="../">Open the app</a>',soon:'The athlete list will appear here soon.',err:'Could not load the list. Check your connection and refresh the page.',load:'Loading…'}};
const GYM={n:'FIRTINA GYM',a:'Şarhöyük, Yumrukaya Sk. No:4/A, 26230 Tepebaşı/Eskişehir'},WA='79380232005',IG='eskbjj';
const TIMES={grp:[[0,1,2],'18:30–20:00'],ind:[[0,1],'20:00–21:00']};
const B=['Белый','Синий','Фиолетовый','Коричневый','Чёрный'],BC=['#f4f4f4','#2f6fd0','#7b3fb5','#7a4a24','#111'];
const $=s=>document.querySelector(s),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
let lg=store('eskteamlang');if(!L[lg]){const n=(navigator.language||'').slice(0,2).toLowerCase();lg=L[n]?n:n==='kk'||n==='uk'||n==='be'||n==='ce'?'ru':'tr'}
let D=null,PH={},state='load',open=null,prog='';const t=()=>L[lg];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,EZ='cubic-bezier(.32,.72,0,1)';
const CH='<svg viewBox="0 0 8 14" aria-hidden="true"><path d="M1 1l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ini=n=>String(n||'').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();
const av=(o,n)=>{const p=PH[o.id];return `<span class="av" style="width:${n}px;height:${n}px;font-size:${Math.round(n*.36)}px">${p?`<img src="${esc(p)}" alt="">`:esc(ini(o.n))}</span>`};
const belt=b=>{const i=B.indexOf(b);return i<0?'':`<span class="belt mu"><i style="background:${BC[i]}"></i>${esc(t().belt(t().belts[i]))}</span>`};
const ORD={'1':0,'2':1,'3':2,'0':3},sortA=a=>(a||[]).slice().sort((x,y)=>(ORD[x.p]??3)-(ORD[y.p]??3)||String(y.y||'').localeCompare(String(x.y||'')));
const achL=a=>a&&a.length?`<ul class="ach">${sortA(a).map(x=>`<li><span class="pl">${t().place[x.p]||t().place['0']}</span><span class="tt">${esc(x.t)}</span>${x.y?`<span class="y">${esc(x.y)}</span>`:''}</li>`).join('')}</ul>`:'';
function render(){
  document.documentElement.lang=lg;$('#sub').innerHTML=t().sub;$('#join').textContent=t().join;
  $('#lang').innerHTML=['tr','ru','en'].map(l=>`<button data-l="${l}" lang="${l}" aria-pressed="${l===lg}">${l.toUpperCase()}</button>`).join('');
  const c=D&&D.coach,ls=D?D.list:[];
  $('#main').innerHTML=(c?`<h2>${t().coach}</h2><section class="card coach"><div class="r">${av({id:'coach',n:c.n},84)}<div><div class="nm">${esc(c.n)}</div>${belt(c.b)}</div></div>${achL(c.a)}</section>`:'')
  +`<h2>${t().team}</h2>`+(ls.length?`<section class="card list">${ls.map(s=>`<button class="ath" data-id="${esc(s.id)}">${av(s,50)}<span class="sp"><b>${esc(s.n)}</b>${belt(s.b)}</span><span class="cnt">${s.a.length?t().n(s.a.length):''}${CH}</span></button>`).join('')}</section>`:`<section class="card mu">${state==='load'?t().load:state==='err'?t().err:t().soon}</section>`)
  +`<h2>${t().gym}</h2><section class="card loc"><h3>${GYM.n}</h3><address class="mu">${esc(GYM.a)}</address><div class="acts"><a class="b p" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(GYM.n+', '+GYM.a)}">${t().map}</a><button class="b g" id="copy">${t().copy}</button></div></section>
  <p class="foot"><a href="https://instagram.com/${IG}" target="_blank" rel="noopener">@${IG}</a><br>${t().app}</p>`;
}
function sheet(up){
  const el=$('#sheet');if(!open){el.innerHTML='';document.body.classList.remove('lock');return}
  const head=h=>`<div class="shh"><h2>${h}</h2><button class="x" data-x aria-label="${t().close}">×</button></div>`;let h='';
  if(open==='join'){const k=TIMES[prog],m=prog?encodeURIComponent(t().msg(prog)):'';
    h=head(t().how)+`<div class="ch">${['grp','ind'].map(p=>`<button data-p="${p}" aria-pressed="${p===prog}">${t()[p]}</button>`).join('')}</div>${k?`<div class="sched"><div>${k[0].map(i=>`<div class="day"><span>${t().days[i]}</span><b>${k[1]}</b></div>`).join('')}</div><a class="b p w" target="_blank" rel="noopener" href="https://wa.me/${WA}?text=${m}">${t().wa}</a><a class="b g w" style="margin-top:8px" target="_blank" rel="noopener" href="https://ig.me/m/${IG}">${t().ig}</a></div>`:''}`}
  else{const s=D&&D.list.find(x=>x.id===open);if(!s){open=null;return sheet()}
    h=`<div class="shh"><div class="who" style="flex:1">${av(s,92)}<div><h2>${esc(s.n)}</h2>${belt(s.b)}</div></div><button class="x" data-x aria-label="${t().close}">×</button></div><h3 style="margin:18px 0 4px">${t().ach}</h3>${achL(s.a)||`<p class="mu">${t().none}</p>`}`}
  el.innerHTML=`<div class="ov" data-x></div><div class="sh" role="dialog" aria-modal="true">${h}</div>`;document.body.classList.add('lock');
  if(up&&!RM&&el.animate){$('.sh').animate([{transform:'translateY(100%)'},{transform:'none'}],{duration:480,easing:EZ});$('.ov').animate([{opacity:0},{opacity:1}],{duration:300})}
}
function show(v,push){open=v;prog='';if(push)history.pushState({o:v},'',v==='join'?'#join':'#'+encodeURIComponent(v));sheet(true);const x=$('#sheet .x');if(x)x.focus({preventScroll:true})}
function close(){if(!open)return;const done=()=>{open=null;sheet();if(location.hash){if(history.state&&history.state.o)history.back();else history.replaceState(null,'',location.pathname+location.search)}};
  const s=$('.sh');if(RM||!s||!s.animate)return done();$('.ov').animate([{opacity:1},{opacity:0}],{duration:240,fill:'forwards'});s.animate([{transform:'none'},{transform:'translateY(105%)'}],{duration:260,easing:'cubic-bezier(.4,0,.8,.4)',fill:'forwards'}).onfinish=done}
addEventListener('popstate',()=>{open=null;sheet()});
addEventListener('keydown',e=>{if(e.key==='Escape')close()});
document.addEventListener('click',e=>{const q=s=>e.target.closest(s);let b;
  if((b=q('[data-l]'))){lg=b.dataset.l;store('eskteamlang',lg);render()}
  else if((b=q('.ath')))show(b.dataset.id,true);
  else if(q('#join'))show('join',true);
  else if((b=q('[data-p]'))){prog=b.dataset.p;sheet();const s=$('.sched');if(s&&!RM&&s.animate)s.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:360,easing:EZ})}
  else if(q('[data-x]'))close();
  else if((b=q('#copy'))&&navigator.clipboard)navigator.clipboard.writeText(GYM.n+', '+GYM.a).then(()=>{b.textContent=t().copied;setTimeout(()=>{b.textContent=t().copy},1600)},()=>{});
});
render();
const F=(self.ESK||{}).firebase||{};
fetch(`https://firestore.googleapis.com/v1/projects/${F.projectId}/databases/(default)/documents/show?pageSize=300&key=${F.apiKey}`).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(j=>{
  (j.documents||[]).forEach(d=>{const id=d.name.split('/').pop(),f=d.fields||{};if(id==='main'&&f.v)D=JSON.parse(f.v.stringValue);else if(id.startsWith('ph_')&&f.d&&/^data:image\//.test(f.d.stringValue))PH[id.slice(3)]=f.d.stringValue});
  state='ok';render();
  let h='';try{h=decodeURIComponent(location.hash.slice(1))}catch(e){}if(h&&h!=='join'&&D&&D.list.some(s=>s.id===h)&&!open)show(h);
}).catch(e=>{console.error(e);state='err';render()});
if(location.hash==='#join')show('join');
})();
