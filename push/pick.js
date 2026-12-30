// Автоподбор суперсхваток на сегодня. Один и тот же расчёт для отправщика (9:00) и для приложения («Другая пара»).
// Порядок тот же, что в ручном подборе: весовая категория (сначала своя, потом соседняя), пояс, регалии.
const GRP_DAYS = [2, 4, 6], BELTS = ['Белый', 'Синий', 'Фиолетовый', 'Коричневый', 'Чёрный'], GRP = ['v', 'o', 'e'], MAX = 2, REST = 2, COACH = 'coach';
const parse = k => { const p = k.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); }, key = d => d.toISOString().slice(0, 10);
const pk = (a, b) => [a, b].sort().join('|');
/* n-я тренировка после даты k */
function tdAdd(k, n) { const d = parse(k); while (n > 0) { d.setUTCDate(d.getUTCDate() + 1); if (GRP_DAYS.includes(d.getUTCDay())) n--; } return key(d); }
const regs = o => (o.ach || []).reduce((s, x) => s + (x.p === '1' ? 3 : x.p === '2' ? 2 : x.p === '3' ? 1 : .5), 0);
/* весовые категории: верхняя граница в кг, последняя (100+) хранится как 101. Старый точный вес попадает в ближайшую сверху */
const CATS = [56, 62, 69, 77, 84, 92, 100, 101];
const cat = w => { w = +w; if (!(w > 0)) return -1; const i = CATS.findIndex(x => w <= x); return i < 0 ? CATS.length - 1 : i; };
const BI = b => Math.max(0, BELTS.indexOf(b));
function cost(a, b) {
  const ca = cat(a.w), cb = cat(b.w), band = ca < 0 || cb < 0 ? 3 : Math.abs(ca - cb);
  return band * 1e6 + Math.abs(BI(a.belt) - BI(b.belt)) * 1e4 + Math.min(99, Math.round(Math.abs(regs(a) - regs(b)))) * 1e2;
}
/* сколько схваток на этот день уже договорено */
const agreed = (chal, date) => chal.filter(c => c.fd === date && ['accepted', 'approved', 'done'].includes(c.st));
/* с какого дня спортсмен свободен: после суперсхватки (кроме неявки) и после назначенной схватки — отдых 2 тренировки */
function freeFrom(id, chal, resById) {
  let m = '';
  chal.forEach(c => {
    if (c.from !== id && c.to !== id) return;
    let d = ''; if (c.st === 'done') { const r = c.rid && resById[c.rid]; if (r && r.m !== 'ns') d = r.d; } else if (c.st === 'accepted' || c.st === 'approved') d = c.fd || '';
    if (d) { const f = tdAdd(d, REST + 1); if (f > m) m = f; }
  });
  return m;
}
/* I: people [{id,w,belt,ach,prog,g,uid}], coach, fs {grp,cs}, res, chal, date, max,
   (отметки «Участники подбора» fs.ex не учитываются: это выбор пришедших для ручного подбора на конкретный вечер)
   no — кто сегодня не сможет, busy — кто уже занят, skip — пары, которые тренер сегодня отклонил, hist — пары прошлых подборов.
   Возвращает [[a,b],…]: до max пар. Если в паре тренер, он всегда первый. */
function pick(I) {
  const f = I.fs || {}, ex = new Set([].concat(I.no || [], I.busy || [])), grp = f.grp || GRP, cs = f.cs || '', byId = {}; I.res.forEach(r => { byId[r.id] = r; });
  // подтвердить схватку может только тот, у кого есть аккаунт
  const all = I.people.filter(s => s.uid && s.prog !== 'ind' && grp.includes(s.g || 'o')).concat(I.coach ? [Object.assign({}, I.coach, { id: COACH })] : [])
    .filter(s => !ex.has(s.id) && freeFrom(s.id, I.chal, byId) <= I.date);
  // круг: кто боролся в прошлые дни, ждёт остальных
  const done = new Set(); I.res.forEach(r => { if (r.d >= cs && r.d < I.date) { done.add(r.a); done.add(r.b); } });
  const left = all.filter(s => !done.has(s.id)), pool = left.length >= 2 ? left : all;
  const never = new Set(I.skip || []); I.chal.forEach(c => { if (['sent', 'accepted', 'approved'].includes(c.st)) never.add(pk(c.from, c.to)); });
  const hist = new Set(I.hist || []), E = [];
  for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) {
    const a = pool[i], b = pool[j], k = pk(a.id, b.id); if (never.has(k)) continue;
    E.push({ a, b, c: cost(a, b) + (hist.has(k) ? 1e9 : 0) + (pool === all ? (done.has(a.id) + done.has(b.id)) * 1e8 : 0) });
  }
  E.sort((x, y) => x.c - y.c || (pk(x.a.id, x.b.id) < pk(y.a.id, y.b.id) ? -1 : 1));
  let best = null;
  if ((I.max || 0) >= 2) { let bc = Infinity; for (let i = 0; i < E.length && E[i].c < bc; i++) for (let j = i + 1; j < E.length && E[i].c + E[j].c < bc; j++) { const x = E[i], y = E[j]; if (x.a === y.a || x.a === y.b || x.b === y.a || x.b === y.b) continue; bc = x.c + y.c; best = [x, y]; } }
  if (!best && I.max >= 1 && E.length) best = [E[0]];
  return (best || []).sort((x, y) => regs(y.a) + regs(y.b) - regs(x.a) - regs(x.b)).map(e => e.b.id === COACH ? [e.b.id, e.a.id] : [e.a.id, e.b.id]);
}
module.exports = { cat, CATS, pick, pk, agreed, tdAdd, MAX, GRP_DAYS };
