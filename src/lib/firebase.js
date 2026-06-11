// Inicialización de Firebase: Auth (Google) + Firestore con caché offline.
// La config es pública por diseño; la seguridad la dan las reglas de Firestore.
import { initializeApp } from "firebase/app";
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyADMubZKt8fn8bBd0oCFIcT4J6iyHulCkc",
  authDomain: "cg-tracker-54941.firebaseapp.com",
  projectId: "cg-tracker-54941",
  storageBucket: "cg-tracker-54941.firebasestorage.app",
  messagingSenderId: "921714024274",
  appId: "1:921714024274:web:e63d0edbbc70c6be96648b",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

// Caché persistente: la app funciona offline y sincroniza al volver la conexión
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

const proveedorGoogle = new GoogleAuthProvider();

export function loginConGoogle() {
  return signInWithPopup(auth, proveedorGoogle);
}

export function cerrarSesion() {
  return signOut(auth);
}

/** Suscribe al estado de sesión; devuelve la función para desuscribir */
export function alCambiarUsuario(cb) {
  return onAuthStateChanged(auth, cb);
}
