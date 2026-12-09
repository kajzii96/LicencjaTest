/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone.
 *
 * Scena kolejowa 2D: pociąg jedzie przez kolejne krainy (paralaksa warstw).
 * Bez bibliotek. Grafiki opisuje plik manifest.json (patrz GRAFIKA.md); czego w nim nie ma,
 * scena rysuje sama (tła krain w SVG) – strona działa od pierwszego dnia.
 *
 *   <div class="scena" data-tryb="jedzie"></div>
 *   Scena.start(el, { manifest: 'grafika/manifest.json', rysunki: '../quizy-wspolne/rysunki/' })
 *
 * Tryby: jedzie (strona główna: pociąg wjeżdża, potem kamera jedzie obok i powoli „przegląda” skład),
 * tlo (wolniej, bez wjazdu – tło podstron), stoi (nic się nie rusza).
 * Jednostki: „piksele projektowe” – scena ma 1080 px wysokości, główka szyny na y = 880. 1 px = 2,5 cm.
 */
(function () {
  'use strict';
  const H = 1080, TOR = 880;
  // kolejność od najdalszej; współczynnik = jak szybko warstwa przesuwa się względem toru
  const WARSTWY = [['chmury', 0.03], ['daleko', 0.1], ['srodek', 0.32], ['blisko', 0.62], ['tor', 1], ['tor2', 1], ['przod', 1.45]];
  const PRZOD = new Set(['przod']);   // nad pociągiem
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  /* ================= tła krain (SVG, styl 2D z gradientami) ================= */
  const svg = (w, body, defs) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${H}" viewBox="0 0 ${w} ${H}"><defs>${defs || ''}</defs>${body}</svg>`);
  function rnd(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  const gv = (id, ...c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.map((x, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${x}"/>`).join('')}</linearGradient>`;
  const rg = (id, c1, c2) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}" stop-opacity="0"/></radialGradient>`;
  // rysuje obiekt także „po drugiej stronie” kafla, żeby nic nie było ucięte na szwie
  const rep = (w, x, m, f) => f(x) + (x > w - m ? f(x - w) : '') + (x < m ? f(x + w) : '');
  // grzbiet okresowy (koniec = początek)
  function ridge(w, base, amp, n, seed, fill, smooth, stroke) {
    const r = rnd(seed), p = []; for (let i = 0; i < n; i++) p.push(base - amp * (0.3 + 0.7 * r())); p.push(p[0]);
    let d = `M0 ${H} L0 ${p[0].toFixed(1)}`;
    for (let i = 1; i < p.length; i++) {
      const x = w * i / n, px = w * (i - 1) / n;
      d += smooth ? ` C${(px + w / n / 2).toFixed(1)} ${p[i - 1].toFixed(1)} ${(x - w / n / 2).toFixed(1)} ${p[i].toFixed(1)} ${x.toFixed(1)} ${p[i].toFixed(1)}` : ` L${x.toFixed(1)} ${p[i].toFixed(1)}`;
    }
    return `<path d="${d} L${w} ${H} Z" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="2"` : ''}/>`;
  }
  // wysokość grzbietu w punkcie x (do sadzenia drzew na zboczu)
  function ridgeY(w, base, amp, n, seed, smooth) {
    const r = rnd(seed), p = []; for (let i = 0; i < n; i++) p.push(base - amp * (0.3 + 0.7 * r())); p.push(p[0]);
    return x => { const t = x / w * n, i = Math.min(n - 1, Math.floor(t)), f = t - i, e = smooth ? f * f * (3 - 2 * f) : f; return p[i] + (p[i + 1] - p[i]) * e; };
  }
  // świerk: dwa odcienie (światło z lewej), pień
  const spruce = (x, y, s, L, D) => {
    let o = `<rect x="${x - 3 * s}" y="${y - 16 * s}" width="${6 * s}" height="${16 * s}" fill="#4a3426"/>`;
    for (let k = 0; k < 4; k++) {
      const top = y - (120 - k * 22) * s, bot = y - (14 + (3 - k) * 20) * s, half = (18 + k * 9) * s;
      o += `<path d="M${x} ${top} L${x - half} ${bot} L${x} ${bot - 6 * s} Z" fill="${L}"/><path d="M${x} ${top} L${x + half} ${bot} L${x} ${bot - 6 * s} Z" fill="${D}"/>`;
    }
    return o;
  };
  // drzewo liściaste: korona z trzech kul z cieniem
  const leafy = (x, y, s, L, D) => `<rect x="${x - 4 * s}" y="${y - 44 * s}" width="${8 * s}" height="${44 * s}" fill="#5a4231"/>
    <circle cx="${x + 10 * s}" cy="${y - 62 * s}" r="${30 * s}" fill="${D}"/><circle cx="${x - 14 * s}" cy="${y - 58 * s}" r="${26 * s}" fill="${D}"/>
    <circle cx="${x - 4 * s}" cy="${y - 80 * s}" r="${28 * s}" fill="${L}"/><circle cx="${x - 16 * s}" cy="${y - 66 * s}" r="${16 * s}" fill="${L}" opacity=".9"/>`;
  const poplar = (x, y, s, L, D) => `<rect x="${x - 3 * s}" y="${y - 20 * s}" width="${6 * s}" height="${20 * s}" fill="#5a4231"/>
    <ellipse cx="${x}" cy="${y - 90 * s}" rx="${17 * s}" ry="${78 * s}" fill="${D}"/><ellipse cx="${x - 5 * s}" cy="${y - 96 * s}" rx="${10 * s}" ry="${66 * s}" fill="${L}"/>`;
  const house = (x, y, s, wall, roof, win) => `<rect x="${x}" y="${y - 46 * s}" width="${78 * s}" height="${46 * s}" fill="${wall}"/>
    <rect x="${x + 52 * s}" y="${y - 46 * s}" width="${26 * s}" height="${46 * s}" fill="#000" opacity=".12"/>
    <path d="M${x - 6 * s} ${y - 44 * s} L${x + 39 * s} ${y - 80 * s} L${x + 84 * s} ${y - 44 * s} Z" fill="${roof}"/>
    <path d="M${x + 39 * s} ${y - 80 * s} L${x + 84 * s} ${y - 44 * s} L${x + 50 * s} ${y - 44 * s} Z" fill="#000" opacity=".15"/>
    <rect x="${x + 56 * s}" y="${y - 84 * s}" width="${8 * s}" height="${18 * s}" fill="${roof}"/>
    <rect x="${x + 12 * s}" y="${y - 32 * s}" width="${14 * s}" height="${14 * s}" fill="${win}"/><rect x="${x + 36 * s}" y="${y - 32 * s}" width="${14 * s}" height="${14 * s}" fill="${win}"/>`;
  function clouds(seed, top, bot, n) {
    const w = 3200, r = rnd(seed); let o = '';
    for (let i = 0; i < (n || 6); i++) {
      const x = 150 + r() * (w - 300), y = 110 + r() * 230, k = 0.6 + r() * 0.9;
      o += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${k.toFixed(2)})" fill="url(#cl)"><ellipse cx="0" cy="0" rx="120" ry="32"/><ellipse cx="-50" cy="-14" rx="56" ry="34"/><ellipse cx="28" cy="-30" rx="62" ry="44"/><ellipse cx="80" cy="-8" rx="46" ry="28"/></g>`;
    }
    return svg(w, o, gv('cl', top, top, bot));
  }
  // trawa na pierwszym planie, rozmyta w poziomie (wrażenie prędkości)
  function grass(L, D, seed) {
    const w = 2600, r = rnd(seed); let o = '';
    for (let i = 0; i < 34; i++) {
      const x = r() * w, hh = 26 + r() * 70, c = r() < 0.5 ? L : D;
      o += rep(w, x, 60, X => `<path d="M${X} ${H} Q${X + 6} ${H - hh * 0.6} ${X + 18} ${H - hh} Q${X + 16} ${H - hh * 0.45} ${X + 32} ${H} Z" fill="${c}"/>`);
    }
    return svg(w, `<g filter="url(#mb)">${o}</g>`, `<filter id="mb" x="-5%" y="0" width="110%" height="100%"><feGaussianBlur stdDeviation="9 0"/></filter>`);
  }
  // szyb kopalniany (wieża wyciągowa) – sylwetka
  const shaft = (x, y, s, c) => `<path d="M${x} ${y} L${x + 30 * s} ${y - 150 * s} L${x + 40 * s} ${y - 150 * s} L${x + 70 * s} ${y} Z" fill="none" stroke="${c}" stroke-width="${6 * s}"/>
    <path d="M${x + 12 * s} ${y - 60 * s} L${x + 58 * s} ${y - 60 * s} M${x + 20 * s} ${y - 105 * s} L${x + 50 * s} ${y - 105 * s} M${x + 70 * s} ${y} L${x + 40 * s} ${y - 130 * s}" stroke="${c}" stroke-width="${4 * s}"/>
    <rect x="${x + 22 * s}" y="${y - 162 * s}" width="${26 * s}" height="${14 * s}" fill="${c}"/><circle cx="${x + 28 * s}" cy="${y - 168 * s}" r="${12 * s}" fill="none" stroke="${c}" stroke-width="${4 * s}"/><circle cx="${x + 44 * s}" cy="${y - 168 * s}" r="${12 * s}" fill="none" stroke="${c}" stroke-width="${4 * s}"/>`;
  function windows(x, y0, y1, w, r, lit, p) { let o = ''; for (let yy = y0; yy < y1 - 10; yy += 20) for (let xx = x + 8; xx < x + w - 10; xx += 16) if (r() < p) o += `<rect x="${xx.toFixed(0)}" y="${yy.toFixed(0)}" width="7" height="10" fill="${lit}"/>`; return o; }

  function placeholderKrainy() {
    const K = [];
    /* --- Mazowsze: pola, topole, gospodarstwa --- */
    {
      const w2 = 2000, fy = ridgeY(w2, 750, 40, 5, 12, true);
      let mid = ridge(w2, 750, 40, 5, 12, 'url(#hm)', true);
      const r = rnd(5);
      for (let i = 0; i < 5; i++) { const x0 = i * 400 + r() * 60; mid += `<path d="M${x0} ${fy(x0) + 14} L${x0 + 260} ${fy(x0 + 260) + 14} L${x0 + 300} ${H} L${x0 - 40} ${H} Z" fill="${i % 2 ? '#d8bd5c' : '#8fb552'}" opacity=".75"/>`; }
      for (let i = 0; i < 9; i++) { const x = 60 + i * 34; mid += poplar(x, fy(x) + 4, 0.85, '#7da656', '#4f7a3a'); }
      mid += house(1180, fy(1220) + 6, 1.1, '#efe6d2', '#b4513a', '#6d8796') + house(1290, fy(1320) + 8, 0.9, '#e6dcc3', '#8f3f2e', '#6d8796');
      for (let i = 0; i < 4; i++) { const x = 1560 + i * 70; mid += `<ellipse cx="${x}" cy="${fy(x) + 14}" rx="22" ry="14" fill="#d9b85a"/><ellipse cx="${x - 5}" cy="${fy(x) + 10}" rx="12" ry="7" fill="#ebd17a"/>`; }
      const w3 = 1800, ny = ridgeY(w3, 815, 20, 4, 13, true); let near = ridge(w3, 815, 20, 4, 13, 'url(#hn)', true);
      const r3 = rnd(8); for (let i = 0; i < 7; i++) { const x = (i + r3() * 0.5) * w3 / 7; near += rep(w3, x, 70, X => leafy(X, ny(X) + 6, 1.25 + r3() * 0.4, '#79a84e', '#4b7a34')); }
      for (let x = 10; x < w3; x += 90) near += `<rect x="${x}" y="${ny(x) - 24}" width="7" height="34" fill="#7b6249"/>`;
      near += `<path d="M0 ${ny(0) - 16} ${Array.from({ length: 19 }, (_, i) => `L${i * 100} ${(ny(Math.min(w3, i * 100)) - 16).toFixed(1)}`).join(' ')}" stroke="#7b6249" stroke-width="4" fill="none"/>`;
      let far = ridge(2600, 690, 80, 7, 11, 'url(#hf)', true);
      const ffy = ridgeY(2600, 690, 80, 7, 11, true), rf = rnd(21);
      for (let i = 0; i < 150; i++) { const x = rf() * 2600; far += `<circle cx="${x.toFixed(0)}" cy="${(ffy(x) + 10).toFixed(0)}" r="${(10 + rf() * 12).toFixed(1)}" fill="${rf() < 0.5 ? '#8ea99c' : '#86a294'}"/>`; }
      far += `<path d="M1500 ${ffy(1500) + 6} l0 -70 l9 -18 l9 18 l0 70 Z" fill="#9aaeb0"/><rect x="1480" y="${ffy(1500) - 30}" width="20" height="34" fill="#9aaeb0"/>`;
      for (const x of [500, 2100]) far += `<path d="M${x} ${ffy(x) + 4} L${x + 14} ${ffy(x) - 110} L${x + 28} ${ffy(x) + 4} M${x + 2} ${ffy(x) - 80} L${x + 26} ${ffy(x) - 80} M${x - 8} ${ffy(x) - 104} L${x + 36} ${ffy(x) - 104}" stroke="#93a7ad" stroke-width="3" fill="none"/>`;
      K.push({ id: 'pola', nazwa: 'Mazowsze – pola', czas: 22, niebo: ['#4f9fe0', '#a9d3f2', '#e8f4fb'], teren: '#7a9c48', slonce: true, warstwy: {
        chmury: { plik: clouds(3, '#ffffff', '#c9dcec'), szer: 3200 },
        daleko: { plik: svg(2600, far, gv('hf', '#a8c2c4', '#b9cfc8')), szer: 2600 },
        srodek: { plik: svg(w2, mid, gv('hm', '#a6c86a', '#7fa64c')), szer: w2 },
        blisko: { plik: svg(w3, near, gv('hn', '#8fb45a', '#5d8a3c')), szer: w3 },
        przod: { plik: grass('#5e9a3a', '#3f7428', 7), szer: 2600 } } });
    }
    /* --- Puszcza: świerki w kilku planach, mgiełka --- */
    {
      const lay = (w, base, amp, n, seed, cnt, sc, L, D, g1, g2, id) => {
        const fy = ridgeY(w, base, amp, n, seed, true), r = rnd(seed + 7); let o = ridge(w, base, amp, n, seed, `url(#${id})`, true);
        for (let i = 0; i < cnt; i++) { const x = (i + r() * 0.8) * w / cnt, s = sc * (0.75 + r() * 0.5); o += rep(w, x, 60 * sc, X => spruce(X, fy(X) + 8, s, L, D)); }
        return svg(w, o, gv(id, g1, g2));
      };
      K.push({ id: 'las', nazwa: 'Puszcza', czas: 20, niebo: ['#6ea6cf', '#b9d6e2', '#e6efee'], teren: '#4b6a38', warstwy: {
        chmury: { plik: clouds(9, '#f8fbfc', '#d3e0e6', 4), szer: 3200 },
        daleko: { plik: lay(2600, 680, 60, 7, 21, 60, 0.7, '#8fb0a3', '#7c9f93', '#9bb9ad', '#8eac9f', 'a'), szer: 2600 },
        srodek: { plik: lay(2000, 755, 40, 5, 22, 30, 1.2, '#4f7d5a', '#355e42', '#4d7a55', '#3c6446', 'b'), szer: 2000 },
        blisko: { plik: lay(1800, 835, 16, 4, 23, 10, 2.2, '#3a6a3f', '#244a2c', '#355f39', '#284a2d', 'c'), szer: 1800 },
        przod: { plik: grass('#3f7a32', '#2b5a24', 17), szer: 2600 } } });
    }
    /* --- Beskidy: szczyty ze śniegiem, hale, chata --- */
    {
      const peaks = (w, base, seed, n, c1, c2) => {
        const r = rnd(seed); let o = '', x = -100;
        while (x < w) {
          const hw = 180 + r() * 220, ht = 180 + r() * 220, px = x + hw;
          const f = X => `<path d="M${X - hw} ${base} L${X - hw * 0.35} ${base - ht * 0.75} L${X} ${base - ht} L${X + hw * 0.4} ${base - ht * 0.7} L${X + hw} ${base} Z" fill="url(#mp)"/>
            <path d="M${X} ${base - ht} L${X + hw * 0.4} ${base - ht * 0.7} L${X + hw} ${base} L${X + 20} ${base} Z" fill="#2c3d5a" opacity=".18"/>
            <path d="M${X - hw * 0.22} ${base - ht * 0.8} L${X} ${base - ht} L${X + hw * 0.18} ${base - ht * 0.82} L${X + hw * 0.05} ${base - ht * 0.76} L${X - hw * 0.08} ${base - ht * 0.84} Z" fill="#f4f6fa"/>`;
          o += rep(w, px, hw + 10, f); x += hw * (1.1 + r() * 0.5);
        }
        return svg(w, o + `<rect x="0" y="${base - 2}" width="${w}" height="${H - base + 2}" fill="${c2}"/>`, gv('mp', c1, c2));
      };
      const w2 = 2000, fy = ridgeY(w2, 760, 140, 5, 32, true), r = rnd(6);
      let mid = ridge(w2, 760, 140, 5, 32, 'url(#hg)', true);
      for (let i = 0; i < 34; i++) { const x = r() * w2; mid += rep(w2, x, 40, X => spruce(X, fy(X) + 10, 0.55 + r() * 0.3, '#4c7a52', '#33583b')); }
      mid += `<g>${house(1320, fy(1350) + 4, 1, '#8a5a3a', '#5b3b2a', '#f2d38a')}</g>`;
      const w3 = 1800, ny = ridgeY(w3, 830, 40, 4, 33, true); let near = ridge(w3, 830, 40, 4, 33, 'url(#hn)', true);
      const r3 = rnd(9); for (let i = 0; i < 6; i++) { const x = (i + r3() * 0.6) * w3 / 6; near += rep(w3, x, 90, X => spruce(X, ny(X) + 8, 1.5 + r3() * 0.5, '#3f6c44', '#29492e')); }
      K.push({ id: 'gory', nazwa: 'Beskidy', czas: 24, niebo: ['#3f7fc6', '#93bde0', '#f3dcb6'], teren: '#5a7c43', slonce: true, warstwy: {
        chmury: { plik: clouds(5, '#ffffff', '#f0d6c4', 5), szer: 3200 },
        daleko: { plik: peaks(2800, 720, 31, 9, '#7d93b8', '#a6b6cc'), szer: 2800 },
        srodek: { plik: svg(w2, mid, gv('hg', '#86ad69', '#5d8648')), szer: w2 },
        blisko: { plik: svg(w3, near, gv('hn', '#79a35a', '#4f7a3c')), szer: w3 },
        przod: { plik: grass('#5d9440', '#3d6e2a', 27), szer: 2600 } } });
    }
    /* --- Śląsk nocą: szyby kopalń, familoki, latarnie --- */
    {
      const r = rnd(41); let far = '', x = 0;
      while (x < 2560) { const bw = 70 + r() * 110, bh = 90 + r() * 200; far += `<rect x="${x}" y="${790 - bh}" width="${bw}" height="${bh + 4}" fill="#1f2944"/>` + windows(x, 800 - bh, 790, bw, r, '#ffd77a', 0.3); x += bw + 8 + r() * 40; }
      far += shaft(420, 790, 1.2, '#1a2238') + shaft(1650, 790, 1, '#1a2238') + `<rect x="2150" y="470" width="30" height="320" fill="#1a2238"/><circle cx="2165" cy="476" r="6" fill="#ff4b4b"/><circle cx="2165" cy="476" r="18" fill="url(#rl)"/>`;
      const r2 = rnd(42); let mid = ''; x = 0;
      while (x < 1960) {   // familoki: cegła, dwuspadowy dach, ciepłe okna
        const bw = 150 + r2() * 90, bh = 120 + r2() * 50, y = 800;
        mid += `<rect x="${x}" y="${y - bh}" width="${bw}" height="${bh}" fill="#4a2a24"/><path d="M${x - 6} ${y - bh} L${x + bw / 2} ${y - bh - 46} L${x + bw + 6} ${y - bh} Z" fill="#2b1f22"/>` + windows(x + 6, y - bh + 14, y - 10, bw - 12, r2, '#ffcf73', 0.55);
        x += bw + 30 + r2() * 60;
      }
      let near = `<rect x="0" y="846" width="1600" height="40" fill="#121827"/>`;
      for (let i = 0; i < 8; i++) { const lx = i * 200 + 60; near += `<circle cx="${lx + 3}" cy="700" r="70" fill="url(#gl)"/><rect x="${lx}" y="700" width="7" height="150" fill="#0e1320"/><path d="M${lx + 3} 700 q14 -10 26 -2" stroke="#0e1320" stroke-width="5" fill="none"/><circle cx="${lx + 29}" cy="702" r="7" fill="#ffe1a0"/>`; }
      let stars = ''; const rs = rnd(77); for (let i = 0; i < 90; i++) stars += `<circle cx="${(rs() * 3200).toFixed(0)}" cy="${(rs() * 520).toFixed(0)}" r="${(0.8 + rs() * 1.6).toFixed(1)}" fill="#fff" opacity="${(0.4 + rs() * 0.6).toFixed(2)}"/>`;
      stars += `<circle cx="2400" cy="170" r="60" fill="url(#mg)"/><circle cx="2400" cy="170" r="30" fill="#f4ecd0"/><circle cx="2412" cy="162" r="26" fill="#14203f"/>`;
      K.push({ id: 'miasto', nazwa: 'Śląsk nocą', czas: 22, noc: true, niebo: ['#081227', '#1c2547', '#3b2f52'], teren: '#161c2b', warstwy: {
        chmury: { plik: svg(3200, stars, rg('mg', '#f4ecd0', '#f4ecd0')), szer: 3200 },
        daleko: { plik: svg(2560, far, rg('rl', '#ff4b4b', '#ff4b4b')), szer: 2560 },
        srodek: { plik: svg(1960, mid), szer: 1960 },
        blisko: { plik: svg(1600, near, rg('gl', '#ffd98a', '#ffd98a')), szer: 1600 } } });
    }
    // kolejność: pola, zima, puszcza, Śląsk nocą, Beskidy, zimowa noc
    return [K[0], zima(false), K[1], K[3], K[2], zima(true)];
  }

  // nagie drzewo: pień i rozgałęzienia (rekurencyjnie), lekko losowe
  function bare(x, y, s, c, r, op) {
    let o = '';
    const br = (x0, y0, len, ang, wd, d) => {
      const x1 = x0 + Math.cos(ang) * len, y1 = y0 - Math.sin(ang) * len;
      o += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${c}" stroke-width="${wd.toFixed(2)}" stroke-linecap="round"/>`;
      if (d <= 0) return;
      const n = 2 + (r() < 0.4 ? 1 : 0);
      for (let i = 0; i < n; i++) br(x1, y1, len * (0.62 + r() * 0.15), ang + (i - (n - 1) / 2) * (0.45 + r() * 0.3), wd * 0.66, d - 1);
    };
    br(x, y, 46 * s, Math.PI / 2 + (r() - 0.5) * 0.15, 7 * s, 5);
    return `<g opacity="${op || 1}">${o}</g>`;
  }
  // świerk przyprószony śniegiem
  const snowSpruce = (x, y, s) => spruce(x, y, s, '#4d6b5d', '#38524a') +
    [0, 1, 2, 3].map(k => { const top = y - (120 - k * 22) * s, half = (18 + k * 9) * s, bot = y - (14 + (3 - k) * 20) * s;
      return `<path d="M${x} ${top} L${x - half * 0.9} ${bot} Q${x - half * 0.3} ${bot - 8 * s} ${x} ${bot - 4 * s} Z" fill="#f3f6f9" opacity=".9"/>`; }).join('');
  function zima(noc) {
    const r = rnd(noc ? 191 : 91);
    const P = noc ? { f1: '#3b4b68', f2: '#4c5c7a', tf: '#2b3346', m1: '#aab9cf', m2: '#8798b3', tm: '#1f242d', n1: '#c3cfe0', n2: '#9eaec6', tn: '#1a1e25', sn: '#c8d3e3', dr1: '#b9c6d8', dr2: '#97a8c0', post: '#3b3029', cap: '#c9d4e4' }
      : { f1: '#d4dde5', f2: '#e4e9ee', tf: '#8a8f96', m1: '#eef2f6', m2: '#dde4ea', tm: '#5f5a56', n1: '#f6f9fb', n2: '#e1e7ed', tn: '#4a4441', sn: '#f4f7fa', dr1: '#f5f8fb', dr2: '#e3e9ef', post: '#6b5a4b', cap: '#f6f8fb' };
    let far = ridge(2600, 700, 70, 7, 91, 'url(#zf)', true); const ffy = ridgeY(2600, 700, 70, 7, 91, true);
    for (let i = 0; i < 60; i++) { const x = r() * 2600; far += rep(2600, x, 40, X => bare(X, ffy(X) + 8, 0.55 + r() * 0.3, P.tf, r, 0.45)); }
    const w2 = 2000, fy = ridgeY(w2, 760, 50, 5, 92, true); let mid = ridge(w2, 760, 50, 5, 92, 'url(#zm)', true);
    for (let i = 0; i < 14; i++) { const x = r() * w2; mid += rep(w2, x, 60, X => bare(X, fy(X) + 6, 0.9 + r() * 0.5, P.tm, r, 0.85)); }
    for (let i = 0; i < 6; i++) { const x = r() * w2; mid += rep(w2, x, 40, X => snowSpruce(X, fy(X) + 8, 0.6 + r() * 0.25)); }
    if (noc) for (const x of [420, 1380]) mid += house(x, fy(x + 40) + 6, 0.95, '#5a4b45', '#c9d4e4', '#ffcf73') + `<circle cx="${x + 40}" cy="${fy(x + 40) - 20}" r="60" fill="url(#zw)"/>`;
    const w3 = 1800, ny = ridgeY(w3, 830, 22, 4, 93, true); let near = ridge(w3, 830, 22, 4, 93, 'url(#zn)', true);
    for (let i = 0; i < 4; i++) { const x = (i + r() * 0.6) * w3 / 4; near += rep(w3, x, 90, X => bare(X, ny(X) + 6, 1.7 + r() * 0.5, P.tn, r)); }
    for (let i = 0; i < 3; i++) { const x = r() * w3; near += rep(w3, x, 70, X => snowSpruce(X, ny(X) + 8, 1.4 + r() * 0.4)); }
    for (let x = 30; x < w3; x += 110) near += `<rect x="${x}" y="${ny(x) - 26}" width="7" height="34" fill="${P.post}"/><ellipse cx="${x + 3.5}" cy="${ny(x) - 27}" rx="7" ry="3.5" fill="${P.cap}"/>`;
    // śnieg na podsypce (warstwa nad torem, rusza się z torem)
    const rs = rnd(94); let sn = '';
    for (let i = 0; i < 170; i++) { const x = rs() * 1094, y = TOR + 12 + rs() * 70; sn += rep(1094, x, 20, X => `<ellipse cx="${X.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(4 + rs() * 12).toFixed(1)}" ry="${(1.5 + rs() * 3).toFixed(1)}" fill="${P.sn}" opacity="${(0.55 + rs() * 0.4).toFixed(2)}"/>`); }
    let drifts = ''; const rd = rnd(95);
    for (let i = 0; i < 14; i++) { const x = rd() * 2600, hh = 30 + rd() * 50; drifts += rep(2600, x, 160, X => `<ellipse cx="${X.toFixed(0)}" cy="${H}" rx="${(90 + rd() * 120).toFixed(0)}" ry="${hh.toFixed(0)}" fill="${rd() < 0.5 ? P.dr1 : P.dr2}"/>`); }
    let sky = '';
    if (noc) { const rs2 = rnd(197); for (let i = 0; i < 70; i++) sky += `<circle cx="${(rs2() * 3200).toFixed(0)}" cy="${(rs2() * 480).toFixed(0)}" r="${(0.8 + rs2() * 1.4).toFixed(1)}" fill="#fff" opacity="${(0.35 + rs2() * 0.5).toFixed(2)}"/>`;
      sky += `<circle cx="900" cy="150" r="70" fill="url(#mg)"/><circle cx="900" cy="150" r="32" fill="#eef1f6"/>`; }
    return { id: noc ? 'zima-noc' : 'zima', nazwa: noc ? 'Zimowa noc' : 'Zima', czas: 24, noc: !!noc,
      niebo: noc ? ['#070f22', '#18264a', '#33456b'] : ['#9fb0c2', '#cfd8e1', '#eef1f4'], teren: noc ? '#a4b3c8' : '#e6ecf1', snieg: true, iskry: true, warstwy: {
      chmury: noc ? { plik: svg(3200, sky, rg('mg', '#eef1f6', '#eef1f6')), szer: 3200 } : undefined,
      daleko: { plik: svg(2600, far, gv('zf', P.f1, P.f2)), szer: 2600 },
      srodek: { plik: svg(w2, mid, gv('zm', P.m1, P.m2) + rg('zw', '#ffd27a', '#ffd27a')), szer: w2 },
      blisko: { plik: svg(w3, near, gv('zn', P.n1, P.n2)), szer: w3 },
      tor2: { plik: svg(1094, sn), szer: 1094 },
      przod: { plik: svg(2600, `<g filter="url(#mb)">${drifts}</g>`, `<filter id="mb" x="-5%" y="0" width="110%" height="100%"><feGaussianBlur stdDeviation="8 0"/></filter>`), szer: 2600 } } };
  }
  // płatki śniegu – kafel 512 × 512 px projektowych
  const SNOW = (() => { const r = rnd(96); let o = ''; for (let i = 0; i < 70; i++) o += `<circle cx="${(r() * 512).toFixed(1)}" cy="${(r() * 512).toFixed(1)}" r="${(1.2 + r() * 2.6).toFixed(1)}" fill="#fff" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${o}</svg>`); })();
  // tor zastępczy (gdy manifest nie podaje pliku toru)
  function track(ground, night) {
    const w = 2400, pc = night ? '#3b4247' : '#59636a';
    let s = `<rect x="0" y="${TOR + 34}" width="${w}" height="${H - TOR - 34}" fill="${ground}"/><path d="M0 ${TOR + 6} L${w} ${TOR + 6} L${w} ${TOR + 40} L0 ${TOR + 40} Z" fill="#9a938a"/>`;
    for (let x = 0; x < w; x += 24) s += `<rect x="${x + 4}" y="${TOR + 4}" width="15" height="8" fill="#5a4636"/>`;
    s += `<rect x="0" y="${TOR - 6}" width="${w}" height="8" fill="#8b949a"/><rect x="190" y="560" width="16" height="${TOR - 552}" fill="${pc}"/><line x1="0" y1="621" x2="${w}" y2="621" stroke="${pc}" stroke-width="3"/>`;
    return svg(w, s);
  }
  // pociąg zastępczy (gdy manifest nie podaje pociągu)
  function placeholderTrain() {
    const car = (len, c) => svg(len, `<rect x="4" y="${H - 190}" width="${len - 8}" height="150" rx="14" fill="${c}"/><rect x="4" y="${H - 80}" width="${len - 8}" height="10" fill="#d9480f"/>${Array.from({ length: Math.floor(len / 90) }, (_, i) => `<rect x="${40 + i * 90}" y="${H - 166}" width="56" height="40" rx="5" fill="#bfe0f2"/>`).join('')}<circle cx="${len * 0.15}" cy="${H - 24}" r="22" fill="#2b3136"/><circle cx="${len * 0.85}" cy="${H - 24}" r="22" fill="#2b3136"/>`);
    return { czolo: 0.74, elementy: [{ plik: car(680, '#e8e2d6'), szer: 680, wys: H }, { plik: car(980, '#e8e2d6'), szer: 980, wys: H, sprzeg: 6 }] };
  }

  /* ================= semafor SBL (przed torem, po prawej stronie jadącego pociągu) ================= */
  // semafor SBL wg zdjęcia: czarna głowica z trzema daszkami (komory od góry: zielona, czerwona, pomarańczowa),
  // tabliczka z numerem pod głowicą, wysięgnik na szczycie białego masztu, czarna drabina z białą barierką.
  // Niższy niż sieć trakcyjna. Daszki skierowane w stronę nadjeżdżającego pociągu (w lewo).
  function sblSvg(nr) {
    const halo = (id, c) => `<radialGradient id="h${id}"><stop offset=".25" stop-color="${c}" stop-opacity=".6"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
    const lens = (cy, cls, col) => `<g class="${cls}">
      <circle cx="21" cy="${cy}" r="6.2" fill="#2a2d30" stroke="#3c4044" stroke-width="1"/>
      <circle class="on" cx="21" cy="${cy}" r="17" fill="url(#h${cls})"/><circle class="on" cx="21" cy="${cy}" r="5.6" fill="${col}"/><circle class="on" cx="19.4" cy="${cy - 1.8}" r="1.5" fill="#fff" opacity=".65"/>
      <path d="M27 ${cy - 8} L4 ${cy - 4.5} Q1.5 ${cy - 3} 3 ${cy - 1} L27 ${cy - 3.5} Z" fill="#141617"/><path d="M27 ${cy - 8} L4 ${cy - 4.5} L5 ${cy - 3.6} L27 ${cy - 6.6} Z" fill="#33373a"/></g>`;
    let ladder = '';
    const pts = [[33, 250], [33, 130], [15, 74], [11, 16]];   // drabina: pion przy maszcie, odgięcie pod głowicę
    for (const dx of [0, 4]) ladder += `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + (p[0] + dx) + ' ' + p[1]).join(' ')}" stroke="#1d1f20" stroke-width="1.3" fill="none"/>`;
    for (let y = 244; y > 134; y -= 9) ladder += `<line x1="33" y1="${y}" x2="37" y2="${y}" stroke="#1d1f20" stroke-width="1"/>`;
    return `<svg viewBox="0 0 60 260" width="60" height="260" xmlns="http://www.w3.org/2000/svg" style="overflow:visible"><defs>${halo('l-g', '#3dff7a')}${halo('l-r', '#ff3b30')}${halo('l-o', '#ffae2b')}</defs>
      ${ladder}
      <path d="M3 10 L3 48 M9 8 L9 46 M3 16 L9 15 M3 26 L9 25 M3 36 L9 35 M3 46 L9 45" stroke="#e9ebe8" stroke-width="1.3" fill="none"/>
      <rect x="40" y="76" width="7" height="166" fill="#f3f4f1"/><rect x="44.5" y="76" width="2.5" height="166" fill="#cfd2ce"/>
      <rect x="39" y="236" width="9" height="3" fill="#bfc2be"/><rect x="38.5" y="242" width="10" height="18" rx="1.5" fill="#4a4f53"/>
      <rect x="26" y="70" width="22" height="7" rx="2" fill="#eef0ec"/><rect x="41" y="66" width="6" height="6" fill="#e2e4e0"/>
      <rect x="18" y="60" width="9" height="12" fill="#d9dbd7"/>
      <rect x="13" y="50" width="17" height="11" fill="#fff" stroke="#222" stroke-width=".8"/><text x="21.5" y="58.6" font-family="Arial,sans-serif" font-size="7.5" font-weight="700" text-anchor="middle" fill="#111">${nr}</text>
      <rect x="10" y="0" width="23" height="51" rx="10" fill="#17191b"/><rect x="10" y="2" width="4" height="47" rx="2" fill="#2c3033"/>
      ${lens(11, 'l-g', '#3dff7a')}${lens(26, 'l-r', '#ff3b30')}${lens(41, 'l-o', '#ffae2b')}</svg>`;
  }

  /* ================= pas zieleni przed torem: rośliny i zagrody ze zwierzętami (tylko w dzień) ================= */
  const PAS_F = 1.5, PAS_Y = 1046;   // pas leży bliżej widza niż tor: szybszy ruch, trochę większa skala
  const legs = (xs, y, h, c) => xs.map(x => `<rect x="${x}" y="${y}" width="4" height="${h}" rx="1.5" fill="${c}"/>`).join('');
  const ANIM = {
    owca: (x, y, f) => `<g transform="translate(${x} ${y})${f ? ' scale(-1 1)' : ''}">${legs([-14, -6, 6, 13], -12, 12, '#2e2a28')}
      <g fill="#ddd6c8"><circle cx="-12" cy="-22" r="10"/><circle cx="2" cy="-24" r="11"/><circle cx="13" cy="-21" r="9"/></g>
      <g fill="#f6f3ec"><circle cx="-10" cy="-25" r="9"/><circle cx="3" cy="-28" r="10"/><circle cx="12" cy="-24" r="8"/><circle cx="-2" cy="-19" r="9"/></g>
      <ellipse cx="22" cy="-22" rx="6.5" ry="5" fill="#2e2a28" transform="rotate(25 22 -22)"/><ellipse cx="20" cy="-27" rx="3.5" ry="2" fill="#2e2a28"/></g>`,
    krowa: (x, y, f, brown) => { const b = brown ? '#8a5a3c' : '#f4f2ee', p = brown ? '#6e452c' : '#232323';
      return `<g transform="translate(${x} ${y})${f ? ' scale(-1 1)' : ''}">${legs([-30, -22, 18, 26], -22, 22, b === '#f4f2ee' ? '#d9d6d0' : '#6e452c')}
      <rect x="-36" y="-52" width="66" height="34" rx="12" fill="${b}"/>${brown ? '' : `<path d="M-24 -52 q10 4 6 16 q-10 2 -14 -8 Z M4 -48 q12 -2 14 10 q-6 8 -16 2 Z" fill="${p}"/>`}
      <rect x="-36" y="-30" width="66" height="10" rx="5" fill="#000" opacity=".08"/><ellipse cx="-8" cy="-18" rx="7" ry="4" fill="#f2b7b5"/>
      <rect x="24" y="-60" width="18" height="20" rx="7" fill="${b}"/><rect x="36" y="-50" width="10" height="11" rx="4" fill="#e9b7ad"/>
      <path d="M26 -60 q-4 -6 -1 -9 M38 -60 q4 -6 1 -9" stroke="#e7dcc4" stroke-width="2.5" fill="none"/><circle cx="34" cy="-54" r="1.6" fill="#111"/>
      <path d="M-36 -46 q-8 6 -6 20" stroke="${p}" stroke-width="2.5" fill="none"/></g>`; },
    kon: (x, y, f) => `<g transform="translate(${x} ${y})${f ? ' scale(-1 1)' : ''}">${legs([-28, -20, 16, 24], -30, 30, '#5b3a26')}
      <rect x="-34" y="-58" width="64" height="30" rx="14" fill="#7a4c2f"/><path d="M22 -54 L36 -82 L48 -78 L40 -50 Z" fill="#7a4c2f"/>
      <rect x="40" y="-86" width="16" height="12" rx="5" fill="#7a4c2f"/><path d="M24 -56 L34 -84" stroke="#2d1d14" stroke-width="5"/><circle cx="48" cy="-82" r="1.6" fill="#111"/>
      <path d="M-34 -52 q-12 6 -8 26" stroke="#2d1d14" stroke-width="4" fill="none"/></g>`,
    ges: (x, y, f) => `<g transform="translate(${x} ${y})${f ? ' scale(-1 1)' : ''}">${legs([-2, 4], -6, 6, '#e8902a')}
      <ellipse cx="0" cy="-12" rx="12" ry="8" fill="#f6f5f1"/><path d="M8 -14 Q12 -30 16 -32" stroke="#f6f5f1" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M17 -33 l6 2 l-6 2 Z" fill="#e8902a"/><circle cx="15.5" cy="-33" r="1.1" fill="#111"/><path d="M-12 -14 q-6 -2 -4 4" fill="#dedbd3"/></g>`
  };
  function fence(w, y, h) {
    let o = `<rect x="0" y="${y - h + 6}" width="${w}" height="3" fill="#8b6c4e"/><rect x="0" y="${y - h / 2}" width="${w}" height="3" fill="#8b6c4e"/>`;
    for (let x = 2; x <= w - 4; x += 38) o += `<rect x="${x}" y="${y - h}" width="5" height="${h + 2}" fill="#7a5c40"/><rect x="${x}" y="${y - h}" width="2" height="${h + 2}" fill="#9a7a5a"/>`;
    return o;
  }
  const PLANTS = [
    () => { let o = ''; for (let i = 0; i < 7; i++) o += `<path d="M${10 + i * 5} 60 Q${8 + i * 6} ${30 - i % 3 * 6} ${4 + i * 7} ${18 + i % 2 * 8}" stroke="#4f8a34" stroke-width="2.5" fill="none"/>`;
      return [50, 60, o + ['#ffd23f', '#ff6b6b', '#ffffff', '#b07cff'].map((c, i) => `<circle cx="${8 + i * 11}" cy="${20 + (i % 2) * 8}" r="4.5" fill="${c}"/><circle cx="${8 + i * 11}" cy="${20 + (i % 2) * 8}" r="1.6" fill="#f0a020"/>`).join('')]; },
    () => [70, 50, `<ellipse cx="35" cy="34" rx="34" ry="18" fill="#4c7f37"/><ellipse cx="28" cy="28" rx="22" ry="14" fill="#69a04a"/><ellipse cx="46" cy="30" rx="16" ry="11" fill="#5d9442"/>`],
    () => [40, 90, `<rect x="18" y="40" width="4" height="50" fill="#4f8a34"/><path d="M20 70 q-14 -6 -16 -16 q12 2 16 12 M20 60 q14 -6 16 -16 q-12 2 -16 12" fill="#5d9442"/>
      <circle cx="20" cy="30" r="15" fill="#f5c018"/><circle cx="20" cy="30" r="7" fill="#6b4220"/>`],
    () => { let o = ''; for (let i = 0; i < 12; i++) o += `<path d="M${6 + i * 4} 50 Q${4 + i * 4} ${24 + (i % 4) * 4} ${10 + i * 4} ${6 + (i % 3) * 6}" stroke="${i % 2 ? '#7aa84e' : '#5c8c3b'}" stroke-width="2" fill="none"/>`; return [56, 50, o]; }
  ];
  function pasItem(r) {
    if (r() < 0.55) { const [w, h, body] = PLANTS[Math.floor(r() * PLANTS.length)](); return { w, h, body }; }
    const kind = ['owca', 'owca', 'krowa', 'kon', 'ges'][Math.floor(r() * 5)], n = 2 + (r() < 0.45 ? 1 : 0);
    const step = { owca: 62, krowa: 112, kon: 112, ges: 40 }[kind], w = 40 + n * step, h = kind === 'kon' ? 100 : kind === 'krowa' ? 78 : 56;
    let body = fence(w, h - 4, kind === 'ges' ? 26 : 40), brown = r() < 0.5;
    for (let i = 0; i < n; i++) body += ANIM[kind](34 + i * step + (r() - 0.5) * 14, h - 6 + (r() < 0.5 ? 0 : 2), r() < 0.35, brown);
    body += `<rect x="0" y="${h - 9}" width="${w}" height="3" fill="#7a5c40" opacity=".85"/>`;   // dolna żerdź przed zwierzętami
    return { w, h, body };
  }

  const SBL_K = 1.15;   // semafor stoi bliżej widza niż pociąg – trochę większy

  /* ================= silnik sceny ================= */
  class Scena {
    constructor(el, opt) {
      this.el = el; this.opt = Object.assign({ manifest: null, rysunki: null, tryb: el.dataset.tryb || 'jedzie', predkosc: 1, zoom: 1, szyna: null, losowo: null }, opt || {});
      this.tryb = this.opt.tryb; this.cam = 0; this.T = 0; this.v = 0; this.t = 0; this.ki = 0; this.kStart = 0; this.paused = false;
      this.sbl = []; this.nextSbl = 0; this.sblNr = 100 + Math.floor(Math.random() * 800); this.arcT = 1; this.arcOn = 0;
    }
    async init() {
      let m = null;
      if (this.opt.manifest) try { const r = await fetch(this.opt.manifest, { cache: 'no-cache' }); if (r.ok) m = await r.json(); } catch (_) {}
      const base = this.opt.manifest ? new URL(this.opt.manifest, location.href) : new URL(location.href);
      const abs = p => !p || /^data:/.test(p) ? p : new URL(p, base).href;
      const torAll = m && m.tor ? Object.assign({}, m.tor, { plik: abs(m.tor.plik) }) : null;   // wspólny tor dla wszystkich krain
      this.krainy = (m && m.krainy && m.krainy.length ? m.krainy : placeholderKrainy()).map(k => {
        const w = {}; for (const [n] of WARSTWY) if (k.warstwy && k.warstwy[n]) w[n] = Object.assign({}, k.warstwy[n], { plik: abs(k.warstwy[n].plik) });
        if (!w.tor || (torAll && !(m && m.krainy && m.krainy.length))) w.tor = torAll || { plik: track(k.teren || '#7c9a55', k.noc), szer: 2400 };
        return Object.assign({ czas: 20 }, k, { warstwy: w });
      });
      const pt = m && m.pociag ? m.pociag : null;
      this.train = pt ? fixTrain(pt, abs) : placeholderTrain();
      this.speed = ((m && m.predkosc) || 520) * this.opt.predkosc;   // px projektowe / s
      const los = this.opt.losowo != null ? this.opt.losowo : !!(m && m.losowo);
      if (los) this.ki = Math.floor(Math.random() * this.krainy.length);   // losowa kraina na start
      this.el.classList.add('sc');
      this.el.innerHTML = '<div class="sc-kr-box"></div><div class="sc-pociag"></div><div class="sc-sbl"></div><div class="sc-pas"></div><div class="sc-front-box"></div><div class="sc-snieg"></div>';
      this.krBox = this.el.querySelector('.sc-kr-box'); this.frBox = this.el.querySelector('.sc-front-box'); this.trEl = this.el.querySelector('.sc-pociag');
      this.sblBox = this.el.querySelector('.sc-sbl'); this.pasBox = this.el.querySelector('.sc-pas'); this.pas = []; this.nextPas = 0; this.pasR = rnd(Date.now() % 100000); this.snow = this.el.querySelector('.sc-snieg'); this.snow.style.backgroundImage = `url("${SNOW}")`;
      this.measure();
      const k0 = this.krainy[this.ki];
      this.cur = this.buildKraina(k0); this.cur.back.style.opacity = this.cur.front.style.opacity = 1;
      this.el.classList.toggle('sc-noc', !!k0.noc); this.el.classList.toggle('sc-zima', !!k0.snieg); this.el.classList.toggle('sc-iskry', !!k0.iskry);
      this.buildTrain(); this.preload(this.ki + 1);
      new ResizeObserver(() => this.resize()).observe(this.el);
      const vw = this.W / this.s;
      if (this.tryb === 'jedzie') this.T = -0.02 * vw; else this.T = Math.min(this.train.czolo, 0.95) * vw;
      this.v = this.tryb === 'stoi' ? 0 : this.tryb === 'tlo' ? this.speed * 0.45 : this.speed;
      this.emit();
      document.addEventListener('visibilitychange', () => { this.last = 0; });
      new IntersectionObserver(e => { this.visible = e[0].isIntersecting; this.last = 0; }).observe(this.el);
      this.visible = true; this.step(0); this.frame();
      if (!reduce.matches) requestAnimationFrame(t => this.loop(t));
      reduce.addEventListener && reduce.addEventListener('change', () => { if (!reduce.matches) requestAnimationFrame(t => this.loop(t)); });
      return this;
    }
    // skala i przesunięcie: zoom < 1 pomniejsza scenę, „szyna” (0–1) ustawia wysokość szyny w bloku
    measure() {
      const hh = this.el.clientHeight, z = typeof this.opt.zoom === 'function' ? this.opt.zoom() : this.opt.zoom || 1;
      const sz = typeof this.opt.szyna === 'function' ? this.opt.szyna() : this.opt.szyna;
      this.s = hh / H * z; this.W = this.el.clientWidth; this.oy = sz ? hh * sz - TOR * this.s : 0;
    }
    resize() { this.measure(); for (const k of [this.cur, this.next]) if (k) this.sizeKraina(k); this.placeTrain(); for (const g of this.sbl) this.placeSbl(g); for (const g of this.pas) this.placePas(g); this.frame(); }
    buildKraina(k) {
      const back = document.createElement('div'), front = document.createElement('div');
      back.className = front.className = 'sc-kr' + (k.noc ? ' noc' : '') + (k.snieg ? ' zima' : ''); back.style.opacity = front.style.opacity = 0;
      back.style.background = `linear-gradient(${(k.niebo || ['#9cc9ea', '#eef6fb']).join(',')})`;
      if (k.slonce) back.insertAdjacentHTML('beforeend', '<div class="sc-slonce"></div>');
      const layers = []; let teren = null;
      for (const [n, f] of WARSTWY) {
        const L = k.warstwy[n]; if (!L) continue;
        if (n === 'tor') { teren = document.createElement('div'); teren.className = 'sc-teren'; teren.style.background = k.teren || '#6f8a4c'; back.appendChild(teren); }
        const d = document.createElement('div'); d.className = 'sc-w sc-w-' + n; d.style.backgroundImage = `url("${L.plik}")`;
        (PRZOD.has(n) ? front : back).appendChild(d); layers.push({ d, f: L.wspolczynnik || f, w: L.szer || 2400 });
      }
      this.krBox.appendChild(back); this.frBox.appendChild(front);
      const K = { k, back, front, layers, teren };
      this.sizeKraina(K); return K;
    }
    sizeKraina(K) {
      for (const L of K.layers) { const tw = L.w * this.s; L.tw = tw; Object.assign(L.d.style, { width: (Math.ceil(this.W / tw) + 1) * tw + 'px', height: H * this.s + 'px', top: this.oy + 'px', backgroundSize: `${tw}px ${H * this.s}px` }); }
      if (K.teren) K.teren.style.top = this.oy + 930 * this.s + 'px';
      const st = 512 * this.s; Object.assign(this.snow.style, { backgroundSize: `${st}px ${st}px`, width: this.W + st + 'px', height: this.el.clientHeight + st + 'px', top: -st + 'px', left: 0 });
    }
    buildTrain() {
      this.trEl.innerHTML = ''; this.cars = []; this.wheels = []; let x = 0; const parts = [];
      for (const e of this.train.elementy) { x += e.sprzeg || 0; parts.push({ e, x }); x += e.szer; }
      this.trLen = x;
      parts.forEach(({ e, x: ox }) => {   // czoło po prawej: element 0 (lokomotywa) najbardziej z prawej
        const left = x - ox - e.szer, els = [];
        for (const [src, cls] of [[e.plik, 'sc-car' + (e.plikNoc ? ' ma-noc' : '')], [e.plikNoc, 'sc-car sc-car-noc']]) {
          if (!src) continue;   // wersja nocna (okna świecą) nakłada się płynnie na dzienną
          const im = document.createElement('img'); im.src = src; im.alt = ''; im.className = cls; im.draggable = false; im.decoding = 'async';
          if (e.odwrocony) im.style.transform = 'scaleX(-1)';
          this.trEl.appendChild(im); els.push(im);
        }
        this.cars.push({ els, l: left, w: e.szer, h: e.wys || 260 });
        for (const k of e.kola || []) { const w = document.createElement('img'); w.src = k.plik; w.alt = ''; w.className = 'sc-wheel'; this.trEl.appendChild(w); this.wheels.push({ el: w, x: left + (e.odwrocony ? e.szer - k.x : k.x), r: k.r }); }
      });
      const lead = this.cars[0], le = this.train.elementy[0];
      this.lokoLen = lead.w;
      this.lamp = document.createElement('div'); this.lamp.className = 'sc-lampa'; this.trEl.appendChild(this.lamp); this.lampX = lead.l + lead.w;
      // łuk elektryczny na styku ślizgu pantografu z przewodem jezdnym (kraina z „iskry”)
      this.arcGlow = document.createElement('div'); this.arcGlow.className = 'sc-luk-swiatlo'; this.trEl.appendChild(this.arcGlow);
      this.arc = document.createElement('div'); this.arc.className = 'sc-luk'; this.trEl.appendChild(this.arc);
      this.arcX = lead.l + (le.luk ? le.luk.x : lead.w * 0.27); this.arcY = TOR + (le.luk ? le.luk.y : -lead.h + 2);
      this.placeTrain();
    }
    placeTrain() {
      if (!this.cars) return;
      const s = this.s;
      for (const c of this.cars) for (const el of c.els) Object.assign(el.style, { left: c.l * s + 'px', width: c.w * s + 'px', height: c.h * s + 'px', top: (TOR - c.h) * s + 'px' });
      for (const w of this.wheels) Object.assign(w.el.style, { width: 2 * w.r * s + 'px', height: 2 * w.r * s + 'px', left: (w.x - w.r) * s + 'px', top: (TOR - 2 * w.r) * s + 'px' });
      // światło reflektorów zaczyna się ok. 1 m przed czołem (nie oświetla samej lokomotywy) i pada na tor 1–2 m dalej
      Object.assign(this.lamp.style, { left: (this.lampX + 40) * s + 'px', top: (TOR - 120) * s + 'px', width: 380 * s + 'px', height: 175 * s + 'px' });
      Object.assign(this.arc.style, { left: (this.arcX - 75) * s + 'px', top: (this.arcY - 75) * s + 'px', width: 150 * s + 'px', height: 150 * s + 'px' });
      Object.assign(this.arcGlow.style, { left: (this.arcX - 460) * s + 'px', top: (this.arcY - 440) * s + 'px', width: 920 * s + 'px', height: 880 * s + 'px' });
      Object.assign(this.trEl.style, { width: this.trLen * s + 'px', height: H * s + 'px', top: this.oy + 'px' });
    }
    // semafor SBL przed torem; podaje zielone, a gdy połowa lokomotywy go minie – czerwone (odstęp zajęty)
    spawnSbl(worldX) {
      const el = document.createElement('div'); el.className = 'sc-sig-sbl'; el.innerHTML = sblSvg(this.sblNr); this.sblNr += 1 + Math.floor(Math.random() * 2);
      this.sblBox.appendChild(el); const g = { el, x: worldX, red: false }; this.sbl.push(g); this.placeSbl(g);
    }
    spawnPas(x) {
      const it = pasItem(this.pasR), el = document.createElement('div'); el.className = 'sc-pas-el';
      el.innerHTML = `<svg viewBox="0 0 ${it.w} ${it.h}" width="${it.w}" height="${it.h}" xmlns="http://www.w3.org/2000/svg" style="overflow:visible">${it.body}</svg>`;
      this.pasBox.appendChild(el); const g = { el, x, w: it.w, h: it.h }; this.pas.push(g); this.placePas(g);
    }
    placePas(g) { const s = this.s * PAS_F; Object.assign(g.el.style, { width: g.w * s + 'px', height: g.h * s + 'px', top: this.oy + (PAS_Y * this.s - g.h * s) + 'px' }); }
    placeSbl(g) { const s = this.s * SBL_K; Object.assign(g.el.style, { width: 60 * s + 'px', height: 260 * s + 'px', top: this.oy + (938 * this.s - 260 * s) + 'px' }); }
    loop(t) {
      if (reduce.matches) return;
      requestAnimationFrame(tt => this.loop(tt));
      if (!this.visible || document.hidden || this.paused) { this.last = 0; return; }
      const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 0; this.last = t;
      if (!dt) return;
      this.step(dt);
      if (this.tryb !== 'stoi') {
        this.kStart += dt;
        if (!this.next && this.kStart > this.krainy[this.ki].czas && this.krainy.length > 1) this.change();
      }
      if (this.next) {
        this.fade = Math.min(1, this.fade + dt / 2.5); const a = this.fade;
        this.next.back.style.opacity = this.next.front.style.opacity = a;
        if (a >= 1) { this.cur.back.remove(); this.cur.front.remove(); this.cur = this.next; this.next = null; }
      }
      this.sparks(dt);
      this.frame();
    }
    // migotanie łuku: krótkie błyski w nieregularnych odstępach, czasem podwójne
    sparks(dt) {
      if (!this.el.classList.contains('sc-iskry') || this.v === 0) { if (this.arcOn) { this.arc.style.opacity = this.arcGlow.style.opacity = 0; this.arcOn = 0; } return; }
      this.arcT -= dt;
      if (this.arcOn > 0) { this.arcOn -= dt; if (this.arcOn <= 0) { this.arc.style.opacity = this.arcGlow.style.opacity = 0; if (Math.random() < 0.35) this.arcT = 0.06; } }
      else if (this.arcT <= 0) {
        this.arcOn = 0.05 + Math.random() * 0.12; this.arcT = 0.5 + Math.random() * 2.6;
        const o = (0.55 + Math.random() * 0.45).toFixed(2); this.arc.style.opacity = this.arcGlow.style.opacity = o; this.arc.style.setProperty('--k', (0.7 + Math.random() * 0.6).toFixed(2));
      }
    }
    // ruch: pociąg jedzie ze stałą prędkością; kamera najpierw stoi (wjazd), potem jedzie obok
    // i powoli zostaje w tyle / dogania – widać po kolei lokomotywę i wszystkie wagony
    step(dt) {
      this.T += this.v * dt; this.t += dt;
      const vw = this.W / this.s, tr = this.train;
      let f = Math.min(tr.czolo, 0.95);
      if (this.tryb === 'jedzie' && tr.przejazd) {
        const amp = Math.max(0, this.trLen / vw + 0.06 - f);
        f += amp * (0.5 - 0.5 * Math.cos(2 * Math.PI * this.t / tr.przejazd));
      }
      this.cam = Math.max(this.cam, this.T - f * vw);
    }
    change() {
      this.ki = (this.ki + 1) % this.krainy.length; this.kStart = 0; this.fade = 0;
      const k = this.krainy[this.ki];
      this.next = this.buildKraina(k); this.emit(); this.preload(this.ki + 1);
      this.el.classList.toggle('sc-noc', !!k.noc); this.el.classList.toggle('sc-zima', !!k.snieg); this.el.classList.toggle('sc-iskry', !!k.iskry);
    }
    preload(i) {
      const k = this.krainy[i % this.krainy.length]; if (!k) return;
      for (const w of Object.values(k.warstwy)) if (w.plik && !/^data:/.test(w.plik)) { const im = new Image(); im.decoding = 'async'; im.src = w.plik; }
      if (k.noc && this.train) for (const e of this.train.elementy) if (e.plikNoc) { const im = new Image(); im.src = e.plikNoc; }
    }
    frame() {
      const s = this.s, vw = this.W / s;
      for (const K of [this.cur, this.next]) if (K) for (const L of K.layers) L.d.style.transform = `translate3d(${(-((this.cam * L.f * s) % L.tw)).toFixed(2)}px,0,0)`;
      this.trEl.style.transform = `translate3d(${((this.T - this.cam - this.trLen) * s).toFixed(2)}px,0,0)`;
      // semafory SBL
      if (this.tryb !== 'stoi') {
        if (!this.nextSbl) this.nextSbl = this.cam + vw * 0.75;
        while (this.nextSbl < this.cam + vw + 100) { this.spawnSbl(this.nextSbl); this.nextSbl += 2600 + Math.random() * 1800; }
      }
      this.sbl = this.sbl.filter(g => {
        const x = (g.x - this.cam) * s;
        if (x < -80 * s) { g.el.remove(); return false; }
        g.el.style.transform = `translate3d(${(x - 43 * s * SBL_K).toFixed(2)}px,0,0)`;
        if (!g.red && this.T - this.lokoLen / 2 >= g.x) { g.red = true; g.el.classList.add('czerwony'); }
        return true;
      });
      // pas zieleni (tylko w dzień, bez śniegu): rośliny i zagrody, szybciej niż tor
      const day = !this.el.classList.contains('sc-noc') && !this.el.classList.contains('sc-zima'), pc = this.cam * PAS_F;
      if (day && this.tryb !== 'stoi') {
        if (!this.nextPas) this.nextPas = pc + vw * 0.5;
        while (this.nextPas < pc + vw + 200) { this.spawnPas(this.nextPas); this.nextPas += 700 + this.pasR() * 2000; }
      } else if (this.nextPas < pc + vw) this.nextPas = pc + vw + 400;
      this.pas = this.pas.filter(g => { const x = (g.x - pc) * s; if (x < -g.w * s * PAS_F - 20) { g.el.remove(); return false; } g.el.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`; return true; });
      // padający śnieg: znosi go pęd (w lewo) i opada
      if (this.el.classList.contains('sc-zima')) {
        const st = 512 * s, x = -((this.cam * 1.6 * s) % st), y = (this.t * 70 * s) % st;
        this.snow.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
      }
      for (const w of this.wheels) w.el.style.transform = `rotate(${(this.T / w.r) * 57.2958 % 360}deg)`;
    }
    emit() { this.el.dispatchEvent(new CustomEvent('scena:kraina', { detail: { id: this.krainy[this.ki].id, nazwa: this.krainy[this.ki].nazwa, noc: !!this.krainy[this.ki].noc } })); }
    pauza(p) { this.paused = p == null ? !this.paused : !!p; this.last = 0; return this.paused; }
    ustawTryb(t) { this.tryb = t; this.v = t === 'stoi' ? 0 : t === 'tlo' ? this.speed * 0.45 : this.speed; }
    nastepna() { if (!this.next) this.change(); }
  }
  function fixTrain(pt, abs) {
    return { czolo: pt.czolo || 0.74, przejazd: pt.przejazd || 0,
      elementy: pt.elementy.map(e => Object.assign({}, e, { plik: abs(e.plik), plikNoc: e.plikNoc ? abs(e.plikNoc) : null, kola: (e.kola || []).map(k => Object.assign({}, k, { plik: abs(k.plik || pt.kolo) })) })) };
  }
  window.Scena = { start: (el, opt) => new Scena(el, opt).init(), H, TOR };
})();
