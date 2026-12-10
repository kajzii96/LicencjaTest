/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone. */
// Wspólne adresy stron produktu (strona główna, start, menu): egzamin, ćwiczenia, gra, panel.
// Na Cloudflare – osobne domeny quizów i egzaminu, lokalnie / na GitHub Pages – ścieżki względne. Nadpisanie: MARKA.linki.
window.PW = window.PW || {};
PW.linki = () => {
  const M = window.MARKA || {}, L = M.linki || {}, cf = /(^|\.)peron-wiedzy\.workers\.dev$/.test(location.hostname);
  return {
    egzamin: L.egzamin || (cf ? 'https://licencja.peron-wiedzy.workers.dev/egzamin/' : '../licencja/egzamin/'),
    cwiczenia: L.cwiczenia || '../zestawy/', gra: L.gra || '../zestawy/graj.html',
    panel: L.panel || (cf ? 'https://quiz.peron-wiedzy.workers.dev/panel' : '../zestawy/generator.html')
  };
};
// Dokąd prowadzi kod: 4 cyfry – ćwiczenia, 5 – egzamin, 6 – gra na żywo; null = zły kod albo moduł wyłączony.
PW.kodDo = kod => {
  const k = String(kod || '').replace(/\D/g, ''), mod = (window.MARKA && window.MARKA.moduly) || {}, u = PW.linki();
  const to = { 4: mod.cwiczenia !== false && u.cwiczenia, 5: mod.egzamin !== false && u.egzamin, 6: mod.gra !== false && u.gra }[k.length];
  return to ? to + (to.includes('?') ? '&' : '?') + 'kod=' + k : null;
};
