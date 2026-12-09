/* © 2026 Maciej Kajzer. Wszelkie prawa zastrzeżone. */
// Warstwa bazy dla gry na żywo (Firebase Realtime Database, SDK „compat” ładowany na stronie).
// Strony korzystają tylko z window.RT – dzięki temu da się je testować bez Firebase.
(function () {
  let app = null, db = null, auth = null, offset = 0;
  const whenUser = () => new Promise(res => { const un = auth.onAuthStateChanged(u => { un(); res(u); }); });
  const RT = {
    uid: null,
    TS: null,
    init() {
      if (app) return;
      if (!window.firebase || !window.FIREBASE_CONFIG || !window.FIREBASE_CONFIG.apiKey) throw new Error('Brak konfiguracji Firebase (quizy-config.js).');
      app = firebase.initializeApp(window.FIREBASE_CONFIG);
      db = firebase.database(); auth = firebase.auth();
      RT.TS = firebase.database.ServerValue.TIMESTAMP;
      db.ref('.info/serverTimeOffset').on('value', s => { offset = s.val() || 0; });
    },
    async signInAnon() {
      RT.init();
      const u = await whenUser();
      if (u && u.isAnonymous) { RT.uid = u.uid; return u.uid; }
      const c = await auth.signInAnonymously();
      RT.uid = c.user.uid; return RT.uid;
    },
    async teacherSession() {
      RT.init();
      const u = await whenUser();
      if (u && !u.isAnonymous) { RT.uid = u.uid; return true; }
      return false;
    },
    async signInTeacher(pw) {
      RT.init();
      await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);   // wylogowanie po zamknięciu karty
      try {
        const c = await auth.signInWithEmailAndPassword(window.QUIZ_TEACHER_EMAIL, pw);
        RT.uid = c.user.uid; return RT.uid;
      } catch (e) {
        throw new Error(e && e.code === 'auth/too-many-requests' ? 'Za dużo prób logowania — odczekaj chwilę.' : 'Złe hasło prowadzącego.');
      }
    },
    signOut: () => auth.signOut(),
    now: () => Date.now() + offset,
    on(path, cb) { const r = db.ref(path), h = s => cb(s.val()); r.on('value', h); return () => r.off('value', h); },
    get: async path => (await db.ref(path).get()).val(),
    set: (path, v) => db.ref(path).set(v),
    update: (path, o) => db.ref(path).update(o),
    remove: path => db.ref(path).remove(),
    disconnectRemove: path => db.ref(path).onDisconnect().remove(),
    async oldGames(before) {
      const s = await db.ref('games').orderByChild('meta/created').endAt(before).limitToFirst(50).get();
      return Object.keys(s.val() || {});
    }
  };
  window.RT = RT;
})();
