const ICON='icon.png';
__I18N__
const LOCS={ru:'ru-RU',en:'en-GB',tr:'tr-TR'},LANGS=[['ru','RU'],['en','EN'],['tr','TR']];
let LG=(()=>{try{const l=localStorage.getItem('bjjlang');return D[l]?l:''}catch(e){return ''}})();
const t=(k,...a)=>{let v=D[LG||'ru'][k];if(v===undefined)v=D.ru[k];return typeof v==='function'?v(...a):v};
const loc=()=>LOCS[LG||'ru'];
const cap=s=>s?s.charAt(0).toLocaleUpperCase(loc())+s.slice(1):s;
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);
const pad=n=>String(n).padStart(2,'0');
const dkey=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>dkey(new Date());
const parse=k=>{const p=k.split('-').map(Number);return new Date(p[0],p[1]-1,p[2])};
const fmt=k=>{const p=k.split('-');return p[2]+'.'+p[1]+'.'+p[0].slice(2)};
const fmt4=k=>{const p=k.split('-');return p[2]+'.'+p[1]+'.'+p[0]};
function addMonth(k){const p=k.split('-').map(Number),x=new Date(p[0],p[1],1);x.setDate(Math.min(p[2],new Date(p[0],p[1]+1,0).getDate()));return dkey(x)}
const PR={v:2000,o:3500,e:0},GRP=['v','o','e'],BELTS=['Белый','Синий','Фиолетовый','Коричневый','Чёрный'];
const BC={'Белый':'#f2f2f2','Синий':'#2f6fd0','Фиолетовый':'#7b3fb5','Коричневый':'#7a4a24','Чёрный':'#111'};
const GN=g=>t('g_'+g),beltN=b=>{const i=BELTS.indexOf(b);return i<0?(b||'—'):t('belts')[i]};
const gOpts=sel=>GRP.map(g=>`<option value="${g}" ${g===sel?'selected':''}>${GN(g)} · ${g==='e'?t('free'):money(PR[g])}</option>`).join('');
/* два раздела: групповые (по месяцам) и индивидуальные (пакет занятий) */
const IND_DAYS=[2,4],GRP_DAYS=[2,4,6],PKG=10,PKG_PRICE=15000;
const isInd=s=>!!s&&s.prog==='ind';
const daysOf=s=>isInd(s)?IND_DAYS:GRP_DAYS;
const hdIdx=s=>daysOf(s).map(d=>(d+6)%7);
const progSel=s=>isInd(s)?'ind':(s.g||'o');
const pOpts=sel=>`<optgroup label="${esc(t('prog_grp'))}">${gOpts(sel)}</optgroup><optgroup label="${esc(t('prog_ind'))}"><option value="ind" ${sel==='ind'?'selected':''}>${t('prog_ind_s')} · ${t('pkg_opt')}</option></optgroup>`;
/* остаток пакета: пропуск списывает 1 занятие; каждые 2 пропуска подряд (соседние занятия по расписанию) списывают 1 */
function pkgInfo(s){
  const pk=(s.pays||[]).filter(p=>p.n),first=pk.reduce((a,p)=>!a||p.d<a?p.d:a,''),since=[s.ps||'',first].filter(Boolean).sort()[0]||'';
  const marks=(s.att||[]).filter(a=>(a.st||'ok')==='ok'&&a.d>=since).sort((a,b)=>a.d.localeCompare(b.d));
  const near=(a,b)=>{let d=parse(a);d.setDate(d.getDate()+1);const e=parse(b);while(d<e){if(IND_DAYS.includes(d.getDay()))return false;d.setDate(d.getDate()+1)}return true};
  let att=0,miss=0,charged=0,run=0,prev=null;const flush=()=>{charged+=Math.ceil(run/2);run=0};
  marks.forEach(a=>{if(a.s){flush();att++}else{miss++;if(run&&prev&&!prev.s&&near(prev.d,a.d))run++;else{flush();run=1}}prev=a});flush();
  const bought=pk.reduce((x,p)=>x+(+p.n||0),0);
  return{att,miss,charged,gift:miss-charged,bought,left:bought-att-charged,pk:pk.length,since}}
function pkgBadge(s){const I=pkgInfo(s);if(!I.pk&&I.left>=0)return[t('b_unpaid'),'r'];if(I.left<0)return[t('b_pkg_debt',-I.left),'r'];if(I.left===0)return[t('b_pkg_end'),'r'];return[t('b_pkg_left',I.left),I.left<=2?'o':'g']}
const money=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'\u00a0')+'\u00a0₺';
const pc=v=>LG==='tr'?'%'+v:v+'%';
const wdName=d=>cap(d.toLocaleDateString(loc(),{weekday:'long'}));
const wdShort=()=>Array.from({length:7},(_,i)=>cap(new Date(2024,0,1+i).toLocaleDateString(loc(),{weekday:'short'}).replace('.','')));
const TABS=['st','fight','coach'];
let S={st:[]},cur=null,flt='all',adding=false,delAsk=null,saveRef=null,loaded=false,t0=0,cm='',selD='',topM=today().slice(0,7),page='st',fMsg=[],fOpen=false,bout='',cv='main',hdel='',tMsg=0,topOpen=false,frOpen=false,srcOpen=false;
let rkQ=false,DBX=null,sq=Promise.resolve(),nav='',mem={},aT=0,shr=null,DSK=null;
const sc=()=>S.st.find(x=>x.id===cur);
const norm=o=>Object.assign({st:[]},o||{});
const go=m=>{nav=m};
const cmpN=(a,b)=>a.name.localeCompare(b.name,loc());
function toast(m){let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';document.body.appendChild(e)}e.textContent=m;e.className='on';clearTimeout(e._h);e._h=setTimeout(()=>{e.className='';e._h=setTimeout(()=>{e.textContent=''},400)},2800)}

/* ---------- язык ---------- */
function setLang(l){
  if(!D[l]||l===LG)return;LG=l;
  try{localStorage.setItem('bjjlang',l)}catch(e){}
  document.documentElement.lang=l;
  if(shr){shr.url&&URL.revokeObjectURL(shr.url);shr.url='';shr.png=null;buildShare()}
}

/* ---------- фото учеников ---------- */
let PH={},PHU={};
function d2b(d){const i=d.indexOf(','),bin=atob(d.slice(i+1)),u=new Uint8Array(bin.length);for(let k=0;k<bin.length;k++)u[k]=bin.charCodeAt(k);return new Blob([u],{type:d.slice(5,d.indexOf(';'))})}
function phURL(id){const p=PH[id];if(!p)return '';const k=id+'_'+p.t;if(PHU[k])return PHU[k];try{PHU[k]=URL.createObjectURL(d2b(p.d))}catch(e){PHU[k]=p.d}return PHU[k]}
function phDrop(id){Object.keys(PHU).forEach(k=>{if(k===id||k.startsWith(id+'_')){if(String(PHU[k]).startsWith('blob:'))URL.revokeObjectURL(PHU[k]);delete PHU[k]}})}
/* галочка: у ученика есть свой аккаунт (и у тренера) */
const vt=o=>o&&(o.uid||o.coach)?`<svg class="vt" viewBox="0 0 24 24" role="img" aria-label="${esc(t('verified'))}"><title>${esc(t('verified'))}</title><circle cx="12" cy="12" r="11"/><path d="M7 12.4l3.3 3.3L17 9"/></svg>`:'';
const ini=n=>String(n||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(w=>w.charAt(0).toLocaleUpperCase(loc())).join('')||'?';
function av(s,n){const u=s&&s.ph&&PH[s.id]?phURL(s.id):'';return `<span class="av" style="width:${n}px;height:${n}px;font-size:${Math.round(n*.36)}px">${u?`<img src="${u}" alt="">`:esc(ini(s&&s.name))}</span>`}
async function setPhoto(file,coach){
  const s=coach?CO():sc();if(!s||!file)return;const pid=coach?COACH:s.id;
  const url=URL.createObjectURL(file);
  try{
    const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=url});
    const w=img.naturalWidth,h=img.naturalHeight,k=Math.min(w,h),N=360,c=document.createElement('canvas');c.width=c.height=N;
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,N,N);
    x.drawImage(img,(w-k)/2,h>w?(h-k)*.2:(h-k)/2,k,k,0,0,N,N);
    const d=c.toDataURL('image/jpeg',.84),tt=Date.now();
    phDrop(pid);PH[pid]={t:tt,d};s.ph=tt;save();render();
  }catch(e){toast(t('ph_err'))}
  finally{URL.revokeObjectURL(url)}
}
/* ---------- оплата ---------- */
const paidD=s=>s.pays.filter(p=>!p.n).reduce((a,p)=>p.d>a?p.d:a,'');
function left(s){const p=paidD(s);return p?Math.round((parse(addMonth(p))-parse(today()))/864e5):null}
function badge(s){if(isInd(s))return pkgBadge(s);if(s.g==='e')return[GN('e'),'k'];const n=left(s);
  if(n===null)return[t('b_unpaid'),'r'];
  if(n<0)return[t('b_debt',-n),'r'];
  if(n===0)return[t('b_last'),'o'];
  return[t('b_days',n),n<=7?'o':'g'];
}

/* ---------- список ---------- */
function vList(){
  const all=S.st,fl=flt!=='all',ls=all.filter(s=>!fl||(flt==='ind'?isInd(s):!isInd(s)&&s.g===flt)).sort(cmpN);
  const pay=all.filter(s=>!isInd(s)&&s.g!=='e'),ind=all.filter(isInd).map(pkgInfo),debt=pay.filter(s=>{const n=left(s);return n===null||n<0}).length+ind.filter(I=>I.left<=0).length,soon=pay.filter(s=>{const n=left(s);return n!==null&&n>=0&&n<=7}).length+ind.filter(I=>I.left>0&&I.left<=2).length;
  const cnt=g=>all.filter(s=>!isInd(s)&&s.g===g).length,sum=ls.reduce((a,s)=>a+(isInd(s)?0:PR[s.g]||0),0);
  const ttl=fl?(flt==='ind'?t('prog_ind'):flt==='e'?GN('e')+' · '+t('free'):t('per_month',GN(flt),money(PR[flt]))):t('all_st'),gs=fl?flt:'v';
  return `<h1>${t('tab_st')}</h1>
${pushAsk()}<div class="card"><div class="stat"><div><div class="big">${all.length}</div><div class="mu">${t('n_students')}</div></div><div><div class="big" style="color:var(--rt)">${debt}</div><div class="mu">${t('unpaid')}</div></div><div><div class="big" style="color:var(--ot)">${soon}</div><div class="mu">${t('soon')}</div></div></div></div>
${flt==='ind'?'':topCard(ls)}
${adding?`<div class="card"><h2>${t('new_st')}</h2>
<input class="q" id="nn" placeholder="${esc(t('fullname'))}">
<div class="f"><select id="ng">${pOpts(gs)}</select><select id="nb">${BELTS.map(b=>`<option value="${b}">${beltN(b)}</option>`).join('')}</select></div>
<div class="f"><label class="lb">${t('weight')}<select id="nw">${wOpts('')}</select></label></div>
<div class="f"><label class="lb">${t('lastpay_q')}<input type="date" id="np"></label></div>
<div class="f"><button class="p" data-act="addSt">${t('add')}</button><button class="g" data-act="cancel">${t('cancel')}</button></div>
<div class="mu" style="margin-top:8px">${t('photo_hint')}</div></div>`:''}
<div class="card"><div class="row"><div class="sp"><h2 style="margin:0">${ttl}</h2><div class="mu">${flt==='ind'?t('ind_sched')+' · '+t('pkg_price_s'):t('total_m',money(sum))}</div></div><button class="g ${fl?'on':''}" data-act="fopen">${fl?t('filter_on',flt==='ind'?t('prog_ind_s'):GN(flt)):t('filter')}</button><button class="plus" data-act="add" title="${esc(t('add_title'))}">+</button></div>
${fOpen?`<div class="chips">${[['all',t('all_n',all.length)],...GRP.map(g=>[g,GN(g)+' ('+cnt(g)+')']),['ind',t('prog_ind_s')+' ('+all.filter(isInd).length+')']].map(x=>`<button class="chip ${x[0]===flt?'on':''}" data-act="flt" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>`:''}
${all.length>5?`<input class="q" id="q" placeholder="${esc(t('search'))}" style="margin-top:10px">`:''}
<div style="margin-top:6px">${ls.length?ls.map(s=>{const b=badge(s),p=paidD(s);return `<div class="si" data-act="open" data-id="${s.id}" data-n="${esc(s.name.toLowerCase())}">${av(s,42)}<div class="sp"><b>${esc(s.name)}</b>${vt(s)}<i class="bd" style="background:${BC[s.belt]||'#ccc'}"></i><div class="mu">${beltN(s.belt)}${s.w?' · '+wT(s.w)+' '+t('kg'):''}${rtxt(s)?' · '+rtxt(s):''}</div></div><div style="text-align:right"><span class="pill ${b[1]}">${b[0]}</span><div class="mu">${isInd(s)?t('tag_ind'):s.g==='e'?t('free'):p?t('paid_on',fmt(p)):t('no_pays')}</div></div></div>`}).join(''):`<p class="mu">${t('empty')}</p>`}</div></div>`;
}

/* ---------- календарь и рейтинг посещаемости ---------- */
const TRAIN=[2,4,6];
function shiftM(ym,k){const p=ym.split('-').map(Number),d=new Date(p[0],p[1]-1+k,1);return d.getFullYear()+'-'+pad(d.getMonth()+1)}
function mname(ym){const p=ym.split('-').map(Number);return cap(new Date(p[0],p[1]-1,1).toLocaleDateString(loc(),{month:'long',year:'numeric'}).replace(' г.',''))}
function tdays(ym,days){const D2=days||TRAIN,p=ym.split('-').map(Number),n=new Date(p[0],p[1],0).getDate(),a=[];for(let d=1;d<=n;d++)if(D2.includes(new Date(p[0],p[1]-1,d).getDay()))a.push(ym+'-'+pad(d));return a}
function mstat(s,ym){const P=tdays(ym,daysOf(s)).filter(k=>k<=today()),set=new Set(P);
  if(ROLE==='student'&&!isInd(s)){const z=(DOCS.stats||{})['att_'+ym]||{};return{ok:(z.ok||{})[s.id]||0,no:(z.no||{})[s.id]||0,M:P.length}}
  const A2=(s.att||[]).filter(x=>(x.st||'ok')==='ok');
  const ok=new Set(A2.filter(x=>x.s&&set.has(x.d)).map(x=>x.d)).size,no=new Set(A2.filter(x=>!x.s&&x.d.startsWith(ym)).map(x=>x.d)).size;
  return{ok,no,M:P.length}}
function topCard(ls){
  const rows=ls.filter(s=>!isInd(s)).map(s=>({s,...mstat(s,topM)})).filter(r=>r.ok>0).sort((a,b)=>b.ok-a.ok||a.no-b.no||cmpN(a.s,b.s));
  const M=tdays(topM).filter(k=>k<=today()).length,shown=topOpen?rows:rows.slice(0,3),more=rows.length>3;
  return `<div class="card"><div class="row"><h2 class="sp" style="margin:0">${t('att_rank')}</h2><div class="mn"><button class="g sm" data-act="tm" data-v="-1">‹</button><span>${mname(topM)}</span><button class="g sm" data-act="tm" data-v="1">›</button></div></div>
<div class="mu" style="margin-top:4px">${t('att_info',M)}</div>
<div style="margin-top:6px" ${more?'data-act="topt"':''}>${rows.length?shown.map((r,i)=>`<div class="li" ${pAct(r.s.id)}><span class="rk ${i===0?'r1':''}">${i+1}</span>${av(r.s,34)}<div class="sp">${esc(r.s.name)}${vt(r.s)}</div>${r.ok===r.M?`<span class="pill g">${t('perfect')}</span>`:''}<span class="mu">${t('of',r.ok,r.M)}</span></div>`).join(''):`<p class="mu" style="margin:8px 0 0">${t('no_att')}</p>`}</div>
${more?`<button class="lnk" data-act="topt">${topOpen?t('collapse'):t('show_all',rows.length)}</button>`:''}</div>`;
}
function calCard(s){
  if(ROLE==='coach'&&(!ATTR||cm<ATTR.from||cm>ATTR.to))return `<div class="card"><h2>${t('attendance')}</h2><p class="mu" style="margin:0">${t('loading')}</p></div>`;
  const p=cm.split('-').map(Number),y=p[0],mo=p[1],n=new Date(y,mo,0).getDate(),off=(new Date(y,mo-1,1).getDay()+6)%7,td=today(),rec={};
  s.att.forEach(x=>{rec[x.d]=x});
  let c='';for(let i=0;i<off;i++)c+='<span></span>';
  const TD=daysOf(s);for(let d=1;d<=n;d++){const k=cm+'-'+pad(d),tr=TD.includes(new Date(y,mo-1,d).getDay()),r=rec[k],cl=(r?(r.st==='pending'?'pd':r.st==='rejected'?'rj':(r.s?'ok':'no')):'')+(k===selD?' sel':'')+(k===td?' td':'');
    c+=tr||r?`<button class="${cl}" data-act="day" data-v="${k}">${d}</button>`:`<span class="${k===td?'td':''}">${d}</span>`}
  const st=mstat(s,cm),r=rec[selD],ab=s.att.filter(x=>!x.s&&x.d.startsWith(cm)&&(x.st||'ok')!=='rejected').sort((a,b)=>a.d.localeCompare(b.d));
  const dn=selD?parse(selD).toLocaleDateString(loc(),{weekday:'short',day:'numeric',month:'long'}):'';
  return `<div class="card"><h2>${t('attendance')}</h2>
<div class="row"><button class="g sm" data-act="cmv" data-v="-1">‹</button><div class="sp" style="text-align:center"><b>${mname(cm)}</b></div><button class="g sm" data-act="cmv" data-v="1">›</button></div>
<div class="mu" style="text-align:center;margin:6px 0 10px">${t('att_sum',st.ok,st.M,st.no)}</div>
<div class="cal">${wdShort().map((x,i)=>`<div class="h ${hdIdx(s).includes(i)?'tr':''}">${x}</div>`).join('')}${c}</div>
<div class="mu" style="margin-top:8px;font-size:13px">${t('legend')}</div>
${selD?`<div style="border-top:1px solid var(--bd);margin-top:10px;padding-top:10px"><b>${esc(dn)}</b>${r?(r.s?' · '+t('was'):' · '+t('wasnt')):''}
${r&&r.st==='pending'?`<div class="pill o" style="white-space:normal;display:block;margin-top:8px">${esc(t('pd_line',r.s,r.r))}</div><div class="f"><button class="p" data-act="apr" data-id="${r.id}" data-v="ok">${t('confirm')}</button><button class="g" data-act="apr" data-id="${r.id}" data-v="rejected">${t('reject')}</button></div>`:r&&r.st==='rejected'?`<div class="mu" style="margin-top:6px">${t('rj_line')}</div>`:''}
<div class="f"><input type="text" id="ar" placeholder="${esc(t('reason_ph'))}" value="${esc(r&&!r.s?r.r:'')}"><select id="at"><option value="">Gi / No-Gi</option><option value="gi" ${r&&r.t==='gi'?'selected':''}>Gi</option><option value="nogi" ${r&&r.t==='nogi'?'selected':''}>No-Gi</option></select></div>
<div class="f"><button class="p" data-act="mark" data-v="1">${t('present')}</button><button class="g" data-act="mark" data-v="0">${t('absent')}</button>${r?`<button class="g" data-act="mark" data-v="-1">${t('clear')}</button>`:''}</div></div>`:`<div class="mu" style="margin-top:10px">${t('tap_day')}</div>`}
${ab.length?`<h2 style="margin-top:14px">${t('absences')}</h2>`+ab.map(x=>`<div class="li"><div class="sp"><b>${fmt(x.d)}</b><div class="mu">${x.r?esc(x.r):t('no_reason')}</div></div></div>`).join(''):''}</div>`;
}

/* ---------- регалии ---------- */
function regs(o){const r={g:0,s:0,b:0,n:0};(o.ach||[]).forEach(x=>{if(x.p==='1')r.g++;else if(x.p==='2')r.s++;else if(x.p==='3')r.b++;else r.n++});r.pts=r.g*3+r.s*2+r.b+r.n*.5;return r}
const rtxt=o=>{const r=regs(o);return[r.g?t('gold',r.g):'',r.s?t('silver',r.s):'',r.b?t('bronze',r.b):'',r.n?t('part',r.n):''].filter(Boolean).join(', ')};
const medal=p=>t('place')[p]||t('place')['0'];
const DEFC=()=>({name:'Khamzat Vagapov',w:85,belt:'Коричневый',log:[],cur:null,
  ach:[{id:uid(),t:'European Champion',p:'1',y:''},{id:uid(),t:'Eurasian Champion',p:'1',y:''}]});
const CO=()=>{const c=S.coach||(S.coach=DEFC());if(!c.log)c.log=[];return c};
const COACH='coach',coachF=()=>{const c=CO();return{id:COACH,name:c.name,belt:c.belt,w:c.w,ach:c.ach||[],ph:c.ph||0,coach:1}};
const fighters=()=>S.st.filter(s=>!isInd(s)).concat([coachF()]),fgt=id=>id===COACH?coachF():S.st.find(x=>x.id===id);
const FG=()=>{const f=S.fight||(S.fight={cnt:3,pairs:[],ex:[]});if(!f.sb)f.sb={};if(!f.res)f.res=[];if(!f.hist)f.hist=[];return f};

function achCard(o){const a=o.ach||[];
  return `<div class="card"><h2>${t('ach')}</h2>${a.length?a.map(x=>`<div class="li"><span class="pl">${medal(x.p)}</span><div class="sp"><b>${esc(x.t)}</b>${x.y?`<div class="mu">${esc(x.y)}</div>`:''}</div><button class="x" data-act="delAch" data-id="${x.id}">×</button></div>`).join(''):`<p class="mu" style="margin:0">${t('nothing')}</p>`}
<div class="f"><input type="text" id="ac_t" placeholder="${esc(t('tourn_ph'))}"><select id="ac_p">${['1','2','3','0'].map(p=>`<option value="${p}">${medal(p)}</option>`).join('')}</select><input type="text" id="ac_y" placeholder="${esc(t('year'))}" style="max-width:90px"></div>
<div class="f"><button class="p" data-act="addAch">${t('add')}</button></div></div>`}

/* ---------- результаты схваток: способ победы влияет на рейтинг ---------- */
const BASE={sub:5,pts:3,dq:2},GIB=1,BON={sub:3,pts:2,dq:0},MINW=2,LOSS=1,MTH=['sub','pts','dq'];
const mOf=r=>BASE[r.m]?r.m:r.m==='ns'?'ns':'pts';
/* ничья: результат без победителя, каждому DRAWP очков */
const DRAWP=2,isDraw=r=>!!r&&r.m==='draw',WD_PEN=3,WD_PEN_ACC=2,WD_BON=1;
/* штраф за отказ: после согласия соперника (до тренера) −2, после подтверждения тренером −3; старые записи без wst считаются как −3 */
const wdPen=c=>c&&c.wst==='accepted'?WD_PEN_ACC:WD_PEN;
/* неявка без предупреждения: сопернику победа и NS_WIN, не пришедшему −NS_PEN */
const NS_WIN=2,NS_PEN=4,isNS=r=>!!r&&r.m==='ns',fp=n=>n<0?'−'+(-n):'+'+n;
const ptsFor=(r,id)=>isDraw(r)?DRAWP:r.w===id?winPts(r):isNS(r)?-NS_PEN:LOSS;
/* серия «победы-поражения-ничьи», как 29-0-0 */
/* тренер может обнулить свою историю: его схватки до hcut не считаются в его рекорде, очках и истории, у соперников всё остаётся */
const cCut=()=>{const p=(DOCS.people||{})[COACH];return p&&+p.hcut||0},hid=(id,at)=>id===COACH&&cCut()>0&&(+at||0)<=cCut();
function recOf(id){let w=0,l=0,d=0;FG().res.forEach(r=>{if(r.a!==id&&r.b!==id||hid(id,r.ts))return;if(isDraw(r))d++;else if(r.w===id)w++;else l++});
  /* отказ от схватки в рекорде: отказавшемуся поражение, сопернику победа */
  wdList().forEach(c=>{if(hid(id,c.at))return;if(c.by===id)l++;else if(c.from===id||c.to===id)w++});return{w,l,d,n:w+l+d,txt:w+'-'+l+'-'+d}}
const recBig=o=>`<div class="rec"><b>${recOf(o.id).txt}</b><span>${t('rec_l')}</span></div>`;
const fmtN=f=>f==='gi'?'Gi':'No-Gi';
const bIdx=(id,st)=>st!=null?st:BI((fgt(id)||{}).belt);
/* очки победителя: способ + Gi, бонус за старший пояс соперника, меньше за младший */
function winPts(r){if(isNS(r))return NS_WIN;const m=mOf(r),wa=r.w===r.a,lo=wa?r.b:r.a,d=bIdx(lo,wa?r.bb:r.ab)-bIdx(r.w,wa?r.ab:r.bb);
  let p=BASE[m]+(r.f==='gi'?GIB:0);if(d>0)p+=d*BON[m];else if(d<0)p=Math.max(MINW,p+d);return p}
function bRecs(id){return FG().res.map((r,i)=>({r,i})).filter(x=>(x.r.a===id||x.r.b===id)&&!hid(id,x.r.ts)).sort((x,y)=>y.r.d.localeCompare(x.r.d)||y.i-x.i).map(x=>x.r)}
const pname=id=>{const o=fgt(id);return o?o.name:t('deleted')};
function bCard(s){
  const rs=bRecs(s.id),R=recOf(s.id);
  /* история поединков: свою видит сам спортсмен, тренер видит всех; переключатель «показывать всем» */
  const own=(ROLE==='student'&&s.id===MYPID)||(ROLE==='coach'&&s.id===COACH),hp=hpOf(s.id),seeWhy=ROLE==='coach'||s.id===MYPID;
  const hpRow=own?`<label class="row swrow"><span class="sp">${t('hp_t')}</span><span class="sw"><input type="checkbox" role="switch" data-act="hp_tg" ${hp?'checked':''} aria-label="${esc(t('hp_t'))}"><span class="sl"></span></span></label><div class="mu" style="margin-bottom:4px">${t(hp?'hp_on':ROLE==='coach'?'hp_c_off':'hp_off')}</div>`:ROLE==='coach'?`<div class="mu" style="margin:6px 0 2px">${t(hp?'hp_pub':'hp_priv')}</div>`:'';
  return `<div class="card"><div class="row"><h2 class="sp" style="margin:0">${t('fights')}</h2>${R.n?`<span class="mu">${t('rec_s',R.txt)}</span>`:''}</div>${hpRow}
${(()=>{/* обычные схватки и отказы вместе, по дате (новые сверху) */
  const L=rs.map((r,i)=>({d:r.d,o:0,i,h:(()=>{const me=r.a===s.id,op=me?r.b:r.a,ms=me?r.ta:r.tb,os=me?r.tb:r.ta,win=r.w===s.id,dr=isDraw(r);return `<div class="li" ${pAct(op)}><div class="sp"><b>${fmt(r.d)}</b> · ${esc(t('vs','',pname(op)).replace(/^ · /,''))}${ctagH(op)}<div class="mu">${t('score',ms,os)}${r.f?' · '+fmtN(r.f):''}</div></div><b class="gain">${fp(ptsFor(r,s.id))}</b><span class="pill ${dr?'n':win?'g':'r'}">${dr?t('draw'):isNS(r)&&!win?t('ns_t'):t(win?'win':'loss')+' · '+t('ml_'+mOf(r))}</span></div>`})()}))
  .concat(wdList().filter(c=>(c.from===s.id||c.to===s.id)&&!hid(s.id,c.at)).map(c=>({d:c.at?dkey(new Date(c.at)):'',o:c.at||0,i:0,h:(()=>{const me=c.by===s.id,op=c.from===s.id?c.to:c.from;return `<div class="li" ${pAct(op)}><div class="sp"><b>${c.at?fmt(dkey(new Date(c.at))):''}</b> · ${esc(me?t('wd_l',pname(op)):t('br_l',pname(op)))}${ctagH(op)}${c.why&&seeWhy?`<div class="mu">${esc(t('wd_why',c.why))}</div>`:''}</div><b class="gain">${me?'−'+wdPen(c):'+'+WD_BON}</b><span class="pill ${me?'r':'g'}">${t(me?'wd_p':'br_p')}</span></div>`})()})))
  .sort((x,y)=>y.d.localeCompare(x.d)||y.o-x.o||x.i-y.i);
  return L.length?L.slice(0,15).map(x=>x.h).join(''):`<p class="mu" style="margin:8px 0 0">${t('no_fights')}</p>`})()}${ROLE==='coach'&&s.id===COACH?chdBox():''}</div>`}
function fRank(){
  const F=FG(),m={};fighters().forEach(s=>{m[s.id]={s,w:0,l:0,d:0,ws:0,pts:0}});
  F.res.forEach(r=>{if(isDraw(r)){[r.a,r.b].forEach(id=>{if(m[id]&&!hid(id,r.ts)){m[id].d++;m[id].pts+=DRAWP}});return}const lo=r.w===r.a?r.b:r.a,k=mOf(r);if(m[r.w]&&!hid(r.w,r.ts)){m[r.w].w++;m[r.w].pts+=winPts(r);if(k==='sub')m[r.w].ws++}if(m[lo]&&!hid(lo,r.ts)){m[lo].l++;m[lo].pts+=isNS(r)?-NS_PEN:LOSS}});
  /* отказ от договорённой схватки: отказавшемуся −2 или −3 (wdPen), сопернику +WD_BON */
  wdList().forEach(c=>{const op=c.from===c.by?c.to:c.from;if(m[c.by]&&!hid(c.by,c.at)){const p=wdPen(c);m[c.by].pts-=p;m[c.by].l++;m[c.by].wd=(m[c.by].wd||0)+1;m[c.by].wdp=(m[c.by].wdp||0)+p}if(m[op]&&!hid(op,c.at)){m[op].pts+=WD_BON;m[op].w++;m[op].br=(m[op].br||0)+1}});
  return Object.values(m).filter(x=>x.w+x.l+x.d>0||x.wd||x.br).map(x=>({...x,n:x.w+x.l+x.d})).sort((a,b)=>b.pts-a.pts||b.ws-a.ws||b.w-a.w||b.n-a.n||cmpN(a.s,b.s))}
/* единый список: вверху те, у кого уже есть рекорд (по очкам), ниже — кто ещё не боролся; вызвать можно прямо отсюда */
const RK_N=8;
function rankCard(){
  const me=MEF(),R=ROLE==='student'?recFor(me):[],mw=wCat((fgt(me)||{}).w),rk=fRank(),has=new Set(rk.map(x=>x.s.id)),ri=id=>{const i=R.indexOf(id);return i<0?99:i};
  const no=fighters().filter(s=>!has.has(s.id)&&s.id!==me).sort((a,b)=>ri(a.id)-ri(b.id)||Math.abs(wCat(a.w)-mw)-Math.abs(wCat(b.w)-mw)||cmpN(a,b)).map(s=>({s,no:1}));
  const all=rk.concat(no),shown=frOpen?all:all.slice(0,RK_N),more=all.length>RK_N;
  const row=(r,i)=>{const s=r.s,mine=s.id===me,b=mine?'':callBtn(s),sub=[s.w?wT(s.w)+' '+t('kg'):'',beltN(s.belt)].filter(Boolean).join(' · ');
    return `${r.no&&(i===0||!shown[i-1].no)?`<div class="rkh">${t('rk_no')}</div>`:''}<div class="li rkr${i===0&&!r.no?' top1':''}${mine?' mine':''}" data-rk="${esc(s.id)}"><div class="row sp rkm" ${pAct(s.id)}>${r.no?'':`<span class="rk ${i===0?'r1':''}">${i+1}</span>`}${av(s,42)}<div class="sp"><b>${esc(s.name)}</b>${vt(s)}${ctagH(s.id)}<div class="mu"><b class="rk2">${r.no?recOf(s.id).txt:r.w+'-'+r.l+'-'+r.d}</b>${sub?' · '+sub:''}</div>${r.ws||r.wd||r.br?`<div class="mu">${[r.ws?t('by_sub',r.ws):'',r.wd?t('wd_row',r.wd,r.wdp):'',r.br?t('br_row',r.br*WD_BON):''].filter(Boolean).join(' · ')}</div>`:''}${mine?`<span class="tagm">${t('rk_you')}</span>`:R.includes(s.id)?`<span class="tagm">${t('rk_fit')}</span>`:''}${!mine&&sfResting(s.id)?`<div class="mu rst">${esc(t('rest_op',fmt(sfLast(s.id)),fdTxt(sfFree(s.id))))}</div>`:''}</div></div><div class="rks">${r.no?'':`<span class="ptsv"><b>${r.pts<0?'−'+(-r.pts):r.pts}</b> ${t('rk_pts')}</span>`}${b}</div></div>`};
  return `<div class="card" id="rkcard"><div class="row"><h2 class="sp" style="margin:0">${t('f_rank')}</h2><button class="qb ${rkQ?'on':''}" data-act="rkq" aria-label="${esc(t('how_pts'))}" title="${esc(t('how_pts'))}">?</button></div><div class="mu" style="margin-top:2px">${t(ROLE==='coach'?'rk_note_c':'rk_note')}</div>
<div style="margin-top:8px">${shown.length?shown.map(row).join(''):`<p class="mu" style="margin:8px 0 0">${t('f_rank_empty')}</p>`}</div>
${more?`<button class="lnk" data-act="frt">${frOpen?t('collapse'):t('rk_all',all.length)}</button>`:''}</div>`}

/* ---------- весовые категории: 56 … 100, 100+ ---------- */
const wCat=w=>PICK.cat(w),wT=w=>{const i=wCat(w);return i<0?'':i===PICK.CATS.length-1?'100+':String(PICK.CATS[i])};
const wOpts=w=>{const c=wCat(w);return (c<0?`<option value="" selected>${t('w_pick')}</option>`:'')+PICK.CATS.map((x,i)=>`<option value="${x}" ${i===c?'selected':''}>${wT(x)} ${t('kg')}</option>`).join('')};
/* ---------- подбор пар: 1) весовая категория (сначала своя, потом соседняя), 2) пояс, 3) регалии ---------- */
const BI=b=>Math.max(0,BELTS.indexOf(b)),pk=(a,b)=>[a,b].sort().join('|');
function pcost(a,b){
  const ca=wCat(a.w),cb=wCat(b.w),band=ca<0||cb<0?3:Math.abs(ca-cb);
  const bd=Math.abs(BI(a.belt)-BI(b.belt)),rd=Math.min(99,Math.round(Math.abs(regs(a).pts-regs(b).pts)));
  return band*1e6+bd*1e4+rd*1e2+Math.random()*.3}
/* точный перебор с отсечением: выбираем cnt непересекающихся пар с минимальной суммой */
function bestPairs(pool,cnt,forbid,pen){
  const E=[];
  for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++){const a=pool[i],b=pool[j],k=pk(a.id,b.id);if(forbid&&forbid.has(k))continue;E.push({a,b,c:pcost(a,b)+(pen&&pen.has(k)?1e9:0)})}
  if(E.length<cnt)return null;
  E.sort((x,y)=>x.c-y.c);
  const pre=[0];E.forEach(e=>pre.push(pre[pre.length-1]+e.c));
  let best=null,bc=Infinity,steps=0;const used=new Set(),pick=[];
  const rec=(i,sum)=>{
    if(pick.length===cnt){if(sum<bc){bc=sum;best=pick.slice()}return}
    const need=cnt-pick.length;
    for(let j=i;j<=E.length-need;j++){
      if(++steps>150000||sum+pre[j+need]-pre[j]>=bc)return;
      const e=E[j];if(used.has(e.a.id)||used.has(e.b.id))continue;
      used.add(e.a.id);used.add(e.b.id);pick.push(e);rec(j+1,sum+e.c);pick.pop();used.delete(e.a.id);used.delete(e.b.id);
    }};
  rec(0,0);return best}
/* группы в подборе и круг: кто уже боролся в прошлые дни, ждёт, пока поборются остальные */
const inGrp=s=>s.coach||(!isInd(s)&&(FG().grp||GRP).includes(s.g||'o'));
function cycInfo(){
  const F=FG(),act=fighters().filter(s=>!F.ex.includes(s.id)&&inGrp(s)),cs=F.cs||'',td=today(),done=new Set();
  F.res.forEach(r=>{if(r.d>=cs&&r.d<td){done.add(r.a);done.add(r.b)}});
  return{act,done,left:act.filter(s=>!done.has(s.id))}}
function genFights(shuffle){
  const F=FG(),I=cycInfo(),msg=[];
  let pool=I.left,prio=null;
  if(I.left.length<2){if(I.left.length===1)prio=I.left[0];if(I.done.size){F.cs=today();msg.push(['newcyc'])}pool=I.act}
  if(pool.length<2)return[['need2']];
  const want=Math.max(1,Math.min(F.cnt||3,Math.floor(pool.length/2)));
  if(!prio&&I.done.size&&want<(F.cnt||3))msg.push(['fewer',pool.length]);
  if(!shuffle)F.hist=[];
  else if(F.pairs.length){F.hist.push(F.pairs.map(p=>pk(p[0],p[1])));F.hist=F.hist.slice(-3)}
  const solve=(forbid,pen)=>{
    if(!prio)return bestPairs(pool,want,forbid,pen);
    let bo=null,bc=Infinity;
    pool.forEach(o=>{if(o.id===prio.id)return;const k=pk(prio.id,o.id);if(forbid&&forbid.has(k))return;const c=pcost(prio,o)+(pen&&pen.has(k)?1e9:0);if(c<bc){bc=c;bo=o}});
    if(!bo)return null;const first={a:prio,b:bo,c:bc};if(want===1)return[first];
    const rest=bestPairs(pool.filter(x=>x!==prio&&x!==bo),want-1,forbid,pen);return rest?[first].concat(rest):null};
  let res=null;
  for(let k=F.hist.length;k>=1&&!res;k--)res=solve(new Set([].concat(...F.hist.slice(-k))));
  if(!res){const last=new Set(F.hist.length?F.hist[F.hist.length-1]:[]);res=solve(null,last);if(res&&res.some(e=>last.has(pk(e.a.id,e.b.id))))msg.push(['repeat'])}
  if(!res)return[['need2']];
  res.sort((x,y)=>(regs(y.a).pts+regs(y.b).pts)-(regs(x.a).pts+regs(x.b).pts)||(BI(y.a.belt)+BI(y.b.belt))-(BI(x.a.belt)+BI(x.b.belt))||((+y.a.w||0)+(+y.b.w||0))-((+x.a.w||0)+(+x.b.w||0)));
  F.pairs=res.map(e=>[e.a.id,e.b.id]);
  const keys=new Set(F.pairs.map(p=>p[0]+'|'+p[1]));chList().filter(c=>c.st==='approved').forEach(c=>keys.add(c.from+'|'+c.to));Object.keys(F.sb).forEach(k=>{if(!keys.has(k))delete F.sb[k]});
  return msg}
function why(a,b){const bd=Math.abs(BI(a.belt)-BI(b.belt)),x=regs(a).pts,y=regs(b).pts,o=[];
  const wd=Math.abs(wCat(a.w)-wCat(b.w));o.push(a.w&&b.w?(wd===0?t('w_same'):wd===1?t('w_adj'):t('wdiff',wd)):t('w_unknown'));
  o.push(bd===0?t('same_belt'):bd===1?t('adj_belt'):t('diff_belt',bd));
  o.push(x>0&&y>0?t('both_t'):x>0||y>0?t('one_t'):t('no_t'));
  return o.join(' · ')}
const sbT=ev=>ev.reduce((a,e)=>a+e.v,0);
function vFight(){
  const F=FG(),by=fgt,ps=F.pairs.map(p=>[by(p[0]),by(p[1])]).filter(p=>p[0]&&p[1]),FS=fighters(),ff=F.fmt||'gi';
  const I=cycInfo(),G=F.grp||GRP,vis=FS.filter(inGrp),n=I.act.length,mx=Math.max(1,Math.min(8,Math.floor(n/2))),cnt=Math.min(F.cnt||3,mx),dn=I.act.filter(s=>I.done.has(s.id)).length;
  const side=(s,r)=>`<div class="sp"${r?' style="text-align:right"':''}><b>${esc(s.name)}</b>${ctagH(s.id)}<div class="mu">${s.w?wT(s.w)+' '+t('kg'):'—'} · ${beltN(s.belt)}${rtxt(s)?' · '+rtxt(s):''}</div></div>`;
  return `<h1>${t('superfights')}</h1>
${dayCard()}
<div class="card"><h2>${t('matching')}</h2><div class="mu">${t('match_info')}</div>
<div class="row" style="margin-top:10px"><span class="mu sp">${t('fmt_l')}</span><div class="seg" style="margin:0;flex:0 0 170px"><button data-act="ffmt" data-v="gi" class="${ff==='gi'?'on':''}">Gi</button><button data-act="ffmt" data-v="nogi" class="${ff==='nogi'?'on':''}">No-Gi</button></div></div>
<div class="f"><select data-fcnt="1">${Array.from({length:mx},(_,i)=>`<option value="${i+1}" ${i+1===cnt?'selected':''}>${t('n_fights',i+1)}</option>`).join('')}</select><button class="p" data-act="fgen">${ps.length?t('reshuffle'):t('do_match')}</button></div>
${dn?`<div class="row" style="margin-top:10px;align-items:flex-start"><div class="mu sp">${t('cyc',dn,n)}</div><button class="g" data-act="cycreset" style="flex:none">${t('new_cyc')}</button></div>`:''}
${fMsg.map(m=>`<p class="pill o" style="margin:10px 0 0;white-space:normal;display:block">${t(m[0],m[1])}</p>`).join('')}</div>
${ps.length?`<div class="card"><h2>${t('fights')}</h2>${ps.map((p,i)=>{const k=p[0].id+'|'+p[1].id,sb=F.sb[k],rr=sb&&sb.rid?F.res.find(r=>r.id===sb.rid):null,mid=sb&&(sb.a.length||sb.b.length)?`<b>${sbT(sb.a)} : ${sbT(sb.b)}</b>`:'<b>VS</b>',wn=rr&&!isDraw(rr)?by(rr.w):null,bf=(rr&&rr.f)||(sb&&sb.f)||ff;
  return `<div class="li pair" style="display:block" data-act="bout" data-k="${k}"><div class="row" style="gap:6px"><span class="pl">${fmtN(bf)}</span>${i===0&&regs(p[0]).pts+regs(p[1]).pts>0?`<span class="pill o">${t('main_ev')}</span>`:''}</div><div class="row" style="margin-top:6px">${side(p[0])}${mid}${side(p[1],1)}</div><div class="mu" style="margin-top:4px">${why(p[0],p[1])}</div>${wn?`<div style="margin-top:4px;font-size:13px">${t('winner_is','<b>'+esc(wn.name)+'</b>')} · ${t('ml_'+mOf(rr))} · <b>+${winPts(rr)}</b></div>`:isDraw(rr)?`<div style="margin-top:4px;font-size:13px"><b>${t('draw')}</b> · ${t('draw_each',DRAWP)}</div>`:''}</div>`}).join('')}<div class="mu" style="margin-top:8px">${t('tap_fight')}</div></div>`:''}
${coachDuelCard()}
${chCard()}
${rankCard()}
<div class="card"><h2>${t('groups_l')}</h2><div class="chips">${GRP.map(g=>`<button class="chip ${G.includes(g)?'on':''}" data-act="fgrp" data-v="${g}">${GN(g)}<small>${S.st.filter(s=>!isInd(s)&&(s.g||'o')===g).length}</small></button>`).join('')}</div>
<h2 style="margin-top:14px">${t('participants',n,vis.length)}</h2><div class="chips">${[FS[FS.length-1],...S.st.filter(inGrp).sort(cmpN)].map(s=>{const ex=F.ex.includes(s.id),w=!ex&&I.done.has(s.id);return `<button class="chip ${ex?'':w?'wait':'on'}" data-act="fx" data-id="${s.id}">${esc(s.name)}${s.coach?`<small>${t('coach_tag')}</small>`:''}${w?`<small>${t('fought')}</small>`:''}</button>`}).join('')}</div><div class="mu">${S.st.length?t('tap_excl'):t('add_first')}</div></div>`}

/* ---------- табло и таймер (баллы по правилам IBJJF: 2, 3, 4) ---------- */
const TM0=300;
let tm={run:false,end:0,left:TM0,key:''},AC=null,WL=null,rsAsk='';
const tleft=()=>tm.run?Math.max(0,Math.ceil((tm.end-Date.now())/1000)):tm.left;
const tfmt=s=>pad(Math.floor(s/60))+':'+pad(s%60);
async function wake(on){try{if(on){WL=await navigator.wakeLock.request('screen')}else if(WL){await WL.release();WL=null}}catch(e){}}
function beep(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();[0,.4,.8].forEach(q=>{const o=AC.createOscillator(),g=AC.createGain(),a=AC.currentTime+q;o.frequency.value=880;o.connect(g);g.connect(AC.destination);g.gain.setValueAtTime(.35,a);g.gain.exponentialRampToValueAtTime(.001,a+.3);o.start(a);o.stop(a+.3)});navigator.vibrate&&navigator.vibrate([300,120,300,120,300])}catch(e){}}
setInterval(()=>{if(!tm.run)return;const l=tleft(),e=$('#tmr');if(e)e.textContent=tfmt(l);if(l<=0){tm.run=false;tm.left=0;wake(false);beep();if(page==='fight'&&bout)render()}},250);
const lastIdx=(a,f)=>{for(let i=a.length-1;i>=0;i--)if(f(a[i]))return i;return -1};
const sbo=()=>{const F=FG();return F.sb[bout]||(F.sb[bout]={a:[],b:[]})};
const curRes=sb=>sb&&sb.rid?FG().res.find(r=>r.id===sb.rid):null;
function syncRes(){const r=curRes(FG().sb[bout]),sb=FG().sb[bout];if(r){r.ta=sbT(sb.a);r.tb=sbT(sb.b)}}
function vBout(){
  const F=FG(),by=fgt,ids=bout.split('|'),a=by(ids[0]),b=by(ids[1]);
  if(!a||!b){bout='';return vFight()}
  const sb=F.sb[bout]||{a:[],b:[]},ta=sbT(sb.a),tb=sbT(sb.b),l=tleft(),rr=curRes(sb),dr=isDraw(rr),ns=isNS(rr),nsLo=ns?(rr.w===rr.a?rr.b:rr.a):'',wid=rr?(dr?'':rr.w):(sb.pw||''),mm=rr&&!dr&&!ns?mOf(rr):'',bf=(rr&&rr.f)||sb.f||F.fmt||'gi';
  const info=l===0?(ta===tb?t('t_end_tie'):t('t_end_lead',esc((ta>tb?a:b).name),Math.max(ta,tb),Math.min(ta,tb))):(ta===tb?t('tie'):t('leads',esc((ta>tb?a:b).name)));
  const col=(s,x)=>{const ev=sb[s],o=sb[s==='a'?'b':'a'],tt=sbT(ev),na=ev.filter(e=>e.t==='a').length,np=o.filter(e=>e.t==='p').length,lead=ta!==tb&&tt===Math.max(ta,tb);
    return `<div class="sc ${lead?'lead':''}"><div style="min-height:40px"><b>${esc(x.name)}</b><div class="mu">${beltN(x.belt)}${x.w?' · '+wT(x.w)+' '+t('kg'):''}</div></div>
<div class="tot">${tt}</div><div class="mu" style="text-align:center"><span class="ca">A ${na}</span> · <span class="cp">P ${np}</span></div>
<div class="g3">${[2,3,4].map(n=>`<button class="p" data-act="sc" data-s="${s}" data-v="${n}">+${n}</button>`).join('')}</div>
<div class="row mid"><button class="ba" data-act="sa" data-s="${s}">A</button><button class="bp" data-act="sp2" data-s="${s}">P</button></div>
<div class="g3">${[2,3,4].map(n=>`<button class="g" data-act="sc" data-s="${s}" data-v="-${n}">−${n}</button>`).join('')}</div>
<div class="evs">${ev.length?ev.map(e=>`<button class="ev ${e.t}" data-act="sdel" data-s="${s}" data-id="${e.id}">${e.v>0?'+':'−'}${Math.abs(e.v)}</button>`).join(''):`<span class="mu">${t('no_pts')}</span>`}</div></div>`};
  return `<div class="row"><button class="g" data-act="bback">${t('back_f')}</button><span class="sp"></span><span class="mu">${t('fmt_b')}</span><div class="seg" style="margin:0;flex:0 0 150px"><button data-act="bfmt" data-v="gi" class="${bf==='gi'?'on':''}">Gi</button><button data-act="bfmt" data-v="nogi" class="${bf==='nogi'?'on':''}">No-Gi</button></div></div>
<div class="card" style="margin-top:12px;position:sticky;top:6px;z-index:5;text-align:center"><div class="tmr ${l===0?'end':''}" id="tmr">${tfmt(l)}</div>
<div class="f" style="justify-content:center"><button class="p" data-act="tgo">${tm.run?t('pause'):l===0?t('restart'):l<TM0?t('resume'):t('start')}</button><button class="g" data-act="trst">${t('reset_t')}</button></div>
<div style="margin-top:8px"><b>${info}</b></div></div>
<div class="two">${col('a',a)}${col('b',b)}</div>
<div class="mu" style="text-align:center;margin-top:10px;font-size:13px"><span class="ca">${t('a_hint')}</span> · <span class="cp">${t('p_hint')}</span><br>${t('tap_pt')}</div>
<div class="card"><h2>${t('winner')}</h2>
<div class="f"><button class="${wid===a.id?'p':'g'} wb" data-act="win" data-id="${a.id}">${esc(a.name)}</button><button class="${wid===b.id?'p':'g'} wb" data-act="win" data-id="${b.id}">${esc(b.name)}</button></div>
<div class="f"><button class="${dr?'p':'g'} wb" data-act="bdraw">${t('draw')}</button></div>
<h2 style="margin-top:16px">${t('ns_t')}</h2><div class="f">${[a,b].map(x=>`<button class="${nsLo===x.id?'bad':'g'} wb" data-act="bns" data-id="${x.id}">${esc(t('ns_b',x.name))}</button>`).join('')}</div>
${wid&&!ns?`<h2 style="margin-top:16px">${t('how')}</h2><div class="f">${MTH.map(m=>`<button class="${mm===m?'p':'g'} wb" data-act="how" data-v="${m}">${t('m_'+m)}</button>`).join('')}</div>`:''}
<div style="margin-top:10px">${ns?`<b>${esc(t('ns_line',by(rr.w).name,NS_WIN,by(nsLo).name,NS_PEN))}</b><div class="mu" style="margin-top:4px">${t('ns_undo')}</div>`:dr?`<b>${t('draw_line',DRAWP)}</b><div class="mu" style="margin-top:4px">${t('draw_undo')}</div>`:!wid?`<span class="mu">${t('h_pick')}</span>`:!rr?`<span class="pill o" style="white-space:normal">${t('h_method')}</span>`:`<b>${t('pts_line',esc(by(rr.w).name),winPts(rr),esc(by(rr.w===rr.a?rr.b:rr.a).name))}</b><div class="mu" style="margin-top:4px">${t('h_saved')}</div>`}</div></div>
<p style="text-align:center"><button class="dl" data-act="sreset">${rsAsk===bout?t('reset_sc2'):t('reset_sc')}</button></p>`}

/* ---------- мышцы по данным ЭМГ: [мышца, % активации, вспомогательная] ---------- */
const SRC=[
 {t:'Electromyographic Analysis of Back Muscle Activation During Lat Pulldown Exercise: Effects of Grip Variations and Forearm Orientation',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC12452428'},
 {t:'Snarr et al., J Hum Kinet, 2017: pull-up EMG',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC5548150'},
 {t:'Int J Environ Res Public Health, 2020: bench press EMG of pectoralis major, anterior deltoid and triceps',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505/'},
 {t:'A systematic review of surface electromyography analyses of the bench press movement task',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC5295722/'},
 {t:'ACE ProSource: Dynamite Delts. ACE Research Identifies Top Shoulder Exercises',u:'https://www.acefitness.org/education-and-resources/professional/prosource/research-special-issue-2015/5320/dynamite-delts-ace-research-identifies-top-shoulder-exercises/'},
 {t:'Schanke, 2012, UW-La Crosse: pectoralis major EMG across chest exercises incl. pec deck and bench press',u:'https://minds.wisc.edu/items/48f80f8d-09fb-4290-b552-3fc15d3a5f64'},
 {t:'Contreras et al., 2016: EMG in parallel, full and front squats',u:'https://pubmed.ncbi.nlm.nih.gov/26252837/'},
 {t:'PMC12148905: normalised EMG in the conventional deadlift',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC12148905/'},
 {t:'Neck muscle EMG: sternocleidomastoid, splenius, upper and middle trapezius',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4395756/'},
 {t:'Frontiers in Physiology, 2020: EMG of the three triceps heads in the cable pushdown',u:'https://doi.org/10.3389/fphys.2020.00112'},
 {t:'PeerJ: Differences in electromyographic activity of biceps brachii and brachioradialis while performing three variants of curl',u:'https://peerj.com/articles/5165'}];
const MU={
 bench:[['pec','27'],['ad','26'],['tri','15',1]],
 dips:[['pec'],['tri'],['ad','41',1]],
 fly:[['pec','@'],['ad','',1]],
 dbpress:[['ad','74'],['md','62'],['tri','',1],['ut','',1]],
 lateral:[['md','77'],['pd','33',1],['ad','32',1]],
 tri:[['tri3']],
 pullup:[['lat','80'],['mt','60',1],['bi','44',1],['pd','',1]],
 pulldown:[['lat','45–62'],['bi','',1],['trap','',1],['pd','',1]],
 hammer:[['br'],['bra'],['bi','',1]],
 bicep:[['bi'],['bra','',1],['br','',1]],
 squat:[['quad'],['glu'],['ham','',1],['add','',1]],
 dead:[['glu','77–79'],['ham','78'],['ere','75–79'],['quad','49–56',1]],
 neck:[['scm'],['spl'],['trap','',1]]};
function muHtml(id){const u=MU[id];if(!u)return '';const N=t('mu');
  return `<div class="mus">${u.map(m=>`<span class="${m[2]?'m2':'m1'}">${esc(N[m[0]])}${m[1]?' '+esc(m[1]==='@'?N.of_bench:pc(m[1])):''}</span>`).join(' · ')}</div>`}
function srcCard(){const sn=t('src_n');return `<div class="card"><div class="row"><h2 class="sp" style="margin:0">${t('mus_src')}</h2><button class="g" data-act="srct">${srcOpen?t('hide'):t('sources')}</button></div>
<div class="mu" style="margin-top:6px">${t('mus_note')}</div>
${srcOpen?`<ol class="src">${SRC.map((x,i)=>`<li>${esc(x.t)} (${esc(sn[i])}) <a href="${x.u}" target="_blank" rel="noopener">${t('link')}</a></li>`).join('')}</ol>`:''}</div>`}

/* ---------- тренировки в зале ---------- */
const GYM=[1,3,5];
const EXS=[
 {id:'bench',g:'chest',s:4,a:6,b:8,w:60,i:2.5},
 {id:'dips',g:'chest',s:3,a:8,b:12,w:0,i:2.5,bw:1},
 {id:'fly',g:'chest',s:3,a:10,b:15,w:40,i:2.5},
 {id:'dbpress',g:'sh',s:3,a:8,b:10,w:18,i:2,db:1},
 {id:'lateral',g:'sh',s:3,a:12,b:15,w:8,i:1,db:1},
 {id:'tri',g:'tri',s:3,a:10,b:15,w:25,i:2.5},
 {id:'pullup',g:'back',s:4,a:6,b:10,w:0,i:2.5,bw:1},
 {id:'pulldown',g:'back',s:3,a:8,b:12,w:55,i:2.5},
 {id:'hammer',g:'bi',s:3,a:10,b:12,w:12,i:2,db:1},
 {id:'bicep',g:'bi',s:3,a:10,b:12,w:25,i:2.5},
 {id:'squat',g:'legs',s:4,a:6,b:8,w:70,i:5},
 {id:'dead',g:'lb',s:3,a:4,b:6,w:90,i:5},
 {id:'neck',g:'neck',s:2,a:15,b:20,w:5,i:1}];
const EXD=Object.fromEntries(EXS.map(e=>[e.id,e]));
const exN=id=>t('ex')[id]||id;
const TPL=[
 {id:'push',ex:['bench','dips','dbpress','fly','lateral','tri']},
 {id:'pull',ex:['pullup','pulldown','hammer','bicep','neck']},
 {id:'leg',ex:['squat','dead','neck']}];
const TPLRU={'Грудь, плечи и трицепс':'push','Спина и бицепс':'pull','Ноги и шея':'leg','Свой выбор':'own'};
const tplName=s=>{const id=s.tid||TPLRU[s.tpl];return id?t('tpl_'+id):(s.tpl||'')};
const byOrd=(x,y)=>EXS.findIndex(e=>e.id===x)-EXS.findIndex(e=>e.id===y);
const r5=x=>Math.round(x*2)/2,kg=x=>String(r5(x)).replace('.',LG==='en'?'.':',');
const wtxt=(e,w)=>e.bw?(w?'+'+kg(w)+' '+t('kg'):t('bw')):kg(w)+' '+t('kg')+(e.db?t('each'):'');
function lastEx(id){const L=CO().log;for(let i=L.length-1;i>=0;i--){const e=L[i].ex.find(x=>x.id===id);if(e)return e}return null}
/* двойная прогрессия: сначала повторы, на верхней границе диапазона прибавляем вес */
function rx(id){
  const c=EXD[id],l=lastEx(id);
  if(!l)return{w:c.w,r:c.a,d:''};
  let w=l.w,r=l.r,d='';
  if(l.ok===true){if(r<c.b){r++;d=t('plus_rep')}else{w=r5(w+c.i);r=c.a;d=t('plus_kg',kg(c.i))}}
  else if(l.ok===false&&(l.got||0)<c.a){w=Math.max(0,r5(w-c.i));r=c.a;d=t('minus_kg',kg(c.i))}
  return{w,r,d}}
const newItem=id=>{const x=rx(id);return{w:x.w,r:x.r,ok:null,got:0}};
function recTpl(){
  const last={};CO().log.forEach(s=>s.ex.forEach(e=>{last[e.id]=s.d}));
  const now=parse(today());let best=TPL[0],bs=-1;
  TPL.forEach(tp=>{const v=tp.ex.reduce((a,id)=>a+(last[id]?Math.round((now-parse(last[id]))/864e5):60),0)/tp.ex.length;if(v>bs+.01){bs=v;best=tp}});
  return best}
function startSes(){const c=CO(),tp=recTpl();c.cur={mode:'rec',tpl:tp.id,sel:tp.ex.slice(),items:{}};c.cur.sel.forEach(id=>{c.cur.items[id]=newItem(id)});tMsg=0}
function nextGym(){const done=new Set(CO().log.map(x=>x.d)),d=new Date();
  for(let i=0;i<14;i++){const k=dkey(d);if(GYM.includes(d.getDay())&&!done.has(k))return{k,i};d.setDate(d.getDate()+1)}
  return{k:today(),i:0}}
function nextCard(){
  const n=nextGym(),dt=parse(n.k),td=today(),lbl=n.k===td?t('today_l'):n.i===1?t('tomorrow'):t('in_days',n.i);
  return `<div class="card"><div class="row"><h2 class="sp" style="margin:0">${t('next_w')}</h2><button class="g" data-act="chist">${t('history')}</button></div>
${tMsg?`<p class="pill g" style="margin:10px 0 0">${t('w_saved')}</p>`:''}
<div class="big" style="margin-top:10px">${wdName(dt)}</div><div class="mu">${dt.toLocaleDateString(loc(),{day:'numeric',month:'long'})} · ${lbl}</div>
<div class="f"><button class="p" data-act="sstart">${n.k===td?t('start_w'):t('start_off')}</button></div>
<div class="mu" style="margin-top:8px;font-size:13px">${t('gym_info')}</div></div>`}
function sesCard(cu){
  const tp=TPL.find(x=>x.id===cu.tpl)||TPL[0],all=cu.sel.length>0&&cu.sel.every(id=>cu.items[id].ok===true),L=CO().log,lp=L[L.length-1];
  const row=id=>{const e=EXD[id],it=cu.items[id],x=rx(id),l=lastEx(id);
    return `<div class="ex"><div class="row"><b class="sp">${exN(id)}</b><span class="mu">${e.s} × ${it.r}</span></div>
${muHtml(id)}
${l?`<div class="mu ln">${t('last_time')}${wtxt(e,l.w)} × ${l.r}${l.ok===true?t('done_s'):l.ok===false?t('fail_s'):''}${x.d?' · '+x.d:''}</div>`:''}
<div class="row" style="margin-top:8px"><button class="g sm" data-act="wst" data-id="${id}" data-v="-1">−</button><b class="sp" style="text-align:center">${wtxt(e,it.w)}</b><button class="g sm" data-act="wst" data-id="${id}" data-v="1">+</button></div>
<div class="row" style="margin-top:8px"><button class="${it.ok===true?'p':'g'} sp" data-act="mk" data-id="${id}" data-v="ok">${t('done_b')}</button><button class="${it.ok===false?'bad':'g'} sp" data-act="mk" data-id="${id}" data-v="fail">${t('fail_b')}</button></div>
${it.ok===false?`<div class="row" style="margin-top:8px"><span class="mu sp">${t('reps_got')}</span><button class="g sm" data-act="gst" data-id="${id}" data-v="-1">−</button><b>${it.got}</b><button class="g sm" data-act="gst" data-id="${id}" data-v="1">+</button></div>`:''}</div>`};
  return `<div class="card"><div class="row"><h2 class="sp" style="margin:0">${t('workout',fmt(today()))}</h2><button class="g" data-act="chist">${t('history')}</button></div>
<div class="seg"><button data-act="smode" data-v="rec" class="${cu.mode==='rec'?'on':''}">${t('rec')}</button><button data-act="smode" data-v="own" class="${cu.mode==='own'?'on':''}">${t('own')}</button></div>
${cu.mode==='rec'?`<div style="margin-top:6px"><b>${t('tpl_'+tp.id)}</b></div>${lp?`<div class="mu">${t('last_tpl',esc(tplName(lp)),fmt(lp.d))}</div>`:''}`:`<div class="chips">${EXS.map(e=>`<button class="chip ${cu.sel.includes(e.id)?'on':''}" data-act="stog" data-id="${e.id}">${exN(e.id)}<small>${t('eg')[e.g]}</small></button>`).join('')}</div>`}
<div style="margin-top:6px">${cu.sel.length?cu.sel.map(row).join(''):`<p class="mu">${t('choose_ex')}</p>`}</div>
${cu.sel.length?`<label class="row" style="margin-top:10px"><input type="checkbox" data-act="sall" ${all?'checked':''}><b>${t('all_done')}</b></label>
<div class="f"><button class="p" data-act="sfin">${t('finish')}</button><button class="g" data-act="scancel">${rsAsk==='cancel'?t('sure'):t('cancel')}</button></div>`:''}</div>`}
function vHist(){
  const L=[...CO().log].reverse();
  return `<button class="g" data-act="chist">${t('back')}</button><h1 style="margin-top:12px">${t('w_hist')}</h1>
${L.length?L.map(s=>`<div class="card"><div class="row"><div class="sp"><b>${wdName(parse(s.d))}, ${fmt(s.d)}</b><div class="mu">${esc(tplName(s))}</div></div>${s.all?`<span class="pill g">${t('as_plan')}</span>`:`<span class="pill o">${t('partly')}</span>`}<button class="x" data-act="hdel" data-id="${s.id}">${hdel===s.id?t('del_q'):'×'}</button></div>
${s.ex.map(e=>{const d=EXD[e.id];return d?`<div class="li"><span class="sp">${exN(e.id)}</span><span class="mu">${e.s}×${e.r} · ${wtxt(d,e.w)}</span><span class="pill ${e.ok===true?'g':e.ok===false?'r':'o'}">${e.ok===true?t('done_b'):e.ok===false?t('fail_n',e.got||0):t('not_marked')}</span></div>`:''}).join('')}</div>`).join(''):`<div class="card"><p class="mu" style="margin:0">${t('no_w')}</p></div>`}`}
function vCoach(){
  const c=CO();
  if(cv==='hist')return vHist();
  return `<h1>${t('coach_p')}</h1>${window.ESKRules?window.ESKRules.card():''}
<div class="card"><div class="row" style="align-items:flex-start;gap:14px"><label class="avw">${av(coachF(),84)}<span class="mu" style="font-size:12px">${c.ph?t('change_ph'):t('add_ph')}</span><input type="file" accept="image/*" id="cphf" class="vh"></label>
<div class="sp"><input class="nm" data-cf="name" value="${esc(c.name)}"><div style="margin-top:6px">${ctagH(COACH)}</div>${c.ph?`<button class="lnk2" data-act="cphdel">${t('del_ph')}</button>`:''}</div></div>
<div class="f"><select data-cf="belt" style="flex:2 1 170px">${BELTS.map(x=>`<option value="${x}" ${x===c.belt?'selected':''}>${beltN(x)}</option>`).join('')}</select><label class="lb">${t('weight')}<select data-cf="w">${wOpts(c.w)}</select></label></div>
<div class="mu" style="margin-top:8px">${t('titles',rtxt(c)||'—')}</div>${recBig(coachF())}</div>
${pushCard()}
${c.cur?sesCard(c.cur):nextCard()}
${achCard(c)}
${bCard(coachF())}
${guestCard()}
<div class="card"><h2>${t('export_t')}</h2><div class="mu">${t('export_note')}</div><div class="f"><button class="g" data-act="exp">${t('export_b')}</button></div>
<div class="mu" style="margin-top:12px">${t('import_note')}</div><div class="f"><button class="g" data-act="imp">${t('import_b')}</button><input type="file" id="impf" accept=".json,application/json" class="vh"></div></div>
<div class="card"><div class="row"><div class="sp mu">${esc(t('signed_as',ME?ME.email:''))}</div><button class="g" data-act="a_out">${t('logout')}</button></div></div>
${contactCard()}
${srcCard()}`}

/* ---------- профиль ученика ---------- */
function vProf(){
  const s=sc();if(!s){cur=null;return vList()}
  const p=paidD(s),u=p?addMonth(p):'',b=badge(s),dd=u&&u>today()?u:today();
  const py=s.pays.filter(x=>!x.n).sort((x,y)=>y.d.localeCompare(x.d)).slice(0,6);
  return `<div class="row"><button class="g" data-act="back">${t('all_st_back')}</button><span class="sp"></span><button class="g" data-act="share">${t('share')}</button></div>
<div class="card" style="margin-top:12px"><div class="row" style="align-items:flex-start;gap:14px">
<label class="avw">${av(s,84)}<span class="mu" style="font-size:12px">${s.ph?t('change_ph'):t('add_ph')}</span><input type="file" accept="image/*" id="phf" class="vh"></label>
<div class="sp"><input class="nm" data-f="name" value="${esc(s.name)}"><div class="mu">${t('beltOf',beltN(s.belt))}${s.w?' · '+wT(s.w)+' '+t('kg'):''}${s.age?' · '+t('years',s.age):''}</div>${s.tel?`<div class="mu"><a href="${esc(waUrl(s.tel))}" target="_blank" rel="noopener" style="color:inherit">WhatsApp ${esc(s.tel)}</a></div>`:''}${s.uid?`<div class="mu vtl">${vt(s)} ${t('verified')}</div>`:''}${isInd(s)?'':recBig(s)}${s.ph?`<button class="lnk2" data-act="phdel">${t('del_ph')}</button>`:''}</div></div>${coachCallRow(s)}
<div class="f"><select data-f="g" style="flex:2 1 200px">${pOpts(progSel(s))}</select><select data-f="belt" style="flex:1 1 130px">${BELTS.map(x=>`<option value="${x}" ${x===s.belt?'selected':''}>${beltN(x)}</option>`).join('')}</select></div>
<div class="f"><label class="lb">${t('weight')}<select data-f="w">${wOpts(s.w)}</select></label><label class="lb">${t('age')}<input type="number" data-f="age" value="${s.age||''}" inputmode="numeric"></label></div></div>
${accCard(s)}
${achCard(s)}
${isInd(s)?'':bCard(s)}
${isInd(s)?pkgCard(s):s.g==='e'?`<div class="card"><h2>${t('payment')}</h2><div class="row"><div class="sp">${t('elite_note')}</div><span class="pill k">${GN('e')}</span></div></div>`:`<div class="card"><h2>${t('payment')}</h2>
<div class="row"><div class="sp"><div class="big">${p?t('until',fmt(u)):t('no_pays_yet')}</div><div class="mu">${p?t('last_pay',fmt(p)):''}</div></div><span class="pill ${b[1]}">${b[0]}</span></div>
<div class="f"><input type="date" id="pd" value="${dd}"><input type="number" id="pa" value="${PR[s.g]}" inputmode="numeric" style="max-width:110px"><button class="p" data-act="pay">${t('record')}</button></div>
${py.map(x=>`<div class="li"><div class="sp">${fmt(x.d)} · ${money(x.a)}</div><button class="x" data-act="delPay" data-id="${x.id}">×</button></div>`).join('')}</div>`}
${calCard(s)}
<p style="text-align:center"><button class="dl" data-act="del">${delAsk===s.id?t('del_st2'):t('del_st')}</button></p>`;
}

/* пакет занятий в профиле (тренер) */
function pkgCard(s){const I=pkgInfo(s),b=pkgBadge(s),L=s.pays.filter(x=>x.n).sort((x,y)=>y.d.localeCompare(x.d)).slice(0,8);
  return `<div class="card"><h2>${t('pkg_t')}</h2>
<div class="row"><div class="sp"><div class="big">${t('pkg_left',I.left)}</div><div class="mu">${t('pkg_stat',I.att,I.miss,I.charged,I.gift)}</div></div><span class="pill ${b[1]}">${b[0]}</span></div>
<div class="mu" style="margin-top:8px">${t('ind_sched')}. ${t('pkg_rule')}</div>
<div class="mu" style="margin-top:12px"><b>${t('pkg_new')}</b></div>
<div class="f"><input type="date" id="pd" value="${today()}"><input type="number" id="pa" value="${PKG_PRICE}" inputmode="numeric" style="max-width:110px"><button class="p" data-act="pay">${t('record')}</button></div>
${L.length?L.map(x=>`<div class="li"><div class="sp">${fmt(x.d)} · ${t('pkg_line',money(x.a))}</div><button class="x" data-act="delPay" data-id="${x.id}">×</button></div>`).join(''):`<p class="mu" style="margin:8px 0 0">${t('pkg_none')}</p>`}</div>`}

/* ---------- профиль в картинку и PDF ---------- */
const FONT='-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
const SCL={bg:'#f2f2f2',card:'#ffffff',tx:'#111111',mu:'#6b6b6b',bd:'#dcdcdc',g:['#e5f0e9','#23663f'],o:['#f6eed9','#7a5a10'],r:['#f7e4e2','#a3271f'],k:['#111111','#ffffff']};
function loadImg(src){return new Promise(r=>{if(!src)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src})}
function rrect(x,X,Y,w,h,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath()}
function clipT(x,s,max){s=String(s);if(x.measureText(s).width<=max)return s;while(s.length>1&&x.measureText(s+'…').width>max)s=s.slice(0,-1);return s+'…'}
function payTxt(s){const n=left(s);if(n===null)return[t('b_unpaid'),'r'];if(n<0)return[t('b_debt',-n),'r'];if(n===0)return[t('b_last'),'o'];return[t('b_left',n),n<=7?'o':'g']}
async function drawProfile(s,o){
  const W=1080,P=44,CW=W-2*P,IP=40,L=P+IP,R=W-P-IP,c=document.createElement('canvas');c.width=W;c.height=4800;
  const x=c.getContext('2d'),F=(w,z)=>{x.font=w+' '+z+'px '+FONT},T=(s2,X,Y,col)=>{x.fillStyle=col||SCL.tx;x.fillText(s2,X,Y)},UP=s2=>s2.toLocaleUpperCase(loc());
  x.fillStyle=SCL.bg;x.fillRect(0,0,W,c.height);x.textBaseline='alphabetic';
  x.fillStyle='#000';x.fillRect(0,0,W,180);
  const logo=await loadImg(ICON);if(logo)x.drawImage(logo,P,28,124,124);
  F(700,42);T(t('img_title'),P+150,86,'#fff');F(400,27);T(t('sub'),P+150,130,'#a0a0a0');
  x.textAlign='right';T(fmt4(today()),W-P,86,'#a0a0a0');x.textAlign='left';
  let y=180+P;
  const block=rows=>{const h=40+rows.reduce((a,r)=>a+r.h,0)+30;x.fillStyle=SCL.card;rrect(x,P,y,CW,h,24);x.fill();x.strokeStyle=SCL.bd;x.lineWidth=2;x.stroke();let yy=y+40;rows.forEach(r=>{r.d(yy);yy+=r.h});y+=h+24};
  const ttl=s2=>({h:50,d:yy=>{F(600,25);T(UP(s2),L,yy+24,SCL.mu)}});
  const txt=(s2,z,col,h)=>({h:h||52,d:yy=>{F(400,z||30);T(clipT(x,s2,R-L),L,yy+34,col)}});
  const sep=yy=>{x.strokeStyle=SCL.bd;x.lineWidth=2;x.beginPath();x.moveTo(L,yy);x.lineTo(R,yy);x.stroke()};
  const pill=(s2,k,xr,yc)=>{F(600,27);const w=x.measureText(s2).width+36;x.fillStyle=SCL[k][0];rrect(x,xr-w,yc-24,w,48,10);x.fill();T(s2,xr-w+18,yc+10,SCL[k][1]);return w};
  const ph=s.ph&&PH[s.id]?await loadImg(PH[s.id].d):null;
  block([{h:230,d:yy=>{
    const Dm=230,X0=L;x.save();x.beginPath();x.arc(X0+Dm/2,yy+Dm/2,Dm/2,0,Math.PI*2);x.closePath();x.clip();
    if(ph)x.drawImage(ph,X0,yy,Dm,Dm);else{x.fillStyle='#e6e6e6';x.fillRect(X0,yy,Dm,Dm);F(600,84);x.textAlign='center';T(ini(s.name),X0+Dm/2,yy+Dm/2+30,'#777');x.textAlign='left'}
    x.restore();
    const X=X0+Dm+40,MW=R-X;let z=60;F(700,z);while(z>38&&x.measureText(s.name).width>MW){z-=2;F(700,z)}
    T(clipT(x,s.name,MW),X,yy+70);
    x.fillStyle=BC[s.belt]||'#ccc';rrect(x,X,yy+104,120,30,6);x.fill();if(s.belt==='Белый'){x.strokeStyle='#b5b5b5';x.lineWidth=2;x.stroke()}
    F(500,32);T(t('beltOf',beltN(s.belt)),X+140,yy+131);
    F(400,30);T(clipT(x,[s.w?wT(s.w)+' '+t('kg'):'',(isInd(s)?t('prog_ind'):t('group_of',GN(s.g)))].filter(Boolean).join(' · '),MW),X,yy+192,SCL.mu)}}]);
  if(o.ach){const a=(s.ach||[]).slice(0,12);
    block([ttl(t('ach')),...(a.length?a.map((q,i)=>({h:68,d:yy=>{if(i)sep(yy+2);F(600,24);const tg=medal(q.p),tw=x.measureText(tg).width+28;x.strokeStyle=SCL.bd;x.lineWidth=2;rrect(x,L,yy+14,tw,42,8);x.stroke();T(tg,L+14,yy+43,SCL.mu);
      F(400,24);const yw=q.y?x.measureText(q.y).width+20:0;if(q.y){x.textAlign='right';T(q.y,R,yy+44,SCL.mu);x.textAlign='left'}
      F(600,30);T(clipT(x,q.t,R-L-tw-24-yw),L+tw+20,yy+45)}})):[txt(t('nothing'),28,SCL.mu)])])}
  if(o.fit&&!isInd(s)){const rs=bRecs(s.id),w=rs.filter(r=>r.w===s.id).length,RC=recOf(s.id);
    block([ttl(t('fights')),txt(RC.n?t('rec_s',RC.txt):t('no_fights'),RC.n?32:28,RC.n?SCL.tx:SCL.mu,58),
      ...rs.slice(0,8).map(r=>({h:90,d:yy=>{const me=r.a===s.id,win=r.w===s.id,dr=isDraw(r);sep(yy+4);const pw=pill(dr?t('draw'):isNS(r)&&!win?t('ns_t'):t(win?'win':'loss')+' · '+t('ml_'+mOf(r)),dr?'k':win?'g':'r',R,yy+46);
        F(600,30);T(clipT(x,t('vs',fmt(r.d),pname(me?r.b:r.a)),R-L-pw-20),L,yy+42);F(400,26);T(t('score',me?r.ta:r.tb,me?r.tb:r.ta)+(r.f?' · '+fmtN(r.f):'')+' · '+fp(ptsFor(r,s.id)),L,yy+78,SCL.mu)}}))])}
  if(o.pay&&isInd(s)){const I=pkgInfo(s),b=pkgBadge(s);
    block([ttl(t('pkg_t')),{h:66,d:yy=>{F(700,50);T(t('pkg_left',I.left),L,yy+48);pill(b[0],b[1],R,yy+32)}},
      txt(t('pkg_stat',I.att,I.miss,I.charged,I.gift),28,SCL.mu,50),txt(t('ind_sched')+' · '+t('pkg_price_s'),28,SCL.mu,50)])}
  else if(o.pay&&s.g==='e')block([ttl(t('payment')),{h:60,d:yy=>{F(400,30);T(clipT(x,t('elite_note'),R-L-200),L,yy+38);pill(GN('e'),'k',R,yy+26)}}]);
  else if(o.pay){const p=paidD(s),u=p?addMonth(p):'',py=s.pays.filter(q=>!q.n).sort((a,b)=>b.d.localeCompare(a.d)).slice(0,3),b=payTxt(s);
    block([ttl(t('payment')),
      {h:66,d:yy=>{F(700,50);T(p?t('until',fmt(u)):t('no_pays_yet'),L,yy+48);pill(b[0],b[1],R,yy+32)}},
      txt((p?t('last_pay',fmt(p))+' · ':'')+t('month_price',money(PR[s.g])),28,SCL.mu,50),
      ...py.map(q=>({h:60,d:yy=>{sep(yy+6);F(400,30);T(fmt(q.d)+' · '+money(q.a),L,yy+46)}}))])}
  if(o.att){const ym=cm||today().slice(0,7),pp=ym.split('-').map(Number),n=new Date(pp[0],pp[1],0).getDate(),off=(new Date(pp[0],pp[1]-1,1).getDay()+6)%7,rec={},st=mstat(s,ym),wds=wdShort();
    s.att.forEach(a=>{rec[a.d]=a});
    const cells=[];for(let i=0;i<off;i++)cells.push(null);for(let d=1;d<=n;d++)cells.push(d);while(cells.length%7)cells.push(null);
    const cw=(R-L)/7,ab=s.att.filter(a=>!a.s&&a.d.startsWith(ym)).sort((a,b)=>a.d.localeCompare(b.d)).slice(0,8),rows=[ttl(t('attendance')+' · '+mname(ym)),txt(t('att_sum',st.ok,st.M,st.no),32,SCL.tx,58),
      {h:46,d:yy=>{F(600,24);x.textAlign='center';wds.forEach((w,i)=>T(w,L+cw*i+cw/2,yy+28,hdIdx(s).includes(i)?SCL.tx:SCL.mu));x.textAlign='left'}}];
    for(let wk=0;wk<cells.length/7;wk++)rows.push({h:88,d:yy=>{for(let i=0;i<7;i++){const d=cells[wk*7+i];if(!d)continue;const k=ym+'-'+pad(d),tr=daysOf(s).includes(new Date(pp[0],pp[1]-1,d).getDay()),r=rec[k],cx=L+cw*i+cw/2,bw=Math.min(104,cw-12),bx=cx-bw/2,by=yy+6;
      F(r?700:500,28);x.textAlign='center';
      if(r){const k2=r.s?'g':'r';x.fillStyle=SCL[k2][0];rrect(x,bx,by,bw,74,10);x.fill();x.strokeStyle=SCL[k2][1];x.lineWidth=2;x.stroke();T(String(d),cx,by+47,SCL[k2][1])}
      else if(tr){x.setLineDash([7,6]);x.strokeStyle='#8a8a8a';x.lineWidth=2;rrect(x,bx,by,bw,74,10);x.stroke();x.setLineDash([]);T(String(d),cx,by+47)}
      else T(String(d),cx,by+47,'#b0b0b0');
      x.textAlign='left'}}});
    rows.push(txt(t('legend_s'),24,SCL.mu,48));
    if(ab.length){rows.push({h:56,d:yy=>{F(600,25);T(UP(t('absences')),L,yy+40,SCL.mu)}});ab.forEach(a=>rows.push({h:56,d:yy=>{sep(yy+4);F(600,28);T(fmt(a.d),L,yy+42);F(400,28);T(clipT(x,a.r||t('no_reason'),R-L-150),L+150,yy+42,SCL.mu)}}))}
    block(rows)}
  F(400,24);T(t('coach_foot',CO().name),P+4,y+18,SCL.mu);
  const H=Math.min(c.height,y+44),out=document.createElement('canvas');out.width=W;out.height=H;out.getContext('2d').drawImage(c,0,0);
  return out}
function hex16(s){let h='FEFF';for(const ch of s){const cp=ch.codePointAt(0);if(cp>0xffff){const v=cp-0x10000;h+=(0xD800+(v>>10)).toString(16).padStart(4,'0')+(0xDC00+(v&1023)).toString(16).padStart(4,'0')}else h+=cp.toString(16).padStart(4,'0')}return h.toUpperCase()}
function makePdf(jpg,w,h,title){
  const pw=595.28,ph=+(pw*h/w).toFixed(2),enc=new TextEncoder(),parts=[],off=[];let len=0;
  const put=v=>{const b=typeof v==='string'?enc.encode(v):v;parts.push(b);len+=b.length};
  const obj=(n,body)=>{off[n]=len;put(n+' 0 obj\n'+body+'\nendobj\n')};
  put('%PDF-1.4\n');put(new Uint8Array([37,226,227,207,211,10]));
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pw+' '+ph+'] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
  off[4]=len;put('4 0 obj\n<< /Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n');put(jpg);put('\nendstream\nendobj\n');
  const cs='q '+pw+' 0 0 '+ph+' 0 0 cm /Im0 Do Q';
  obj(5,'<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream');
  obj(6,'<< /Title <'+hex16(title)+'> /Producer (BJJ coach journal) >>');
  const xr=len;let s='xref\n0 7\n0000000000 65535 f \n';for(let i=1;i<=6;i++)s+=String(off[i]).padStart(10,'0')+' 00000 n \n';
  put(s+'trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n'+xr+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'})}
async function buildShare(){
  if(!shr)return;const me=shr,tok=me.tok=uid();me.busy=1;me.msg='';
  try{
    const s=S.st.find(q=>q.id===me.sid),cv2=await drawProfile(s,me.opt);
    const png=await new Promise(r=>cv2.toBlob(r,'image/png')),jpg=await new Promise(r=>cv2.toBlob(r,'image/jpeg',.92));
    if(shr!==me||me.tok!==tok)return;
    const pdf=makePdf(new Uint8Array(await new Response(jpg).arrayBuffer()),cv2.width,cv2.height,t('pdf_t',s.name));
    if(me.url)URL.revokeObjectURL(me.url);
    me.png=png;me.pdf=pdf;me.url=URL.createObjectURL(png);me.busy=0;
  }catch(e){me.busy=0;me.msg='build_fail'}
  if(shr===me)renderSheet()}
const fname=n=>String(n).replace(/[^\p{L}\p{N} ._-]/gu,'').replace(/\s+/g,' ').trim()||'BJJ';
async function shareFile(k){
  const me=shr;if(!me||!me.png||me.busy)return;
  const s=S.st.find(q=>q.id===me.sid),blob=k==='pdf'?me.pdf:me.png,name=t('file')+' '+fname(s?s.name:'')+(k==='pdf'?'.pdf':'.png');
  let file=null;try{file=new File([blob],name,{type:blob.type})}catch(e){}
  if(file&&navigator.share&&navigator.canShare){let can=false;try{can=navigator.canShare({files:[file]})}catch(e){}
    if(can){try{await navigator.share({files:[file]});return}catch(e){if(e&&e.name==='AbortError')return}}}
  try{const dl=window.claude?await claude.use('downloads'):null;
    if(dl){await dl.save({filename:name,data:blob});me.msg='sent';renderSheet();return}}
  catch(e){const c=e&&e.code;if(c==='declined')return;if(c==='rate_limited'){me.msg='busy_dl';renderSheet();return}}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)}
  catch(e){me.msg='save_fail';renderSheet()}}
function renderSheet(){
  const el=$('#sheet');if(!el)return;
  const s=shr&&S.st.find(q=>q.id===shr.sid);
  if(!s){shr=null;sheetOut(el);el.innerHTML='';document.body.classList.remove('lock');return}
  const shs=S.st.find(x=>x.id===shr.sid),O=[['ach',t('ach').split(' ')[0]],['fit',t('fights')],['pay',isInd(shs)?t('pkg_t'):t('payment')],['att',t('attendance')]].filter(x=>!(x[0]==='fit'&&isInd(shs))),rd=shr.png&&!shr.busy;
  el.innerHTML=`<div class="ov" data-act="shx"></div><div class="sh${shr.fresh?' up':''}">
<div class="row"><b class="sp" style="font-size:17px">${t('share_t')}</b><button class="x" data-act="shx" aria-label="${esc(t('close'))}">×</button></div>
<div class="mu">${esc(t('include',s.name))}</div>
<div class="chips">${O.map(q=>`<button class="chip ${shr.opt[q[0]]?'on':''}" data-act="sho" data-v="${q[0]}">${q[1]}</button>`).join('')}</div>
<div class="pv">${shr.url?`<img src="${shr.url}" alt="">`:`<span class="mu">${t('preparing')}</span>`}</div>
<div class="f"><button class="p" data-act="shs" data-v="png" ${rd?'':'disabled'}>${t('send_img')}</button><button class="g" data-act="shs" data-v="pdf" ${rd?'':'disabled'}>${t('send_pdf')}</button></div>
<div class="mu" style="margin-top:8px">${shr.busy&&shr.url?t('updating'):shr.msg?esc(t(shr.msg)):''}</div></div>`;
  shr.fresh=0;document.body.classList.add('lock')}

/* ---------- действия ---------- */
const A={
  lang:b=>{setLang(b.dataset.v)},
  flt:b=>{flt=b.dataset.v;adding=false;fOpen=false},
  add:()=>{adding=!adding},
  cancel:()=>{adding=false},
  open:b=>{mem.st=scrollY;cur=b.dataset.id;delAsk=null;cm=today().slice(0,7);selD='';go('push')},
  back:()=>{cur=null;delAsk=null;go('pop')},
  addSt:()=>{const name=$('#nn').value.trim();if(!name)return 0;
    const gv=$('#ng').value,ind=gv==='ind',g=ind?'o':gv,s={id:uid(),name,g,belt:$('#nb').value,w:+$('#nw').value||'',pays:[],att:[]},pd=$('#np').value;
    if(ind){s.prog='ind';s.ps=pd&&pd<today()?pd:today()}
    if(pd)s.pays.push(ind?{id:uid(),d:pd,a:PKG_PRICE,n:PKG}:{id:uid(),d:pd,a:PR[g]});S.st.push(s);adding=false;save()},
  pay:()=>{const s=sc();if(isInd(s))s.pays.push({id:uid(),d:$('#pd').value||today(),a:+$('#pa').value||PKG_PRICE,n:PKG});else s.pays.push({id:uid(),d:$('#pd').value||today(),a:+$('#pa').value||0});save()},
  delPay:b=>{const s=sc();s.pays=s.pays.filter(x=>x.id!==b.dataset.id);save()},
  day:b=>{selD=selD===b.dataset.v?'':b.dataset.v},
  cmv:b=>{cm=shiftM(cm,+b.dataset.v);selD=''},
  tm:b=>{topM=shiftM(topM,+b.dataset.v)},
  topt:()=>{topOpen=!topOpen},
  frt:()=>{frOpen=!frOpen},
  rkq:()=>{rkQ=!rkQ},
  srct:()=>{srcOpen=!srcOpen},
  pg:b=>{const v=b.dataset.v;
    if(v===page){const sub=(v==='st'&&cur)||(v==='fight'&&bout)||(v==='coach'&&cv==='hist');if(!sub)return 0;
      if(v==='st'){cur=null;delAsk=null}if(v==='fight')bout='';if(v==='coach')cv='main';go('pop');return}
    go(curTabs().indexOf(v)>curTabs().indexOf(page)?'tr':'tl');page=v;tMsg=0},
  fopen:()=>{fOpen=!fOpen},
  bout:b=>{const k=b.dataset.k;if(tm.key!==k){tm={run:false,end:0,left:TM0,key:k};wake(false)}mem.fight=scrollY;bout=k;rsAsk='';go('push')},
  bback:()=>{bout='';go('pop')},
  tgo:()=>{if(!tm.run){if(tm.left<=0)tm.left=TM0;tm.end=Date.now()+tm.left*1000;tm.run=true;tm.key=bout;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume&&AC.resume()}catch(e){}wake(true)}else{tm.left=tleft();tm.run=false;wake(false)}},
  trst:()=>{tm={run:false,end:0,left:TM0,key:bout};wake(false)},
  sc:b=>{const ev=sbo()[b.dataset.s],v=+b.dataset.v;if(v>0)ev.push({id:uid(),v,t:'m'});else{const i=lastIdx(ev,e=>e.t==='m'&&e.v===-v);if(i>=0)ev.splice(i,1);else if(sbT(ev)>=-v)ev.push({id:uid(),v,t:'m'})}syncRes();save()},
  sa:b=>{sbo()[b.dataset.s].push({id:uid(),v:1,t:'a'});syncRes();save()},
  sp2:b=>{sbo()[b.dataset.s==='a'?'b':'a'].push({id:uid(),v:1,t:'p'});syncRes();save()},
  sdel:b=>{const ev=sbo()[b.dataset.s],i=ev.findIndex(e=>e.id===b.dataset.id);if(i>=0)ev.splice(i,1);syncRes();save()},
  win:b=>{const F=FG(),sb=sbo(),id=b.dataset.id,rr=curRes(sb);
    if(rr&&(isDraw(rr)||isNS(rr))){F.res=F.res.filter(r=>r!==rr);sb.rid='';sb.pw=id;save();return}
    if(rr){if(rr.w===id){F.res=F.res.filter(r=>r!==rr);sb.rid='';sb.pw=''}else rr.w=id;save();return}
    sb.pw=sb.pw===id?'':id;save()},
  how:b=>{const F=FG(),sb=sbo(),m=b.dataset.v,rr=curRes(sb);if(!MTH.includes(m))return 0;
    if(rr){rr.m=m;save();return}
    if(!sb.pw)return 0;const ids=bout.split('|');sb.rid=uid();
    F.res.push({id:sb.rid,k:bout,d:today(),a:ids[0],b:ids[1],ta:sbT(sb.a),tb:sbT(sb.b),w:sb.pw,m,f:sb.f||F.fmt||'gi',ab:BI((fgt(ids[0])||{}).belt),bb:BI((fgt(ids[1])||{}).belt)});sb.pw='';save()},
  bns:b=>{const F=FG(),sb=sbo(),rr=curRes(sb),lo=b.dataset.id,ids=bout.split('|'),w=ids[0]===lo?ids[1]:ids[0];if(!ids.includes(lo))return 0;
    if(rr&&isNS(rr)&&rr.w===w){F.res=F.res.filter(r=>r!==rr);sb.rid='';sb.pw='';save();return}
    if(rr){rr.w=w;rr.m='ns';sb.pw='';save();return}
    sb.rid=uid();sb.pw='';F.res.push({id:sb.rid,k:bout,d:today(),a:ids[0],b:ids[1],ta:sbT(sb.a),tb:sbT(sb.b),w,m:'ns',f:sb.f||F.fmt||'gi',ab:BI((fgt(ids[0])||{}).belt),bb:BI((fgt(ids[1])||{}).belt)});save()},
  bdraw:()=>{const F=FG(),sb=sbo(),rr=curRes(sb);
    if(rr&&isDraw(rr)){F.res=F.res.filter(r=>r!==rr);sb.rid='';sb.pw='';save();return}
    if(rr){rr.w='';rr.m='draw';sb.pw='';save();return}
    const ids=bout.split('|');sb.rid=uid();sb.pw='';
    F.res.push({id:sb.rid,k:bout,d:today(),a:ids[0],b:ids[1],ta:sbT(sb.a),tb:sbT(sb.b),w:'',m:'draw',f:sb.f||F.fmt||'gi',ab:BI((fgt(ids[0])||{}).belt),bb:BI((fgt(ids[1])||{}).belt)});save()},
  bfmt:b=>{const sb=sbo(),v=b.dataset.v==='nogi'?'nogi':'gi',rr=curRes(sb);sb.f=v;if(rr)rr.f=v;save()},
  ffmt:b=>{FG().fmt=b.dataset.v==='nogi'?'nogi':'gi';save()},
  sreset:()=>{if(rsAsk!==bout){rsAsk=bout;return}const F=FG(),sb=F.sb[bout];if(sb&&sb.rid)F.res=F.res.filter(x=>x.id!==sb.rid);F.sb[bout]={a:[],b:[]};rsAsk='';save()},
  chist:()=>{if(cv==='hist'){cv='main';go('pop')}else{mem.coach=scrollY;cv='hist';go('push')}hdel=''},
  hdel:b=>{if(hdel!==b.dataset.id){hdel=b.dataset.id;return}const c=CO();c.log=c.log.filter(x=>x.id!==hdel);hdel='';save()},
  sstart:()=>{startSes();rsAsk='';save()},
  smode:b=>{const cu=CO().cur,m=b.dataset.v;if(!cu||cu.mode===m)return 0;cu.mode=m;if(m==='rec'){const tp=recTpl();cu.tpl=tp.id;cu.sel=tp.ex.slice();cu.items={};cu.sel.forEach(id=>{cu.items[id]=newItem(id)})}save()},
  stog:b=>{const cu=CO().cur,id=b.dataset.id;if(!cu)return 0;const i=cu.sel.indexOf(id);if(i>=0){cu.sel.splice(i,1);delete cu.items[id]}else{cu.sel.push(id);cu.items[id]=newItem(id);cu.sel.sort(byOrd)}save()},
  wst:b=>{const cu=CO().cur,it=cu&&cu.items[b.dataset.id];if(!it)return 0;it.w=Math.max(0,r5(it.w+ +b.dataset.v*EXD[b.dataset.id].i));save()},
  gst:b=>{const cu=CO().cur,it=cu&&cu.items[b.dataset.id];if(!it)return 0;it.got=Math.max(0,Math.min(it.r,it.got+ +b.dataset.v));save()},
  mk:b=>{const cu=CO().cur,it=cu&&cu.items[b.dataset.id];if(!it)return 0;if(b.dataset.v==='ok')it.ok=it.ok===true?null:true;else if(it.ok===false)it.ok=null;else{it.ok=false;it.got=Math.max(0,it.r-1)}save()},
  sall:()=>{const cu=CO().cur;if(!cu)return 0;const all=cu.sel.length>0&&cu.sel.every(id=>cu.items[id].ok===true);cu.sel.forEach(id=>{cu.items[id].ok=all?null:true});save()},
  sfin:()=>{const c=CO(),cu=c.cur;if(!cu||!cu.sel.length)return 0;const tid=cu.mode==='rec'?cu.tpl:'own';
    c.log.push({id:uid(),d:today(),tid,tpl:D.ru['tpl_'+tid],all:cu.sel.every(id=>cu.items[id].ok===true),ex:cu.sel.map(id=>{const it=cu.items[id],e=EXD[id];return{id,w:it.w,r:it.r,s:e.s,ok:it.ok,got:it.ok===false?it.got:null}})});
    c.cur=null;tMsg=1;save()},
  scancel:()=>{if(rsAsk!=='cancel'){rsAsk='cancel';return}rsAsk='';CO().cur=null;save()},
  addAch:()=>{const o=page==='coach'?CO():sc(),v=$('#ac_t').value.trim();if(!o||!v)return 0;(o.ach=o.ach||[]).push({id:uid(),t:v,p:$('#ac_p').value,y:$('#ac_y').value.trim()});save()},
  delAch:b=>{const o=page==='coach'?CO():sc();if(o)o.ach=(o.ach||[]).filter(x=>x.id!==b.dataset.id);save()},
  fgen:()=>{fMsg=genFights(FG().pairs.length>0);save()},
  fgrp:b=>{const F=FG(),g=b.dataset.v,G=(F.grp||GRP).slice(),i=G.indexOf(g);if(i>=0)G.splice(i,1);else G.push(g);F.grp=GRP.filter(x=>G.includes(x));fMsg=[];save()},
  cycreset:()=>{FG().cs=today();fMsg=[];save()},
  fx:b=>{const e=FG().ex,i=e.indexOf(b.dataset.id);if(i<0)e.push(b.dataset.id);else e.splice(i,1);save()},
  mark:b=>{const s=sc(),v=+b.dataset.v;if(!selD)return 0;s.att=s.att.filter(x=>x.d!==selD);if(v>=0)s.att.push({id:uid(),d:selD,t:$('#at').value,s:v,r:v?'':$('#ar').value.trim(),st:'ok',by:'coach'});save()},
  del:()=>{if(delAsk!==cur){delAsk=cur;return}phRemove(cur);S.st=S.st.filter(x=>x.id!==cur);cur=null;delAsk=null;go('pop');save()},
  phdel:()=>{const s=sc();if(!s)return 0;phRemove(s.id);s.ph=0;save()},
  share:()=>{const s=sc();if(!s)return 0;shr={sid:s.id,opt:{pay:1,att:1,ach:1,fit:1},fresh:1};buildShare()},
  shx:()=>{if(shr&&shr.url)URL.revokeObjectURL(shr.url);shr=null},
  sho:b=>{if(!shr)return 0;const k=b.dataset.v;shr.opt[k]=shr.opt[k]?0:1;buildShare()},
  shs:b=>{shareFile(b.dataset.v);return 0},
  exp:()=>{exportAll();return 0}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.closest('.ghost'))return;const f=A[b.dataset.act];if(f&&f(b)!==0)render()});
document.addEventListener('change',e=>{const el=e.target;
  if(el.id==='phf'){const f=el.files&&el.files[0];el.value='';if(f)setPhoto(f);return}
  if(el.id==='cphf'){const f=el.files&&el.files[0];el.value='';if(f)setPhoto(f,true);return}
  const f=el.dataset.f,s=sc();if(!f||!s)return;
  if(f==='name'){if(!el.value.trim()){el.value=s.name;return}s.name=el.value.trim()}
  else if(f==='w'||f==='age')s[f]=el.value===''?'':+el.value;
  else if(f==='g'){if(el.value==='ind'){if(!isInd(s)){s.prog='ind';s.ps=today()}}else{s.prog='grp';s.g=el.value}}
  else s[f]=el.value;
  save();if(f==='g'||f==='belt'||f==='w')render()});
document.addEventListener('input',e=>{if(e.target.id!=='q')return;const v=e.target.value.trim().toLowerCase();document.querySelectorAll('.si').forEach(r=>{r.style.display=r.dataset.n.includes(v)?'':'none'})});
document.addEventListener('change',e=>{const el=e.target,d=el.dataset;
  if(d.fcnt){FG().cnt=+el.value;save()}
  else if(d.cf){const c=CO();if(d.cf==='name'){if(!el.value.trim()){el.value=c.name;return}c.name=el.value.trim()}else if(d.cf==='w')c.w=el.value===''?'':+el.value;else c[d.cf]=el.value;save()}
});

/* ---------- отрисовка и переходы ---------- */
const RM=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
/* ---------- плавность ----------
   Экран «вырастает» из строки, на которую нажали, а фото перелетает на своё место; назад — складывается обратно.
   Вкладки выезжают в нужную сторону, карточки поднимаются по очереди. Раскрытие блоков раздвигает соседние карточки. */
const EZ='cubic-bezier(.32,.72,0,1)',FXON=()=>!RM()&&!!Element.prototype.animate;
let TAPR=null;
document.addEventListener('click',e=>{TAPR=null;const b=e.target.closest&&e.target.closest('[data-act]');if(!b||b.closest('.ghost'))return;
  const row=b.closest('.li,.si,.srow,.card')||b,r=row.getBoundingClientRect(),a=row.querySelector('.av,.gav'),ar=a&&a.getBoundingClientRect();
  TAPR={at:Date.now(),t:r.top,l:r.left,w:r.width,h:r.height,av:ar&&{t:ar.top,l:ar.left,w:ar.width}}},true);
const tapped=()=>TAPR&&Date.now()-TAPR.at<120?TAPR:null;
const rise=(els,o)=>{if(!FXON())return;[...els].slice(0,9).forEach((el,i)=>el.animate([{opacity:0,transform:`translate(${o&&o.x||0}px,${o&&o.y!=null?o.y:16}px)`},{opacity:1,transform:'none'}],{duration:420,delay:i*32,easing:EZ,fill:'backwards'}))};
/* обрезка элемента до прямоугольника нажатой строки (координаты экрана) */
const clipTo=(el,z)=>{const r=el.getBoundingClientRect(),n=x=>Math.max(0,x).toFixed(1)+'px';return `inset(${n(z.t-r.top)} ${n(r.right-z.l-z.w)} ${n(r.bottom-z.t-z.h)} ${n(z.l-r.left)} round 20px)`};
const flyAv=(el,a,back)=>{if(!el||!a)return;const r=el.getBoundingClientRect();if(!r.width)return;const f={transformOrigin:'0 0',transform:`translate(${a.l-r.left}px,${a.t-r.top}px) scale(${a.w/r.width})`},o={transformOrigin:'0 0',transform:'none'};el.animate(back?[o,f]:[f,o],{duration:460,easing:EZ,fill:back?'forwards':'none'})};
/* раскрытие и сворачивание на том же экране */
const flipSnap=v=>{const o={};[...v.children].forEach((c,i)=>{const h=c.querySelector&&c.querySelector('h2'),k=(h?h.textContent:c.tagName+i),r=c.getBoundingClientRect();if(!(k in o))o[k]={t:r.top,h:r.height}});return o};
const flipPlay=(v,o)=>{if(!o||!FXON())return;[...v.children].forEach((c,i)=>{const h=c.querySelector&&c.querySelector('h2'),k=(h?h.textContent:c.tagName+i),p=o[k],r=c.getBoundingClientRect();if(r.top>innerHeight*1.5)return;
  if(!p){if(c.classList.contains('card'))c.animate([{opacity:0,transform:'scale(.97)'},{opacity:1,transform:'none'}],{duration:320,easing:EZ});return}
  const dy=p.t-r.top,dh=r.height-p.h,K=[{},{}];if(Math.abs(dy)>1){K[0].transform=`translateY(${dy}px)`;K[1].transform='none'}
  if(dh>2){K[0].clipPath=`inset(0 0 ${dh}px 0 round 20px)`;K[1].clipPath='inset(0 0 0 0 round 20px)'}
  if(K[0].transform||K[0].clipPath)c.animate(K,{duration:380,easing:EZ})})};
/* окна снизу уезжают вниз, а не пропадают */
function sheetOut(el){if(!el||!el.innerHTML||!FXON())return;const g=document.createElement('div');g.className='shx';g.setAttribute('aria-hidden','true');const sh=el.querySelector('.sh'),st=sh?sh.scrollTop:0;while(el.firstChild)g.appendChild(el.firstChild);
  g.querySelectorAll('[id],[data-act]').forEach(x=>{x.removeAttribute('id');x.removeAttribute('data-act')});document.body.appendChild(g);
  const s=g.querySelector('.sh'),o=g.querySelector('.ov');if(s){s.classList.remove('up');s.scrollTop=st;s.animate([{transform:'none'},{transform:'translateY(105%)'}],{duration:300,easing:'cubic-bezier(.4,0,.8,.4)',fill:'forwards'})}
  if(o)o.animate([{opacity:1},{opacity:0}],{duration:300,fill:'forwards'});setTimeout(()=>g.remove(),310)}
function slide(v,html,m,y,z){
  document.querySelectorAll('.ghost').forEach(g=>g.remove());
  const r=v.getBoundingClientRect(),g=document.createElement('div');
  g.className='ghost g-'+m;g.style.top=r.top+'px';g.style.left=r.left+'px';g.style.width=r.width+'px';
  while(v.firstChild)g.appendChild(v.firstChild);
  g.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
  document.body.appendChild(g);
  if(!FXON()||!z){v.innerHTML=html;v.className='a-'+m;scrollTo(0,y);
    clearTimeout(aT);aT=setTimeout(()=>{document.querySelectorAll('.ghost').forEach(q=>q.remove());v.className=''},380);return}
  const D={duration:460,easing:EZ,fill:'both'};let an;
  if(m==='push'){v.innerHTML=html;v.className='z-top';scrollTo(0,y);
    const p=z.av;an=v.animate([{clipPath:clipTo(v,z)},{clipPath:clipTo(v,{t:-40,l:-40,w:innerWidth+80,h:v.getBoundingClientRect().bottom+80})}],D);
    g.animate([{transform:'none',opacity:1},{transform:'scale(.94)',opacity:.35}],D);
    const a=v.querySelector('.av,.gav');flyAv(a,p);rise([...v.children].slice(1),{y:26})}
  else{g.className='ghost z-top';g.style.minHeight='100vh';v.innerHTML=html;v.className='z-un';scrollTo(0,y);
    g.animate([{clipPath:clipTo(g,{t:-40,l:-40,w:innerWidth+80,h:innerHeight+80}),opacity:1},{opacity:1,offset:.6},{clipPath:clipTo(g,z),opacity:0}],D);flyAv(g.querySelector('.av,.gav'),z.av,1);
    an=v.animate([{transform:'scale(.94)',opacity:.35},{transform:'none',opacity:1}],D)}
  clearTimeout(aT);aT=setTimeout(()=>{document.querySelectorAll('.ghost').forEach(q=>q.remove());v.className='';if(an)an.cancel()},470);
}
