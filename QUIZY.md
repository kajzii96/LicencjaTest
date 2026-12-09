# Quizy (styl Kahoot) z rankingiem

Wszystkie quizy zapisują wyniki do jednego arkusza Google **„Quizy”** — każdy quiz ma własną kartę (tworzoną automatycznie), a karta **„Spis”** zawiera listę quizów.

Na karcie quizu **jeden wiersz = jeden gracz w jednej grze**: kod gry, data, pseudonim, wynik, liczba poprawnych, postęp, potem punkty za każde pytanie (zielone = dobrze, czerwone 0 = źle, puste = brak odpowiedzi) i średni czas odpowiedzi. Nagłówek ma filtr — wybierz kod gry, żeby zobaczyć tylko jedną lekcję.

## Jednorazowa konfiguracja
1. Utwórz arkusz Google „Quizy”.
2. Rozszerzenia → Apps Script → wklej `quizy-apps-script.gs` → zapisz.
3. Wdróż → Nowe wdrożenie → Aplikacja internetowa; Wykonaj jako: **Ja**; Kto ma dostęp: **Każdy**. Skopiuj adres `/exec`.
4. Wklej go w `quizy-config.js`.

## Dwa tryby gry
- **Rundy na żywo (jak Kahoot)** — `…/<folder>/na-zywo.html` na rzutniku. Kod 6-cyfrowy, uczniowie: `…/<folder>/graj.html` (QR). Pytanie na rzutniku, na telefonach 4 kolorowe kształty, 10 s na pytanie, automatyczne przejścia (także gdy odpowiedzą wszyscy), TOP 5 po każdym pytaniu, podium. Wyniki zapisują się do arkusza „Quizy” po zakończeniu.
- **Każdy we własnym tempie** — `…/<folder>/prowadzacy.html`, kod 4-cyfrowy.

Strona `…/<folder>/` przyjmuje oba kody (6 cyfr → gra na żywo).

## Firebase (gra na żywo) — jednorazowo
1. Projekt Firebase, Realtime Database (europe-west1, tryb zablokowany), Authentication: Anonimowe + E-mail/hasło.
2. Użytkownik `prowadzacy@quizy-technikum.pl` z hasłem = `HASLO` ze skryptu arkusza.
3. Realtime Database → Reguły: wklej `firebase-rules.json`, zamień `TEACHER_UID` (wszystkie wystąpienia) na UID tego użytkownika → Opublikuj.
4. Dane aplikacji internetowej (firebaseConfig) w `quizy-config.js`.

## Gra na żywo – co widzą gracze
- Pseudonim: 2–16 znaków, filtr wulgaryzmów (`quizy-wspolne/filtr.js`), limit także w regułach Firebase.
- Poczekalnia: licznik „Na peronie: N” w rogu telefonu; pod własnym pociągiem wirtualny peron z małymi pociągami pozostałych graczy (siatka z losowym przesunięciem – nic na siebie nie nachodzi, przy wielu graczach pociągi się zmniejszają); dymek „Przywitaj się!” nad pociągiem – gracz wybiera jedno z gotowych powitań (`Efekty.POWITANIA` w `efekty.js`, maks. 6), rzutnik i telefony pozostałych graczy pokazują dymek nad jego pociągiem.
- Przed startem gracz może „Zmień pseudonim lub pociąg” (wraca do formularza z tym samym kodem) albo „Wyjdź z gry” (dwa kliknięcia); reguła pozwala graczowi usunąć siebie tylko w fazie `lobby`. Bez wolnego tekstu, raz na 2 s, tylko przed startem (reguła `players/$uid/hi`).
- Telefon: kropki-stacje z postępem (zielona – dobrze, czerwona – źle, szara – brak odpowiedzi, złota – bieżące pytanie), także w trybie zdalnym.
- Tryb zdalny: po czasie na czytanie przyciski tylko się odblokowują – strona nie przebudowuje się i nie przesuwa pod palcem.
- Ranking między pytaniami: najpierw stara kolejność, potem wiersze przejeżdżają na nowe miejsca, punkty doliczają się, a kto wyprzedził innych, dostaje złotą ramkę i plakietkę „▲ n”; telefon pokazuje „▲ n” / „▼ n” przy miejscu. Poprzednie miejsce zapisuje się w `players/$uid/pr`.

## Nowy quiz (np. z innego przedmiotu)
1. Skopiuj folder `quiz-kps/` pod nową nazwą, np. `quiz-tabor/`.
2. W `pytania.js` zmień `QUIZ_ID` (to będzie nazwa karty w arkuszu, unikalna, max 50 znaków) i pytania (`c` = numer poprawnej odpowiedzi od 0).
3. Tytuł quizu: `window.QUIZ_TITLE` w `pytania.js`. Wszystkie strony (index, prowadzacy, na-zywo, graj) są identyczne we wszystkich folderach – różni się tylko `pytania.js` (i ewentualnie folder `img/`).
4. Pytanie z rysunkiem: pole `img: "img/plik.svg"` – na rzutniku rysunek po lewej, odpowiedzi w kolumnie po prawej; w trybie własnego tempa rysunek pod pytaniem.
Gotowe — karta w arkuszu założy się sama przy pierwszej odpowiedzi ucznia.
5. Dopisz quiz do listy `QUIZY` w `gra/index.html` (nazwa karty = `QUIZ_ID`, folder) – wtedy 4-cyfrowy kod „we własnym tempie” zadziała też na wspólnej stronie dla uczniów.

## Lista quizów
| Folder | Karta w arkuszu (`QUIZ_ID`) | Temat |
|---|---|---|
| `quiz-kps/` | KPS kl4 – pojazdy szynowe | Kolejowe pojazdy szynowe |
| `quiz-ir1/` | Ir-1 – paragrafy 2 i 3 | Ir-1 § 2 i § 3 |
| `quiz-semafory/` | Sygnały – semafory świetlne | Semafory świetlne (Ie-1) |
| `quiz-obwod-glowny/` | TS kl4 – obwód główny | Obwód główny lokomotywy elektrycznej (Tabor szynowy kl. IV) |
| `quiz-sprzegi/` | KPS kl1 – sprzęgi | Urządzenia pociągowo-zderzne (KPS kl. I) |

Te same pytania co w `quiz-obwod-glowny` i `quiz-sprzegi` są w karcie „Baza” (ID `OBW-…`, `SPR-…`, Dział 5, Status „dla uczniów – nieweryfikowane”). W generatorze to osobne bazy z dopiskiem „dla uczniów, nieweryfikowane” – nie łączyć ich z testem na licencję, dopóki nie zostaną sprawdzone.

## Adresy
- Panel prowadzącego: `…/<folder>/prowadzacy.html`
- Uczniowie: `…/<folder>/` (albo QR z panelu)

Po zmianie skryptu: Wdróż → Zarządzaj wdrożeniami → edytuj → Nowa wersja (adres się nie zmienia).

## Oceny szkolne
- Karta **„Skala ocen”** (tworzy się sama): progi procentowe 5–1 (domyślnie 90 / 70 / 50 / 30 / 0 %) – zmień zgodnie ze statutem szkoły.
- **Celujący (premia):** 100% poprawnych **i** najlepszy wynik punktowy w danej grze (punkty rosną z szybkością, więc to najszybszy bezbłędny uczeń). Opcjonalnie: także każdy bezbłędny ze średnim czasem ≤ X s.
- Karta **„Oceny”**: jeden wiersz na ucznia w każdej grze (data, quiz, klasa, kod, pseudonim, poprawne, %, punkty, miejsce, średni czas, ocena). Przelicza się sama po zakończeniu gry; ręcznie: menu **Quizy → Przelicz oceny** (np. po zmianie progów albo gdy gra „we własnym tempie” wygasła bez zakończenia).

## Czasy w grze na żywo
Przy zakładaniu gry wybierasz **czas na przeczytanie pytania** (3–20 s) i **czas na odpowiedź** (10–30 s). Domyślne wartości dla quizu: `window.QUIZ_LIVE = {czytanie: 10, odpowiedz: 10}` w `pytania.js`; panel pamięta ostatni wybór.

## Generator testów (zestawy z bazy licencyjnej)
- Strona: `zestawy/generator.html` (hasło prowadzącego). Baza: arkusz „Wynik test licencja”, karta „Baza” – tylko pytania z „Aktywne = TAK”; zmiany w bazie są widoczne od razu.
- Zaznaczasz bazy (wg prefiksów ID), liczbę pytań 10–20 → losowanie z pilnowaniem kolumny „Grupa” (dwa pytania z tej samej grupy nigdy razem), mieszanie odpowiedzi („Nie mieszaj” = liczby rosnąco), „Wymień” podmienia pojedyncze pytanie.
- Zestaw zapisuje się w karcie **„Zestawy”** arkusza „Quizy” (z kluczem; nie edytować kolumny „Dane”). Uruchomienie: „Gra na żywo” (`zestawy/na-zywo.html?zestaw=ID`) albo „We własnym tempie” (`zestawy/prowadzacy.html?zestaw=ID`, uczniowie: `zestawy/?kod=`). W trybie własnego tempa klucz zna tylko skrypt – telefon wysyła odpowiedź, skrypt ją sprawdza i liczy punkty.
- Rysunki: `quizy-wspolne/rysunki/` (przycięte SVG z paczki `sygnaly_svg`), lista dostępnych plików w `lista.json`. Pytania z brakującym rysunkiem generator pomija.

## Tryb zdalny (gra na odległość)
- Przy zakładaniu gry na żywo zaznacz „Tryb zdalny”. Treść pytania, rysunek i odpowiedzi pojawiają się wtedy na telefonach graczy (klucz dopiero po zakończeniu pytania), po pytaniu – poprawna odpowiedź z podstawą i TOP 5, na końcu ranking.
- W poczekalni panel pokazuje link do wysłania znajomym (`…/gra/?kod=…`) z przyciskiem „Kopiuj link”.
- Dla uczniów jeden adres do wpisania kodu: `…/gra/` (6 cyfr – gra na żywo, 4 cyfry – „we własnym tempie”).

---

© 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone – szczegóły w pliku [LICENSE](LICENSE).
