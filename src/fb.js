// Слой работы с Firebase: вход по почте и паролю + база Firestore.
import {initializeApp} from 'firebase/app';
import {getAuth,setPersistence,browserLocalPersistence,browserSessionPersistence,onAuthStateChanged,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,sendPasswordResetEmail,sendEmailVerification,reauthenticateWithCredential,EmailAuthProvider,deleteUser} from 'firebase/auth';
import {getMessaging,getToken,deleteToken,isSupported} from 'firebase/messaging';
import {initializeFirestore,memoryLocalCache,doc,collection,onSnapshot,query,where,writeBatch,getDoc,getDocsFromServer,updateDoc} from 'firebase/firestore';

export function makeBackend(cfg){
  const app=initializeApp(cfg),auth=getAuth(app);
  // данные держим только в памяти открытой страницы: копия базы в браузере (IndexedDB)
  // может испортиться, и тогда сайт показывает старые или пустые данные
  const db=initializeFirestore(app,{localCache:memoryLocalCache()});
  const ref=p=>doc(db,...p.split('/'));
  const q=(col,wh)=>{const c=collection(db,col);return wh&&wh.length?query(c,...wh.map(w=>where(w[0],w[1],w[2]))):c};
  const pub=u=>u?{uid:u.uid,email:(u.email||'').toLowerCase(),verified:!!u.emailVerified}:null;
  return{
    onAuth:cb=>onAuthStateChanged(auth,u=>cb(pub(u))),
    reload:async()=>{if(auth.currentUser){await auth.currentUser.reload();await auth.currentUser.getIdToken(true)}return pub(auth.currentUser)},
    signUp:(e,p)=>createUserWithEmailAndPassword(auth,e,p).then(r=>pub(r.user)),
    signIn:(e,p)=>signInWithEmailAndPassword(auth,e,p).then(r=>pub(r.user)),
    signOut:()=>signOut(auth),
    // удаление учётной записи: сначала пароль ещё раз (так требует Firebase), потом удаление входа
    reauth:p=>{const u=auth.currentUser;if(!u)return Promise.reject(new Error('no user'));return reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,p))},
    delUser:()=>auth.currentUser?deleteUser(auth.currentUser):Promise.resolve(),
    remember:on=>setPersistence(auth,on?browserLocalPersistence:browserSessionPersistence).catch(()=>{}),
    reset:e=>sendPasswordResetEmail(auth,e),
    verify:()=>auth.currentUser?sendEmailVerification(auth.currentUser):Promise.resolve(),
    subDoc:(p,cb,err)=>onSnapshot(ref(p),s=>cb(s.exists()?s.data():null),err),
    subCol:(col,wh,cb,err)=>onSnapshot(q(col,wh),s=>{const o={};s.docs.forEach(d=>{o[d.id]=d.data()});cb(o)},err),
    // разовое чтение прямо с сервера, без памяти браузера: для полной выгрузки
    getCol:async(col,wh)=>{const s=await getDocsFromServer(q(col,wh));const o={};s.docs.forEach(d=>{o[d.id]=d.data()});return o},
    // уведомления на телефон (Firebase Cloud Messaging): служебный файл firebase-messaging-sw.js лежит рядом с сайтом
    idToken:async()=>auth.currentUser?auth.currentUser.getIdToken():'',
    push:{
      supported:async()=>{try{return 'serviceWorker' in navigator&&'Notification' in window&&'PushManager' in window&&await isSupported()}catch(e){return false}},
      token:async()=>{const reg=await navigator.serviceWorker.register('firebase-messaging-sw.js',{scope:'./'});await navigator.serviceWorker.ready;return getToken(getMessaging(app),{serviceWorkerRegistration:reg,vapidKey:cfg.vapidKey||undefined})},
      drop:async()=>{try{await deleteToken(getMessaging(app))}catch(e){}}
    },
    get:async p=>{const s=await getDoc(ref(p));return s.exists()?s.data():null},
    update:(p,d)=>updateDoc(ref(p),d),
    batch:async ops=>{for(let i=0;i<ops.length;i+=400){const b=writeBatch(db);ops.slice(i,i+400).forEach(o=>{if(o[0]==='del')b.delete(ref(o[1]));else if(o[0]==='upd')b.update(ref(o[1]),o[2]);else if(o[0]==='merge')b.set(ref(o[1]),o[2],{merge:true});else b.set(ref(o[1]),o[2])});await b.commit()}}
  };
}
