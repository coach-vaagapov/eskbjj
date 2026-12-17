// Старые проверки писались под верхние вкладки ученика и страницу «Настройки».
// Теперь у ученика нижнее меню (События, Вызовы, Рейтинг, Чат, Профиль), язык и контакты — в окне по шестерёнке,
// выход — в «Профиле». Здесь старые действия проверок переводятся на новое расположение.
let done=false;
const OLD={1:'rank',2:'me',3:'duel',4:'chat',5:'inbox'};
const stu=pg=>pg.evaluate(()=>document.body.classList.contains('hasbn')).catch(()=>false);
// элементы в снимке старой страницы во время перехода (.ghost) не считаются: нажать на них нельзя
const has=(pg,s)=>pg.evaluate(q=>[...document.querySelectorAll(q)].some(e=>!e.closest('.ghost')),s).catch(()=>false);
module.exports=pg=>{if(done)return pg;done=true;const P=Object.getPrototypeOf(pg),oc=P.click,ot=P.tap;
  async function fix(page,sel,how){
    if(typeof sel!=='string'||!(await stu(page)))return sel;
    const m=/^\.tab:nth-child\((\d)\)$/.exec(sel);if(m)return `.bt[data-v=${OLD[m[1]]}]`;
    if(sel==='[data-act=set_open]'&&!(await has(page,sel))){await how.call(page,'.bt[data-v=me]');await page.waitForTimeout(300)}
    if(sel==='[data-act=a_out]'&&!(await has(page,sel))){if(await has(page,'[data-act=set_back]')){await how.call(page,'[data-act=set_back]');await page.waitForTimeout(300)}if(!(await has(page,sel))){await how.call(page,'.bt[data-v=me]');await page.waitForTimeout(300)}}
    if(sel==='[data-act=guide_open]'&&!(await has(page,sel))){await how.call(page,'[data-act=sset]');await page.waitForTimeout(300)}
    if(/^\[data-act=lang\]/.test(sel)&&!(await has(page,'#lang '+sel))&&!(await has(page,'.ssub '+sel))){
      await how.call(page,'[data-act=sset]');await page.waitForTimeout(250);await how.call(page,'[data-act=ssec][data-v=lang]');await page.waitForTimeout(250);
      await how.call(page,'.ssub '+sel);await page.waitForTimeout(300);await how.call(page,'.sh button.x[data-act=sset_close]');return null}
    return sel}
  P.click=async function(sel,o){const s=await fix(this,sel,oc);if(s===null)return;return oc.call(this,s,o)};
  P.tap=async function(sel,o){const s=await fix(this,sel,ot);if(s===null)return;return ot.call(this,s,o)};
  return pg};
