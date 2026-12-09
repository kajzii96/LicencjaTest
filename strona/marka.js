/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone.
 * Ustawienia strony – jedyny plik, który zmienia się przy wdrożeniu dla ośrodka.
 * Wersja dla konkretnego ośrodka na naszym adresie: plik marki/<id>.json i adres strona/?o=<id>
 * (pola z JSON nadpisują te poniżej). Opis pól: GRAFIKA.md, rozdział „Marka”.
 */
window.MARKA = {
  nazwa: 'Peron Wiedzy',
  podtytul: 'Egzamin próbny na licencję maszynisty',
  naglowek: null,                   // duży napis na scenie; null = tekst z index.html
  opis: null,
  logo: null,                       // np. 'grafika/logo.svg'; brak = sama nazwa
  kolory: { akcent: '#d9480f', ciemny: '#15191c', jasny: '#f4f5f2' },
  kontakt: { email: null, telefon: null },   // uzupełnij przed publikacją – bez e-maila przyciski „Napisz” się nie pokazują
  osrodek: null,                    // { nazwa, miasto, www } – wersja dla ośrodka: bez sekcji ofertowych, z jego nazwą w nagłówku
  moduly: { egzamin: true, cwiczenia: true, gra: true, osrodki: true, kandydaci: true },
  linki: { egzamin: null, cwiczenia: null, gra: null, panel: null },   // null = adresy domyślne
  scena: { manifest: 'grafika/manifest.json', predkosc: 1, rysunki: '../quizy-wspolne/rysunki/' }
};
