/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone. */
/**
 * Arkusz „Quizy” – wyniki i ranking dla wszystkich quizów.
 *
 * Każdy quiz (QUIZ_ID w pytania.js) ma własną kartę, tworzoną automatycznie.
 * JEDEN WIERSZ = JEDEN GRACZ w jednej grze:
 *   Kod gry | Data | Pseudonim | Wynik | Poprawne | Postęp | 1 … N | Śr. czas [s] | (ukryte ID)
 *   Kolumny 1 … N: punkty za pytanie — zielone = dobrze, czerwone 0 = źle, puste = brak odpowiedzi.
 * Karta „Spis” zawiera listę quizów, karta „Gry” – wszystkie gry założone przez prowadzącego.
 *
 * Grę zakłada tylko prowadzący (panel + HASŁO poniżej). Odpowiedzi do nieistniejącej,
 * zakończonej lub wygasłej gry są odrzucane.
 *
 * Wklej do: Arkusz „Quizy” → Rozszerzenia → Apps Script → Code.gs
 * Wdróż: Wdróż → Zarządzaj wdrożeniami → (ołówek) → Wersja: Nowa wersja → Wdróż
 *        (pierwszy raz: Nowe wdrożenie → Aplikacja internetowa, Wykonaj jako: Ja, Dostęp: Każdy)
 */
// ▼▼▼ USTAW WŁASNE HASŁO PROWADZĄCEGO (wpisujesz je w panelu przy zakładaniu gry) ▼▼▼
const HASLO = 'ZMIEN_MNIE';
const GAME_HOURS = 3;            // ile godzin gra przyjmuje odpowiedzi, jeśli nie zakończysz jej wcześniej

const INDEX_SHEET = 'Spis';
const GAMES_SHEET = 'Gry';
const GRADES_SHEET = 'Oceny';
const SCALE_SHEET = 'Skala ocen';
const SETS_SHEET = 'Zestawy';
const SYSTEM_SHEETS = [INDEX_SHEET, GAMES_SHEET, GRADES_SHEET, SCALE_SHEET, SETS_SHEET];
// Baza pytań z testu na licencję (arkusz „Wynik test licencja”, karta „Baza”) – źródło dla generatora testów.
const BAZA_ID = '1l2LTKez0BdKt-kFGINfKYqGGX_YqJKQap_4ir7upme0';
const BAZA_SHEET = 'Baza';
const MAX_Q = 50;
const FIXED = ['Kod gry', 'Data', 'Pseudonim', 'Wynik', 'Poprawne', 'Postęp']; // kolumny A–F
const Q0 = FIXED.length + 1;                                                   // pierwsza kolumna pytań (G)

function clean_(v, max) { return String(v == null ? '' : v).replace(/[\r\n\t]/g, ' ').trim().slice(0, max); }

function quizName_(v) {
  const n = clean_(v, 50).replace(/[^\p{L}\p{N} \-–_.()]/gu, '').trim();
  if (!n || SYSTEM_SHEETS.indexOf(n) >= 0) throw new Error('Nieprawidłowa nazwa quizu');
  return n;
}

/** Liczba pytań zapisana w nagłówku karty (kolumny z numerami). */
function qCount_(s) {
  const h = s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0];
  return h.indexOf('Śr. czas [s]') - FIXED.length;
}

function createSheet_(ss, name, n) {
  const s = ss.insertSheet(name);
  const head = FIXED.concat(Array.from({ length: n }, (_, i) => i + 1), ['Śr. czas [s]', 'ID']);
  const W = head.length, idCol = W;
  s.getRange(1, 1, 1, W).setValues([head]).setFontWeight('bold').setBackground('#15171c').setFontColor('#ffffff');
  s.setFrozenRows(1);
  s.setFrozenColumns(3);
  s.getRange('A:A').setNumberFormat('@');
  s.getRange('B:B').setNumberFormat('dd.MM.yyyy HH:mm');
  s.setColumnWidth(1, 70); s.setColumnWidth(2, 120); s.setColumnWidth(3, 150);
  s.setColumnWidths(4, 3, 80);
  s.setColumnWidths(Q0, n, 46);
  s.getRange(1, Q0, 1, n).setHorizontalAlignment('center');
  s.hideColumns(idCol);

  const q = s.getRange(2, Q0, 999, n), a = s.getRange(2, Q0).getA1Notation();
  s.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(`=(${a}<>"")*(${a}=0)`)
      .setBackground('#f4c7c3').setFontColor('#a50e0e').setRanges([q]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(`=${a}>0`)
      .setBackground('#b7e1cd').setFontColor('#0d652d').setRanges([q]).build()
  ]);
  s.getRange(1, 1, s.getMaxRows(), W - 1).createFilter();   // filtr np. po kodzie gry

  let idx = ss.getSheetByName(INDEX_SHEET);
  if (!idx) {
    idx = ss.insertSheet(INDEX_SHEET, 0);
    idx.getRange(1, 1, 1, 3).setValues([['Quiz (nazwa karty)', 'Pytań', 'Utworzono']]).setFontWeight('bold');
    idx.setFrozenRows(1);
  }
  const listed = idx.getLastRow() > 1 ? idx.getRange(2, 1, idx.getLastRow() - 1, 1).getValues().map(r => String(r[0])) : [];
  if (listed.indexOf(name) < 0) idx.appendRow([name, n, new Date()]);
  return s;
}

function sheet_(name, create, n) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (s && s.getRange(1, 1).getValue() !== 'Kod gry') {     // karta w starym układzie → odłóż na bok
    s.setName((name + ' (stary układ)').slice(0, 99));
    s = null;
  }
  if (!s && create) s = createSheet_(ss, name, n);
  return s;
}

/* ---------- rejestr gier (karta „Gry”) ---------- */
const G = { code: 0, quiz: 1, label: 2, created: 3, until: 4, status: 5, players: 6, set: 7 };

function gamesSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(GAMES_SHEET);
  if (!s) {
    s = ss.insertSheet(GAMES_SHEET, Math.min(1, ss.getSheets().length));
    s.getRange(1, 1, 1, 8).setValues([['Kod gry', 'Quiz', 'Klasa / opis', 'Utworzono', 'Ważna do', 'Status', 'Graczy', 'Zestaw']])
      .setFontWeight('bold').setBackground('#15171c').setFontColor('#ffffff');
    s.setFrozenRows(1);
    s.getRange('A:A').setNumberFormat('@');
    s.getRange('D:E').setNumberFormat('dd.MM.yyyy HH:mm');
    s.setColumnWidth(2, 220); s.setColumnWidth(3, 140); s.setColumnWidths(4, 2, 130);
  }
  if (s.getRange(1, 8).getValue() !== 'Zestaw') s.getRange(1, 8).setValue('Zestaw').setFontWeight('bold').setBackground('#15171c').setFontColor('#ffffff');
  return s;
}

function findGame_(code) {
  const s = gamesSheet_(), last = s.getLastRow();
  if (last < 2 || !/^\d{4}(\d{2})?$/.test(code)) return null;
  const rows = s.getRange(2, 1, last - 1, 8).getValues();
  for (let i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][G.code]) === code) return { row: i + 2, r: rows[i], s };
  }
  return null;
}

/** 'active' | 'ended' | 'none' */
function gameState_(g, quiz) {
  if (!g || String(g.r[G.quiz]) !== quiz) return 'none';
  if (g.r[G.status] !== 'aktywna') return 'ended';
  if (new Date() > new Date(g.r[G.until])) return 'ended';
  return 'active';
}

// Ochrona przed zgadywaniem hasła: każda błędna próba czeka 3 s (bez blokowania prowadzącego).
function checkPin_(pin) {
  if (HASLO === 'ZMIEN_MNIE') throw new Error('Ustaw hasło prowadzącego w skrypcie (stała HASLO).');
  if (String(pin) !== HASLO) {
    Utilities.sleep(3000);
    throw new Error('Złe hasło prowadzącego.');
  }
}

function createGame_(d) {
  const quiz = quizName_(d.quiz), s = gamesSheet_();
  const used = s.getLastRow() > 1 ? s.getRange(2, 1, s.getLastRow() - 1, 1).getValues().map(r => String(r[0])) : [];
  let code;
  do { code = String(1000 + Math.floor(Math.random() * 9000)); } while (used.indexOf(code) >= 0 && used.length < 8990);
  const now = new Date(), until = new Date(now.getTime() + GAME_HOURS * 3600e3);
  s.appendRow([code, quiz, clean_(d.label, 40), now, until, 'aktywna', 0, clean_(d.set, 20)]);
  return { ok: true, code, until: until.toISOString() };
}

function endGame_(d) {
  const g = findGame_(clean_(d.code, 4));
  if (!g || String(g.r[G.quiz]) !== quizName_(d.quiz)) return { ok: false, reason: 'none' };
  g.s.getRange(g.row, G.status + 1).setValue('zakończona');
  g.s.getRange(g.row, G.until + 1).setValue(new Date());
  try { rebuildGrades_(); } catch (_) {}
  return { ok: true };
}

/** Zapis wyników gry na żywo (Firebase): jeden wiersz na gracza + wpis w „Gry”. Ponowny zapis tej samej gry nadpisuje jej wiersze. */
function liveSave_(d) {
  const name = quizName_(d.quiz), code = clean_(d.code, 6);
  if (!/^\d{6}$/.test(code)) return { ok: false, msg: 'Zły kod gry.' };
  const players = Array.isArray(d.players) ? d.players.slice(0, 200) : [];
  const s = sheet_(name, true, Math.max(1, Math.min(MAX_Q, Number(d.n) || 10)));
  const n = qCount_(s), W = FIXED.length + n + 1;
  // usuń poprzedni zapis tej gry (gdyby zapisywać drugi raz)
  for (let r = s.getLastRow(); r >= 2; r--) if (String(s.getRange(r, 1).getValue()) === code) s.deleteRow(r);
  const now = new Date();
  const rows = players.map(p => {
    const h = Array.from({ length: n }, (_, i) => { const v = Array.isArray(p.h) ? Number(p.h[i]) : -1; return v >= 0 ? Math.min(1500, v) : ''; });
    const secs = (Array.isArray(p.s) ? p.s : []).map(Number).filter(x => x >= 0);
    const answered = h.filter(x => x !== '').length;
    return [code, now, clean_(p.nick, 16), h.reduce((a, b) => a + (Number(b) || 0), 0), h.filter(x => Number(x) > 0).length,
      answered + '/' + n].concat(h, [secs.length ? Math.round(secs.reduce((a, b) => a + b, 0) / secs.length * 10) / 10 : '']);
  });
  if (rows.length) s.getRange(s.getLastRow() + 1, 1, rows.length, W).setValues(rows);
  const gs = gamesSheet_(), g = findGame_(code);
  const reg = [code, name, clean_(d.label, 40) + (d.label ? ' · ' : '') + 'na żywo', now, now, 'zakończona', rows.length];
  if (g) g.s.getRange(g.row, 1, 1, 7).setValues([reg]); else gs.appendRow(reg);
  try { rebuildGrades_(); } catch (_) {}
  return { ok: true, saved: rows.length };
}

function gameInfo_(g, quiz) {
  if (!g || String(g.r[G.quiz]) !== quiz) return null;
  return { label: String(g.r[G.label]), until: new Date(g.r[G.until]).toISOString(), state: gameState_(g, quiz) };
}

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (d.action === 'answer2') return json_(answer2_(d));
  if (d.action === 'self_q') return json_(selfQuestions_(d));
  const PIN_ACTIONS = ['create', 'end', 'live_save', 'bank', 'set_save', 'set_list', 'set_get', 'set_delete'];
  if (PIN_ACTIONS.indexOf(d.action) < 0) return json_(answer_(d));
  try { checkPin_(d.pin); }                       // poza blokadą: błędne hasło nie wstrzymuje zapisu odpowiedzi
  catch (err) { return json_({ ok: false, reason: 'error', msg: String(err.message || err) }); }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (d.action === 'create') return json_(createGame_(d));
    if (d.action === 'end') return json_(endGame_(d));
    if (d.action === 'live_save') return json_(liveSave_(d));
    if (d.action === 'bank') return json_(bank_());
    if (d.action === 'set_save') return json_(setSave_(d));
    if (d.action === 'set_list') return json_(setList_());
    if (d.action === 'set_get') return json_(setGet_(d.id));
    if (d.action === 'set_delete') return json_(setDelete_(d.id));
  } catch (err) {
    return json_({ ok: false, reason: 'error', msg: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function answer_(d, grade) {
  const name = quizName_(d.quiz);
  let res = { ok: true };
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const g = findGame_(clean_(d.code, 4));
    const st = gameState_(g, name);
    if (st !== 'active') return ({ ok: false, reason: st });

    const s = sheet_(name, true, Math.max(1, Math.min(MAX_Q, Number(d.n) || 10)));
    const n = qCount_(s), idCol = FIXED.length + n + 2;
    const q = Math.max(1, Math.min(n, Number(d.q) || 1));
    const pid = clean_(d.pid, 40);
    let pts = d.ok ? Math.max(1, Math.min(1500, Number(d.pts) || 0)) : 0;
    const sec = Math.max(0, Number(d.sec) || 0);

    const last = s.getLastRow();
    const ids = last > 1 ? s.getRange(2, idCol, last - 1, 1).getValues().map(r => String(r[0])) : [];
    const at = ids.indexOf(pid);
    let row;
    if (at >= 0) row = at + 2;
    else {
      row = last + 1;
      s.getRange(row, 1, 1, 3).setValues([[clean_(d.code, 4), new Date(), clean_(d.nick, 16)]]);
      s.getRange(row, idCol).setValue(pid);
      g.s.getRange(g.row, G.players + 1).setValue((Number(g.r[G.players]) || 0) + 1);
    }

    const rng = s.getRange(row, 1, 1, idCol - 1);
    const v = rng.getValues()[0];
    const qi = Q0 - 1 + q - 1;
    if (v[qi] !== '' && v[qi] !== null) return (grade ? Object.assign({ dup: true }, grade(v, qi, true)) : { ok: true, dup: true }); // liczy się pierwsza odpowiedź
    if (grade) { res = grade(v, qi, false); pts = res.pts; }
    v[qi] = pts;
    const answers = v.slice(Q0 - 1, Q0 - 1 + n).filter(x => x !== '' && x !== null);
    const prevAvg = Number(v[Q0 - 1 + n]) || 0;
    v[3] = answers.reduce((a, b) => a + Number(b), 0);                 // Wynik
    v[4] = answers.filter(x => Number(x) > 0).length;                    // Poprawne
    v[5] = answers.length + '/' + n;                                     // Postęp
    v[Q0 - 1 + n] = Math.round(((prevAvg * (answers.length - 1)) + sec) / answers.length * 10) / 10;
    rng.setValues([v]);
    if (grade) res.total = v[3];
  } finally {
    lock.releaseLock();
  }
  return (res);
}

function doGet(e) {
  const name = quizName_(e.parameter.quiz);
  const code = clean_(e.parameter.code, 4);
  const g = findGame_(code);
  if (e.parameter.action === 'check') {
    const st = gameState_(g, name);
    return json_({ ok: st === 'active', reason: st, label: st === 'active' ? String(g.r[G.label]) : '' });
  }
  const game = gameInfo_(g, name);
  const want = Math.max(1, Math.min(MAX_Q, Number(e.parameter.n) || 10));
  const s = sheet_(name, false);
  const empty = Array.from({ length: want }, () => ({ n: 0, ok: 0 }));
  if (!s || s.getLastRow() < 2) return json_({ game, players: [], questions: empty });

  const n = qCount_(s);
  const rows = s.getRange(2, 1, s.getLastRow() - 1, FIXED.length + n).getValues();
  const qs = Array.from({ length: n }, () => ({ n: 0, ok: 0 }));
  const players = [];
  rows.forEach(r => {
    if (String(r[0]) !== code) return;
    const ans = r.slice(Q0 - 1, Q0 - 1 + n);
    let answered = 0;
    ans.forEach((x, i) => { if (x !== '' && x !== null) { answered++; qs[i].n++; if (Number(x) > 0) qs[i].ok++; } });
    players.push({ nick: String(r[2]), score: Number(r[3]) || 0, good: Number(r[4]) || 0, answered });
  });
  players.sort((a, b) => b.score - a.score || b.good - a.good);
  return json_({ game, players, questions: qs });
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}


/* =====================================================================
 *  OCENY SZKOLNE
 *  Karta „Skala ocen” – progi procentowe (do zmiany zgodnie ze statutem szkoły).
 *  Karta „Oceny” – jeden wiersz na ucznia w każdej grze, przeliczana automatycznie
 *  po zakończeniu gry, a ręcznie z menu: Quizy → Przelicz oceny.
 *  Celujący (premia): 100% poprawnych ORAZ najlepszy wynik punktowy w danej grze
 *  (punkty rosną z szybkością odpowiedzi, więc to najszybszy bezbłędny uczeń).
 * ===================================================================== */
const DEFAULT_SCALE = [
  ['Ocena', 'Nazwa', 'Od [% poprawnych]'],
  [6, 'celujący', 'premia – patrz niżej'],
  [5, 'bardzo dobry', 90],
  [4, 'dobry', 70],
  [3, 'dostateczny', 50],
  [2, 'dopuszczający', 30],
  [1, 'niedostateczny', 0]
];

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Quizy').addItem('Przelicz oceny', 'przeliczOceny').addToUi();
}
function przeliczOceny() { rebuildGrades_(); }

function scaleSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(SCALE_SHEET);
  if (!s) {
    s = ss.insertSheet(SCALE_SHEET);
    s.getRange(1, 1, DEFAULT_SCALE.length, 3).setValues(DEFAULT_SCALE);
    s.getRange(1, 1, 1, 3).setFontWeight('bold').setBackground('#15171c').setFontColor('#ffffff');
    s.getRange(9, 1, 4, 2).setValues([
      ['Celujący – warunki premii', ''],
      ['Wymagane 100% poprawnych', 'TAK'],
      ['Wymagany najlepszy wynik punktowy w grze', 'TAK'],
      ['Albo średni czas odpowiedzi nie dłuższy niż [s] (puste = nie stosuj)', '']
    ]);
    s.getRange(9, 1).setFontWeight('bold');
    s.setColumnWidth(1, 330); s.setColumnWidth(2, 140); s.setColumnWidth(3, 170);
    s.getRange(12, 3).setValue('np. 4 – wtedy celujący dostaje też każdy bezbłędny uczeń ze średnim czasem ≤ 4 s');
  }
  return s;
}

function readScale_() {
  const v = scaleSheet_().getRange(1, 1, 12, 3).getValues();
  const th = [];
  for (let r = 2; r <= 6; r++) {                       // wiersze ocen 5…1
    const g = Number(v[r][0]), from = Number(v[r][2]);
    if (g >= 1 && g <= 5 && !isNaN(from)) th.push([g, from, String(v[r][1])]);
  }
  th.sort((a, b) => b[1] - a[1]);
  const yes = x => String(x).trim().toUpperCase() !== 'NIE';
  const maxSec = v[11][1] === '' || v[11][1] === null ? null : Number(v[11][1]);
  return { th, celName: String(v[1][1] || 'celujący'), celFull: yes(v[9][1]), celFirst: yes(v[10][1]), celMaxSec: isNaN(maxSec) ? null : maxSec };
}

function rebuildGrades_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sc = readScale_();
  const games = {};
  const gs = ss.getSheetByName(GAMES_SHEET);
  if (gs && gs.getLastRow() > 1) gs.getRange(2, 1, gs.getLastRow() - 1, 7).getValues().forEach(r => { games[String(r[0])] = { label: String(r[2]), created: r[3] }; });

  const out = [];
  ss.getSheets().forEach(s => {
    const name = s.getName();
    if (SYSTEM_SHEETS.indexOf(name) >= 0 || / \(stary układ\)$/.test(name)) return;
    if (s.getLastRow() < 2 || s.getRange(1, 1).getValue() !== 'Kod gry') return;
    const n = qCount_(s);
    if (!(n > 0)) return;
    const rows = s.getRange(2, 1, s.getLastRow() - 1, FIXED.length + n + 1).getValues();
    const byGame = {};
    rows.forEach(r => { const c = String(r[0]); if (c) (byGame[c] = byGame[c] || []).push(r); });
    Object.keys(byGame).forEach(code => {
      const list = byGame[code].map(r => ({
        date: r[1], nick: String(r[2]), score: Number(r[3]) || 0, good: Number(r[4]) || 0,
        sec: r[FIXED.length + n] === '' ? null : Number(r[FIXED.length + n])
      }));
      const best = Math.max.apply(null, list.filter(p => p.good >= n).map(p => p.score).concat([-1]));
      const sorted = list.map(p => p.score).sort((a, b) => b - a);
      list.forEach(p => {
        const pct = Math.round(p.good / n * 1000) / 10;
        let grade = 1, gname = 'niedostateczny';
        for (const t of sc.th) if (pct >= t[1]) { grade = t[0]; gname = t[2]; break; }
        const full = !sc.celFull || p.good >= n;
        const first = p.score === best && best >= 0;
        const fast = sc.celMaxSec !== null && p.sec !== null && p.sec <= sc.celMaxSec;
        if (full && p.good > 0 && ((sc.celFirst ? first : true) || fast)) { grade = 6; gname = sc.celName; }
        const place = sorted.indexOf(p.score) + 1;
        const g = games[code] || {};
        out.push([p.date, name, g.label || '', code, p.nick, p.good + '/' + n, pct, p.score, place, p.sec === null ? '' : p.sec, grade, gname]);
      });
    });
  });
  out.sort((a, b) => (new Date(b[0]) - new Date(a[0])) || String(a[3]).localeCompare(String(b[3])) || a[8] - b[8]);

  let o = ss.getSheetByName(GRADES_SHEET);
  if (!o) {
    o = ss.insertSheet(GRADES_SHEET, Math.min(1, ss.getSheets().length));
    o.setFrozenRows(1);
    o.setColumnWidth(1, 120); o.setColumnWidth(2, 200); o.setColumnWidth(3, 120); o.setColumnWidth(5, 150); o.setColumnWidth(12, 120);
  }
  o.clearContents();
  const head = ['Data', 'Quiz', 'Klasa / opis', 'Kod gry', 'Pseudonim', 'Poprawne', 'Wynik %', 'Punkty', 'Miejsce w grze', 'Śr. czas [s]', 'Ocena', 'Ocena słownie'];
  o.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#15171c').setFontColor('#ffffff');
  if (out.length) {
    o.getRange(2, 1, out.length, 1).setNumberFormat('dd.MM.yyyy HH:mm');
    o.getRange(2, 4, out.length, 1).setNumberFormat('@');
    o.getRange(2, 1, out.length, head.length).setValues(out);
  }
  const gr = o.getRange('K2:K');
  const rule = (v, bg) => SpreadsheetApp.newConditionalFormatRule().whenNumberEqualTo(v).setBackground(bg).setRanges([gr]).build();
  o.setConditionalFormatRules([rule(6, '#f6d36b'), rule(5, '#b7e1cd'), rule(4, '#d9ead3'), rule(3, '#fff2cc'), rule(2, '#fce5cd'), rule(1, '#f4c7c3')]);
  return out.length;
}


/* =====================================================================
 *  GENERATOR TESTÓW: baza pytań (arkusz testu na licencję) i zestawy
 * ===================================================================== */
function bank_() {
  const sh = SpreadsheetApp.openById(BAZA_ID).getSheetByName(BAZA_SHEET);
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, 13).getValues();
  const out = [];
  v.forEach(r => {
    if (!r[0] || String(r[10]).trim().toUpperCase() !== 'TAK') return;      // tylko Aktywne = TAK
    out.push({ id: String(r[0]), dz: Number(r[1]) || 0, q: String(r[2]), img: String(r[3] || ''),
      ok: String(r[4]), bad: [String(r[5]), String(r[6]), String(r[7])].filter(x => x),
      nm: String(r[8]).trim().toUpperCase() === 'TAK', gr: String(r[9] || ''), pod: String(r[12] || '') });
  });
  return { ok: true, n: out.length, q: out };
}

function setsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(SETS_SHEET);
  if (!s) {
    s = ss.insertSheet(SETS_SHEET);
    s.getRange(1, 1, 1, 6).setValues([['ID', 'Nazwa', 'Utworzono', 'Pytań', 'Bazy', 'Dane (nie edytować)']])
      .setFontWeight('bold').setBackground('#15171c').setFontColor('#ffffff');
    s.setFrozenRows(1); s.setColumnWidth(2, 220); s.setColumnWidth(5, 260); s.setColumnWidth(6, 120);
  }
  return s;
}

function setSave_(d) {
  const set = d.set || {};
  const qs = Array.isArray(set.q) ? set.q.slice(0, MAX_Q) : [];
  if (qs.length < 1) return { ok: false, msg: 'Zestaw nie ma pytań.' };
  let name = quizName_(set.name);
  const s = setsSheet_();
  const names = s.getLastRow() > 1 ? s.getRange(2, 2, s.getLastRow() - 1, 1).getValues().map(r => String(r[0])) : [];
  let base = name, k = 2;
  while (names.indexOf(name) >= 0) name = (base + ' (' + (k++) + ')').slice(0, 50);
  const id = 'Z' + Date.now().toString(36);
  const clean = qs.map(x => ({ id: clean_(x.id, 12), q: String(x.q).slice(0, 600), img: clean_(x.img, 60),
    a: (x.a || []).slice(0, 4).map(t => String(t).slice(0, 400)), c: Number(x.c) || 0, e: String(x.e || '').slice(0, 600) }));
  const data = { id, name, times: set.times || null, banks: set.banks || [], q: clean };
  s.appendRow([id, name, new Date(), clean.length, (set.banks || []).join(', '), JSON.stringify(data)]);
  return { ok: true, id, name };
}

function setList_() {
  const s = setsSheet_();
  if (s.getLastRow() < 2) return { ok: true, sets: [] };
  const v = s.getRange(2, 1, s.getLastRow() - 1, 5).getValues();
  return { ok: true, sets: v.filter(r => r[0]).map(r => ({ id: String(r[0]), name: String(r[1]), created: r[2], n: Number(r[3]) || 0, banks: String(r[4]) })).reverse() };
}

function loadSet_(id) {
  id = clean_(id, 20);
  if (!id) return null;
  const cache = CacheService.getScriptCache(), hit = cache.get('set_' + id);
  if (hit) return JSON.parse(hit);
  const s = setsSheet_();
  if (s.getLastRow() < 2) return null;
  const ids = s.getRange(2, 1, s.getLastRow() - 1, 1).getValues().map(r => String(r[0]));
  const at = ids.indexOf(id);
  if (at < 0) return null;
  const raw = String(s.getRange(at + 2, 6).getValue());
  try { cache.put('set_' + id, raw, 21600); } catch (_) {}
  return JSON.parse(raw);
}

/** Usuwa zestaw z karty „Zestawy” (wyniki gier zostają w arkuszu). */
function setDelete_(id) {
  id = clean_(id, 20);
  const s = setsSheet_();
  if (s.getLastRow() < 2) return { ok: false, msg: 'Nie ma takiego zestawu.' };
  const ids = s.getRange(2, 1, s.getLastRow() - 1, 1).getValues().map(r => String(r[0]));
  const at = ids.indexOf(id);
  if (at < 0) return { ok: false, msg: 'Nie ma takiego zestawu.' };
  s.deleteRow(at + 2);
  try { CacheService.getScriptCache().remove('set_' + id); } catch (_) {}
  return { ok: true };
}

function setGet_(id) {
  const set = loadSet_(id);
  return set ? { ok: true, set } : { ok: false, msg: 'Nie ma takiego zestawu.' };
}

/** Pytania gry „we własnym tempie” z zestawu – BEZ klucza odpowiedzi. */
function selfQuestions_(d) {
  const g = findGame_(clean_(d.code, 4));
  if (!g || !g.r[G.set]) return { ok: false, reason: 'none' };
  const st = gameState_(g, String(g.r[G.quiz]));
  if (st !== 'active') return { ok: false, reason: st };
  const set = loadSet_(g.r[G.set]);
  if (!set) return { ok: false, reason: 'none' };
  return { ok: true, name: set.name, label: String(g.r[G.label]), q: set.q.map(x => ({ q: x.q, img: x.img, a: x.a })) };
}

/** Odpowiedź w grze z zestawu: serwer sprawdza poprawność i liczy punkty (czas 20 s, bonus za serię). */
function answer2_(d) {
  const g = findGame_(clean_(d.code, 4));
  if (!g || !g.r[G.set]) return { ok: false, reason: 'none' };
  const set = loadSet_(g.r[G.set]);
  if (!set) return { ok: false, reason: 'none' };
  const qi = Math.max(1, Math.min(set.q.length, Number(d.q) || 1)) - 1, item = set.q[qi];
  const a = Number(d.a), s0 = Number(d.sec), sec = isNaN(s0) ? 20 : Math.max(0.5, Math.min(20, s0));
  const right = a === item.c;
  return answer_(Object.assign({}, d, { quiz: set.name, n: set.q.length, q: qi + 1, sec }), (v, col, dup) => {
    if (dup) return { ok: true, right: Number(v[col]) > 0, c: item.c, e: item.e, pts: Number(v[col]) || 0 };
    let streak = 0;                                              // seria wcześniejszych dobrych odpowiedzi
    for (let i = col - 1; i >= Q0 - 1 && Number(v[i]) > 0; i--) streak++;
    const pts = right ? Math.round(1000 * (1 - sec / 20 / 2)) + Math.min(streak, 5) * 100 : 0;
    return { ok: true, right, c: item.c, e: item.e, pts, streak: right ? streak + 1 : 0 };
  });
}
