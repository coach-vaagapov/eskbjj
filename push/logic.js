// Чистая логика уведомлений (без обращения к базе) — её проверяют тесты.
const TZ = 'Europe/Istanbul';
const pad = n => String(n).padStart(2, '0');
// дата и время в Стамбуле
function nowIst(d) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short' }).formatToParts(d || new Date());
  const g = t => (p.find(x => x.type === t) || {}).value;
  const wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[g('weekday')];
  return { date: g('year') + '-' + g('month') + '-' + g('day'), hour: +g('hour') % 24, wd };
}
const parse = k => { const p = k.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); };
const dkey = d => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
function addMonth(k) { const p = k.split('-').map(Number), last = new Date(Date.UTC(p[0], p[1] + 1, 0)).getUTCDate(); return dkey(new Date(Date.UTC(p[0], p[1], Math.min(p[2], last)))); }
const days = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const GRP_DAYS = [2, 4, 6], IND_DAYS = [2, 4], PAY_WARN = 3, PKG_WARN = 1;
// остаток пакета индивидуальных (как в приложении): пропуск −1, каждые 2 пропуска подряд по расписанию −1
function pkgLeft(priv, att) {
  const pays = priv.pays || [], pk = pays.filter(p => p.n), first = pk.reduce((a, p) => !a || p.d < a ? p.d : a, ''), since = [priv.ps || '', first].filter(Boolean).sort()[0] || '';
  const marks = att.filter(a => (a.st || 'ok') === 'ok' && a.d >= since).sort((a, b) => a.d.localeCompare(b.d));
  const near = (a, b) => { const d = parse(a); d.setUTCDate(d.getUTCDate() + 1); const e = parse(b); while (d < e) { if (IND_DAYS.includes(d.getUTCDay())) return false; d.setUTCDate(d.getUTCDate() + 1); } return true; };
  let att1 = 0, charged = 0, run = 0, prev = null; const flush = () => { charged += Math.ceil(run / 2); run = 0; };
  marks.forEach(a => { if (a.s) { flush(); att1++; } else { if (run && prev && !prev.s && near(prev.d, a.d)) run++; else { flush(); run = 1; } } prev = a; }); flush();
  return pk.reduce((x, p) => x + (+p.n || 0), 0) - att1 - charged;
}
// нужно ли напомнить об оплате: null или {kind, n, until}
function payDue(person, priv, att, today) {
  if (person.prog === 'ind') { const left = pkgLeft(priv, att || []); return left <= PKG_WARN ? { kind: 'ind', n: left } : null; }
  if ((priv.g || 'o') === 'e') return null;
  const paid = (priv.pays || []).filter(p => !p.n).reduce((a, p) => p.d > a ? p.d : a, '');
  if (!paid) return { kind: 'none' };
  const until = addMonth(paid), n = days(today, until);
  return n <= PAY_WARN ? { kind: 'grp', n, until } : null;
}
/* итоги месяца по посещаемости: первые два места среди групповых учеников, без Элиты и индивидуальных.
   Считается как рейтинг в приложении: подтверждённые посещения в дни тренировок, при равенстве выше тот, у кого меньше пропусков.
   Полное равенство — общее место, поэтому имён может быть больше двух. pend — сколько отметок тренер ещё не подтвердил. */
const lastOfMonth = k => { const p = k.split('-').map(Number); return dkey(new Date(Date.UTC(p[0], p[1], 0))) === k; };
function monthTop(people, priv, att, ym) {
  const days = []; for (let d = parse(ym + '-01'); dkey(d).slice(0, 7) === ym; d.setUTCDate(d.getUTCDate() + 1)) if (GRP_DAYS.includes(d.getUTCDay())) days.push(dkey(d));
  const set = new Set(days), rows = {}; let pend = 0;
  people.forEach(p => { if (p._id !== 'coach' && p.prog !== 'ind' && ((priv[p._id] || {}).g || 'o') !== 'e') rows[p._id] = { id: p._id, name: p.name || '—', ok: new Set(), no: new Set() }; });
  att.forEach(a => { const r = rows[a.pid]; if (!r || String(a.d).slice(0, 7) !== ym) return; const st = a.st || 'ok';
    if (st === 'pending') pend++; else if (st === 'ok') { if (!a.s) r.no.add(a.d); else if (set.has(a.d)) r.ok.add(a.d); } });
  const all = Object.values(rows).map(r => ({ id: r.id, name: r.name, ok: r.ok.size, no: r.no.size })).filter(r => r.ok > 0).sort((a, b) => b.ok - a.ok || a.no - b.no || a.name.localeCompare(b.name, 'ru'));
  all.forEach((r, i) => { const q = all[i - 1]; r.place = q && q.ok === r.ok && q.no === r.no ? q.place : i + 1; });
  return { M: days.length, pend, top: all.filter(r => r.place <= 2) };
}
const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const isTrainDay = (person, wd) => (person.prog === 'ind' ? IND_DAYS : GRP_DAYS).includes(wd);
const fmt = k => { const p = k.split('-'); return p[2] + '.' + p[1]; };
const dRu = n => { n = Math.abs(n); const a = n % 10, b = n % 100; return n + ' ' + (a === 1 && b !== 11 ? 'день' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'дня' : 'дней'); };
const T = {
  ru: {
    msg_c: 'Сообщение от тренера', bc: 'Рассылка от тренера',
    ch_in: n => ['Вызов на схватку', n + ' вызывает тебя на схватку'], ch_acc: n => ['Вызов принят', n + ' принял твой вызов. Ждём подтверждения тренера'],
    ch_dec: n => ['Вызов отклонён', n + ' отклонил твой вызов'], ch_ok: n => ['Схватка подтверждена', 'Тренер подтвердил схватку с ' + n], ch_rej: n => ['Схватка отклонена', 'Тренер отклонил схватку с ' + n],
    ch_wd: n => ['Соперник отказался', n + ' отказался от схватки с тобой. Тебе +1 очко'],
    att_ok: d => ['Отметка подтверждена', 'Тренер подтвердил отметку за ' + d], att_rej: d => ['Отметка отклонена', 'Тренер не подтвердил отметку за ' + d],
    link_ok: ['Профиль подтверждён', 'Тренер подтвердил твой профиль. Приложение открыто'],
    pay_ok: ['Оплата подтверждена', 'Тренер подтвердил оплату'], pay_rej: ['Оплата не подтверждена', 'Тренер не подтвердил оплату. Напиши ему в чат'],
    req_ok: ['Индивидуальные занятия', 'Тренер перевёл тебя на индивидуальные занятия'], req_rej: ['Индивидуальные занятия', 'Тренер отклонил заявку на индивидуальные'],
    poll: h => ['Сегодня тренировка в ' + h, 'Будешь сегодня в зале? Gi или No-Gi? Ответь в приложении'],
    due: D => ['Оплата абонемента', D.kind === 'ind' ? (D.n > 0 ? 'В пакете осталось занятий: ' + D.n + '. Нужно оплатить новый пакет' : 'Пакет занятий закончился. Нужно оплатить новый пакет') : D.kind === 'none' ? 'Оплаты ещё не было. Нужно оплатить абонемент' : D.n > 0 ? 'Абонемент заканчивается через ' + dRu(D.n) + ' (' + fmt(D.until) + '). Нужно оплатить' : D.n === 0 ? 'Абонемент заканчивается сегодня. Нужно оплатить' : 'Абонемент закончился ' + dRu(-D.n) + ' назад. Нужно оплатить'],
    // тренеру
    c_msg: n => n, c_ch: (a, b) => ['Новый вызов', a + ' вызвал ' + b], c_acc_me: n => ['Вызов принят', n + ' принял ваш вызов. Схватка подтверждена'], c_gone: n => ['Аккаунт удалён', n + ' удалил свою учётную запись. Карточка и история остались в журнале'], c_dec_me: n => ['Вызов отклонён', n + ' отказался от вашего вызова'], c_ch_me: a => ['Вам вызов', a + ' вызывает вас на схватку'], c_acc: (a, b) => ['Нужно подтвердить схватку', b + ' принял вызов: ' + a + ' — ' + b],
    c_wd: (a, b, r) => ['Отказ от схватки', a + ' отказался от схватки с ' + b + (r ? '. Причина: ' + r : '')], c_att: (n, s) => ['Отметка ученика', n + (s ? ': был на тренировке' : ': не был на тренировке')],
    c_link: n => ['Новый аккаунт', n + ' выбрал свой профиль. Нужно подтвердить'], c_join: n => ['Новая анкета', n + ' хочет записаться на тренировки'],
    c_month: (ym, R) => ['Итоги ' + MON[+ym.slice(5) - 1] + ': кому скидка', (R.top.length ? R.top.map(r => r.place + '. ' + r.name + ' (' + r.ok + ' из ' + R.M + ')').join('\n') : 'Подтверждённых посещений за месяц нет') + (R.pend ? '\nЖдут подтверждения отметок: ' + R.pend + ', места могут измениться' : '')],
    of_in: (n, f) => ['Сегодня суперсхватка', 'Соперник: ' + n + ', ' + f + '. Придёшь и будешь бороться? Ответь в приложении'],
    of_ok: n => ['Схватка подтверждена', 'Сегодня ты борешься с ' + n + '. Оба согласились'], of_no: n => ['Схватки сегодня не будет', n + ' не сможет сегодня бороться'], of_off: n => ['Схватка отменена', 'Тренер отменил сегодняшнюю схватку с ' + n],
    c_pick: (P, A) => ['Суперсхватки на сегодня', P.length ? P.join('\n') + '\nОткройте «Схватки» и отправьте спортсменам' + (A.length ? '. Уже договорились: ' + A.join('; ') : '') : A.length >= 2 ? 'Подбор не нужен, уже договорились: ' + A.join('; ') : 'Сегодня не удалось составить пару: нет свободных спортсменов'],
    c_of_y: (a, b) => ['Есть согласие', a + ' придёт и будет бороться. Ждём ответ: ' + b], c_of_no: (a, b) => ['Отказ от схватки', a + ' не сможет сегодня бороться с ' + b + '. Можно выбрать другую пару'],
    c_of_ok: (a, b) => ['Схватка подтверждена', a + ' — ' + b + '. Оба придут и будут бороться'], c_late: l => ['Ещё не ответили', l.join('\n')],
    c_pay: n => ['Отметка об оплате', n + ' отметил, что оплатил. Нужно подтвердить'], c_req: n => ['Заявка на индивидуальные', n + ' хочет перейти на индивидуальные'],
  },
  en: {
    msg_c: 'Message from the coach', bc: 'Message from the coach to everyone',
    ch_in: n => ['Challenge', n + ' challenges you to a fight'], ch_acc: n => ['Challenge accepted', n + ' accepted your challenge. Waiting for the coach'],
    ch_dec: n => ['Challenge declined', n + ' declined your challenge'], ch_ok: n => ['Fight confirmed', 'The coach confirmed the fight with ' + n], ch_rej: n => ['Fight rejected', 'The coach rejected the fight with ' + n],
    ch_wd: n => ['Opponent withdrew', n + ' withdrew from the fight with you. You get +1 point'],
    att_ok: d => ['Mark confirmed', 'The coach confirmed your mark for ' + d], att_rej: d => ['Mark rejected', 'The coach did not confirm your mark for ' + d],
    link_ok: ['Profile confirmed', 'The coach confirmed your profile. The app is open'],
    pay_ok: ['Payment confirmed', 'The coach confirmed your payment'], pay_rej: ['Payment not confirmed', 'The coach did not confirm your payment. Write to him in the chat'],
    req_ok: ['Individual sessions', 'The coach moved you to individual sessions'], req_rej: ['Individual sessions', 'The coach declined your request'],
    poll: h => ['Training today at ' + h, 'Are you coming today? Gi or No-Gi? Answer in the app'],
    of_in: (n, f) => ['Superfight today', 'Opponent: ' + n + ', ' + f + '. Will you come and fight? Answer in the app'],
    of_ok: n => ['Fight confirmed', 'Today you fight ' + n + '. You both agreed'], of_no: n => ['No fight today', n + ' cannot fight today'], of_off: n => ['Fight cancelled', "The coach cancelled today's fight with " + n],
    due: D => ['Membership payment', D.kind === 'ind' ? (D.n > 0 ? 'Sessions left in your package: ' + D.n + '. Please pay for a new package' : 'Your package is used up. Please pay for a new package') : D.kind === 'none' ? 'No payment yet. Please pay for your membership' : D.n > 0 ? 'Your membership ends in ' + D.n + ' day' + (D.n === 1 ? '' : 's') + ' (' + fmt(D.until) + '). Please pay' : D.n === 0 ? 'Your membership ends today. Please pay' : 'Your membership ended ' + (-D.n) + ' day' + (D.n === -1 ? '' : 's') + ' ago. Please pay'],
  },
  tr: {
    msg_c: 'Antrenörden mesaj', bc: 'Antrenörden herkese mesaj',
    ch_in: n => ['Meydan okuma', n + ' sana meydan okuyor'], ch_acc: n => ['Meydan okuma kabul edildi', n + ' meydan okumanı kabul etti. Antrenör onayı bekleniyor'],
    ch_dec: n => ['Meydan okuma reddedildi', n + ' meydan okumanı reddetti'], ch_ok: n => ['Maç onaylandı', 'Antrenör ' + n + ' ile maçı onayladı'], ch_rej: n => ['Maç reddedildi', 'Antrenör ' + n + ' ile maçı reddetti'],
    ch_wd: n => ['Rakip vazgeçti', n + ' seninle maçtan vazgeçti. +1 puan aldın'],
    att_ok: d => ['İşaret onaylandı', 'Antrenör ' + d + ' işaretini onayladı'], att_rej: d => ['İşaret reddedildi', 'Antrenör ' + d + ' işaretini onaylamadı'],
    link_ok: ['Profil onaylandı', 'Antrenör profilini onayladı. Uygulama açık'],
    pay_ok: ['Ödeme onaylandı', 'Antrenör ödemeni onayladı'], pay_rej: ['Ödeme onaylanmadı', 'Antrenör ödemeyi onaylamadı. Sohbetten ona yaz'],
    req_ok: ['Bireysel dersler', 'Antrenör seni bireysel derslere geçirdi'], req_rej: ['Bireysel dersler', 'Antrenör isteğini reddetti'],
    poll: h => ['Bugün antrenman saat ' + h, 'Bugün gelecek misin? Gi mi No-Gi mi? Uygulamada cevapla'],
    of_in: (n, f) => ['Bugün süper maç', 'Rakip: ' + n + ', ' + f + '. Gelip maç yapacak mısın? Uygulamada cevapla'],
    of_ok: n => ['Maç onaylandı', 'Bugünkü rakibin: ' + n + '. İkiniz de kabul ettiniz'], of_no: n => ['Bugün maç yok', n + ' bugün maç yapamıyor'], of_off: n => ['Maç iptal edildi', 'Antrenör bugünkü maçı iptal etti. Rakip: ' + n],
    due: D => ['Üyelik ödemesi', D.kind === 'ind' ? (D.n > 0 ? 'Paketinde kalan ders: ' + D.n + '. Yeni paket için ödeme yap' : 'Ders paketin bitti. Yeni paket için ödeme yap') : D.kind === 'none' ? 'Henüz ödeme yok. Üyelik ödemesi yap' : D.n > 0 ? 'Üyeliğin ' + D.n + ' gün sonra bitiyor (' + fmt(D.until) + '). Ödeme yap' : D.n === 0 ? 'Üyeliğin bugün bitiyor. Ödeme yap' : 'Üyeliğin ' + (-D.n) + ' gün önce bitti. Ödeme yap'],
  },
};
const tr = (lang, key, ...a) => { const L = T[lang] || T.ru, v = L[key] !== undefined ? L[key] : T.ru[key]; return typeof v === 'function' ? v(...a) : v; };
const cut = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
// какое уведомление и кому отправить, когда меняется вызов
function chalEvents(b, a, name) {
  const out = [], st0 = b ? b.st : '', st = a ? a.st : '';
  if (!a || st === st0) return out;
  const coachIs = id => id === 'coach';
  if (st === 'sent') { if (coachIs(a.to)) out.push({ to: 'coach', c: ['c_ch_me', name(a.from)] }); else if (coachIs(a.from)) out.push({ to: a.to, s: ['ch_in', name(a.from)] }); else { out.push({ to: a.to, s: ['ch_in', name(a.from)] }); out.push({ to: 'coach', c: ['c_ch', name(a.from), name(a.to)] }); } }
  else if (st === 'approved' && coachIs(a.from) && st0 === 'sent') out.push({ to: 'coach', c: ['c_acc_me', name(a.to)] }); // ученик принял вызов тренера
  else if (st === 'declined' && coachIs(a.from)) out.push({ to: 'coach', c: ['c_dec_me', name(a.to)] });
  else if (st === 'accepted') { out.push({ to: a.from, s: ['ch_acc', name(a.to)] }); out.push({ to: 'coach', c: ['c_acc', name(a.from), name(a.to)] }); }
  else if (st === 'declined') out.push({ to: a.from, s: ['ch_dec', name(a.to)] });
  else if (st === 'approved') { out.push({ to: a.from, s: ['ch_ok', name(a.to)] }); out.push({ to: a.to, s: ['ch_ok', name(a.from)] }); }
  else if (st === 'rejected') { out.push({ to: a.from, s: ['ch_rej', name(a.to)] }); out.push({ to: a.to, s: ['ch_rej', name(a.from)] }); }
  else if (st === 'withdrawn' && a.by) { const op = a.from === a.by ? a.to : a.from; out.push({ to: op, s: ['ch_wd', name(a.by)] }); out.push({ to: 'coach', c: ['c_wd', name(a.by), name(op), cut(a.why, 80)] }); }
  return out.filter(x => x.c || !coachIs(x.to));
}
/* предложенная тренером схватка на сегодня: что изменилось и кому сказать.
   Состояние — «st.ra.rb»: ra и rb — ответы двоих ('' — ждём, y — придёт, n — не сможет) */
const offerState = o => [o.st, o.ra || '', o.rb || ''].join('.');
function offerEvents(prev, o, name) {
  const out = [], q = String(prev || '..').split('.'), f = o.f === 'nogi' ? 'No-Gi' : 'Gi', S = [[o.a, o.b, o.ra, q[1], o.rb], [o.b, o.a, o.rb, q[2], o.ra]], both = o.ra === 'y' && o.rb === 'y';
  if (o.st === 'off') { if (q[0] === 'sent') S.forEach(x => { if (x[2] !== 'n' && x[4] !== 'n') out.push({ to: x[0], s: ['of_off', name(x[1])] }); }); }
  else if (both) { if (!(q[1] === 'y' && q[2] === 'y')) { S.forEach(x => out.push({ to: x[0], s: ['of_ok', name(x[1])] })); out.push({ to: 'coach', c: ['c_of_ok', name(o.a), name(o.b)] }); } }
  else S.forEach(([me, op, ans, was, opAns]) => {
    if (!prev && !ans) out.push({ to: me, s: ['of_in', name(op), f] });
    if (me === 'coach' || !ans || ans === was) return;
    if (ans === 'n') { out.push({ to: 'coach', c: ['c_of_no', name(me), name(op)] }); if (opAns !== 'n') out.push({ to: op, s: ['of_no', name(me)] }); }
    else if (opAns !== 'n') out.push({ to: 'coach', c: ['c_of_y', name(me), name(op)] });
  });
  return out.filter(x => x.c || x.to !== 'coach');
}
module.exports = { offerState, offerEvents,  lastOfMonth, monthTop, nowIst, addMonth, days, pkgLeft, payDue, isTrainDay, tr, cut, chalEvents, T, GRP_DAYS, IND_DAYS };
