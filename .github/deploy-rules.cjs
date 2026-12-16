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
(async () => {
  const src = fs.readFileSync('firestore.rules', 'utf8');
  const cur = await rules.getFirestoreRuleset().catch(() => null);
  if (cur && cur.source && cur.source[0] && cur.source[0].content === src) {
    console.log('В Firebase уже эти же правила, ничего не меняю.');
    return;
  }
  const r = await rules.releaseFirestoreRulesetFromSource(src);
  console.log('Правила опубликованы в Firebase:', r.name, r.createTime);
})().catch((e) => { console.error('Не получилось опубликовать правила:', e.message || e); process.exit(1); });
