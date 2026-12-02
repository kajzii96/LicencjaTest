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

## Nowy quiz (np. z innego przedmiotu)
1. Skopiuj folder `quiz-kps/` pod nową nazwą, np. `quiz-tabor/`.
2. W `pytania.js` zmień `QUIZ_ID` (to będzie nazwa karty w arkuszu, unikalna, max 50 znaków) i pytania (`c` = numer poprawnej odpowiedzi od 0).
3. Tytuł quizu: `window.QUIZ_TITLE` w `pytania.js`. Wszystkie strony (index, prowadzacy, na-zywo, graj) są identyczne we wszystkich folderach – różni się tylko `pytania.js` (i ewentualnie folder `img/`).
4. Pytanie z rysunkiem: pole `img: "img/plik.svg"` – na rzutniku rysunek po lewej, odpowiedzi w kolumnie po prawej; w trybie własnego tempa rysunek pod pytaniem.
Gotowe — karta w arkuszu założy się sama przy pierwszej odpowiedzi ucznia.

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
