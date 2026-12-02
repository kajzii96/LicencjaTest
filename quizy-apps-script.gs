/**
 * Arkusz „Quizy” – wspólny zapis odpowiedzi i ranking dla wszystkich quizów.
 * Każdy quiz (QUIZ_ID w pliku pytania.js) dostaje własną kartę, tworzoną automatycznie
 * przy pierwszej odpowiedzi. Karta „Spis” zawiera listę quizów.
 *
 * Wklej do: Arkusz Google „Quizy” → Rozszerzenia → Apps Script → Code.gs
 * Wdróż: Wdróż → Nowe wdrożenie → Aplikacja internetowa
 *        Wykonaj jako: Ja,  Kto ma dostęp: Każdy
 */
const INDEX_SHEET = 'Spis';
const HEADER = ['Czas', 'Kod gry', 'ID gracza', 'Pseudonim', 'Pytanie', 'Odpowiedź (1-4, 0 = brak)', 'Poprawna', 'Punkty', 'Suma', 'Czas odpowiedzi [s]'];
const MAX_Q = 50;

function clean_(v, max) { return String(v == null ? '' : v).replace(/[\r\n\t]/g, ' ').trim().slice(0, max); }

// Nazwa karty: litery, cyfry, spacje i - – _ . ( ) ; max 50 znaków
function quizName_(v) {
  const n = clean_(v, 50).replace(/[^\p{L}\p{N} \-–_.()]/gu, '').trim();
  if (!n || n === INDEX_SHEET) throw new Error('Nieprawidłowa nazwa quizu');
  return n;
}

function sheet_(name, create) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (!s && create) {
    s = ss.insertSheet(name);
    s.appendRow(HEADER);
    s.setFrozenRows(1);
    s.getRange('B:B').setNumberFormat('@');
    let idx = ss.getSheetByName(INDEX_SHEET);
    if (!idx) {
      idx = ss.insertSheet(INDEX_SHEET, 0);
      idx.appendRow(['Quiz (nazwa karty)', 'Utworzono']);
      idx.setFrozenRows(1);
    }
    idx.appendRow([name, new Date()]);
  }
  return s;
}

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const name = quizName_(d.quiz);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet_(name, true).appendRow([
      new Date(),
      clean_(d.code, 4),
      clean_(d.pid, 40),
      clean_(d.nick, 20),
      Math.max(1, Math.min(MAX_Q, Number(d.q) || 0)),
      Number(d.a) || 0,
      d.ok ? 'TAK' : 'NIE',
      Math.max(0, Math.min(1500, Number(d.pts) || 0)),
      Math.max(0, Number(d.total) || 0),
      Number(d.sec) || 0
    ]);
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true });
}

function doGet(e) {
  const name = quizName_(e.parameter.quiz);
  const code = clean_(e.parameter.code, 4);
  const n = Math.max(1, Math.min(MAX_Q, Number(e.parameter.n) || 10));
  const qs = [];
  for (let i = 0; i < n; i++) qs.push({ n: 0, ok: 0 });
  const s = sheet_(name, false);
  if (!s) return json_({ players: [], questions: qs });

  const rows = s.getDataRange().getValues().slice(1);
  const players = {};
  rows.forEach(r => {
    if (String(r[1]) !== code) return;
    const pid = String(r[2]), q = Number(r[4]), ok = r[6] === 'TAK';
    const p = players[pid] || (players[pid] = { nick: '', ans: {}, pts: {} });
    p.nick = String(r[3]);
    if (!(q in p.ans)) {           // liczy się pierwsza odpowiedź na pytanie (bez duplikatów)
      p.ans[q] = ok; p.pts[q] = Number(r[7]) || 0;
      if (qs[q - 1]) { qs[q - 1].n++; if (ok) qs[q - 1].ok++; }
    }
  });

  const list = Object.keys(players).map(pid => {
    const p = players[pid], keys = Object.keys(p.ans);
    return {
      nick: p.nick,
      score: keys.reduce((sum, k) => sum + p.pts[k], 0),
      good: keys.filter(k => p.ans[k]).length,
      answered: keys.length
    };
  }).sort((a, b) => b.score - a.score || b.good - a.good);

  return json_({ players: list, questions: qs });
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
