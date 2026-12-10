/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone. */
// Powiększanie grafik na stronie: link z klasą „lb” (zrzuty ekranu) albo rysunek w demo (.dm-img).
// Obraz otwiera się na środku ekranu, tło ciemnieje, krzyżyk (jak wskaźnik W 31) jest nad prawym górnym rogiem obrazu.
// Zamykanie: krzyżyk, Esc, a na komputerze (mysz) także kliknięcie w przyciemnione tło.
(() => {
  const dlg = document.createElement('dialog');
  dlg.className = 'lb-dlg';
  dlg.setAttribute('aria-label', 'Powiększona grafika');
  dlg.innerHTML = '<figure class="lb-fig"><button type="button" class="lb-x" aria-label="Zamknij powiększenie" title="Zamknij">' +
    // krzyżyk jak wskaźnik W 31: biały ukośny krzyż z czarną obwódką
    '<svg viewBox="0 0 44 44" aria-hidden="true" focusable="false"><g stroke="#15191c" stroke-width="11"><path d="M8 8 36 36M8 36 36 8"/></g>' +
    '<g stroke="#fff" stroke-width="6"><path d="M9.6 9.6 34.4 34.4M9.6 34.4 34.4 9.6"/></g></svg></button><img alt=""></figure>';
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
