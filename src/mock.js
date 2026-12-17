// Тестовая база в памяти браузера (только для проверки, на сайт не попадает).
export function makeBackend(){
  const K='eskmock';
  const load=()=>{try{return JSON.parse(localStorage.getItem(K))||{docs:{},users:{},cur:null}}catch(e){return{docs:{},users:{},cur:null}}};
  let st=load();
  // кто вошёл — своё в каждой вкладке (как в настоящем браузере у разных людей)
  let cur=(()=>{try{return sessionStorage.getItem('eskmockcur')||st.cur||null}catch(e){return st.cur||null}})();
  const setCur=v=>{cur=v;try{v?sessionStorage.setItem('eskmockcur',v):sessionStorage.removeItem('eskmockcur')}catch(e){}};
  // изменения из другой вкладки приходят сразу, как из настоящей базы
  addEventListener('storage',e=>{if(e.key===K){st=load();L.forEach(l=>l())}});
  const persist=()=>localStorage.setItem(K,JSON.stringify(st));
  const L=new Set(),A=new Set();
  const clone=x=>x==null?x:JSON.parse(JSON.stringify(x));
  const match=(v,op,x)=>op==='=='?v===x:op==='>='?v>=x:op==='<='?v<=x:op==='in'?x.includes(v):false;
  const fire=()=>setTimeout(()=>L.forEach(l=>l()),0);
  const colOf=p=>p.split('/').slice(0,-1).join('/');
  const pub=u=>u?{uid:u.uid,email:u.email,verified:!!u.verified}:null;
  const authFire=()=>setTimeout(()=>{const u=cur?st.users[cur]:null;A.forEach(cb=>cb(pub(u)))},0);
  const err=c=>{const e=new Error(c);e.code=c;return e};
  window.__mock={dump:()=>clone(st),verify:e=>{st.users[e].verified=true;persist()},reset:()=>{st={docs:{},users:{},cur:null};setCur(null);persist()},setDoc:(p,d)=>{st.docs[p]=d;persist();fire()}};
  return{
    onAuth:cb=>{A.add(cb);authFire();return()=>A.delete(cb)},
    reload:async()=>{st=load();return pub(cur?st.users[cur]:null)},
    signUp:async(e,p)=>{e=e.toLowerCase();if(!/^\S+@\S+\.\S+$/.test(e))throw err('auth/invalid-email');if(st.users[e])throw err('auth/email-already-in-use');if(p.length<6)throw err('auth/weak-password');st.users[e]={uid:'u_'+Math.random().toString(36).slice(2,8),email:e,pass:p,verified:false};setCur(e);persist();authFire();return pub(st.users[e])},
    signIn:async(e,p)=>{e=e.toLowerCase();const u=st.users[e];if(!u||u.pass!==p)throw err('auth/invalid-credential');setCur(e);persist();authFire();return pub(u)},
    signOut:async()=>{setCur(null);authFire()},
    reauth:async p=>{const u=cur&&st.users[cur];if(!u)throw err('auth/no-user');if(u.pass!==p)throw err('auth/wrong-password')},
    delUser:async()=>{if(cur){delete st.users[cur];setCur(null);persist();authFire()}},
    remember:async on=>{window.__mock.rm=on},
    reset:async e=>{},
    verify:async()=>{},
    subDoc:(p,cb)=>{const f=()=>cb(clone(st.docs[p]||null));L.add(f);setTimeout(f,0);return()=>L.delete(f)},
    subCol:(col,wh,cb)=>{const f=()=>{const o={};Object.keys(st.docs).forEach(p=>{if(colOf(p)!==col)return;const d=st.docs[p];if((wh||[]).every(w=>match(d[w[0]],w[1],w[2])))o[p.split('/').pop()]=clone(d)});cb(o)};L.add(f);setTimeout(f,0);return()=>L.delete(f)},
    getCol:async(col,wh)=>{const o={};Object.keys(st.docs).forEach(p=>{if(colOf(p)!==col)return;const d=st.docs[p];if((wh||[]).every(w=>match(d[w[0]],w[1],w[2])))o[p.split('/').pop()]=clone(d)});return o},
    idToken:async()=>cur?'mock-'+cur:'',
    push:{supported:async()=>!!window.__pushOK,token:async()=>{let t=sessionStorage.getItem('eskmocktok');if(!t){t='tok_'+Math.random().toString(36).slice(2,8);sessionStorage.setItem('eskmocktok',t)}return t},drop:async()=>{}},
    get:async p=>clone(st.docs[p]||null),
    update:async(p,d)=>{if(!st.docs[p])throw err('not-found');Object.assign(st.docs[p],clone(d));persist();fire()},
    batch:async ops=>{ops.forEach(o=>{if(o[0]==='del')delete st.docs[o[1]];else if(o[0]==='upd'){if(!st.docs[o[1]])throw err('not-found');Object.assign(st.docs[o[1]],clone(o[2]))}else if(o[0]==='merge'){st.docs[o[1]]=Object.assign(st.docs[o[1]]||{},clone(o[2]))}else st.docs[o[1]]=clone(o[2])});persist();fire()}
  };
}
