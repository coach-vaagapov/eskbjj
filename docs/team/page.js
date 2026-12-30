// Страница для гостей: тренер, спортсмены и их регалии, адрес зала, запись на тренировку.
// Берёт только открытую часть базы (show): имя, пояс, регалии, фото. Рекордов, посещаемости, веса и оплат там нет.
(function(){
const L={
tr:{sub:'Brezilya Jiu-Jitsu · <b>Eskişehir</b>',coach:'Antrenör',team:'Sporcular',ach:'Dereceler ve başarılar',none:'Henüz derece eklenmedi.',n:n=>n+' derece',place:{'1':'Birincilik','2':'İkincilik','3':'Üçüncülük','0':'Katılım'},belts:['Beyaz','Mavi','Mor','Kahverengi','Siyah'],belt:b=>b+' kuşak',
 gym:'Salon',map:'Haritada aç',copy:'Adresi kopyala',copied:'Kopyalandı',join:'ANTRENMANA KAYIT OL',how:'Hangi antrenman?',grp:'Grup antrenmanı',ind:'Bireysel antrenman',days:['Salı','Perşembe','Cumartesi'],wa:'WhatsApp’tan yaz',ig:'Instagram’dan yaz',close:'Kapat',
 form:'Başvuru formunu doldur',or:'veya hemen yaz',ft:'Başvuru formu',photo:'Profil fotoğrafı ekle',photo2:'Fotoğrafı değiştir',opt:'isteğe bağlı',fn:'Ad',ln:'Soyad',age:'Yaş',kg:'Kilo kategorisi',kgp:'Seç',bl:'Kuşak',nov:'yeni başlayan',tel:'WhatsApp numarası',telh:'Antrenör buradan cevap yazacak. 18 yaşından küçüksen velinin numarasını yaz.',go:'ANTRENMAN YAPMAK İSTİYORUM',priv:'Bu formu sadece antrenör görür.',send:'Gönderiliyor…',done:'Başvurun gönderildi!',donet:n=>n+', antrenör başvurunu inceleyecek ve WhatsApp’tan yazacak.',ok:'Tamam',back:'Geri',e_n:'En az 2 harf yaz.',e_a:'4 ile 100 arasında bir tam sayı yaz.',e_w:'Kilo kategorini seç.',e_t:'Numarayı ülke koduyla yaz, örneğin +90 5xx xxx xx xx.',e_ph:'Bu fotoğraf açılamadı. Başka bir tane dene.',e_net:'Gönderilemedi. İnterneti kontrol edip tekrar dene ya da WhatsApp’tan yaz.',
 msg:k=>'Merhaba! ESKBJJ '+(k==='grp'?'grup':'bireysel')+' antrenmanına kayıt olmak istiyorum.',app:'Zaten öğrenci misin? <a href="../">Uygulamaya gir</a>',soon:'Sporcu listesi yakında burada olacak.',err:'Liste yüklenemedi. İnterneti kontrol edip sayfayı yenile.',load:'Yükleniyor…'},
ru:{sub:'Бразильское джиу-джитсу · <b>Эскишехир</b>',coach:'Тренер',team:'Спортсмены',ach:'Регалии и достижения',none:'Регалий пока нет.',n:n=>'регалий: '+n,place:{'1':'1 место','2':'2 место','3':'3 место','0':'Участие'},belts:['Белый','Синий','Фиолетовый','Коричневый','Чёрный'],belt:b=>b+' пояс',
 gym:'Зал',map:'Открыть на карте',copy:'Скопировать адрес',copied:'Скопировано',join:'ЗАПИСАТЬСЯ НА ТРЕНИРОВКУ',how:'Какая тренировка?',grp:'Групповая',ind:'Индивидуальная',days:['Вторник','Четверг','Суббота'],wa:'Написать в WhatsApp',ig:'Написать в Instagram',close:'Закрыть',
 form:'Заполнить анкету',or:'или сразу напишите',ft:'Анкета',photo:'Добавить фото профиля',photo2:'Заменить фото',opt:'по желанию',fn:'Имя',ln:'Фамилия',age:'Возраст',kg:'Весовая категория',kgp:'Выберите',bl:'Пояс',nov:'новичок/начинающий',tel:'Телефон (WhatsApp)',telh:'Сюда тренер напишет ответ. Если вам меньше 18 лет, укажите телефон родителя.',go:'ХОЧУ ТРЕНИРОВАТЬСЯ',priv:'Анкету увидит только тренер.',send:'Отправляем…',done:'Анкета отправлена!',donet:n=>n+', тренер посмотрит анкету и напишет вам в WhatsApp.',ok:'Хорошо',back:'Назад',e_n:'Напишите хотя бы 2 буквы.',e_a:'Укажите целое число от 4 до 100.',e_w:'Выберите весовую категорию.',e_t:'Укажите номер с кодом страны, например +90 5xx xxx xx xx.',e_ph:'Это фото не открылось. Попробуйте другое.',e_net:'Не отправилось. Проверьте интернет и нажмите ещё раз или напишите в WhatsApp.',
 msg:k=>'Здравствуйте! Хочу записаться на '+(k==='grp'?'групповую':'индивидуальную')+' тренировку ESKBJJ.',app:'Уже занимаетесь у нас? <a href="../">Войти в приложение</a>',soon:'Список спортсменов скоро появится.',err:'Не получилось загрузить список. Проверьте интернет и обновите страницу.',load:'Загрузка…'},
en:{sub:'Brazilian Jiu-Jitsu · <b>Eskişehir</b>',coach:'Coach',team:'Athletes',ach:'Titles and achievements',none:'No titles yet.',n:n=>n+(n===1?' title':' titles'),place:{'1':'1st place','2':'2nd place','3':'3rd place','0':'Took part'},belts:['White','Blue','Purple','Brown','Black'],belt:b=>b+' belt',
 gym:'Gym',map:'Open in maps',copy:'Copy address',copied:'Copied',join:'SIGN UP FOR TRAINING',how:'Which training?',grp:'Group',ind:'Individual',days:['Tuesday','Thursday','Saturday'],wa:'Message on WhatsApp',ig:'Message on Instagram',close:'Close',
 form:'Fill in the form',or:'or message right away',ft:'Application form',photo:'Add a profile photo',photo2:'Change photo',opt:'optional',fn:'First name',ln:'Last name',age:'Age',kg:'Weight class',kgp:'Choose',bl:'Belt',nov:'beginner',tel:'Phone (WhatsApp)',telh:'The coach will reply here. If you are under 18, give a parent’s number.',go:'I WANT TO TRAIN',priv:'Only the coach will see this form.',send:'Sending…',done:'Your form has been sent!',donet:n=>n+', the coach will look at it and message you on WhatsApp.',ok:'OK',back:'Back',e_n:'Enter at least 2 letters.',e_a:'Enter a whole number from 4 to 100.',e_w:'Choose your weight class.',e_t:'Enter the number with country code, e.g. +90 5xx xxx xx xx.',e_ph:'This photo could not be opened. Try another one.',e_net:'Could not send. Check your connection and try again, or message on WhatsApp.',
 msg:k=>'Hello! I would like to sign up for '+(k==='grp'?'group':'individual')+' training at ESKBJJ.',app:'Already training with us? <a href="../">Open the app</a>',soon:'The athlete list will appear here soon.',err:'Could not load the list. Check your connection and refresh the page.',load:'Loading…'}};
const GYM={n:'FIRTINA GYM',a:'Şarhöyük, Yumrukaya Sk. No:4/A, 26230 Tepebaşı/Eskişehir'},WA='79380232005',IG='eskbjj';
const TIMES={grp:[[0,1,2],'18:30–20:00'],ind:[[0,1],'20:00–21:00']};
const B=['Белый','Синий','Фиолетовый','Коричневый','Чёрный'],BC=['#f4f4f4','#2f6fd0','#7b3fb5','#7a4a24','#111'];
const $=s=>document.querySelector(s),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
let lg=store('eskteamlang');if(!L[lg]){const n=(navigator.language||'').slice(0,2).toLowerCase();lg=L[n]?n:n==='kk'||n==='uk'||n==='be'||n==='ce'?'ru':'tr'}
const CF=(self.ESK||{}).firebase||{};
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
    h=head(t().how)+`<div class="ch">${['grp','ind'].map(p=>`<button data-p="${p}" aria-pressed="${p===prog}">${t()[p]}</button>`).join('')}</div>${k?`<div class="sched"><div>${k[0].map(i=>`<div class="day"><span>${t().days[i]}</span><b>${k[1]}</b></div>`).join('')}</div><button class="b p w" data-form>${t().form}</button><p class="mu or">${t().or}</p><div class="two"><a class="b g" target="_blank" rel="noopener" href="https://wa.me/${WA}?text=${m}">WhatsApp</a><a class="b g" target="_blank" rel="noopener" href="https://ig.me/m/${IG}">Instagram</a></div></div>`:''}`}
  else if(open==='form')h=sent?doneH():formH(head);
  else{const s=D&&D.list.find(x=>x.id===open);if(!s){open=null;return sheet()}
    h=`<div class="shh"><div class="who" style="flex:1">${av(s,92)}<div><h2>${esc(s.n)}</h2>${belt(s.b)}</div></div><button class="x" data-x aria-label="${t().close}">×</button></div><h3 style="margin:18px 0 4px">${t().ach}</h3>${achL(s.a)||`<p class="mu">${t().none}</p>`}`}
  el.innerHTML=`<div class="ov" data-x></div><div class="sh" role="dialog" aria-modal="true">${h}</div>`;document.body.classList.add('lock');
  if(up&&!RM&&el.animate){$('.sh').animate([{transform:'translateY(100%)'},{transform:'none'}],{duration:480,easing:EZ});$('.ov').animate([{opacity:0},{opacity:1}],{duration:300})}
}
/* ---------- анкета: уходит тренеру во «Входящие», прочитать её может только он ---------- */
let V={belt:'Белый'},E={},sent=false,busy=false,leadId='';
/* весовые категории: 101 означает 100+ */
const KG=()=>`<label class="fl${E.kg?' er':''}"><span>${t().kg}</span><select id="f_kg" data-f="kg" ${E.kg?'aria-invalid="true" aria-describedby="e_kg"':''}><option value="">${t().kgp}</option>${[56,62,69,77,84,92,100,101].map(x=>`<option value="${x}" ${String(V.kg)===String(x)?'selected':''}>${x>100?'100+':x} ${lg==='ru'?'кг':'kg'}</option>`).join('')}</select>${E.kg?`<em id="e_kg">${t()[E.kg]}</em>`:''}</label>`;
const FLD=(k,type,mode,ac)=>`<label class="fl${E[k]?' er':''}"><span>${t()[k]}</span><input id="f_${k}" data-f="${k}" type="${type}" ${mode?`inputmode="${mode}"`:''} ${ac?`autocomplete="${ac}"`:'autocomplete="off"'} maxlength="${k==='tel'?24:k==='fn'||k==='ln'?40:5}" value="${esc(V[k]||'')}" ${E[k]?`aria-invalid="true" aria-describedby="e_${k}"`:''}>${E[k]?`<em id="e_${k}">${t()[E[k]]}</em>`:''}</label>`;
function formH(head){const L4=t();return head(L4.ft)+`<p class="chosen"><b>${L4[prog]}</b> · ${TIMES[prog][0].map(i=>L4.days[i]).join(', ')} · <span style="white-space:nowrap">${TIMES[prog][1]}</span></p>
<form id="lead" novalidate><label class="ph"><input type="file" id="f_ph" accept="image/*"><span class="av">${V.ph?`<img src="${esc(V.ph)}" alt="">`:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.2-2h6.6l1.2 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z M12 16.2a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>'}</span><span><b>${V.ph?L4.photo2:L4.photo}</b><i>${L4.opt}</i>${E.ph?`<em>${L4.e_ph}</em>`:''}</span></label>
${FLD('fn','text','','given-name')}${FLD('ln','text','','family-name')}<div class="two">${FLD('age','text','numeric')}${KG()}</div>
<fieldset class="bl"><legend>${L4.bl}</legend>${B.map((b,i)=>`<label><input type="radio" name="belt" value="${b}" ${V.belt===b?'checked':''}><i style="background:${BC[i]}"></i><span>${L4.belts[i]}${i?'':` <small>(${L4.nov})</small>`}</span></label>`).join('')}</fieldset>
${FLD('tel','tel','tel','tel')}<p class="mu hint">${L4.telh}</p>
<input class="hp" type="text" id="f_site" tabindex="-1" autocomplete="off" aria-hidden="true">
${E.net?`<p class="neterr" role="alert">${L4.e_net}</p>`:''}<button class="b p w goo" type="submit" ${busy?'disabled':''}>${busy?L4.send:L4.go}</button><p class="mu hint c">${L4.priv}</p><button class="b g w" type="button" data-back>${L4.back}</button></form>`}
const doneH=()=>`<div class="done"><div class="ck"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.8l4.6 4.6L19.5 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div><h2 tabindex="-1">${t().done}</h2><p class="mu">${esc(t().donet(V.fn||''))}</p><button class="b p w" data-x>${t().ok}</button></div>`;
/* фото: квадрат 360 px, не больше 150 КБ */
async function readPh(f){const u=URL.createObjectURL(f);try{const i=await new Promise((a,b)=>{const x=new Image();x.onload=()=>a(x);x.onerror=b;x.src=u});const w=i.naturalWidth,h=i.naturalHeight,k=Math.min(w,h),c=document.createElement('canvas');c.width=c.height=360;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,360,360);x.drawImage(i,(w-k)/2,h>w?(h-k)*.2:(h-k)/2,k,k,0,0,360,360);
  for(const q of [.84,.7,.5,.3]){const d=c.toDataURL('image/jpeg',q);if(d.length<150000)return d}throw new Error('big')}finally{URL.revokeObjectURL(u)}}
const num=s=>+String(s||'').trim().replace(',','.');
function check(){E={};const L2=s=>(String(s||'').match(/\p{L}/gu)||[]).length>=2,a=num(V.age),w=num(V.kg),d=String(V.tel||'').replace(/\D/g,'');
  if(!L2(V.fn))E.fn='e_n';if(!L2(V.ln))E.ln='e_n';if(!(a>=4&&a<=100&&a===Math.round(a)))E.age='e_a';if(!(w>=20&&w<=300))E.kg='e_w';if(d.length<10||d.length>15)E.tel='e_t';return !Object.keys(E).length}
const redraw=()=>{const y=($('.sh')||{}).scrollTop||0;sheet();const s=$('.sh');if(s)s.scrollTop=y};
async function sendLead(){if(busy)return;if(!check()){redraw();const x=$('[aria-invalid]');if(x)x.focus();return}
  if($('#f_site').value){sent=true;sheet();return}
  busy=true;redraw();if(!leadId)leadId=Date.now().toString(36)+Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>(x%36).toString(36)).join('');
  const S=v=>({stringValue:String(v)}),f={first:S(V.fn.trim()),last:S(V.ln.trim()),age:{integerValue:String(num(V.age))},w:{doubleValue:Math.round(num(V.kg)*10)/10},belt:S(V.belt),prog:S(prog),tel:S(V.tel.trim()),ph:S(V.ph||''),lg:S(lg),at:{integerValue:String(Date.now())}};
  try{const r=await fetch(`https://firestore.googleapis.com/v1/projects/${CF.projectId}/databases/(default)/documents/leads?documentId=${leadId}&mask.fieldPaths=at&key=${CF.apiKey}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:f})});
    if(!r.ok&&r.status!==409)throw new Error('lead '+r.status);
    const pu=(self.ESK||{}).pushUrl;if(pu)fetch(pu+'/lead',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:leadId}),keepalive:true}).catch(()=>{});
    busy=false;sent=true;sheet();const s=$('.sh');if(s)s.scrollTop=0;const h=$('.done h2');if(h)h.focus({preventScroll:true});
    if(!RM&&$('.ck').animate)$('.ck').animate([{transform:'scale(.4)',opacity:0},{transform:'scale(1.08)',opacity:1,offset:.6},{transform:'none'}],{duration:520,easing:EZ})}
  catch(e){console.error(e);busy=false;E={net:1};redraw()}}
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.f;if(k){V[k]=e.target.value;if(E[k]){delete E[k];const l=e.target.closest('.fl');l.classList.remove('er');e.target.removeAttribute('aria-invalid');const m=l.querySelector('em');if(m)m.remove()}}});
document.addEventListener('change',e=>{if(e.target.name==='belt')V.belt=e.target.value;else if(e.target.id==='f_ph'&&e.target.files[0])readPh(e.target.files[0]).then(d=>{V.ph=d;delete E.ph;redraw()},()=>{E.ph=1;redraw()})});
document.addEventListener('submit',e=>{if(e.target.id==='lead'){e.preventDefault();sendLead()}});
const swap=()=>{sheet();const s=$('.sh');if(s){s.scrollTop=0;if(!RM&&s.animate)[...s.children].forEach((c,i)=>c.animate([{opacity:0,transform:'translateX('+(open==='form'?26:-26)+'px)'},{opacity:1,transform:'none'}],{duration:340,delay:i*30,easing:EZ,fill:'backwards'}))}};
function show(v,push){open=v;prog='';if(sent){sent=false;leadId='';V={belt:'Белый'}}E={};if(push)history.pushState({o:v},'',v==='join'?'#join':'#'+encodeURIComponent(v));sheet(true);const x=$('#sheet .x');if(x)x.focus({preventScroll:true})}
function close(){if(!open)return;const done=()=>{open=null;sheet();if(location.hash){if(history.state&&history.state.o)history.back();else history.replaceState(null,'',location.pathname+location.search)}};
  const s=$('.sh');if(RM||!s||!s.animate)return done();$('.ov').animate([{opacity:1},{opacity:0}],{duration:240,fill:'forwards'});s.animate([{transform:'none'},{transform:'translateY(105%)'}],{duration:260,easing:'cubic-bezier(.4,0,.8,.4)',fill:'forwards'}).onfinish=done}
addEventListener('popstate',()=>{open=null;sheet()});
addEventListener('keydown',e=>{if(e.key==='Escape')close()});
document.addEventListener('click',e=>{const q=s=>e.target.closest(s);let b;
  if((b=q('[data-l]'))){lg=b.dataset.l;store('eskteamlang',lg);render()}
  else if((b=q('.ath')))show(b.dataset.id,true);
  else if(q('#join'))show('join',true);
  else if((b=q('[data-p]'))){prog=b.dataset.p;sheet();const s=$('.sched');if(s&&!RM&&s.animate)s.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:360,easing:EZ})}
  else if(q('[data-form]')){open='form';swap()}
  else if(q('[data-back]')){open='join';E={};swap()}
  else if(q('[data-x]'))close();
  else if((b=q('#copy'))&&navigator.clipboard)navigator.clipboard.writeText(GYM.n+', '+GYM.a).then(()=>{b.textContent=t().copied;setTimeout(()=>{b.textContent=t().copy},1600)},()=>{});
});
render();
const F=CF;
fetch(`https://firestore.googleapis.com/v1/projects/${F.projectId}/databases/(default)/documents/show?pageSize=300&key=${F.apiKey}`).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(j=>{
  (j.documents||[]).forEach(d=>{const id=d.name.split('/').pop(),f=d.fields||{};if(id==='main'&&f.v)D=JSON.parse(f.v.stringValue);else if(id.startsWith('ph_')&&f.d&&/^data:image\//.test(f.d.stringValue))PH[id.slice(3)]=f.d.stringValue});
  state='ok';render();
  let h='';try{h=decodeURIComponent(location.hash.slice(1))}catch(e){}if(h&&h!=='join'&&D&&D.list.some(s=>s.id===h)&&!open)show(h);
}).catch(e=>{console.error(e);state='err';render()});
if(location.hash==='#join')show('join');
})();
