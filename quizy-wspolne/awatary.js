/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone. */
// Awatary graczy: 12 stylizowanych czół pociągów (własne, uproszczone rysunki – bez barw i logo przewoźników).
// window.AWATARY = [{name, svg}], svg to kompletny <svg> 100×100.
(function () {
  const ground = '<rect x="4" y="93" width="92" height="3" rx="1.5" fill="#6b707a"/>';
  const buffers = (y, c = '#2b2d33') => `<rect x="10" y="${y}" width="14" height="7" rx="3.5" fill="${c}"/><rect x="76" y="${y}" width="14" height="7" rx="3.5" fill="${c}"/><rect x="45" y="${y - 1}" width="10" height="9" rx="2" fill="${c}"/>`;
  const lamp = (x, y, r = 3.2, c = '#fff6c8') => `<circle cx="${x}" cy="${y}" r="${r + 1.4}" fill="#1d1f24"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const M = '#8a909b';
  const panto = (y, w = 30) => `<path d="M${50 - w / 2} ${y - 12}h${w}" stroke="${M}" stroke-width="2.5" stroke-linecap="round"/><path d="M42 ${y}l8 -11l8 11" fill="none" stroke="${M}" stroke-width="2"/><rect x="38" y="${y - 1}" width="24" height="3" rx="1" fill="${M}"/>`;
  const glass = (x, y, w, h, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#9fd4f5"/><path d="M${x + 3} ${y + h - 3}L${x + w * 0.45} ${y + 3}" stroke="#ffffff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>`;
  const svg = inner => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}${ground}</svg>`;

  const A = [
    { name: 'Elektrowóz', svg: svg(
      panto(20) +
      '<rect x="12" y="20" width="76" height="66" rx="8" fill="#c8102e"/><rect x="12" y="20" width="76" height="8" rx="4" fill="#e8475f"/>' +
      glass(18, 32, 29, 20) + glass(53, 32, 29, 20) + '<rect x="47" y="32" width="6" height="20" fill="#c8102e"/>' +
      '<rect x="12" y="60" width="76" height="6" fill="#f2f2f2"/>' + lamp(50, 25, 2.6) + lamp(22, 72) + lamp(78, 72) + buffers(80)) },
    { name: 'Spalinówka', svg: svg(
      '<rect x="44" y="10" width="8" height="10" rx="2" fill="#8a909b"/>' +
      '<path d="M16 30Q16 20 26 20H74Q84 20 84 30V86H16Z" fill="#f2a900"/><rect x="16" y="54" width="68" height="10" fill="#2b2d33"/>' +
      glass(22, 28, 56, 20, 5) + '<rect x="48" y="28" width="4" height="20" fill="#f2a900"/>' +
      lamp(50, 24, 2.4) + lamp(25, 73) + lamp(75, 73) + buffers(80)) },
    { name: 'Osobówka', svg: svg(
      panto(18, 26) +
      '<path d="M14 40Q14 18 50 18Q86 18 86 40V86H14Z" fill="#f4d000"/><path d="M14 60H86V86H14Z" fill="#1f4fa3"/>' +
      glass(22, 30, 25, 22, 4) + glass(53, 30, 25, 22, 4) +
      lamp(50, 24, 2.6) + lamp(23, 71) + lamp(77, 71) + buffers(80, '#1d1f24')) },
    { name: 'Strzała', svg: svg(
      '<path d="M20 86L26 34Q30 18 50 18Q70 18 74 34L80 86Z" fill="#eef0f3"/><path d="M22 70H78L80 86H20Z" fill="#c8102e"/>' +
      '<path d="M30 34Q34 24 50 24Q66 24 70 34L72 50H28Z" fill="#9fd4f5"/><path d="M33 47L44 27" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="24" y="58" width="52" height="5" rx="2.5" fill="#2b2d33"/>' + lamp(31, 64, 2.6) + lamp(69, 64, 2.6) + lamp(50, 21, 2) +
      '<rect x="44" y="80" width="12" height="6" rx="2" fill="#2b2d33"/>') },
    { name: 'Parowóz', svg: svg(
      '<rect x="40" y="6" width="20" height="14" rx="2" fill="#8a909b"/><rect x="37" y="4" width="26" height="5" rx="2" fill="#a9afb9"/>' +
      '<circle cx="50" cy="48" r="32" fill="#2b2d33"/><circle cx="50" cy="48" r="24" fill="#3d4049"/><circle cx="50" cy="48" r="5" fill="#9aa0aa"/>' +
      '<path d="M50 30V66M32 48H68" stroke="#9aa0aa" stroke-width="2"/>' + lamp(50, 22, 4.5, '#ffe58a') +
      '<rect x="8" y="78" width="84" height="9" rx="2" fill="#c8102e"/>' + buffers(79, '#1d1f24')) },
    { name: 'Tramwaj', svg: svg(
      '<path d="M50 8V16M38 8H62" stroke="#8a909b" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path d="M18 26Q18 16 30 16H70Q82 16 82 26V88H18Z" fill="#e2231a"/><rect x="18" y="68" width="64" height="20" fill="#f3ead8"/>' +
      glass(24, 24, 52, 34, 6) + '<rect x="30" y="18" width="40" height="5" rx="2" fill="#1d1f24"/><rect x="36" y="19.5" width="28" height="2" rx="1" fill="#ffb000"/>' +
      lamp(27, 76) + lamp(73, 76)) },
    { name: 'Metro', svg: svg(
      '<rect x="14" y="16" width="72" height="72" rx="6" fill="#1f5fbf"/><rect x="14" y="16" width="72" height="6" rx="3" fill="#4d86dd"/>' +
      '<rect x="40" y="28" width="20" height="52" rx="2" fill="#174a96"/>' + glass(43, 31, 14, 20, 2) +
      glass(19, 28, 18, 22, 3) + glass(63, 28, 18, 22, 3) + lamp(26, 70) + lamp(74, 70)) },
    { name: 'Szynobus', svg: svg(
      '<rect x="70" y="10" width="7" height="12" rx="2" fill="#8a909b"/>' +
      '<path d="M14 42Q14 20 36 20H64Q86 20 86 42V86H14Z" fill="#f4f4f4"/><path d="M14 62H86V86H14Z" fill="#2a8c4a"/>' +
      glass(20, 27, 60, 24, 7) + '<rect x="48" y="27" width="4" height="24" fill="#f4f4f4"/>' +
      lamp(24, 72) + lamp(76, 72) + lamp(50, 23, 2.2) + '<rect x="42" y="78" width="16" height="8" rx="2" fill="#1d1f24"/>') },
    { name: 'Towarowa', svg: svg(
      panto(20, 34) +
      '<rect x="10" y="20" width="80" height="66" rx="5" fill="#3e5a46"/><rect x="10" y="20" width="80" height="6" fill="#56785f"/>' +
      glass(16, 30, 30, 18, 2) + glass(54, 30, 30, 18, 2) + '<rect x="46" y="30" width="8" height="18" fill="#3e5a46"/>' +
      '<path d="M10 58H90V68H10Z" fill="#ffcc00"/><path d="M14 68L24 58M30 68L40 58M46 68L56 58M62 68L72 58M78 68L88 58" stroke="#1d1f24" stroke-width="4"/>' +
      lamp(50, 25, 2.6) + lamp(22, 75) + lamp(78, 75) + buffers(80)) },
    { name: 'Manewrówka', svg: svg(
      '<rect x="24" y="12" width="7" height="12" rx="2" fill="#8a909b"/>' +
      '<rect x="14" y="40" width="72" height="46" rx="4" fill="#ff7a00"/><rect x="50" y="18" width="34" height="30" rx="3" fill="#ff7a00"/>' +
      glass(55, 23, 24, 18, 2) + '<rect x="20" y="44" width="26" height="10" rx="2" fill="#d86400"/>' +
      '<path d="M14 64H86V74H14Z" fill="#ffd400"/><path d="M18 74L28 64M34 74L44 64M50 74L60 64M66 74L76 64" stroke="#1d1f24" stroke-width="4"/>' +
      lamp(66, 15, 2.2) + lamp(22, 59, 2.6) + lamp(78, 59, 2.6) + buffers(80)) },
    { name: 'Piętrus', svg: svg(
      '<path d="M16 26Q16 8 50 8Q84 8 84 26V86H16Z" fill="#7a3fa0"/><rect x="16" y="70" width="68" height="16" fill="#d8c6e6"/>' +
      glass(24, 16, 52, 16, 6) + glass(24, 40, 52, 18, 4) + '<rect x="48" y="40" width="4" height="18" fill="#7a3fa0"/>' +
      lamp(26, 76) + lamp(74, 76) + lamp(50, 64, 2.2) + buffers(81, '#1d1f24')) },
    { name: 'Drezyna', svg: svg(
      '<rect x="44" y="20" width="12" height="7" rx="3" fill="#ff9f1a"/><rect x="47" y="16" width="6" height="5" rx="2" fill="#ffd27a"/>' +
      '<path d="M24 34Q24 27 31 27H69Q76 27 76 34V70H24Z" fill="#ffd400"/><rect x="14" y="62" width="72" height="24" rx="3" fill="#ffd400"/>' +
      glass(30, 33, 40, 22, 3) + '<rect x="14" y="62" width="72" height="5" fill="#2b2d33"/>' +
      lamp(22, 75) + lamp(78, 75) + '<rect x="40" y="72" width="20" height="10" rx="2" fill="#2b2d33"/>') }
  ];
  window.AWATARY = A;
})();
