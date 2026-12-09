/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone. */
// Efekty gry: konfetti wystrzeliwane z pociągu (złote / srebrne / brązowe) i medale na awatarach.
(function () {
  const PAL = {
    1: ['#f2b705', '#ffd54a', '#fff1a8', '#c99400', '#ffe082'],
    2: ['#eef0f3', '#c9ced6', '#9aa0aa', '#ffffff', '#b8bec8'],
    3: ['#cd7f32', '#e0a060', '#8a4d1d', '#f0c090', '#b5651d']
  };
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Konfetti z elementu el (np. awatara pociągu); place 1–3 wybiera kolory. */
  function konfetti(el, place, n) {
    if (!el || still()) return;
    const r = el.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:60';
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    document.body.appendChild(cv);
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    const cols = PAL[place] || PAL[1], count = n || (place === 1 ? 140 : place === 2 ? 100 : 80);
    const sx = r.left + r.width / 2, sy = r.top + r.height * 0.15, P = [];
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.3, v = 7 + Math.random() * 9;
      P.push({ x: sx + (Math.random() - 0.5) * r.width * 0.4, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        s: 5 + Math.random() * 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[i % cols.length], sh: i % 3 });
    }
    const t0 = performance.now();
    (function frame(t) {
      const age = t - t0; ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of P) {
        p.vy += 0.28; p.vx *= 0.99; p.vy *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - age / 3200); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c;
        if (p.sh === 0) ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        else if (p.sh === 1) { ctx.beginPath(); ctx.arc(0, 0, p.s / 2.6, 0, 7); ctx.fill(); }
        else { ctx.beginPath(); ctx.moveTo(0, -p.s / 2); ctx.lineTo(p.s / 2, p.s / 2); ctx.lineTo(-p.s / 2, p.s / 2); ctx.fill(); }
        ctx.restore();
      }
      if (age < 3300) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }

  /** Medal (SVG) dla miejsca 1–3 – kładziony w rogu awatara. */
  function medal(place) {
    const c = { 1: ['#f2b705', '#a87d00'], 2: ['#d5d9df', '#7d838f'], 3: ['#d98c4a', '#8a4d1d'] }[place];
    if (!c) return '';
    return `<svg class="medal" viewBox="0 0 40 54" aria-label="Medal za ${place}. miejsce">
      <path d="M8 0h9l6 16h-9z" fill="#e4002b"/><path d="M32 0h-9l-6 16h9z" fill="#1368ce"/>
      <circle cx="20" cy="34" r="17" fill="${c[1]}"/><circle cx="20" cy="34" r="14" fill="${c[0]}"/>
      <circle cx="20" cy="34" r="10.5" fill="none" stroke="${c[1]}" stroke-width="1.5" stroke-dasharray="2 2"/>
      <text x="20" y="40" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="16" fill="${c[1]}">${place}</text></svg>`;
  }
  /** Powitania w poczekalni (gracz wybiera numer, rzutnik pokazuje dymek). Kolejność = numery w bazie (0–5). */
  const POWITANIA = ['Cześć!', 'Odjazd!', 'Jazda!', 'Wsiadaj, bo zostaniesz!', 'Powodzenia!', 'Dzień dobry!'];
  /** Odmiana: 1 pociąg, 2–4 pociągi, 5+ pociągów. */
  const plural = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
  window.Efekty = { konfetti, medal, POWITANIA, plural };
})();
