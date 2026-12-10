/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone. */
// Liczniki na stronie produktu: ile osób zaczęło i skończyło demo, ile kliknęło „Mam kod” i drogi na końcu demo.
// Bez cookies i bez danych osobowych – do arkusza trafia tylko „dzień + nazwa zdarzenia + 1”.
// Każde zdarzenie liczy się najwyżej raz na wizytę (sessionStorage), żeby odświeżanie nie zawyżało liczb.
(() => {
  const API = window.QUIZ_API, LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  window.zdarzenie = e => {
    if (!API || LOCAL) return;                    // lokalne testy nie liczą się do statystyki
    try { const k = 'pw_ev_' + e; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (_) {}
    try {
      fetch(API, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'ev', e }) }).catch(() => {});
    } catch (_) {}
  };
  document.addEventListener('click', ev => { const a = ev.target.closest('[data-ev]'); if (a) window.zdarzenie(a.dataset.ev); });
})();
