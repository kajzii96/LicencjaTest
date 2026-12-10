# Strona „Peron Wiedzy” – wytyczne techniczne dla grafika

Strona: `strona/index.html`, silnik sceny: `strona/scena.js`, ustawienia marki: `strona/marka.js`.
Grafiki trafiają do `strona/grafika/`, a ich opis do `strona/grafika/manifest.json`.
**Nie trzeba ruszać kodu.** Gdy pliku albo warstwy brakuje, scena rysuje zastępczą grafikę, więc
krainy można podmieniać po jednej.

Pełny przykład manifestu: `grafika/manifest.przyklad.json`.

---

## 1. Jak działa scena

- Pociąg jedzie w prawo (czoło po prawej stronie ekranu). Na stronie głównej wjeżdża z lewej, zatrzymuje się
  na ok. ¾ szerokości ekranu, a potem „kamera” jedzie razem z nim. Tło przesuwa się w lewo.
- Tło składa się z poziomych warstw (paralaksa). Dalsze warstwy przesuwają się wolniej.
- Co 20–25 s (`czas` w manifeście) scena płynnie (2,5 s) przenika do następnej **krainy**, np.
  pola → puszcza → Beskidy → Śląsk nocą. Po ostatniej wraca do pierwszej.
- Przy torze co 30–65 m pojawiają się obiekty (domyślnie semafor S2 z naszych rysunków).
- Tryby: `jedzie` (strona główna), `tlo` (wolniej, bez wjazdu – tło podstron), `stoi` (nieruchomo).
- Na komputerze scena jest pomniejszona (`zoom` 0,8), a szyna przesunięta na 90% wysokości bloku (`szyna`). Nad siecią trakcyjną zostaje dzięki temu niebo na tekst. Ustawia się to w `marka.js` → `scena`.
- Użytkownik z włączonym ograniczeniem animacji w systemie widzi nieruchomy kadr. Pod sceną jest przycisk pauzy
  (wymóg dostępności WCAG 2.2.2).

**Podgląd na żywo:** otwórz stronę, a w konsoli przeglądarki (F12) wpisz:
`scena.nastepna()` (następna kraina), `scena.pauza()`, `scena.ustawTryb('stoi')`.

## 2. Układ współrzędnych (najważniejsze)

| Wielkość | Wartość |
|---|---|
| Wysokość sceny (projekt) | **1080 px** – każda warstwa ma dokładnie tyle wysokości |
| Główka szyny | **y = 880 px** (licząc od góry) |
| Skala | **1 px = 2,5 cm**, czyli 1 m = 40 px |
| Przewód jezdny sieci | **y = 683 px** – tu dotyka ślizg podniesionego pantografu |
| Teren pod torem | y 914–1080 |

Na ekranie scena jest skalowana do wysokości bloku: na komputerze ok. 650–900 px, na telefonie 300 px
(skala ok. 0,28). Na telefonie drobne szczegóły znikają, więc sylwetki muszą być czytelne także w małej skali.

## 3. Warstwy krainy

Każda kraina to do 6 plików, wszystkie o wysokości 1080 (albo 1620 przy eksporcie ×1,5, patrz rozdział 6):

| Warstwa | Ruch względem toru | Co zawiera | Szerokość kafla (zalecana) |
|---|---|---|---|
| `chmury` | 0,03 | chmury, słońce/księżyc, ewentualnie malowane niebo (wtedy nieprzezroczyste) | 3200 |
| `daleko` | 0,1 | góry, horyzont, panorama miasta | 2400–3200 |
| `srodek` | 0,32 | wzgórza, lasy, wsie, zakłady | 2000–2400 |
| `blisko` | 0,62 | drzewa, płoty, budynki przy linii | 1600–2400 |
| `tor` | 1,0 | podsypka, podkłady, szyna, słupy i sieć trakcyjna, teren do dołu kadru | 2400 (słup co 60 m = 2400 px) |
| `przod` | 1,4 | trawa, krzaki **przed** pociągiem (zasłania dół kół) | 2600 |

Wymagania:
- **Kafel musi się zapętlać w poziomie.** Prawa krawędź przechodzi płynnie w lewą. W SVG najprościej
  powtórzyć te same punkty na x = 0 i x = szerokość.
- Wszystko poza rysunkiem jest **przezroczyste**. Niebo daje gradient z manifestu (`niebo: [góra, dół]`).
- Warstwa `tor` musi mieć główkę szyny dokładnie na y = 880 i przewód jezdny na y = 683, bo inaczej pociąg
  „lewituje” albo pantograf nie sięga sieci. Bez pliku `tor` silnik rysuje tor sam, w kolorze `teren`.
- Kolejne kafle danej warstwy nie muszą mieć jednakowej szerokości w różnych krainach.
- W warstwach `chmury` i `daleko` unikaj charakterystycznych pojedynczych elementów, bo powtarzają się co kafel
  i to widać. Na dalekich planach lepsze są szerokie kafle (3200).

## 4. Strefa bezpieczna (tekst na scenie)

- Na komputerze w górnych **55% sceny** (y < 600) leży tekst, a po prawej karta z pierwszym pytaniem demo
  (od 12.2026; wcześniej okienko z kodem). Karta sięga do ok. 60% wysokości sceny – po prawej stronie
  nad torem nie stawiaj niczego ważnego. Strona przyciemnia górną część gradientem.
  - Tu nie umieszczaj niczego ważnego.
  - Niebo i dalekie plany mają być spokojne i o umiarkowanym kontraście.
  - Biały tekst musi być czytelny, czyli kontrast co najmniej 4,5 : 1 po przyciemnieniu.
- Pociąg, tor i obiekty (y 600–1080) są odsłonięte. To tu dzieje się „akcja”.
- Na telefonie scena jest osobnym paskiem 300 px nad tekstem. Bez napisów na scenie.

## 5. Pociąg

**Stan obecny (9.12.2026):** skład EP08 + wagon 1 kl. + WARS + 3 × 2 kl. oraz tor z siecią trakcyjną z grafik Macieja (`grafika/pociag/`, `grafika/tor/`).
- Źródła to SVG 1344 × 756 (zwektoryzowane bitmapy, 1,4–5,4 MB każdy). Za ciężkie na stronę, więc są przerobione na WebP w rozdzielczości ×2.
- Pojazdy są przeskalowane do prawdziwych długości: EP08 16,7 m = 668 px, wagony 24,5 m = 980 px.
- Wysokość toru dobrana tak, że przewód jezdny dotyka ślizgu pantografu EP08. Kafel toru to dwa przęsła, 1094 px, z wygładzonym szwem.
- Wersje nocne (`*-noc.webp`) mają przyciemnione pudła i świecące okna, wygenerowane automatycznie.
- Koła się nie obracają, pudła się nie bujają (wyłączone na życzenie – sprawiało wrażenie szarpania). Ruch oddają:
  - paralaksa tła;
  - szybko przesuwające się słupy i podkłady;
  - rozmyta trawa na pierwszym planie;
  - kamera, która powoli zostaje w tyle i dogania pociąg (`pociag.przejazd`: okres w sekundach), dzięki czemu widać po kolei cały skład.
- EP08 jest odbita w poziomie (podniesiony tylny pantograf); napis EP08-001 przywrócony do czytelnej postaci.
- Znaki towarowe (PKP, PKP IC, WARS) są usunięte z grafik – zamalowane kolorem pudła.
- Łuk elektryczny: pole `luk` lokomotywy (x od lewej krawędzi, y względem szyny) wskazuje styk ślizgu z siecią. W krainie z `"iskry": true` pojawiają się tam krótkie, nieregularne jasnobłękitne błyski.
- Kraina na start jest losowana (`"losowo": true` w manifeście). Kolejność dalej: pola, zima, puszcza, Śląsk nocą, Beskidy, zimowa noc.
- Zimowa noc: łuk przy pantografie świeci mocniej i rozświetla dach lokomotywy, koniec pierwszego wagonu i teren pod spodem.
- Wagony nocą: okna świecą w całości, z ciemną poprzecznicą jak w dzień.
- **Pas zieleni** (tylko w dzień, bez śniegu): co jakiś czas kwiaty, krzak, drzewko, brzózka, młody świerk, kępa słoneczników albo poletko dojrzałej pszenicy z makami. Rysuje je silnik.
- **Semafory SBL** rysuje silnik:
  - stoją przed torem, po prawej stronie jadącego pociągu (bliżej widza) i zasłaniają przejeżdżający skład;
  - biały maszt, szara latarnia z daszkami, komory od góry zielona, czerwona, pomarańczowa, tabliczka z numerem; niższe niż sieć trakcyjna;
  - podają zielone, a gdy połowa lokomotywy minie semafor, przechodzą na czerwone.
- Uwaga: grafiki mają logo PKP i WARS. Na stronie sprzedażowej lepiej je usunąć z grafik (znaki towarowe).

Nowy pojazd z takiego samego źródła: wyrenderuj SVG, przytnij do obrysu (dół = spód kół = szyna) i przeskaluj do 40 px/m × 2. W manifeście `szer` to długość w px projektu, `wys` to wysokość obrazka ÷ 2. Wspólny tor dla wszystkich krain podaje pole `tor` w manifeście.


Każdy pojazd to osobny plik. Lokomotywa jest pierwsza w `pociag.elementy`, wagony po niej.

- Widok z boku, **czołem w prawo**. Pojazd jadący „tyłem” (np. lokomotywa na końcu składu, wagon sterowniczy)
  dostaje `"odwrocony": true`.
- **Dolna krawędź obrazka = główka szyny.** Obrazek kończy się na wysokości główki szyny, a koła są pod pudłem.
- Wysokość obrazka (`wys`) obejmuje pantograf. Podniesiony ślizg sięga 197 px nad szynę (y = 683).
  Przykładowo przy `wys: 260` ślizg jest na y = 63 obrazka.
- **Koła to osobne pliki.** Kwadratowy obrazek ze środkiem obrotu w środku. Silnik obraca je zgodnie
  z przejechaną drogą. W manifeście dla każdego koła podaj:
  - `x` – środek koła od lewej krawędzi pojazdu,
  - `r` – promień w px projektu.
  Wspólny plik koła ustawiasz w `pociag.kolo`, a w konkretnym kole możesz podać własny `plik`. Na pudle
  pojazdu rysuj ramy wózków, ale nie same koła. Szprychy albo wyraźny znak na kole są potrzebne, żeby było
  widać obrót.
- Skala 40 px/m. Przykłady:
  - lokomotywa 16–18 m to 640–720 px,
  - wagon pasażerski 24,5–26,4 m to 980–1056 px,
  - wysokość pudła ok. 4 m to 160 px,
  - koło Ø 1,25 m daje r = 25.
- `sprzeg` to odstęp w px od poprzedniego pojazdu (zderzaki, sprzęg).
- `plikNoc` to wersja nocna, ze światłem w oknach i reflektorami. Używa jej kraina z `"noc": true`.
- `czolo` (0–1) to miejsce, w którym czoło pociągu zatrzymuje się na ekranie. Domyślnie 0,74.
- **Malowanie fikcyjne.** Bez barw i logo prawdziwych przewoźników (PKP Intercity, Polregio, Koleje Śląskie
  itd.) i bez rozpoznawalnych pojazdów 1:1. To strona komercyjna: znaki towarowe i wzory należą do firm.
  Pojazd może być „w duchu” polskiej kolei, ale nie kopią konkretnego.

## 6. Formaty i wydajność

- **SVG** to pierwszy wybór dla stylu płaskiego: ostre na każdym ekranie i lekkie.
  Przed oddaniem przepuść przez SVGO, bez osadzonych bitmap i bez filtrów rozmycia (spowalniają animację).
- **WebP** (jakość ok. 80) dla stylu malarskiego.
  - Eksportuj w ×1,5, czyli 1620 px wysokości. Wtedy na ekranach 4K nie widać rozmycia.
  - W manifeście `szer` podawaj w pikselach projektu (szerokość pliku ÷ 1,5).
- Limity:
  - jeden plik warstwy do 250 KB,
  - cały pociąg do 300 KB,
  - wszystkie krainy łącznie do ok. 3 MB.
- Pierwsza kraina ładuje się od razu, kolejne w tle przed przejściem. Najlżejsza kraina powinna być pierwsza.
- Kolory w sRGB. Bez tekstu w grafikach, bo napisy są w HTML.

## 7. Obiekty przy torze

`obiekty` w manifeście to lista elementów losowanych przy torze, za pociągiem (pociąg je zasłania przy mijaniu):

- `plik` – główka sygnalizatora albo tarcza,
- `wys` – wysokość obrazka, px projektu,
- `szer` – szerokość obrazka, px projektu,
- `maszt` – wysokość masztu rysowanego przez silnik; 0 = bez masztu.

**Merytoryka sygnalizacji.** Pociąg mija obiekty w biegu, więc nie może mijać semafora wskazującego „Stój” (S1)
ani sygnałów ułożonych w nielogicznej kolejności. Domyślnie jest tylko S2. Każdy nowy sygnał lub wskaźnik
konsultujemy z Maciejem (zgodność z Ie-1). Rysunki sygnałów są w `quizy-wspolne/rysunki/` i można z nich korzystać.

## 8. Marka (wersje dla ośrodków)

Plik `strona/marka.js` zawiera:
- nazwę i podtytuł,
- `naglowek` i `opis` na scenie,
- logo: SVG, wysokość wyświetlania 40 px, wersja jasna na ciemne tło,
- kolory (`akcent`, `ciemny`, `jasny`),
- kontakt,
- moduły do wyłączenia,
- adresy.

Wersja dla konkretnego ośrodka na naszym adresie to plik `strona/marki/<id>.json` i link `strona/?o=<id>`.
Przykład: `marki/przyklad.json`. Pola z JSON nadpisują `marka.js`, a reszta zostaje.

Logo ośrodka dostarcza ośrodek. Kolor akcentu musi mieć kontrast co najmniej 4,5 : 1 z białym, bo jest tłem
przycisków z białym napisem.

## 9. Prawa do grafik

Przed publikacją podpisz z grafikiem **umowę przeniesienia autorskich praw majątkowych**: na wszystkich polach
eksploatacji, z prawem do opracowań i do sublicencji dla ośrodków. Wtedy grafiki można sprzedawać razem
z platformą. Pliki źródłowe (AI/Figma/Affinity) też powinny przejść na Ciebie.

## 10. Lista kontrolna przed oddaniem krainy

- [ ] Każda warstwa ma 1080 px wysokości (albo 1620 przy ×1,5), a kafel zapętla się bez szwu.
- [ ] Szyna jest na y = 880, przewód jezdny na y = 683.
- [ ] W górnych 55% kadru nie ma nic ważnego, a biały tekst jest czytelny.
- [ ] Pociąg: obrazki pojazdów bez kół, koła osobno, środek obrotu w środku pliku, wersje nocne.
- [ ] Rozmiary mieszczą się w rozdziale 6.
- [ ] Wpis w `grafika/manifest.json` i sprawdzenie w przeglądarce (`scena.nastepna()`).
- [ ] Sprawdzone na telefonie (scena 300 px).
