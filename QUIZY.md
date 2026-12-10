# Quizy (styl Kahoot) z rankingiem

Wszystkie quizy zapisują wyniki do jednego arkusza Google **„Quizy”** — każdy quiz ma własną kartę (tworzoną automatycznie), a karta **„Spis”** zawiera listę quizów.

Na karcie quizu **jeden wiersz = jeden gracz w jednej grze**: kod gry, data, pseudonim, wynik, liczba poprawnych, postęp, potem punkty za każde pytanie (zielone = dobrze, czerwone 0 = źle, puste = brak odpowiedzi) i średni czas odpowiedzi. Nagłówek ma filtr — wybierz kod gry, żeby zobaczyć tylko jedną lekcję.

## Jednorazowa konfiguracja
1. Utwórz arkusz Google „Quizy”.
2. Rozszerzenia → Apps Script → wklej `quizy-apps-script.gs` → zapisz.
3. Wdróż → Nowe wdrożenie → Aplikacja internetowa; Wykonaj jako: **Ja**; Kto ma dostęp: **Każdy**. Skopiuj adres `/exec`.
4. Wklej go w `quizy-config.js`.

## Adresy (Cloudflare: `quiz.peron-wiedzy.workers.dev`)
- **Prowadzący:** `…/panel` → generator. Tu losujesz albo układasz quiz z bazy pytań, zapisujesz go jako zestaw i z listy zestawów uruchamiasz grę.
- **Uczniowie:** `…/` (wejście z kodem). Każda gra ma własny kod i link – stałych adresów quizów nie ma.

## Dwa tryby gry (z listy zestawów w generatorze)
- **Gra na żywo (jak Kahoot)** — rzutnik `zestawy/live.html?zestaw=ID`, kod 6-cyfrowy, uczniowie wchodzą kodem albo QR. Pytanie na rzutniku, na telefonach 4 kolorowe kształty, automatyczne przejścia, TOP 5 po każdym pytaniu, podium. Wyniki zapisują się do arkusza „Quizy” po zakończeniu.
- **Każdy we własnym tempie** — `zestawy/prowadzacy.html?zestaw=ID`, kod 4-cyfrowy; klucz zna tylko skrypt.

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

## Nowy quiz
1. Dopisz pytania do karty „Baza” (arkusz „Wynik test licencja”): ID z prefiksem tematu (np. `TAB-001`), Dział, treść, poprawna, trzy błędne, „Aktywne = TAK”. Pytania tylko dla uczniów: Status „dla uczniów – nieweryfikowane”.
2. Nowy prefiks dopisz do listy `BANKS` w `zestawy/generator.html` (inaczej pytania trafią do bazy „Pozostałe”).
3. Kolumna „Podstawa”: przepis (pokazuje się jako „Podstawa: …”) albo tekst zaczynający się od „Wyjaśnienie:” (pokazuje się jako samo wyjaśnienie).
4. W generatorze: zaznacz bazę, losuj albo wymieniaj pytania, zapisz zestaw pod nazwą – nazwa zestawu to karta z wynikami w arkuszu „Quizy”.

## Bazy „dla uczniów” w karcie „Baza”
| Prefiks ID | Temat | Dział |
|---|---|---|
| `KPS-` | Kolejowe pojazdy szynowe (KPS kl. IV) | 5 |
| `IR1-` | Ir-1 § 2 i § 3 – podział linii i posterunki | 3 |
| `OBW-` | Obwód główny lokomotywy elektrycznej (TS kl. IV) | 5 |
| `SPR-` | Urządzenia pociągowo-zderzne (KPS kl. I) | 5 |

Status „dla uczniów – nieweryfikowane”: nie łączyć z testem na licencję, dopóki nie zostaną sprawdzone. Dawny quiz semaforów zastępuje baza „Semafory, tarcze ostrzegawcze, Sr” (`SYG-1…`). Wyniki dawnych quizów zostają w swoich kartach arkusza „Quizy”.

Po zmianie skryptu: Wdróż → Zarządzaj wdrożeniami → edytuj → Nowa wersja (adres się nie zmienia).

## Oceny szkolne
- Karta **„Skala ocen”** (tworzy się sama): progi procentowe 5–1 (domyślnie 90 / 70 / 50 / 30 / 0 %) – zmień zgodnie ze statutem szkoły.
- **Celujący (premia):** 100% poprawnych **i** najlepszy wynik punktowy w danej grze (punkty rosną z szybkością, więc to najszybszy bezbłędny uczeń). Opcjonalnie: także każdy bezbłędny ze średnim czasem ≤ X s.
- Karta **„Oceny”**: jeden wiersz na ucznia w każdej grze (data, quiz, klasa, kod, pseudonim, poprawne, %, punkty, miejsce, średni czas, ocena). Przelicza się sama po zakończeniu gry; ręcznie: menu **Quizy → Przelicz oceny** (np. po zmianie progów albo gdy gra „we własnym tempie” wygasła bez zakończenia).

## Czasy w grze na żywo
Przy zakładaniu gry wybierasz **czas na przeczytanie pytania** (3–20 s) i **czas na odpowiedź** (10–30 s). Domyślne wartości zapisuje generator razem z zestawem; panel pamięta ostatni wybór.

## Generator testów (zestawy z bazy licencyjnej)
- Strona: `zestawy/generator.html` (hasło prowadzącego). Baza: arkusz „Wynik test licencja”, karta „Baza” – tylko pytania z „Aktywne = TAK”; zmiany w bazie są widoczne od razu.
- Zaznaczasz bazy (wg prefiksów ID), liczbę pytań 10–20 → losowanie z pilnowaniem kolumny „Grupa” (dwa pytania z tej samej grupy nigdy razem), mieszanie odpowiedzi („Nie mieszaj” = liczby rosnąco), „Wymień” podmienia pojedyncze pytanie.
- Zestaw zapisuje się w karcie **„Zestawy”** arkusza „Quizy” (z kluczem; nie edytować kolumny „Dane”). Uruchomienie: „Gra na żywo” (`zestawy/live.html?zestaw=ID`) albo „We własnym tempie” (`zestawy/prowadzacy.html?zestaw=ID`, uczniowie: `zestawy/?kod=`). W trybie własnego tempa klucz zna tylko skrypt – telefon wysyła odpowiedź, skrypt ją sprawdza i liczy punkty.
- Rysunki: `quizy-wspolne/rysunki/` (przycięte SVG z paczki `sygnaly_svg`), lista dostępnych plików w `lista.json`. Pytania z brakującym rysunkiem generator pomija.

## Tryb zdalny (gra na odległość)
- Przy zakładaniu gry na żywo zaznacz „Tryb zdalny”. Treść pytania, rysunek i odpowiedzi pojawiają się wtedy na telefonach graczy (klucz dopiero po zakończeniu pytania), po pytaniu – poprawna odpowiedź z podstawą i TOP 5, na końcu ranking.
- W poczekalni panel pokazuje link do wysłania znajomym (`…/gra/?kod=…`) z przyciskiem „Kopiuj link”.
- Dla uczniów jeden adres do wpisania kodu: `…/` (6 cyfr – gra na żywo, 5 cyfr – egzamin UTK, 4 cyfry – „we własnym tempie”).

## Egzamin UTK (próbny egzamin na licencję)
- Zakładasz go w panelu (`…/panel`, karta „Egzamin UTK”): opis grupy, ważność kodu (4 h – 3 dni), opcja pokazania klucza po egzaminie. Kod ma **5 cyfr**.
- Zdający: `licencja.peron-wiedzy.workers.dev/egzamin/?kod=…` (albo wpisuje kod na `…/`). Imię i nazwisko + klasa, bez kont.
- Zasady z rozporządzenia MI z 29.11.2022 (Dz.U. 2022 poz. 2557), § 6–8: 100 pytań w proporcjach 6/5/35/8/25/3/3/15 z działów 1–8, 200 minut, zalicza ≥ 75 pkt, ≥ połowa w działach 1–7 i komplet z sygnalizacji. Gdy w bazie brakuje pytań – egzamin niepełny, progi proporcjonalnie (panel pokazuje braki w działach).
- Losowanie per zdający, klucz tylko w skrypcie (karta **„Egzaminy UTK”**, ukryta kolumna „Dane”). Odświeżenie strony albo inny komputer → to samo losowanie i ten sam czas. Na egzamin nie trafiają pytania „dla uczniów – nieweryfikowane”, nieaktywne ani z brakującym rysunkiem.
- **Protokół do PDF** (`zestawy/protokol.html?kod=…`, z listy egzaminów w panelu): podsumowanie, wyniki w działach, średnie, najtrudniejsze pytania (z kluczem – dla egzaminatora), karta wyniku na każdego zdającego. Nazwa ośrodka i egzaminatora wpisywane na stronie (pamiętane na tym komputerze).
- **Karta wyniku do PDF** dla zdającego – przycisk na ekranie wyniku.
- **Raport dla zdającego** (gdy prowadzący zaznaczył „pokaż poprawne odpowiedzi”): kafelki Dobrze / Źle / Bez odpowiedzi (filtr), mapa numerów, pytania błędne i bez odpowiedzi w całości („Twoja odpowiedź” / „Poprawna”, wyjaśnienie), dobre w skrócie – pytanie i poprawna odpowiedź na zielono, reszta po rozwinięciu; przypomnienie o prawach autorskich (także na wydruku); pływający przycisk „Mapa pytań” (W ETCS 11).
- **„Ćwicz swoje błędy”** – powtórka tylko pytań, na których zdający stracił punkty: runda po rundzie, źle rozwiązane wracają, odpowiedzi w nowej kolejności. Działa w przeglądarce (bez zapisu na serwerze).
- **Odpowiedzi zdających** (`zestawy/odpowiedzi.html?kod=…`, w panelu przycisk przy każdym egzaminie): lista zdających, a po kliknięciu nazwiska – każde pytanie w kolejności z egzaminu, odpowiedzi A–D tak, jak widział je zdający, z napisami „Zaznaczył(a) zdający” i „Poprawna odpowiedź”, podstawa / wyjaśnienie, ID pytania. Kafelki Dobrze / Źle / Bez odpowiedzi filtrują pytania, wybór działu, mapa numerów, drukowanie. Działa zawsze – także gdy zdający nie widział klucza.
- **Zapis w trakcie:** strona egzaminu wysyła bieżące odpowiedzi najwyżej raz na minutę i przy zamknięciu karty (akcja `exam_save`, ukryta kolumna „Zapis w trakcie” w karcie „Egzaminy UTK”). Dzięki temu prowadzący widzi postęp egzaminu, który trwa („PISZE TERAZ”, podgląd odświeża się sam), i ostatni stan egzaminu przerwanego („NIE ZAKOŃCZYŁ” – bez wyniku). Pytania wyłączone z bazy po egzaminie (np. „do poprawy”) nadal się pokazują; treść jest w obecnym brzmieniu z bazy.
- **Statystyka pytań** (karta „Statystyka pytań”, w panelu „Najtrudniejsze pytania”): ze wszystkich egzaminów – ile razy pytanie padło, % błędnych i najczęściej wybierana zła odpowiedź.

## Strona produktu (`…/strona/`)
- `strona/index.html` + `scena.js` (pociąg 2D jadący przez krainy) + `marka.js` (nazwa, kolory, moduły, kontakt).
- Od 12.2026: na komputerze w scenie karta z pierwszym pytaniem demo (`#teaser`, `demo.js`) – po kliknięciu odpowiedzi strona przewija do pełnego demo tuż pod sceną (z wyjaśnieniem). „Mam kod egzaminu” – stały przycisk w górnym pasku, pod demo i w drodze „Jestem kursantem”; otwiera okienko z polem kodu (`#kod` w adresie otwiera je od razu). Wersja bez demo (`moduly.demo: false`) – pole kodu zostaje na stałe w scenie. Na końcu demo dwie drogi: „Jestem kursantem” / „Prowadzę szkolenia”.
- **Nawigacja (12.2026):** „Rozpocznij egzamin” w pasku → `strona/start.html` (mam kod / najpierw spróbuj / egzamin dla Ciebie – wkrótce). Na telefonie przycisk „Menu” (`strona/menu.js`) z pełną listą stron; panel prowadzącego na dole menu. Adresy egzaminu, ćwiczeń, gry i panelu – `strona/linki.js`.
- **Liczniki** (`strona/zdarzenia.js` → akcja `ev` → karta „Strona – liczniki” w arkuszu „Quizy”): jeden wiersz na dzień – demo rozpoczęte / ukończone / jeszcze raz, „Mam kod” otwarte, wejście kodem, wybór drogi po demo. Bez cookies i danych osobowych, każde zdarzenie raz na wizytę; z localhost nic nie jest wysyłane.
- Wersja dla ośrodka: `strona/marki/<id>.json` i link `…/strona/?o=<id>`.
- Grafiki: `strona/grafika/manifest.json`, wytyczne dla grafika – `strona/GRAFIKA.md`.

---

© 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone – szczegóły w pliku [LICENSE](LICENSE).

## Weryfikacja pytań (`/weryfikacja/`)
Strona `quiz.peron-wiedzy.workers.dev/weryfikacja/` pokazuje pytania z karty „Baza” (arkusz „Wynik test licencja”) po jednym, z licznikiem zweryfikowane / niezweryfikowane / do poprawy.
- Logowanie: hasło prowadzącego (`HASLO`) albo osobne hasło pomocnika (`HASLO_WERYF` w skrypcie) – drugie daje dostęp tylko do weryfikacji.
- **Dobre** → Aktywne TAK, Status „zatwierdzone wstępnie”, kolumna N czyszczona.
- **Do poprawy** (uwagi obowiązkowe) → Aktywne NIE (wypada z egzaminu), Status „do poprawy”, uwagi w kolumnie O.
- **Cofnij ocenę** → Status „do sprawdzenia”, Aktywne TAK, oznaczenie NZ wraca.
- Kolumna P „Sprawdził”: imię i data. Egzamin widzi zmiany od razu (czyszczenie pamięci podręcznej bazy).

## Strona produktu: oferta dla ośrodków i formularz kontaktowy (10.12.2026)
- `strona/osrodki.html` – podstrona oferty: funkcje, fragmenty protokołów (zbiorczy, zdającego, najtrudniejsze pytania, lista PDF), analiza pytań, quizy, baza pytań i autor, formularz kontaktowy.
- Zrzuty ekranu w `strona/zrzuty/*.webp` – zrobione na danych przykładowych (fikcyjne osoby), nie z prawdziwych egzaminów.
- Formularz wysyła `action: 'contact'` do Apps Script → karta „Kontakt” w arkuszu „Quizy” + e-mail do właściciela skryptu (albo na `KONTAKT_EMAIL`). Działa dopiero po wklejeniu nowej wersji `quizy-apps-script.gs` (Nowa wersja wdrożenia) i zgodzie na wysyłanie poczty przy pierwszym uruchomieniu.
- Zabezpieczenia formularza: pole-pułapka dla botów, minimum 2,5 s od otwarcia strony, limit 30 zgłoszeń na godzinę, wartości zaczynające się od =, +, -, @ zapisywane jako tekst.
