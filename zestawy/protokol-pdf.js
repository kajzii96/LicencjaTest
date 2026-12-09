/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone.
 *
 * Protokół indywidualny jako gotowy plik PDF – bez okna drukowania.
 * Strona A4 rysowana na kanwie (200 dpi, czcionki strony), zapisana jako JPEG i opakowana w prosty PDF.
 * Kilka osób naraz → archiwum ZIP z osobnym PDF-em dla każdej (JSZip, zestawy/vendor).
 */
(function () {
  'use strict';
  const DPI = 200, MM = DPI / 25.4, PT = DPI / 72, W = Math.round(210 * MM), H = Math.round(297 * MM);
  const INK = '#15191c', MUT = '#4c565d', LINE = '#d3d7da', OK = '#1d7f45', BAD = '#c9252c', ACC = '#d9480f';
  const fH = (w, px) => `${w} ${px}px "Barlow Semi Condensed", Inter, Arial, sans-serif`;
  const fT = (w, px) => `${w} ${px}px Inter, Arial, sans-serif`;

  function wrap(ctx, text, maxW) {
    const out = []; let line = '';
    for (const word of String(text).split(/\s+/)) {
      const t = line ? line + ' ' + word : word;
      if (ctx.measureText(t).width > maxW && line) { out.push(line); line = word; } else line = t;
    }
    if (line) out.push(line);
    return out;
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  /** Rysuje protokół jednej osoby. d = { code, osrodek, egz, miejsce, name, cls, start, n, mins, sum, pass, rows:[{i,p,n,min,ok}], need, fail:[...], dzNames, rules, generated } */
  function draw(d) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), L = 14 * MM, R = W - 14 * MM, CW = R - L;
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic';
    let y = 14 * MM;
    // nagłówek
    [ACC, '#c6cbce', '#c6cbce'].forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.arc(L + 1.6 * MM + i * 5.2 * MM, y + 1.6 * MM, 1.6 * MM, 0, 7); x.fill(); });
    y += 3.2 * MM + 9 * MM;
    x.fillStyle = INK; x.font = fH(700, 21 * PT); x.fillText('Protokół egzaminu próbnego', L, y);
    x.fillStyle = MUT; x.font = fT(400, 10 * PT); x.fillText('na licencję maszynisty – egzamin teoretyczny UTK', L, y + 6 * MM);
    x.textAlign = 'right'; x.font = fT(500, 8 * PT); x.fillText('KOD EGZAMINU', R, 17 * MM);
    x.fillStyle = INK; x.font = fH(700, 24 * PT); x.fillText(d.code, R, 26 * MM); x.textAlign = 'left';
    y += 10 * MM; x.fillStyle = INK; x.fillRect(L, y, CW, 2.5 * PT); y += 7 * MM;
    // dane
    const cell = (cx, cy, label, val, big) => {
      x.fillStyle = MUT; x.font = fT(500, 7.5 * PT); x.fillText(label.toUpperCase(), cx, cy);
      x.fillStyle = INK; x.font = big ? fT(700, 12 * PT) : fT(400, 10 * PT);
      const lines = wrap(x, val || '—', CW / 3 - 6 * MM).slice(0, 2); lines.forEach((t, k) => x.fillText(t, cx, cy + 5.2 * MM + k * 4.6 * MM));
    };
    const col = k => L + k * (CW / 3);
    cell(col(0), y, 'Ośrodek / szkoła', d.osrodek); cell(col(1), y, 'Egzaminator / prowadzący', d.egz); cell(col(2), y, 'Miejsce', d.miejsce); y += 14 * MM;
    cell(col(0), y, 'Zdający', d.name, true); cell(col(1), y, 'Klasa / grupa', d.cls); cell(col(2), y, 'Rozpoczęcie', d.start); y += 14 * MM;
    cell(col(0), y, 'Liczba pytań', d.n + ' · limit 200 minut'); cell(col(1), y, 'Czas pisania', (d.mins || '—') + ' min'); y += 12 * MM;
    // werdykt
    x.fillStyle = d.pass ? OK : BAD; rr(x, L, y, CW, 20 * MM, 3 * MM); x.fill();
    x.fillStyle = '#fff'; x.font = fH(700, 28 * PT); const vt = d.pass ? 'ZDANY' : 'NIEZDANY'; x.fillText(vt, L + 6 * MM, y + 13.4 * MM);
    const vw = x.measureText(vt).width; x.font = fT(700, 11 * PT); x.fillText(`${d.sum} / ${d.n} pkt (${Math.round(d.sum / d.n * 100)}%)`, L + 12 * MM + vw, y + 12 * MM);
    y += 27 * MM;
    if (d.fail.length) { x.fillStyle = INK; x.font = fT(600, 10 * PT); for (const t of wrap(x, 'Niespełniony warunek: ' + d.fail.join('; ') + '.', CW)) { x.fillText(t, L, y); y += 5 * MM; } y += 2 * MM; }
    // tabela działów
    const cx = [L + 1.5 * MM, R - 70 * MM, R - 44 * MM, R - 16 * MM];
    x.fillStyle = MUT; x.font = fT(600, 7.5 * PT); x.fillText('Dział', cx[0], y);
    x.textAlign = 'center'; ['Punkty', 'Wymagane', 'Spełniony'].forEach((t, k) => x.fillText(t, cx[k + 1], y)); x.textAlign = 'left';
    y += 2.4 * MM; x.fillStyle = INK; x.fillRect(L, y, CW, 1 * PT); y += 7 * MM;
    const row = (name, pts, req, ok, bold) => {
      x.fillStyle = INK; x.font = fT(bold ? 700 : 400, 9.5 * PT); x.fillText(name, cx[0], y);
      x.textAlign = 'center'; x.fillText(pts, cx[1], y); x.fillText(req, cx[2], y);
      x.fillStyle = ok ? OK : BAD; x.font = fT(700, 9.5 * PT); x.fillText(ok ? 'tak' : 'nie', cx[3], y); x.textAlign = 'left';
      y += 3.2 * MM; x.fillStyle = LINE; x.fillRect(L, y, CW, 0.6 * PT); y += 5.6 * MM;
    };
    d.rows.forEach(r => row(`${r.i + 1}. ${d.dzNames[r.i]}`, `${r.p} / ${r.n}`, r.i === 7 ? 'komplet' : 'min. ' + r.min, r.ok));
    row('Razem', `${d.sum} / ${d.n}`, 'min. ' + d.need, d.sum >= d.need, true);
    // uwagi i podpisy
    y += 3 * MM; x.fillStyle = MUT; x.font = fT(400, 8 * PT);
    for (const t of wrap(x, d.rules, CW)) { x.fillText(t, L, y); y += 4 * MM; }
    y += 20 * MM; const sw = (CW - 16 * MM) / 2;
    [[L, 'data i podpis egzaminatora'], [L + sw + 16 * MM, 'podpis zdającego']].forEach(([sx, t]) => {
      x.fillStyle = INK; x.fillRect(sx, y, sw, 0.6 * PT); x.fillStyle = MUT; x.font = fT(400, 8 * PT); x.textAlign = 'center'; x.fillText(t, sx + sw / 2, y + 4.5 * MM); x.textAlign = 'left';
    });
    x.fillStyle = MUT; x.font = fT(400, 7 * PT); x.fillText(d.generated, L, H - 10 * MM);
    return c;
  }

  // prosty PDF: każda strona = jeden obraz JPEG na całą stronę A4
  async function pdf(canvases) {
    const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
    const put = b => { const u = typeof b === 'string' ? enc.encode(b) : b; parts.push(u); len += u.length; };
    const obj = (n, body) => { offs[n] = len; put(`${n} 0 obj\n`); body(); put('\nendobj\n'); };
    const imgs = [];
    for (const c of canvases) imgs.push(new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9))).arrayBuffer()));
    const n = imgs.length, pw = 595.28, ph = 841.89;
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => put(`<< /Type /Pages /Count ${n} /Kids [${imgs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`));
    imgs.forEach((im, i) => {
      const p = 3 + i * 3, cs = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
      obj(p, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${p + 2} 0 R >> >> /Contents ${p + 1} 0 R >>`));
      obj(p + 1, () => put(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
      obj(p + 2, () => { put(`<< /Type /XObject /Subtype /Image /Width ${canvases[i].width} /Height ${canvases[i].height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.length} >>\nstream\n`); put(im); put('\nendstream'); });
    });
    const xref = len, total = 3 + n * 3;
    put(`xref\n0 ${total}\n0000000000 65535 f \n` + Array.from({ length: total - 1 }, (_, k) => String(offs[k + 1]).padStart(10, '0') + ' 00000 n \n').join(''));
    put(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }
  function save(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  // nazwy plików bez polskich znaków – część przeglądarek i rozpakowywaczy ZIP gubi je albo zamienia na „download”
  const PL = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z', Ą: 'A', Ć: 'C', Ę: 'E', Ł: 'L', Ń: 'N', Ó: 'O', Ś: 'S', Ź: 'Z', Ż: 'Z' };
  const safe = s => String(s).replace(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, c => PL[c]).replace(/[–—]/g, '-').normalize('NFKD').replace(/[^\x20-\x7e]/g, '')
    .replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();

  window.ProtokolPDF = {
    draw, pdf, save,
    fileName: d => safe(`Protokół egzaminu próbnego – ${d.name} – ${d.code}`) + '.pdf',
    async jeden(d) { await document.fonts.ready; save(await pdf([draw(d)]), this.fileName(d)); },
    async wspolny(list, code) { await document.fonts.ready; save(await pdf(list.map(draw)), safe(`Protokoły zdających – ${code}`) + '.pdf'); },
    async zip(list, code, onStep) {
      await document.fonts.ready;
      const z = new JSZip(), used = {};
      for (let i = 0; i < list.length; i++) {
        let nm = this.fileName(list[i]); if (used[nm]) nm = nm.replace(/\.pdf$/, ` (${++used[nm]}).pdf`); else used[nm] = 1;
        z.file(nm, await pdf([draw(list[i])])); if (onStep) onStep(i + 1, list.length);
      }
      save(await z.generateAsync({ type: 'blob' }), safe(`Protokoły zdających – ${code}`) + '.zip');
    }
  };
})();
