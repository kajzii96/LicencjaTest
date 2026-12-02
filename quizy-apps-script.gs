/**
 * Arkusz „Quizy” – wyniki i ranking dla wszystkich quizów.
 *
 * Każdy quiz (QUIZ_ID w pytania.js) ma własną kartę, tworzoną automatycznie.
 * JEDEN WIERSZ = JEDEN GRACZ w jednej grze:
 *   Kod gry | Data | Pseudonim | Wynik | Poprawne | Postęp | 1 … N | Śr. czas [s] | (ukryte ID)
 *   Kolumny 1 … N: punkty za pytanie — zielone = dobrze, czerwone 0 = źle, puste = brak odpowiedzi.
 * Karta „Spis” zawiera listę quizów.
 *
 * Wklej do: Arkusz „Quizy” → Rozszerzenia → Apps Script → Code.gs
 * Wdróż: Wdróż → Zarządzaj wdrożeniami → (ołówek) → Wersja: Nowa wersja → Wdróż
 *        (pierwszy raz: Nowe wdrożenie → Aplikacja internetowa, Wykonaj jako: Ja, Dostęp: Każdy)
 */
const INDEX_SHEET = 'Spis';
const MAX_Q = 50;
const FIXED = ['Kod gry', 'Data', 'Pseudonim', 'Wynik', 'Poprawne', 'Postęp']; // kolumny A–F
const Q0 = FIXED.length + 1;                                                   // pierwsza kolumna pytań (G)

function clean_(v, max) { return String(v == null ? '' : v).replace(/[\r\n\t]/g, ' ').trim().slice(0, max); }

function quizName_(v) {
  const n = clean_(v, 50).replace(/[^\p{L}\p{N} \-–_.()]/gu, '').trim();
  if (!n || n === INDEX_SHEET) throw new Error('Nieprawidłowa nazwa quizu');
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

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const name = quizName_(d.quiz);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const s = sheet_(name, true, Math.max(1, Math.min(MAX_Q, Number(d.n) || 10)));
    const n = qCount_(s), idCol = FIXED.length + n + 2;
    const q = Math.max(1, Math.min(n, Number(d.q) || 1));
    const pid = clean_(d.pid, 40);
    const pts = d.ok ? Math.max(1, Math.min(1500, Number(d.pts) || 0)) : 0;
    const sec = Math.max(0, Number(d.sec) || 0);

    const last = s.getLastRow();
    const ids = last > 1 ? s.getRange(2, idCol, last - 1, 1).getValues().map(r => String(r[0])) : [];
    const at = ids.indexOf(pid);
    let row;
    if (at >= 0) row = at + 2;
    else {
      row = last + 1;
      s.getRange(row, 1, 1, 3).setValues([[clean_(d.code, 4), new Date(), clean_(d.nick, 20)]]);
      s.getRange(row, idCol).setValue(pid);
    }

    const rng = s.getRange(row, 1, 1, idCol - 1);
    const v = rng.getValues()[0];
    const qi = Q0 - 1 + q - 1;
    if (v[qi] !== '' && v[qi] !== null) return json_({ ok: true, dup: true }); // liczy się pierwsza odpowiedź
    v[qi] = pts;
    const answers = v.slice(Q0 - 1, Q0 - 1 + n).filter(x => x !== '' && x !== null);
    const prevAvg = Number(v[Q0 - 1 + n]) || 0;
    v[3] = answers.reduce((a, b) => a + Number(b), 0);                 // Wynik
    v[4] = answers.filter(x => Number(x) > 0).length;                    // Poprawne
    v[5] = answers.length + '/' + n;                                     // Postęp
    v[Q0 - 1 + n] = Math.round(((prevAvg * (answers.length - 1)) + sec) / answers.length * 10) / 10;
    rng.setValues([v]);
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true });
}

function doGet(e) {
  const name = quizName_(e.parameter.quiz);
  const code = clean_(e.parameter.code, 4);
  const want = Math.max(1, Math.min(MAX_Q, Number(e.parameter.n) || 10));
  const s = sheet_(name, false);
  const empty = Array.from({ length: want }, () => ({ n: 0, ok: 0 }));
  if (!s || s.getLastRow() < 2) return json_({ players: [], questions: empty });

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
  return json_({ players, questions: qs });
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
