/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone. */
// Filtr pseudonimów: wulgaryzmy i obelgi (PL + EN), także pisane z cyframi/znakami (k*rw@, ch00j, f.u.c.k).
// window.NickFilter.check(nick) -> { ok: true } | { ok: false, msg }
// window.NickFilter.safe(nick, fallback) -> nick albo zamiennik do wyświetlania
(function () {
  // Rdzenie słów (po normalizacji: małe litery, bez polskich znaków, bez powtórzeń liter).
  // Celowo bez krótkich rdzeni, które dają fałszywe trafienia (np. „anal” w „kanał”, „ass” w „class”).
  const ROOTS = [
    // PL – wulgaryzmy
    'kurw', 'kurew', 'kurev', 'chuj', 'huj', 'hój', 'chój', 'huje', 'pierdol', 'pierdal', 'pierdziel', 'spierd', 'wypierd', 'zapierd', 'odpierd',
    'jeban', 'jebac', 'jebie', 'jebn', 'jebl', 'jebal', 'jebcie', 'jebany', 'zajeb', 'wyjeb', 'pojeb', 'najeb', 'dojeb', 'przyjeb', 'ujeb', 'zjeb', 'rozjeb', 'odjeb', 'podjeb',
    'pizd', 'pizdz', 'cipa', 'cipk', 'cipe', 'cipsk', 'kutas', 'fiut', 'chuj', 'dupa', 'dupe', 'dupk', 'dupy', 'dupsk', 'zadupi',
    'skurw', 'skurwysyn', 'sukinsyn', 'szmat', 'dziwk', 'kurwiszon', 'ruchac', 'rucham', 'ruchan', 'wyrucha', 'zrucha', 'ruchaj',
    'gowno', 'gowna', 'gownian', 'srac', 'sraj', 'sral', 'zesra', 'obsra', 'wysra', 'srak', 'jebak', 'cwel', 'ciota', 'pedal', 'pedzi',
    'lachociag', 'obciagar', 'loda robi', 'debil', 'kretyn', 'idiot', 'downie', 'downa', 'upośl', 'uposl', 'kurdupel', 'frajer', 'chamid',
    'murzyn', 'czarnuch', 'zydzi', 'zydek', 'parch', 'cygan', 'ciapaty', 'pedofil', 'zoofil', 'gwalc', 'gwalt',
    'hitler', 'nazi', 'heil', 'sieg', '1488', 'kkk', 'isis',
    'seks', 'sex', 'porn', 'cycki', 'cyck', 'penis', 'wagin', 'masturb', 'orgazm', 'sperm', 'dildo', 'ruchanko', 'bzykan', 'bzyka',
    // EN
    'fuck', 'fuk', 'fck', 'phuck', 'shit', 'sh1t', 'bitch', 'biatch', 'cunt', 'dick', 'cock', 'pussy', 'asshole', 'arsehole', 'bastard', 'whore', 'slut',
    'nigg', 'nigga', 'faggot', 'fagot', 'retard', 'rapist', 'boob', 'tits', 'wank', 'jerkoff', 'blowjob', 'cum shot', 'cumshot', 'motherf', 'stfu', 'wtf', 'kys'
  ];
  const LEET = { '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '+': 't', '8': 'b', '9': 'g', '2': 'z', '€': 'e', 'ł': 'l' };
  const strip = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'l');

  function variants(nick) {
    const low = strip(String(nick).toLowerCase());
    const leet = low.replace(/./g, ch => LEET[ch] || ch);
    const out = new Set();
    for (const s of [low, leet]) {
      const letters = s.replace(/[^a-z0-9]/g, '');       // „k.u.r.w.a”, „k u r w a”
      out.add(letters);
      out.add(letters.replace(/(.)\1+/g, '$1'));          // „kuuurwa”
      out.add(letters.replace(/ch/g, 'h'));               // „chuj” = „huj”
      out.add(letters.replace(/v/g, 'w'));                // „kurva”
      out.add(letters.replace(/q/g, 'k').replace(/x/g, 'ks'));
    }
    return [...out].filter(Boolean);
  }
  const ROOTS_N = [...new Set(ROOTS.map(r => strip(r.toLowerCase()).replace(/[^a-z0-9]/g, '')).filter(r => r.length >= 3))];
  const SHORT = ['ass', 'cum', 'tit', 'fag', 'gej', 'hui', 'sra', 'jeb'];   // tylko jako całe słowo

  function check(nick) {
    const n = String(nick || '').trim();
    if (n.length < 2) return { ok: false, msg: 'Pseudonim musi mieć co najmniej 2 znaki.' };
    if (n.length > 16) return { ok: false, msg: 'Pseudonim może mieć najwyżej 16 znaków.' };
    if (!/^[\p{L}\p{N} _.\-]+$/u.test(n)) return { ok: false, msg: 'Użyj tylko liter, cyfr, spacji, kropki, - lub _.' };
    const vs = variants(n);
    for (const v of vs) for (const r of ROOTS_N) if (v.includes(r)) return { ok: false, msg: 'Ten pseudonim jest niedozwolony. Wybierz inny.' };
    const words = strip(n.toLowerCase()).replace(/./g, ch => LEET[ch] || ch).split(/[^a-z]+/);
    if (words.some(w => SHORT.includes(w))) return { ok: false, msg: 'Ten pseudonim jest niedozwolony. Wybierz inny.' };
    return { ok: true };
  }
  window.NickFilter = { check, safe: (n, fb) => (check(n).ok ? String(n) : (fb || 'Gracz')) };
})();
