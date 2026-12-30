/* Книга правил клуба: кнопка «Правила» и просмотр внутри приложения.
   Файлы: rules/<язык>.pdf и его страницы картинками rules/<язык>-1.jpg … (телефоны не умеют листать PDF внутри сайта).
   При обновлении книги заменить PDF и картинки и увеличить V, чтобы телефоны не показывали старую. */
(function(){
const V=1,PAGES=3;
const T={ru:{n:'Правила',s:'Книга правил клуба ESKBJJ',b:'Назад',p:'Страница',z:'Увеличить или уменьшить',e:'Не удалось загрузить. Проверь интернет и открой ещё раз.'},
en:{n:'Rules',s:'ESKBJJ club rule book',b:'Back',p:'Page',z:'Zoom in or out',e:'Could not load. Check your connection and open again.'},
tr:{n:'Kurallar',s:'ESKBJJ kulüp kural kitabı',b:'Geri',p:'Sayfa',z:'Yakınlaştır veya uzaklaştır',e:'Yüklenemedi. İnternetini kontrol edip tekrar aç.'}};
const lang=()=>{try{const l=localStorage.getItem('bjjlang');return T[l]?l:'ru'}catch(e){return 'ru'}};
const css=`.rlb{display:flex;align-items:center;gap:14px;width:100%;margin:0 0 14px;padding:16px;border:0;border-radius:20px;background:#111;color:#fff;font:inherit;text-align:left;box-shadow:0 0 0 1px var(--bd);cursor:pointer}
.rlb svg{width:26px;height:26px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.rlb span{flex:1;min-width:0}.rlb b{display:block;font-size:17px}.rlb small{display:block;font-size:13px;color:#b5b5b5;margin-top:2px}.rlb i{font-style:normal;font-size:22px;color:#b5b5b5}
.rlb:active{opacity:.7}
#rlv{position:fixed;inset:0;z-index:120;background:#000;color:#fff;display:flex;flex-direction:column;animation:rlin .34s cubic-bezier(.2,.8,.2,1) both}
#rlv.out{animation:rlout .26s ease-in both}
@keyframes rlin{from{transform:translateX(100%)}}@keyframes rlout{to{transform:translateX(100%)}}
#rlv .rh{display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) 10px 8px;border-bottom:1px solid #2a2a2a}
#rlv .rh b{flex:1;text-align:center;font-size:17px}
#rlv .rh button{min-width:84px;min-height:44px;border:0;background:none;color:#fff;font:inherit;font-size:16px;cursor:pointer;border-radius:12px}
#rlv .rh .rb{text-align:left}#rlv .rh .rz{text-align:right;font-weight:600}
#rlv .rs{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;overscroll-behavior:contain;padding-bottom:env(safe-area-inset-bottom,0px)}
#rlv .rp{width:100%;margin:0 auto}
#rlv img{display:block;width:100%;height:auto;aspect-ratio:1600/2264;background:#0c0c0c;margin:0 0 8px}
#rlv .re{padding:28px 20px;text-align:center;color:#cfcfcf}
@media (prefers-reduced-motion:reduce){#rlv,#rlv.out{animation-duration:.01ms}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
let box=null,z=1,opener=null;
const card=()=>{const x=T[lang()];return `<button type="button" class="rlb" data-rules="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C10 5 7.5 4.5 4 4.5v13c3.500 0 6 .5 8 2 2-1.500 4.500-2 8-2v-13c-3.500 0-6 .5-8 2zM12 6.500v13"/></svg><span><b>${x.n}</b><small>${x.s}</small></span><i aria-hidden="true">›</i></button>`};
/* увеличение: точка (cx,cy) экрана остаётся на месте */
function zoom(n,cx,cy){const s=box.querySelector('.rs'),p=box.querySelector('.rp'),r=s.getBoundingClientRect();n=Math.max(1,Math.min(3,n));
  const x=cx-r.left,y=cy-r.top,k=n/z,l=(s.scrollLeft+x)*k-x,t=(s.scrollTop+y)*k-y;z=n;p.style.width=(n*base())+'px';s.scrollLeft=l;s.scrollTop=t;box.querySelector('.rz').textContent=n>1.05?'−':'+'}
const base=()=>Math.min(box.querySelector('.rs').clientWidth,820);
function open(){
  if(box)return;const l=lang(),x=T[l];z=1;opener=document.activeElement;
  box=document.createElement('div');box.id='rlv';box.lang=l;box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',x.n);
  box.innerHTML=`<div class="rh"><button type="button" class="rb">‹ ${x.b}</button><b>${x.n}</b><button type="button" class="rz" aria-label="${x.z}" style="font-size:26px">+</button></div><div class="rs"><div class="rp">${Array.from({length:PAGES},(_,i)=>`<img src="rules/${l}-${i+1}.jpg?v=${V}" alt="${x.n}. ${x.p} ${i+1}" draggable="false">`).join('')}</div></div>`;
  document.body.appendChild(box);
  const s=box.querySelector('.rs');box.querySelector('.rp').style.width=base()+'px';
  box.querySelectorAll('img').forEach(i=>i.addEventListener('error',()=>{const d=document.createElement('p');d.className='re';d.textContent=x.e;if(!s.querySelector('.re'))i.replaceWith(d);else i.remove()}));
  box.querySelector('.rb').onclick=back;
  box.querySelector('.rz').onclick=()=>{const r=s.getBoundingClientRect();zoom(z>1.05?1:2,r.left,r.top+r.height/3)};
  s.addEventListener('dblclick',e=>zoom(z>1.05?1:2,e.clientX,e.clientY));
  /* щипок двумя пальцами и смахивание от левого края */
  let pz=0,pd=0,sx=null,sy=0;const D=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
  box.addEventListener('touchstart',e=>{e.stopPropagation();if(e.touches.length===2){pz=z;pd=D(e);sx=null}else if(e.touches.length===1){const p=e.touches[0];sx=p.clientX<=28?p.clientX:null;sy=p.clientY}},{passive:true});
  box.addEventListener('touchmove',e=>{e.stopPropagation();if(e.touches.length===2&&pd){e.preventDefault();zoom(pz*D(e)/pd,(e.touches[0].clientX+e.touches[1].clientX)/2,(e.touches[0].clientY+e.touches[1].clientY)/2)}},{passive:false});
  box.addEventListener('touchend',e=>{e.stopPropagation();if(e.touches.length<2)pd=0;const p=e.changedTouches[0];if(sx!==null&&p.clientX-sx>80&&Math.abs(p.clientY-sy)<70)back();sx=null},{passive:true});
  try{history.pushState({esk:(history.state&&history.state.esk)||0,rules:1},'')}catch(e){}
  box.querySelector('.rb').focus({preventScroll:true});
}
function shut(){if(!box)return;const b=box;box=null;b.classList.add('out');setTimeout(()=>b.remove(),260);if(opener&&opener.isConnected)opener.focus({preventScroll:true})}
/* «Назад» на экране и «назад» телефона ведут одним путём: через историю */
function back(){if(!box)return;if(history.state&&history.state.rules)history.back();else shut()}
addEventListener('popstate',e=>{if(box&&!(e.state&&e.state.rules))shut()});
addEventListener('resize',()=>{if(box)box.querySelector('.rp').style.width=(z*base())+'px'});
addEventListener('keydown',e=>{if(box&&e.key==='Escape')back()});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-rules]'))open()});
window.ESKRules={card,open};
})();
