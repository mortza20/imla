// Google sign-in and sync through Firebase, for the copy that runs on its own site.
// Offers the same small interface the Claude artifact database has, so app.js treats both alike.
window.Cloud = (() => {
  const V = '13.5.1', url = n => `https://www.gstatic.com/firebasejs/${V}/firebase-${n}.js`;
  let A, F, auth, db;
  async function start(onUser) {
    const cfg = window.FIREBASE;
    const [app, a, f] = await Promise.all(['app', 'auth', 'firestore'].map(n => import(url(n))));
    A = a; F = f;
    const x = app.initializeApp(cfg);
    auth = A.getAuth(x); db = F.getFirestore(x);
    if (cfg.emulator) { A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8080); }
    A.onAuthStateChanged(auth, onUser);
  }
  const coll = uid => {
    const c = F.collection(db, 'users', uid, 'imla');
    return {
      doc(id) {
        const ref = F.doc(c, id);
        // Progress is merged inside a transaction, so two computers saving together both keep their work
        const put = data => id.startsWith('txt-') ? F.setDoc(ref, { j: JSON.stringify(data) }) : F.runTransaction(db, async t => {
          const old = await t.get(ref);
          const next = Engine.merge({ [id]: old.exists() ? JSON.parse(old.data().j) : {} }, { [id]: data })[id];
          t.set(ref, { j: JSON.stringify(next) });
        });
        return { set: put, update: put, delete: () => F.deleteDoc(ref) };
      },
      onSnapshot: (next, fail) => F.onSnapshot(c, { includeMetadataChanges: true }, q => next({ metadata: q.metadata, docs: q.docs.map(d => ({ id: d.id, data: () => JSON.parse(d.data().j) })) }), fail),
    };
  };
  return { start, coll, signIn: () => A.signInWithPopup(auth, new A.GoogleAuthProvider()), signOut: () => A.signOut(auth), get auth() { return auth; }, get sdk() { return A; } };
})();
