/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone. */
// Demo na stronie produktu: 10 pytań – po jednym z każdego działu egzaminu, a z działów 3 i 5 (największych) po dwa.
// Pytania z bazy (karta „Baza”), sprawdzone z aktami 10.12.2026 (z nowelizacją Dz.U. 2025 poz. 586). Pierwsza odpowiedź w „o” jest poprawna – kolejność losuje skrypt.
window.DEMO_PYTANIA = [
  { id: 'SPEC-18', dz: 1, q: 'Na jaki okres wydaje się licencję maszynisty?',
    o: ['Na 10 lat', 'Na 5 lat', 'Bezterminowo', 'Na 2 lata'],
    w: 'Licencja jest ważna 10 lat. W tym czasie maszynista przechodzi okresowe badania lekarskie i psychologiczne.',
    p: 'Ustawa o transporcie kolejowym, art. 22 ust. 5' },
  { id: 'TECH-18', dz: 2, q: 'Jaki organ pełni w Polsce funkcję krajowej władzy bezpieczeństwa w transporcie kolejowym?',
    o: ['Prezes Urzędu Transportu Kolejowego', 'Państwowa Komisja Badania Wypadków Kolejowych', 'PKP Polskie Linie Kolejowe S.A.', 'Główny Inspektor Pracy'],
    w: 'Krajową władzą bezpieczeństwa jest Prezes UTK. Komisja badania wypadków bada zdarzenia, ale nie nadzoruje bezpieczeństwa całego systemu.',
    p: 'Ustawa o transporcie kolejowym, art. 10 ust. 1' },
  { id: 'INF-04', dz: 3, q: 'Jak nazywa się stacja, na której układ torów umożliwia jedynie krzyżowanie i wyprzedzanie pociągów?',
    o: ['Mijanka', 'Posterunek odgałęźny', 'Przystanek osobowy', 'Posterunek bocznicowy'],
    w: 'Mijanka to najprostsza stacja – zwykle posiada tylko dwa tory główne (zasadniczy i jeden dodatkowy), a pociągi mogą się na niej jedynie krzyżować i wyprzedzać.',
    p: 'Rozporządzenie o ruchu kolejowym i sygnalizacji (Dz.U. 2025 poz. 100), § 3 ust. 4 pkt 1 lit. a' },
  { id: 'RUCH-10', dz: 3, q: 'Jaka jest największa prędkość podczas jazdy na widoczność?',
    o: ['40 km/h', '20 km/h', '60 km/h', 'Zależy tylko od oceny maszynisty'],
    w: 'Na widoczność jedzie się tak, by móc zatrzymać pociąg przed przeszkodą, ale nie szybciej niż 40 km/h. Do maja 2025 r. w dwóch przypadkach obowiązywało tylko 20 km/h – po minięciu samoczynnego semafora odstępowego ze „Stój” i przy wyjeździe na szlak z blokadą samoczynną na sygnał zastępczy lub rozkaz pisemny. Nowelizacja podniosła te limity do 40 km/h.',
    p: 'Rozporządzenie o ruchu kolejowym i sygnalizacji (Dz.U. 2025 poz. 100), § 24 ust. 2 pkt 3; § 68 pkt 18 i § 69 ust. 3 w brzmieniu Dz.U. 2025 poz. 586' },
  { id: 'RAD-09', dz: 4, q: 'Co powoduje automatyczne nadanie sygnału „Alarm” w analogowej radiołączności pociągowej?',
    o: ['Samoczynne zahamowanie pojazdów z napędem wyposażonych w system „Radio-stop”, których radiotelefony odebrały sygnał', 'Tylko wyświetlenie komunikatu na manipulatorze', 'Zatrzymanie pociągów wyłącznie na stacji', 'Wyłączenie napięcia w sieci trakcyjnej'],
    w: 'Sygnał „Alarm” nadany automatycznie zatrzymuje wszystkie pojazdy z „Radio-stop” w zasięgu radiotelefonu.',
    p: 'Rozporządzenie o ruchu kolejowym i sygnalizacji (Dz.U. 2025 poz. 100), § 108 pkt 2' },
  { id: 'POJ-01', dz: 5, q: 'Jakim hamulcem powinny być hamowane pociągi?',
    o: ['Hamulcem zespolonym, w którym hamulcem podstawowym jest hamulec pneumatyczny', 'Wyłącznie hamulcem elektrodynamicznym', 'Hamulcem ręcznym w każdym wagonie', 'Hamulcem szynowym'],
    w: 'Podstawą jest hamulec zespolony – pneumatyczny, sterowany z kabiny dla całego składu.',
    p: 'Rozporządzenie o ruchu kolejowym i sygnalizacji (Dz.U. 2025 poz. 100), § 15 ust. 1' },
  { id: 'POJ-49', dz: 5, q: 'Jaki kod kraju ma w numerze EVN pojazd zarejestrowany w Polsce?',
    o: ['51', '54', '56', '80'],
    w: 'Trzecia i czwarta cyfra numeru EVN to kod państwa, w którym pojazd zarejestrowano: 51 – Polska, 54 – Czechy, 56 – Słowacja, 80 – Niemcy.',
    p: 'Rozporządzenie o oznakowaniu pojazdów kolejowych (Dz.U. 2019 poz. 918), § 15 ust. 1 pkt 3 i zał. nr 3 tabl. 2' },
  { id: 'ZAG-02', dz: 6, q: 'Kiedy wypadek jest poważnym wypadkiem?',
    o: ['Gdy jest co najmniej jedna ofiara śmiertelna lub co najmniej pięciu ciężko rannych, albo straty oszacowane na co najmniej 2 mln euro', 'Gdy jest co najmniej jeden ranny', 'Gdy ruch wstrzymano na ponad 2 godziny', 'Gdy uszkodzono lokomotywę'],
    w: 'O „poważnym” wypadku decydują ofiary albo bardzo duże straty – nie czas przerwy w ruchu.',
    p: 'Ustawa o transporcie kolejowym, art. 4 pkt 46' },
  { id: 'FIZ-01', dz: 7, q: 'Jak zmieni się energia kinetyczna pociągu, gdy jego prędkość wzrośnie dwukrotnie?',
    o: ['Wzrośnie czterokrotnie', 'Wzrośnie dwukrotnie', 'Nie zmieni się', 'Wzrośnie ośmiokrotnie'],
    w: 'Ek = m·v²/2 – energia rośnie z kwadratem prędkości, więc 2 × szybciej to 4 × więcej energii do wytracenia przy hamowaniu.',
    p: 'Wikipedia, hasło „Energia kinetyczna”', u: 'https://pl.wikipedia.org/wiki/Energia_kinetyczna' },
  { id: 'SYG-119', dz: 8, img: '../quizy-wspolne/rysunki/Sz.svg', q: 'Sygnał zastępczy Sz zezwala na jazdę z prędkością nie większą niż:',
    o: ['40 km/h', '20 km/h', '60 km/h', '100 km/h'],
    w: 'Sz pozwala minąć semafor ze „Stój” bez rozkazu pisemnego i jechać najwyżej 40 km/h do następnego semafora. Przy wyjeździe na szlak bez blokady samoczynnej to ograniczenie obowiązuje do końca rozjazdów w okręgu zwrotnicowym osłanianych tym semaforem.',
    p: 'Rozporządzenie o ruchu kolejowym i sygnalizacji (Dz.U. 2025 poz. 100), § 68 pkt 18 w brzmieniu Dz.U. 2025 poz. 586' }
];
window.DEMO_DZIALY = { 1: 'Specyfika pracy maszynisty', 2: 'Technologia transportu', 3: 'Infrastruktura kolejowa', 4: 'Radiołączność', 5: 'Pociągi i tabor', 6: 'Zagrożenia w ruchu', 7: 'Podstawy fizyki', 8: 'Sygnalizacja kolejowa' };

(() => {
  const box = document.getElementById('demoBox'); if (!box) return;
  const P = window.DEMO_PYTANIA, D = window.DEMO_DZIALY;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let i, wyn;
  const start = () => { i = 0; wyn = []; pokaz(); };
  const pokaz = () => {
    const q = P[i], odp = mix(q.o.map((t, k) => ({ t, ok: k === 0 })));
    box.innerHTML = `<div class="dm-head"><span>Pytanie ${i + 1} z ${P.length}</span><span>Dział ${q.dz} – ${esc(D[q.dz])}</span></div>
      <div class="dm-bar"><i style="width:${i / P.length * 100}%"></i></div>
      ${q.img ? `<img class="dm-img" src="${q.img}" alt="Rysunek sygnału do pytania">` : ''}
      <h3 class="dm-q" tabindex="-1">${esc(q.q)}</h3>
      <div class="dm-odp">${odp.map((a, k) => `<button type="button" data-ok="${a.ok ? 1 : 0}"><b>${'ABCD'[k]}</b><span>${esc(a.t)}</span></button>`).join('')}</div>
      <div class="dm-fb" aria-live="polite"></div>`;
    box.querySelectorAll('.dm-odp button').forEach(b => b.onclick = () => odpowiedz(b));
    if (i) box.querySelector('.dm-q').focus({ preventScroll: true });
  };
  const odpowiedz = b => {
    const q = P[i], ok = b.dataset.ok === '1';
    wyn.push(ok);
    box.querySelectorAll('.dm-odp button').forEach(x => { x.disabled = true; if (x.dataset.ok === '1') x.classList.add('ok'); });
    if (!ok) b.classList.add('zle');
    box.querySelector('.dm-fb').innerHTML = `<p class="dm-v ${ok ? 'ok' : 'zle'}">${ok ? 'Dobrze!' : 'Niestety nie.'}</p>
      <p>${esc(q.w)}</p><p class="dm-p">Podstawa: ${q.u ? `<a href="${esc(q.u)}" target="_blank" rel="noopener">${esc(q.p)}</a>` : esc(q.p)}</p>
      <button type="button" class="btn" id="dmDalej">${i + 1 < P.length ? 'Dalej' : 'Pokaż wynik'}</button>`;
    const d = document.getElementById('dmDalej'); d.focus({ preventScroll: true });
    d.onclick = () => { i++; i < P.length ? pokaz() : wynik(); };
  };
  const wynik = () => {
    const n = wyn.filter(Boolean).length;
    const ocena = n >= 9 ? 'Świetnie – sygnalizacja i przepisy masz w małym palcu.' : n >= 7 ? 'Dobry start. Na egzaminie trzeba mieć 75%, a z sygnalizacji komplet.' : 'Jest nad czym popracować – i właśnie po to są egzaminy próbne.';
    box.innerHTML = `<div class="dm-head"><span>Wynik demo</span><span>${n} / ${P.length}</span></div>
      <div class="dm-bar"><i style="width:100%"></i></div>
      <h3 class="dm-q" tabindex="-1">${n} z ${P.length} poprawnych odpowiedzi</h3>
      <p>${ocena}</p>
      <ul class="dm-lista">${P.map((q, k) => `<li class="${wyn[k] ? 'ok' : 'zle'}"><span>${wyn[k] ? '✓' : '✗'}</span>Dział ${q.dz} – ${esc(D[q.dz])}</li>`).join('')}</ul>
      <p class="mut">Pełny egzamin próbny to 100 pytań i 200 minut. Zalicza 75% punktów, połowa w każdym z działów 1–7 i komplet z sygnalizacji.</p>
      <div class="dm-cta"><a class="btn" href="#top" id="dmKod">Mam kod od prowadzącego</a> <a class="btn ghost" href="#osrodki">Dla ośrodków</a> <button type="button" class="btn ghost" id="dmZnowu">Jeszcze raz</button></div>`;
    box.querySelector('.dm-q').focus({ preventScroll: true });
    document.getElementById('dmZnowu').onclick = start;
    document.getElementById('dmKod').onclick = e => { e.preventDefault(); const k = document.getElementById('kod'); k.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => k.focus(), 400); };
  };
  start();
})();
