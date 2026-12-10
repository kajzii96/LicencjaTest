/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone. */
// Menu na telefonie (≤ 760 px): przycisk „Menu” w górnym pasku otwiera pełnoekranową listę stron.
// Na komputerze pasek ma własne linki – przycisk jest ukryty. Pozycje respektują MARKA.moduly.
(() => {
  const bar = document.querySelector('header.top .bar'); if (!bar) return;
  const M = window.MARKA || {}, mod = M.moduly || {}, u = window.PW ? PW.linki() : {};
  const W31 = '<svg viewBox="0 0 44 44" aria-hidden="true" focusable="false"><g stroke="#15191c" stroke-width="11"><path d="M8 8 36 36M8 36 36 8"/></g><g stroke="#fff" stroke-width="6"><path d="M9.6 9.6 34.4 34.4M9.6 34.4 34.4 9.6"/></g></svg>';
  const poz = [
    ['start.html', 'Rozpocznij egzamin', 'Wpisz kod od prowadzącego albo wybierz egzamin dla siebie', 'gl'],
    mod.demo !== false && ['./#demo', 'Spróbuj 10 pytań', 'Za darmo, z wyjaśnieniem po każdej odpowiedzi'],
    ['start.html#dla-ciebie', 'Egzamin dla Ciebie', 'Pełny egzamin próbny z raportem – wkrótce'],
    mod.osrodki !== false && ['osrodki.html', 'Dla ośrodków i szkół', 'Egzamin dla całej grupy, protokoły, analiza pytań'],
    mod.osrodki !== false && ['osrodki.html#kontakt', 'Kontakt', 'Napisz do nas'],
    ['prywatnosc.html', 'Polityka prywatności', '']
  ].filter(Boolean);
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'menu-btn'; btn.setAttribute('aria-haspopup', 'dialog');
  btn.innerHTML = '<span class="mb-ico" aria-hidden="true"><i></i><i></i><i></i></span>Menu';
  bar.appendChild(btn);
  const dlg = document.createElement('dialog');
  dlg.className = 'menu-dlg'; dlg.setAttribute('aria-label', 'Menu');
  dlg.innerHTML = `<div class="md-in"><div class="md-top"><span class="md-t">Menu</span><button type="button" class="lb-x md-x" aria-label="Zamknij menu">${W31}</button></div>
    <nav aria-label="Menu"><ul>${poz.map(([h, t, s, k]) => `<li><a href="${h}" class="${k || ''}"><b>${t}</b>${s ? `<span>${s}</span>` : ''}</a></li>`).join('')}</ul></nav>
    ${u.panel ? `<a class="md-panel" href="${u.panel}">Panel prowadzącego →</a>` : ''}</div>`;
  document.body.appendChild(dlg);
  const zamknij = () => dlg.open && dlg.close();
  btn.onclick = () => { dlg.showModal(); document.documentElement.classList.add('lb-open'); dlg.querySelector('a').focus(); };
  dlg.addEventListener('close', () => { document.documentElement.classList.remove('lb-open'); btn.focus({ preventScroll: true }); });
  dlg.querySelector('.md-x').onclick = zamknij;
  dlg.addEventListener('click', e => { if (e.target.closest('a')) zamknij(); });   // przejście do sekcji na tej samej stronie
})();
