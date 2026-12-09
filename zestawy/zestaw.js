/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone. */
// Ładuje zestaw z generatora (arkusz „Quizy”, karta „Zestawy”) zamiast pliku pytania.js.
// Strona czeka na window.QUIZ_READY. Hasło prowadzącego bierze z sesji generatora albo pyta o nie.
(function () {
  const API = window.QUIZ_API || '', R = '../quizy-wspolne/rysunki/';
  window.QUIZ_IMG_BASE = R;
  const id = new URLSearchParams(location.search).get('zestaw') || '';
  const ask = msg => new Promise(res => {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;z-index:50;display:grid;place-items:center;background:rgba(10,12,16,.85);font:16px/1.4 Archivo,system-ui,sans-serif';
    d.innerHTML = '<form style="background:#fff;color:#15171c;border-radius:16px;padding:24px;display:grid;gap:12px;width:min(360px,90vw)">' +
      '<b style="font-size:20px">Hasło prowadzącego</b><span style="color:#a3001c;font-weight:700"></span>' +
      '<input type="password" autocomplete="current-password" style="font:inherit;font-size:18px;padding:10px;border:2px solid #8a8d94;border-radius:10px">' +
      '<button style="font:inherit;font-weight:800;padding:12px;border:0;border-radius:10px;background:#e4002b;color:#fff;cursor:pointer">Otwórz zestaw</button></form>';
    d.querySelector('span').textContent = msg || '';
    document.body.appendChild(d);
    const f = d.querySelector('form'), i = d.querySelector('input'); i.focus();
    f.onsubmit = e => { e.preventDefault(); d.remove(); res(i.value); };
  });
  window.QUIZ_READY = (async () => {
    if (!id) throw new Error('Brak zestawu w adresie strony. Otwórz go z generatora testów.');
    let pin = null, msg = '';
    try { pin = sessionStorage.getItem('quiz_pin_s'); } catch (_) {}
    for (let k = 0; k < 10; k++) {
      if (!pin) pin = await ask(msg);
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'set_get', pin, id }) });
      const j = await r.json();
      if (j.ok) {
        const s = j.set;
        try { sessionStorage.setItem('quiz_pin_s', pin); } catch (_) {}
        window.QUIZ_PIN = pin; window.QUIZ_SET_ID = s.id; window.QUIZ_ID = s.name; window.QUIZ_TITLE = s.name;
        if (s.times) window.QUIZ_LIVE = s.times;
        window.QUIZ_Q = s.q.map(x => ({ q: x.q, img: x.img ? R + x.img : '', a: x.a, c: x.c, e: x.e }));
        return s;
      }
      if (j.msg && !/hasło/i.test(j.msg)) throw new Error(j.msg);
      pin = null; msg = j.msg || 'Złe hasło.';
    }
    throw new Error('Nie udało się otworzyć zestawu.');
  })();
})();
