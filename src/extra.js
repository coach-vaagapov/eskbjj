/* =====================================================================
   Новая часть: вход по паролю, база Firebase, ученики, входящие, вызовы
   ===================================================================== */
const CFG=window.ESK||{};
const COACH_EMAIL=String(CFG.coachEmail||'').trim().toLowerCase();
const TABS_S=['rank','me','duel','inbox'];
let BK=null,ME=null,ROLE='',AUTHV='loading',UDOC=null,MYPID='',READY=false,UNS=[],DOCS={},RDY={},ATTR=null,attKey='',SUBS=0,authMsg='',authBusy=false,pickSel='',impAsk=false,lastInbox=-1,DEFER=null;
const stable=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((o,kk)=>(o[kk]=v[kk],o),{}):v);
const clean=x=>x===undefined?null:JSON.parse(JSON.stringify(x,(k,v)=>k.charAt(0)==='_'?undefined:v));
const pj=(s,d)=>{try{return s?JSON.parse(s):d}catch(e){return d}};
const TABS_C=['st','fight','coach','inbox'];
const curTabs=()=>ROLE==='coach'?TABS_C:TABS_S;

/* ---------- подписки на данные ---------- */
let rq=0;function soon(){if(rq)return;rq=requestAnimationFrame(()=>{rq=0;onData()})}
function subC(name,col,wh){RDY[name]=false;const u=BK.subCol(col,wh||null,o=>{DOCS[name]=o;RDY[name]=true;soon()},e=>{console.error(name,e);RDY[name]=true;soon()});UNS.push(u);return u}
function subD(name,path){RDY[name]=false;const u=BK.subDoc(path,d=>{DOCS[name]=d;RDY[name]=true;soon()},e=>{console.error(name,e);RDY[name]=true;soon()});UNS.push(u);return u}
function unsubAll(){UNS.forEach(u=>{try{u()}catch(e){}});UNS=[];DOCS={};RDY={};READY=false;ATTR=null;attKey='';attU=[];S={st:[]};PH={};Object.keys(PHU).forEach(phDrop)}
const allReady=names=>names.every(n=>RDY[n]);

/* месяцы, которые тренер держит загруженными: текущий, прошлый, месяц рейтинга и календаря */
let attU=[];
function wantRange(){const cur=today().slice(0,7),ms=[cur,shiftM(cur,-1),topM];if(cm)ms.push(cm);ms.sort();return{from:ms[0],to:ms[ms.length-1]}}
function ensureAtt(){
  if(ROLE!=='coach')return;const r=wantRange(),k=r.from+'_'+r.to;if(k===attKey)return;attKey=k;
  attU.forEach(u=>{try{u()}catch(e){}});
  const wh=[['d','>=',r.from+'-01'],['d','<=',r.to+'-31']];
  RDY.att=RDY.attNote=false;let got=0;const done=()=>{if(++got>=2||RDY.att&&RDY.attNote)ATTR=r};
  attU=[BK.subCol('att',wh,o=>{DOCS.att=o;RDY.att=true;done();soon()},e=>{console.error(e)}),BK.subCol('attNote',wh,o=>{DOCS.attNote=o;RDY.attNote=true;done();soon()},e=>{console.error(e)})];
  UNS.push(()=>attU.forEach(u=>{try{u()}catch(e){}}));
}
function startCoach(){
  ['people','private','photos','results','stats','users','challenges'].forEach(c=>subC(c==='challenges'?'chal':c,c));
  subC('pend','att',[['st','==','pending']]);
  subD('fights','fights/state');subD('gym','coach/gym');subD('roster','roster/main');
  ensureAtt();
}
function startStudentData(){
  ['people','photos','results','stats'].forEach(c=>subC(c,c));subC('chal','challenges');
  subD('fights','fights/state');subD('priv','private/'+MYPID);
  subC('myatt','att',[['pid','==',MYPID]]);subC('mynote','attNote',[['pid','==',MYPID]]);
}
const COACH_NEED=['people','private','photos','results','stats','users','chal','pend','fights','gym','roster','att','attNote'];
const STU_NEED=['people','photos','results','stats','chal','fights','priv','myatt','mynote'];
function onData(){
  if(ROLE==='coach'){if(!READY&&allReady(COACH_NEED))READY=true;if(READY){buildCoach();if(!buildCoach.fixed){buildCoach.fixed=1;fixUsernames()}}}
  else if(ROLE==='student'&&MYPID){if(!READY&&allReady(STU_NEED))READY=true;if(READY)buildStudent()}
  render();checkNotify();
}

/* ---------- модель тренера: собирается из документов базы ---------- */
function baseFight(fs){return Object.assign({cnt:3,pairs:[],ex:[]},fs||{})}
function buildCoach(){
  const P=clean(DOCS.people||{}),R=clean(DOCS.private||{}),AT=clean(DOCS.att||{}),AN=clean(DOCS.attNote||{});
  const st=[];
  Object.keys(P).forEach(id=>{if(id==='coach')return;const p=P[id],r=R[id]||{};
    st.push({id,name:p.name||'',belt:p.belt||'',w:p.w===undefined?'':p.w,ach:p.ach||[],ph:p.ph||0,uid:p.uid||null,un:p.un||'',g:r.g||'o',pays:r.pays||[],att:[],_p:p,_r:r})});
  const by={};st.forEach(s=>{by[s.id]=s});
  Object.keys(AT).forEach(k=>{const a=AT[k],s=by[a.pid];if(!s)return;const n=AN[k];
    s.att.push({id:k,d:a.d,s:a.s?1:0,t:a.t||'',st:a.st||'ok',by:a.by||'coach',r:n?n.r||'':'',_a:a})});
  const cp=clean((DOCS.people||{}).coach||{}),gym=pj(DOCS.gym&&DOCS.gym.v,{}),fs=pj(DOCS.fights&&DOCS.fights.v,{});
  const res=Object.values(clean(DOCS.results||{})).sort((a,b)=>(a.ts||0)-(b.ts||0));
  S={st,coach:{name:cp.name||'Khamzat Vagapov',belt:cp.belt||'Коричневый',w:cp.w===undefined?85:cp.w,ach:cp.ach||[],log:gym.log||[],cur:gym.cur||null,_p:cp},fight:Object.assign(baseFight(fs),{res})};
  PH={};Object.entries(DOCS.photos||{}).forEach(([id,p])=>{if(p&&p.d)PH[id]={t:p.t,d:p.d}});
}
/* юзернейм ученика из его аккаунта попадает в карточку */
function fixUsernames(){const U=DOCS.users||{};let ch=0;S.st.forEach(s=>{const u=s.uid&&U[s.uid];if(u&&u.st==='ok'&&u.un&&u.un!==s.un){s.un=u.un;ch=1}});if(ch)sync()}

/* ---------- модель ученика ---------- */
function buildStudent(){
  const P=clean(DOCS.people||{}),st=[];
  Object.keys(P).forEach(id=>{if(id==='coach')return;const p=P[id];st.push({id,name:p.name||'',belt:p.belt||'',w:p.w===undefined?'':p.w,ach:p.ach||[],ph:p.ph||0,uid:p.uid||null,un:p.un||'',g:'',pays:[],att:[]})});
  const me=st.find(s=>s.id===MYPID);
  if(me){const r=clean(DOCS.priv);if(r){me.g=r.g||'o';me.pays=r.pays||[]}
    const AT=clean(DOCS.myatt||{}),AN=DOCS.mynote||{};
    Object.keys(AT).forEach(k=>{const a=AT[k],n=AN[k];me.att.push({id:k,d:a.d,s:a.s?1:0,t:a.t||'',st:a.st||'ok',by:a.by||'coach',r:n?n.r||'':'',at:a.at||0,ct:a.ct||0})})}
  const cp=clean((DOCS.people||{}).coach||{}),fs=pj(DOCS.fights&&DOCS.fights.v,{});
  const res=Object.values(clean(DOCS.results||{})).sort((a,b)=>(a.ts||0)-(b.ts||0));
  S={st,coach:{name:cp.name||'',belt:cp.belt||'',w:cp.w===undefined?'':cp.w,ach:cp.ach||[],log:[],cur:null},fight:Object.assign(baseFight(fs),{res})};
  PH={};Object.entries(DOCS.photos||{}).forEach(([id,p])=>{if(p&&p.d)PH[id]={t:p.t,d:p.d}});
}

/* ---------- сохранение тренера: пишем только изменившиеся документы ---------- */
const monthsIn=r=>{const o=[];if(!r)return o;let m=r.from;while(m<=r.to){o.push(m);m=shiftM(m,1)}return o};
function statsFor(ym){const ok={},no={};S.st.forEach(s=>{const m=mstat(s,ym);if(m.ok)ok[s.id]=m.ok;if(m.no)no[s.id]=m.no});return{ym,ok,no}}
function wantCoach(all){
  const W={},inR=d=>all||(ATTR&&d.slice(0,7)>=ATTR.from&&d.slice(0,7)<=ATTR.to),months=new Set();
  S.st.forEach(s=>{
    W['people/'+s.id]=Object.assign({},s._p||{},{name:s.name,belt:s.belt||'',w:s.w===undefined?'':s.w,ach:s.ach||[],ph:s.ph||0,uid:s.uid||null,un:s.un||''});
    W['private/'+s.id]=Object.assign({},s._r||{},{g:s.g||'o',pays:s.pays||[]});
    (s.att||[]).forEach(a=>{if(!a.d||!inR(a.d))return;const k=s.id+'_'+a.d;months.add(a.d.slice(0,7));
      const o=Object.assign({},a._a||{},{pid:s.id,d:a.d,s:a.s?1:0,t:a.t||'',st:a.st||'ok',by:a.by||'coach'});if(a.ct)o.ct=a.ct;W['att/'+k]=o;
      if(a.r)W['attNote/'+k]={pid:s.id,d:a.d,r:a.r}});
  });
  const c=S.coach;
  W['people/coach']=Object.assign({},c._p||{},{name:c.name,belt:c.belt,w:c.w,ach:c.ach||[],coach:true});
  W['coach/gym']={v:JSON.stringify({log:c.log||[],cur:c.cur||null})};
  const f=Object.assign({},S.fight);delete f.res;W['fights/state']={v:JSON.stringify(f)};
  (S.fight.res||[]).forEach((r,i)=>{if(!r.ts)r.ts=Date.now()+i;W['results/'+r.id]=r});
  Object.entries(PH).forEach(([id,p])=>{W['photos/'+id]={d:p.d,t:p.t}});
  W['roster/main']={list:S.st.map(s=>({id:s.id,name:s.name})).sort((a,b)=>a.name.localeCompare(b.name,'ru'))};
  (all?[...months]:monthsIn(ATTR)).forEach(ym=>{W['stats/att_'+ym]=statsFor(ym)});
  return W}
function baseCoach(){
  const B={},put=(col,o)=>Object.entries(o||{}).forEach(([id,d])=>{B[col+'/'+id]=stable(d)});
  ['people','private','photos','results'].forEach(c=>put(c,DOCS[c]));
  put('att',DOCS.att);put('attNote',DOCS.attNote);
  const ms=new Set(monthsIn(ATTR));Object.entries(DOCS.stats||{}).forEach(([id,d])=>{if(ms.has(id.slice(4)))B['stats/'+id]=stable(d)});
  if(DOCS.fights)B['fights/state']=stable(DOCS.fights);if(DOCS.gym)B['coach/gym']=stable(DOCS.gym);if(DOCS.roster)B['roster/main']=stable(DOCS.roster);
  return B}
function sync(){
  if(ROLE!=='coach'||!READY||!ATTR)return;
  const W=wantCoach(false),B=baseCoach(),ops=[];
  Object.keys(W).forEach(p=>{const v=clean(W[p]);if(B[p]!==stable(v))ops.push(['set',p,v])});
  const dels=Object.keys(B).filter(p=>!(p in W));
  if(dels.length>Math.max(60,Object.keys(B).length*.5)){console.warn('mass delete blocked',dels);toast(t('sync_guard'))}
  else dels.forEach(p=>ops.push(['del',p]));
  if(ops.length)BK.batch(ops).catch(e=>{console.error(e);toast(t('sync_err'))});
}
function save(){sync()}

/* ---------- фото ---------- */
function phRemove(id){delete PH[id];phDrop(id)}

/* ---------- вход и регистрация ---------- */
const errT=e=>{const c=(e&&e.code)||'';return t(c==='auth/email-already-in-use'?'e_inuse':c==='auth/invalid-email'?'e_email':c==='auth/weak-password'?'e_weak':/invalid-credential|wrong-password|user-not-found/.test(c)?'e_cred':c==='auth/too-many-requests'?'e_many':c==='auth/network-request-failed'?'e_net':'e_other')};
const val=id=>{const e=$('#'+id);return e?e.value.trim():''};
function vAuth(){
  const msg=authMsg?`<p class="pill ${authMsg[1]||'r'}" style="white-space:normal;display:block;margin:10px 0 0">${esc(authMsg[0])}</p>`:'';
  const wrap=(h)=>`<div class="auth"><div class="card">${h}${msg}</div></div>`;
  if(AUTHV==='loading')return `<p class="mu" style="text-align:center;margin-top:40px">${t('loading')}</p>`;
  if(AUTHV==='nocfg')return wrap(`<h1>${t('nocfg_t')}</h1><p class="mu">${t('nocfg_note')}</p>`);
  if(AUTHV==='login')return wrap(`<h1>${t('login_t')}</h1>
<label class="lb">${t('email')}<input type="email" id="a_e" autocomplete="email" inputmode="email"></label>
<label class="lb">${t('pass')}<input type="password" id="a_p" autocomplete="current-password"></label>
<div class="f"><button class="p wb" data-act="a_login" ${authBusy?'disabled':''}>${t('login_b')}</button></div>
<div class="f" style="justify-content:space-between"><button class="lnk" data-act="a_view" data-v="signup">${t('to_signup')}</button><button class="lnk" data-act="a_view" data-v="forgot">${t('forgot')}</button></div>`);
  if(AUTHV==='signup')return wrap(`<h1>${t('signup_t')}</h1>
<div class="f"><label class="lb">${t('first')}<input id="a_f" autocomplete="given-name"></label><label class="lb">${t('last')}<input id="a_l" autocomplete="family-name"></label></div>
<label class="lb">${t('uname')}<input id="a_u" autocomplete="nickname" autocapitalize="off"></label>
<label class="lb">${t('email')}<input type="email" id="a_e" autocomplete="email" inputmode="email"></label>
<label class="lb">${t('pass_hint')}<input type="password" id="a_p" autocomplete="new-password"></label>
<div class="f"><button class="p wb" data-act="a_signup" ${authBusy?'disabled':''}>${t('signup_b')}</button></div>
<button class="lnk" data-act="a_view" data-v="login">${t('to_login')}</button>`);
  if(AUTHV==='forgot')return wrap(`<h1>${t('forgot_t')}</h1>
<label class="lb">${t('email')}<input type="email" id="a_e" autocomplete="email" inputmode="email"></label>
<div class="f"><button class="p wb" data-act="a_forgot" ${authBusy?'disabled':''}>${t('forgot_b')}</button></div>
<button class="lnk" data-act="a_view" data-v="login">${t('back_login')}</button>`);
  if(AUTHV==='verify')return wrap(`<h1>${t('verify_t')}</h1><p class="mu">${esc(t('verify_note',ME?ME.email:''))}</p>
<div class="f"><button class="p wb" data-act="a_vdone">${t('verify_done')}</button><button class="g wb" data-act="a_vsend">${t('verify_send')}</button></div>
<button class="lnk" data-act="a_out">${t('logout')}</button>`);
  if(AUTHV==='pick'){const L=(DOCS.roster&&DOCS.roster.list)||[];
    return wrap(`<h1>${t('pick_t')}</h1><p class="mu">${UDOC&&UDOC.st==='rejected'?t('rejected_note'):t('pick_note')}</p>
${UDOC?'':`<div class="f"><label class="lb">${t('first')}<input id="a_f"></label><label class="lb">${t('last')}<input id="a_l"></label></div><label class="lb">${t('uname')}<input id="a_u" autocapitalize="off"></label>`}
${L.length>8?`<input class="q" id="q" placeholder="${esc(t('search'))}" style="margin-top:10px">`:''}
<div style="margin-top:8px">${L.length?L.map(x=>`<div class="si" data-act="a_sel" data-id="${esc(x.id)}" data-n="${esc(String(x.name).toLowerCase())}"><span class="rk ${pickSel===x.id?'r1':''}">${pickSel===x.id?'+':''}</span><div class="sp"><b>${esc(x.name)}</b></div></div>`).join(''):`<p class="mu">${t('pick_empty')}</p>`}</div>
<div class="f"><button class="p wb" data-act="a_pick" ${pickSel?'':'disabled'}>${t('pick_b')}</button></div>
<button class="lnk" data-act="a_out">${t('logout')}</button>`)}
  if(AUTHV==='wait'){const L=(DOCS.roster&&DOCS.roster.list)||[],p=L.find(x=>x.id===(UDOC&&UDOC.pid));
    return wrap(`<h1>${t('wait_t')}</h1><p class="mu">${esc(t('wait_note',p?p.name:'—'))}</p>
<div class="f"><button class="g wb" data-act="a_repick">${t('change_pick')}</button><button class="g wb" data-act="a_out">${t('logout')}</button></div>`)}
  return '';
}
async function authDo(fn){authBusy=true;authMsg='';render();try{await fn()}catch(e){console.error(e);authMsg=[errT(e)]}authBusy=false;render()}
const AX={
  a_view:b=>{AUTHV=b.dataset.v;authMsg=''},
  a_login:()=>{const e=val('a_e'),p=$('#a_p')?$('#a_p').value:'';if(!e||!p){authMsg=[t('e_fill')];return}authDo(()=>BK.signIn(e,p));return 0},
  a_signup:()=>{const f=val('a_f'),l=val('a_l'),u=val('a_u').replace(/^@/,''),e=val('a_e'),p=$('#a_p')?$('#a_p').value:'';
    if(!f||!l||!u||!e||!p){authMsg=[t('e_fill')];return}
    authDo(async()=>{PENDING_PROFILE={first:f,last:l,un:u};const r=await BK.signUp(e,p);if(r&&r.email===COACH_EMAIL)await BK.verify()});return 0},
  a_forgot:()=>{const e=val('a_e');if(!e){authMsg=[t('e_fill')];return}authDo(async()=>{await BK.reset(e);authMsg=[t('forgot_ok'),'g']});return 0},
  a_vsend:()=>{authDo(async()=>{await BK.verify();authMsg=[t('verify_sent'),'g']});return 0},
  a_vdone:()=>{authDo(async()=>{const u=await BK.reload();if(u&&u.verified){ME=u;enterAs(u)}else authMsg=[t('verify_not')]});return 0},
  a_out:()=>{BK.signOut();return 0},
  a_sel:b=>{pickSel=b.dataset.id},
  a_pick:()=>{if(!pickSel)return 0;const d={pid:pickSel,st:'pending',at:Date.now()};
    if(!UDOC){const f=val('a_f'),l=val('a_l'),u=val('a_u').replace(/^@/,'');if(!f||!l||!u){authMsg=[t('e_fill')];return}Object.assign(d,{first:f,last:l,un:u,email:ME.email})}
    else Object.assign(d,{first:UDOC.first||'',last:UDOC.last||'',un:UDOC.un||'',email:UDOC.email||ME.email});
    authDo(()=>BK.batch([['set','users/'+ME.uid,d]]));return 0},
  a_repick:()=>{AUTHV='pick';pickSel=''}
};
let PENDING_PROFILE=null;
function enterAs(u){
  unsubAll();UDOC=null;MYPID='';ROLE='';authMsg='';
  if(!u){AUTHV='login';render();return}
  if(COACH_EMAIL&&u.email===COACH_EMAIL){if(!u.verified){AUTHV='verify';render();return}ROLE='coach';AUTHV='';page='st';startCoach();render();return}
  ROLE='student';AUTHV='loading';page='rank';render();
  let started='';
  subD('roster','roster/main');
  UNS.push(BK.subDoc('users/'+u.uid,d=>{
    UDOC=d;
    if(!d&&PENDING_PROFILE){const p=PENDING_PROFILE;PENDING_PROFILE=null;BK.batch([['set','users/'+u.uid,{first:p.first,last:p.last,un:p.un,email:u.email,pid:'',st:'new',at:Date.now()}]]).catch(e=>console.error(e));return}
    if(d&&d.st==='ok'&&d.pid){if(started!==d.pid){started=d.pid;MYPID=d.pid;AUTHV='';READY=false;startStudentData()}}
    else{if(started){started='';MYPID='';READY=false}AUTHV=d&&d.st==='pending'?'wait':'pick';pickSel=d&&d.pid||''}
    soon()},e=>{console.error(e)}));
}

/* ---------- ученик: рейтинги, профиль, вызовы, события ---------- */
const meS=()=>S.st.find(s=>s.id===MYPID);
function vRank(){return `<h1>${t('tab_rank')}</h1>${topCard(S.st.slice().sort(cmpN))}${rankCard()}`}
function calRO(s){
  const p=cm.split('-').map(Number),y=p[0],mo=p[1],n=new Date(y,mo,0).getDate(),off=(new Date(y,mo-1,1).getDay()+6)%7,td=today(),rec={};
  s.att.forEach(x=>{rec[x.d]=x});
  let c='';for(let i=0;i<off;i++)c+='<span></span>';
  for(let d=1;d<=n;d++){const k=cm+'-'+pad(d),tr=TRAIN.includes(new Date(y,mo-1,d).getDay()),r=rec[k],cl=r?(r.st==='pending'?'pd':r.st==='rejected'?'rj':(r.s?'ok':'no')):'';
    c+=tr||r?`<button class="${cl}${k===td?' td':''}" tabindex="-1">${d}</button>`:`<span class="${k===td?'td':''}">${d}</span>`}
  const st=mstat(s,cm);
  return `<div class="card"><h2>${t('attendance')}</h2>
<div class="row"><button class="g sm" data-act="cmv" data-v="-1">‹</button><div class="sp" style="text-align:center"><b>${mname(cm)}</b></div><button class="g sm" data-act="cmv" data-v="1">›</button></div>
<div class="mu" style="text-align:center;margin:6px 0 10px">${t('att_sum',st.ok,st.M,st.no)}</div>
<div class="cal ro">${wdShort().map((x,i)=>`<div class="h ${[1,3,5].includes(i)?'tr':''}">${x}</div>`).join('')}${c}</div>
<div class="mu" style="margin-top:8px;font-size:13px">${t('legend')}</div></div>`}
function todayCard(s){
  const td=today(),isT=TRAIN.includes(new Date().getDay()),r=s.att.find(a=>a.d===td);
  if(!isT)return `<div class="card"><h2>${t('today_t').split(' ')[0]}</h2><p class="mu" style="margin:0">${t('no_train_today')}</p></div>`;
  let body='';
  if(r&&r.by==='coach')body=`<p style="margin:0">${t('coach_marked',r.s)}</p>`;
  else if(r&&r.st!=='pending')body=`<p class="pill ${r.st==='ok'?'g':'r'}" style="margin:0">${t(r.st==='ok'?'mark_ok':'mark_rej')}</p>`;
  else{const pend=r&&r.st==='pending';
    body=`${pend?`<p class="pill o" style="white-space:normal;display:block;margin:0 0 8px">${t('mark_pending')}</p>`:''}
<input class="q" id="sm_r" placeholder="${esc(t('reason_opt'))}" value="${esc(r&&r.r||'')}">
<div class="f"><select id="sm_t"><option value="">Gi / No-Gi</option><option value="gi" ${r&&r.t==='gi'?'selected':''}>Gi</option><option value="nogi" ${r&&r.t==='nogi'?'selected':''}>No-Gi</option></select></div>
<div class="f"><button class="${pend&&r.s?'p':'g'} wb" data-act="smark" data-v="1">${t('i_was')}</button><button class="${pend&&!r.s?'bad':'g'} wb" data-act="smark" data-v="0">${t('i_wasnt')}</button></div>`}
  return `<div class="card"><h2>${t('today_t')} · ${fmt(td)}</h2>${body}</div>`}
function payCardS(s){
  if(s.g==='e')return `<div class="card"><h2>${t('pay_t')}</h2><div class="row"><div class="sp">${t('elite_note')}</div><span class="pill k">${GN('e')}</span></div></div>`;
  const p=paidD(s),u=p?addMonth(p):'',n=left(s),b=badge(s);
  return `<div class="card"><h2>${t('pay_t')}</h2><div class="row"><div class="sp"><div class="big">${p?t('until',fmt(u)):t('no_pays_yet')}</div><div class="mu">${p?t('last_pay',fmt(p)):''}</div></div><span class="pill ${b[1]}">${n===null?b[0]:esc(t('days_left',n))}</span></div></div>`}
function vMe(){
  const s=meS();if(!s)return `<p class="mu">${t('loading')}</p>`;
  if(!cm)cm=today().slice(0,7);
  return `<div class="card"><div class="row" style="gap:14px">${av(s,84)}<div class="sp"><div class="big">${esc(s.name)}</div><div class="mu">${UDOC&&UDOC.un?'@'+esc(UDOC.un)+' · ':''}${t('beltOf',beltN(s.belt))}${s.w?' · '+s.w+' '+t('kg'):''}</div><div class="mu">${rtxt(s)}</div></div></div></div>
${todayCard(s)}
${payCardS(s)}
${calRO(s)}
${achRO(s)}
${bCard(s)}
<div class="card"><h2>${t('account_t')}</h2>
<div class="f"><label class="lb">${t('first')}<input id="ac_f" value="${esc(UDOC&&UDOC.first||'')}"></label><label class="lb">${t('last')}<input id="ac_l" value="${esc(UDOC&&UDOC.last||'')}"></label></div>
<label class="lb" style="margin-top:8px">${t('uname')}<input id="ac_u" value="${esc(UDOC&&UDOC.un||'')}" autocapitalize="off"></label>
<div class="mu" style="margin-top:6px">${esc(ME?ME.email:'')}</div>
<div class="f"><button class="g" data-act="s_acc">${t('save')}</button><button class="g" data-act="a_out">${t('logout')}</button></div></div>`}
function achRO(o){const a=o.ach||[];return `<div class="card"><h2>${t('ach')}</h2>${a.length?a.map(x=>`<div class="li"><span class="pl">${medal(x.p)}</span><div class="sp"><b>${esc(x.t)}</b>${x.y?`<div class="mu">${esc(x.y)}</div>`:''}</div></div>`).join(''):`<p class="mu" style="margin:0">${t('nothing')}</p>`}</div>`}
const chList=()=>Object.entries(DOCS.chal||{}).map(([id,c])=>Object.assign({id},c));
const openCh=(a,b)=>chList().some(c=>['sent','accepted','approved'].includes(c.st)&&((c.from===a&&c.to===b)||(c.from===b&&c.to===a)));
function vDuel(){
  const L=chList(),inc=L.filter(c=>c.to===MYPID&&c.st==='sent'),mine=L.filter(c=>c.from===MYPID&&['sent','accepted'].includes(c.st)),appr=L.filter(c=>c.st==='approved'&&(c.from===MYPID||c.to===MYPID));
  const me=meS()||{},others=fighters().filter(f=>f.id!==MYPID).sort((a,b)=>Math.abs((+a.w||0)-(+me.w||0))-Math.abs((+b.w||0)-(+me.w||0))||cmpN(a,b));
  const who=id=>esc(pname(id));
  return `<h1>${t('tab_duel')}</h1>
${inc.length?`<div class="card"><h2>${t('in_calls')}</h2>${inc.map(c=>`<div class="li"><div class="sp"><b>${who(c.from)}</b><div class="mu">${fmt(c.d||today())}</div></div><button class="p" data-act="c_resp" data-id="${c.id}" data-v="accepted">${t('accept')}</button><button class="g" data-act="c_resp" data-id="${c.id}" data-v="declined">${t('decline')}</button></div>`).join('')}</div>`:''}
<div class="card"><h2>${t('my_calls')}</h2>${mine.length?mine.map(c=>`<div class="li"><div class="sp"><b>${who(c.to)}</b><div class="mu">${t('st_'+c.st)}</div></div><button class="g" data-act="c_cancel" data-id="${c.id}">${t('cancel_call')}</button></div>`).join(''):`<p class="mu" style="margin:0">${t('no_calls')}</p>`}</div>
${appr.length?`<div class="card"><h2>${t('appr_fights')}</h2>${appr.map(c=>`<div class="li"><div class="sp"><b>${who(c.from)} — ${who(c.to)}</b><div class="mu">${t('st_approved')}</div></div></div>`).join('')}</div>`:''}
<div class="card"><h2>${t('call_t')}</h2><div class="mu">${t('call_note')}</div>
${others.map(f=>`<div class="li">${av(f,36)}<div class="sp"><b>${esc(f.name)}</b>${f.coach?` <span class="pl">${t('coach_tag')}</span>`:''}<div class="mu">${f.w?f.w+' '+t('kg'):'—'} · ${beltN(f.belt)}</div></div>${openCh(MYPID,f.id)?`<span class="mu">${t('has_open')}</span>`:`<button class="g" data-act="c_new" data-id="${f.id}">${t('call_b')}</button>`}</div>`).join('')}</div>`}
function sEvents(){
  const ev=[],s=meS();
  chList().forEach(c=>{const at=c.at||0;
    if(c.to===MYPID&&c.st==='sent')ev.push({txt:t('ev_c_in',pname(c.from)),at,act:c.id});
    else if(c.from===MYPID&&c.st==='accepted')ev.push({txt:t('ev_c_out_accepted',pname(c.to)),at});
    else if(c.from===MYPID&&c.st==='declined')ev.push({txt:t('ev_c_out_declined',pname(c.to)),at});
    else if(c.to===MYPID&&c.st==='cancelled')ev.push({txt:t('ev_c_cancelled',pname(c.from)),at});
    else if((c.from===MYPID||c.to===MYPID)&&(c.st==='approved'||c.st==='rejected'||c.st==='done'))ev.push({txt:t(c.st==='rejected'?'ev_rejected':'ev_approved',pname(c.from===MYPID?c.to:c.from)),at})});
  if(s)s.att.forEach(a=>{if(a.by==='student'&&(a.st==='ok'||a.st==='rejected'))ev.push({txt:t(a.st==='ok'?'ev_att_ok':'ev_att_rejected',fmt(a.d)),at:a.ct||a.at||0})});
  return ev.sort((a,b)=>b.at-a.at).slice(0,40)}
const seenKey=()=>'eskseen_'+(ME?ME.uid:'');
const getSeen=()=>{try{return +localStorage.getItem(seenKey())||0}catch(e){return 0}};
function vInboxS(){
  const ev=sEvents(),seen=getSeen();
  setTimeout(()=>{try{localStorage.setItem(seenKey(),String(Date.now()))}catch(e){}},1500);
  return `<h1>${t('events_t')}</h1><div class="card">${ev.length?ev.map(e=>`<div class="li itm"><div>${e.at>seen?'<b>':''}${esc(e.txt)}${e.at>seen?'</b>':''}<div class="mu">${e.at?new Date(e.at).toLocaleString(loc(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):''}</div></div>${e.act?`<div class="f"><button class="p" data-act="c_resp" data-id="${e.act}" data-v="accepted">${t('accept')}</button><button class="g" data-act="c_resp" data-id="${e.act}" data-v="declined">${t('decline')}</button></div>`:''}</div>`).join(''):`<p class="mu" style="margin:0">${t('events_empty')}</p>`}</div>`}

/* ---------- входящие тренера ---------- */
function coachInbox(){
  const marks=Object.entries(DOCS.pend||{}).map(([id,a])=>Object.assign({id},a)).sort((a,b)=>(a.at||0)-(b.at||0));
  const links=Object.entries(DOCS.users||{}).filter(([,u])=>u.st==='pending').map(([uid,u])=>Object.assign({uid},u));
  const ch=chList().filter(c=>c.st==='accepted'||(c.to===COACH&&c.st==='sent'));
  return{marks,links,ch,n:marks.length+links.length+ch.length}}
function inboxCount(){if(ROLE==='coach')return READY?coachInbox().n:0;if(ROLE==='student'&&READY){const seen=getSeen();return sEvents().filter(e=>e.act||e.at>seen).length}return 0}
function vInbox(){
  const I=coachInbox(),nm=id=>esc(pname(id)),notes=DOCS.attNote||{};
  return `<h1>${t('inbox_t')}</h1>
${I.n?'':`<div class="card"><p class="mu" style="margin:0">${t('inbox_empty')}</p></div>`}
${I.marks.length?`<div class="card"><h2>${t('in_marks')}</h2>${I.marks.map(a=>{const n=notes[a.id];return `<div class="li itm"><div><b>${nm(a.pid)}</b> · ${fmt(a.d)}<div class="mu">${t(a.s?'mark_was':'mark_wasnt')}${a.t?' · '+(a.t==='gi'?'Gi':'No-Gi'):''}${n&&n.r?' · '+esc(n.r):''}</div></div><div class="f"><button class="p" data-act="apr" data-id="${a.id}" data-v="ok">${t('confirm')}</button><button class="g" data-act="apr" data-id="${a.id}" data-v="rejected">${t('reject')}</button></div></div>`}).join('')}</div>`:''}
${I.links.length?`<div class="card"><h2>${t('in_links')}</h2>${I.links.map(u=>`<div class="li itm"><div>${esc(t('link_line',(u.first||'')+' '+(u.last||''),u.un||'',u.email||'',pname(u.pid)))}</div><div class="f"><button class="p" data-act="lnk_ok" data-id="${u.uid}">${t('confirm')}</button><button class="g" data-act="lnk_no" data-id="${u.uid}">${t('reject')}</button></div></div>`).join('')}</div>`:''}
${I.ch.length?`<div class="card"><h2>${t('in_ch')}</h2>${I.ch.map(c=>c.to===COACH&&c.st==='sent'?`<div class="li itm"><div>${esc(t('ch_coach',pname(c.from)))}</div><div class="f"><button class="p" data-act="ch_set" data-id="${c.id}" data-v="approved">${t('accept')}</button><button class="g" data-act="ch_set" data-id="${c.id}" data-v="declined">${t('decline')}</button></div></div>`:`<div class="li itm"><div>${esc(t('ch_acc',pname(c.from),pname(c.to)))}</div><div class="f"><button class="p" data-act="ch_set" data-id="${c.id}" data-v="approved">${t('confirm')}</button><button class="g" data-act="ch_set" data-id="${c.id}" data-v="rejected">${t('reject')}</button></div></div>`).join('')}</div>`:''}
${'Notification' in window&&Notification.permission!=='granted'?`<div class="card"><div class="mu">${t('notif_note')}</div><div class="f"><button class="g" data-act="notif">${t('notif_on')}</button></div></div>`:''}`}
function checkNotify(){
  const n=inboxCount();
  if(lastInbox>=0&&n>lastInbox&&document.hidden&&'Notification' in window&&Notification.permission==='granted'){try{new Notification(t('app'),{body:t('notif_new',n),icon:'icon.png'})}catch(e){}}
  lastInbox=n;
  try{document.title=(n?'('+n+') ':'')+'ESKBJJ'}catch(e){}
}
/* карточка аккаунта в профиле ученика (для тренера) */
function accCard(s){const u=s.uid&&(DOCS.users||{})[s.uid];
  return `<div class="card"><h2>${t('acc_t')}</h2>${s.uid?`<div class="row"><div class="sp">${esc(t('acc_linked',(u&&u.un)||s.un||'',u&&u.email||''))}</div><button class="g" data-act="unlink">${t('unlink')}</button></div>`:`<p class="mu" style="margin:0">${t('acc_none')}</p>`}</div>`}
/* подтверждённые вызовы на странице схваток (тренер) */
function chCard(){const L=chList().filter(c=>c.st==='approved');if(!L.length)return '';
  return `<div class="card"><h2>${t('ch_t')}</h2>${L.map(c=>`<div class="li"><div class="sp"><b>${esc(pname(c.from))} — ${esc(pname(c.to))}</b><div class="mu">${fmt(c.d||today())}</div></div><button class="p" data-act="bout" data-k="${c.from}|${c.to}">${t('ch_open')}</button><button class="g" data-act="ch_set" data-id="${c.id}" data-v="rejected">${t('ch_cancel')}</button></div>`).join('')}</div>`}

/* ---------- перенос данных ---------- */
async function saveFile(blob,name){try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);return 'ok'}catch(e){return 'fail'}}
async function exportAll(){
  try{const ph={};S.st.forEach(s=>{if(PH[s.id])ph[s.id]=PH[s.id].d});
    const data={app:'eskbjj-journal',v:2,at:new Date().toISOString(),S:clean(S),PH:ph};
    const r=await saveFile(new Blob([JSON.stringify(data)],{type:'application/json'}),'ESKBJJ data '+fmt4(today())+'.json');
    toast(t(r==='ok'?'export_ok':'export_fail'))}catch(e){toast(t('export_fail'))}}
async function importData(file){
  let j;try{j=JSON.parse(await file.text())}catch(e){toast(t('import_bad'));return}
  if(!j||j.app!=='eskbjj-journal'||!j.S||!Array.isArray(j.S.st)){toast(t('import_bad'));return}
  const oldS=S,oldPH=PH,n=j.S.st.length;
  try{
    S=norm(clean(j.S));
    S.st.forEach(s=>{s.g=s.g||'o';s.pays=s.pays||[];s.ach=s.ach||[];s.att=(s.att||[]).map(a=>Object.assign({},a,{st:a.st||'ok',by:a.by||'coach'}));s._p=Object.assign({},(DOCS.people||{})[s.id]||{});s._r={}});
    S.coach=Object.assign({name:'Khamzat Vagapov',belt:'Коричневый',w:85,ach:[],log:[],cur:null},S.coach||{});
    S.fight=Object.assign({cnt:3,pairs:[],ex:[],res:[]},S.fight||{});S.fight.res.forEach((r,i)=>{if(!r.ts)r.ts=i+1});
    PH={};Object.entries(j.PH||{}).forEach(([id,d])=>{const s=S.st.find(x=>x.id===id);if(s&&d)PH[id]={d,t:s.ph||1}});
    const W=wantCoach(true);S=oldS;PH=oldPH;
    await BK.batch(Object.entries(W).map(([p,v])=>['set',p,clean(v)]));toast(t('import_ok',n))
  }catch(e){console.error(e);S=oldS;PH=oldPH;toast(t('sync_err'))}}

/* ---------- действия новой части ---------- */
Object.assign(A,AX,{
  smark:b=>{const s=meS();if(!s)return 0;const td=today(),v=+b.dataset.v,r=val('sm_r'),k=MYPID+'_'+td;
    const ops=[['set','att/'+k,{pid:MYPID,d:td,s:v,t:$('#sm_t')?$('#sm_t').value:'',st:'pending',by:'student',at:Date.now()}]];
    if(r)ops.push(['set','attNote/'+k,{pid:MYPID,d:td,r}]);
    BK.batch(ops).catch(e=>{console.error(e);toast(t('sync_err'))});return 0},
  s_acc:()=>{const f=val('ac_f'),l=val('ac_l'),u=val('ac_u').replace(/^@/,'');if(!f||!l||!u){toast(t('e_fill'));return 0}
    BK.update('users/'+ME.uid,{first:f,last:l,un:u}).then(()=>toast(t('saved')),e=>{console.error(e);toast(t('sync_err'))});return 0},
  c_new:b=>{if(openCh(MYPID,b.dataset.id))return 0;BK.batch([['set','challenges/'+uid()+uid(),{from:MYPID,to:b.dataset.id,st:'sent',d:today(),at:Date.now()}]]).then(()=>toast(t('call_sent')),e=>{console.error(e);toast(t('sync_err'))});return 0},
  c_resp:b=>{BK.update('challenges/'+b.dataset.id,{st:b.dataset.v,at:Date.now()}).catch(e=>{console.error(e);toast(t('sync_err'))});return 0},
  c_cancel:b=>{BK.update('challenges/'+b.dataset.id,{st:'cancelled',at:Date.now()}).catch(e=>{console.error(e);toast(t('sync_err'))});return 0},
  ch_set:b=>{BK.update('challenges/'+b.dataset.id,{st:b.dataset.v,at:Date.now()}).catch(e=>{console.error(e);toast(t('sync_err'))});return 0},
  apr:b=>{const id=b.dataset.id,v=b.dataset.v;let hit=null;S.st.forEach(s=>s.att.forEach(a=>{if(a.id===id)hit=a}));
    if(hit){hit.st=v;hit.ct=Date.now();sync()}else BK.update('att/'+id,{st:v,ct:Date.now()}).catch(e=>{console.error(e);toast(t('sync_err'))});return 0},
  lnk_ok:b=>{const u=(DOCS.users||{})[b.dataset.id];if(!u)return 0;const s=S.st.find(x=>x.id===u.pid);if(!s)return 0;
    const ops=[['set','users/'+b.dataset.id,Object.assign({},u,{st:'ok',at:Date.now()})]];
    if(s.uid&&s.uid!==b.dataset.id&&(DOCS.users||{})[s.uid])ops.push(['set','users/'+s.uid,Object.assign({},DOCS.users[s.uid],{st:'new',pid:'',at:Date.now()})]);
    S.st.forEach(x=>{if(x.uid===b.dataset.id&&x!==s){x.uid=null;x.un=''}});s.uid=b.dataset.id;s.un=u.un||'';sync();
    BK.batch(ops).catch(e=>{console.error(e);toast(t('sync_err'))});return 0},
  lnk_no:b=>{const u=(DOCS.users||{})[b.dataset.id];if(!u)return 0;BK.batch([['set','users/'+b.dataset.id,Object.assign({},u,{st:'rejected',at:Date.now()})]]).catch(e=>console.error(e));return 0},
  unlink:()=>{const s=sc();if(!s||!s.uid)return 0;const u=(DOCS.users||{})[s.uid];if(u)BK.batch([['set','users/'+s.uid,Object.assign({},u,{st:'new',pid:'',at:Date.now()})]]).catch(e=>console.error(e));s.uid=null;s.un='';sync()},
  notif:()=>{try{Notification.requestPermission().then(p=>{if(p==='granted')toast(t('notif_ok'));render()})}catch(e){}return 0},
  imp:()=>{const f=$('#impf');if(!f)return 0;if(S.st.length&&!impAsk){impAsk=true;toast(t('import_ask'));return}impAsk=false;f.click();return 0},
  inst:()=>{if(DEFER){DEFER.prompt();DEFER=null;drawInst()}return 0}
});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();DEFER=e;drawInst()});
function drawInst(){const b=$('#inst');if(b)b.innerHTML=DEFER?`<button class="ib" data-act="inst">${t('inst')}</button>`:''}
document.addEventListener('change',e=>{const el=e.target;if(el.id==='impf'){const f=el.files&&el.files[0];el.value='';if(f)importData(f)}});

/* ---------- отрисовка ---------- */
function render(){
  $('#t1').textContent=t('app');$('#t2').textContent=t('sub');
  $('#lang').innerHTML=LANGS.map(l=>`<button class="${l[0]===LG?'on':''}" data-act="lang" data-v="${l[0]}" lang="${l[0]}">${l[1]}</button>`).join('');
  const v=$('#view');
  if(AUTHV||!READY){$('#tabs').innerHTML='';v.className='';v.innerHTML=AUTHV?vAuth():`<p class="mu" style="text-align:center;margin-top:40px">${t('loading')}</p>`;$('#st').textContent=ME?t('signed_as',ME.email):'';renderSheet();drawInst();return}
  if(ROLE==='coach')ensureAtt();
  const tabs=curTabs();if(!tabs.includes(page))page=tabs[0];
  const ic=inboxCount();
  $('#tabs').innerHTML=tabs.map(k=>`<button class="tab ${k===page?'on':''}" data-act="pg" data-v="${k}">${t('tab_'+k)}${k==='inbox'&&ic?`<span class="cnt">${ic}</span>`:''}</button>`).join('');
  const html=ROLE==='coach'?(page==='fight'?(bout?vBout():vFight()):page==='coach'?vCoach():page==='inbox'?vInbox():cur?vProf():vList()):(page==='rank'?vRank():page==='me'?vMe():page==='duel'?vDuel():vInboxS());
  const m=nav;nav='';
  const y=m==='pop'?(mem[page]||0):0;
  if(!m){v.innerHTML=html}
  else if(RM()){v.innerHTML=html;scrollTo(0,y)}
  else if(m==='tr'||m==='tl'){document.querySelectorAll('.ghost').forEach(g=>g.remove());v.innerHTML=html;v.className='';void v.offsetWidth;v.className='a-'+m;scrollTo(0,0);clearTimeout(aT);aT=setTimeout(()=>{v.className=''},300)}
  else slide(v,html,m,y);
  $('#st').textContent=ME?t('signed_as',ME.email):'';
  renderSheet();drawInst();
}
export function boot(make){
  $('#logo').src='icon.png';
  try{if(!LG)LG='ru';document.documentElement.lang=LG}catch(e){}
  const fc=CFG.firebase||{};
  if(!fc.apiKey||/PASTE|ВСТАВ/.test(String(fc.apiKey))){AUTHV='nocfg';render();return}
  BK=make(fc);
  BK.onAuth(u=>{ME=u;enterAs(u)});
}
/* результат схватки по вызову закрывает вызов */
const _how=A.how;A.how=b=>{const r=_how(b);markDone();return r};
function markDone(){const rr=curRes(FG().sb[bout]);if(!rr)return;const ids=bout.split('|');
  chList().forEach(c=>{if(c.st==='approved'&&((c.from===ids[0]&&c.to===ids[1])||(c.from===ids[1]&&c.to===ids[0])))BK.update('challenges/'+c.id,{st:'done',at:Date.now(),rid:rr.id}).catch(()=>{})})}
