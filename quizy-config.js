/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone. */
// Wspólna konfiguracja wszystkich quizów w tym repozytorium.
// Adres aplikacji internetowej Apps Script z arkusza „Quizy” (kończy się na /exec):
window.QUIZ_API = "https://script.google.com/macros/s/AKfycbziHgmqXaI9WCrGYYUY9pBr6fCOTup0ill7312qEH0NkrMRggc13UlJe70_on-HFcu9oA/exec";

// Gra na żywo (rundy wspólne) – Firebase. Te dane są publiczne z założenia; ochronę zapewniają reguły bazy (firebase-rules.json).
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyDMal6xmYaND9pqo6WsFO2mRaxQVOf4nL0",
  authDomain: "quizy-technikum.firebaseapp.com",
  databaseURL: "https://quizy-technikum-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "quizy-technikum",
  storageBucket: "quizy-technikum.firebasestorage.app",
  messagingSenderId: "877315192353",
  appId: "1:877315192353:web:f71eaec2dd5ed0fe305560"
};
// Login konta prowadzącego w Firebase Authentication (hasło = HASLO ze skryptu arkusza).
window.QUIZ_TEACHER_EMAIL = "prowadzacy@quizy-technikum.pl";
