/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone. */
// Powiększanie grafik na stronie: link z klasą „lb” (zrzuty ekranu) albo rysunek w demo (.dm-img).
// Obraz otwiera się na środku ekranu, tło ciemnieje, krzyżyk jest nad prawym górnym rogiem obrazu.
// Zamykanie: krzyżyk, Esc, a na komputerze (mysz) także kliknięcie w przyciemnione tło.
(() => {
  const dlg = document.createElement('dialog');
  dlg.className = 'lb-dlg';
  dlg.setAttribute('aria-label', 'Powiększona grafika');
  dlg.innerHTML = '<figure class="lb-fig"><button type="button" class="lb-x" aria-label="Zamknij powiększenie">×</button><img alt=""></figure>';
  const img = dlg.querySelector('img'), x = dlg.querySelector('.lb-x');
  const desktop = matchMedia('(hover: hover) and (pointer: fine)');
  let powrot = null;

  const zamknij = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', () => {
    document.documentElement.classList.remove('lb-open');
    img.removeAttribute('src');
    if (powrot) { powrot.focus({ preventScroll: true }); powrot = null; }
  });
  x.addEventListener('click', zamknij);
  // Kliknięcie poza obrazem (w tło) – tylko na komputerze.
  dlg.addEventListener('click', e => { if (desktop.matches && !e.target.closest('.lb-fig')) zamknij(); });

  const otworz = (src, alt, skad) => {
    if (!dlg.isConnected) document.body.appendChild(dlg);
    img.src = src;
    img.alt = alt || '';
    img.classList.toggle('lb-svg', /\.svg(\?|$)/i.test(src));
    powrot = skad;
    document.documentElement.classList.add('lb-open');
    dlg.showModal();
    x.focus({ preventScroll: true });
  };

  document.addEventListener('click', e => {
    const t = e.target.closest('a.lb, img.dm-img');
    if (!t || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const obraz = t.tagName === 'IMG' ? t : t.querySelector('img');
    otworz(t.tagName === 'A' ? t.getAttribute('href') : t.getAttribute('src'), obraz && obraz.alt, t.tagName === 'A' ? t : null);
  });
})();
