# Quizy (styl Kahoot) z rankingiem

Wszystkie quizy zapisują wyniki do jednego arkusza Google **„Quizy”** — każdy quiz ma własną kartę (tworzoną automatycznie), a karta **„Spis”** zawiera listę quizów.

Na karcie quizu **jeden wiersz = jeden gracz w jednej grze**: kod gry, data, pseudonim, wynik, liczba poprawnych, postęp, potem punkty za każde pytanie (zielone = dobrze, czerwone 0 = źle, puste = brak odpowiedzi) i średni czas odpowiedzi. Nagłówek ma filtr — wybierz kod gry, żeby zobaczyć tylko jedną lekcję.

## Jednorazowa konfiguracja
1. Utwórz arkusz Google „Quizy”.
2. Rozszerzenia → Apps Script → wklej `quizy-apps-script.gs` → zapisz.
3. Wdróż → Nowe wdrożenie → Aplikacja internetowa; Wykonaj jako: **Ja**; Kto ma dostęp: **Każdy**. Skopiuj adres `/exec`.
4. Wklej go w `quizy-config.js`.

## Nowy quiz (np. z innego przedmiotu)
1. Skopiuj folder `quiz-kps/` pod nową nazwą, np. `quiz-tabor/`.
2. W `pytania.js` zmień `QUIZ_ID` (to będzie nazwa karty w arkuszu, unikalna, max 50 znaków) i pytania (`c` = numer poprawnej odpowiedzi od 0).
3. Zmień tytuł w `index.html` (nagłówek `<h1>` i `<title>`).
Gotowe — karta w arkuszu założy się sama przy pierwszej odpowiedzi ucznia.

## Adresy
- Panel prowadzącego: `…/<folder>/prowadzacy.html`
- Uczniowie: `…/<folder>/` (albo QR z panelu)

Po zmianie skryptu: Wdróż → Zarządzaj wdrożeniami → edytuj → Nowa wersja (adres się nie zmienia).
