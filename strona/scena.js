/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone.
 *
 * Scena kolejowa 2D: pociąg jedzie przez kolejne krainy (paralaksa warstw), mija semafory.
 * Bez bibliotek. Grafiki opisuje plik manifest.json (patrz GRAFIKA.md); gdy go nie ma albo brakuje
 * pliku, scena rysuje zastępcze grafiki sama – strona działa od pierwszego dnia.
 *
 *   <div class="scena" data-tryb="jedzie"></div>
 *   Scena.start(el, { manifest: 'grafika/manifest.json', rysunki: '../quizy-wspolne/rysunki/' })
 *
 * Tryby: jedzie (strona główna: pociąg wjeżdża, kamera jedzie za nim), tlo (wolniej, bez wjazdu – tło podstron),
 * stoi (nic się nie rusza).
 * Jednostki: „piksele projektowe” – scena ma 1080 px wysokości, główka szyny na y = 880. 1 px = 2,5 cm.
 */
(function () {
  'use strict';
  const H = 1080, TOR = 880;
  // kolejność od najdalszej; współczynnik = jak szybko warstwa przesuwa się względem toru
  const WARSTWY = [['chmury', 0.03], ['daleko', 0.1], ['srodek', 0.32], ['blisko', 0.62], ['tor', 1], ['przod', 1.4]];
  const PRZOD = new Set(['przod']);   // nad pociągiem
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- grafiki zastępcze (rysowane w SVG, póki grafik nie dostarczy plików) ---------- */
  const svg = (w, h, body) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);
  function rnd(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  // grzbiet: łamana zamknięta do dołu, okresowa (koniec = początek), żeby kafelek się nie „szył”
  function ridge(w, base, amp, n, seed, col, smooth) {
    const r = rnd(seed), pts = []; for (let i = 0; i < n; i++) pts.push(base - amp * (0.35 + 0.65 * r()));
    pts.push(pts[0]);
    let d = `M0 ${H} L0 ${pts[0]}`;
    for (let i = 1; i < pts.length; i++) {
      const x = w * i / n, px = w * (i - 1) / n;
      d += smooth ? ` C${px + w / n / 2} ${pts[i - 1]} ${x - w / n / 2} ${pts[i]} ${x} ${pts[i]}` : ` L${x} ${pts[i]}`;
    }
    return `<path d="${d} L${w} ${H} Z" fill="${col}"/>`;
  }
  const tree = (x, y, s, c) => `<path d="M${x} ${y - 90 * s} L${x + 26 * s} ${y - 30 * s} L${x + 12 * s} ${y - 30 * s} L${x + 32 * s} ${y} L${x - 32 * s} ${y} L${x - 12 * s} ${y - 30 * s} L${x - 26 * s} ${y - 30 * s} Z" fill="${c}"/>`;
  const leafy = (x, y, s, c, t) => `<rect x="${x - 4 * s}" y="${y - 40 * s}" width="${8 * s}" height="${40 * s}" fill="${t}"/><ellipse cx="${x}" cy="${y - 62 * s}" rx="${34 * s}" ry="${30 * s}" fill="${c}"/>`;
  function trees(w, y, n, seed, c, kind, scale) {
    const r = rnd(seed); let o = '';
    for (let i = 0; i < n; i++) { const x = (i + r() * 0.6) * w / n, s = scale * (0.7 + r() * 0.6); o += kind === 'iglaste' ? tree(x, y, s, c) : leafy(x, y, s, c, '#5b4636'); }
    return o;
  }
  function city(w, base, seed, c, lit, hmax) {
    const r = rnd(seed); let o = '', x = 0;
    while (x < w - 40) {
      const bw = 60 + r() * 120, bh = hmax * (0.35 + r() * 0.65); o += `<rect x="${x}" y="${base - bh}" width="${bw}" height="${bh + 4}" fill="${c}"/>`;
      if (lit) for (let yy = base - bh + 14; yy < base - 16; yy += 22) for (let xx = x + 10; xx < x + bw - 12; xx += 18) if (r() < 0.38) o += `<rect x="${xx}" y="${yy}" width="8" height="10" fill="#ffd36b" opacity=".85"/>`;
      x += bw + 6 + r() * 30;
    }
    return o;
  }
  // tor: podsypka, podkłady co 60 cm, szyna, słup trakcyjny co 60 m, sieć; poniżej teren w kolorze krainy
  function track(ground, ballast, night) {
    const w = 2400; let s = `<rect x="0" y="${TOR + 34}" width="${w}" height="${H - TOR - 34}" fill="${ground}"/>`;
    s += `<path d="M0 ${TOR + 6} L${w} ${TOR + 6} L${w} ${TOR + 40} L0 ${TOR + 40} Z" fill="${ballast}"/>`;
    for (let x = 0; x < w; x += 24) s += `<rect x="${x + 4}" y="${TOR + 4}" width="15" height="8" fill="${night ? '#2c2622' : '#5a4636'}"/>`;
    s += `<rect x="0" y="${TOR - 6}" width="${w}" height="8" fill="${night ? '#6f777d' : '#8b949a'}"/><rect x="0" y="${TOR - 6}" width="${w}" height="2" fill="#c9d0d4"/>`;
    const pc = night ? '#3b4247' : '#59636a';
    // sieć: lina nośna z zwisem, przewód jezdny na wysokości ślizgu pantografu (y = 682)
    s += `<rect x="190" y="560" width="16" height="${TOR - 552}" fill="${pc}"/><rect x="150" y="620" width="130" height="8" fill="${pc}"/><rect x="150" y="676" width="70" height="6" fill="${pc}"/>`;
    s += `<path d="M0 622 Q${w / 2} 662 ${w} 622" fill="none" stroke="${pc}" stroke-width="3"/><line x1="0" y1="683" x2="${w}" y2="683" stroke="${pc}" stroke-width="3"/>`;
    for (let x = 300; x < w; x += 300) { const y = 622 + 40 * (1 - Math.pow((x - w / 2) / (w / 2), 2)); s += `<line x1="${x}" y1="${y}" x2="${x}" y2="683" stroke="${pc}" stroke-width="1.5"/>`; }
    return svg(w, H, s);
  }
  function grass(c, seed) {
    const w = 2600, r = rnd(seed); let s = '';
    for (let i = 0; i < 26; i++) { const x = r() * w, hh = 30 + r() * 60; s += `<path d="M${x} ${H} Q${x + 8} ${H - hh} ${x + 22} ${H - hh * 1.1} Q${x + 18} ${H - hh * 0.4} ${x + 34} ${H} Z" fill="${c}"/>`; }
    return svg(w, H, s);
  }
  function clouds(c, seed) {
    const w = 3200, r = rnd(seed); let s = '';
    for (let i = 0; i < 6; i++) { const x = r() * (w - 300) + 100, y = 120 + r() * 220, k = 0.7 + r() * 0.8; s += `<g fill="${c}" opacity=".85"><ellipse cx="${x}" cy="${y}" rx="${110 * k}" ry="${34 * k}"/><ellipse cx="${x + 50 * k}" cy="${y - 24 * k}" rx="${60 * k}" ry="${36 * k}"/><ellipse cx="${x - 46 * k}" cy="${y - 12 * k}" rx="${48 * k}" ry="${28 * k}"/></g>`; }
    return svg(w, H, s);
  }
  function placeholderKrainy() {
    const K = [];
    K.push({ id: 'pola', nazwa: 'Mazowsze – pola', czas: 22, niebo: ['#8fc6ef', '#e7f3fb'], warstwy: {
      chmury: { plik: clouds('#ffffff', 3), szer: 3200 },
      daleko: { plik: svg(2400, H, ridge(2400, 760, 70, 8, 11, '#9fb8a6', true)), szer: 2400 },
      srodek: { plik: svg(2000, H, ridge(2000, 800, 40, 5, 12, '#a7c46b', true) + trees(2000, 800, 7, 5, '#5d8a45', 'lisciaste', 0.8) + `<rect x="1300" y="742" width="90" height="60" fill="#e9dcc4"/><path d="M1290 742 L1345 705 L1400 742 Z" fill="#b2533a"/>`), szer: 2000 },
      blisko: { plik: svg(1600, H, ridge(1600, 860, 16, 4, 13, '#c7b45a', true) + Array.from({ length: 16 }, (_, i) => `<rect x="${i * 100 + 20}" y="826" width="6" height="40" fill="#7b6a52"/>`).join('') + `<rect x="0" y="836" width="1600" height="3" fill="#7b6a52"/>`), szer: 1600 },
      tor: { plik: track('#8aa95a', '#a59d92'), szer: 2400 },
      przod: { plik: grass('#5f8d3e', 7), szer: 2600 } } });
    K.push({ id: 'las', nazwa: 'Puszcza', czas: 20, niebo: ['#7fb4d8', '#dcebf2'], warstwy: {
      chmury: { plik: clouds('#f4f8fb', 9), szer: 3200 },
      daleko: { plik: svg(2400, H, ridge(2400, 740, 60, 7, 21, '#6f9282', true) + trees(2400, 760, 40, 2, '#5c7f6e', 'iglaste', 0.6)), szer: 2400 },
      srodek: { plik: svg(2000, H, ridge(2000, 820, 30, 5, 22, '#3f6b4a', true) + trees(2000, 820, 22, 8, '#2f5a3b', 'iglaste', 1.1)), szer: 2000 },
      blisko: { plik: svg(1600, H, ridge(1600, 868, 10, 4, 23, '#2b4d33', true) + trees(1600, 868, 9, 4, '#21422a', 'iglaste', 1.9)), szer: 1600 },
      tor: { plik: track('#4f6e3c', '#8f887e'), szer: 2400 },
      przod: { plik: grass('#2f5428', 17), szer: 2600 } } });
    K.push({ id: 'gory', nazwa: 'Beskidy', czas: 24, niebo: ['#6aa6dc', '#f2e6cf'], warstwy: {
      chmury: { plik: clouds('#ffffff', 5), szer: 3200 },
      daleko: { plik: svg(2400, H, ridge(2400, 640, 260, 6, 31, '#8a9bb3', false) + ridge(2400, 700, 160, 9, 34, '#7a8da6', false)), szer: 2400 },
      srodek: { plik: svg(2000, H, ridge(2000, 780, 150, 5, 32, '#577a5e', true) + trees(2000, 780, 26, 6, '#436649', 'iglaste', 0.7)), szer: 2000 },
      blisko: { plik: svg(1600, H, ridge(1600, 862, 40, 4, 33, '#4a6b45', true) + trees(1600, 862, 6, 9, '#355737', 'iglaste', 1.5)), szer: 1600 },
      tor: { plik: track('#5d7d47', '#9a938a'), szer: 2400 } } });
    K.push({ id: 'miasto', nazwa: 'Śląsk nocą', czas: 20, noc: true, niebo: ['#0f1b33', '#3b3150'], warstwy: {
      daleko: { plik: svg(2400, H, city(2400, 780, 41, '#26304a', true, 260) + `<rect x="900" y="470" width="26" height="310" fill="#26304a"/><rect x="890" y="460" width="46" height="18" fill="#26304a"/>`), szer: 2400 },
      srodek: { plik: svg(2000, H, city(2000, 830, 42, '#1b2235', true, 160)), szer: 2000 },
      blisko: { plik: svg(1600, H, `<rect x="0" y="846" width="1600" height="30" fill="#141a28"/>` + Array.from({ length: 8 }, (_, i) => `<rect x="${i * 200 + 60}" y="700" width="6" height="150" fill="#141a28"/><circle cx="${i * 200 + 63}" cy="700" r="9" fill="#ffd36b"/><circle cx="${i * 200 + 63}" cy="700" r="40" fill="#ffd36b" opacity=".12"/>`).join('')), szer: 1600 },
      tor: { plik: track('#1c2230', '#4b4a4f', true), szer: 2400 } } });
    return K;
  }
  // pociąg zastępczy: lokomotywa + wagony (nie odwzorowuje żadnego prawdziwego malowania)
  function placeholderTrain(night) {
    const win = night ? '#ffe39a' : '#bfe0f2', body = '#e8e2d6', stripe = '#d9480f', roof = '#7d868c', dark = '#2b3136';
    const loco = svg(720, 260, `<g transform="translate(0 44)"><rect x="40" y="150" width="640" height="16" fill="${dark}"/>
      <path d="M40 150 L40 92 Q40 76 58 72 L640 72 Q690 74 700 120 L702 150 Z" fill="${body}"/>
      <path d="M40 132 L702 132 L702 146 L40 146 Z" fill="${stripe}"/>
      <path d="M618 82 L654 82 Q682 86 690 118 L618 118 Z" fill="${win}"/><rect x="60" y="86" width="40" height="34" rx="4" fill="${win}"/>
      <rect x="140" y="88" width="420" height="22" rx="3" fill="#cfc7b8"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${150 + i * 46}" y="92" width="30" height="14" fill="#b9b1a2"/>`).join('')}
      <rect x="120" y="64" width="480" height="10" fill="${roof}"/><path d="M250 64 L300 18 L360 64 M300 18 L255 16 L345 16" stroke="${dark}" stroke-width="4" fill="none"/>
      <rect x="70" y="166" width="200" height="22" fill="${dark}"/><rect x="450" y="166" width="200" height="22" fill="${dark}"/>
      <circle cx="694" cy="140" r="5" fill="${night ? '#fff7d0' : '#fff'}"/>${night ? '<path d="M700 140 L720 130 L720 150 Z" fill="#fff7d0" opacity=".5"/>' : ''}
      <rect x="20" y="146" width="22" height="10" fill="${dark}"/><rect x="698" y="146" width="22" height="10" fill="${dark}"/></g>`);
    const car = svg(1056, 260, `<g transform="translate(0 44)"><rect x="20" y="150" width="1016" height="14" fill="${dark}"/>
      <path d="M20 150 L20 88 Q20 70 40 68 L1016 68 Q1036 70 1036 88 L1036 150 Z" fill="${body}"/>
      <rect x="20" y="132" width="1016" height="12" fill="${stripe}"/><rect x="30" y="60" width="996" height="10" rx="4" fill="${roof}"/>
      ${Array.from({ length: 11 }, (_, i) => `<rect x="${110 + i * 76}" y="84" width="58" height="34" rx="5" fill="${win}"/>`).join('')}
      <rect x="44" y="82" width="34" height="62" rx="3" fill="#cfc7b8"/><rect x="978" y="82" width="34" height="62" rx="3" fill="#cfc7b8"/>
      <rect x="90" y="164" width="200" height="20" fill="${dark}"/><rect x="766" y="164" width="200" height="20" fill="${dark}"/>
      <rect x="0" y="146" width="22" height="10" fill="${dark}"/><rect x="1034" y="146" width="22" height="10" fill="${dark}"/></g>`);
    const wheel = svg(100, 100, `<circle cx="50" cy="50" r="48" fill="${dark}"/><circle cx="50" cy="50" r="38" fill="#5c656b"/><circle cx="50" cy="50" r="9" fill="${dark}"/>${[0, 60, 120].map(a => `<rect x="47" y="14" width="6" height="72" fill="${dark}" transform="rotate(${a} 50 50)"/>`).join('')}`);
    const k = (xs, r) => xs.map(x => ({ x, r, plik: wheel }));
    return { czolo: 0.74, elementy: [
      { plik: loco, szer: 720, wys: 260, kola: k([110, 230, 490, 610], 25), sprzeg: 0 },
      { plik: car, szer: 1056, wys: 260, kola: k([140, 240, 816, 916], 23), sprzeg: 6 },
      { plik: car, szer: 1056, wys: 260, kola: k([140, 240, 816, 916], 23), sprzeg: 6 },
      { plik: car, szer: 1056, wys: 260, kola: k([140, 240, 816, 916], 23), sprzeg: 6 }] };
  }

  /* ---------- scena ---------- */
  class Scena {
    constructor(el, opt) {
      this.el = el; this.opt = Object.assign({ manifest: null, rysunki: null, tryb: el.dataset.tryb || 'jedzie', predkosc: 1 }, opt || {});
      this.tryb = this.opt.tryb; this.cam = 0; this.T = 0; this.v = 0; this.ki = 0; this.kStart = 0; this.obj = []; this.nextObj = 0; this.paused = false;
    }
    async init() {
      let m = null;
      if (this.opt.manifest) try { const r = await fetch(this.opt.manifest, { cache: 'no-cache' }); if (r.ok) m = await r.json(); } catch (_) {}
      const base = this.opt.manifest ? new URL(this.opt.manifest, location.href) : new URL(location.href);
      const abs = p => !p || /^data:/.test(p) ? p : new URL(p, base).href;
      this.krainy = (m && m.krainy && m.krainy.length ? m.krainy : placeholderKrainy()).map(k => {
        const w = {}; for (const [n] of WARSTWY) if (k.warstwy && k.warstwy[n]) w[n] = Object.assign({}, k.warstwy[n], { plik: abs(k.warstwy[n].plik) });
        if (!w.tor) w.tor = { plik: track(k.teren || '#7c9a55', '#9a938a', k.noc), szer: 2400 };   // tor zawsze jest
        return Object.assign({ czas: 20 }, k, { warstwy: w });
      });
      const pt = m && m.pociag ? m.pociag : null;
      this.pociagDzien = pt ? fixTrain(pt, abs, false) : placeholderTrain(false);
      this.pociagNoc = pt ? fixTrain(pt, abs, true) : placeholderTrain(true);
      this.obiekty = m && m.obiekty && m.obiekty.length ? m.obiekty.map(o => Object.assign({}, o, { plik: abs(o.plik) })) : null;
      this.speed = ((m && m.predkosc) || 520) * this.opt.predkosc;   // px projektowe / s ≈ 47 km/h w skali 1 px = 2,5 cm
      this.el.classList.add('sc'); this.el.innerHTML = '<div class="sc-kr-box"></div><div class="sc-pociag"></div><div class="sc-front-box"></div>';
      this.krBox = this.el.querySelector('.sc-kr-box'); this.frBox = this.el.querySelector('.sc-front-box'); this.trEl = this.el.querySelector('.sc-pociag');
      this.resize(); new ResizeObserver(() => this.resize()).observe(this.el);
      this.cur = this.buildKraina(this.krainy[0]); this.cur.back.style.opacity = this.cur.front.style.opacity = 1;
      this.buildTrain(); this.preload(1);
      const vw = this.el.clientWidth / this.s;
      if (this.tryb === 'jedzie') { this.T = -0.02 * vw; this.cam = 0; } else { this.T = this.train.czolo * vw; this.cam = 0; }
      this.v = this.tryb === 'stoi' ? 0 : this.tryb === 'tlo' ? this.speed * 0.45 : this.speed;
      this.emit();
      document.addEventListener('visibilitychange', () => { this.last = 0; });
      new IntersectionObserver(e => { this.visible = e[0].isIntersecting; this.last = 0; }).observe(this.el);
      this.visible = true; this.frame(0);
      if (!reduce.matches) requestAnimationFrame(t => this.loop(t));
      reduce.addEventListener && reduce.addEventListener('change', () => { if (!reduce.matches) requestAnimationFrame(t => this.loop(t)); });
      return this;
    }
    resize() { this.s = this.el.clientHeight / H; this.W = this.el.clientWidth; for (const k of [this.cur, this.next]) if (k) this.sizeKraina(k); if (this.train) this.placeTrain(); }
    buildKraina(k) {
      const back = document.createElement('div'), front = document.createElement('div');
      back.className = front.className = 'sc-kr'; back.style.opacity = front.style.opacity = 0;
      back.style.background = `linear-gradient(${k.niebo ? k.niebo.join(',') : '#9cc9ea,#eef6fb'})`;
      const layers = [];
      for (const [n, f] of WARSTWY) {
        const L = k.warstwy[n]; if (!L) continue;
        const d = document.createElement('div'); d.className = 'sc-w sc-w-' + n; d.style.backgroundImage = `url("${L.plik}")`;
        (PRZOD.has(n) ? front : back).appendChild(d); layers.push({ d, f: L.wspolczynnik || f, w: L.szer || 2400 });
        if (n === 'tor') { const o = document.createElement('div'); o.className = 'sc-obj'; back.appendChild(o); this._objBox = o; }
      }
      this.krBox.appendChild(back); this.frBox.appendChild(front);
      const K = { k, back, front, layers, objBox: this._objBox, obj: [] };
      this.sizeKraina(K); return K;
    }
    sizeKraina(K) { for (const L of K.layers) { const tw = L.w * this.s; L.tw = tw; L.d.style.width = (Math.ceil(this.W / tw) + 1) * tw + 'px'; L.d.style.backgroundSize = `${tw}px ${H * this.s}px`; } }
    buildTrain() {
      const night = !!this.krainy[this.ki].noc; this.train = night ? this.pociagNoc : this.pociagDzien; this.trNight = night;
      this.trEl.innerHTML = ''; this.wheels = []; let x = 0; const parts = [];
      for (const e of this.train.elementy) { x += e.sprzeg || 0; parts.push({ e, x }); x += e.szer; }
      this.trLen = x;
      // czoło po prawej: element 0 (lokomotywa) najbardziej z prawej
      for (const { e, x: ox } of parts) {
        const left = x - ox - e.szer, im = document.createElement('img'); im.src = e.plik; im.alt = ''; im.className = 'sc-car'; im.draggable = false;
        im.dataset.l = left; im.dataset.w = e.szer; im.dataset.h = e.wys || 260; im.dataset.flip = e.odwrocony ? 1 : 0; this.trEl.appendChild(im);
        for (const k of e.kola || []) { const w = document.createElement('img'); w.src = k.plik; w.alt = ''; w.className = 'sc-wheel'; w.draggable = false; this.trEl.appendChild(w); this.wheels.push({ el: w, x: left + (e.odwrocony ? e.szer - k.x : k.x), r: k.r }); }
      }
      this.placeTrain();
    }
    placeTrain() {
      const s = this.s;
      for (const im of this.trEl.querySelectorAll('.sc-car')) {
        // dolna krawędź obrazka pojazdu = główka szyny (y = 880); koła to osobne pliki – patrz GRAFIKA.md
        const h = +im.dataset.h; Object.assign(im.style, { left: im.dataset.l * s + 'px', width: im.dataset.w * s + 'px', height: h * s + 'px', top: (TOR - h) * s + 'px' });
        im.style.transform = im.dataset.flip === '1' ? 'scaleX(-1)' : '';
      }
      for (const w of this.wheels) Object.assign(w.el.style, { width: 2 * w.r * s + 'px', height: 2 * w.r * s + 'px', left: (w.x - w.r) * s + 'px', top: (TOR - 2 * w.r) * s + 'px' });
      this.trEl.style.width = this.trLen * s + 'px'; this.trEl.style.height = H * s + 'px';
    }
    // obiekty przy torze (semafory, wskaźniki) – z naszych rysunków sygnałów
    spawn(K, worldX) {
      const list = this.obiekty || defaultObjects(this.opt.rysunki);
      if (!list.length) return;
      const o = list[Math.floor(Math.random() * list.length)], el = document.createElement('div'); el.className = 'sc-sig';
      const mast = o.maszt == null ? 300 : o.maszt, hh = o.wys || 120, ww = o.szer || 60, s = this.s;
      el.innerHTML = (mast ? `<i style="height:${mast * s}px;width:${Math.max(2, 8 * s)}px"></i>` : '') + `<img alt="" src="${o.plik}" style="height:${hh * s}px">`;
      el.style.bottom = (H - TOR - 6) * s + 'px'; el.style.width = ww * s + 'px';
      K.objBox.appendChild(el); K.obj.push({ el, x: worldX });
    }
    loop(t) {
      if (reduce.matches) return;
      requestAnimationFrame(tt => this.loop(tt));
      if (!this.visible || document.hidden || this.paused) { this.last = 0; return; }
      const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 0; this.last = t;
      if (!dt) return;
      this.T += this.v * dt;
      const vw = this.W / this.s, want = this.T - this.train.czolo * vw;
      this.cam = Math.max(this.cam, want);   // kamera rusza, gdy czoło dojedzie na swoje miejsce
      if (this.tryb !== 'stoi') {
        this.kStart += dt;
        if (!this.next && this.kStart > this.krainy[this.ki].czas && this.krainy.length > 1) this.change();
      }
      if (this.next) {
        this.fade = Math.min(1, this.fade + dt / 2.5); const a = this.fade;
        this.next.back.style.opacity = this.next.front.style.opacity = a;
        if (a >= 1) {
          this.cur.back.remove(); this.cur.front.remove(); this.cur = this.next; this.next = null;
          if (!!this.krainy[this.ki].noc !== this.trNight) this.buildTrain();
        }
      }
      this.frame(dt);
    }
    change() {
      this.ki = (this.ki + 1) % this.krainy.length; this.kStart = 0; this.fade = 0;
      this.next = this.buildKraina(this.krainy[this.ki]); this.emit(); this.preload(this.ki + 1);
    }
    // grafiki następnej krainy (i pociągu nocnego) pobierane z wyprzedzeniem, żeby przy przenikaniu nic nie „doskakiwało”
    preload(i) {
      const k = this.krainy[i % this.krainy.length]; if (!k) return;
      const urls = Object.values(k.warstwy).map(w => w.plik);
      if (k.noc) for (const e of this.pociagNoc.elementy) urls.push(e.plik);
      for (const u of urls) if (u && !/^data:/.test(u)) { const im = new Image(); im.decoding = 'async'; im.src = u; }
    }
    frame() {
      const s = this.s, vw = this.W / s;
      for (const K of [this.cur, this.next]) {
        if (!K) continue;
        for (const L of K.layers) L.d.style.transform = `translate3d(${-((this.cam * L.f * s) % L.tw)}px,0,0)`;
        // obiekty: co 1200–2600 px świata, usuwane za lewą krawędzią
        if (K === (this.next || this.cur) && this.tryb !== 'stoi') {
          if (!this.nextObj) this.nextObj = this.cam + vw * 0.55;
          while (this.nextObj < this.cam + vw + 200) { this.spawn(K, this.nextObj); this.nextObj += 1200 + Math.random() * 1400; }
        }
        K.obj = K.obj.filter(o => { const x = (o.x - this.cam) * s; if (x < -400 * s) { o.el.remove(); return false; } o.el.style.transform = `translate3d(${x}px,0,0)`; return true; });
      }
      const tx = (this.T - this.cam - this.trLen) * s;
      this.trEl.style.transform = `translate3d(${tx}px,0,0)`;
      for (const w of this.wheels) w.el.style.transform = `rotate(${(this.T / w.r) * 57.2958 % 360}deg)`;
    }
    emit() { this.el.dispatchEvent(new CustomEvent('scena:kraina', { detail: { id: this.krainy[this.ki].id, nazwa: this.krainy[this.ki].nazwa, noc: !!this.krainy[this.ki].noc } })); }
    pauza(p) { this.paused = p == null ? !this.paused : !!p; this.last = 0; return this.paused; }
    ustawTryb(t) { this.tryb = t; this.v = t === 'stoi' ? 0 : t === 'tlo' ? this.speed * 0.45 : this.speed; }
    nastepna() { if (!this.next) this.change(); }
  }
  function fixTrain(pt, abs, night) {
    return { czolo: pt.czolo || 0.74, elementy: pt.elementy.map(e => Object.assign({}, e, { plik: abs(night && e.plikNoc ? e.plikNoc : e.plik), kola: (e.kola || []).map(k => Object.assign({}, k, { plik: abs(k.plik || pt.kolo) })) })) };
  }
  function defaultObjects(dir) {
    if (!dir) return [];
    // semafor z rysunków quizów. Tylko S2: pociąg mija sygnał w biegu, więc nie może to być „Stój”,
    // a losowe sygnały ostrzegawcze dawałyby nielogiczną sekwencję. Inne obiekty – przez manifest (GRAFIKA.md).
    return [{ plik: dir + 'S2.svg', wys: 150, szer: 60, maszt: 260 }];
  }
  window.Scena = { start: (el, opt) => new Scena(el, opt).init(), H, TOR };
})();
