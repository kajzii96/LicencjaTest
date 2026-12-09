/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone. */
// QUIZ_ID = nazwa karty w arkuszu „Quizy” (unikalna dla każdego quizu, max 50 znaków)
window.QUIZ_ID="Sygnały – semafory świetlne";
window.QUIZ_TITLE="Sygnały na semaforach świetlnych";
// Gra na żywo: domyślne czasy w sekundach (prowadzący może je zmienić przy zakładaniu gry)
window.QUIZ_LIVE={czytanie:5, odpowiedz:10};
// Źródło: Ie-1 (obowiązuje od 17.01.2026). Nazwy sygnałów i rysunki jak w zatwierdzonej bazie testu na licencję
// (test-licencja/pytania_sygnaly_wskazniki.py, gen_sygnaly.py). img – rysunek pokazywany przy pytaniu.
(function(){
const N={
 "S 1":"„Stój”",
 "S 2":"„Jazda z największą dozwoloną prędkością”",
 "S 3":"„Jazda z największą dozwoloną prędkością – w przodzie są dwa odstępy blokowe wolne – albo przy następnym semaforze z prędkością nie większą niż 100 km/h”",
 "S 4":"„Następny semafor wskazuje sygnał zezwalający na jazdę z prędkością zmniejszoną do 40 lub 60 km/h”",
 "S 5":"„Następny semafor nadaje sygnał Stój”",
 "S 6":"„Jazda z prędkością nieprzekraczającą 100 km/h, a potem z największą dozwoloną prędkością”",
 "S 10":"„Jazda z prędkością nieprzekraczającą 40 km/h, a potem z największą dozwoloną prędkością”",
 "S 10a":"„Jazda z prędkością nieprzekraczającą 60 km/h, a potem z największą dozwoloną prędkością”",
 "S 12":"„Jazda z prędkością nieprzekraczającą 40 km/h, a przy następnym semaforze – z prędkością nie przekraczającą 40 lub 60 km/h”",
 "S 13":"„Jazda z prędkością nieprzekraczającą 40 km/h, a przy następnym semaforze – Stój”",
 "S 13a":"„Jazda z prędkością nieprzekraczającą 60 km/h, a przy następnym semaforze – Stój”"
};
const s=k=>k+" "+N[k];
const T="Jaki sygnał nadaje semafor?";
// [kod na rysunku, 4 odpowiedzi (kody), indeks poprawnej, wyjaśnienie]
const D=[
 ["S 1",["S 5","S 1","S 13","S 2"],1,"S 1 „Stój” – czerwone światło ciągłe."],
 ["S 2",["S 2","S 3","S 10","S 5"],0,"S 2 – zielone światło ciągłe: jazda z największą dozwoloną prędkością."],
 ["S 5",["S 4","S 13","S 5","S 1"],2,"S 5 – pomarańczowe światło ciągłe (druga komora od góry): następny semafor nadaje sygnał „Stój”."],
 ["S 4",["S 5","S 3","S 12","S 4"],3,"S 4 – pomarańczowe światło migające: następny semafor zezwala na jazdę z prędkością zmniejszoną do 40 lub 60 km/h."],
 ["S 3",["S 3","S 2","S 4","S 6"],0,"S 3 – zielone światło migające: jazda z największą dozwoloną prędkością, a przy następnym semaforze nie więcej niż 100 km/h (albo dwa odstępy blokowe wolne)."],
 ["S 10",["S 10a","S 10","S 6","S 13"],1,"S 10 – zielone ciągłe i pomarańczowe ciągłe w dolnej komorze: do 40 km/h, potem z największą dozwoloną prędkością."],
 ["S 6",["S 10","S 10a","S 2","S 6"],3,"S 6 – jak S 10, ale z zielonym pasem świetlnym (100 km/h): do 100 km/h, potem z największą dozwoloną prędkością."],
 ["S 10a",["S 10a","S 6","S 10","S 13a"],0,"S 10a – jak S 10, ale z pomarańczowym pasem świetlnym (60 km/h): do 60 km/h, potem z największą dozwoloną prędkością."],
 ["S 13",["S 5","S 13a","S 13","S 10"],2,"S 13 – dwa pomarańczowe światła ciągłe: do 40 km/h, a przy następnym semaforze „Stój”."]
];
const Q=D.map(([k,ans,c,e])=>({q:T,img:"img/"+k.replace(" ","")+".svg",a:ans.map(s),c,e}));
Q.push({q:T,img:"img/Sz.svg",a:[
 "S 1 „Stój” – białe światło informuje, że semafor jest uszkodzony",
 "Sygnał zastępczy Sz „Jazda z największą dozwoloną prędkością bez rozkazu pisemnego”",
 "Sygnał Ms 2 „Jazda manewrowa dozwolona” podany na semaforze wskazującym „Stój”",
 "Sygnał zastępczy Sz „Można przejechać obok semafora wskazującego sygnał Stój bez rozkazu pisemnego”"],c:3,
 e:"Sz – białe światło migające przy czerwonym: można przejechać obok semafora wskazującego „Stój” bez rozkazu pisemnego (z prędkością nie większą niż 40 km/h)."});
window.QUIZ_Q=Q;
})();
