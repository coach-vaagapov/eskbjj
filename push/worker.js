// Отправщик уведомлений ESKBJJ (Cloudflare Worker, бесплатный тариф).
// 1) Приложение после действия (сообщение, вызов, отметка, оплата…) вызывает POST /notify {kind, id}
//    с токеном входа Firebase. Отправщик сам читает документ из базы и решает, кому и что отправить.
//    Повторный вызов ничего не дублирует: что уже отправлено, помечается в ntf/{kind}_{id}.
// 2) По расписанию: 09:00 в день тренировки — подбор суперсхваток тренеру, 09:01 — опрос «Будешь сегодня?»,
//    17:00 — тренеру, кто не ответил на предложенную схватку, 12:00 — напоминание об оплате,
//    23:59 в последний день месяца — тренеру первые два места рейтинга посещаемости.
import L from './logic.js';
import P from './pick.js';

const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uStr = s => b64u(enc.encode(s));
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const jparse = s => JSON.parse(new TextDecoder().decode(unb64u(s)));

/* ---------- проверка токена входа Firebase (подпись Google) ---------- */
let JWKS = null, JWKS_AT = 0;
async function verifyIdToken(tok, env) {
  const [h, p, s] = String(tok || '').split('.');
  if (!h || !p || !s) throw new Error('bad token');
  const head = jparse(h), pl = jparse(p), now = Date.now() / 1000;
  if (head.alg !== 'RS256') throw new Error('bad alg');
  if (!JWKS || Date.now() - JWKS_AT > 3600e3) {
    const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
    JWKS = (await r.json()).keys || []; JWKS_AT = Date.now();
  }
  const jwk = JWKS.find(k => k.kid === head.kid); if (!jwk) throw new Error('unknown key');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, unb64u(s), enc.encode(h + '.' + p));
  if (!ok) throw new Error('bad signature');
  if (pl.aud !== env.PROJECT || pl.iss !== 'https://securetoken.google.com/' + env.PROJECT || !pl.sub || pl.exp < now || pl.iat > now + 300) throw new Error('bad claims');
  return { uid: pl.sub, email: String(pl.email || '').toLowerCase(), verified: !!pl.email_verified };
}

/* ---------- доступ к Google от имени служебного ключа ---------- */
let GTOK = null, GTOK_EXP = 0;
async function gToken(env) {
  if (GTOK && Date.now() < GTOK_EXP - 60e3) return GTOK;
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT), iat = Math.floor(Date.now() / 1000);
  const claims = { iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600 };
  const unsigned = b64uStr(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64uStr(JSON.stringify(claims));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(unsigned));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + unsigned + '.' + b64u(sig) });
  const j = await r.json(); if (!j.access_token) throw new Error('google token: ' + JSON.stringify(j));
  GTOK = j.access_token; GTOK_EXP = Date.now() + (j.expires_in || 3600) * 1000; return GTOK;
}

/* ---------- база Firestore через REST ---------- */
const dec = v => v == null ? null : 'stringValue' in v ? v.stringValue : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : 'timestampValue' in v ? v.timestampValue : 'mapValue' in v ? decF(v.mapValue.fields) : 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : null;
const decF = f => { const o = {}; Object.keys(f || {}).forEach(k => { o[k] = dec(f[k]); }); return o; };
const encV = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : Array.isArray(v) ? { arrayValue: { values: v.map(encV) } } : { mapValue: { fields: encF(v) } };
const encF = o => { const f = {}; Object.keys(o).forEach(k => { f[k] = encV(o[k]); }); return f; };
function fs(env) {
  const root = 'projects/' + env.PROJECT + '/databases/(default)/documents', base = 'https://firestore.googleapis.com/v1/' + root;
  const call = async (url, init) => { const t = await gToken(env); const r = await fetch(url, Object.assign({}, init, { headers: Object.assign({ Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, (init || {}).headers) })); return r; };
  return {
    async get(path) { const r = await call(base + '/' + path); if (r.status === 404) return null; if (!r.ok) throw new Error('get ' + path + ' ' + r.status); return decF((await r.json()).fields); },
    async getMany(paths) {
      if (!paths.length) return {};
      const r = await call(base + ':batchGet', { method: 'POST', body: JSON.stringify({ documents: paths.map(p => root + '/' + p) }) });
      const out = {}; (await r.json()).forEach(x => { if (x.found) out[x.found.name.slice(root.length + 1)] = decF(x.found.fields); }); return out;
    },
    async where(col, field, value) {
      const q = { structuredQuery: { from: [{ collectionId: col }] } };
      if (field) q.structuredQuery.where = { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: encV(value) } };
      const r = await call(base + ':runQuery', { method: 'POST', body: JSON.stringify(q) });
      if (!r.ok) throw new Error('query ' + col + ' ' + r.status);
      return (await r.json()).filter(x => x.document).map(x => Object.assign({ _id: x.document.name.split('/').pop() }, decF(x.document.fields)));
    },
    /* документы, у которых текстовое поле лежит между from и to включительно */
    async between(col, field, from, to) {
      const f = (op, v) => ({ fieldFilter: { field: { fieldPath: field }, op, value: encV(v) } });
      const r = await call(base + ':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId: col }], where: { compositeFilter: { op: 'AND', filters: [f('GREATER_THAN_OR_EQUAL', from), f('LESS_THAN_OR_EQUAL', to)] } } } }) });
      if (!r.ok) throw new Error('query ' + col + ' ' + r.status);
      return (await r.json()).filter(x => x.document).map(x => Object.assign({ _id: x.document.name.split('/').pop() }, decF(x.document.fields)));
    },
    async set(path, obj) { const r = await call(base + '/' + path, { method: 'PATCH', body: JSON.stringify({ fields: encF(obj) }) }); if (!r.ok) throw new Error('set ' + path + ' ' + r.status); },
    /* только новый документ: если такой уже есть, ничего не меняем */
    async create(path, obj) { const r = await call(base + '/' + path + '?currentDocument.exists=false', { method: 'PATCH', body: JSON.stringify({ fields: encF(obj) }) }); return r.ok; },
    /* меняет только указанные поля, остальные не трогает */
    async upd(path, obj) { const r = await call(base + '/' + path + '?currentDocument.exists=true&' + Object.keys(obj).map(k => 'updateMask.fieldPaths=' + k).join('&'), { method: 'PATCH', body: JSON.stringify({ fields: encF(obj) }) }); return r.ok; },
    async del(path) { await call(base + '/' + path, { method: 'DELETE' }); },
  };
}

/* ---------- отправка уведомлений ---------- */
/* устройства учеников: только тех, чья учётная запись жива и привязана к этой карточке.
   Если ученик удалил учётную запись, его старые устройства убираются и больше ничего не получают. */
async function aliveToks(db, list) {
  // все учётные записи одним запросом (у бесплатного Cloudflare ограничено число запросов за раз)
  const uids = [...new Set(list.map(d => d.uid).filter(Boolean))], U = uids.length ? await db.getMany(uids.map(u => 'users/' + u)) : {};
  const ok = [];
  for (const d of list) {
    const u = d.uid ? U['users/' + d.uid] : null;
    if (u && u.pid === d.pid && u.st === 'ok') ok.push(d); else { try { await db.del('ptok/' + d._id); } catch (e) {} }
  }
  return ok;
}
async function devices(db, to) {
  const list = to === 'coach' ? await db.where('ptok', 'role', 'c') : await aliveToks(db, await db.where('ptok', 'pid', to));
  return list.map(d => ({ token: d._id, lang: d.lang || 'ru' }));
}
async function send(env, db, list, make) {
  let n = 0;
  for (const d of list) {
    const m = make(d.lang); if (!m) continue;
    const t = await gToken(env);
    const r = await fetch('https://fcm.googleapis.com/v1/projects/' + env.PROJECT + '/messages:send', {
      method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { token: d.token, webpush: { notification: { title: L.cut(m[0], 80), body: L.cut(m[1], m[3] || 180), icon: env.APP_URL + 'icon-192.png', badge: env.APP_URL + 'icon-192.png' }, fcm_options: { link: env.APP_URL } } } }),
    });
    if (r.ok) n++;
    else { const txt = await r.text(); if (r.status === 404 || /UNREGISTERED|registration token is not a valid/i.test(txt)) await db.del('ptok/' + d.token); else console.log('fcm', r.status, txt.slice(0, 200)); }
  }
  return n;
}
const toStudent = async (env, db, pid, key, ...a) => (!pid || pid === 'coach') ? 0 : send(env, db, await devices(db, pid), lang => L.tr(lang, key, ...a));
const toCoach = async (env, db, key, ...a) => send(env, db, await devices(db, 'coach'), () => { const v = L.tr('ru', key, ...a); return Array.isArray(v) ? v : [v, '']; });
async function nameOf(db, pid, cache) { if (cache[pid]) return cache[pid]; if (pid === 'coach') { const c = await db.get('people/coach'); return (cache[pid] = (c && c.name) || 'Тренер'); } const p = await db.get('people/' + pid); return (cache[pid] = (p && p.name) || '—'); }

/* что отправить по документу: kind — какой это документ, id — его номер */
const KINDS = { msg: 'msgs', bcast: 'bcast', chal: 'challenges', att: 'att', user: 'users', pay: 'payreq', req: 'reqs', gone: 'gone', gmsg: 'gmsg', offer: 'offers' };
async function handle(env, kind, id) {
  const col = KINDS[kind]; if (!col || !/^[A-Za-z0-9_-]{1,80}$/.test(id)) return { err: 'bad request' };
  const db = fs(env), doc = await db.get(col + '/' + id); if (!doc) return { err: 'no doc' };
  const mk = 'ntf/' + kind + '_' + id, mark = (await db.get(mk)) || {}, cache = {};
  let n = 0;
  if (kind === 'gmsg') {
    if (mark.done) return { sent: 0, dup: true };
    await db.set(mk, { done: 1, at: Date.now() });
    const body = (await nameOf(db, doc.pid, cache)) + ': ' + String(doc.tx || '').slice(0, 300), msg = () => ['FIRTINA GYM BJJ', body, 'gchat'];
    const list = (await aliveToks(db, await db.where('ptok', 'role', 's'))).filter(d => d.pid !== doc.pid).map(d => ({ token: d._id, lang: d.lang || 'ru' }));
    let n = await send(env, db, list, msg);
    if (doc.pid !== 'coach') n += await send(env, db, await devices(db, 'coach'), msg);
    return { sent: n };
  }
  if (kind === 'gone') {
    if (mark.done) return { sent: 0, dup: true };
    await db.set(mk, { done: 1, at: Date.now() });
    return { sent: await toCoach(env, db, 'c_gone', doc.name || '—') };
  }
  if (kind === 'msg' || kind === 'bcast') {
    if (mark.done) return { sent: 0, dup: true };
    await db.set(mk, { done: 1, at: Date.now() });
    if (kind === 'msg') {
      if (doc.from === 'c') n = await send(env, db, await devices(db, doc.pid), lang => [L.tr(lang, 'msg_c'), doc.tx, 'chat']);
      else { const nm = await nameOf(db, doc.pid, cache); n = await send(env, db, await devices(db, 'coach'), () => [nm, doc.tx, 'chat-' + doc.pid]); }
    } else {
      const list = (await aliveToks(db, await db.where('ptok', 'role', 's'))).map(d => ({ token: d._id, lang: d.lang || 'ru' }));
      n = await send(env, db, list, lang => [L.tr(lang, 'bc'), (doc.tx || {})[lang] || (doc.tx || {})[doc.src] || '', 'bcast']);
    }
    return { sent: n };
  }
  if (kind === 'offer') {
    const st = L.offerState(doc); if (mark.st === st) return { sent: 0, dup: true };
    await db.set(mk, { st, at: Date.now() });
    // оба согласились: схватка сразу становится подтверждённой, как обычный вызов
    if (doc.st === 'sent' && doc.ra === 'y' && doc.rb === 'y' && !doc.cr) {
      await db.set('ntf/chal_of_' + id, { st: 'approved', at: Date.now() });
      await db.create('challenges/of_' + id, { from: doc.a, to: doc.b, st: 'approved', d: doc.d, at: Date.now(), f: doc.f, fd: doc.d, of: id });
      await db.upd('offers/' + id, { cr: 1 });
    }
    const nm = {}; for (const p of [doc.a, doc.b]) nm[p] = await nameOf(db, p, cache);
    for (const e of L.offerEvents(mark.st, doc, p => nm[p] || '—')) n += e.to === 'coach' ? await toCoach(env, db, ...e.c) : await toStudent(env, db, e.to, ...e.s);
    return { sent: n };
  }
  // документы с состоянием: отправляем только при новом состоянии
  const st = kind === 'att' ? doc.st + ':' + doc.s : doc.st;
  if (mark.st === st) return { sent: 0, dup: true };
  await db.set(mk, { st, at: Date.now() });
  const prev = mark.st ? { st: String(mark.st).split(':')[0], s: +String(mark.st).split(':')[1] } : null;
  if (kind === 'chal' && doc.of && st === 'approved' && !prev) return { sent: 0 }; // о ней уже сообщили по согласию обоих
  if (kind === 'chal') {
    const nm = {}; for (const p of [doc.from, doc.to, doc.by].filter(Boolean)) nm[p] = await nameOf(db, p, cache);
    for (const e of L.chalEvents(prev, doc, p => nm[p] || '—')) n += e.to === 'coach' ? await toCoach(env, db, ...e.c) : await toStudent(env, db, e.to, ...e.s);
  } else if (kind === 'att') {
    if (doc.by !== 'student') return { sent: 0 };
    const d = doc.d ? doc.d.split('-').reverse().slice(0, 2).join('.') : '';
    if (doc.st === 'pending') n = await toCoach(env, db, 'c_att', await nameOf(db, doc.pid, cache), doc.s);
    else if (prev && prev.st === 'pending' && (doc.st === 'ok' || doc.st === 'rejected')) n = await toStudent(env, db, doc.pid, doc.st === 'ok' ? 'att_ok' : 'att_rej', d);
  } else if (kind === 'user') {
    const nm = ((doc.first || '') + ' ' + (doc.last || '')).trim() || doc.email || '—';
    if (doc.st === 'pending') n = await toCoach(env, db, 'c_link', nm);
    else if (doc.st === 'join') n = await toCoach(env, db, 'c_join', nm);
    else if (doc.st === 'ok' && doc.pid) n = await toStudent(env, db, doc.pid, 'link_ok');
  } else if (kind === 'pay' || kind === 'req') {
    if (doc.st === 'sent') n = await toCoach(env, db, kind === 'pay' ? 'c_pay' : 'c_req', await nameOf(db, id, cache));
    else if (doc.st === 'ok') n = await toStudent(env, db, id, kind === 'pay' ? 'pay_ok' : 'req_ok');
    else if (doc.st === 'rejected') n = await toStudent(env, db, id, kind === 'pay' ? 'pay_rej' : 'req_rej');
  }
  return { sent: n };
}

/* ---------- по расписанию ---------- */
async function morningPoll(env) {
  const db = fs(env), now = L.nowIst(), ppl = (await db.where('people')).filter(p => p._id !== 'coach' && p.uid && L.isTrainDay(p, now.wd));
  if (!ppl.length) return 0;
  const ans = await db.getMany(ppl.map(p => 'plan/' + p._id + '_' + now.date)), toks = await aliveToks(db, await db.where('ptok', 'role', 's'));
  let n = 0;
  for (const p of ppl) {
    if (ans['plan/' + p._id + '_' + now.date]) continue;
    n += await send(env, db, toks.filter(t => t.pid === p._id).map(t => ({ token: t._id, lang: t.lang || 'ru' })), lang => [...L.tr(lang, 'poll', p.prog === 'ind' ? '20:00' : '18:30'), 'poll']);
  }
  return n;
}
/* 9:00 в день тренировки: до 2 суперсхваток на сегодня. Видит только тренер (coach/picks), спортсменам он отправляет сам */
async function dayPicks(env) {
  const now = L.nowIst(); if (!P.GRP_DAYS.includes(now.wd)) return 0;
  const db = fs(env), old = (await db.get('coach/picks')) || {}; if (old.d === now.date) return 0;
  const ppl = (await db.where('people')).map(p => Object.assign(p, { id: p._id })), co = ppl.find(p => p.id === 'coach') || {}, st = ppl.filter(p => p.id !== 'coach');
  const pr = await db.getMany(st.map(p => 'private/' + p.id)); st.forEach(p => { p.g = (pr['private/' + p.id] || {}).g || 'o'; });
  let f = {}; try { f = JSON.parse(((await db.get('fights/state')) || {}).v || '{}'); } catch (e) {}
  const res = (await db.where('results')).map(r => Object.assign(r, { id: r.id || r._id })), chal = await db.where('challenges'), no = (await db.where('plan', 'd', now.date)).filter(x => x.a === 'no').map(x => x.pid);
  const ag = P.agreed(chal, now.date), busy = [].concat(...ag.map(c => [c.from, c.to])), hist = (old.h || []).concat((old.p || []).map(x => P.pk(x.a, x.b))).slice(-6);
  const got = P.pick({ people: st, coach: { w: co.w === undefined ? 85 : co.w, belt: co.belt || 'Коричневый', ach: co.ach || [] }, fs: f, res, chal, date: now.date, max: P.MAX - ag.length, no, busy, hist });
  await db.set('coach/picks', { d: now.date, at: Date.now(), p: got.map(x => ({ a: x[0], b: x[1], f: f.fmt === 'nogi' ? 'nogi' : 'gi' })), sk: [], h: hist });
  const by = {}; ppl.forEach(p => { by[p.id] = p; }); const nm = id => (by[id] && by[id].name) || (id === 'coach' ? 'Тренер' : '—');
  const m = L.tr('ru', 'c_pick', got.map(x => nm(x[0]) + ' — ' + nm(x[1])), ag.map(c => nm(c.from) + ' — ' + nm(c.to)));
  return send(env, db, await devices(db, 'coach'), () => [m[0], m[1], 'picks', 300]);
}
/* 17:00: тренеру — кто ещё не ответил на предложенную схватку */
async function lateOffers(env) {
  const now = L.nowIst(), db = fs(env), mk = 'ntf/late_' + now.date;
  const wait = (await db.where('offers', 'd', now.date)).filter(o => o.st === 'sent' && o.ra !== 'n' && o.rb !== 'n' && !(o.ra === 'y' && o.rb === 'y')); if (!wait.length || await db.get(mk)) return 0;
  const cache = {}, l = []; for (const o of wait) for (const [me, op, r] of [[o.a, o.b, o.ra], [o.b, o.a, o.rb]]) if (!r) l.push((await nameOf(db, me, cache)) + ' (схватка с ' + (await nameOf(db, op, cache)) + ')');
  await db.set(mk, { done: 1, at: Date.now() });
  return toCoach(env, db, 'c_late', l);
}
async function payReminder(env) {
  const db = fs(env), now = L.nowIst(), ppl = (await db.where('people')).filter(p => p._id !== 'coach' && p.uid);
  if (!ppl.length) return 0;
  const priv = await db.getMany(ppl.map(p => 'private/' + p._id)), req = await db.getMany(ppl.map(p => 'payreq/' + p._id)), toks = await aliveToks(db, await db.where('ptok', 'role', 's'));
  let n = 0;
  for (const p of ppl) {
    const pr = priv['private/' + p._id]; if (!pr) continue;
    const rq = req['payreq/' + p._id]; if (rq && rq.st === 'sent') continue; // уже отметил «Я оплатил», ждёт тренера
    const mine = toks.filter(t => t.pid === p._id); if (!mine.length) continue;
    const att = p.prog === 'ind' ? await db.where('att', 'pid', p._id) : [];
    const D = L.payDue(p, pr, att, now.date); if (!D) continue;
    n += await send(env, db, mine.map(t => ({ token: t._id, lang: t.lang || 'ru' })), lang => [...L.tr(lang, 'due', D), 'pay']);
  }
  return n;
}

/* итоги месяца тренеру. at — время по расписанию (запуск может опоздать на минуту и попасть уже в новый месяц) */
async function monthResult(env, at) {
  const now = L.nowIst(new Date(at || Date.now())); if (!L.lastOfMonth(now.date)) return 0;
  const db = fs(env), ym = now.date.slice(0, 7), mk = 'ntf/month_' + ym; if (await db.get(mk)) return 0;
  const ppl = (await db.where('people')).filter(p => p._id !== 'coach'), pr = await db.getMany(ppl.map(p => 'private/' + p._id)), priv = {};
  ppl.forEach(p => { priv[p._id] = pr['private/' + p._id]; });
  const m = L.tr('ru', 'c_month', ym, L.monthTop(ppl, priv, await db.between('att', 'd', ym + '-01', now.date), ym));
  await db.set(mk, { done: 1, at: Date.now() });
  return send(env, db, await devices(db, 'coach'), () => [m[0], m[1], 'month', 600]);
}

/* ---------- вход ---------- */
function cors(env, req) {
  const o = req.headers.get('Origin') || '', allow = String(env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  return { 'Access-Control-Allow-Origin': allow.includes(o) ? o : allow[0] || '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
}
/* анкета с гостевой страницы: отправитель без входа, поэтому проверяем по самой анкете в базе.
   Одна анкета — одно уведомление, и не больше 30 в день на случай, если кто-то балуется. */
async function lead(env, id) {
  if (!/^[a-z0-9]{12,40}$/.test(id)) return { err: 'bad request' };
  const db = fs(env), d = await db.get('leads/' + id); if (!d) return { err: 'no doc' };
  const mk = 'ntf/lead_' + id; if (await db.get(mk)) return { sent: 0, dup: true };
  const dk = 'ntf/leadday_' + L.nowIst().date, n = ((await db.get(dk)) || {}).n || 0; if (n >= 30) return { sent: 0, lim: true };
  await db.set(mk, { done: 1, at: Date.now() }); await db.set(dk, { n: n + 1 });
  return { sent: await toCoach(env, db, 'c_join', ((d.first || '') + ' ' + (d.last || '')).trim() || '—') };
}
export default {
  async fetch(req, env) {
    const h = cors(env, req), url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    if (req.method === 'GET' && url.pathname === '/') return new Response('ESKBJJ push: ok', { headers: h });
    if (req.method === 'POST' && url.pathname === '/lead') {
      try { const b = await req.json(), r = await lead(env, String(b.id || '')); return Response.json(r, { status: r.err ? 400 : 200, headers: h }); }
      catch (e) { console.log('lead error', e && e.message); return Response.json({ err: 'error' }, { status: 500, headers: h }); }
    }
    if (req.method !== 'POST' || url.pathname !== '/notify') return new Response('not found', { status: 404, headers: h });
    try {
      await verifyIdToken((req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''), env);
      const b = await req.json();
      const r = await handle(env, String(b.kind || ''), String(b.id || ''));
      return Response.json(r, { status: r.err ? 400 : 200, headers: h });
    } catch (e) {
      console.log('notify error', e && e.message);
      return Response.json({ err: 'denied' }, { status: 401, headers: h });
    }
  },
  async scheduled(ev, env, ctx) {
    // узнаём задание по минуте и часу (UTC): дни недели в расписании могут записываться по-разному
    const job = { '0 6': dayPicks, '1 6': morningPoll, '0 14': lateOffers, '0 9': payReminder, '59 20': e => monthResult(e, ev.scheduledTime) }[String(ev.cron).split(' ').slice(0, 2).join(' ')];
    if (job) ctx.waitUntil(job(env).then(n => console.log(ev.cron, 'sent', n)));
  },
};
export const _test = { handle, dayPicks, lateOffers, morningPoll, payReminder, monthResult, verifyIdToken, gToken, fs, encF, decF };
