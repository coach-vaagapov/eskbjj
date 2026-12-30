// Проверка отправщика с поддельными Google, базой и FCM: node test-worker.mjs
import { build } from '../node_modules/esbuild/lib/main.js';
import { webcrypto } from 'node:crypto';
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
await build({ entryPoints: ['worker.js'], bundle: true, format: 'esm', outfile: '/tmp/claude-0/s/977200598434/scratchpad/w.mjs', logLevel: 'error' });
const W = await import('/tmp/claude-0/s/977200598434/scratchpad/w.mjs?' + Date.now());
const subtle = webcrypto.subtle, b64u = b => Buffer.from(b).toString('base64url');
// ключ «Google» для токенов входа и служебный ключ
const gk = await subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = Object.assign(await subtle.exportKey('jwk', gk.publicKey), { kid: 'k1', alg: 'RS256', use: 'sig' });
const sk = await subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const pem = '-----BEGIN PRIVATE KEY-----\n' + Buffer.from(await subtle.exportKey('pkcs8', sk.privateKey)).toString('base64').replace(/(.{64})/g, '$1\n') + '\n-----END PRIVATE KEY-----\n';
const env = { PROJECT: 'eskbjj', COACH_EMAIL: 'hamzvu16@icloud.com', APP_URL: 'https://coach-vaagapov.github.io/eskbjj/', ORIGINS: 'https://coach-vaagapov.github.io', FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'sa@eskbjj.iam.gserviceaccount.com', private_key: pem }) };
async function idToken(claims, key) { const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1' })), p = b64u(JSON.stringify(claims)); const s = await subtle.sign('RSASSA-PKCS1-v1_5', key || gk.privateKey, Buffer.from(h + '.' + p)); return h + '.' + p + '.' + b64u(s); }
const now = Math.floor(Date.now() / 1000);
const good = await idToken({ aud: 'eskbjj', iss: 'https://securetoken.google.com/eskbjj', sub: 'u1', email: 'ali@x.dev', email_verified: true, iat: now, exp: now + 3600 });
const wrongAud = await idToken({ aud: 'other', iss: 'https://securetoken.google.com/other', sub: 'u1', iat: now, exp: now + 3600 });
const forged = await idToken({ aud: 'eskbjj', iss: 'https://securetoken.google.com/eskbjj', sub: 'u1', iat: now, exp: now + 3600 }, sk.privateKey);
// поддельная база
const DB = {
  'people/a': { name: 'Али', uid: 'u1' }, 'people/b': { name: 'Бек', uid: 'u2' }, 'people/i': { name: 'Инд', uid: 'u3', prog: 'ind' }, 'people/x': { name: 'Без аккаунта' },
  'ptok/T1': { uid: 'u1', role: 's', pid: 'a', lang: 'ru' }, 'ptok/T2': { uid: 'u2', role: 's', pid: 'b', lang: 'tr' }, 'ptok/T3': { uid: 'u3', role: 's', pid: 'i', lang: 'en' }, 'ptok/TC': { uid: 'c', role: 'c', pid: '', lang: 'ru' }, 'ptok/DEAD': { uid: 'u1', role: 's', pid: 'a', lang: 'ru' },
  'users/u1': { pid: 'a', st: 'ok' }, 'users/u2': { pid: 'b', st: 'ok' }, 'users/u3': { pid: 'i', st: 'ok' },
  'ptok/GONE': { uid: 'u9', role: 's', pid: 'a', lang: 'ru' }, 'gone/u9': { pid: 'a', name: 'Старый Али', at: 9 },
  'gmsg/g1': { pid: 'a', uid: 'u1', tx: 'Всем привет', at: 10 }, 'gmsg/g2': { pid: 'coach', uid: 'c', tx: 'Завтра спарринги', at: 11 },
  'msgs/m1': { pid: 'a', from: 'c', tx: 'Привет, Али', at: 1 }, 'msgs/m2': { pid: 'b', from: 's', tx: 'Опоздаю', at: 2 },
  'bcast/b1': { tx: { ru: 'Завтра в 19', en: 'Tomorrow 7pm', tr: 'Yarın 19' }, src: 'ru', at: 3 },
  'challenges/c1': { from: 'a', to: 'b', st: 'sent', at: 4 },
  'payreq/a': { pid: 'a', st: 'sent', at: 5 },
  'private/a': { g: 'v', pays: [{ d: '2026-11-19', a: 2000 }] }, 'private/b': { g: 'o', pays: [{ d: '2026-12-15', a: 3500 }] }, 'private/i': { pays: [] },
};
const root = 'projects/eskbjj/databases/(default)/documents';
const { encF, decF } = W._test; const fcm = [];
globalThis.fetch = async (url, init = {}) => {
  url = String(url); const J = (o, st) => new Response(JSON.stringify(o), { status: st || 200, headers: { 'content-type': 'application/json' } });
  if (url.includes('securetoken@system')) return J({ keys: [jwk] });
  if (url.includes('oauth2.googleapis.com/token')) { const a = new URLSearchParams(init.body).get('assertion').split('.'); const okSig = await subtle.verify('RSASSA-PKCS1-v1_5', sk.publicKey, Buffer.from(a[2], 'base64url'), Buffer.from(a[0] + '.' + a[1])); return okSig ? J({ access_token: 'gt', expires_in: 3600 }) : J({ error: 'invalid_grant' }, 400); }
  if (url.includes('fcm.googleapis.com')) { const m = JSON.parse(init.body).message; fcm.push(m); return m.token === 'DEAD' ? J({ error: { status: 'NOT_FOUND', message: 'UNREGISTERED' } }, 404) : J({ name: 'x' }); }
  const base = 'https://firestore.googleapis.com/v1/' + root;
  if (url.startsWith(base + ':batchGet')) { const b = JSON.parse(init.body); return J(b.documents.map(n => { const p = n.slice(root.length + 1); return DB[p] ? { found: { name: n, fields: encF(DB[p]) } } : { missing: n }; })); }
  if (url.startsWith(base + ':runQuery')) { const q = JSON.parse(init.body).structuredQuery, col = q.from[0].collectionId, w = q.where && q.where.fieldFilter, cf = ((q.where && q.where.compositeFilter) || {}).filters || [];
    const inR = k => cf.every(x => { const y = x.fieldFilter, a = DB[k][y.field.fieldPath], b = decF({ v: y.value }).v; return y.op === 'GREATER_THAN_OR_EQUAL' ? a >= b : y.op === 'LESS_THAN_OR_EQUAL' ? a <= b : false; });
    return J(Object.keys(DB).filter(k => k.startsWith(col + '/') && k.split('/').length === 2 && (!w || DB[k][w.field.fieldPath] === decF({ v: w.value }).v) && inR(k)).map(k => ({ document: { name: root + '/' + k, fields: encF(DB[k]) } }))); }
  if (url.startsWith(base + '/')) { const [p, qs] = url.slice(base.length + 1).split('?'), Q = new URLSearchParams(qs || ''), ex = Q.get('currentDocument.exists'); if (init.method === 'PATCH') { if (ex && String(!!DB[p]) !== ex) return J({ error: { status: 'FAILED_PRECONDITION' } }, 400); const v = decF(JSON.parse(init.body).fields); DB[p] = Q.has('updateMask.fieldPaths') ? Object.assign({}, DB[p], v) : v; return J({}); } if (init.method === 'DELETE') { delete DB[p]; return J({}); } return DB[p] ? J({ name: root + '/' + p, fields: encF(DB[p]) }) : J({ error: { code: 404 } }, 404); }
  throw new Error('unexpected fetch ' + url);
};
const call = (kind, id, tok) => W.default.fetch(new Request('https://w.dev/notify', { method: 'POST', headers: { Authorization: 'Bearer ' + (tok || good), 'Content-Type': 'application/json', Origin: 'https://coach-vaagapov.github.io' }, body: JSON.stringify({ kind, id }) }), env);
let r = await call('msg', 'm1', wrongAud); ok(r.status === 401, 'wrong project token refused');
r = await call('msg', 'm1', forged); ok(r.status === 401, 'forged token refused');
r = await call('msg', 'm1'); let j = await r.json(); ok(r.status === 200 && j.sent === 1 && fcm.length === 2 && fcm[0].webpush.notification.title === 'Сообщение от тренера' && fcm[0].webpush.notification.body === 'Привет, Али' && fcm[0].webpush.fcm_options.link === env.APP_URL, 'coach → student message ' + JSON.stringify(j));
ok(r.headers.get('Access-Control-Allow-Origin') === 'https://coach-vaagapov.github.io', 'CORS for the site');
ok(!DB['ptok/DEAD'], 'dead device removed');
fcm.length = 0; await call('gmsg', 'g1'); { const tk = fcm.map(m => m.token).sort().join(','); ok(tk === 'T2,T3,TC' && fcm.every(m => m.webpush.notification.title === 'FIRTINA GYM BJJ' && m.webpush.notification.body === 'Али: Всем привет'), 'group chat: everyone except the sender ' + tk); }
fcm.length = 0; await call('gmsg', 'g2'); { const tk = fcm.map(m => m.token).sort().join(','); ok(tk === 'T1,T2,T3' && fcm[0].webpush.notification.body === 'Тренер: Завтра спарринги', 'group chat from coach: all students ' + tk); }
fcm.length = 0; await call('gmsg', 'g1'); ok(fcm.length === 0, 'group chat: no repeat');
ok(!DB['ptok/GONE'] && !fcm.some(m => m.token === 'GONE'), 'device of a deleted account skipped and removed');
fcm.length = 0; await call('gone', 'u9'); ok(fcm.length === 1 && fcm[0].token === 'TC' && fcm[0].webpush.notification.body === 'Старый Али удалил свою учётную запись. Карточка и история остались в журнале', 'deleted account → coach');
fcm.length = 0; await call('gone', 'u9'); ok(fcm.length === 0, 'deleted account: no repeat');
fcm.length = 0; r = await call('msg', 'm1'); j = await r.json(); ok(j.dup && fcm.length === 0, 'no duplicate on repeat');
fcm.length = 0; await call('msg', 'm2'); ok(fcm.length === 1 && fcm[0].token === 'TC' && fcm[0].webpush.notification.title === 'Бек', 'student → coach');
fcm.length = 0; await call('bcast', 'b1'); const by = Object.fromEntries(fcm.map(m => [m.token, m.webpush.notification.body])); ok(by.T1 === 'Завтра в 19' && by.T2 === 'Yarın 19' && by.T3 === 'Tomorrow 7pm' && !by.TC, 'broadcast in each language ' + JSON.stringify(by));
fcm.length = 0; await call('chal', 'c1'); ok(fcm.length === 2 && fcm.some(m => m.token === 'T2' && m.webpush.notification.body === 'Али sana meydan okuyor') && fcm.some(m => m.token === 'TC' && m.webpush.notification.body === 'Али вызвал Бек'), 'challenge sent → Bek (TR) + coach');
DB['challenges/c1'].st = 'accepted'; fcm.length = 0; await call('chal', 'c1'); ok(fcm.length === 2 && fcm.some(m => m.token === 'T1' && /Бек принял/.test(m.webpush.notification.body)), 'accepted → Ali + coach');
fcm.length = 0; await call('chal', 'c1'); ok(fcm.length === 0, 'same state: nothing');
fcm.length = 0; await call('pay', 'a'); ok(fcm.length === 1 && fcm[0].token === 'TC' && fcm[0].webpush.notification.body === 'Али отметил, что оплатил. Нужно подтвердить', 'payment note → coach');
DB['payreq/a'].st = 'ok'; fcm.length = 0; await call('pay', 'a'); ok(fcm.length === 1 && fcm[0].token === 'T1' && fcm[0].webpush.notification.title === 'Оплата подтверждена', 'payment ok → Ali');
DB['leads/abc123def456'] = { first: 'Али', last: 'Гость', at: 1 };
const lead = id => W.default.fetch(new Request('https://w.dev/lead', { method: 'POST', body: JSON.stringify({ id }) }), env);
fcm.length = 0; r = await lead('abc123def456'); ok(r.status === 200 && fcm.length === 1 && fcm[0].token === 'TC' && fcm[0].webpush.notification.body.startsWith('Али Гость'), 'guest form → coach, no sign-in');
fcm.length = 0; await lead('abc123def456'); ok(fcm.length === 0, 'guest form: no repeat'); r = await lead('nosuchform000'); ok(r.status === 400 && fcm.length === 0, 'guest form: unknown id refused');
DB['ntf/leadday_' + new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10)] = { n: 30 }; DB['leads/zzz123def456'] = { first: 'Б', last: 'Б' }; await lead('zzz123def456'); ok(fcm.length === 0, 'guest form: daily limit');
r = await call('msg', '../x'); ok(r.status === 400, 'bad id refused');
// утренний опрос: четверг, Бек уже ответил
const realNow = Date.now; Date.now = () => new Date('2026-12-17T06:00:00Z').getTime();
DB['plan/b_2026-12-17'] = { pid: 'b', a: 'gi' }; fcm.length = 0; let n = await W._test.morningPoll(env);
ok(n === 2 && fcm.some(m => m.token === 'T1' && m.webpush.notification.title === 'Сегодня тренировка в 18:30') && fcm.some(m => m.token === 'T3' && m.webpush.notification.title === 'Training today at 20:00') && !fcm.some(m => m.token === 'T2'), 'poll: Ali RU, Ind EN 20:00, Bek answered');
// напоминание об оплате: Али — до 19.12 (2 дня), но уже отметил «Я оплатил» → нет; индивидуальный без пакета → да
DB['payreq/a'].st = 'sent'; fcm.length = 0; n = await W._test.payReminder(env);
ok(n === 1 && fcm[0].token === 'T3' && /package is used up/.test(fcm[0].webpush.notification.body), 'pay reminder: only Ind (Ali already claimed) ' + JSON.stringify(fcm.map(m => [m.token, m.webpush.notification.body])));
DB['payreq/a'].st = 'ok'; fcm.length = 0; n = await W._test.payReminder(env); ok(fcm.some(m => m.token === 'T1' && m.webpush.notification.body === 'Абонемент заканчивается через 2 дня (19.12). Нужно оплатить'), 'pay reminder Ali 2 days');
// итоги месяца: 31 декабря 23:59 в Стамбуле = 20:59 UTC
{ const run = async at => { let p; fcm.length = 0; await W.default.scheduled({ cron: '59 20 28-31 * *', scheduledTime: new Date(at).getTime() }, env, { waitUntil: x => { p = x; } }); await p; };
DB['people/e'] = { name: 'Элита', uid: 'u5' }; DB['private/e'] = { g: 'e' };
[['a', '01', 1], ['a', '03', 1], ['b', '01', 1], ['x', '01', 1], ['x', '03', 1], ['x', '05', 1], ['e', '01', 1], ['e', '03', 1], ['e', '05', 1], ['e', '08', 1], ['b', '31', 1, 'pending']].forEach(([pid, d, s, st]) => { DB['att/' + pid + '_2026-12-' + d] = { pid, d: '2026-12-' + d, s, st: st || 'ok', by: 'coach' }; });
DB['att/b_2026-11-05'] = { pid: 'b', d: '2026-11-05', s: 1, st: 'ok' }; DB['att/b_2027-01-02'] = { pid: 'b', d: '2027-01-02', s: 1, st: 'ok' };
await run('2026-12-30T20:59:00Z'); ok(fcm.length === 0, 'month: 30 December, nothing');
await run('2026-12-31T20:59:00Z'); const x = fcm[0] && fcm[0].webpush.notification; ok(fcm.length === 1 && fcm[0].token === 'TC' && x.title === 'Итоги декабря: кому скидка' && x.body === '1. Без аккаунта (3 из 14)\n2. Али (2 из 14)\nЖдут подтверждения отметок: 1, места могут измениться', 'month: only the coach ' + JSON.stringify(x));
await run('2026-12-31T20:59:00Z'); ok(fcm.length === 0, 'month: no repeat'); }
// автоподбор: чт 31.12.2026 9:00 = 6:00 UTC
{ const cron = async (c, at) => { Date.now = () => new Date(at).getTime(); fcm.length = 0; let p = null; await W.default.scheduled({ cron: c, scheduledTime: new Date(at).getTime() }, env, { waitUntil: x => { p = x; } }); if (p) await p; Date.now = realNow; };
const sent = () => fcm.map(m => m.token + ':' + m.webpush.notification.title).sort().join(','), PK = '0 6 * * TUE,THU,SAT';
Object.assign(DB['people/a'], { w: 80, belt: 'Синий' }); Object.assign(DB['people/b'], { w: 82, belt: 'Синий' }); DB['people/coach'] = { name: 'Тренер К', w: 85, belt: 'Коричневый' }; DB['fights/state'] = { v: JSON.stringify({ fmt: 'nogi', ex: ['a', 'b'] }) }; delete DB['challenges/c1']; delete DB['people/e'];
await cron(PK, '2026-12-30T06:00:00Z'); ok(!DB['coach/picks'] && !fcm.length, 'picks: Wednesday, nothing');
await cron(PK, '2026-12-31T06:00:00Z'); const pk = DB['coach/picks']; ok(pk.d === '2026-12-31' && JSON.stringify(pk.p) === '[{"a":"a","b":"b","f":"nogi"}]' && sent() === 'TC:Суперсхватки на сегодня' && /^Али — Бек\n/.test(fcm[0].webpush.notification.body), 'picks: pair saved, only coach told ' + JSON.stringify(fcm.map(m => m.webpush.notification.body)));
await cron(PK, '2026-12-31T06:00:30Z'); ok(!fcm.length, 'picks: no repeat');
await cron('1 6 * * TUE,THU,SAT', '2026-12-31T06:01:00Z'); ok(fcm.some(m => m.token === 'T1' && /Сегодня тренировка/.test(m.webpush.notification.title)), 'poll runs from the new schedule');
const o = '2026-12-31_a_b', K = 'offers/' + o; DB[K] = { d: '2026-12-31', a: 'a', b: 'b', f: 'nogi', st: 'sent', ra: '', rb: '', at: 1, till: 2 };
fcm.length = 0; await call('offer', o); ok(sent() === 'T1:Сегодня суперсхватка,T2:Bugün süper maç', 'offer → both in their language ' + sent());
fcm.length = 0; await call('offer', o); ok(!fcm.length, 'offer: no repeat');
await cron('0 14 * * TUE,THU,SAT', '2026-12-31T14:00:00Z'); ok(sent() === 'TC:Ещё не ответили' && /Али \(схватка с Бек\)\nБек/.test(fcm[0].webpush.notification.body), '17:00: who is silent');
DB[K].ra = 'y'; fcm.length = 0; await call('offer', o); ok(sent() === 'TC:Есть согласие' && !DB['challenges/of_' + o], 'one yes: coach only, no fight yet');
DB[K].rb = 'y'; fcm.length = 0; await call('offer', o); const c = DB['challenges/of_' + o]; ok(sent() === 'T1:Схватка подтверждена,T2:Maç onaylandı,TC:Схватка подтверждена' && c.st === 'approved' && c.fd === '2026-12-31' && c.f === 'nogi' && DB[K].cr === 1 && DB[K].ra === 'y' && DB[K].d === '2026-12-31', 'both yes: fight confirmed ' + sent());
fcm.length = 0; await call('chal', 'of_' + o); ok(!fcm.length, 'no second message about the same fight');
Object.assign(c, { st: 'withdrawn', by: 'b', why: 'травма', wst: 'approved' }); fcm.length = 0; await call('chal', 'of_' + o); ok(sent() === 'T1:Соперник отказался,TC:Отказ от схватки', 'withdrawal after confirmation works as before');
DB[K].cr = 0; DB['ntf/offer_' + o] = { st: 'sent.y.' }; await call('offer', o); ok(DB['challenges/of_' + o].st === 'withdrawn', 'withdrawn fight is never re-created');
const o2 = '2026-12-31_coach_a', K2 = 'offers/' + o2; DB[K2] = { d: '2026-12-31', a: 'coach', b: 'a', f: 'gi', st: 'sent', ra: 'y', rb: '' }; fcm.length = 0; await call('offer', o2); ok(sent() === 'T1:Сегодня суперсхватка', 'pair with coach: only the student is asked');
DB[K2].rb = 'n'; fcm.length = 0; await call('offer', o2); ok(sent() === 'TC:Отказ от схватки', 'refusal → coach'); }
Date.now = realNow;
r = await W.default.fetch(new Request('https://w.dev/notify', { method: 'OPTIONS', headers: { Origin: 'https://coach-vaagapov.github.io' } }), env); ok(r.status === 204 && r.headers.get('Access-Control-Allow-Headers').includes('Authorization'), 'preflight');
process.exit(bad ? 1 : 0);
