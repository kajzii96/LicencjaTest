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
// ▼▼▼ HASŁO DO STRONY WERYFIKACJI PYTAŃ (/weryfikacja) – dla osób pomagających; daje dostęp tylko do weryfikacji ▼▼▼
//     (hasło prowadzącego też tam działa). Zostaw 'ZMIEN_MNIE_WERYF', jeśli nikt poza Tobą nie weryfikuje.
const HASLO_WERYF = 'ZMIEN_MNIE_WERYF';
// Formularz kontaktowy na stronie produktu (/strona/osrodki.html): zgłoszenia trafiają do karty „Kontakt”.
// Powiadomienie e-mail idzie na adres właściciela skryptu; tu można wpisać inny adres.
const KONTAKT_EMAIL = '';
const GAME_HOURS = 3;            // ile godzin gra przyjmuje odpowiedzi, jeśli nie zakończysz jej wcześniej

const INDEX_SHEET = 'Spis';
const GAMES_SHEET = 'Gry';
const GRADES_SHEET = 'Oceny';
const SCALE_SHEET = 'Skala ocen';
const SETS_SHEET = 'Zestawy';
const EXAM_SHEET = 'Egzaminy UTK';
const STATS_SHEET = 'Statystyka pytań';
const SYSTEM_SHEETS = [INDEX_SHEET, GAMES_SHEET, GRADES_SHEET, SCALE_SHEET, SETS_SHEET, EXAM_SHEET, STATS_SHEET, 'Strona – liczniki', 'Kontakt'];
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
  if (last < 2 || !/^\d{4,6}$/.test(code)) return null;   // 4 – własne tempo, 5 – egzamin UTK, 6 – gra na żywo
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
  if (d.action === 'rev_list' || d.action === 'rev_set') {
    try { checkRevPin_(d.pin); if (d.action === 'rev_list') return json_(revList_()); }
    catch (err) { return json_({ ok: false, reason: 'error', msg: String(err.message || err) }); }
    return json_(locked_(() => revSet_(d)));
  }
  if (d.action === 'contact') return json_(locked_(() => contact_(d), 10000));
  if (d.action === 'ev') return json_(locked_(() => event_(d), 4000));
  if (d.action === 'answer2') return json_(answer2_(d));
  if (d.action === 'self_q') return json_(selfQuestions_(d));
  if (d.action === 'exam_start' || d.action === 'exam_finish') return json_(examLocked_(d));
  if (d.action === 'exam_save') { try { return json_(examSave_(d)); } catch (err) { return json_({ ok: false, reason: 'error', msg: String(err.message || err) }); } }
  const PIN_ACTIONS = ['stats', 'exam_list', 'exam_answers', 'create', 'end', 'live_save', 'bank', 'set_save', 'set_list', 'set_get', 'set_delete', 'exam_create', 'exam_avail'];
  if (PIN_ACTIONS.indexOf(d.action) < 0) return json_(answer_(d));
  try { checkPin_(d.pin); }                       // poza blokadą: błędne hasło nie wstrzymuje zapisu odpowiedzi
  catch (err) { return json_({ ok: false, reason: 'error', msg: String(err.message || err) }); }
  // odczyty bez blokady – panel wysyła kilka naraz i nie mogą czekać na siebie nawzajem
  try {
    if (d.action === 'bank') return json_(bank_());
    if (d.action === 'set_list') return json_(setList_());
    if (d.action === 'set_get') return json_(setGet_(d.id));
    if (d.action === 'exam_avail') return json_(examAvail_(d));
    if (d.action === 'stats') return json_(statsGet_(d));
    if (d.action === 'exam_list') return json_(examList_(d));
    if (d.action === 'exam_answers') return json_(examAnswers_(d));
  } catch (err) { return json_({ ok: false, reason: 'error', msg: String(err.message || err) }); }
  // zapisy – pod blokadą
  return json_(locked_(() => {
    if (d.action === 'create') return createGame_(d);
    if (d.action === 'end') return endGame_(d);
    if (d.action === 'live_save') return liveSave_(d);
    if (d.action === 'set_save') return setSave_(d);
    if (d.action === 'set_delete') return setDelete_(d.id);
    if (d.action === 'exam_create') return examCreate_(d);
    return { ok: false, reason: 'error', msg: 'Nieznana akcja.' };
  }));
}

/** Blokada skryptu bez wyjątku na zewnątrz: przy dużym ruchu zwraca „busy” (strona ponawia), zamiast błędu sieci. */
function locked_(fn, ms) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(ms || 25000)) return { ok: false, reason: 'busy', msg: 'Serwer jest zajęty – spróbuj za chwilę.' };
  try { return fn(); }
  catch (err) { return { ok: false, reason: 'error', msg: String(err.message || err) }; }
  finally { lock.releaseLock(); }
}

function answer_(d, grade) {
  const name = quizName_(d.quiz);
  let res = { ok: true };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, reason: 'busy', msg: 'Serwer jest zajęty – spróbuj za chwilę.' };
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
/** Wiersze karty „Baza” do kolumny R (R = „Dlaczego” – objaśnienie; starsze arkusze mogą mieć mniej kolumn). */
const BAZA_W = 18;
function bazaRows_(sh) {
  const w = Math.min(sh.getMaxColumns(), BAZA_W);
  return sh.getRange(2, 1, sh.getLastRow() - 1, w).getValues().map(r => { while (r.length < BAZA_W) r.push(''); return r; });
}
function bank_() {
  const sh = SpreadsheetApp.openById(BAZA_ID).getSheetByName(BAZA_SHEET);
  const v = bazaRows_(sh);
  const out = [];
  v.forEach(r => {
    if (!r[0] || String(r[10]).trim().toUpperCase() !== 'TAK') return;      // tylko Aktywne = TAK
    out.push({ id: String(r[0]), dz: Number(r[1]) || 0, q: String(r[2]), img: String(r[3] || ''),
      ok: String(r[4]), bad: [String(r[5]), String(r[6]), String(r[7])].filter(x => x),
      nm: String(r[8]).trim().toUpperCase() === 'TAK', gr: String(r[9] || ''), st: String(r[11] || ''), pod: String(r[12] || ''), why: String(r[17] || '') });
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


/* =====================================================================
 *  EGZAMIN UTK (próbny egzamin na licencję – jak w CEMM)
 *  Rozporządzenie MI z 29.11.2022 (Dz.U. 2022 poz. 2557), § 6–8 i poradnik UTK:
 *  100 pytań, 4 odpowiedzi, 200 minut; zalicza: ≥ 75 pkt, ≥ połowa w każdym z działów 1–7, komplet w dziale 8.
 *  Losowanie z karty „Baza”: tylko Aktywne = TAK, bez statusu „dla uczniów…”, z rysunkami, które są na stronie.
 *  Każdy zdający dostaje własne losowanie; klucz zostaje na serwerze (kolumna „Dane” karty „Egzaminy UTK”).
 * ===================================================================== */
const EXAM_QUIZ = 'Egzamin UTK';
const EXAM_PLAN = [6, 5, 35, 8, 25, 3, 3, 15];          // pytań w działach 1–8 (§ 2 ust. 1 i poradnik UTK)
const EXAM_DZ = ['Specyfika i środowisko pracy maszynisty', 'Technologia transportu kolejowego', 'Infrastruktura kolejowa',
  'Radiołączność pociągowa', 'Pociągi i tabor', 'Zagrożenia w ruchu kolejowym', 'Podstawy fizyki', 'Sygnalizacja kolejowa'];
const EXAM_MIN = 200;                                   // minut
const EXAM_COLS = ['ID', 'Kod', 'Imię i nazwisko', 'Klasa', 'Start', 'Koniec (limit)', 'Status', 'Wynik', 'Pytań', 'Zdany',
  'Dz. 1', 'Dz. 2', 'Dz. 3', 'Dz. 4', 'Dz. 5', 'Dz. 6', 'Dz. 7', 'Dz. 8', 'Ocena', 'Czas (min)', 'Błędne pytania', 'Dane (nie edytować)', 'Zapis w trakcie (nie edytować)'];
const EX = { id: 0, code: 1, name: 2, cls: 3, start: 4, ends: 5, status: 6, sum: 7, n: 8, pass: 9, dz: 10, grade: 18, time: 19, wrong: 20, data: 21, live: 22 };

let EXAM_SHEET_OK_ = null;
function examSheet_() {
  if (EXAM_SHEET_OK_) return EXAM_SHEET_OK_;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(EXAM_SHEET);
  if (!s) {
    s = ss.insertSheet(EXAM_SHEET);
    s.getRange(1, 1, 1, EXAM_COLS.length).setValues([EXAM_COLS]).setFontWeight('bold').setBackground('#15171c').setFontColor('#ffffff');
    s.setFrozenRows(1); s.getRange('B:B').setNumberFormat('@'); s.getRange('E:F').setNumberFormat('dd.MM.yyyy HH:mm'); s.getRange('K:R').setNumberFormat('@');
    s.setColumnWidth(3, 200); s.setColumnWidth(21, 220); s.hideColumns(EX.data + 1, 2); s.hideColumns(1);
  }
  // starsze karty (do 10.12.2026) nie mają kolumny „Zapis w trakcie” – dopisz ją raz
  if (s.getMaxColumns() < EXAM_COLS.length) s.insertColumnsAfter(s.getMaxColumns(), EXAM_COLS.length - s.getMaxColumns());
  if (s.getRange(1, EX.live + 1).getValue() !== EXAM_COLS[EX.live]) {
    s.getRange(1, EX.live + 1).setValue(EXAM_COLS[EX.live]).setFontWeight('bold').setBackground('#15171c').setFontColor('#ffffff');
    s.hideColumns(EX.live + 1);
  }
  return (EXAM_SHEET_OK_ = s);
}

/** Baza pytań, zapamiętana na 10 minut (każdy egzamin czyta ją przy starcie). */
// Baza w pamięci podręcznej na 10 min. Limit CacheService to 100 KB na wpis, a baza ma więcej – dzielimy na części.
let EXAM_BANK_ = null;
function examBank_() {
  if (EXAM_BANK_) return EXAM_BANK_;
  const c = CacheService.getScriptCache(), K = 'exam_bank_v2';
  try {
    const n = Number(c.get(K + '_n'));
    if (n) {
      const keys = []; for (let i = 0; i < n; i++) keys.push(K + '_' + i);
      const got = c.getAll(keys);
      if (keys.every(k => got[k] != null)) return (EXAM_BANK_ = JSON.parse(keys.map(k => got[k]).join('')));
    }
  } catch (_) {}
  const all = bank_().q, str = JSON.stringify(all), parts = {}, SZ = 40000;   // 40 tys. znaków ≤ 100 KB także z polskimi literami
  let n = 0; for (let i = 0; i < str.length; i += SZ) parts[K + '_' + (n++)] = str.slice(i, i + SZ);
  try { c.putAll(parts, 600); c.put(K + '_n', String(n), 600); } catch (_) {}
  return (EXAM_BANK_ = all);
}
const examUsable_ = (q, imgs) => {
  if (/dla uczni/i.test(String(q.st || ''))) return false;
  const svg = t => /\.svg$/i.test(t);
  if (!imgs) return true;
  return (!q.img || imgs.indexOf(q.img) >= 0) && [q.ok].concat(q.bad).every(a => !svg(a) || imgs.indexOf(a) >= 0) && q.bad.length >= 3;
};
function examPool_(imgs) {
  const pool = EXAM_PLAN.map(() => []);
  examBank_().forEach(q => { if (q.dz >= 1 && q.dz <= 8 && examUsable_(q, imgs)) pool[q.dz - 1].push(q); });
  return pool;
}
function examAvail_(d) {
  const pool = examPool_(Array.isArray(d.imgs) ? d.imgs.map(String) : null);
  // pytania z tej samej grupy (np. ten sam sygnał w dwóch ujęciach) liczą się raz – na egzaminie trafia tylko jedno
  const rows = EXAM_PLAN.map((need, i) => ({ dz: i + 1, name: EXAM_DZ[i], need, have: new Set(pool[i].map(q => q.gr || '#' + q.id)).size }));
  return { ok: true, rows, full: rows.every(r => r.have >= r.need) };
}

/** Prowadzący zakłada egzamin: 5-cyfrowy kod w karcie „Gry”, opcje w kolumnie I. */
function examCreate_(d) {
  const s = gamesSheet_();
  const used = s.getLastRow() > 1 ? s.getRange(2, 1, s.getLastRow() - 1, 1).getValues().map(r => String(r[0])) : [];
  let code;
  do { code = String(10000 + Math.floor(Math.random() * 90000)); } while (used.indexOf(code) >= 0);
  const hours = Math.max(4, Math.min(72, Number(d.hours) || 6)), now = new Date(), until = new Date(now.getTime() + hours * 3600e3);
  const opt = { key: !!d.key, imgs: Array.isArray(d.imgs) ? d.imgs.map(String).slice(0, 2000) : null };
  if (s.getRange(1, 9).getValue() !== 'Opcje') s.getRange(1, 9).setValue('Opcje').setFontWeight('bold').setBackground('#15171c').setFontColor('#ffffff');
  s.appendRow([code, EXAM_QUIZ, clean_(d.label, 40), now, until, 'aktywna', 0, '', JSON.stringify(opt)]);
  return Object.assign({ code, until: until.toISOString() }, examAvail_({ imgs: opt.imgs }));
}
function examOpt_(g) { try { return JSON.parse(g.s.getRange(g.row, 9).getValue() || '{}'); } catch (_) { return {}; } }

function examLocked_(d) {
  examBank_();   // wczytanie bazy (z pamięci podręcznej) jeszcze przed kolejką do blokady
  return locked_(() => d.action === 'exam_start' ? examStart_(d) : examFinish_(d), 28000);
}
function shuffle_(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const examKey_ = (code, name, cls) => code + '|' + String(name).toLowerCase().replace(/\s+/g, ' ').trim() + '|' + String(cls).toLowerCase().replace(/\s+/g, '').trim();

/** Pytanie dla zdającego: odpowiedzi w kolejności „perm” (0 = poprawna), BEZ klucza. */
function examItem_(q, perm) { const ans = [q.ok].concat(q.bad); return { dz: q.dz, q: q.q, img: q.img, a: perm.map(i => ans[i]) }; }

function examStart_(d) {
  const code = clean_(d.code, 5), name = clean_(d.imie, 60), cls = clean_(d.klasa, 20);
  if (!/^\d{5}$/.test(code)) return { ok: false, reason: 'none' };
  if (name.length < 3) return { ok: false, reason: 'name', msg: 'Wpisz imię i nazwisko.' };
  const g = findGame_(code);
  if (!g || String(g.r[G.quiz]) !== EXAM_QUIZ) return { ok: false, reason: 'none' };
  const es = examSheet_(), key = examKey_(code, name, cls), last = es.getLastRow();
  const byId = {}; examBank_().forEach(q => { byId[q.id] = q; });
  // ten sam zdający wraca (odświeżenie, inny komputer) – to samo losowanie, ten sam czas
  if (last > 1) {
    const rows = es.getRange(2, 1, last - 1, EXAM_COLS.length).getValues();
    for (let i = rows.length - 1; i >= 0; i--) {
      let data; try { data = JSON.parse(rows[i][EX.data]); } catch (_) { continue; }
      if (data.key !== key) continue;
      if (rows[i][EX.status] === 'zakończony') return { ok: false, reason: 'done', id: String(rows[i][EX.id]), msg: 'Ten egzamin został już przez Ciebie zakończony.' };
      const items = data.q.map(x => byId[x.id] ? examItem_(byId[x.id], x.p) : null);
      if (items.some(x => !x)) return { ok: false, reason: 'error', msg: 'Pytanie z Twojego losowania zostało usunięte z bazy – zgłoś to prowadzącemu.' };
      return { ok: true, resumed: true, id: String(rows[i][EX.id]), q: items, ends: new Date(rows[i][EX.ends]).toISOString(), now: new Date().toISOString(), label: String(g.r[G.label]) };
    }
  }
  if (gameState_(g, EXAM_QUIZ) !== 'active') return { ok: false, reason: 'ended', msg: 'Ten egzamin jest już zamknięty.' };
  // losowanie: w każdym dziale tyle pytań, ile w planie (albo wszystkie dostępne), bez dwóch pytań z tej samej grupy
  const opt = examOpt_(g), pool = examPool_(opt.imgs || null), pick = [];
  EXAM_PLAN.forEach((need, i) => {
    const gr = {}; let n = 0;
    for (const q of shuffle_(pool[i].slice())) {
      if (n >= need) break;
      if (q.gr && gr[q.gr]) continue;
      if (q.gr) gr[q.gr] = 1;
      pick.push(q); n++;
    }
  });
  if (!pick.length) return { ok: false, reason: 'error', msg: 'W bazie nie ma jeszcze pytań do egzaminu.' };
  const data = { key, q: pick.map(q => {
    let p = [0, 1, 2, 3].slice(0, 1 + q.bad.length);
    const ans = [q.ok].concat(q.bad), nums = ans.map(a => parseFloat(String(a).replace(',', '.').replace(/[^\d.\-]/g, '')));
    if (q.nm && nums.every(x => !isNaN(x))) p.sort((x, y) => nums[x] - nums[y]); else shuffle_(p);   // „Nie mieszaj” – liczby rosnąco
    return { id: q.id, p };
  }) };
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), now = new Date(), ends = new Date(now.getTime() + EXAM_MIN * 60e3);
  es.appendRow([id, code, name, cls, now, ends, 'w trakcie', '', pick.length, '', '', '', '', '', '', '', '', '', '', '', '', JSON.stringify(data)]);
  g.s.getRange(g.row, G.players + 1).setValue((Number(g.r[G.players]) || 0) + 1);
  return { ok: true, id, q: data.q.map(x => examItem_(byId[x.id], x.p)), ends: ends.toISOString(), now: now.toISOString(), label: String(g.r[G.label]) };
}

/** Wynik według § 8: suma ≥ 75% pytań, w działach 1–7 co najmniej połowa, w dziale 8 komplet. */
function examFinish_(d) {
  const id = clean_(d.id, 20), es = examSheet_(), last = es.getLastRow();
  if (!id || last < 2) return { ok: false, reason: 'none' };
  const ids = es.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0])), i = ids.lastIndexOf(id);
  if (i < 0) return { ok: false, reason: 'none' };
  const row = i + 2, r = es.getRange(row, 1, 1, EXAM_COLS.length).getValues()[0], data = JSON.parse(r[EX.data]);
  const byId = {}; examBank_().forEach(q => { byId[q.id] = q; });
  const g = findGame_(String(r[EX.code])), opt = g ? examOpt_(g) : {};
  if (r[EX.status] !== 'zakończony') {
    const ans = Array.isArray(d.ans) ? d.ans : [];
    const per = EXAM_PLAN.map(() => ({ n: 0, p: 0 })), wrong = [];
    data.q.forEach((x, k) => {
      const q = byId[x.id], dz = (q ? q.dz : 1) - 1, c = x.p.indexOf(0), a = Number(ans[k]);
      per[dz].n++;
      if (a === c) per[dz].p++; else wrong.push(k + 1);
      x.a = isNaN(a) || a < 0 ? -1 : a;
    });
    const res = examScore_(per), now = new Date(), late = now.getTime() > new Date(r[EX.ends]).getTime() + 120e3;
    const mins = Math.round((now.getTime() - new Date(r[EX.start]).getTime()) / 60000);
    es.getRange(row, EX.dz + 1, 1, EXAM_PLAN.length).setNumberFormat('@');   // „6/2” to tekst, nie data
    es.getRange(row, EX.status + 1, 1, EX.wrong - EX.status + 1).setValues([['zakończony', res.sum, data.q.length, res.pass ? 'TAK' : 'NIE']
      .concat(per.map(x => x.n ? x.p + '/' + x.n : '–'), [res.grade, mins + (late ? ' (po czasie)' : ''), wrong.join(', ')])]);
    es.getRange(row, EX.data + 1).setValue(JSON.stringify(data));
    r[EX.status] = 'zakończony';
    try { statsAdd_(data.q, byId); } catch (_) {}   // statystyka nie może zablokować zapisu wyniku
  }
  // wynik (także przy ponownym otwarciu)
  const per = EXAM_PLAN.map(() => ({ n: 0, p: 0 }));
  data.q.forEach(x => { const q = byId[x.id], dz = (q ? q.dz : 1) - 1; per[dz].n++; if (x.a === x.p.indexOf(0)) per[dz].p++; });
  const res = examScore_(per);
  const out = Object.assign({ ok: true, n: data.q.length, full: data.q.length === 100, name: String(r[EX.name]), dzNames: EXAM_DZ }, res);
  out.your = data.q.map(x => x.a == null ? -1 : x.a);
  if (opt.key) out.key = data.q.map(x => { const q = byId[x.id]; return { c: x.p.indexOf(0), pod: q ? q.pod : '', why: q ? q.why : '' }; });
  return out;
}
/* ---------- Statystyka pytań (wszystkie egzaminy, wszystkie grupy) ----------
   Jeden wiersz na pytanie: ile razy padło, ile razy źle, którą odpowiedź wybierano.
   „Zła 1–3” to kolumny Błędna 1–3 z karty „Baza” – widać, który dystraktor myli najczęściej. */
const ST_COLS = ['ID', 'Dział', 'Pytanie', 'Pokazane', 'Błędne', '% błędnych', 'Poprawna', 'Zła 1', 'Zła 2', 'Zła 3', 'Bez odpowiedzi', 'Ostatnio'];
function statsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(STATS_SHEET);
  if (!s) {
    s = ss.insertSheet(STATS_SHEET);
    s.getRange(1, 1, 1, ST_COLS.length).setValues([ST_COLS]).setFontWeight('bold').setBackground('#15171c').setFontColor('#ffffff');
    s.setFrozenRows(1); s.setColumnWidth(3, 420); s.getRange('F:F').setNumberFormat('0%'); s.getRange('L:L').setNumberFormat('dd.MM.yyyy HH:mm');
  }
  return s;
}
/** Dopisuje jeden zakończony egzamin. q: [{id, p, a}] – p mapuje kolejność na ekranie na kolejność w bazie (0 = poprawna). */
function statsAdd_(q, byId) {
  const s = statsSheet_(), last = s.getLastRow(), now = new Date();
  const rows = last > 1 ? s.getRange(2, 1, last - 1, ST_COLS.length).getValues() : [];
  const at = {}; rows.forEach((r, i) => { at[String(r[0])] = i; });
  q.forEach(x => {
    let i = at[x.id];
    if (i == null) { const b = byId[x.id] || {}; i = rows.length; at[x.id] = i; rows.push([x.id, b.dz || '', String(b.q || '').slice(0, 300), 0, 0, 0, 0, 0, 0, 0, 0, now]); }
    const r = rows[i], orig = x.a >= 0 ? x.p[x.a] : -1;
    r[3] = (Number(r[3]) || 0) + 1;
    if (orig === 0) r[6] = (Number(r[6]) || 0) + 1;
    else { r[4] = (Number(r[4]) || 0) + 1; if (orig > 0) r[6 + orig] = (Number(r[6 + orig]) || 0) + 1; else r[10] = (Number(r[10]) || 0) + 1; }
    r[5] = r[4] / r[3]; r[11] = now;
  });
  if (rows.length) s.getRange(2, 1, rows.length, ST_COLS.length).setValues(rows);
}
/** Panel: najtrudniejsze pytania (co najmniej „min” pokazań), posortowane wg % błędnych. */
function statsGet_(d) {
  const s = statsSheet_(), last = s.getLastRow(), min = Math.max(1, Number(d.min) || 3);
  if (last < 2) return { ok: true, total: 0, exams: 0, q: [] };
  const bank = {}; examBank_().forEach(q => { bank[q.id] = q; });
  const rows = s.getRange(2, 1, last - 1, ST_COLS.length).getValues();
  const q = rows.filter(r => Number(r[3]) >= min).map(r => {
    const b = bank[String(r[0])], picks = [r[7], r[8], r[9]].map(Number), top = picks.indexOf(Math.max.apply(null, picks));
    return { id: String(r[0]), dz: Number(r[1]) || 0, q: String(r[2]), n: Number(r[3]), bad: Number(r[4]), pct: Math.round(Number(r[4]) / Number(r[3]) * 100),
      empty: Number(r[10]) || 0, trap: b && picks[top] > 0 ? b.bad[top] || '' : '', trapN: picks[top] || 0, ok: b ? b.ok : '' };
  }).sort((a, b) => b.pct - a.pct || b.n - a.n);
  return { ok: true, total: rows.length, q: q.slice(0, Number(d.top) || 30) };
}

/* ---------- Protokół egzaminu (PDF dla egzaminatora / ośrodka) ---------- */
function examList_(d) {
  const code = clean_(d.code || '', 5);
  if (!code) {   // lista egzaminów, najnowsze pierwsze
    const s = gamesSheet_(), last = s.getLastRow();
    if (last < 2) return { ok: true, exams: [] };
    const v = s.getRange(2, 1, last - 1, 7).getValues().filter(r => String(r[G.quiz]) === EXAM_QUIZ);
    return { ok: true, exams: v.reverse().slice(0, 40).map(r => ({ code: String(r[G.code]), label: String(r[G.label]), created: new Date(r[G.created]).toISOString(), players: Number(r[G.players]) || 0, status: String(r[G.status]) })) };
  }
  const g = findGame_(code);
  if (!g || String(g.r[G.quiz]) !== EXAM_QUIZ) return { ok: false, reason: 'none' };
  const es = examSheet_(), last = es.getLastRow(), byId = {};
  examBank_().forEach(q => { byId[q.id] = q; });
  const people = [], miss = {};
  if (last > 1) es.getRange(2, 1, last - 1, EXAM_COLS.length).getValues().forEach(r => {
    if (String(r[EX.code]) !== code) return;
    let data = null; try { data = JSON.parse(r[EX.data]); } catch (_) {}
    const done = r[EX.status] === 'zakończony';
    if (done && data) data.q.forEach(x => { const m = miss[x.id] || (miss[x.id] = { n: 0, bad: 0 }); m.n++; if (x.a !== x.p.indexOf(0)) m.bad++; });
    // punkty w działach liczone z zapisanego losowania (kolumny „Dz.” mogły zostać zamienione przez arkusz na daty)
    let dz = EXAM_PLAN.map((_, i) => String(r[EX.dz + i] || '')), sum = done ? Number(r[EX.sum]) : null, pass = String(r[EX.pass]) === 'TAK', grade = String(r[EX.grade] || '');
    if (done && data) {
      const per = EXAM_PLAN.map(() => ({ n: 0, p: 0 }));
      data.q.forEach(x => { const q = byId[x.id], k = (q ? q.dz : 1) - 1; per[k].n++; if (x.a === x.p.indexOf(0)) per[k].p++; });
      const sc = examScore_(per); dz = per.map(x => x.n ? x.p + '/' + x.n : '–'); sum = sc.sum; pass = sc.pass; grade = sc.grade;
    }
    const mins = r[EX.time] instanceof Date ? '' : String(r[EX.time] || '');
    // w trakcie: ile odpowiedzi zapisała strona zdającego; po czasie bez zakończenia – „przerwany”
    const live = done ? null : examLive_(r), answered = done && data ? data.q.filter(x => x.a >= 0).length : live ? live.a.filter(x => x >= 0).length : 0;
    people.push({ id: String(r[EX.id]), name: String(r[EX.name]), cls: String(r[EX.cls]), start: new Date(r[EX.start]).toISOString(), status: String(r[EX.status]),
      sum, n: Number(r[EX.n]) || 0, pass, dz, grade, mins, answered, saved: live ? live.t : '', over: !done && Date.now() > new Date(r[EX.ends]).getTime() + 120e3 });
  });
  const hard = Object.keys(miss).filter(id => miss[id].bad > 0).map(id => ({ id, dz: byId[id] ? byId[id].dz : 0, q: byId[id] ? byId[id].q : '(usunięte z bazy)',
    bad: miss[id].bad, n: miss[id].n, ok: byId[id] ? byId[id].ok : '', pod: byId[id] ? byId[id].pod : '' })).sort((a, b) => b.bad / b.n - a.bad / a.n || b.bad - a.bad).slice(0, 15);
  return { ok: true, code, label: String(g.r[G.label]), created: new Date(g.r[G.created]).toISOString(), until: new Date(g.r[G.until]).toISOString(), dzNames: EXAM_DZ, people, hard };
}

/* ---------- Odpowiedzi zdającego: zapis w trakcie i podgląd dla prowadzącego ---------- */
function examLive_(r) {
  try { const v = JSON.parse(r[EX.live] || 'null'); return v && Array.isArray(v.a) ? v : null; } catch (_) { return null; }
}
/** Strona egzaminu co jakiś czas wysyła bieżące odpowiedzi (bez blokady – pisze tylko do własnej komórki zdającego). */
function examSave_(d) {
  const id = clean_(d.id, 20), es = examSheet_(), last = es.getLastRow();
  if (!id || last < 2 || !Array.isArray(d.ans)) return { ok: false, reason: 'none' };
  const ids = es.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0])), i = ids.lastIndexOf(id);
  if (i < 0) return { ok: false, reason: 'none' };
  const row = i + 2, r = es.getRange(row, 1, 1, EXAM_COLS.length).getValues()[0];
  if (r[EX.status] === 'zakończony') return { ok: true, done: true };
  if (Date.now() > new Date(r[EX.ends]).getTime() + 10 * 60e3) return { ok: false, reason: 'ended' };
  const n = Number(r[EX.n]) || 0, a = d.ans.slice(0, n).map(x => { x = Number(x); return x >= 0 && x <= 3 && x % 1 === 0 ? x : -1; });
  while (a.length < n) a.push(-1);
  es.getRange(row, EX.live + 1).setValue(JSON.stringify({ t: new Date().toISOString(), a }));
  return { ok: true };
}
/** Cała baza (także pytania wyłączone po egzaminie, np. „do poprawy”) – żeby stare egzaminy zawsze dało się obejrzeć. */
function bankAllById_() {
  const sh = SpreadsheetApp.openById(BAZA_ID).getSheetByName(BAZA_SHEET), out = {};
  bazaRows_(sh).forEach(r => {
    if (!r[0]) return;
    out[String(r[0])] = { id: String(r[0]), dz: Number(r[1]) || 0, q: String(r[2]), img: String(r[3] || ''), ok: String(r[4]),
      bad: [String(r[5]), String(r[6]), String(r[7])].filter(x => x), pod: String(r[12] || ''), why: String(r[17] || ''), off: String(r[10]).trim().toUpperCase() !== 'TAK' };
  });
  return out;
}
/** Panel prowadzącego: wszystkie pytania jednego zdającego w kolejności z egzaminu – co zaznaczył i co było poprawne.
 *  Działa niezależnie od tego, czy zdający widział klucz. Egzamin w trakcie / przerwany – ostatni zapis ze strony zdającego. */
function examAnswers_(d) {
  const code = clean_(d.code, 5), id = clean_(d.id, 20), es = examSheet_(), last = es.getLastRow();
  if (!id || last < 2) return { ok: false, reason: 'none' };
  const rows = es.getRange(2, 1, last - 1, EXAM_COLS.length).getValues();
  let r = null;
  for (let i = rows.length - 1; i >= 0; i--) if (String(rows[i][EX.id]) === id && String(rows[i][EX.code]) === code) { r = rows[i]; break; }
  if (!r) return { ok: false, reason: 'none' };
  let data; try { data = JSON.parse(r[EX.data]); } catch (_) { return { ok: false, reason: 'error', msg: 'Zapis tego egzaminu jest uszkodzony.' }; }
  const byId = bankAllById_(), done = r[EX.status] === 'zakończony', live = done ? null : examLive_(r);
  const your = done ? data.q.map(x => x.a == null ? -1 : x.a) : live ? live.a : null;
  const items = data.q.map((x, k) => {
    const q = byId[x.id], y = your && your[k] != null ? your[k] : -1;
    if (!q) return { nr: k + 1, id: x.id, gone: true, dz: 0, c: x.p.indexOf(0), y };
    const ans = [q.ok].concat(q.bad);
    return { nr: k + 1, id: x.id, dz: q.dz, q: q.q, img: q.img, a: x.p.map(i => ans[i] == null ? '' : ans[i]), c: x.p.indexOf(0), y, pod: q.pod, why: q.why, off: q.off };
  });
  const g = findGame_(code);
  return { ok: true, code, label: g ? String(g.r[G.label]) : '', dzNames: EXAM_DZ, name: String(r[EX.name]), cls: String(r[EX.cls]),
    start: new Date(r[EX.start]).toISOString(), ends: new Date(r[EX.ends]).toISOString(),
    state: done ? 'done' : Date.now() > new Date(r[EX.ends]).getTime() + 120e3 ? 'over' : 'running',
    mins: r[EX.time] instanceof Date ? '' : String(r[EX.time] || ''), saved: live ? live.t : '', has: !!your, items };
}

function examScore_(per) {
  const n = per.reduce((s, x) => s + x.n, 0), sum = per.reduce((s, x) => s + x.p, 0);
  const rows = per.map((x, i) => { const min = i === 7 ? x.n : Math.ceil(x.n / 2); return { p: x.p, n: x.n, min, ok: x.p >= min }; });
  const need = Math.ceil(n * 0.75), pct = n ? sum / n * 100 : 0;
  const GR = [[98, 'celujący (6)'], [90, 'bardzo dobry (5)'], [75, 'dobry (4)'], [60, 'dostateczny (3)'], [50, 'dopuszczający (2)'], [0, 'niedostateczny (1)']];
  return { sum, need, rows, pass: n > 0 && sum >= need && rows.every(x => x.ok), grade: GR.find(x => pct >= x[0])[1] };
}


/* =====================================================================
 *  WERYFIKACJA PYTAŃ (strona /weryfikacja): karta „Baza” w arkuszu testu na licencję
 *  Kolumny: A ID … K Aktywne, L Status, M Podstawa, N Oznaczenie wewn., O Uwagi weryfikacji, P Sprawdził
 * ===================================================================== */
const REV_OK = 'zatwierdzone wstępnie', REV_BAD = 'do poprawy', REV_TODO = 'do sprawdzenia';
function checkRevPin_(pin) {
  if (HASLO_WERYF !== 'ZMIEN_MNIE_WERYF' && String(pin) === HASLO_WERYF) return;
  checkPin_(pin);
}
function revSheet_() {
  const sh = SpreadsheetApp.openById(BAZA_ID).getSheetByName(BAZA_SHEET);
  if (sh.getMaxColumns() < BAZA_W) sh.insertColumnsAfter(sh.getMaxColumns(), BAZA_W - sh.getMaxColumns());
  if (sh.getRange(1, BAZA_W).getValue() !== 'Dlaczego (objaśnienie)') sh.getRange(1, BAZA_W).setValue('Dlaczego (objaśnienie)').setFontWeight('bold');
  const h = sh.getRange(1, 15, 1, 2).getValues()[0];
  if (h[0] !== 'Uwagi weryfikacji' || h[1] !== 'Sprawdził') sh.getRange(1, 15, 1, 2).setValues([['Uwagi weryfikacji', 'Sprawdził']]).setFontWeight('bold');
  return sh;
}
function revRow_(r, row) {
  return { row, id: String(r[0]), dz: Number(r[1]) || 0, q: String(r[2]), img: String(r[3] || ''), ok: String(r[4]),
    bad: [String(r[5]), String(r[6]), String(r[7])].filter(x => x), nm: String(r[8]).trim().toUpperCase() === 'TAK',
    gr: String(r[9] || ''), akt: String(r[10]).trim().toUpperCase() === 'TAK', st: String(r[11] || ''), pod: String(r[12] || ''),
    nz: String(r[13] || ''), uw: String(r[14] || ''), kto: String(r[15] || ''), why: String(r[17] || '') };
}
function revList_() {
  const sh = revSheet_(), n = sh.getLastRow() - 1;
  const v = n > 0 ? bazaRows_(sh) : [];
  const out = [];
  v.forEach((r, i) => { if (r[0]) out.push(revRow_(r, i + 2)); });
  return { ok: true, q: out };
}
function revSet_(d) {
  const sh = revSheet_(), row = Math.floor(Number(d.row));
  if (!(row >= 2 && row <= sh.getLastRow())) return { ok: false, msg: 'Nie ma takiego wiersza – odśwież stronę.' };
  const rng = sh.getRange(row, 1, 1, 16), r = rng.getValues()[0], why = String(sh.getRange(row, BAZA_W).getValue() || '');
  if (String(r[0]) !== String(d.id)) return { ok: false, msg: 'Kolejność w arkuszu się zmieniła – odśwież stronę.' };
  const note = clean_(d.note, 500), who = clean_(d.who, 40) || 'bez podpisu';
  const stamp = who + ', ' + Utilities.formatDate(new Date(), 'Europe/Warsaw', 'd.MM.yyyy HH:mm');
  if (d.decision === 'ok') { r[10] = 'TAK'; r[11] = REV_OK; r[13] = ''; if (note) r[14] = note; }
  else if (d.decision === 'zle') {
    if (!note) return { ok: false, msg: 'Napisz w uwagach, co jest źle.' };
    r[10] = 'NIE'; r[11] = REV_BAD; r[14] = note;                       // pytanie do poprawy wypada z egzaminu
    if (!r[13]) r[13] = 'NZ – do poprawy';
  } else if (d.decision === 'cofnij') {
    r[10] = 'TAK'; r[11] = REV_TODO; if (!r[13]) r[13] = 'NZ – niezatwierdzone (cofnięte)';
  } else return { ok: false, msg: 'Nieznana decyzja.' };
  r[15] = stamp;
  rng.setValues([r]);
  try { CacheService.getScriptCache().remove('exam_bank_v2_n'); } catch (_) {}   // egzamin od razu widzi zmianę
  return { ok: true, q: revRow_(r.concat(['', why]), row) };
}


/* =====================================================================
 *  FORMULARZ KONTAKTOWY (strona produktu)
 *  Karta „Kontakt”: data, rodzaj, instytucja, osoba, e-mail, telefon, kursantów rocznie, wiadomość, status
 * ===================================================================== */
const KONTAKT_SHEET = 'Kontakt';
const KONTAKT_COLS = ['Data', 'Rodzaj', 'Instytucja', 'Imię i nazwisko', 'E-mail', 'Telefon', 'Kursantów rocznie', 'Wiadomość', 'Status'];
/* ---------- Liczniki strony produktu (demo, „Mam kod”, drogi po demo) ----------
   Bez danych osobowych: jeden wiersz na dzień, kolumna na zdarzenie. Strona wysyła każde zdarzenie najwyżej raz na wizytę. */
const EV_SHEET = 'Strona – liczniki';
const EV_COLS = [['demo_start', 'Demo – rozpoczęte'], ['demo_done', 'Demo – ukończone'], ['demo_znowu', 'Demo – jeszcze raz'], ['kod_open', '„Mam kod” – otwarte'],
  ['kod_wejdz', 'Kod – wejście'], ['cta_kursant', 'Po demo: „Jestem kursantem”'], ['cta_osrodki', 'Po demo: „Prowadzę szkolenia”']];
function event_(d) {
  const col = EV_COLS.findIndex(x => x[0] === d.e);
  if (col < 0) return { ok: false };
  const c = CacheService.getScriptCache(), k = 'ev_' + Math.floor(Date.now() / 3600000), n = Number(c.get(k) || 0);
  if (n >= 3000) return { ok: false };                                 // zabezpieczenie przed zalewem
  c.put(k, String(n + 1), 3700);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(EV_SHEET);
  if (!sh) {
    sh = ss.insertSheet(EV_SHEET);
    sh.getRange(1, 1, 1, EV_COLS.length + 1).setValues([['Dzień'].concat(EV_COLS.map(x => x[1]))]).setFontWeight('bold').setBackground('#15171c').setFontColor('#ffffff');
    sh.setFrozenRows(1); sh.setColumnWidth(1, 110); sh.getRange('A:A').setNumberFormat('@');
  }
  const day = Utilities.formatDate(new Date(), 'Europe/Warsaw', 'yyyy-MM-dd'), last = sh.getLastRow();
  const v = last > 1 ? sh.getRange(last, 1).getValue() : '';
  const lastDay = v instanceof Date ? Utilities.formatDate(v, 'Europe/Warsaw', 'yyyy-MM-dd') : String(v).replace(/^'/, '');
  let row = lastDay === day ? last : 0;
  if (!row) { sh.appendRow(["'" + day].concat(EV_COLS.map(() => 0))); row = sh.getLastRow(); }
  const cell = sh.getRange(row, col + 2);
  cell.setValue((Number(cell.getValue()) || 0) + 1);
  return { ok: true };
}

function contact_(d) {
  const t = v => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim();
  const cut = (v, n) => t(v).slice(0, n);
  if (t(d.www)) return { ok: true };                                   // pole-pułapka dla botów: udajemy sukces
  if (!(Number(d.ms) >= 2500)) return { ok: false, msg: 'Formularz wysłano zbyt szybko – spróbuj jeszcze raz.' };
  // limity takie jak w formularzu (osrodki.html)
  const f = { rodzaj: cut(d.rodzaj, 40), inst: cut(d.inst, 80), osoba: cut(d.osoba, 40), email: cut(d.email, 64), tel: cut(d.tel, 16), ile: cut(d.ile, 4), msg: cut(d.msg, 1000) };
  if (f.tel && !/^[+\d ()-]+$/.test(f.tel)) return { ok: false, msg: 'Sprawdź numer telefonu.' };
  if (f.ile && !/^\d{1,4}$/.test(f.ile)) return { ok: false, msg: 'Liczba kursantów – same cyfry (najwyżej 9999).' };
  if (!f.osoba || !f.email) return { ok: false, msg: 'Podaj imię i nazwisko oraz e-mail.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) return { ok: false, msg: 'Sprawdź adres e-mail.' };
  if (d.zgoda !== true) return { ok: false, msg: 'Zaznacz zgodę na kontakt w sprawie zapytania.' };
  const c = CacheService.getScriptCache(), k = 'kontakt_' + Math.floor(Date.now() / 3600000), n = Number(c.get(k) || 0);
  if (n >= 30) return { ok: false, msg: 'Za dużo zgłoszeń w tej godzinie – spróbuj później albo napisz e-mail.' };
  c.put(k, String(n + 1), 3700);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(KONTAKT_SHEET);
  if (!sh) { sh = ss.insertSheet(KONTAKT_SHEET); sh.getRange(1, 1, 1, KONTAKT_COLS.length).setValues([KONTAKT_COLS]).setFontWeight('bold'); sh.setFrozenRows(1); }
  // „=”, „+”, „-”, „@” na początku komórki arkusz potraktowałby jak formułę
  const safe = v => /^[=+\-@]/.test(v) ? "'" + v : v;
  sh.appendRow([new Date(), f.rodzaj, f.inst, f.osoba, f.email, f.tel, f.ile, f.msg, 'nowe'].map(v => v instanceof Date ? v : safe(v)));
  const row = sh.getLastRow();
  try {
    const to = KONTAKT_EMAIL || Session.getEffectiveUser().getEmail();
    if (!to) throw new Error('brak adresu – wpisz KONTAKT_EMAIL w skrypcie');
    MailApp.sendEmail({ to, replyTo: f.email, subject: 'Peron Wiedzy – zapytanie: ' + (f.inst || f.osoba),
      body: [`Rodzaj: ${f.rodzaj}`, `Instytucja: ${f.inst}`, `Osoba: ${f.osoba}`, `E-mail: ${f.email}`, `Telefon: ${f.tel}`, `Kursantów rocznie: ${f.ile}`, '', f.msg, '', 'Zgłoszenie zapisane w karcie „Kontakt”.'].join('\n') });
  } catch (err) {                                                      // zapis zostaje, a w kolumnie Status widać, czemu poczta nie wyszła
    sh.getRange(row, KONTAKT_COLS.length).setValue('nowe – e-mail NIE wysłany: ' + String(err.message || err).slice(0, 200));
  }
  return { ok: true };
}

/** Uruchom RAZ ręcznie w edytorze (wybierz „testPoczty” → Uruchom): Google poprosi o zgodę na wysyłanie poczty
 *  i wyśle wiadomość próbną. Bez tej zgody formularz zapisuje zgłoszenia, ale e-mail nie wychodzi. */
function testPoczty() {
  const to = KONTAKT_EMAIL || Session.getEffectiveUser().getEmail();
  MailApp.sendEmail(to, 'Peron Wiedzy – test powiadomień', 'Działa. Zgłoszenia z formularza kontaktowego będą przychodzić na ten adres.');
  Logger.log('Wysłano na: ' + to + ' (pozostały dzienny limit: ' + MailApp.getRemainingDailyQuota() + ')');
}
