/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone. */
// QUIZ_ID = nazwa karty w arkuszu „Quizy” (unikalna dla każdego quizu, max 50 znaków)
window.QUIZ_ID="Ir-1 – paragrafy 2 i 3";
window.QUIZ_TITLE="Ir-1 § 2 i § 3";
// Gra na żywo: domyślne czasy w sekundach (prowadzący może je zmienić przy zakładaniu gry)
window.QUIZ_LIVE={czytanie:10, odpowiedz:10};
// Źródło: Ir-1 po zm. 19 (obowiązuje od 01.07.2026), § 2 i § 3.
// q – treść, a – odpowiedzi, c – indeks poprawnej (0–3), e – wyjaśnienie
window.QUIZ_Q=[
 {q:"Na jakie części dzielą się linie kolejowe?",a:["Stacje, mijanki i przystanki","Odcinki, szlaki i odstępy","Tory główne i tory boczne","Okręgi nastawcze i rejony manewrowe"],c:1,e:"Ir-1 § 2 ust. 3: linie kolejowe dzielą się na odcinki, szlaki i odstępy."},
 {q:"Odcinek linii kolejowej to jej część zawarta między…",a:["dwoma kolejnymi semaforami odstępowymi","stacją a najbliższym przystankiem osobowym","sąsiednimi stacjami węzłowymi","dwoma posterunkami odstępowymi"],c:2,e:"Ir-1 § 2 ust. 4: odcinek to część linii między sąsiednimi stacjami węzłowymi albo między początkiem lub końcem linii a najbliższą stacją węzłową."},
 {q:"Szlak to część linii kolejowej między…",a:["dwoma sąsiednimi posterunkami zapowiadawczymi","dwoma przystankami osobowymi","dwiema stacjami węzłowymi","semaforem wjazdowym a wyjazdowym"],c:0,e:"Ir-1 § 2 ust. 5: szlak to część linii między dwoma sąsiednimi posterunkami zapowiadawczymi albo między ostatnim posterunkiem zapowiadawczym a końcowym punktem linii."},
 {q:"Na linii z blokadą samoczynną odstępem jest część toru szlakowego między…",a:["dwiema sąsiednimi stacjami","dwoma przejazdami kolejowo-drogowymi","semaforem wjazdowym a pierwszym rozjazdem","dwoma kolejnymi semaforami odstępowymi tego samego kierunku"],c:3,e:"Ir-1 § 2 ust. 6 pkt 4: odstęp to m.in. część toru szlakowego między dwoma kolejnymi semaforami odstępowymi blokady wieloodstępowej (samoczynnej) dla tego samego kierunku jazdy przy danym torze."},
 {q:"Na jakie dwie grupy dzielą się posterunki ruchu?",a:["Następcze i pomocnicze","Zapowiadawcze i techniczne","Nastawcze i dysponujące","Stacyjne i szlakowe"],c:0,e:"Ir-1 § 3 ust. 1: posterunki ruchu dzielą się na następcze i pomocnicze."},
 {q:"Które posterunki należą do posterunków następczych?",a:["Pomocnicze i techniczne","Przystanki osobowe i bocznice","Zapowiadawcze, bocznicowe i odstępowe","Wyłącznie nastawnie dysponujące"],c:2,e:"Ir-1 § 3 ust. 2: posterunki następcze dzielą się na zapowiadawcze, bocznicowe i odstępowe."},
 {q:"Do posterunków zapowiadawczych należą…",a:["posterunki odstępowe i bocznicowe","stacje i posterunki odgałęźne","przystanki osobowe","posterunki pomocnicze"],c:1,e:"Ir-1 § 3 ust. 4: do posterunków zapowiadawczych należą stacje i posterunki odgałęźne."},
 {q:"Jak nazywa się stacja, której układ torów umożliwia jedynie krzyżowanie i wyprzedzanie pociągów?",a:["Posterunek odgałęźny","Przystanek osobowy","Posterunek bocznicowy","Mijanka"],c:3,e:"Ir-1 § 3 ust. 5: stacja, na której układ torów umożliwia jedynie krzyżowanie i wyprzedzanie pociągów, nazywa się mijanką."},
 {q:"Którą stację nazywamy stacją węzłową?",a:["Taką, na której łączą się szlaki z trzech lub więcej kierunków","Taką, która ma co najmniej trzy perony","Taką, na której pociągi kończą bieg","Taką, przy której jest lokomotywownia"],c:0,e:"Ir-1 § 3 ust. 7: stacje, na których łączą się szlaki z trzech lub więcej kierunków, nazywamy stacjami węzłowymi."},
 {q:"Co na linii jednotorowej stanowi granicę między szlakiem a posterunkiem zapowiadawczym?",a:["Pierwszy rozjazd od strony szlaku","Tarcza ostrzegawcza semafora wjazdowego","Semafor wjazdowy tego posterunku","Wskaźnik W 5"],c:2,e:"Ir-1 § 3 ust. 9 pkt 1: na liniach jednotorowych granicę stanowi semafor wjazdowy tego posterunku."}
];
