// Wspólna konfiguracja wszystkich quizów w tym repozytorium.
// Adres aplikacji internetowej Apps Script z arkusza „Quizy” (kończy się na /exec):
window.QUIZ_API = "https://script.google.com/macros/s/AKfycbziHgmqXaI9WCrGYYUY9pBr6fCOTup0ill7312qEH0NkrMRggc13UlJe70_on-HFcu9oA/exec";

// Gra na żywo (rundy wspólne) – Firebase. Te dane są publiczne z założenia; ochronę zapewniają reguły bazy (firebase-rules.json).
window.FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "quizy-technikum.firebaseapp.com",
  databaseURL: "https://quizy-technikum-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "quizy-technikum",
  appId: ""
};
// Login konta prowadzącego w Firebase Authentication (hasło = HASLO ze skryptu arkusza).
window.QUIZ_TEACHER_EMAIL = "prowadzacy@quizy-technikum.pl";
