import PICK from '../push/pick.js';
/* =====================================================================
   Новая часть: вход по паролю, база Firebase, ученики, входящие, вызовы
   ===================================================================== */
const CFG=window.ESK||{};
/* заставка: эмблема ESKBJJ минимум 3 секунды; за это время приложение загружает данные и рисует первый экран.
   Если загрузка дольше — заставка ждёт, но не больше 12 секунд. */
const SPLASH_MS=typeof CFG.splash==='number'?CFG.splash:3000;let splashGone=false;
(()=>{const e=document.getElementById('splash');if(e)e.style.setProperty('--spms',SPLASH_MS+'ms')})();
function splashCheck(){if(splashGone)return;const e=document.getElementById('splash');if(!e){splashGone=true;return}
  const t=performance.now(),settled=FIRSTLANG||(AUTHV&&AUTHV!=='loading')||READY;
  if((t>=SPLASH_MS&&settled)||t>=Math.max(SPLASH_MS,12000)){splashGone=true;e.classList.add('out');document.body.classList.remove('spl');setTimeout(()=>e.remove(),450)}}
const splashT=setInterval(()=>{splashCheck();if(splashGone)clearInterval(splashT)},100);
document.addEventListener('gesturestart',e=>e.preventDefault());
const COACH_EMAIL=String(CFG.coachEmail||'').trim().toLowerCase();
const TABS_S=['inbox','rank','chat','me'];
let FIRSTLANG=(()=>{try{return !localStorage.getItem('bjjlang')}catch(e){return false}})(),SETV=false,chatPid='',SENDING=false;
let BK=null,ME=null,ROLE='',AUTHV='loading',UDOC=null,MYPID='',READY=false,UNS=[],DOCS={},RDY={},ATTR=null,attKey='',SUBS=0,authMsg='',authBusy=false,pickSel='',impAsk=false,lastInbox=-1,DEFER=null;
const stable=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((o,kk)=>(o[kk]=v[kk],o),{}):v);
const clean=x=>x===undefined?null:JSON.parse(JSON.stringify(x,(k,v)=>k.charAt(0)==='_'?undefined:v));
const pj=(s,d)=>{try{return s?JSON.parse(s):d}catch(e){return d}};
const TABS_C=['st','fight','inbox','coach'];
const TABS_I=['inbox','chat','me'];
const curTabs=()=>ROLE==='coach'?TABS_C:(isInd(meS())?TABS_I:TABS_S);
let IAU={},indOpen=false,pickProg='',regProg='grp',joinProg='',JF={},wdOpen='';

/* ---------- подписки на данные ---------- */
let rq=0;function soon(){if(rq)return;rq=requestAnimationFrame(()=>{rq=0;onData()})}
function subC(name,col,wh){RDY[name]=false;const u=BK.subCol(col,wh||null,o=>{DOCS[name]=o;RDY[name]=true;soon()},e=>{console.error(name,e);RDY[name]=true;soon()});UNS.push(u);return u}
function subD(name,path){RDY[name]=false;const u=BK.subDoc(path,d=>{DOCS[name]=d;RDY[name]=true;soon()},e=>{console.error(name,e);RDY[name]=true;soon()});UNS.push(u);return u}
function unsubAll(){UNS.forEach(u=>{try{u()}catch(e){}});UNS=[];Object.values(IAU).forEach(u=>{try{u()}catch(e){}});IAU={};indOpen=false;DOCS={};RDY={};READY=false;ATTR=null;attKey='';attU=[];S={st:[]};PH={};Object.keys(PHU).forEach(phDrop)}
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
  subC('pend','att',[['st','==','pending']]);subC('reqs','reqs');subC('payreq','payreq');subC('gone','gone');subC('leads','leads');
  subD('fights','fights/state');subD('gym','coach/gym');subC('show','show');subD('pubc','coach/pub');subD('picks','coach/picks');subD('roster','roster/main');
  subC('msgs','msgs',[['at','>=',Date.now()-180*864e5]]);subC('gmsg','gmsg',[['at','>=',Date.now()-180*864e5]]);subC('chat','chat');subC('bcast','bcast',[['at','>=',Date.now()-180*864e5]]);
  ensureAtt();
}
function startStudentData(){
  ['people','photos','results','stats'].forEach(c=>subC(c,c));subC('chal','challenges');
  subD('fights','fights/state');subD('priv','private/'+MYPID);subD('req','reqs/'+MYPID);
  subC('myatt','att',[['pid','==',MYPID]]);subC('mynote','attNote',[['pid','==',MYPID]]);
  subC('msgs','msgs',[['pid','==',MYPID]]);subC('gmsg','gmsg',[['at','>=',Date.now()-180*864e5]]);subD('chatme','chat/'+MYPID);subC('bcast','bcast',[['at','>=',Date.now()-180*864e5]]);subC('myplan','plan',[['pid','==',MYPID]]);subD('payreq','payreq/'+MYPID);
}
const COACH_NEED=['people','private','photos','results','stats','users','chal','pend','fights','gym','roster','att','attNote','msgs','reqs','chat','payreq','bcast'];
const STU_NEED=['people','photos','results','stats','chal','fights','priv','myatt','mynote','msgs','req','chatme','myplan','payreq','bcast'];
/* у индивидуальных тренер держит загруженными все отметки: по ним считается остаток пакета */
function ensureInd(){if(ROLE!=='coach')return;const P=DOCS.people||{},want=Object.keys(P).filter(id=>id!=='coach'&&P[id]&&P[id].prog==='ind');
  want.forEach(id=>{if(IAU[id])return;IAU[id]=BK.subCol('att',[['pid','==',id]],o=>{DOCS['ia_'+id]=o;soon()},e=>console.error(e))});
  Object.keys(IAU).forEach(id=>{if(want.includes(id))return;try{IAU[id]()}catch(e){}delete IAU[id];delete DOCS['ia_'+id]})}
function onData(){
  if(ROLE==='coach'){ensureInd();if(!READY&&allReady(COACH_NEED))READY=true;if(READY){buildCoach();if(!buildCoach.fixed){buildCoach.fixed=1;fixUsernames()}updRec();updShow();dpTick()}}
  else if(ROLE==='student'&&MYPID){if(!READY&&allReady(STU_NEED))READY=true;if(READY)buildStudent()}
  chatMarks();render();checkNotify();
}

/* ---------- модель тренера: собирается из документов базы ---------- */
function baseFight(fs){return Object.assign({cnt:3,pairs:[],ex:[]},fs||{})}
function buildCoach(){
  const P=clean(DOCS.people||{}),R=clean(DOCS.private||{}),AN=clean(DOCS.attNote||{}),AT={};
  Object.keys(IAU).forEach(id=>Object.assign(AT,clean(DOCS['ia_'+id]||{})));Object.assign(AT,clean(DOCS.att||{}));
  const st=[];
  Object.keys(P).forEach(id=>{if(id==='coach')return;const p=P[id],r=R[id]||{};
    st.push({id,name:p.name||'',belt:p.belt||'',w:p.w===undefined?'':p.w,ach:p.ach||[],ph:p.ph||0,uid:p.uid||null,un:p.un||'',prog:p.prog==='ind'?'ind':'grp',ps:r.ps||'',age:r.age||'',tel:r.tel||'',g:r.g||'o',pays:r.pays||[],att:[],_p:p,_r:r})});
  const by={};st.forEach(s=>{by[s.id]=s});
  Object.keys(AT).forEach(k=>{const a=AT[k],s=by[a.pid];if(!s)return;const n=AN[k];
    s.att.push({id:k,d:a.d,s:a.s?1:0,t:a.t||'',st:a.st||'ok',by:a.by||'coach',r:n?n.r||'':'',_a:a})});
  const cp=clean((DOCS.people||{}).coach||{}),gym=pj(DOCS.gym&&DOCS.gym.v,{}),fs=pj(DOCS.fights&&DOCS.fights.v,{});
  const res=Object.values(clean(DOCS.results||{})).sort((a,b)=>(a.ts||0)-(b.ts||0));
  S={st,coach:{name:cp.name||'Khamzat Vagapov',belt:cp.belt||'Коричневый',w:cp.w===undefined?85:cp.w,ach:cp.ach||[],ph:cp.ph||0,log:gym.log||[],cur:gym.cur||null,_p:cp},fight:Object.assign(baseFight(fs),{res})};
  PH={};Object.entries(DOCS.photos||{}).forEach(([id,p])=>{if(p&&p.d)PH[id]={t:p.t,d:p.d}});
}
/* юзернейм ученика из его аккаунта попадает в карточку */
function fixUsernames(){const U=DOCS.users||{};let ch=0;S.st.forEach(s=>{const u=s.uid&&U[s.uid];if(u&&u.st==='ok'&&u.un&&u.un!==s.un){s.un=u.un;ch=1}});if(ch)sync()}

/* ---------- модель ученика ---------- */
function buildStudent(){
  const P=clean(DOCS.people||{}),st=[];
  Object.keys(P).forEach(id=>{if(id==='coach')return;const p=P[id];st.push({id,name:p.name||'',belt:p.belt||'',w:p.w===undefined?'':p.w,ach:p.ach||[],ph:p.ph||0,uid:p.uid||null,un:p.un||'',prog:p.prog==='ind'?'ind':'grp',g:'',pays:[],att:[]})});
  const me=st.find(s=>s.id===MYPID);
  if(me){const r=clean(DOCS.priv);if(r){me.g=r.g||'o';me.pays=r.pays||[];me.ps=r.ps||''}
    const AT=clean(DOCS.myatt||{}),AN=DOCS.mynote||{};
    Object.keys(AT).forEach(k=>{const a=AT[k],n=AN[k];me.att.push({id:k,d:a.d,s:a.s?1:0,t:a.t||'',st:a.st||'ok',by:a.by||'coach',r:n?n.r||'':'',at:a.at||0,ct:a.ct||0})})}
  const cp=clean((DOCS.people||{}).coach||{}),fs=pj(DOCS.fights&&DOCS.fights.v,{});
  const res=Object.values(clean(DOCS.results||{})).sort((a,b)=>(a.ts||0)-(b.ts||0));
  S={st,coach:{name:cp.name||'',belt:cp.belt||'',w:cp.w===undefined?'':cp.w,ach:cp.ach||[],ph:cp.ph||0,log:[],cur:null},fight:Object.assign(baseFight(fs),{res})};
  PH={};Object.entries(DOCS.photos||{}).forEach(([id,p])=>{if(p&&p.d)PH[id]={t:p.t,d:p.d}});
}

/* ---------- сохранение тренера: пишем только изменившиеся документы ---------- */
const monthsIn=r=>{const o=[];if(!r)return o;let m=r.from;while(m<=r.to){o.push(m);m=shiftM(m,1)}return o};
function statsFor(ym){const ok={},no={};S.st.filter(s=>!isInd(s)).forEach(s=>{const m=mstat(s,ym);if(m.ok)ok[s.id]=m.ok;if(m.no)no[s.id]=m.no});return{ym,ok,no}}
function wantCoach(all){
  const W={},inR=d=>all||(ATTR&&d.slice(0,7)>=ATTR.from&&d.slice(0,7)<=ATTR.to),months=new Set();
  S.st.forEach(s=>{
    W['people/'+s.id]=Object.assign({},s._p||{},{name:s.name,belt:s.belt||'',w:s.w===undefined?'':s.w,ach:s.ach||[],ph:s.ph||0,uid:s.uid||null,un:s.un||''},isInd(s)?{prog:'ind'}:(s._p&&s._p.prog?{prog:'grp'}:{}));
    W['private/'+s.id]=Object.assign({},s._r||{},{g:s.g||'o',pays:s.pays||[]},s.ps?{ps:s.ps}:{},(s.age||(s._r&&s._r.age))?{age:s.age||''}:{},s.tel?{tel:s.tel}:{});
    (s.att||[]).forEach(a=>{if(!a.d||!inR(a.d))return;const k=s.id+'_'+a.d;months.add(a.d.slice(0,7));
      const o=Object.assign({},a._a||{},{pid:s.id,d:a.d,s:a.s?1:0,t:a.t||'',st:a.st||'ok',by:a.by||'coach'});if(a.ct)o.ct=a.ct;W['att/'+k]=o;
      if(a.r)W['attNote/'+k]={pid:s.id,d:a.d,r:a.r}});
  });
  const c=S.coach;
  W['people/coach']=Object.assign({},c._p||{},{name:c.name,belt:c.belt,w:c.w,ach:c.ach||[],ph:c.ph||0,coach:true});
  W['coach/gym']={v:JSON.stringify({log:c.log||[],cur:c.cur||null})};
  const f=Object.assign({},S.fight);delete f.res;W['fights/state']={v:JSON.stringify(f)};
  (S.fight.res||[]).forEach((r,i)=>{if(!r.ts)r.ts=Date.now()+i;W['results/'+r.id]=r});
  Object.entries(PH).forEach(([id,p])=>{W['photos/'+id]={d:p.d,t:p.t}});
  W['roster/main']={list:S.st.map(s=>isInd(s)?{id:s.id,name:s.name,p:'i'}:{id:s.id,name:s.name}).sort((a,b)=>a.name.localeCompare(b.name,'ru'))};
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
  return ops.length?BK.batch(ops).then(()=>true,e=>{console.error(e);toast(t('sync_err'));return false}):Promise.resolve(true);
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
<label class="lb">${t('email')}<input type="email" id="a_e" autocomplete="email" inputmode="email" value="${esc(lsGet('eskmail'))}"></label>
<label class="lb">${t('pass')}<input type="password" id="a_p" autocomplete="current-password"></label>
<label class="row rm"><input type="checkbox" id="a_rm" ${lsGet('eskrm')==='0'?'':'checked'}><span>${t('remember')}</span></label>
<div class="f"><button class="p wb" data-act="a_login" ${authBusy?'disabled':''}>${t('login_b')}</button></div>
<div class="f" style="justify-content:space-between"><button class="lnk" data-act="a_view" data-v="signup">${t('to_signup')}</button><button class="lnk" data-act="a_view" data-v="forgot">${t('forgot')}</button></div>`)+startCard();
  if(AUTHV==='signup')return wrap(`<h1>${t('signup_t')}</h1>
<div class="f"><label class="lb">${t('first')}<input id="a_f" autocomplete="given-name"></label><label class="lb">${t('last')}<input id="a_l" autocomplete="family-name"></label></div>
<label class="lb">${t('uname')}<input id="a_u" autocomplete="nickname" autocapitalize="off"></label>
<label class="lb">${t('email')}<input type="email" id="a_e" autocomplete="email" inputmode="email"></label>
<label class="lb">${t('pass_hint')}<input type="password" id="a_p" autocomplete="new-password"></label>
<div class="lb" style="margin-top:12px">${t('reg_prog')}</div>${progRadio()}
<div class="f"><button class="p wb" data-act="a_signup" ${authBusy?'disabled':''}>${t('signup_b')}</button></div>
<button class="lnk" data-act="a_view" data-v="login">${t('to_login')}</button>`)+startCard();
  if(AUTHV==='forgot')return wrap(`<h1>${t('forgot_t')}</h1>
<label class="lb">${t('email')}<input type="email" id="a_e" autocomplete="email" inputmode="email"></label>
<div class="f"><button class="p wb" data-act="a_forgot" ${authBusy?'disabled':''}>${t('forgot_b')}</button></div>
<button class="lnk" data-act="a_view" data-v="login">${t('back_login')}</button>`);
  if(AUTHV==='verify')return wrap(`<h1>${t('verify_t')}</h1><p class="mu">${esc(t('verify_note',ME?ME.email:''))}</p>
<div class="f"><button class="p wb" data-act="a_vdone">${t('verify_done')}</button><button class="g wb" data-act="a_vsend">${t('verify_send')}</button></div>
<button class="lnk" data-act="a_out">${t('logout')}</button>`);
  if(AUTHV==='pick'){const pp=pickProg||(UDOC&&UDOC.prog)||'grp',L=((DOCS.roster&&DOCS.roster.list)||[]).filter(x=>(x.p==='i')===(pp==='ind'));
    return wrap(`<h1>${t('pick_t')}</h1><p class="mu">${UDOC&&UDOC.st==='rejected'?t('rejected_note'):t('pick_note')}</p>
${UDOC?'':`<div class="f"><label class="lb">${t('first')}<input id="a_f"></label><label class="lb">${t('last')}<input id="a_l"></label></div><label class="lb">${t('uname')}<input id="a_u" autocapitalize="off"></label>`}
<div class="seg" style="margin-top:12px"><button data-act="a_pprog" data-v="grp" class="${pp==='grp'?'on':''}">${t('prog_grp_s')}</button><button data-act="a_pprog" data-v="ind" class="${pp==='ind'?'on':''}">${t('prog_ind_s')}</button></div>
${L.length>8?`<input class="q" id="q" placeholder="${esc(t('search'))}" style="margin-top:10px">`:''}
<div style="margin-top:8px">${L.length?L.map(x=>`<div class="si" data-act="a_sel" data-id="${esc(x.id)}" data-n="${esc(String(x.name).toLowerCase())}"><span class="rk ${pickSel===x.id?'r1':''}">${pickSel===x.id?'+':''}</span><div class="sp"><b>${esc(x.name)}</b></div></div>`).join(''):`<p class="mu">${t(pp==='ind'?'pick_empty_ind':'pick_empty')}</p>`}</div>
<div class="f"><button class="p wb" data-act="a_pick" ${pickSel?'':'disabled'}>${t('pick_b')}</button></div>
<div class="jn"><div class="mu">${t('join_hint')}</div><div class="f"><button class="g wb" data-act="a_join">${t('join_open')}</button></div></div>
<button class="lnk" data-act="a_out">${t('logout')}</button>`)}
  if(AUTHV==='join'){const u=UDOC||{},v=(k,d)=>esc(JF[k]!==undefined?JF[k]:(d===undefined||d===null?'':d)),bl=JF.b||u.belt||'Белый';
    return wrap(`<h1>${t('join_t')}</h1><p class="mu">${t('join_note')}</p>
<div class="f"><label class="lb">${t('first')}<input id="j_f" autocomplete="given-name" value="${v('f',u.first)}"></label><label class="lb">${t('last')}<input id="j_l" autocomplete="family-name" value="${v('l',u.last)}"></label></div>
<div class="f"><label class="lb">${t('weight')}<input type="number" id="j_w" step="any" inputmode="decimal" value="${v('w',u.w)}"></label><label class="lb">${t('age')}<input type="number" id="j_a" inputmode="numeric" value="${v('a',u.age)}"></label></div>
<label class="lb" style="margin-top:10px">${t('belt_l')}<select id="j_b">${BELTS.map(x=>`<option value="${x}" ${x===bl?'selected':''}>${beltN(x)}</option>`).join('')}</select></label>
<div class="lb" style="margin-top:12px">${t('reg_prog')}</div>${progRadio('j_prog')}
<div class="f"><button class="p wb" data-act="a_jsend" ${authBusy?'disabled':''}>${t('join_send')}</button></div>
<button class="lnk" data-act="a_repick">${t('back_list')}</button>`)}
  if(AUTHV==='wait'&&UDOC&&UDOC.st==='join')return wrap(`<h1>${t('join_wait_t')}</h1><p class="mu">${esc(t('join_wait',((UDOC.first||'')+' '+(UDOC.last||'')).trim()))}</p>
<div class="f"><button class="g wb" data-act="a_join">${t('join_edit')}</button><button class="g wb" data-act="a_out">${t('logout')}</button></div>`);
  if(AUTHV==='wait'){const L=(DOCS.roster&&DOCS.roster.list)||[],p=L.find(x=>x.id===(UDOC&&UDOC.pid));
    return wrap(`<h1>${t('wait_t')}</h1><p class="mu">${esc(t('wait_note',p?p.name:'—'))}</p>
<div class="f"><button class="g wb" data-act="a_repick">${t('change_pick')}</button><button class="g wb" data-act="a_out">${t('logout')}</button></div>`)}
  return '';
}
async function authDo(fn){authBusy=true;authMsg='';render();try{await fn()}catch(e){console.error(e);authMsg=[errT(e)]}authBusy=false;render()}
const AX={
  a_view:b=>{AUTHV=b.dataset.v;authMsg=''},
  a_login:()=>{const e=val('a_e'),p=$('#a_p')?$('#a_p').value:'',rm=$('#a_rm')?$('#a_rm').checked:true;if(!e||!p){authMsg=[t('e_fill')];return}
    lsSet('eskrm',rm?'1':'0');lsSet('eskmail',rm?e:'');authDo(async()=>{await BK.remember(rm);await BK.signIn(e,p)});return 0},
  a_signup:()=>{const f=val('a_f'),l=val('a_l'),u=val('a_u').replace(/^@/,''),e=val('a_e'),p=$('#a_p')?$('#a_p').value:'';
    if(!f||!l||!u||!e||!p){authMsg=[t('e_fill')];return}
    const pr=($('input[name=a_prog]:checked')||{}).value==='ind'?'ind':'grp';regProg=pr;
    authDo(async()=>{PENDING_PROFILE={first:f,last:l,un:u,prog:pr};lsSet('eskmail',e);await BK.remember(true);const r=await BK.signUp(e,p);if(r&&r.email===COACH_EMAIL)await BK.verify()});return 0},
  a_forgot:()=>{const e=val('a_e');if(!e){authMsg=[t('e_fill')];return}authDo(async()=>{await BK.reset(e);authMsg=[t('forgot_ok'),'g']});return 0},
  a_vsend:()=>{authDo(async()=>{await BK.verify();authMsg=[t('verify_sent'),'g']});return 0},
  a_vdone:()=>{authDo(async()=>{const u=await BK.reload();if(u&&u.verified){ME=u;enterAs(u)}else authMsg=[t('verify_not')]});return 0},
  a_out:()=>{(async()=>{const tk=PUSHTOK;PUSHTOK='';if(tk){try{await BK.batch([['del','ptok/'+tk]])}catch(e){}try{await BK.push.drop()}catch(e){}}BK.signOut()})();return 0},
  a_sel:b=>{pickSel=b.dataset.id},
  a_pprog:b=>{pickProg=b.dataset.v;pickSel=''},
  a_pick:()=>{if(!pickSel)return 0;const d={pid:pickSel,st:'pending',at:Date.now(),prog:pickProg||(UDOC&&UDOC.prog)||'grp'};
    if(!UDOC){const f=val('a_f'),l=val('a_l'),u=val('a_u').replace(/^@/,'');if(!f||!l||!u){authMsg=[t('e_fill')];return}Object.assign(d,{first:f,last:l,un:u,email:ME.email})}
    else Object.assign(d,{first:UDOC.first||'',last:UDOC.last||'',un:UDOC.un||'',email:UDOC.email||ME.email});
    authDo(()=>BK.batch([['set','users/'+ME.uid,d]]));return 0},
  a_repick:()=>{AUTHV='pick';pickSel='';authMsg=''},
  a_join:()=>{AUTHV='join';authMsg='';JF={};joinProg=(UDOC&&UDOC.prog)||pickProg||'grp';scrollTo(0,0)},
  a_jsend:()=>{const f=val('j_f'),l=val('j_l'),ws=val('j_w'),as=val('j_a'),b=$('#j_b')?$('#j_b').value:'Белый',w=+ws,ag=+as;
    JF={f,l,w:ws,a:as,b};
    if(!f||!l||!ws||!as){toast(t('e_fill'));return 0}
    if(!(w>=20&&w<=300)||!(ag>=4&&ag<=100)||Math.round(ag)!==ag){toast(t('e_join'));return 0}
    const pr=($('input[name=j_prog]:checked')||{}).value==='ind'?'ind':'grp',u=UDOC||{};
    const d={first:f,last:l,un:u.un||'',email:u.email||ME.email,pid:'',st:'join',prog:pr,w,age:ag,belt:BELTS.includes(b)?b:'Белый',at:Date.now()};
    authDo(async()=>{await BK.batch([['set','users/'+ME.uid,d]]);AUTHV='wait'});return 0}
};
let PENDING_PROFILE=null;
function enterAs(u){
  unsubAll();UDOC=null;MYPID='';ROLE='';authMsg='';SETV=false;pickProg='';regProg='grp';joinProg='';JF={};wdOpen='';CHD='';pushTried=false;SCHAT='';gDelAsk='';SETS=false;SSEC='';DELOPEN=false;DELB=false;CALL={id:'',f:'',rm:false};PEER='';PSTK=[];CSTK=[];BSTK=[];{const q=$('#toast');if(q){clearTimeout(q._h);q.className='';q.textContent=''}}chatPid='';cur=null;bout='';cv='main';shr=null;
  if(!u){AUTHV='login';render();return}
  if(COACH_EMAIL&&u.email===COACH_EMAIL){if(!u.verified){AUTHV='verify';render();return}ROLE='coach';AUTHV='';page='st';startCoach();render();return}
  ROLE='student';AUTHV='loading';page='rank';render();
  let started='';
  subD('roster','roster/main');
  UNS.push(BK.subDoc('users/'+u.uid,d=>{
    UDOC=d;
    if(!d&&PENDING_PROFILE){const p=PENDING_PROFILE;PENDING_PROFILE=null;BK.batch([['set','users/'+u.uid,{first:p.first,last:p.last,un:p.un,email:u.email,pid:'',st:'new',at:Date.now(),prog:p.prog||'grp'}]]).catch(e=>console.error(e));return}
    if(d&&d.st==='ok'&&d.pid){if(started!==d.pid){started=d.pid;MYPID=d.pid;AUTHV='';READY=false;startStudentData()}}
    else{if(started){started='';MYPID='';READY=false}if(AUTHV!=='join'||(d&&d.st==='join'))AUTHV=d&&(d.st==='pending'||d.st==='join')?'wait':'pick';pickSel=d&&d.pid||''}
    soon()},e=>{console.error(e)}));
}

/* ---------- ученик: рейтинги, профиль, вызовы, события ---------- */
const meS=()=>S.st.find(s=>s.id===MYPID);
function vRank(){return `<h1>${t('tab_rank')}</h1>${offerCard()}${duelTop()}${rankCard()}${topCard(S.st.slice().sort(cmpN))}${payDueCard(meS())}${pushAsk()}${rkHelp()}${hlpCard('att',t('hlp_att_t'),`<ol class="gd">${t('hlp_att').map(x=>`<li>${x}</li>`).join('')}</ol>`)}`}
/* подсказка «как считаются очки» — всегда внизу страницы; «?» в рейтинге открывает её и прокручивает к ней */
function rkHelp(){return `<div id="rkhelp">${qCard(rkQ,'rkq',t('hlp_duel_t'),`${ROLE==='student'?`<ol class="gd">${t('hlp_duel').map(x=>`<li>${x}</li>`).join('')}</ol><p class="mu vtl" style="margin:8px 0 0">${vt({coach:1})} ${t('vt_note')}</p><h2 style="margin-top:14px">${t('hlp_pts_t')}</h2>`:''}<ul class="rules">${t('rules').map(x=>`<li>${x}</li>`).join('')}</ul><p class="mu" style="margin:6px 0 0;font-size:13px">${t('hlp_ex')}</p>`)}</div>`}
vFight=(f=>()=>f()+rkHelp())(vFight);
function calRO(s){
  const p=cm.split('-').map(Number),y=p[0],mo=p[1],n=new Date(y,mo,0).getDate(),off=(new Date(y,mo-1,1).getDay()+6)%7,td=today(),rec={};
  s.att.forEach(x=>{rec[x.d]=x});
  let c='';for(let i=0;i<off;i++)c+='<span></span>';
  const TD=daysOf(s);for(let d=1;d<=n;d++){const k=cm+'-'+pad(d),tr=TD.includes(new Date(y,mo-1,d).getDay()),r=rec[k],cl=r?(r.st==='pending'?'pd':r.st==='rejected'?'rj':(r.s?'ok':'no')):'';
    c+=tr||r?`<button class="${cl}${k===td?' td':''}" tabindex="-1">${d}</button>`:`<span class="${k===td?'td':''}">${d}</span>`}
  const st=mstat(s,cm);
  return `<div class="card"><h2>${t('attendance')}</h2>
<div class="row"><button class="g sm" data-act="cmv" data-v="-1">‹</button><div class="sp" style="text-align:center"><b>${mname(cm)}</b></div><button class="g sm" data-act="cmv" data-v="1">›</button></div>
<div class="mu" style="text-align:center;margin:6px 0 10px">${t('att_sum',st.ok,st.M,st.no)}</div>
<div class="cal ro">${wdShort().map((x,i)=>`<div class="h ${hdIdx(s).includes(i)?'tr':''}">${x}</div>`).join('')}${c}</div>
<div class="mu" style="margin-top:8px;font-size:13px">${t('legend')}</div></div>`}
/* отметиться «был / не был» можно только в день тренировки с 20:00 (по времени Турции) */
const MARK_H=20;let markWas=new Date().getHours()>=MARK_H;
setInterval(()=>{const o=new Date().getHours()>=MARK_H;if(o!==markWas){markWas=o;if(READY)render()}},30000);
/* новый месяц: рейтинг посещаемости (и календарь ученика) сам переходит на него, даже если приложение открыто всю ночь; прошлые месяцы остаются по стрелкам */
(()=>{let was=today().slice(0,7);const tick=()=>{const m=today().slice(0,7);if(m===was)return;if(topM===was){topM=m;topOpen=false}if(ROLE==='student'&&cm===was)cm=m;was=m;if(READY)render()};
setInterval(tick,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()})})();
/* отметка и календарь посещаемости: только в «Событиях», только в день тренировки с 20:00 до 23:59 */
const markOpen=s=>!!s&&new Date().getHours()>=MARK_H&&daysOf(s).includes(new Date().getDay());
const markNeed=s=>markOpen(s)&&!s.att.some(a=>a.d===today());
function attNow(s){if(!markOpen(s))return '';if(!cm)cm=today().slice(0,7);return todayCard(s)+calRO(s)}
function todayCard(s){
  const td=today(),r=s.att.find(a=>a.d===td);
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
  const s=meS();if(!s)return READY?`<div class="card"><h2>${t('nocard_t')}</h2><p class="mu" style="margin:0">${t('nocard')}</p></div>${accDelCard()}`:`<p class="mu">${t('loading')}</p>`;
  if(!cm)cm=today().slice(0,7);
  return `<div class="card"><div class="row" style="gap:14px">${av(s,84)}<div class="sp"><div class="big">${esc(s.name)}${vt(s)}</div><div class="mu">${UDOC&&UDOC.un?'@'+esc(UDOC.un)+' · ':''}${t('beltOf',beltN(s.belt))}${s.w?' · '+s.w+' '+t('kg'):''}</div><div class="mu">${rtxt(s)}</div>${isInd(s)?'':recBig(s)}</div></div><div class="f"><button class="g" data-act="set_open">${t('edit_t')}</button></div></div>
${pushAsk()}${payDueCard(s)}${pollCard(s)}
${isInd(s)?pkgCardS(s):payCardS(s)}
${achRO(s)}
${isInd(s)?'':bCard(s)}
${isInd(s)?'':indCard()}
${accDelCard()}`}
/* выход и удаление учётной записи (удаляется только вход; карточка у тренера и переписка остаются) */
let DELOPEN=false,DELB=false;
function accDelCard(){return `<div class="card"><h2>${t('accs_t')}</h2><div class="mu">${esc(ME?ME.email:'')}</div>
<div class="f"><button class="g" data-act="a_out">${t('logout')}</button></div>
${DELOPEN?`<div class="wdf"><p class="pill r" style="white-space:normal;display:block;margin:12px 0 8px">${t('del_warn')}</p><label class="lb">${t('del_pw')}<input type="password" id="del_p" autocomplete="current-password"></label>
<div class="f"><button class="bad" data-act="del_go" ${DELB?'disabled':''}>${t(DELB?'del_busy':'del_go')}</button><button class="g" data-act="del_close">${t('cs_cancel')}</button></div></div>`:`<button class="delacc" data-act="del_open">${t('del_b')}</button>`}</div>`}
/* нижнее меню тренера: Ученики, Схватки, Входящие, Тренер */
const TAB_IC_C={
 st:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.6"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M15.5 4.6a3.6 3.6 0 0 1 0 6.8"/><path d="M17.5 14.2A6.5 6.5 0 0 1 21.5 20"/></svg>',
 inbox:'<svg viewBox="0 0 24 24"><path d="M3 13.5L5.6 6a2 2 0 0 1 1.9-1.4h9a2 2 0 0 1 1.9 1.4l2.6 7.5V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 13.5h5l1.6 2.5h4.8l1.6-2.5h5"/></svg>',
 fight:'<svg viewBox="0 0 24 24"><path d="M14.5 17.5L3.5 6.5v-3h3l11 11"/><path d="M13 19l6-6M16 16l3.5 3.5M18.5 20.5l2-2"/><path d="M9.5 17.5l11-11v-3h-3l-11 11"/><path d="M11 19l-6-6M8 16l-3.5 3.5M5.5 20.5l-2-2"/></svg>',
 coach:'<svg viewBox="0 0 24 24"><path d="M12 2.8l7.5 2.8v5.6c0 4.9-3.2 9-7.5 10.3-4.3-1.3-7.5-5.4-7.5-10.3V5.6z"/><path d="M8.8 12l2.2 2.2 4.4-4.4"/></svg>'};
/* нижнее меню ученика, как в WhatsApp: значок и подпись */
const TAB_IC={
 inbox:'<svg viewBox="0 0 24 24"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2H4.4z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/></svg>',
 rank:'<svg viewBox="0 0 24 24"><path d="M3 20h18"/><path d="M9 20V8h6v12"/><path d="M3.5 20v-7H9M15 15h5.5v5"/><path d="M12 3.2l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"/></svg>',
 chat:'<svg viewBox="0 0 24 24"><path d="M20 12.5a7.5 7.5 0 0 1-11.2 6.5L4 20.5l1.6-4.4A7.5 7.5 0 1 1 20 12.5z"/></svg>',
 me:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/></svg>'};
function renderBnav(tabs,ic,cc){let el=$('#bnav');if(!el){el=document.createElement('nav');el.id='bnav';el.className='bnav';document.body.appendChild(el)}
  const co=ROLE==='coach',on=(ROLE==='student'||co)&&READY&&!AUTHV&&!FIRSTLANG&&tabs.length>0;document.body.classList.toggle('hasbn',on);
  if(!on){if(el.innerHTML)el.innerHTML='';return}el.dataset.role=co?'c':'s';
  const i=tabs.indexOf(page),sig=[co,LG,THEME(),tabs.join()].join('|'),nOf=k=>k==='inbox'?ic:k==='chat'?cc:0,cnt=n=>n?`<span class="cnt">${n>99?'99+':n}</span>`:'';
  if(el.dataset.sig!==sig||!el.firstElementChild){el.dataset.sig=sig;
    el.innerHTML=`<div class="bin" style="--n:${tabs.length}"><span class="bind"></span>${tabs.map(k=>{const l=t(!co&&k==='inbox'?'tab_ev':'tab_'+k),ico=co?(TAB_IC_C[k]||TAB_IC[k]):TAB_IC[k],em=THEME()==='emoji'?(co?EMO_C:EMO_S)[k]:'';
      return `<button class="bt" data-act="pg" data-v="${k}" aria-label="${esc(l)}"><span class="bi">${em?`<span class="emo">${em}</span>`:ico||''}<span class="cw"></span></span><span class="bl">${esc(l)}</span></button>`}).join('')}</div>`}
  el.querySelector('.bin').style.setProperty('--i',i);
  el.querySelectorAll('.bt').forEach(b=>{const k=b.dataset.v,on=k===page,c=b.querySelector('.cw'),h=cnt(nOf(k));b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');if(c.innerHTML!==h)c.innerHTML=h})}
/* темы оформления, как в Telegram: хранятся на этом устройстве */
const THEMES=['classic','sport','bw','emoji'],THEME=()=>{let v='';try{v=localStorage.getItem('esktheme')}catch(e){}return THEMES.includes(v)?v:'classic'};
const EMO_S={inbox:'🔔',rank:'🏆',chat:'💬',me:'👤'},EMO_C={st:'👥',fight:'🥋',inbox:'📥',coach:'🏅'};
function applyTheme(){const v=THEME();if(v==='classic')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=v;
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=v==='sport'?'#e10600':'#000000'}
applyTheme();
/* настройки ученика: окно на полстраницы по шестерёнке */
let SETS=false,SSEC='',SETFRESH=0,SSEC0='';
const S_IC={theme:'<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.3-1-1.6-1-2.6 0-.9.7-1.6 1.6-1.6H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.3" r="1.2"/></svg>',lang:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/></svg>',
 push:'<svg viewBox="0 0 24 24"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2H4.4z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/></svg>',
 guide:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.3 2.4c-.6.2-.9.7-.9 1.3v.6"/><path d="M12 16.8v.2"/></svg>',
 ct:'<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/></svg>'};
const LNAME={ru:'Русский',en:'English',tr:'Türkçe'},CHK='<svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function renderSetSheet(){let el=$('#ssheet');if(!el){el=document.createElement('div');el.id='ssheet';document.body.appendChild(el)}
  const co=ROLE==='coach',on=SETS&&(ROLE==='student'||co)&&READY&&!AUTHV;
  if(!on){SETS=false;if(el.innerHTML){sheetOut(el);el.innerHTML='';const cs=$('#csheet');if(!shr&&!(cs&&cs.innerHTML))document.body.classList.remove('lock')}return}
  const row=(k,lbl,val,act)=>`<button class="srow ${SSEC===k?'open':''}" data-act="${act||'ssec'}" data-v="${k}"><span class="sic">${S_IC[k]}</span><span class="sp">${lbl}</span>${val?`<span class="mu">${esc(val)}</span>`:''}<span class="chev">›</span></button>`;
  const ps=pushState();
  el.innerHTML=`<div class="ov" data-act="sset_close"></div><div class="sh half${SETFRESH?' up':''}" role="dialog" aria-label="${esc(t('set_t'))}">
<div class="row"><b class="sp" style="font-size:18px">${t('set_t')}</b><button class="x" data-act="sset_close" aria-label="${esc(t('close'))}">×</button></div>
<div class="sgrp">${row('theme',t('th_row'),t('th_'+THEME()))}
${SSEC==='theme'?`<div class="ssub">${THEMES.map(k=>`<button class="sopt ${k===THEME()?'on':''}" data-act="theme" data-v="${k}"><span class="thsw th-${k}"><i></i><i></i><i></i></span><span class="sp">${t('th_'+k)}</span>${k===THEME()?CHK:''}</button>`).join('')}</div>`:''}
${row('lang',t('lang_row'),LNAME[LG])}
${SSEC==='lang'?`<div class="ssub">${['ru','en','tr'].map(l=>`<button class="sopt ${l===LG?'on':''}" data-act="lang" data-v="${l}" lang="${l}"><span class="sp">${LNAME[l]}</span>${l===LG?CHK:''}</button>`).join('')}</div>`:''}
${co?'':row('push',t('pu_t'),'')}
${!co&&SSEC==='push'?`<div class="ssub"><p class="mu" style="margin:4px 0">${ps.st}</p>${ps.btn?`<div class="f" style="margin-top:6px">${ps.btn}</div>`:''}</div>`:''}
${co?'':row('guide',t('guide_open'),'','guide_open')}</div>
${co?'':`<div class="sgrp sct">${row('ct',t('ct_t'),'')}
${SSEC==='ct'?`<div class="ssub"><button class="li ct" data-act="sl_chat"><div class="sp"><b>${t('chat_coach_t')}</b><div class="mu">${esc(coachF().name||'')}</div></div><span class="mu">›</span></button><a class="li ct" href="https://instagram.com/${CONTACTS.ig}" target="_blank" rel="noopener"><div class="sp"><b>Instagram</b><div class="mu">@${CONTACTS.ig}</div></div><span class="mu">›</span></a><a class="li ct" href="https://wa.me/${CONTACTS.wa.replace(/\D/g,'')}" target="_blank" rel="noopener"><div class="sp"><b>WhatsApp</b><div class="mu">${CONTACTS.wa}</div></div><span class="mu">›</span></a></div>`:''}</div>`}
</div>`;SETFRESH=0;document.body.classList.add('lock');
  if(SSEC!==SSEC0){SSEC0=SSEC;const u=el.querySelector('.ssub');if(u&&FXON()){const h=u.offsetHeight;u.animate([{height:'0px',opacity:0,overflow:'hidden'},{height:h+'px',opacity:1,overflow:'hidden'}],{duration:320,easing:EZ})}}}
function pkgCardS(s){const I=pkgInfo(s),b=pkgBadge(s);
  return `<div class="card"><h2>${t('pkg_t')}</h2><div class="row"><div class="sp"><div class="big">${t('pkg_left',I.left)}</div><div class="mu">${t('pkg_stat',I.att,I.miss,I.charged,I.gift)}</div></div><span class="pill ${b[1]}">${b[0]}</span></div>
<div class="mu" style="margin-top:8px">${t('ind_sched')}. ${t('pkg_price_s')}. ${t('pkg_rule')}</div></div>`}
/* групповой ученик: узнать об индивидуальных и попроситься на них */
function indCard(){const rq=DOCS.req,sent=rq&&rq.st==='sent';
  return `<div class="card"><div class="row"><h2 class="sp" style="margin:0">${t('ind_t')}</h2><button class="g sm2" data-act="ind_more">${indOpen?t('ind_less'):t('ind_more')}</button></div>
${sent?`<p class="pill o" style="white-space:normal;display:block;margin:10px 0 0">${t('ind_req_sent')}</p>`:rq&&rq.st==='rejected'?`<p class="mu" style="margin:8px 0 0">${t('ind_req_rej')}</p>`:''}
${indOpen?`<ul class="rules" style="margin-top:10px">${t('ind_info').map(x=>`<li>${x}</li>`).join('')}</ul>
<div class="f"><button class="g" data-act="ind_ask">${t('ind_ask')}</button>${sent?`<button class="g" data-act="ind_cancel">${t('ind_req_cancel')}</button>`:`<button class="p" data-act="ind_go">${t('ind_go')}</button>`}</div>`:''}</div>`}
function achRO(o){const a=o.ach||[];return `<div class="card"><h2>${t('ach')}</h2>${a.length?a.map(x=>`<div class="li"><span class="pl">${medal(x.p)}</span><div class="sp"><b>${esc(x.t)}</b>${x.y?`<div class="mu">${esc(x.y)}</div>`:''}</div></div>`).join(''):`<p class="mu" style="margin:0">${t('nothing')}</p>`}</div>`}
/* ---------- оплата: за 3 дня до конца абонемента красное напоминание, пока тренер не подтвердит оплату ---------- */
const PAY_WARN=3,PKG_WARN=1;
function payDue(s){if(!s)return null;if(isInd(s)){const I=pkgInfo(s);return I.left<=PKG_WARN?{ind:1,left:I.left}:null}
  if(s.g==='e')return null;const n=left(s);if(n===null)return{none:1};return n<=PAY_WARN?{n,until:addMonth(paidD(s))}:null}
const payDueTxt=D=>D.ind?(D.left>0?t('pd_ind_soon',D.left):t('pd_ind_end')):D.none?t('pd_none'):D.n>0?t('pd_soon',D.n,fmt(D.until)):D.n===0?t('pd_today'):t('pd_over',-D.n);
function payReqState(s){const r=DOCS.payreq;if(!r)return '';if(r.st==='sent')return 'sent';if(r.st==='rejected'&&(r.d||'')>=(paidD(s)||''))return 'rejected';return ''}
function payDueCard(s){const D=payDue(s);if(!D)return '';const st=payReqState(s);
  return `<div class="card due"><h2>${t('pd_t')}</h2><p style="margin:0">${esc(payDueTxt(D))}</p>
${st==='sent'?`<p class="pill o" style="white-space:normal;display:block;margin:10px 0 0">${t('pd_pend')}</p><div class="f"><button class="g" data-act="pay_cancel">${t('pd_cancel')}</button></div>`:
`${st==='rejected'?`<p class="mu" style="margin:8px 0 0">${t('pd_rej')}</p>`:''}<div class="f"><button class="bad wb" data-act="pay_claim">${t('pd_btn')}</button></div>`}</div>`}
/* ---------- утренний опрос в день тренировки: «Будешь сегодня? Gi / No-Gi / Не приду» ---------- */
const POLL_H=9,GRP_T='18:30',IND_T='20:00';
const isTDay=(s,d)=>!!s&&daysOf(s).includes((d||new Date()).getDay());
const pollOpen=s=>isTDay(s)&&new Date().getHours()>=POLL_H;
const pollStart=()=>{const d=new Date();d.setHours(POLL_H,0,0,0);return d.getTime()};
const myPlan=()=>{const P=DOCS.myplan||{},d=today();return P[MYPID+'_'+d]||null};
function pollCard(s){if(!s||!pollOpen(s))return '';const p=myPlan(),a=p&&p.a;
  return `<div class="card poll"><h2>${t('poll_t',isInd(s)?IND_T:GRP_T)}</h2><p style="margin:0 0 4px">${t('poll_q')}</p>
<div class="f">${[['gi','Gi'],['nogi','No-Gi'],['no',t('poll_no')]].map(x=>`<button class="${a===x[0]?'p':'g'} wb" data-act="poll" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
${a?`<p class="mu" style="margin:8px 0 0">${t('poll_saved')}</p>`:''}</div>`}
const trainAt=s=>{const p=(isInd(s)?IND_T:GRP_T).split(':').map(Number),d=new Date();d.setHours(p[0],p[1],0,0);return d.getTime()};
const cdTxt=ms=>{if(ms<0)ms=0;const x=Math.floor(ms/1000),h=Math.floor(x/3600),m=Math.floor(x%3600/60),c=x%60,z=n=>String(n).padStart(2,'0');return z(h)+':'+z(m)+':'+z(c)};
/* обратный отсчёт: обновляется каждую секунду без перерисовки страницы */
setInterval(()=>{document.querySelectorAll('[data-cd]').forEach(e=>{const left=+e.dataset.cd-Date.now();e.textContent=cdTxt(left);if(left<=0&&!e.dataset.done){e.dataset.done=1;setTimeout(()=>{if(READY)render()},300)}})},1000);
/* «События»: живой опрос на сегодня — сколько придут, не идут, воздержались — и отсчёт до тренировки */
function liveCard(s){if(!s||!pollOpen(s))return '';const td=today(),start=trainAt(s),by={};
  Object.values(DOCS.plan||{}).forEach(p=>{if(p&&p.d===td)by[p.pid]=p.a});
  const L=S.st.filter(x=>x.prog===s.prog&&isTDay(x)),N=L.length;let gi=0,ng=0,no=0;L.forEach(x=>{const a=by[x.id];if(a==='gi')gi++;else if(a==='nogi')ng++;else if(a==='no')no++});
  const go=gi+ng,ab=Math.max(0,N-go-no),before=Date.now()<start;
  const bar=(lbl,n,cls,sub)=>`<div class="tl"><div class="row"><b class="sp">${lbl}</b><b class="tn">${n}/${N}</b></div><div class="tb"><i class="${cls}" style="width:${N?Math.round(n/N*100):0}%"></i></div>${sub?`<div class="mu" style="font-size:12px;margin-top:3px">${sub}</div>`:''}</div>`;
  return `<div class="card live"><div class="row"><h2 class="sp" style="margin:0">${t('lv_t',isInd(s)?IND_T:GRP_T)}</h2><span class="pill ${before?'o':'g'}">${t(before?'lv_soon':'lv_now')}</span></div>
${before?`<div class="cdw"><div class="mu">${t('lv_left')}</div><div class="cd" data-cd="${start}">${cdTxt(start-Date.now())}</div></div>`:`<p class="mu" style="margin:8px 0 4px">${t('lv_started')}</p>`}
<div class="tally">${bar(t('lv_go'),go,'g',`Gi ${gi} · No-Gi ${ng}`)}${bar(t('lv_no'),no,'r')}${bar(t('lv_ab'),ab,'n')}</div></div>`}
/* опрос поверх всего: пока спортсмен не ответит, дальше в приложение не пройти */
let gateSent='';
function gateOn(){if(CFG.gate===false||ROLE!=='student'||!READY||AUTHV||FIRSTLANG||!guideSeen())return false;const s=meS();if(!s||!pollOpen(s))return false;
  if(DOCS.myplan===undefined||myPlan()||gateSent===today())return false;return Date.now()<trainAt(s)}
function renderGate(){let el=$('#pgate');if(!el){el=document.createElement('div');el.id='pgate';document.body.appendChild(el)}
  if(!gateOn()){if(el.innerHTML){el.innerHTML='';document.body.classList.remove('gated')}return}
  const s=meS(),st=trainAt(s),fresh=!el.innerHTML;
  el.innerHTML=`<div class="pgate${fresh?' in':''}" role="dialog" aria-modal="true" aria-label="${esc(t('poll_q'))}"><div class="pgi">
<img src="icon.png" alt="" class="pglogo"><div class="pgk">${t('pg_today')}</div><div class="pgt">${t('pg_time',isInd(s)?IND_T:GRP_T)}</div>
<h2 class="pgq">${t('poll_q')}</h2>
<div class="pgb"><button data-act="poll" data-v="gi"><b>Gi</b><span>${t('gi_s')}</span></button><button data-act="poll" data-v="nogi"><b>No-Gi</b><span>${t('nogi_s')}</span></button><button class="no" data-act="poll" data-v="no"><b>${t('poll_no')}</b></button></div>
<div class="pgc"><span>${t('lv_left')}</span> <b data-cd="${st}">${cdTxt(st-Date.now())}</b></div>
<p class="pgn">${t('pg_note')}</p></div></div>`;document.body.classList.add('gated')}
/* тренер: сводка ответов на сегодня */
let planDay='',planU=null;
function ensurePlan(){const d=today();if(planDay===d)return;planDay=d;if(planU){try{planU()}catch(e){}}
  planU=BK.subCol('plan',[['d','==',d]],o=>{DOCS.plan=o;soon()},e=>console.error(e));UNS.push(()=>{if(planU){try{planU()}catch(e){}planU=null}planDay=''})}
function pollSummary(){const d=today(),now=new Date(),P=Object.values(DOCS.plan||{}).filter(p=>p&&p.d===d),by={};P.forEach(p=>{by[p.pid]=p.a});
  const part=ind=>{const L=S.st.filter(s=>isInd(s)===ind&&isTDay(s,now));if(!L.length)return null;const g={gi:[],nogi:[],no:[],none:[]};
    L.forEach(s=>{const a=by[s.id];if(a&&g[a])g[a].push(s.name);else if(s.uid)g.none.push(s.name)});return g};
  const grp=part(false),ind=part(true);if(!grp&&!ind)return '';
  const open=now.getHours()>=POLL_H,row=(lbl,L,cls)=>`<div class="li itm"><div class="row"><b class="sp">${lbl}</b><span class="pill ${cls}">${L.length}</span></div>${L.length?`<div class="mu">${L.map(esc).join(', ')}</div>`:''}</div>`;
  const blk=(g,ttl)=>g?`<div class="mu" style="margin:10px 0 0"><b>${ttl}</b></div>${row('Gi',g.gi,'g')}${row('No-Gi',g.nogi,'g')}${row(t('poll_not'),g.no,'r')}${row(t('poll_none'),g.none,'n')}`:'';
  return `<div class="card"><h2>${t('poll_ct',fmt(d))}</h2>${open?'':`<p class="mu" style="margin:0">${t('poll_wait')}</p>`}${blk(grp,t('poll_grp',GRP_T))}${blk(ind,t('poll_ind',IND_T))}</div>`}
const wdList=()=>chList().filter(c=>c.st==='withdrawn'&&c.by);
const chList=()=>Object.entries(DOCS.chal||{}).map(([id,c])=>Object.assign({id},c));
const openCh=(a,b)=>chList().some(c=>['sent','accepted','approved'].includes(c.st)&&((c.from===a&&c.to===b)||(c.from===b&&c.to===a)))||ofList().some(o=>ofLive(o)&&pk(o.a,o.b)===pk(a,b));
/* ---------- суперсхватки: дата, отдых 2 тренировки, не больше 2 в день, реванш ----------
   Тренировки: вт, чт, сб (GRP_DAYS). Вызов до 17:00 в день тренировки может быть на этот же вечер.
   Официальная суперсхватка = вызов, по которому тренер записал результат (кроме неявки).
   Победа за отказ соперника или неявку отдыха не требует. */
const SF_MAX=2,SF_REST=2,SF_CUT=17;
const tdNext=(k,incl)=>{const d=parse(k);if(!incl)d.setDate(d.getDate()+1);for(let i=0;i<8;i++){if(GRP_DAYS.includes(d.getDay()))break;d.setDate(d.getDate()+1)}return dkey(d)};
const tdAdd=(k,n)=>{let x=k;for(let i=0;i<n;i++)x=tdNext(x,false);return x};
const sfFirst=()=>{const n=new Date(),k=today();return GRP_DAYS.includes(n.getDay())&&n.getHours()<SF_CUT?k:tdNext(k,false)};
const chRes=c=>c&&c.st==='done'&&c.rid?FG().res.find(r=>r.id===c.rid)||null:null;
const sfDone=id=>chList().filter(c=>c.from===id||c.to===id).map(c=>({c,r:chRes(c)})).filter(x=>x.r&&!isNS(x.r)).sort((x,y)=>y.r.d.localeCompare(x.r.d)||(y.c.at||0)-(x.c.at||0));
const sfLast=id=>{const x=sfDone(id)[0];return x?x.r.d:''};
const sfFree=id=>{const l=sfLast(id);return l?tdAdd(l,SF_REST+1):''};
const sfResting=id=>{const f=sfFree(id);return !!f&&f>sfFirst()};
const sfSched=(id,ex)=>chList().filter(c=>c.id!==ex&&['accepted','approved'].includes(c.st)&&c.fd&&(c.from===id||c.to===id)).map(c=>c.fd).concat(ofList().filter(o=>ofLive(o)&&(o.a===id||o.b===id)).map(o=>o.d));
const sfLoad=(d,ex)=>chList().filter(c=>c.id!==ex&&c.fd===d&&['accepted','approved','done'].includes(c.st)).length+ofList().filter(o=>o.d===d&&ofLive(o)).length;
const kMax=(...a)=>a.filter(Boolean).sort().pop();
/* самая ранняя дата для спортсмена: после отдыха и после уже назначенных схваток (+2 тренировки) */
const sfMin=(id,ex,noSched)=>{let m=kMax(sfFirst(),sfFree(id));if(!noSched)sfSched(id,ex).forEach(d=>{m=kMax(m,tdAdd(d,SF_REST+1))});return m};
const sfPick=(start,a,b,ex)=>{let d=tdNext(start,true);for(let i=0;i<120&&(sfLoad(d,ex)>=SF_MAX||sfSched(a,ex).includes(d)||sfSched(b,ex).includes(d));i++)d=tdNext(d,false);return d};
const sfDate=(a,b,ex)=>sfPick(kMax(sfMin(a,ex),sfMin(b,ex)),a,b,ex);
/* реванш: только проигравший, только пока это его последняя официальная суперсхватка, один раз на поражение */
const rmOf=(me,op)=>{const x=sfDone(me)[0];if(!x)return null;const r=x.r;if(isDraw(r)||r.w!==op||(r.a!==me&&r.b!==me))return null;
  if(chList().some(c=>c.rm&&c.rof===r.id&&c.st!=='cancelled'))return null;return r};
const rmDate=(r,a,b,ex)=>sfPick(kMax(sfFirst(),tdNext(r.d,false)),a,b,ex);
const accDate=c=>{const r=c.rm&&c.rof?FG().res.find(x=>x.id===c.rof):null;return r?rmDate(r,c.from,c.to,c.id):sfDate(c.from,c.to,c.id)};
const fdTxt=k=>{if(!k)return '';let w='';try{w=parse(k).toLocaleDateString(loc(),{weekday:'short'})}catch(e){}return (w?w+', ':'')+fmt(k)};
const chMeta=(c,fd)=>[c.f?fmtN(c.f):'',(fd||c.fd)?fdTxt(fd||c.fd):''].filter(Boolean).join(' · ');
const chTag=c=>c.rm?` <span class="pill o">${t('rm_l')}</span>`:'';
const hpOf=id=>{const p=(DOCS.people||{})[id];return !!(p&&p.hp)};
let CALL={id:'',f:'',rm:false},PEER='',PSTK=[],CSTK=[],POPY=null;
/* нажатие на имя/фото/строку спортсмена: ученик открывает страницу спортсмена, тренер — его профиль */
const MEF=()=>ROLE==='coach'?COACH:MYPID;
/* значок «тренер» у имени тренера: жирная плашка с иконкой, текст на языке сайта */
const CT_ICON='<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M12 2l8 3v6c0 5.2-3.4 9.6-8 11-4.6-1.4-8-5.8-8-11V5l8-3zm-1.2 13.6l5.6-5.6-1.4-1.4-4.2 4.2-2-2-1.4 1.4 3.4 3.4z"/></svg>';
const ctagH=id=>id===COACH?` <span class="ctag">${CT_ICON}${t('coach_tag')}</span>`:'';
const pAct=id=>!id?'':ROLE==='student'?`data-act="peer" data-id="${esc(id)}" style="cursor:pointer"`:ROLE==='coach'&&id!==COACH?`data-act="copen" data-id="${esc(id)}" style="cursor:pointer"`:'';
function restCard(){const me=MEF(),c=ROLE==='coach';if(!me||!sfResting(me))return '';const x=sfDone(me)[0],lost=x&&!isDraw(x.r)&&x.r.w!==me?x.r.w:'',rm=lost&&rmOf(me,lost);
  return `<div class="card"><h2>${t('rest_t')}</h2><p class="mu" style="margin:0">${esc(t(c?'rest_me_c':'rest_me',fmt(sfLast(me)),fdTxt(sfFree(me))))}</p>${rm?`<p style="margin:8px 0 0"><b>${esc(t(c?'rm_hint_c':'rm_hint',pname(lost)))}</b></p>`:''}</div>`}
function renderCallSheet(){let el=$('#csheet');if(!el){el=document.createElement('div');el.id='csheet';document.body.appendChild(el)}
  const f=READY&&CALL.id&&((ROLE==='student'&&!SETV&&(PEER?PEER===CALL.id:page==='rank'))||(ROLE==='coach'&&((page==='fight'&&!bout)||(page==='st'&&cur===CALL.id))))?fgt(CALL.id):null,ME_=MEF();
  if(!f){if(el.innerHTML){sheetOut(el);el.innerHTML='';if(!shr)document.body.classList.remove('lock')}return}
  const rm=CALL.rm?rmOf(ME_,f.id):null,notes=[];let d;
  if(rm){d=rmDate(rm,ME_,f.id,'');notes.push(t('rm_note',fmt(rm.d)))}
  else{const st=kMax(sfMin(ME_,''),sfMin(f.id,''));d=sfPick(st,ME_,f.id,'');
    if(sfResting(f.id))notes.push(t('rest_note',pname(f.id),fmt(sfLast(f.id))));
    else if(st>kMax(sfMin(ME_,'',1),sfMin(f.id,'',1)))notes.push(t('sched_note'));
    const d0=tdNext(st,true);if(d!==d0&&sfLoad(d0,'')>=SF_MAX)notes.push(t('full_note',fdTxt(d0)))}
  el.innerHTML=`<div class="ov" data-act="c_back"></div><div class="sh${CALL.fresh?' up':''}">
<div class="row"><b class="sp" style="font-size:17px">${esc(t(rm?'cs_rm':'cs_t',f.name))}</b><button class="x" data-act="c_back" aria-label="${esc(t('close'))}">×</button></div>
<div class="mu" style="margin-top:6px">${t(ROLE==='coach'?'cs_q_c':'cs_q')}</div>
<div class="fmtc"><button data-act="c_fmt" data-v="gi" class="${CALL.f==='gi'?'on':''}"><b>Gi</b><span>${t('gi_s')}</span></button><button data-act="c_fmt" data-v="nogi" class="${CALL.f==='nogi'?'on':''}"><b>No-Gi</b><span>${t('nogi_s')}</span></button></div>
<p style="margin:12px 0 4px">${t('fd_l')}: <b>${fdTxt(d)}</b></p>${notes.map(n=>`<p class="mu" style="margin:4px 0">${esc(n)}</p>`).join('')}
<div class="f" style="margin-top:12px"><button class="p${CALL.f?'':' dim'}" data-act="c_send" data-id="${f.id}">${t(rm?'rm_send':'call_send')}</button><button class="g" data-act="c_back">${t('cs_cancel')}</button></div></div>`;
  CALL.fresh=0;document.body.classList.add('lock')}
/* ---------- схватки на сегодня: автоподбор в 9:00 → тренер отправляет двоим → оба подтверждают ----------
   coach/picks — подбор, видит только тренер; offers/{дата_a_b} — предложенная схватка, её видят только эти двое и тренер.
   Когда согласны оба, появляется обычная подтверждённая схватка challenges/of_{id}: её создаёт отправщик, а если он молчит — приложение тренера. */
let OFD='',OFU=[],OFASK='',OFRC={},DPB=false;
const ofEnd=d=>Date.parse((d||today())+'T'+GRP_T+':00+03:00');
function ensureOffers(){const d=today();if(OFD===d||!BK||(ROLE!=='coach'&&!(ROLE==='student'&&MYPID)))return;OFD=d;OFU.forEach(u=>{try{u()}catch(e){}});DOCS.ofa=DOCS.ofb={};RDY.offers=false;
  const s=(n,wh)=>BK.subCol('offers',wh,o=>{DOCS[n]=o;RDY.offers=true;soon()},e=>console.error('offers',e));
  OFU=ROLE==='coach'?[s('ofa',[['d','==',d]])]:[s('ofa',[['a','==',MYPID],['d','==',d]]),s('ofb',[['b','==',MYPID],['d','==',d]])];
  UNS.push(()=>{OFU.forEach(u=>{try{u()}catch(e){}});OFU=[];OFD=''})}
const ofList=()=>Object.entries(Object.assign({},DOCS.ofa,DOCS.ofb)).map(([id,o])=>Object.assign({id},o)).filter(o=>o.d===today());
/* предложенная схватка ещё в силе, но пока не стала подтверждённой: занимает место в дне */
const ofLive=o=>o.st==='sent'&&!o.cr&&o.ra!=='n'&&o.rb!=='n';
const dpDoc=()=>DOCS.picks&&DOCS.picks.d===today()?DOCS.picks:null;
const dpOn=()=>GRP_DAYS.includes(new Date().getDay())&&new Date().getHours()>=POLL_H;
const ofId=p=>today()+'_'+p.a+'_'+p.b;
function dpPick(P,max,busy){const no=Object.values(DOCS.plan||{}).filter(x=>x&&x.d===today()&&x.a==='no').map(x=>x.pid);ofList().forEach(o=>{if(o.ra==='n')no.push(o.a);if(o.rb==='n')no.push(o.b)});
  chList().forEach(c=>{if(c.st==='withdrawn'&&c.fd===today()&&c.by)no.push(c.by)});
  return PICK.pick({people:S.st,coach:coachF(),fs:FG(),res:FG().res,chal:chList(),date:today(),max,no,busy,skip:P.sk||[],hist:P.h||[]}).map(x=>({a:x[0],b:x[1],f:FG().fmt==='nogi'?'nogi':'gi'}))}
const dpSave=P=>BK.batch([['set','coach/picks',P]]).catch(e=>{console.error(e);toast(t('sync_err'))});
/* состояние строки: draft — ещё не отправлена, wait, no, off, ok — подтверждена, wd — отказ после подтверждения, done */
function dpState(p){const o=ofList().find(x=>x.id===ofId(p));if(!o)return{k:'draft'};const c=(DOCS.chal||{})['of_'+o.id];
  if(o.st==='off')return{k:'off',o};if(o.ra==='n'||o.rb==='n')return{k:'no',o};if(c)return{k:c.st==='withdrawn'?'wd':c.st==='rejected'?'off':c.st==='done'?'done':'ok',o,c};return{k:'wait',o}}
/* тренер: если отправщик не сработал, подбор и подтверждение делает открытое приложение */
function dpTick(){if(ROLE!=='coach'||!READY||!RDY.offers||!RDY.picks||planDay!==today()||!DOCS.plan)return;const n=new Date();
  if(!DPB&&!dpDoc()&&GRP_DAYS.includes(n.getDay())&&n.getHours()*60+n.getMinutes()>=POLL_H*60+5&&Date.now()<ofEnd()){DPB=true;const o=DOCS.picks||{},ag=PICK.agreed(chList(),today()),h=(o.h||[]).concat((o.p||[]).map(x=>pk(x.a,x.b))).slice(-6);
    dpSave({d:today(),at:Date.now(),sk:[],h,p:dpPick({h},SF_MAX-ag.length,[].concat(...ag.map(c=>[c.from,c.to])))}).then(()=>{DPB=false})}
  ofList().forEach(o=>{if(o.st==='sent'&&o.ra==='y'&&o.rb==='y'&&!o.cr&&!OFRC[o.id]){OFRC[o.id]=1;setTimeout(()=>{const x=ofList().find(y=>y.id===o.id);if(!x||x.cr)return;const ops=[['upd','offers/'+o.id,{cr:1}]];
    if(!(DOCS.chal||{})['of_'+o.id])ops.unshift(['set','challenges/of_'+o.id,{from:o.a,to:o.b,st:'approved',d:o.d,at:Date.now(),f:o.f,fd:o.d,of:o.id}]);BK.batch(ops).catch(e=>{OFRC[o.id]=0;console.error(e)})},6000)}})}
const ofWho=id=>{const s=fgt(id);return s?[s.w?s.w+' '+t('kg'):'',s.belt?beltN(s.belt):''].filter(Boolean).join(' · '):''};
/* вне времени подбора: когда будет следующий */
function dpNext(){const n=new Date(),d=new Date(n.getFullYear(),n.getMonth(),n.getDate(),POLL_H);while(!GRP_DAYS.includes(d.getDay())||d<=n)d.setDate(d.getDate()+1);const now=dkey(d)===today();
  return `<div class="card" id="daycard"><h2>${t('dp_t')}</h2>${now?'':`<div class="mu">${t('dp_nod')}</div>`}<p style="margin:8px 0 0"><b>${now?t('dp_nx0'):t('dp_nx',d.toLocaleDateString(loc(),{weekday:'long',day:'numeric',month:'long'}))}</b></p><p class="mu" style="margin:6px 0 0">${t('dp_how')}</p></div>`}
function dayCard(){if(!dpOn())return dpNext();const P=dpDoc(),late=Date.now()>=ofEnd(),L=P?P.p||[]:[],ag=PICK.agreed(chList(),today()).filter(c=>!c.of),plan={};Object.values(DOCS.plan||{}).forEach(x=>{if(x&&x.d===today())plan[x.pid]=x.a});
  if(!P&&late)return dpNext();
  const row=(p,i)=>{const s=dpState(p),A=fgt(p.a),B=fgt(p.b),live=s.k==='draft'||s.k==='wait';
    const who=(id,r)=>{const pl=plan[id],an=s.k==='draft'||s.k==='off'?'':r==='y'?`<span class="pill g">${t('of_y')}</span>`:r==='n'?`<span class="pill r">${t('of_n')}</span>`:`<span class="pill o">${t('of_w')}</span>`;
      return `<div class="row" style="margin-top:8px"><div class="sp" ${pAct(id)}><b>${esc(pname(id))}</b>${ctagH(id)}<div class="mu">${ofWho(id)}</div>${live&&pl&&!(s.k==='wait'&&r)?`<div style="font-size:13px;margin-top:2px${pl==='no'?';color:var(--rt)':''}">${t(pl==='no'?'dp_pn':'dp_py',pl==='nogi'?'No-Gi':'Gi')}</div>`:''}</div>${s.k==='wd'&&s.c.by===id?`<span class="pill r">${t('of_n')}</span>`:s.k==='wd'||s.k==='done'?'':id===COACH&&s.k!=='draft'?'':an}</div>`};
    const other=late?'':`<button class="g" data-act="dp_other" data-i="${i}">${t('dp_other')}</button>`,st={draft:'',wait:t(late?'of_latet':'dp_wait'),no:t('dp_no'),off:t('dp_off'),ok:t('dp_ok'),wd:t('dp_wd'),done:t('dp_done')}[s.k],f=s.o?s.o.f:p.f;
    return `<div class="li itm" data-dp="${s.k}">${s.k==='draft'&&!late?'':`<div class="row"><span class="pl">${fmtN(f)}</span><span class="sp"></span>${s.k==='ok'||s.k==='done'?`<span class="pill g">${st}</span>`:''}</div>`}${who(p.a,s.o&&s.o.ra)}${who(p.b,s.o&&s.o.rb)}${A&&B?`<div class="mu" style="margin-top:8px">${why(A,B)}</div>`:''}
${st&&s.k!=='ok'&&s.k!=='done'?`<div class="mu" style="margin-top:6px"><b>${st}</b></div>`:''}
${s.k==='draft'&&!late?`<div class="seg" style="margin:10px 0 0">${['gi','nogi'].map(v=>`<button data-act="dp_fmt" data-i="${i}" data-v="${v}" class="${p.f===v?'on':''}">${fmtN(v)}</button>`).join('')}</div><div class="f"><button class="p" data-act="dp_send" data-i="${i}">${t('dp_send')}</button>${other}</div>`:''}
${s.k==='draft'&&late?`<div class="mu" style="margin-top:6px"><b>${t('dp_late')}</b></div>`:''}${s.k==='wait'&&!late?`<div class="f"><button class="${OFASK===s.o.id?'bad':'g'}" data-act="dp_cancel" data-id="${s.o.id}">${t(OFASK===s.o.id?'dp_cancel2':'dp_cancel')}</button></div>`:''}${s.k==='no'||s.k==='off'||s.k==='wd'?(other?`<div class="f">${other}</div>`:''):''}${s.k==='ok'?`<div class="f"><button class="p" data-act="bout" data-k="${s.c.from}|${s.c.to}" data-cf="${s.c.f||''}">${t('ch_open')}</button></div>`:''}</div>`};
  return `<div class="card" id="daycard"><h2>${t('dp_t')}</h2><div class="mu">${t('dp_note')}</div>${ag.length?`<p class="mu" style="margin:8px 0 0">${t('dp_ag')}: ${ag.map(c=>esc(pname(c.from)+' — '+pname(c.to))).join('; ')}</p>`:''}
${L.map(row).join('')}${!P?`<p class="mu" style="margin:10px 0 0">${t('dp_soon')}</p>`:!L.length&&ag.length<SF_MAX?`<p class="mu" style="margin:10px 0 0">${t('dp_none')}</p>`:''}${P&&!late&&L.length+ag.length<SF_MAX?`<div class="f"><button class="g" data-act="dp_add">${t('dp_add')}</button></div>`:''}</div>`}
/* ученик: вопрос о сегодняшней схватке */
const ofMine=()=>ofList().filter(o=>o.a===MYPID||o.b===MYPID).map(o=>Object.assign({},o,{me:o.a===MYPID?o.ra:o.rb,op:o.a===MYPID?o.b:o.a,opr:o.a===MYPID?o.rb:o.ra}));
const ofAsk=o=>o.st==='sent'&&!o.me&&o.opr!=='n'&&Date.now()<ofEnd(o.d);
function offerCard(){const L=ofMine().filter(o=>!o.cr).sort((a,b)=>(b.at||0)-(a.at||0));if(!L.length||isInd(meS()))return '';
  return L.map(o=>{const ask=ofAsk(o),no2=OFASK===o.id,nb=`<button class="${no2?'bad':'g'}" data-act="of_ans" data-id="${o.id}" data-v="n">${t(no2?'of_no2':'of_no')}</button>`;
    const tx=o.st==='off'?t('of_offt'):o.me==='n'?t('of_men'):o.opr==='n'?t('of_opn',pname(o.op)):o.me==='y'?t(o.opr==='y'?'of_both':'of_mey'):ask?'':t('of_latet');
    return `<div class="card${ask?' ofq':''}" data-of="${o.id}"><h2>${t('of_t')}</h2><div class="row"><div class="sp" ${pAct(o.op)}><b>${esc(pname(o.op))}</b>${ctagH(o.op)}<div class="mu">${ofWho(o.op)}</div></div><span class="pl">${fmtN(o.f)}</span></div>
${ask?`<p style="margin:10px 0 0">${t('of_q',GRP_T)}</p><p class="mu" style="margin:6px 0 0">${t('of_free',WD_PEN,WD_BON)}</p><div class="f"><button class="p" data-act="of_ans" data-id="${o.id}" data-v="y">${t('of_yes')}</button>${nb}</div>`:`<p class="mu" style="margin:10px 0 0"><b>${esc(tx)}</b></p>${o.st==='sent'&&o.me==='y'&&!o.opr&&Date.now()<ofEnd(o.d)?`<div class="f">${nb}</div>`:''}`}</div>`}).join('')}
Object.assign(A,{
  dp_fmt:b=>{const P=dpDoc(),i=+b.dataset.i;if(!P||!P.p[i])return 0;dpSave(Object.assign({},P,{p:P.p.map((x,j)=>j===i?Object.assign({},x,{f:b.dataset.v==='nogi'?'nogi':'gi'}):x)}));return 0},
  dp_other:b=>{const P=dpDoc(),i=+b.dataset.i;if(!P||!P.p[i]||DPB)return 0;const cu=P.p[i],s=dpState(cu).k;if(s==='wait'||s==='ok'||s==='done')return 0;const Q=Object.assign({},P,{sk:(P.sk||[]).concat(pk(cu.a,cu.b))});
    const busy=[].concat(...P.p.filter((x,j)=>j!==i&&!['no','off','wd'].includes(dpState(x).k)).map(x=>[x.a,x.b]),...PICK.agreed(chList(),today()).map(c=>[c.from,c.to])),r=dpPick(Q,1,busy);
    if(!r.length){toast(t('dp_nomore'));return 0}Q.p=P.p.map((x,j)=>j===i?r[0]:x);DPB=true;dpSave(Q).then(()=>{DPB=false});return 0},
  dp_add:()=>{const P=dpDoc();if(!P||DPB)return 0;const r=dpPick(P,1,[].concat(...P.p.map(x=>[x.a,x.b]),...PICK.agreed(chList(),today()).map(c=>[c.from,c.to])));if(!r.length){toast(t('dp_nomore'));return 0}
    DPB=true;dpSave(Object.assign({},P,{p:P.p.concat(r)})).then(()=>{DPB=false});return 0},
  dp_send:b=>{const P=dpDoc(),p=P&&P.p[+b.dataset.i];if(!p||dpState(p).k!=='draft'||Date.now()>=ofEnd())return 0;
    if(sfLoad(today(),'')>=SF_MAX){toast(t('dp_full'));return 0}
    const bad=[p.a,p.b].find(id=>!fgt(id)||(id!==COACH&&!fgt(id).uid));if(bad){toast(t('dp_noacc',pname(bad)));return 0}
    BK.batch([['set','offers/'+ofId(p),{d:today(),a:p.a,b:p.b,f:p.f,ra:p.a===COACH?'y':'',rb:p.b===COACH?'y':'',st:'sent',at:Date.now(),till:ofEnd()}]]).then(()=>toast(t('dp_sent')),e=>{console.error(e);toast(t('sync_err'))});return 0},
  dp_cancel:b=>{const id=b.dataset.id,o=ofList().find(x=>x.id===id);if(!o||!ofLive(o))return 0;if(OFASK!==id){OFASK=id;return}OFASK='';BK.update('offers/'+id,{st:'off',at:Date.now()}).catch(e=>{console.error(e);toast(t('sync_err'))});return 0},
  of_ans:b=>{const id=b.dataset.id,v=b.dataset.v,o=ofMine().find(x=>x.id===id);if(!o||o.st!=='sent'||!['y','n'].includes(v))return 0;if(Date.now()>=ofEnd(o.d)){toast(t('of_latet'));return 0}
    if(v==='n'&&OFASK!==id){OFASK=id;return}OFASK='';BK.update('offers/'+id,{[o.a===MYPID?'ra':'rb']:v,at:Date.now()}).then(()=>toast(t('of_saved')),e=>{console.error(e);toast(t('of_err'))});render();return 0}
});
/* ---------- суперсхватки тренера: вызовы ученикам ---------- */
/* кнопка «Вызвать» / «Реванш» рядом со спортсменом: в рейтинге и на его странице, для ученика и тренера */
function callBtn(f){const me=MEF();if(!me||f.id===me||(ROLE==='student'&&isInd(meS())))return '';if(openCh(me,f.id))return `<span class="tagm w">${t('has_open')}</span>`;
  if(rmOf(me,f.id))return `<button class="p cb" data-act="c_new" data-id="${f.id}" data-rm="1">${t('rm_b')}</button>`;
  return sfResting(me)?'':`<button class="g cb" data-act="c_new" data-id="${f.id}">${t('call_b')}</button>`}
/* тренер: удалить историю своих поединков. Два варианта, каждый с подтверждением */
let CHD='';
function chdBox(){const n=recOf(COACH).n,f=FG().res.filter(r=>r.a===COACH||r.b===COACH).length+wdList().filter(c=>c.from===COACH||c.to===COACH).length;
  if(!CHD)return (n?`<button class="delacc" data-act="chd" data-v="ask">${t('chd_b')}</button>`:'')+(cCut()&&f?`<button class="lnk2" style="display:block;margin-top:12px" data-act="chd_undo">${t('chd_undo')}</button>`:'');
  const w=x=>`<p class="pill r" style="white-space:normal;display:block;margin:12px 0 8px">${x}</p>`,no=`<button class="g" data-act="chd" data-v="">${t('cs_cancel')}</button>`;
  if(CHD==='ask')return `<div class="wdf chd"><p style="margin:14px 0 8px"><b>${t('chd_q')}</b></p>
<button class="opt" data-act="chd" data-v="me"><b>${t('chd_me')}</b><span>${t('chd_me_n')}</span></button>
<button class="opt" data-act="chd" data-v="all"><b>${t('chd_all')}</b><span>${t('chd_all_n')}</span></button><div class="f">${no}</div></div>`;
  if(CHD==='me')return `<div class="wdf chd">${w(t('chd_me_w'))}<div class="f"><button class="bad" data-act="chd_go" data-v="me">${t('chd_me_go')}</button>${no}</div></div>`;
  if(CHD==='all')return `<div class="wdf chd">${w(t('chd_all_w',f))}<div class="f"><button class="bad" data-act="chd" data-v="all2">${t('chd_next')}</button>${no}</div></div>`;
  return `<div class="wdf chd">${w(t('chd_all_w2'))}<div class="f"><button class="bad" data-act="chd_go" data-v="all">${t('chd_all_go')}</button>${no}</div></div>`}
function coachCallRow(s){if(ROLE!=='coach'||isInd(s))return '';const me=COACH;
  if(openCh(me,s.id))return `<p class="mu" style="margin:10px 0 0">${t('has_open')}</p>`;
  if(rmOf(me,s.id))return `<div class="f" style="margin-top:10px"><button class="p" data-act="c_new" data-id="${s.id}" data-rm="1">${t('rm_b')}</button></div>`;
  if(sfResting(me))return `<p class="mu" style="margin:10px 0 0">${esc(t('cd_rest',fdTxt(sfFree(me))))}</p>`;
  return `<div class="f" style="margin-top:10px"><button class="g" data-act="c_new" data-id="${s.id}">${t('cd_call')}</button></div>`}
function coachDuelCard(){
  const me=COACH,L=chList(),inc=L.filter(c=>c.to===me&&c.st==='sent'),mine=L.filter(c=>c.from===me&&c.st==='sent'),agr=L.filter(c=>['accepted','approved'].includes(c.st)&&(c.from===me||c.to===me)).sort((a,b)=>(a.fd||'').localeCompare(b.fd||''));
  const sub=x=>`<div class="mu" style="margin:12px 0 2px"><b>${x}</b></div>`;
  if(!inc.length&&!mine.length&&!agr.length)return restCard();
  return `${restCard()}<div class="card"><h2>${t('cd_t')}</h2>
${inc.length?sub(t('in_calls_c'))+inc.map(c=>`<div class="li"><div class="sp" ${pAct(c.from)}><b>${esc(pname(c.from))}</b>${chTag(c)}<div class="mu">${esc(chMeta(c,accDate(c)))}</div></div><button class="p" data-act="ch_set" data-id="${c.id}" data-v="approved">${t('accept')}</button><button class="g" data-act="ch_set" data-id="${c.id}" data-v="declined">${t('decline')}</button></div>`).join(''):''}
${mine.length?sub(t('my_calls'))+mine.map(c=>`<div class="li"><div class="sp" ${pAct(c.to)}><b>${esc(pname(c.to))}</b>${chTag(c)}<div class="mu">${t('st_sent')}${chMeta(c)?' · '+esc(chMeta(c)):''}</div></div><button class="g" data-act="c_cancel" data-id="${c.id}">${t('cancel_call')}</button></div>`).join(''):''}
${agr.length?sub(t('ag_t'))+agr.map(c=>{const op=c.from===me?c.to:c.from;return `<div class="li"><div class="sp" ${pAct(op)}><b>${esc(pname(op))}</b>${chTag(c)}${c.fd===today()?` <span class="pill g">${t('today_l')}</span>`:''}<div class="mu">${t(c.st==='approved'?'ag_ok':'ag_acc')}${chMeta(c)?' · '+esc(chMeta(c)):''}</div></div><button class="g" data-act="ch_set" data-id="${c.id}" data-v="rejected">${t('ch_cancel')}</button></div>`}).join(''):''}</div>`}
/* ---------- общий чат «FIRTINA GYM BJJ»: все участники переписываются между собой; лично — только с тренером ---------- */
const G_ID='__grp',G_NAME='FIRTINA GYM BJJ';let SCHAT='',gDelAsk='';
const gList=()=>Object.entries(DOCS.gmsg||{}).map(([id,m])=>Object.assign({id},m)).filter(m=>m&&m.tx).sort((a,b)=>a.at-b.at).slice(-300);
const gReadKey=()=>'eskgr_'+(ME?ME.uid:'');
const gUnread=()=>{if(!READY||!ME)return 0;const r=+lsGet(gReadKey())||0,me=MEF();return gList().filter(m=>m.at>r&&m.pid!==me).length};
function markGRead(){if(document.hidden)return;const L=gList();if(!L.length)return;const mx=L[L.length-1].at||0;if(mx>(+lsGet(gReadKey())||0))lsSet(gReadKey(),String(mx))}
const gMembers=()=>S.st.filter(s=>s.uid).length+1;
const gAv=n=>`<img class="gav" src="icon.png" alt="" width="${n}" height="${n}" style="width:${n}px;height:${n}px">`;
const shortTm=at=>{if(!at)return '';const d=new Date(at),n=new Date();return d.toDateString()===n.toDateString()?d.toLocaleTimeString(loc(),{hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString(loc(),{day:'numeric',month:'short'})};
const gLast=()=>{const L=gList(),m=L[L.length-1];if(!m)return '';return (m.pid===MEF()?t('you'):pname(m.pid))+': '+String(m.tx).slice(0,60)};
const gRow=()=>{const L=gList(),m=L[L.length-1],u=gUnread();return `<div class="si" data-act="chat_open" data-id="${G_ID}">${gAv(36)}<div class="sp"><b>${G_NAME}</b><div class="mu">${esc(gLast()||t('g_empty_s'))}</div></div>${u?`<span class="pill r">${t('new_msgs',u)}</span>`:''}</div>`};
function vGChat(){const L=gList(),me=MEF(),coach=ROLE==='coach';
  return `<div class="row"><button class="g" data-act="chat_back">${t('back')}</button><div class="row sp" style="gap:10px;margin-left:8px">${gAv(36)}<div class="sp"><b>${G_NAME}</b><div class="mu">${t('g_members',gMembers())}</div></div></div></div>
<p class="mu" style="margin:8px 0 6px">${t('g_note')}</p>
<div class="card chat" id="chatbox" data-n="${L.length}">${L.length?L.map(m=>{const mine=m.pid===me;return `<div class="msg ${mine?'me':''}"><div class="bb">${mine?'':`<div class="gn" ${pAct(m.pid)}>${esc(pname(m.pid))}${ctagH(m.pid)}</div>`}${esc(m.tx)}</div><div class="tm">${bcTime(m.at)}${coach?` <button class="gdel" data-act="gdel" data-id="${m.id}">${gDelAsk===m.id?t('g_del2'):t('g_del')}</button>`:''}</div></div>`}).join(''):`<p class="mu" style="margin:0">${t('g_empty')}</p>`}</div>
<div class="chatin"><textarea id="gmsg" rows="2" maxlength="2000" placeholder="${esc(t('msg_ph'))}"></textarea><button class="p" data-act="gsend">${t('send')}</button></div>`}
/* список чатов ученика: общий чат клуба и личный чат с тренером */
function vChats(){const gu=gUnread(),cu=chatCountS();
  const cm=Object.values(DOCS.msgs||{}).filter(m=>m.pid===MYPID).concat(bcList()).sort((a,b)=>a.at-b.at),cl=cm[cm.length-1],L=gList(),gl=L[L.length-1];
  const cLast=cl?String(cl.tx&&typeof cl.tx==='object'?bcText(cl):cl.tx).slice(0,60):t('chat_note');
  const row=(act,avh,name,tag,last,at,n)=>`<div class="si chr" data-act="${act}">${avh}<div class="sp"><div class="row"><b class="sp">${name}${tag}</b><span class="mu" style="font-size:12px">${shortTm(at)}</span></div><div class="row"><div class="mu sp">${last}</div>${n?`<span class="ucnt">${n>99?'99+':n}</span>`:''}</div></div></div>`;
  return `<h1>${t('tab_chat')}</h1><div class="card">${row('schat_g',gAv(48),G_NAME,'',esc(gLast()||t('g_empty_s')),gl&&gl.at,gu)}${row('schat_c',av(coachF(),48),esc(coachF().name||''),ctagH(COACH),esc(cLast),cl&&cl.at,cu)}</div>
<p class="mu" style="margin:6px 2px 0">${t('g_rule')}</p>`}
/* ---------- рекомендации для вызова: 5 самых близких по весу, возрасту и поясу ----------
   Считает приложение тренера (возраст учеников видит только тренер), ученики получают только готовый список. */
const recDist=(a,o)=>{const bi=b=>{const i=BELTS.indexOf(b);return i<0?null:i};let s=0;
  const wa=+a.w,wo=+o.w;s+=(wa>0&&wo>0)?Math.abs(wa-wo)/5:1.5;const aa=+a.age,ao=+o.age;s+=(aa>0&&ao>0)?Math.abs(aa-ao)/5:1.5;
  const ba=bi(a.belt),bo=bi(o.belt);s+=(ba!==null&&bo!==null)?Math.abs(ba-bo):1;return s};
function recCalc(){const L=fighters(),out={};L.forEach(a=>{if(a.coach)return;out[a.id]=L.filter(o=>o.id!==a.id).map(o=>[o.id,recDist(a,o)]).sort((x,y)=>x[1]-y[1]||String(x[0]).localeCompare(String(y[0]))).slice(0,5).map(x=>x[0])});return out}
let recT=0;function updRec(){if(ROLE!=='coach'||!READY)return;clearTimeout(recT);recT=setTimeout(()=>{if(ROLE!=='coach'||!READY)return;const r=recCalc(),F=FG();if(JSON.stringify(r)!==JSON.stringify(F.rec||{})){F.rec=r;sync()}},800)}
const recFor=me=>{const r=(FG().rec||{})[me];const ok=id=>id!==me&&fgt(id)&&!isInd(fgt(id));if(r&&r.length)return r.filter(ok).slice(0,5);
  const m=fgt(me);if(!m)return [];return fighters().filter(o=>ok(o.id)).map(o=>[o.id,recDist({w:m.w,belt:m.belt},{w:o.w,belt:o.belt})]).sort((x,y)=>x[1]-y[1]).slice(0,5).map(x=>x[0])};
/* ---------- страница для гостей (team/): тренер решает, кого показывать; рекорды, посещаемость, вес и оплаты туда не попадают ---------- */
const SHOW_URL='https://coach-vaagapov.github.io/eskbjj/team/';let showT=0,showB=false,gpOpen=false;
const pubC=()=>Object.assign({on:{},ph:false},DOCS.pubc||{});
/* ученик показан, если тренер сам так выбрал; без выбора показаны все, кроме тех, кому точно меньше 18 */
const pubOn=s=>{const v=pubC().on[s.id];return v===undefined?!(+s.age>0&&+s.age<18):!!v};
const achP=o=>(o.ach||[]).map(x=>({t:String(x.t||''),p:String(x.p||'0'),y:String(x.y||'')}));
const showMain=()=>{const c=CO();return JSON.stringify({coach:{n:c.name,b:c.belt,a:achP(c)},list:S.st.filter(pubOn).map(s=>({id:s.id,n:s.name,b:s.belt,a:achP(s)})).sort((a,b)=>b.a.length-a.a.length||a.n.localeCompare(b.n,'ru'))})};
const thumb=d=>loadImg(d).then(i=>{if(!i)return '';const c=document.createElement('canvas');c.width=c.height=240;c.getContext('2d').drawImage(i,0,0,240,240);return c.toDataURL('image/jpeg',.82)});
function updShow(){if(ROLE!=='coach'||!READY)return;clearTimeout(showT);showT=setTimeout(async()=>{
  if(ROLE!=='coach'||!READY||showB||!RDY.show||!RDY.pubc)return;showB=true;
  try{const H=DOCS.show||{},ops=[],m=showMain(),want={};if(!H.main||H.main.v!==m)ops.push(['set','show/main',{v:m}]);
    if(PH[COACH])want[COACH]=PH[COACH];if(pubC().ph)S.st.filter(pubOn).forEach(s=>{if(s.ph&&PH[s.id])want[s.id]=PH[s.id]});
    for(const id in want){const h=H['ph_'+id];if(h&&h.t===want[id].t)continue;const d=await thumb(want[id].d);if(d)ops.push(['set','show/ph_'+id,{d,t:want[id].t}])}
    Object.keys(H).forEach(k=>{if(k.startsWith('ph_')&&!want[k.slice(3)])ops.push(['del','show/'+k])});
    if(ops.length&&ROLE==='coach')await BK.batch(ops)}catch(e){console.error('show',e)}finally{showB=false}},900)}
function guestCard(){const P=pubC(),L=S.st.slice().sort(cmpN),n=L.filter(pubOn).length,sw=(on,act,id,lbl)=>`<label class="row swrow"><span class="sp">${lbl}</span><span class="sw"><input type="checkbox" role="switch" data-act="${act}" data-id="${id}" ${on?'checked':''} aria-label="${esc(lbl)}"><span class="sl"></span></span></label>`;
  return `<div class="card"><h2>${t('gp_t')}</h2><div class="mu">${t('gp_n')}</div><div class="mu" style="margin-top:8px;overflow-wrap:anywhere;color:var(--tx)"><b>${SHOW_URL.replace('https://','')}</b></div>
<div class="f"><button class="p" data-act="gp_copy">${t('gp_copy')}</button><a class="g" style="text-decoration:none" href="${SHOW_URL}" target="_blank" rel="noopener">${t('gp_open')}</a></div>
${sw(P.ph,'gp_ph','',t('gp_ph'))}<div class="mu">${t('gp_ph_n')}</div>
<button class="lnk" data-act="gp_list">${gpOpen?t('collapse'):t('gp_who',n,L.length)}</button>${gpOpen?`<div class="mu">${t('gp_18')}</div>${L.map(s=>sw(pubOn(s),'gp_on',esc(s.id),esc(s.name))).join('')}`:''}</div>`}
function vPeer(){const s=fgt(PEER);if(!s){PEER='';return vRank()}const pub=s.id===MYPID||hpOf(s.id);
  return `<div class="row" style="margin-bottom:10px"><button class="g" data-act="peer_back">${t('pv_back')}</button></div>
<div class="card"><div class="row" style="gap:14px">${av(s,84)}<div class="sp"><div class="big">${esc(s.name)}${vt(s)}${ctagH(s.id)}</div><div class="mu">${t('beltOf',beltN(s.belt))}${s.w?' · '+s.w+' '+t('kg'):''}</div><div class="mu">${rtxt(s)}</div>${recBig(s)}</div></div>${s.id===MYPID?'':(x=>x?`<div class="f" style="margin-top:14px">${x}</div>`:'')(callBtn(s))}</div>
${pub?bCard(s):`<div class="card"><h2>${t('fights')}</h2><div class="big" style="margin:10px 0 4px">${t('hp_hidden')}</div><p class="mu" style="margin:0">${t('hp_hidden2')}</p></div>`}`}
/* вызовы ученика над рейтингом: меня вызвали, договорились, жду ответа. Пустых карточек нет */
function duelTop(){
  if(isInd(meS()))return '';
  const L=chList(),inc=L.filter(c=>c.to===MYPID&&c.st==='sent'),mine=L.filter(c=>c.from===MYPID&&c.st==='sent'),agr=L.filter(c=>['accepted','approved'].includes(c.st)&&(c.from===MYPID||c.to===MYPID)).sort((a,b)=>(a.fd||'').localeCompare(b.fd||''));
  const who=id=>esc(pname(id));
  return `${restCard()}
${inc.length?`<div class="card"><h2>${t('in_calls')}</h2>${inc.map(c=>`<div class="li"><div class="sp" ${pAct(c.from)}><b>${who(c.from)}</b>${ctagH(c.from)}${chTag(c)}<div class="mu">${esc(chMeta(c,accDate(c)))||fmt(c.d||today())}</div></div><button class="p" data-act="c_resp" data-id="${c.id}" data-v="accepted">${t('accept')}</button><button class="g" data-act="c_resp" data-id="${c.id}" data-v="declined">${t('decline')}</button></div>`).join('')}</div>`:''}
${agr.length?`<div class="card"><h2>${t('ag_t')}</h2>${agr.map(c=>`<div class="li itm"><div class="row"><div class="sp"><b><span ${pAct(c.from)}>${who(c.from)}${ctagH(c.from)}</span> — <span ${pAct(c.to)}>${who(c.to)}${ctagH(c.to)}</span></b>${chTag(c)}<div class="mu">${t(c.st==='approved'?'ag_ok':'ag_acc')}${chMeta(c)?' · '+esc(chMeta(c)):''}</div></div>${wdOpen===c.id?'':`<button class="g" data-act="wd_open" data-id="${c.id}">${t('wd_b')}</button>`}</div>
${wdOpen===c.id?`<div class="wdf"><p class="pill r" style="white-space:normal;display:block;margin:8px 0">${t('wd_warn',c.st==='accepted'?WD_PEN_ACC:WD_PEN,WD_BON)}</p><textarea id="wd_r" rows="2" maxlength="300" placeholder="${esc(t('wd_ph'))}"></textarea><div class="f"><button class="bad" data-act="c_wd" data-id="${c.id}">${t('wd_go')}</button><button class="g" data-act="wd_open" data-id="">${t('wd_back')}</button></div></div>`:''}</div>`).join('')}</div>`:''}
${mine.length?`<div class="card"><h2>${t('my_calls')}</h2>${mine.map(c=>`<div class="li"><div class="sp" ${pAct(c.to)}><b>${who(c.to)}</b>${ctagH(c.to)}${chTag(c)}<div class="mu">${t('st_'+c.st)}${chMeta(c)?' · '+esc(chMeta(c)):''}</div></div><button class="g" data-act="c_cancel" data-id="${c.id}">${t('cancel_call')}</button></div>`).join('')}</div>`:''}`}
function sEvents(){
  const ev=[],s=meS();
  chList().forEach(c=>{const at=c.at||0;
    if(c.to===MYPID&&c.st==='sent')ev.push({txt:t('ev_c_in',pname(c.from))+(c.rm?' · '+t('rm_l'):'')+(chMeta(c,accDate(c))?' · '+chMeta(c,accDate(c)):''),at,act:c.id});
    else if(c.from===MYPID&&c.st==='accepted')ev.push({txt:t('ev_c_out_accepted',pname(c.to)),at});
    else if(c.from===MYPID&&c.st==='declined')ev.push({txt:t('ev_c_out_declined',pname(c.to)),at});
    else if(c.to===MYPID&&c.st==='cancelled')ev.push({txt:t('ev_c_cancelled',pname(c.from)),at});
    else if(c.st==='withdrawn'&&(c.from===MYPID||c.to===MYPID)){const op=c.from===MYPID?c.to:c.from;ev.push({txt:c.by===MYPID?t('ev_wd_me',pname(op),wdPen(c)):(c.why?t('ev_wd_op',pname(c.by),c.why,WD_BON):t('ev_wd_op0',pname(c.by),WD_BON)),at})}
    else if((c.from===MYPID||c.to===MYPID)&&(c.st==='approved'||c.st==='rejected'||c.st==='done'))ev.push({txt:t(c.st==='rejected'?'ev_rejected':'ev_approved',pname(c.from===MYPID?c.to:c.from))+(c.st==='approved'&&chMeta(c)?' · '+chMeta(c):''),at})});
  if(s)s.att.forEach(a=>{if(a.by==='student'&&(a.st==='ok'||a.st==='rejected'))ev.push({txt:t(a.st==='ok'?'ev_att_ok':'ev_att_rejected',fmt(a.d)),at:a.ct||a.at||0})});
  const rq=DOCS.req;if(rq&&(rq.st==='ok'||rq.st==='rejected'))ev.push({txt:t(rq.st==='ok'?'ev_req_ok':'ev_req_rej'),at:rq.at||0});
  if(s&&pollOpen(s)&&!myPlan())ev.push({txt:t('poll_ev'),at:pollStart(),poll:1});
  const PD=s&&payDue(s);if(PD)ev.push({txt:payDueTxt(PD),at:Date.now()+1,due:1,pst:payReqState(s)});
  const prq=DOCS.payreq;if(prq&&prq.st==='ok')ev.push({txt:t('pd_ev_ok'),at:prq.at||0});
  return ev.sort((a,b)=>b.at-a.at).slice(0,40)}
const seenKey=()=>'eskseen_'+(ME?ME.uid:'');
const getSeen=()=>{try{return +localStorage.getItem(seenKey())||0}catch(e){return 0}};
function vInboxS(){
  const ev=sEvents(),seen=getSeen();
  setTimeout(()=>{try{localStorage.setItem(seenKey(),String(Date.now()))}catch(e){}},1500);
  return `<h1>${t('events_t')}</h1>${offerCard()}${window.ESKRules?window.ESKRules.card():''}${attNow(meS())}${liveCard(meS())}<div class="card">${ev.length?ev.map(e=>`<div class="li itm${e.due?' due':''}"><div>${e.at>seen||e.due?'<b>':''}${esc(e.txt)}${e.at>seen||e.due?'</b>':''}<div class="mu">${e.at?new Date(e.at).toLocaleString(loc(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):''}</div></div>${e.act?`<div class="f"><button class="p" data-act="c_resp" data-id="${e.act}" data-v="accepted">${t('accept')}</button><button class="g" data-act="c_resp" data-id="${e.act}" data-v="declined">${t('decline')}</button></div>`:''}${e.due?(e.pst==='sent'?`<p class="pill o" style="white-space:normal;display:block;margin:8px 0 0">${t('pd_pend')}</p>`:`<div class="f"><button class="bad" data-act="pay_claim">${t('pd_btn')}</button></div>`):''}${e.poll?`<div class="f">${[['gi','Gi'],['nogi','No-Gi'],['no',t('poll_no')]].map(x=>`<button class="g" data-act="poll" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>`:''}</div>`).join(''):`<p class="mu" style="margin:0">${t('events_empty')}</p>`}</div>`}

/* ---------- анкеты с гостевой страницы ---------- */
/* номер в вид для wa.me: 05xx и 5xx — Турция, 8 9xx — Россия */
const waNum=x=>{let d=String(x||'').replace(/\D/g,'').replace(/^00/,'');if(/^05\d{9}$/.test(d))d='9'+d;else if(/^5\d{9}$/.test(d))d='90'+d;else if(/^8\d{10}$/.test(d))d='7'+d.slice(1);return d};
const waUrl=(x,m)=>'https://wa.me/'+waNum(x)+(m?'?text='+encodeURIComponent(m):'');
let leadDel='';const leadPh=l=>/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(l.ph||'')?l.ph:'';
const leadCard=L=>L.length?`<div class="card" id="leads"><h2>${t('ld_t')}</h2>${L.map(l=>{const nm=((l.first||'')+' '+(l.last||'')).trim(),id=esc(l.id),p=leadPh(l),ini=nm.split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();
  return `<div class="li itm"><div class="row"><span class="av" style="width:64px;height:64px;font-size:22px">${p?`<img src="${p}" alt="" style="width:100%;height:100%;object-fit:cover">`:esc(ini)}</span><div class="sp"><b>${esc(nm)}</b><div class="mu">${esc(t('join_line',l.w,l.age,beltN(l.belt)+(l.belt==='Белый'?' ('+t('ld_nov')+')':''),t(l.prog==='ind'?'prog_ind_s':'prog_grp_s')))}</div><div class="mu">${esc(l.tel)} · ${new Date(l.at||0).toLocaleString(loc(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</div></div></div>
<div class="f">${l.prog==='ind'?'':`<select id="lg_${id}" style="flex:1 1 100%"><option value="">${t('join_g')}</option>${gOpts('')}</select>`}<button class="p" data-act="ld_ok" data-id="${id}">${t('join_add')}</button><a class="g" style="text-decoration:none" target="_blank" rel="noopener" href="${esc(waUrl(l.tel,(D[l.lg]||D.ru).ld_msg(l.first||'',CO().name)))}">WhatsApp</a>${leadDel===l.id?`<button class="bad" data-act="ld_no" data-id="${id}">${t('ld_del2')}</button>`:`<button class="g" data-act="ld_no" data-id="${id}">${t('reject')}</button>`}</div></div>`}).join('')}</div>`:'';

/* ---------- входящие тренера ---------- */
function coachInbox(){
  const marks=Object.entries(DOCS.pend||{}).map(([id,a])=>Object.assign({id},a)).sort((a,b)=>(a.at||0)-(b.at||0));
  const links=Object.entries(DOCS.users||{}).filter(([,u])=>u.st==='pending').map(([uid,u])=>Object.assign({uid},u));
  const ch=chList().filter(c=>c.st==='accepted'||(c.to===COACH&&c.st==='sent'));
  const un=chatThreads().filter(x=>x.unread).length+(gUnread()>0?1:0);
  const reqs=Object.entries(DOCS.reqs||{}).filter(([,r])=>r&&r.st==='sent').map(([pid,r])=>Object.assign({},r,{pid}));
  const joins=Object.entries(DOCS.users||{}).filter(([,u])=>u&&u.st==='join').map(([id,u])=>Object.assign({},u,{uid:id})).sort((a,b)=>(a.at||0)-(b.at||0));
  /* вызовы между учениками, которые ещё ждут ответа соперника: тренер видит их сразу */
  const waitc=chList().filter(c=>c.st==='sent'&&c.to!==COACH&&c.from!==COACH).sort((a,b)=>(b.at||0)-(a.at||0)),seenW=+lsGet(seenWKey())||0,newW=waitc.filter(c=>(c.at||0)>seenW).length;
  const wds=wdList().filter(c=>(c.at||0)>Date.now()-30*864e5).sort((a,b)=>(b.at||0)-(a.at||0)),seenD=+lsGet(seenDKey())||0,newD=wds.filter(c=>(c.at||0)>seenD).length;
  const pays=Object.entries(DOCS.payreq||{}).filter(([,r])=>r&&r.st==='sent').map(([pid,r])=>Object.assign({},r,{pid})).sort((a,b)=>(a.at||0)-(b.at||0));
  const gone=Object.entries(DOCS.gone||{}).map(([uid,g])=>Object.assign({uid},g)).sort((a,b)=>(a.at||0)-(b.at||0));
  const leads=Object.entries(DOCS.leads||{}).map(([id,l])=>Object.assign({},l,{id})).sort((a,b)=>(a.at||0)-(b.at||0));
  return{marks,links,ch,un,reqs,joins,waitc,newW,pays,wds,newD,gone,leads,n:leads.length+marks.length+links.length+ch.length+un+reqs.length+joins.length+newW+pays.length+newD+gone.length}}
const seenDKey=()=>'eskseend_'+(ME?ME.uid:'');
const seenWKey=()=>'eskseenw_'+(ME?ME.uid:'');
const waitRow=c=>`<div class="li itm"><div>${t('wait_line','<b>'+esc(pname(c.from))+'</b>','<b>'+esc(pname(c.to))+'</b>')}${chTag(c)}<div class="mu">${esc(chMeta(c))}</div><div class="mu">${t('wait_st',esc(pname(c.to)))} · ${c.at?new Date(c.at).toLocaleString(loc(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):fmt(c.d||today())}</div></div><div class="f"><button class="g" data-act="ch_set" data-id="${esc(c.id)}" data-v="rejected">${t('ch_cancel_c')}</button></div></div>`;
function inboxCount(){if(ROLE==='coach')return READY?coachInbox().n:0;if(ROLE==='student'&&READY){const seen=getSeen();return sEvents().filter(e=>e.act||e.poll||e.due||e.at>seen).length+ofMine().filter(ofAsk).length+(markNeed(meS())?1:0)}return 0}
function chatCountS(){if(ROLE!=='student'||!READY)return 0;const r=readAt(MYPID);return Object.values(DOCS.msgs||{}).filter(m=>m.from==='c'&&m.at>r).length+bcList().filter(b=>b.at>r).length}
function vInbox(){
  if(chatPid)return chatPid===BC_ID?vBcast():chatPid===G_ID?vGChat():vChat(chatPid);
  const I=coachInbox(),nm=id=>esc(pname(id)),notes=DOCS.attNote||{},TH=chatThreads();
  if(I.newW||I.newD)setTimeout(()=>{if(page==='inbox'&&!chatPid&&!document.hidden){lsSet(seenWKey(),String(Date.now()));lsSet(seenDKey(),String(Date.now()));render()}},1500);
  const PS=pollSummary();
  return `<h1>${t('inbox_t')}</h1>
${PS}
${I.gone.length?`<div class="card"><h2>${t('gone_t')}</h2>${I.gone.map(g=>`<div class="li"><div class="sp">${esc(t('gone_line',g.name||'—'))}<div class="mu">${g.at?new Date(g.at).toLocaleString(loc(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):''}</div></div><button class="g" data-act="gone_ok" data-id="${esc(g.uid)}">${t('gone_ok')}</button></div>`).join('')}</div>`:''}
${I.n||I.waitc.length||I.wds.length||PS?'':`<div class="card"><p class="mu" style="margin:0">${t('inbox_empty')}</p></div>`}
${leadCard(I.leads)}
${`<div class="card"><h2>${t('in_chats')}</h2>${gRow()}${bcRow()}${TH.map(x=>`<div class="si" data-act="chat_open" data-id="${esc(x.pid)}">${av(fgt(x.pid)||{name:pname(x.pid)},36)}<div class="sp"><b>${esc(pname(x.pid))}</b>${vt(fgt(x.pid))}<div class="mu">${isTyping(x.pid)?`<span class="typl">${t('typing')}</span>`:esc(String(x.last.tx).slice(0,60))}</div></div>${x.unread?`<span class="pill r">${t('new_msgs',x.unread)}</span>`:''}</div>`).join('')}</div>`}
${I.marks.length?`<div class="card"><h2>${t('in_marks')}</h2>${I.marks.map(a=>{const n=notes[a.id];return `<div class="li itm"><div><b>${nm(a.pid)}</b> · ${fmt(a.d)}<div class="mu">${t(a.s?'mark_was':'mark_wasnt')}${a.t?' · '+(a.t==='gi'?'Gi':'No-Gi'):''}${n&&n.r?' · '+esc(n.r):''}</div></div><div class="f"><button class="p" data-act="apr" data-id="${a.id}" data-v="ok">${t('confirm')}</button><button class="g" data-act="apr" data-id="${a.id}" data-v="rejected">${t('reject')}</button></div></div>`}).join('')}</div>`:''}
${I.joins.length?`<div class="card"><h2>${t('in_joins')}</h2>${I.joins.map(u=>`<div class="li itm"><div><b>${esc(((u.first||'')+' '+(u.last||'')).trim())}</b><div class="mu">${esc(t('join_line',u.w,u.age,beltN(u.belt),t(u.prog==='ind'?'prog_ind_s':'prog_grp_s')))}</div><div class="mu">${esc((u.un?'@'+u.un+' · ':'')+(u.email||''))}</div></div>
<div class="f">${u.prog==='ind'?'':`<select id="jg_${esc(u.uid)}" style="flex:1 1 100%"><option value="">${t('join_g')}</option>${gOpts('')}</select>`}<button class="p" data-act="join_ok" data-id="${esc(u.uid)}">${t('join_add')}</button><button class="g" data-act="join_no" data-id="${esc(u.uid)}">${t('reject')}</button></div></div>`).join('')}</div>`:''}
${I.reqs.length?`<div class="card"><h2>${t('in_reqs')}</h2>${I.reqs.map(r=>`<div class="li itm"><div>${esc(t('req_line',pname(r.pid)))}<div class="mu">${t('ind_sched')} · ${t('pkg_price_s')}</div></div><div class="f"><button class="p" data-act="req_ok" data-id="${esc(r.pid)}">${t('req_ok')}</button><button class="g" data-act="req_no" data-id="${esc(r.pid)}">${t('reject')}</button><button class="g" data-act="chat_open" data-id="${esc(r.pid)}">${t('write')}</button></div></div>`).join('')}</div>`:''}
${I.links.length?`<div class="card"><h2>${t('in_links')}</h2>${I.links.map(u=>`<div class="li itm"><div>${esc(t('link_line',(u.first||'')+' '+(u.last||''),u.un||'',u.email||'',pname(u.pid))+t('link_prog',t(u.prog==='ind'?'prog_ind_s':'prog_grp_s')))}</div><div class="f"><button class="p" data-act="lnk_ok" data-id="${u.uid}">${t('confirm')}</button><button class="g" data-act="lnk_no" data-id="${u.uid}">${t('reject')}</button></div></div>`).join('')}</div>`:''}
${I.pays.length?`<div class="card"><h2>${t('in_pays')}</h2>${I.pays.map(r=>{const s=S.st.find(x=>x.id===r.pid);const what=!s?'':isInd(s)?t('pay_what_i',money(PKG_PRICE)):t('pay_what_m',GN(s.g),money(PR[s.g]||0));
  return `<div class="li itm"><div>${esc(t('pay_line',pname(r.pid),what))}<div class="mu">${r.at?new Date(r.at).toLocaleString(loc(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):''}${s&&!isInd(s)&&paidD(s)?' · '+t('until',fmt(addMonth(paidD(s)))):''}</div></div><div class="f"><button class="p" data-act="pay_ok" data-id="${esc(r.pid)}">${t('confirm')}</button><button class="g" data-act="pay_no" data-id="${esc(r.pid)}">${t('reject')}</button></div></div>`}).join('')}</div>`:''}
${I.wds.length?`<div class="card"><h2>${t('in_wd')}</h2>${I.wds.map(c=>{const op=c.from===c.by?c.to:c.from;return `<div class="li itm"><div>${t('wd_line','<b>'+esc(pname(c.by))+'</b>','<b>'+esc(pname(op))+'</b>')}<div class="mu">${esc(c.why?t('wd_why',c.why):t('wd_nowhy'))}</div><div class="mu">${t('wd_pts',wdPen(c),WD_BON)} · ${c.at?new Date(c.at).toLocaleString(loc(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):''}</div></div></div>`}).join('')}</div>`:''}
${I.waitc.length?`<div class="card"><h2>${t('in_wait')}</h2>${I.waitc.map(waitRow).join('')}</div>`:''}
${I.ch.length?`<div class="card"><h2>${t('in_ch')}</h2>${I.ch.map(c=>c.to===COACH&&c.st==='sent'?`<div class="li itm"><div>${esc(t('ch_coach',pname(c.from)))}${chTag(c)}<div class="mu">${esc(chMeta(c,accDate(c)))}</div></div><div class="f"><button class="p" data-act="ch_set" data-id="${c.id}" data-v="approved">${t('accept')}</button><button class="g" data-act="ch_set" data-id="${c.id}" data-v="declined">${t('decline')}</button></div></div>`:`<div class="li itm"><div>${esc(t('ch_acc',pname(c.from),pname(c.to)))}${chTag(c)}<div class="mu">${esc(chMeta(c))}</div></div><div class="f"><button class="p" data-act="ch_set" data-id="${c.id}" data-v="approved">${t('confirm')}</button><button class="g" data-act="ch_set" data-id="${c.id}" data-v="rejected">${t('reject')}</button></div></div>`).join('')}</div>`:''}
`}
function checkNotify(){
  const n=inboxCount();
  lastInbox=n;
  try{document.title=(n?'('+n+') ':'')+'ESKBJJ'}catch(e){}
}
/* карточка аккаунта в профиле ученика (для тренера) */
function accCard(s){const u=s.uid&&(DOCS.users||{})[s.uid];
  return `<div class="card"><h2>${t('acc_t')}</h2>${s.uid?`<div class="row"><div class="sp">${esc(t('acc_linked',(u&&u.un)||s.un||'',u&&u.email||''))}</div><button class="g" data-act="chat_open" data-id="${s.id}">${t('write')}</button><button class="g" data-act="unlink">${t('unlink')}</button></div>`:`<p class="mu" style="margin:0">${t('acc_none')}</p>`}</div>`}
/* подтверждённые вызовы на странице схваток (тренер) */
function chCard(){const L=chList().filter(c=>c.st==='approved').sort((a,b)=>(a.fd||'').localeCompare(b.fd||'')),Wt=chList().filter(c=>c.st==='sent'&&c.to!==COACH&&c.from!==COACH).sort((a,b)=>(b.at||0)-(a.at||0));if(!L.length&&!Wt.length)return '';
  return `<div class="card"><h2>${t('ch_t')}</h2>${Wt.length?`<div class="mu" style="margin:4px 0 2px"><b>${t('in_wait')}</b></div>${Wt.map(waitRow).join('')}`:''}${L.length&&Wt.length?`<div class="mu" style="margin:12px 0 2px"><b>${t('ch_ok_l')}</b></div>`:''}${L.map(c=>`<div class="li"><div class="sp"><b>${esc(pname(c.from))} — ${esc(pname(c.to))}</b>${chTag(c)}${c.fd===today()?` <span class="pill g">${t('today_l')}</span>`:''}<div class="mu">${esc(chMeta(c))||fmt(c.d||today())}</div></div><button class="p" data-act="bout" data-k="${c.from}|${c.to}" data-cf="${c.f||''}">${t('ch_open')}</button><button class="g" data-act="ch_set" data-id="${c.id}" data-v="rejected">${t('ch_cancel')}</button></div>`).join('')}</div>`}

/* ---------- перенос данных ---------- */
async function saveFile(blob,name){try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);return 'ok'}catch(e){return 'fail'}}
/* разовое чтение всей коллекции прямо из базы (не из памяти браузера, там могут быть не все месяцы) */
const readOnce=(col,wh)=>BK.getCol(col,wh||null);
let EXPORTING=false;
/* выгрузка: посещения и причины пропусков берутся из базы за всё время, а не только за загруженные месяцы */
async function exportAll(){
  if(EXPORTING)return;EXPORTING=true;toast(t('export_wait'));
  try{const [AT,AN]=await Promise.all([readOnce('att'),readOnce('attNote')]);
    const out=clean(S),by={};out.st.forEach(s=>{by[s.id]={}});
    Object.entries(AT).forEach(([k,a])=>{if(!a||!a.d||!by[a.pid])return;const n=AN[k];by[a.pid][a.d]={id:k,d:a.d,s:a.s?1:0,t:a.t||'',st:a.st||'ok',by:a.by||'coach',r:n?n.r||'':''}});
    out.st.forEach(s=>{(s.att||[]).forEach(a=>{if(a&&a.d)by[s.id][a.d]=a});s.att=Object.values(by[s.id]).sort((x,y)=>x.d.localeCompare(y.d))});
    const ph={};S.st.forEach(s=>{if(PH[s.id])ph[s.id]=PH[s.id].d});
    const data={app:'eskbjj-journal',v:2,at:new Date().toISOString(),S:out,PH:ph};
    const r=await saveFile(new Blob([JSON.stringify(data)],{type:'application/json'}),'ESKBJJ data '+fmt4(today())+'.json');
    toast(t(r==='ok'?'export_ok':'export_fail'))}catch(e){console.error(e);toast(t(navigator.onLine===false||/unavailable|offline|network/i.test(String(e&&(e.code||e.message)))?'export_net':'export_fail'))}finally{EXPORTING=false}}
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
  smark:b=>{const s=meS();if(!s)return 0;if(!markOpen(s)){toast(t('mark_from',MARK_H+':00'));render();return 0}const td=today(),v=+b.dataset.v,r=val('sm_r'),k=MYPID+'_'+td;
    const ops=[['set','att/'+k,{pid:MYPID,d:td,s:v,t:$('#sm_t')?$('#sm_t').value:'',st:'pending',by:'student',at:Date.now()}]];
    if(r)ops.push(['set','attNote/'+k,{pid:MYPID,d:td,r}]);
    BK.batch(ops).catch(e=>{console.error(e);toast(t('sync_err'))});return 0},
  s_acc:()=>{const f=val('ac_f'),l=val('ac_l'),u=val('ac_u').replace(/^@/,'');if(!f||!l||!u){toast(t('e_fill'));return 0}
    BK.update('users/'+ME.uid,{first:f,last:l,un:u}).then(()=>toast(t('saved')),e=>{console.error(e);toast(t('sync_err'))});return 0},
  c_new:b=>{if(openCh(MEF(),b.dataset.id))return 0;CALL={id:b.dataset.id,f:'',rm:b.dataset.rm==='1',fresh:1}},
  c_fmt:b=>{CALL.f=b.dataset.v==='nogi'?'nogi':'gi'},
  c_back:()=>{CALL={id:'',f:'',rm:false}},
  c_send:b=>{const id=b.dataset.id,ME_=MEF();if(!ME_)return 0;if(!CALL.f){toast(t('fmt_need'));return 0}if(openCh(ME_,id)||!fgt(id))return 0;
    const rm=CALL.rm?rmOf(ME_,id):null;if(!rm&&sfResting(ME_)){toast(t('rest_block'));return 0}
    const doc={from:ME_,to:id,st:'sent',d:today(),at:Date.now(),f:CALL.f,fd:rm?rmDate(rm,ME_,id,''):sfDate(ME_,id,'')};if(rm){doc.rm=true;doc.rof=rm.id}
    BK.batch([['set','challenges/'+uid()+uid(),doc]]).then(()=>{CALL={id:'',f:'',rm:false};toast(t('call_sent'));render()},e=>{console.error(e);toast(t('sync_err'))});return 0},
  c_resp:b=>{const c=chList().find(x=>x.id===b.dataset.id),w={st:b.dataset.v,at:Date.now()};if(c&&b.dataset.v==='accepted'){w.fd=accDate(c);if(c.from===COACH)w.st='approved'}
    BK.update('challenges/'+b.dataset.id,w).then(()=>{if(w.fd)toast(t('acc_date',fdTxt(w.fd)))}).catch(e=>{console.error(e);toast(t('sync_err'))});return 0},
  c_cancel:b=>{BK.update('challenges/'+b.dataset.id,{st:'cancelled',at:Date.now()}).catch(e=>{console.error(e);toast(t('sync_err'))});return 0},
  ch_set:b=>{const c=chList().find(x=>x.id===b.dataset.id),w={st:b.dataset.v,at:Date.now()};
    if(c&&w.st==='approved'&&(c.st==='sent'||!c.fd||c.fd<today()))w.fd=accDate(c);
    BK.update('challenges/'+b.dataset.id,w).catch(e=>{console.error(e);toast(t('sync_err'))});return 0},
  peer:b=>{const id=b.dataset.id;if(!id||id===PEER||!fgt(id))return 0;if(PEER)PSTK.push({id:PEER,y:scrollY});else mem[page]=scrollY;PEER=id;CALL={id:'',f:'',rm:false};go('push')},
  peer_back:()=>{if(PSTK.length){const e=PSTK.pop();PEER=e.id;POPY=e.y}else PEER='';go('pop')},
  gp_list:()=>{gpOpen=!gpOpen},
  gp_copy:()=>{const f=()=>toast(SHOW_URL);try{navigator.clipboard.writeText(SHOW_URL).then(()=>toast(t('gp_copied')),f)}catch(e){f()}return 0},
  gp_ph:()=>{const P=pubC();BK.batch([['set','coach/pub',{on:P.on,ph:!P.ph}]]).catch(e=>{console.error(e);toast(t('sync_err'))});return 0},
  gp_on:b=>{const s=S.st.find(x=>x.id===b.dataset.id);if(!s)return 0;const P=pubC();BK.batch([['set','coach/pub',{on:Object.assign({},P.on,{[s.id]:!pubOn(s)}),ph:!!P.ph}]]).catch(e=>{console.error(e);toast(t('sync_err'))});return 0},
  chd:b=>{CHD=b.dataset.v},
  chd_undo:()=>{BK.batch([['upd','people/'+COACH,{hcut:0}]]).then(()=>toast(t('chd_back')),e=>{console.error(e);toast(t('sync_err'))});return 0},
  chd_go:b=>{const all=b.dataset.v==='all',bad=e=>{console.error(e);toast(t('sync_err'))};CHD='';
    if(!all){BK.batch([['upd','people/'+COACH,{hcut:Date.now()}]]).then(()=>toast(t('chd_ok')),bad);return}
    const F=FG(),mine=r=>r.a===COACH||r.b===COACH,ops=F.res.filter(mine).map(r=>['del','results/'+r.id]).concat(chList().filter(c=>(c.from===COACH||c.to===COACH)&&!['sent','accepted','approved'].includes(c.st)).map(c=>['del','challenges/'+c.id]));
    BK.batch(ops).then(()=>{const G=FG();G.res=G.res.filter(r=>!mine(r));Object.keys(G.sb||{}).forEach(k=>{if(k.split('|').includes(COACH)&&G.sb[k].rid)delete G.sb[k]});save();toast(t('chd_ok'));render()},bad)},
  cphdel:()=>{phRemove(COACH);CO().ph=0;save()},
  copen:b=>{const id=b.dataset.id;if(!id||id===COACH||!S.st.find(x=>x.id===id)||(page==='st'&&cur===id))return 0;CSTK.push({page,cur,y:scrollY});page='st';cur=id;delAsk=null;cm=today().slice(0,7);selD='';go('push')},
  hp_tg:()=>{const own=ROLE==='coach'?COACH:MYPID;if(!own)return 0;const v=!hpOf(own);BK.batch([['upd','people/'+own,{hp:v}]]).then(()=>toast(t(v?'hp_on':ROLE==='coach'?'hp_c_off':'hp_off')),e=>{console.error(e);toast(t('sync_err'))});return 0},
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
let FIRSTV=true;
function render(){
  $('#t1').textContent='ESKBJJ';$('#t2').textContent=t('sub_h');
  const STU=(ROLE==='student'||ROLE==='coach')&&READY&&!AUTHV&&!FIRSTLANG;document.body.dataset.pg=page;
  $('#lang').innerHTML=STU?'':LANGS.map(l=>`<button class="${l[0]===LG?'on':''}" data-act="lang" data-v="${l[0]}" lang="${l[0]}">${l[1]}</button>`).join('');
  const v=$('#view');
  $('#gear').innerHTML=STU?`<button class="gear ${SETS?'on':''}" data-act="sset" aria-label="${esc(t('set_t'))}" title="${esc(t('set_t'))}">${GEAR}</button>`:'';
  if(FIRSTLANG){$('#tabs').innerHTML='';renderBnav([],0,0);v.className='';v.innerHTML=vLang();return}
  if(AUTHV||!READY){FIRSTV=true;$('#tabs').innerHTML='';renderBnav([],0,0);renderSetSheet();v.className='';v.innerHTML=AUTHV?vAuth():`<p class="mu" style="text-align:center;margin-top:40px">${t('loading')}</p>`;$('#st').textContent=ME?t('signed_as',ME.email):'';renderSheet();drawInst();return}
  if(ROLE==='coach')ensureAtt();ensurePlan();ensureOffers();
  const tabs=curTabs();if(!tabs.includes(page))page=ROLE==='student'?(tabs.includes('rank')?'rank':'me'):tabs[0];
  if((ROLE==='student'&&page==='chat'&&SCHAT==='c'&&!SETV&&!PEER&&guideSeen())||(ROLE==='coach'&&page==='inbox'&&chatPid&&chatPid!==G_ID))markChatRead();
  if((ROLE==='student'&&page==='chat'&&SCHAT==='g'&&!SETV&&!PEER)||(ROLE==='coach'&&page==='inbox'&&chatPid===G_ID))markGRead();
  const ic=inboxCount(),cc=chatCountS()+(ROLE==='student'?gUnread():0),st=ROLE==='student';
  $('#tabs').className='tabs'+(tabs.length>4?' t5':'');renderBnav(tabs,ic,cc);
  $('#tabs').innerHTML=(st||ROLE==='coach')?'':tabs.map(k=>{const n=k==='inbox'?ic:k==='chat'?cc:0;return `<button class="tab ${k===page&&!SETV?'on':''}" data-act="pg" data-v="${k}">${t(st&&k==='inbox'?'tab_ev':'tab_'+k)}${n?`<span class="cnt">${n}</span>`:''}</button>`}).join('');
  const html=ROLE==='coach'?(page==='fight'?(bout?vBout():vFight()):page==='coach'?vCoach():page==='inbox'?vInbox():cur?vProf():vList()):(SETV?vSettings():!guideSeen()?vGuide():PEER?vPeer():page==='rank'?vRank():page==='me'?vMe():page==='chat'?(SCHAT==='g'?vGChat():SCHAT==='c'?vChat(MYPID):vChats()):vInboxS());
  const cb0=$('#chatbox'),cbs=cb0?{bottom:cb0.scrollHeight-cb0.scrollTop-cb0.clientHeight<60,top:cb0.scrollTop,n:+cb0.dataset.n||0}:null;
  const keep=(()=>{const a=document.activeElement,q=a&&fieldSel(a);if(!q||!v.contains(a)||!('value' in a))return null;let s0=null,e0=null;try{s0=a.selectionStart;e0=a.selectionEnd}catch(e){}return{q,v:a.value,s:s0,e:e0}})();
  const m=nav;nav='';
  let y=m==='pop'||m==='swpop'?(mem[page]||0):0;if((m==='pop'||m==='swpop')&&POPY!=null)y=POPY;POPY=null;
  let z=null;if(m==='push'){z=tapped();BSTK.push({h:v.innerHTML,y:scrollY,z});hPush()}
  else if(m==='pop'||m==='swpop'){const e=BSTK.pop();z=e&&e.z||null;if(!canBack()){BSTK=[];if(!FROMPOP)hReset()}else if(!FROMPOP)hBack()}
  else if(m==='tr'||m==='tl'){BSTK=[];hReset()}
  if(!m){const fx=!FIRSTV&&tapped()&&FXON()?flipSnap(v):null;TAPR=fx?null:TAPR;v.innerHTML=html;if(fx)flipPlay(v,fx);if(FIRSTV){FIRSTV=false;rise(v.children)}}
  else if(m==='swpop'){document.querySelectorAll('.ghost:not(.swu)').forEach(g=>g.remove());v.className='';v.innerHTML=html;scrollTo(0,y)}
  else if(RM()){v.innerHTML=html;scrollTo(0,y)}
  else if(m==='tr'||m==='tl'){document.querySelectorAll('.ghost').forEach(g=>g.remove());v.innerHTML=html;v.className='';clearTimeout(aT);scrollTo(0,0);rise(v.children,{x:m==='tr'?34:-34,y:0})}
  else slide(v,html,m,y,z);
  if(keep){const el=v.querySelector(keep.q);if(el&&'value' in el){el.value=keep.v;try{el.focus({preventScroll:true});if(keep.s!=null)el.setSelectionRange(keep.s,keep.e)}catch(e){}}}
  const cb=$('#chatbox');if(cb){if(!cbs||cbs.bottom||(+cb.dataset.n||0)>cbs.n)cb.scrollTop=cb.scrollHeight;else cb.scrollTop=cbs.top;markChatRead()}
  $('#st').textContent=ME?t('signed_as',ME.email):'';
  renderSheet();renderCallSheet();renderSetSheet();renderGate();drawInst();
}
export function boot(make){
  $('#logo').src='icon.png';
  try{if(!LG)LG='ru';document.documentElement.lang=LG}catch(e){}
  const fc=CFG.firebase||{};
  if(!fc.apiKey||/PASTE|ВСТАВ/.test(String(fc.apiKey))){AUTHV='nocfg';render();return}
  BK=make(fc);wrapNotify();updCheck();
  BK.onAuth(u=>{ME=u;enterAs(u)});
}
/* результат схватки по вызову закрывает вызов */
const _how=A.how;A.how=b=>{const r=_how(b);markDone();return r};
const _bdraw=A.bdraw;A.bdraw=b=>{const r=_bdraw(b);markDone();return r};
const _bns=A.bns;A.bns=b=>{const r=_bns(b);markDone();return r};
/* тренер: «назад» из профиля, открытого из рейтинга или истории, возвращает туда, откуда пришёл */
const _back=A.back;A.back=b=>{if(CSTK.length){const e=CSTK.pop();page=e.page;cur=e.cur;delAsk=null;POPY=e.y;go('pop');return}return _back(b)};
const _bout=A.bout;A.bout=b=>{const r=_bout(b),f=b.dataset.cf;if(f==='gi'||f==='nogi'){const sb=sbo();if(!sb.rid&&!sb.a.length&&!sb.b.length)sb.f=f}return r};
function markDone(){const rr=curRes(FG().sb[bout]);if(!rr)return;const ids=bout.split('|');
  chList().forEach(c=>{if(c.st==='approved'&&((c.from===ids[0]&&c.to===ids[1])||(c.from===ids[1]&&c.to===ids[0])))BK.update('challenges/'+c.id,{st:'done',at:Date.now(),rid:rr.id}).catch(()=>{})})}

/* ===================== вход, язык, инструкции, чат, настройки ===================== */
const lsGet=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const GEAR='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
/* контакты клуба */
const CONTACTS={ig:'eskbjj',wa:'+79380232005'};
const contactCard=()=>`<div class="card"><h2>${t('ct_t')}</h2><a class="li ct" href="https://instagram.com/${CONTACTS.ig}" target="_blank" rel="noopener"><div class="sp"><b>Instagram</b><div class="mu">@${CONTACTS.ig}</div></div><span class="mu">›</span></a><a class="li ct" href="https://wa.me/${CONTACTS.wa.replace(/\D/g,'')}" target="_blank" rel="noopener"><div class="sp"><b>WhatsApp</b><div class="mu">${CONTACTS.wa}</div></div><span class="mu">›</span></a></div>`;
const startCard=()=>`<div class="auth"><div class="card"><h2>${t('start_t')}</h2><ol class="gd">${t('start_steps').map(x=>`<li>${x}</li>`).join('')}</ol></div>${contactCard()}</div>`;
const vLang=()=>`<div class="auth"><div class="card"><h1>Выберите язык · Choose language · Dil seçin</h1><div class="langbig">${[['ru','Русский'],['en','English'],['tr','Türkçe']].map(x=>`<button class="g" data-act="pick_lang" data-v="${x[0]}" lang="${x[0]}">${x[1]}</button>`).join('')}</div></div></div>`;
const guideSeen=()=>ROLE!=='student'||lsGet('eskguide_'+(ME?ME.uid:''))==='1';
const vGuide=()=>`<h1>${t('guide_t')}</h1><div class="card">${t(isInd(meS())?'guide_ind':'guide').map((g,i)=>`<div class="li"><span class="rk">${i+1}</span><div class="sp"><b>${g[0]}</b><div class="mu">${g[1]}</div></div></div>`).join('')}<div class="f"><button class="p wb" data-act="guide_ok">${t('guide_ok')}</button></div></div>`;
/* подсказка, которая открывается только по «?» */
function qCard(open,act,title,html){return `<div class="card"><div class="row"><h2 class="sp" style="margin:0">${title}</h2><button class="qb ${open?'on':''}" data-act="${act}" aria-label="${esc(title)}" title="${esc(title)}">?</button></div>${open?`<div class="qa">${html}</div>`:''}</div>`}
function hlpCard(key,title,html){const open=lsGet('eskhlp_'+key)!=='0';
  return `<div class="card"><div class="row"><h2 class="sp" style="margin:0">${title}</h2><button class="g sm2" data-act="hlp" data-v="${key}">${open?t('hide'):t('show')}</button></div>${open?`<div style="margin-top:8px">${html}</div>`:''}</div>`}
/* чат */
const readKey=pid=>'eskread_'+(ME?ME.uid:'')+'_'+pid;
/* chat/{pid}: cT/sT — когда тренер/ученик печатал, cDel/sDel — до какого сообщения дошло, cRead/sRead — до какого прочитано */
const chatDoc=pid=>(ROLE==='coach'?(DOCS.chat||{})[pid]:DOCS.chatme)||{};
const ME_K=()=>ROLE==='coach'?'c':'s',OT_K=()=>ROLE==='coach'?'s':'c';
const readAt=pid=>Math.max(+lsGet(readKey(pid))||0,+chatDoc(pid)[ME_K()+'Read']||0);
const PEND=new Set(),SENT_M={};let TYP={},typT=0,lastTypW=0,chatDelAsk='';
function chatW(pid,o){if(!pid||pid===BC_ID||!BK)return;BK.batch([['merge','chat/'+pid,o]]).catch(e=>console.error(e))}
/* приложение получило сообщения — отмечаем «доставлено» */
function chatMarks(){if(!READY||!BK)return;const me=ME_K(),ot=OT_K(),mx={};
  Object.values(DOCS.msgs||{}).forEach(m=>{if(m.from===ot&&m.pid)mx[m.pid]=Math.max(mx[m.pid]||0,m.at||0)});
  if(ROLE==='student'&&MYPID){const bm=bcList().reduce((a,b)=>Math.max(a,b.at||0),0);if(bm)mx[MYPID]=Math.max(mx[MYPID]||0,bm)}
  Object.keys(mx).forEach(pid=>{if(ROLE==='student'&&pid!==MYPID)return;const k='d'+pid;if(mx[pid]>(+chatDoc(pid)[me+'Del']||0)&&mx[pid]>(SENT_M[k]||0)){SENT_M[k]=mx[pid];chatW(pid,{[me+'Del']:mx[pid]})}});
  /* «печатает»: время берём своё, по моменту, когда пришло изменение, чтобы не зависеть от часов на чужом телефоне */
  const pids=ROLE==='coach'?Object.keys(DOCS.chat||{}):(MYPID?[MYPID]:[]),now=Date.now();let next=0;
  pids.forEach(pid=>{const v=+chatDoc(pid)[ot+'T']||0,o=TYP[pid];if(!o||o.v!==v)TYP[pid]={v,at:now};const e=TYP[pid].at+6000;if(v>0&&e>now&&(!next||e<next))next=e});
  clearTimeout(typT);if(next)typT=setTimeout(()=>render(),next-now+50)}
const isTyping=pid=>{const o=TYP[pid];return !!o&&o.v>0&&Date.now()-o.at<6000};
/* значок у своего сообщения: часы, одна галочка, две серые, две синие */
function tickOf(id,m){const cd=chatDoc(m.pid),ot=OT_K();
  if(PEND.has(id))return `<svg class="tk" viewBox="0 0 16 16" role="img" aria-label="${esc(t('tk_wait'))}"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.8V8l2.2 1.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  const rd=m.at<=(+cd[ot+'Read']||0),dl=rd||m.at<=(+cd[ot+'Del']||0),lb=t(rd?'tk_read':dl?'tk_del':'tk_sent');
  return `<svg class="tk${rd?' rd':''}" viewBox="0 0 20 14" role="img" aria-label="${esc(lb)}"><title>${esc(lb)}</title>${dl?'<path d="M1.5 7.2l3.6 3.6L12.6 3.2"/><path d="M8.6 9.8l1 1L18.2 3.2"/>':'<path d="M5 7.2l3.6 3.6L16 3.2"/>'}</svg>`}
function chatThreads(){const by={};Object.values(DOCS.msgs||{}).forEach(m=>{(by[m.pid]=by[m.pid]||[]).push(m)});
  return Object.keys(by).map(pid=>{const L=by[pid].sort((a,b)=>a.at-b.at),r=readAt(pid);return{pid,last:L[L.length-1],unread:L.filter(m=>m.from==='s'&&m.at>r).length}}).sort((a,b)=>b.last.at-a.last.at)}
function markChatRead(){const pid=ROLE==='coach'?chatPid:MYPID;if(!pid||pid===BC_ID||document.hidden)return;const other=OT_K(),me=ME_K();
  let mx=Object.values(DOCS.msgs||{}).filter(m=>m.pid===pid&&m.from===other).reduce((a,m)=>Math.max(a,m.at||0),0);if(ROLE==='student')mx=bcList().reduce((a,b)=>Math.max(a,b.at||0),mx);if(mx>(+lsGet(readKey(pid))||0))lsSet(readKey(pid),String(mx));
  const k='r'+pid;if(mx>(+chatDoc(pid)[me+'Read']||0)&&mx>(SENT_M[k]||0)){SENT_M[k]=mx;const o={[me+'Read']:mx};if(mx>(+chatDoc(pid)[me+'Del']||0))o[me+'Del']=mx;chatW(pid,o)}}
function vChat(pid){
  const coach=ROLE==='coach',M=Object.entries(DOCS.msgs||{}).filter(([,m])=>m.pid===pid).concat(coach?[]:bcList().map(b=>[b.id,Object.assign({bc:1},b)])).sort((a,b)=>a[1].at-b[1].at),mine=m=>coach?m.from==='c':m.from==='s',ty=isTyping(pid);
  return `${coach?`<div class="row"><button class="g" data-act="chat_back">${t('back')}</button><div class="sp" style="margin-left:6px"><b>${esc(t('chat_with',pname(pid)))}</b>${ty?`<div class="typl">${t('typing')}</div>`:''}</div></div>${M.length?`<p style="text-align:right;margin:6px 0 0"><button class="dl" data-act="chat_del">${chatDelAsk===pid?t('chat_del2'):t('chat_del')}</button></p>`:''}`:`<div class="row" style="margin-bottom:8px"><button class="g" data-act="chat_back">${t('back')}</button><h1 class="sp" style="margin:0 0 0 8px;font-size:20px">${t('chat_coach_t')}</h1></div><div class="row" style="gap:10px;margin:0 0 6px" ${pAct(COACH)}>${av(coachF(),36)}<b>${esc(coachF().name)}</b>${ctagH(COACH)}</div><p class="mu" style="margin:0 0 6px">${ty?`<span class="typl">${t('coach_typing')}</span>`:t('chat_note')}</p>`}
<div class="card chat" id="chatbox" data-n="${M.length}">${M.length?M.map(([id,m])=>m.bc?bcBubble(m):`<div class="msg ${mine(m)?'me':''}"><div class="bb">${esc(m.tx)}</div><div class="tm">${m.at?new Date(m.at).toLocaleString(loc(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):''}${mine(m)?tickOf(id,m):''}</div></div>`).join(''):(ty?'':`<p class="mu" style="margin:0">${t(coach?'chat_empty_c':'chat_empty')}</p>`)}${ty?`<div class="msg typ" aria-label="${esc(t('typing'))}"><div class="bb"><span class="dots"><i></i><i></i><i></i></span></div></div>`:''}</div>
<div class="chatin"><textarea id="msg" rows="2" maxlength="2000" placeholder="${esc(t('msg_ph'))}"></textarea><button class="p" data-act="send">${t('send')}</button></div>`}
/* настройки ученика */
function achEdit(o){const a=o.ach||[];
  return `<div class="card"><h2>${t('ach')}</h2>${a.length?a.map(x=>`<div class="li"><span class="pl">${medal(x.p)}</span><div class="sp"><b>${esc(x.t)}</b>${x.y?`<div class="mu">${esc(x.y)}</div>`:''}</div><button class="x" data-act="s_delAch" data-id="${esc(x.id)}">×</button></div>`).join(''):`<p class="mu" style="margin:0">${t('nothing')}</p>`}
<div class="f"><input type="text" id="sa_t" placeholder="${esc(t('tourn_ph'))}"><select id="sa_p">${['1','2','3','0'].map(p=>`<option value="${p}">${medal(p)}</option>`).join('')}</select><input type="text" id="sa_y" placeholder="${esc(t('year'))}" style="max-width:90px"></div>
<div class="f"><button class="p" data-act="s_addAch">${t('add')}</button></div></div>`}
/* настройки ученика сохраняются сами: во время ввода (с паузой) и при выходе из поля */
let SAVEST='',sT=0;const cT={};
/* как найти поле после перерисовки экрана: по id или по data-f / data-cf */
function fieldSel(a){if(!a||!a.getAttribute)return null;if(a.id)return '#'+CSS.escape(a.id);if(a.dataset&&a.dataset.f)return '[data-f="'+a.dataset.f+'"]';if(a.dataset&&a.dataset.cf)return '[data-cf="'+a.dataset.cf+'"]';return null}
function autoSaveS(){if(ROLE!=='student'||!ME||!MYPID)return;const s=meS()||{},u=UDOC||{},U={},P={};
  const f=val('ac_f'),l=val('ac_l'),un=val('ac_u').replace(/^@/,''),wv=val('ac_w'),b=$('#ac_b')?$('#ac_b').value:'';
  if($('#ac_f')&&f&&f!==u.first)U.first=f;if($('#ac_l')&&l&&l!==u.last)U.last=l;if($('#ac_u')&&un&&un!==u.un){U.un=un;P.un=un}
  if($('#ac_w')){const w=wv===''?'':+wv;if((wv===''||(w>=20&&w<=300))&&w!==s.w)P.w=w}
  if(b&&BELTS.includes(b)&&b!==s.belt)P.belt=b;
  const ops=[];if(Object.keys(U).length)ops.push(['upd','users/'+ME.uid,U]);if(Object.keys(P).length)ops.push(['upd','people/'+MYPID,P]);if(!ops.length)return;
  SAVEST=t('saving');const st=$('#savest');if(st)st.textContent=SAVEST;
  BK.batch(ops).then(()=>{SAVEST=t('saved');const e=$('#savest');if(e)e.textContent=SAVEST},bad)}
document.addEventListener('input',e=>{const el=e.target;if(!el)return;
  if(el.id&&['ac_f','ac_l','ac_u','ac_w'].includes(el.id)){clearTimeout(sT);sT=setTimeout(autoSaveS,700);return}
  /* тренер: имя, вес, возраст в профилях и в карточке тренера сохраняются во время ввода */
  if(ROLE==='coach'&&el.tagName==='INPUT'&&(el.dataset.f||el.dataset.cf)){const q=fieldSel(el);clearTimeout(cT[q]);cT[q]=setTimeout(()=>{const cur=$('#view '+q);if(!cur||((cur.dataset.f==='name'||cur.dataset.cf==='name')&&!cur.value.trim()))return;cur.dispatchEvent(new Event('change',{bubbles:true}))},700)}});
document.addEventListener('change',e=>{const el=e.target;if(el&&['ac_f','ac_l','ac_u','ac_w','ac_b'].includes(el.id)){clearTimeout(sT);autoSaveS()}});
function vSettings(){const s=meS()||{},u=UDOC||{};
  return `<div class="row"><button class="g" data-act="set_back">${t('back')}</button><h1 class="sp" style="margin:0 0 0 8px">${t('edit_t')}</h1></div>
<div class="card" style="margin-top:12px"><h2>${t('photo_t')}</h2><div class="row" style="gap:14px"><label class="avw">${av(s,84)}<span class="mu" style="font-size:12px">${s.ph?t('change_ph'):t('add_ph')}</span><input type="file" accept="image/*" id="phs" class="vh"></label>${s.ph?`<button class="lnk2" data-act="s_phdel">${t('del_ph')}</button>`:''}</div></div>
<div class="card"><h2>${t('account_t')}</h2>
<div class="f"><label class="lb">${t('first')}<input id="ac_f" value="${esc(u.first||'')}"></label><label class="lb">${t('last')}<input id="ac_l" value="${esc(u.last||'')}"></label></div>
<label class="lb" style="margin-top:8px">${t('uname')}<input id="ac_u" value="${esc(u.un||'')}" autocapitalize="off"></label>
<div class="mu" style="margin-top:6px">${esc(ME?ME.email:'')}</div><p class="mu" style="margin:6px 0 0">${t('auto_note')}</p></div>
<div class="card"><h2>${t('sport_t')}</h2><div class="f"><label class="lb">${t('weight')}<input type="number" id="ac_w" value="${esc(s.w===undefined?'':s.w)}" step="any" inputmode="decimal"></label><label class="lb">${t('belt_l')}<select id="ac_b">${BELTS.map(x=>`<option value="${x}" ${x===s.belt?'selected':''}>${beltN(x)}</option>`).join('')}</select></label></div>
<p class="mu" style="margin:8px 0 0">${t('auto_note')} <span id="savest">${esc(SAVEST)}</span></p><p class="mu" style="margin:4px 0 0">${t('set_note')}</p></div>
${achEdit(s)}`}
function photoData(file){return new Promise((res,rej)=>{const url=URL.createObjectURL(file),i=new Image();
  i.onload=()=>{try{const w=i.naturalWidth,h=i.naturalHeight,k=Math.min(w,h),N=360,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,N,N);x.drawImage(i,(w-k)/2,h>w?(h-k)*.2:(h-k)/2,k,k,0,0,N,N);res(c.toDataURL('image/jpeg',.84))}catch(e){rej(e)}finally{URL.revokeObjectURL(url)}};
  i.onerror=e=>{URL.revokeObjectURL(url);rej(e)};i.src=url})}
const bad=e=>{console.error(e);toast(t('sync_err'))};
const _pg=A.pg;
Object.assign(A,{
  pick_lang:b=>{const v=b.dataset.v;lsSet('bjjlang',v);if(v!==LG)setLang(v);FIRSTLANG=false},
  guide_ok:()=>{lsSet('eskguide_'+(ME?ME.uid:''),'1');scrollTo(0,0)},
  guide_open:()=>{lsSet('eskguide_'+(ME?ME.uid:''),'');SETV=false;SETS=false;scrollTo(0,0)},
  sset:()=>{if(SETS){SETS=false;return}SETS=true;SSEC='';SETFRESH=1},
  sset_close:()=>{SETS=false},
  ssec:b=>{SSEC=SSEC===b.dataset.v?'':b.dataset.v},
  theme:b=>{if(!THEMES.includes(b.dataset.v))return 0;lsSet('esktheme',b.dataset.v);applyTheme()},
  rkq:()=>{rkQ=!rkQ;if(rkQ)setTimeout(()=>{const e=$('#rkhelp');if(e)e.scrollIntoView({behavior:'smooth',block:'start'})},60)},
  sl_chat:()=>{SETS=false;SETV=false;PEER='';PSTK=[];CALL={id:'',f:'',rm:false};if(page!=='chat'){go('tr');page='chat';SCHAT='c'}else if(SCHAT!=='c'){mem.chat=scrollY;SCHAT='c';go('push')}},
  del_open:()=>{DELOPEN=true;DELB=false;setTimeout(()=>{const x=$('#del_p');if(x)x.focus()},50)},
  del_close:()=>{DELOPEN=false;DELB=false},
  del_go:()=>{if(DELB)return 0;const pw=val('del_p');if(!pw){toast(t('del_need'));return 0}const uid=ME&&ME.uid;if(!uid)return 0;DELB=true;render();
    (async()=>{try{await BK.reauth(pw)}catch(e){DELB=false;const c=String(e&&e.code||'');toast(t(/password|credential|invalid/.test(c)?'del_badpw':'sync_err'));render();return}
      try{const pid=MYPID,u=UDOC||{},nm=((u.first||'')+' '+(u.last||'')).trim()||(pid&&pname(pid))||(ME.email||'');
        const ops=[['set','gone/'+uid,{pid:pid||'',name:nm.slice(0,120),at:Date.now()}]];
        if(pid&&u.st==='ok'&&meS())ops.push(['upd','people/'+pid,{uid:null,un:'',hp:false}]);
        const tk=PUSHTOK;PUSHTOK='';if(tk)ops.push(['del','ptok/'+tk]);ops.push(['del','users/'+uid]);
        await BK.batch(ops);try{await BK.push.drop()}catch(e){}
        await new Promise(r=>setTimeout(r,400));
        try{lsSet('eskguide_'+uid,'');lsSet('eskpushno_'+uid,'')}catch(e){}
        DELOPEN=false;DELB=false;await BK.delUser();setTimeout(()=>toast(t('del_done')),700)}
      catch(e){console.error(e);DELB=false;toast(t('sync_err'));render()}})();return 0},
  gone_ok:b=>{BK.batch([['del','gone/'+b.dataset.id]]).catch(bad);return 0},
  hlp:b=>{const k='eskhlp_'+b.dataset.v;lsSet(k,lsGet(k)==='0'?'1':'0')},
  set_open:()=>{if(SETV)return 0;SETV=true;mem.set=scrollY;go('push')},
  set_back:()=>{SETV=false;go('pop')},
  pg:b=>{CHD='';chatDelAsk='';gDelAsk='';SETS=false;DELOPEN=false;CALL={id:'',f:'',rm:false};const hadPeer=!!PEER,hadChat=ROLE==='student'&&!!SCHAT;PEER='';PSTK=[];CSTK=[];SCHAT='';if(SETV||hadPeer||hadChat){SETV=false;if(b.dataset.v===page){go('pop');return}}
    if(ROLE==='coach'&&b.dataset.v==='inbox'&&page==='inbox'&&chatPid){chatPid='';go('pop');return}
    if(b.dataset.v!=='inbox')chatPid='';return _pg(b)},
  chat_open:b=>{mem[page]=scrollY;chatPid=b.dataset.id;page='inbox';go('push')},
  chat_back:()=>{if(ROLE==='student')SCHAT='';else chatPid='';chatDelAsk='';gDelAsk='';go('pop')},
  schat_g:()=>{mem[page]=scrollY;SCHAT='g';go('push')},
  schat_c:()=>{mem[page]=scrollY;SCHAT='c';go('push')},
  gsend:()=>{const el=$('#gmsg');if(!el||!ME)return 0;const tx=el.value.trim().slice(0,2000);if(!tx)return 0;const me=MEF();if(!me)return 0;
    const id=Date.now().toString(36)+uid();el.value='';
    BK.batch([['set','gmsg/'+id,{pid:me,uid:ME.uid,tx,at:Date.now()}]]).then(()=>render(),e=>{const c=$('#gmsg');if(c&&!c.value)c.value=tx;bad(e)});
    try{el.focus({preventScroll:true})}catch(e){}return 0},
  gdel:b=>{const id=b.dataset.id;if(ROLE!=='coach')return 0;if(gDelAsk!==id){gDelAsk=id;return}gDelAsk='';BK.batch([['del','gmsg/'+id]]).catch(bad);return 0},
  chat_del:()=>{if(ROLE!=='coach'||!chatPid)return 0;const pid=chatPid;if(chatDelAsk!==pid){chatDelAsk=pid;return}
    chatDelAsk='';(async()=>{try{const M=await BK.getCol('msgs',[['pid','==',pid]]);
      const ops=Object.keys(M).map(id=>['del','msgs/'+id]);ops.push(['del','chat/'+pid]);await BK.batch(ops);
      lsSet(readKey(pid),'0');toast(t('chat_deleted',Object.keys(M).length));if(chatPid===pid){chatPid='';go('pop');render()}}catch(e){bad(e)}})();return 0},
  send:()=>{const el=$('#msg');if(!el)return 0;const tx=el.value.trim().slice(0,2000);if(!tx)return 0;
    const pid=ROLE==='coach'?chatPid:MYPID;if(!pid)return 0;const id=Date.now().toString(36)+uid();el.value='';PEND.add(id);lastTypW=0;
    BK.batch([['set','msgs/'+id,{pid,from:ME_K(),tx,at:Date.now()}],['merge','chat/'+pid,{[ME_K()+'T']:0}]]).then(()=>{PEND.delete(id);render()},e=>{PEND.delete(id);const c=$('#msg');if(c&&!c.value)c.value=tx;bad(e);render()});
    try{el.focus({preventScroll:true})}catch(e){}return 0},
  s_save:()=>{autoSaveS();return 0},
  s_addAch:()=>{const s=meS(),v=val('sa_t');if(!s||!v)return 0;const ach=(s.ach||[]).concat([{id:uid(),t:v,p:$('#sa_p').value,y:val('sa_y')}]);
    BK.batch([['upd','people/'+MYPID,{ach}]]).catch(bad);return 0},
  s_delAch:b=>{const s=meS();if(!s)return 0;BK.batch([['upd','people/'+MYPID,{ach:(s.ach||[]).filter(x=>x.id!==b.dataset.id)}]]).catch(bad);return 0},
  s_phdel:()=>{BK.batch([['del','photos/'+MYPID],['upd','people/'+MYPID,{ph:0}]]).catch(bad);return 0},
  ind_more:()=>{indOpen=!indOpen},
  ind_ask:()=>{if(SENDING)return 0;SENDING=true;BK.batch([['set','msgs/'+Date.now().toString(36)+uid(),{pid:MYPID,from:'s',tx:t('ind_ask_msg'),at:Date.now()}]]).then(()=>{toast(t('ind_ask_ok'));mem[page]=scrollY;go(curTabs().indexOf('chat')>curTabs().indexOf(page)?'tr':'tl');page='chat';render()},bad).finally(()=>{SENDING=false});return 0},
  ind_go:()=>{BK.batch([['set','reqs/'+MYPID,{pid:MYPID,type:'ind',st:'sent',at:Date.now()}]]).then(()=>toast(t('ind_req_sent')),bad);return 0},
  ind_cancel:()=>{BK.batch([['set','reqs/'+MYPID,{pid:MYPID,type:'ind',st:'cancelled',at:Date.now()}]]).catch(bad);return 0},
  req_ok:b=>{const pid=b.dataset.id,r=(DOCS.reqs||{})[pid],s=S.st.find(x=>x.id===pid);if(!r)return 0;
    if(s&&!isInd(s)){s.prog='ind';s.ps=today();sync()}
    BK.batch([['set','reqs/'+pid,Object.assign({},r,{st:'ok',at:Date.now()})]]).catch(bad);return 0},
  join_ok:b=>{const id=b.dataset.id,u=(DOCS.users||{})[id];if(!u||u.st!=='join')return 0;const ind=u.prog==='ind',sel=$('#jg_'+id),g=ind?'o':(sel?sel.value:'');
    if(!ind&&!GRP.includes(g)){toast(t('join_pick_g'));return 0}
    if(S.st.some(x=>x.uid===id))return 0;
    const pid=uid()+uid().slice(0,3),s={id:pid,name:((u.first||'')+' '+(u.last||'')).trim()||'—',g,belt:BELTS.includes(u.belt)?u.belt:'Белый',w:u.w===''||u.w===undefined?'':+u.w,ach:[],pays:[],att:[],ph:0,uid:id,un:u.un||'',prog:ind?'ind':'grp',ps:ind?today():'',age:u.age||''};
    S.st.push(s);sync();
    BK.batch([['set','users/'+id,Object.assign({},u,{st:'ok',pid,at:Date.now()})]]).then(()=>toast(t('join_done',s.name)),bad);return 0},
  ld_ok:b=>{const id=b.dataset.id,l=(DOCS.leads||{})[id];if(!l)return 0;const ind=l.prog==='ind',sel=$('#lg_'+id),g=ind?'o':(sel?sel.value:'');
    if(!ind&&!GRP.includes(g)){toast(t('join_pick_g'));return 0}
    const pid='g'+id;if(S.st.some(x=>x.id===pid))return 0;const P=pubC(),p=leadPh(l),tt=p?Date.now():0;
    const s={id:pid,name:((l.first||'')+' '+(l.last||'')).trim()||'—',g,belt:BELTS.includes(l.belt)?l.belt:'Белый',w:+l.w||'',ach:[],pays:[],att:[],ph:tt,uid:null,un:'',prog:ind?'ind':'grp',ps:ind?today():'',age:+l.age||'',tel:String(l.tel||'')};
    if(p)PH[pid]={t:tt,d:p};S.st.push(s);const saved=sync();
    /* гость обещано: анкету видит только тренер, поэтому на странице для гостей он скрыт, пока тренер не включит */
    BK.batch([['set','coach/pub',{on:Object.assign({},P.on,{[pid]:false}),ph:!!P.ph}]]).then(()=>saved).then(ok=>ok?BK.batch([['del','leads/'+id]]).then(()=>toast(t('join_done',s.name))):0).catch(bad);return 0},
  ld_no:b=>{const id=b.dataset.id;if(leadDel!==id){leadDel=id;return}leadDel='';BK.batch([['del','leads/'+id]]).catch(bad);return 0},
  join_no:b=>{const id=b.dataset.id,u=(DOCS.users||{})[id];if(!u)return 0;BK.batch([['set','users/'+id,Object.assign({},u,{st:'rejected',at:Date.now()})]]).catch(bad);return 0},
  bsend:()=>{const el=$('#bmsg');if(!el||BSENDING||ROLE!=='coach')return 0;const tx=el.value.trim().slice(0,2000);if(!tx)return 0;el.value='';BSENDING=true;
    (async()=>{const src=LG||'ru',T={[src]:tx},fail=[];render();
      for(const l of ['ru','en','tr']){if(l===src)continue;try{T[l]=await trText(tx,src,l)}catch(e){console.warn('translate',l,e);fail.push(l.toUpperCase())}}
      try{await BK.batch([['set','bcast/'+Date.now().toString(36)+uid(),{tx:T,src,at:Date.now()}]]);toast(fail.length?t('bc_tr_fail',fail.join(', ')):t('bc_sent'))}
      catch(e){const c=$('#bmsg');if(c&&!c.value)c.value=tx;bad(e)}finally{BSENDING=false;render()}})();return 0},
  bdel:b=>{const id=b.dataset.id;if(bcDelAsk!==id){bcDelAsk=id;return}bcDelAsk='';BK.batch([['del','bcast/'+id]]).then(()=>toast(t('bc_deleted')),bad);return 0},
  wd_open:b=>{wdOpen=b.dataset.id||''},
  c_wd:b=>{const id=b.dataset.id,c=(DOCS.chal||{})[id],r=val('wd_r').trim().slice(0,300);if(!c||!['accepted','approved'].includes(c.st))return 0;
    if(!r){toast(t('wd_need'));const x=$('#wd_r');if(x)x.focus();return 0}
    const w={st:'withdrawn',by:MYPID,why:r,wst:c.st,at:Date.now()};
    BK.update('challenges/'+id,w).then(()=>{wdOpen='';toast(t('wd_done',wdPen(w)));render()},bad);return 0},
  pay_claim:()=>{if(ROLE!=='student'||!MYPID)return 0;BK.batch([['set','payreq/'+MYPID,{pid:MYPID,st:'sent',at:Date.now(),d:today()}]]).then(()=>toast(t('pd_sent')),bad);return 0},
  pay_cancel:()=>{if(ROLE!=='student'||!MYPID)return 0;BK.batch([['set','payreq/'+MYPID,{pid:MYPID,st:'cancelled',at:Date.now(),d:today()}]]).catch(bad);return 0},
  pay_ok:b=>{const pid=b.dataset.id,r=(DOCS.payreq||{})[pid],s=S.st.find(x=>x.id===pid);if(!r||!s)return 0;
    if(isInd(s))s.pays.push({id:uid(),d:today(),a:PKG_PRICE,n:PKG});
    else{const p=paidD(s),u=p?addMonth(p):'',d=u&&u>today()?u:today();s.pays.push({id:uid(),d,a:PR[s.g]||0})}
    sync();BK.batch([['set','payreq/'+pid,Object.assign({},r,{st:'ok',at:Date.now()})]]).then(()=>toast(t('pd_ok_c',s.name)),bad);return 0},
  pay_no:b=>{const pid=b.dataset.id,r=(DOCS.payreq||{})[pid];if(!r)return 0;BK.batch([['set','payreq/'+pid,Object.assign({},r,{st:'rejected',at:Date.now()})]]).catch(bad);return 0},
  poll:b=>{const s=meS(),a=b.dataset.v;if(!s||!pollOpen(s)||!['gi','nogi','no'].includes(a))return 0;const d=today();gateSent=d;renderGate();
    BK.batch([['set','plan/'+MYPID+'_'+d,{pid:MYPID,d,a,at:Date.now()}]]).then(()=>toast(t('poll_saved')),e=>{gateSent='';bad(e);render()});return 0},
  req_no:b=>{const pid=b.dataset.id,r=(DOCS.reqs||{})[pid];if(!r)return 0;BK.batch([['set','reqs/'+pid,Object.assign({},r,{st:'rejected',at:Date.now()})]]).catch(bad);return 0}
});
/* выбор раздела при регистрации: радиокнопки, чтобы не стирать введённое */
document.addEventListener('change',e=>{const el=e.target;if(!el)return;if(el.name==='a_prog')regProg=el.value==='ind'?'ind':'grp';if(el.name==='j_prog')joinProg=el.value==='ind'?'ind':'grp'});
const progRadio=(nm)=>{nm=nm||'a_prog';const cur=nm==='j_prog'?(joinProg||'grp'):regProg;return [['grp','prog_grp','grp_sched'],['ind','prog_ind','ind_sched2']].map(x=>`<label class="prg"><input type="radio" name="${nm}" value="${x[0]}" ${cur===x[0]?'checked':''}><span><b>${t(x[1])}</b><span class="mu" style="display:block">${t(x[2])}</span></span></label>`).join('')};
document.addEventListener('change',e=>{const el=e.target;if(el.id!=='phs')return;const f=el.files&&el.files[0];el.value='';if(!f)return;
  photoData(f).then(d=>{const tt=Date.now();return BK.batch([['set','photos/'+MYPID,{d,t:tt}],['upd','people/'+MYPID,{ph:tt}]])}).catch(err=>{console.error(err);toast(t('ph_err'))})});
/* «печатает»: пишем не чаще раза в 2,5 секунды, стираем при отправке, пустом поле или уходе из поля */
const chatPidNow=()=>ROLE==='coach'?chatPid:MYPID;
document.addEventListener('input',e=>{const el=e.target;if(!el||el.id!=='msg')return;const pid=chatPidNow();if(!pid)return;const now=Date.now(),has=!!el.value.trim();
  if(has&&now-lastTypW>2500){lastTypW=now;chatW(pid,{[ME_K()+'T']:now})}else if(!has&&lastTypW){lastTypW=0;chatW(pid,{[ME_K()+'T']:0})}});
document.addEventListener('focusout',e=>{if(!e.target||e.target.id!=='msg'||!lastTypW)return;const pid=chatPidNow();setTimeout(()=>{const a=document.activeElement;if(a&&a.id==='msg'||!lastTypW)return;lastTypW=0;chatW(pid,{[ME_K()+'T']:0})},400)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&READY)render()});
document.addEventListener('keydown',e=>{if(e.target&&e.target.id==='bmsg'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();A.bsend()}});
document.addEventListener('keydown',e=>{if(e.target&&e.target.id==='msg'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();A.send()}});
document.addEventListener('keydown',e=>{if(e.target&&e.target.id==='gmsg'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();A.gsend()}});
/* ---------- рассылка: одно сообщение тренера всем, каждый видит на языке своего сайта ---------- */
const BC_ID='__all';let BSENDING=false,bcDelAsk='';
const MEGA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>';
const bcList=()=>Object.entries(DOCS.bcast||{}).map(([id,b])=>Object.assign({id},b)).filter(b=>b&&b.tx).sort((a,b)=>a.at-b.at);
const bcText=(b,l)=>{const T=b.tx||{};return T[l||LG||'ru']||T[b.src]||Object.values(T)[0]||''};
const bcTime=at=>at?new Date(at).toLocaleString(loc(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
const bcBubble=b=>`<div class="msg bc"><div class="bb"><div class="bch">${MEGA}<span>${t('bc_lbl')}</span></div>${esc(bcText(b))}${b.tx&&!b.tx[LG]?`<div class="mu" style="font-size:12px;margin-top:4px">${t('bc_orig')}</div>`:''}</div><div class="tm">${bcTime(b.at)}</div></div>`;
function bcRow(){const L=bcList(),last=L[L.length-1];return `<div class="si" data-act="chat_open" data-id="${BC_ID}"><span class="av bcav" style="width:36px;height:36px">${MEGA}</span><div class="sp"><b>${t('bc_t')}</b><div class="mu">${last?esc(String(bcText(last)).slice(0,60)):t('bc_hint')}</div></div></div>`}
function vBcast(){const L=bcList(),linked=S.st.filter(s=>s.uid),n=linked.length;
  const rd=b=>linked.filter(s=>(+((DOCS.chat||{})[s.id]||{}).sRead||0)>=b.at).length;
  return `<div class="row"><button class="g" data-act="chat_back">${t('back')}</button><div class="sp" style="margin-left:6px"><b>${t('bc_t')}</b><div class="mu" style="font-size:13px">${t('bc_note')}</div></div></div>
<div class="card chat" id="chatbox" data-n="${L.length}">${L.length?L.map(b=>`<div class="msg me"><div class="bb">${esc(bcText(b,b.src))}</div><div class="tm">${bcTime(b.at)} · ${t('bc_read',rd(b),n)}</div>
${['ru','en','tr'].filter(l=>l!==b.src).map(l=>`<div class="bctr"><b>${l.toUpperCase()}</b> ${b.tx[l]?esc(b.tx[l]):`<i>${t('bc_no_tr')}</i>`}</div>`).join('')}
<div class="bctr"><button class="lnk2" data-act="bdel" data-id="${esc(b.id)}">${bcDelAsk===b.id?t('bc_del2'):t('bc_del')}</button></div></div>`).join(''):`<p class="mu" style="margin:0">${t('bc_empty')}</p>`}</div>
${BSENDING?`<p class="mu" style="margin:6px 0 0">${t('bc_wait')}</p>`:''}
<div class="chatin"><textarea id="bmsg" rows="2" maxlength="2000" placeholder="${esc(t('bc_ph'))}"></textarea><button class="p" data-act="bsend" ${BSENDING?'disabled':''}>${t('bc_send')}</button></div>`}
/* перевод через бесплатный сервис MyMemory (до 500 символов за запрос, поэтому длинный текст режем по предложениям) */
function trChunks(s){const out=[];s.split('\n').forEach((p,pi)=>{if(pi)out.push({nl:1});if(!p.trim())return;let cur='';const push=()=>{if(cur.trim())out.push({t:cur.trim()});cur=''};
  (p.match(/[^.!?…]+[.!?…]*\s*/g)||[p]).forEach(x=>{while(x.length>450){push();out.push({t:x.slice(0,450)});x=x.slice(450)}if((cur+x).length>450)push();cur+=x});push()});return out}
const unEnt=x=>{const d=document.createElement('textarea');d.innerHTML=x;return d.value};
async function trText(s,from,to){let res='';for(const c of trChunks(s)){if(c.nl){res+='\n';continue}
  const r=await fetch('https://api.mymemory.translated.net/get?q='+encodeURIComponent(c.t)+'&langpair='+from+'|'+to),j=await r.json(),x=j&&j.responseData&&j.responseData.translatedText;
  if(!r.ok||+j.responseStatus!==200||!x||/MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID/i.test(x))throw new Error('translate failed');res+=(res&&!res.endsWith('\n')?' ':'')+unEnt(x)}
  return res}
/* ---------- уведомления на телефон, как у обычного приложения ---------- */
let PUSHTOK='',PUSHSUP=null,PUSHBUSY=false,pushTried=false;
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isStandalone=()=>{try{return navigator.standalone===true||matchMedia('(display-mode: standalone)').matches}catch(e){return false}};
const perm=()=>'Notification' in window?Notification.permission:'none';
async function pushCheck(){if(PUSHSUP!==null||!BK)return;PUSHSUP=await BK.push.supported();render()}
/* сохраняем устройство: ptok/{token} = { uid, role, pid, lang } — по нему сервер находит, кому отправлять */
async function pushSave(){if(!BK||!ME||!READY||perm()!=='granted')return false;if(ROLE==='student'&&!MYPID)return false;
  try{const tk=await BK.push.token();if(!tk)return false;PUSHTOK=tk;await BK.batch([['set','ptok/'+tk,{uid:ME.uid,role:ROLE==='coach'?'c':'s',pid:ROLE==='coach'?'':MYPID,lang:LG||'ru',at:Date.now()}]]);return true}catch(e){console.error('push',e);return false}}
/* вопрос «Разрешить уведомления?» — один раз; «Не сейчас» прячет на 3 дня */
function pushAsk(){if(!READY||AUTHV)return '';const later=+lsGet('eskpushno_'+(ME?ME.uid:''))||0;if(Date.now()-later<3*864e5)return '';
  if(PUSHSUP&&perm()==='default')return `<div class="card pask"><h2>${t('pu_t')}</h2><p style="margin:0">${t(ROLE==='coach'?'pu_q_c':'pu_q')}</p><div class="f"><button class="p" data-act="push_on" ${PUSHBUSY?'disabled':''}>${t('pu_yes')}</button><button class="g" data-act="push_later">${t('pu_later')}</button></div></div>`;
  if(isIOS()&&!isStandalone()&&perm()==='none')return `<div class="card pask"><h2>${t('pu_t')}</h2><p style="margin:0">${t('pu_ios')}</p><div class="f"><button class="g" data-act="push_later">${t('pu_ok')}</button></div></div>`;
  return ''}
/* карточка в настройках ученика и во вкладке «Тренер» */
function pushState(){const p=perm();let st,btn='';
  if(p==='granted'&&PUSHTOK)st=t('pu_on');else if(p==='granted'){st=t('pu_on');btn=`<button class="g" data-act="push_on">${t('pu_fix')}</button>`}
  else if(p==='denied')st=t('pu_denied');else if(p==='none')st=isIOS()&&!isStandalone()?t('pu_ios'):t('pu_nosup');
  else{st=t('pu_off');btn=`<button class="p" data-act="push_on" ${PUSHBUSY?'disabled':''}>${t('pu_yes')}</button>`}
  return{st,btn}}
function pushCard(){const p=perm();let st,btn='';
  if(p==='granted'&&PUSHTOK)st=t('pu_on');else if(p==='granted'){st=t('pu_on');btn=`<button class="g" data-act="push_on">${t('pu_fix')}</button>`}
  else if(p==='denied')st=t('pu_denied');else if(p==='none')st=isIOS()&&!isStandalone()?t('pu_ios'):t('pu_nosup');
  else{st=t('pu_off');btn=`<button class="p" data-act="push_on" ${PUSHBUSY?'disabled':''}>${t('pu_yes')}</button>`}
  return `<div class="card"><h2>${t('pu_t')}</h2><p class="mu" style="margin:0">${st}</p>${btn?`<div class="f">${btn}</div>`:''}</div>`}
Object.assign(A,{
  push_on:()=>{if(PUSHBUSY)return 0;PUSHBUSY=true;render();(async()=>{try{const r=perm()==='granted'?'granted':await Notification.requestPermission();
      if(r==='granted'){const okk=await pushSave();toast(t(okk?'pu_done':'pu_err'))}else toast(t('pu_no'))}catch(e){console.error(e);toast(t('pu_err'))}finally{PUSHBUSY=false;render()}})();return 0},
  push_later:()=>{lsSet('eskpushno_'+(ME?ME.uid:''),String(Date.now()))}
});
/* при входе: если уже разрешено — обновляем устройство молча; язык меняется — тоже */
setInterval(()=>{if(READY&&!pushTried&&BK){pushTried=true;pushCheck();if(perm()==='granted')pushSave()}if(!READY)pushTried=false},1500);
const _lang=A.lang;A.lang=b=>{const r=_lang(b);if(PUSHTOK&&READY)pushSave();return r};
/* после записи в базу сообщаем отправщику уведомлений (Cloudflare), что произошло; он сам решает, кому и что отправить */
const NK={msgs:'msg',bcast:'bcast',challenges:'chal',att:'att',users:'user',payreq:'pay',reqs:'req',gone:'gone',gmsg:'gmsg',offers:'offer'};
function autoNotify(path,data){const u=CFG.pushUrl;if(!u||!BK)return;const P=String(path).split('/'),kind=NK[P[0]],id=P[1];if(!kind||!id||P.length!==2)return;
  if(kind==='att'){const d=data||{},recent=d.ct&&Date.now()-d.ct<120000;if(!(d.st==='pending'||((d.st==='ok'||d.st==='rejected')&&recent)))return}
  BK.idToken().then(tok=>{if(!tok)return;return fetch(u.replace(/\/$/,'')+'/notify',{method:'POST',headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'},body:JSON.stringify({kind,id}),keepalive:true})}).catch(()=>{})}
/* ===================== приложение обновляется само =====================
   Рядом с app.js лежит version.json с номером сборки (его пишет сборщик, загружать их вместе).
   Если там номер новее — скачиваем новую версию и перезагружаемся, но только когда это никому не мешает. */
const VER=typeof __ESKVER==='string'?+__ESKVER:0;let UPW=0,UPD=0,UPB=false,UPC=0,UPT=0,UPS=Date.now();
['pointerdown','keydown','input','wheel','touchmove'].forEach(n=>addEventListener(n,()=>{UPT=Date.now()},{capture:true,passive:true}));
function updSafe(){
  if(UPW||navigator.onLine===false)return false;            // идёт сохранение или нет интернета
  if(!UPT)return true;                                       // только что открыли, ещё ничего не нажимали
  if(bout||tm.run||SENDING||BSENDING||authBusy||PENDING_PROFILE)return false; // табло, отправка, регистрация
  if(!(READY&&!AUTHV)&&AUTHV!=='login')return false;
  const sh=$('#sheet');if((sh&&sh.innerHTML.trim())||$('#rlv'))return false;  // открыто окно или правила
  const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return false;
  return ![...document.querySelectorAll('input,textarea')].some(e=>e.type==='file'?e.files&&e.files.length:!/^(checkbox|radio|hidden)$/.test(e.type)&&e.value!==e.defaultValue)}
function updApply(){if(!UPD||!updSafe())return;const n=Date.now();if(UPT&&n-UPT<(n-UPS<30000?2000:60000))return;  // не посреди работы
  const k=UPD+'|'+n+'|'+page;lsSet('eskupd',k);if(lsGet('eskupd')!==k)return;UPD=0;location.reload()}
async function updCheck(){const n=Date.now();if(!VER||UPD||UPB||n-UPC<20000||navigator.onLine===false)return;UPB=true;UPC=n;
  try{const r=await fetch('version.json?t='+n,{cache:'no-store'}),v=r.ok?+(await r.json()).v:0;
    if(v>VER){const g=lsGet('eskupd').split('|');if(!(+g[0]===v&&n-g[1]<6e5)){                                  // одну версию не чаще раза в 10 минут
      const a=await fetch('app.js',{cache:'reload'}),x=a.ok?await a.text():'';
      if(x.includes(String(v))){await Promise.all(['./','config.js','rules.js'].map(u=>fetch(u,{cache:'reload'}).then(q=>q.text()).catch(()=>{})));UPD=v}}}}
  catch(e){}UPB=false;updApply()}
const updSeen=()=>{if(document.hidden)return;UPS=Date.now();updCheck();updApply()};
document.addEventListener('visibilitychange',updSeen);['focus','pageshow','online'].forEach(n=>addEventListener(n,updSeen));
setInterval(updCheck,9e5);
setInterval(()=>{updApply();if(splashGone&&VER&&(READY||AUTHV==='login')&&+lsGet('eskupd').split('|')[0]===VER){const pg=lsGet('eskupd').split('|')[2],b=!UPT&&READY&&pg&&pg!==page&&$('.bt[data-v="'+pg+'"]');lsSet('eskupd','');if(b)b.click();toast(t('upd_ok'))}},2000);
function wrapNotify(){const B0=BK.batch,U0=BK.update;
  BK.batch=async ops=>{UPW++;let r;try{r=await B0(ops)}finally{UPW--}try{ops.forEach(o=>{if(o[0]!=='del')autoNotify(o[1],o[2])})}catch(e){}return r};
  BK.update=async(p,d)=>{UPW++;let r;try{r=await U0(p,d)}finally{UPW--}try{autoNotify(p,d)}catch(e){}return r}}
/* в 9:00 опрос появляется сам, даже если приложение уже открыто */
let pollWas=new Date().getHours()>=POLL_H;
setInterval(()=>{const o=new Date().getHours()>=POLL_H;if(o!==pollWas){pollWas=o;if(READY)render()}if(READY&&ROLE)ensureOffers();dpTick()},60000);

/* ===================== назад: стрелка, смахивание от левого края, кнопка «назад» телефона ===================== */
let BSTK=[],HD=0,FROMPOP=false,SWP=null,SWU=null;
const standalone=()=>{try{return navigator.standalone===true||matchMedia('(display-mode: standalone)').matches}catch(e){return false}};
function canBack(){if(!READY)return false;if(ROLE==='student')return !!(PEER||SETV||SCHAT);if(ROLE==='coach')return !!((page==='fight'&&bout)||(page==='st'&&cur)||(page==='inbox'&&chatPid)||(page==='coach'&&cv==='hist'));return false}
function doBack(){const a=ROLE==='student'?(PEER?'peer_back':SETV?'set_back':SCHAT?'chat_back':''):page==='fight'&&bout?'bback':page==='st'&&cur?'back':page==='inbox'&&chatPid?'chat_back':page==='coach'&&cv==='hist'?'chist':'';
  if(!a||!A[a])return false;A[a]({dataset:{}});return true}
/* история браузера: каждый переход вглубь — запись, чтобы «назад» телефона и жест Safari возвращали внутри приложения */
const hPush=()=>{try{history.pushState({esk:HD+1},'');HD++}catch(e){}};
const hBack=()=>{if(HD>0){HD--;try{history.back()}catch(e){}}};
const hReset=()=>{if(HD>0){const n=HD;HD=0;try{history.go(-n)}catch(e){}}};
try{history.replaceState({esk:0},'')}catch(e){}
addEventListener('popstate',e=>{const d=(e.state&&e.state.esk)||0;if(d>=HD){if(d===HD)return;return}
  let n=HD-d;HD=d;if(!canBack())return;FROMPOP=true;
  try{let did=0;while(n-->0&&canBack()&&doBack())did++;if(did){BSTK.length=Math.max(0,BSTK.length-(did-1));nav=isIOS()?'swpop':'pop';render()}}finally{FROMPOP=false}});
/* смахивание от левого края вправо (как в WhatsApp): страница уезжает за пальцем, под ней предыдущая */
const swOK=()=>!isIOS()||standalone(); // в браузере Safari работает его собственный жест «назад» по истории
function swStart(){const v=$('#view'),r=v.getBoundingClientRect(),snap=BSTK[BSTK.length-1];
  document.querySelectorAll('.ghost').forEach(g=>g.remove());clearTimeout(aT);v.className='';
  const u=document.createElement('div');u.className='ghost swu';u.style.top=(r.top+scrollY-(snap?snap.y:0))+'px';u.style.left=r.left+'px';u.style.width=r.width+'px';
  if(snap){u.innerHTML=snap.h;u.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'))}
  document.body.appendChild(u);v.classList.add('swp');SWU=u;swMove(0)}
function swMove(dx){const p=Math.min(1,dx/innerWidth);$('#view').style.transform=`translateX(${dx}px)`;if(SWU){SWU.style.transform=`translateX(${-28*(1-p)}%)`;SWU.style.opacity=String(.5+.5*p)}}
function swEnd(ok){const v=$('#view'),u=SWU,tr='transform .22s ease-out, opacity .22s ease-out';v.style.transition=tr;if(u)u.style.transition=tr;
  if(ok){v.style.transform=`translateX(${innerWidth}px)`;if(u){u.style.transform='none';u.style.opacity='1'}}
  else{v.style.transform='translateX(0)';if(u){u.style.transform='translateX(-28%)';u.style.opacity='.5'}}
  setTimeout(()=>{if(ok&&canBack()&&doBack()){nav='swpop';render()}v.style.transition='';v.style.transform='';v.classList.remove('swp');if(u)u.remove();if(SWU===u)SWU=null},230)}
document.addEventListener('touchstart',e=>{SWP=null;if(!swOK()||e.touches.length!==1||!canBack()||document.body.classList.contains('lock'))return;const p=e.touches[0];if(p.clientX>28)return;
  SWP={x0:p.clientX,y0:p.clientY,dx:0,vx:0,on:false,x1:p.clientX,t1:Date.now()}},{passive:true});
document.addEventListener('touchmove',e=>{if(!SWP)return;const p=e.touches[0],dx=p.clientX-SWP.x0,dy=p.clientY-SWP.y0;
  if(!SWP.on){if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){SWP=null;return}if(dx<10)return;SWP.on=true;swStart()}
  if(e.cancelable)e.preventDefault();const now=Date.now();SWP.vx=(p.clientX-SWP.x1)/Math.max(1,now-SWP.t1);SWP.x1=p.clientX;SWP.t1=now;SWP.dx=Math.max(0,dx);swMove(SWP.dx)},{passive:false});
document.addEventListener('touchend',()=>{if(!SWP)return;const s=SWP;SWP=null;if(s.on)swEnd(s.dx>innerWidth*0.35||(s.vx>0.4&&s.dx>30))});
document.addEventListener('touchcancel',()=>{if(!SWP)return;const s=SWP;SWP=null;if(s.on)swEnd(false)});
