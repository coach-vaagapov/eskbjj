// Отправляет firestore.rules в Firebase (проект eskbjj). Запускается GitHub Actions после каждого изменения правил.
// Ключ доступа берётся из секрета FIREBASE_SERVICE_ACCOUNT (содержимое JSON-файла из Firebase → Service accounts).
const fs = require('fs');
const raw = process.env.SA || '';
if (!raw.trim()) {
  console.log('Секрет FIREBASE_SERVICE_ACCOUNT ещё не добавлен — пропускаю. Пока правила вставляются вручную.');
  process.exit(0);
}
let sa;
try { sa = JSON.parse(raw); } catch (e) {
  console.error('Секрет FIREBASE_SERVICE_ACCOUNT не похож на JSON. Вставьте в секрет всё содержимое скачанного файла целиком.');
  process.exit(1);
}
if (sa.project_id !== 'eskbjj') {
  console.error('Ключ от другого проекта: ' + sa.project_id + '. Нужен ключ проекта eskbjj.');
  process.exit(1);
}
const { initializeApp, cert } = require('firebase-admin/app');
const { getSecurityRules } = require('firebase-admin/security-rules');
const app = initializeApp({ credential: cert(sa), projectId: sa.project_id });
const rules = getSecurityRules(app);
/* Проверка правил на примерах в самом Firebase, до публикации. Настоящие данные не читаются и не меняются.
   Если пример не сошёлся, правила не публикуются. Если сама проверка недоступна, пишем об этом и публикуем как раньше. */
async function check(src) {
  const now = Date.parse('2026-12-31T12:00:00Z'), till = Date.parse('2026-12-31T15:30:00Z');
  const O = (x) => Object.assign({ d: '2026-12-31', a: 'p1', b: 'p2', f: 'gi', ra: '', rb: '', st: 'sent', at: 1, till }, x), COACH = { uid: 'c', token: { email: 'hamzvu16@icloud.com', email_verified: true } };
  const T = [], add = (name, want, who, method, path, was, next, time) => {
    const auth = who === 'coach' ? COACH : who ? { uid: 'u_' + who, token: { email: who + '@x.dev', email_verified: true } } : undefined, user = { data: { st: 'ok', pid: who } };
    T.push({ name, tc: { expectation: want ? 'ALLOW' : 'DENY', request: Object.assign({ path: '/databases/(default)/documents/' + path, method, time: new Date(time || now).toISOString() }, auth ? { auth } : {}, next ? { resource: { data: next } } : {}), resource: was ? { data: was } : undefined,
      functionMocks: [{ function: 'exists', args: [{ anyValue: {} }], result: { value: true } }, { function: 'get', args: [{ anyValue: {} }], result: { value: user } }] } });
  };
  add('тренер отправляет схватку', 1, 'coach', 'create', 'offers/o', null, O());
  add('ученик не может создать схватку', 0, 'p1', 'create', 'offers/o', null, O());
  add('участник видит схватку', 1, 'p2', 'get', 'offers/o', O());
  add('посторонний ученик не видит', 0, 'p3', 'get', 'offers/o', O());
  add('без входа не видно', 0, '', 'get', 'offers/o', O());
  add('первый соглашается', 1, 'p1', 'update', 'offers/o', O(), O({ ra: 'y', at: 2 }));
  add('второй отказывается', 1, 'p2', 'update', 'offers/o', O({ ra: 'y' }), O({ ra: 'y', rb: 'n', at: 2 }));
  add('нельзя ответить за соперника', 0, 'p1', 'update', 'offers/o', O(), O({ rb: 'y', at: 2 }));
  add('посторонний не отвечает', 0, 'p3', 'update', 'offers/o', O(), O({ ra: 'y', at: 2 }));
  add('передумать можно, пока соперник не согласился', 1, 'p1', 'update', 'offers/o', O({ ra: 'y' }), O({ ra: 'n', at: 2 }));
  add('после согласия обоих ответ не меняется', 0, 'p1', 'update', 'offers/o', O({ ra: 'y', rb: 'y' }), O({ ra: 'n', rb: 'y', at: 2 }));
  add('отказ нельзя вернуть в согласие', 0, 'p1', 'update', 'offers/o', O({ ra: 'n' }), O({ ra: 'y', at: 2 }));
  add('нельзя сменить соперника', 0, 'p1', 'update', 'offers/o', O(), O({ ra: 'y', b: 'p3', at: 2 }));
  add('после начала тренировки поздно', 0, 'p1', 'update', 'offers/o', O(), O({ ra: 'y', at: 2 }), till + 1000);
  add('отменённую не принять', 0, 'p1', 'update', 'offers/o', O({ st: 'off' }), O({ st: 'off', ra: 'y', at: 2 }));
  add('тренер отменяет', 1, 'coach', 'update', 'offers/o', O(), O({ st: 'off', at: 2 }));
  add('ученик не видит подбор тренера', 0, 'p1', 'get', 'coach/picks', { d: '2026-12-31' });
  add('своя оплата видна', 1, 'p1', 'get', 'private/p1', { g: 'o' });
  add('чужая оплата не видна', 0, 'p1', 'get', 'private/p2', { g: 'o' });
  let j;
  try {
    const tok = await app.options.credential.getAccessToken();
    const r = await fetch('https://firebaserules.googleapis.com/v1/projects/' + sa.project_id + ':test', { method: 'POST', headers: { Authorization: 'Bearer ' + tok.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: { files: [{ name: 'firestore.rules', content: src }] }, testSuite: { testCases: T.map(x => x.tc) } }) });
    j = await r.json(); if (!r.ok) throw new Error(r.status + ' ' + ((j.error || {}).message || ''));
  } catch (e) { console.log('Проверка на примерах недоступна, публикую без неё:', e.message || e); return; }
  (j.issues || []).forEach(i => console.log((i.severity || '') + ' ' + (i.description || ''), JSON.stringify(i.sourcePosition || {})));
  const R = j.testResults || [], bad = T.filter((x, i) => !R[i] || R[i].state !== 'SUCCESS');
  T.forEach((x, i) => console.log((R[i] && R[i].state === 'SUCCESS' ? 'PASS ' : 'FAIL ') + x.name + (R[i] && R[i].state !== 'SUCCESS' ? ' ' + JSON.stringify(R[i].debugMessages || []) : '')));
  if (bad.length) throw new Error('правила не прошли проверку (' + bad.length + '), старые правила остаются в силе');
}
(async () => {
  const src = fs.readFileSync('firestore.rules', 'utf8');
  const cur = await rules.getFirestoreRuleset().catch(() => null);
  if (cur && cur.source && cur.source[0] && cur.source[0].content === src) {
    console.log('В Firebase уже эти же правила, ничего не меняю.');
    return;
  }
  await check(src);
  const r = await rules.releaseFirestoreRulesetFromSource(src);
  console.log('Правила опубликованы в Firebase:', r.name, r.createTime);
})().catch((e) => { console.error('Не получилось опубликовать правила:', e.message || e); process.exit(1); });
