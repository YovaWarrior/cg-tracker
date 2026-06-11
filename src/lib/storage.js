// Adaptador de persistencia: Firestore (doc usuarios/{uid}) con sync en tiempo real.
// Mantiene una copia en memoria para lectores síncronos (el coach) y conserva
// la lectura de localStorage solo para migrar datos de la versión anterior.
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import { DATOS_INICIALES, STORAGE_KEY } from "./constantes";

let cacheDatos = null;

/** Última versión conocida de los datos (para el coach); puede ser null */
export function datosEnCache() {
  return cacheDatos;
}

/** Datos de la versión localStorage (migración y fallback sin sesión) */
export function cargarDatosLocales() {
  try {
    const crudo = localStorage.getItem(STORAGE_KEY);
    return crudo ? JSON.parse(crudo) : null;
  } catch {
    return null;
  }
}

/** Mezcla lo guardado con los datos base para tolerar campos faltantes */
export function normalizarDatos(guardado) {
  if (!guardado) return DATOS_INICIALES;
  return {
    ...DATOS_INICIALES,
    ...guardado,
    perfil: { ...DATOS_INICIALES.perfil, ...(guardado.perfil || {}) },
    metas: { ...DATOS_INICIALES.metas, ...(guardado.metas || {}) },
    cuerpo:
      Array.isArray(guardado.cuerpo) && guardado.cuerpo.length
        ? guardado.cuerpo
        : DATOS_INICIALES.cuerpo,
    diario: guardado.diario || {},
  };
}

/**
 * Escucha el documento del usuario en tiempo real.
 * Llama cb(datosNormalizados | null). Ignora los ecos de escrituras locales.
 * Devuelve la función para desuscribir.
 */
export function suscribirDatos(uid, cb, onError) {
  return onSnapshot(
    doc(db, "usuarios", uid),
    (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      const crudos = snap.exists() ? (snap.data().datos ?? null) : null;
      const datos = crudos ? normalizarDatos(crudos) : null;
      if (datos) cacheDatos = datos;
      cb(datos);
    },
    (err) => {
      console.error("Firestore:", err);
      if (onError) onError(err);
    },
  );
}

export async function guardarDatos(uid, datos) {
  cacheDatos = datos;
  await setDoc(doc(db, "usuarios", uid), { datos, actualizado: serverTimestamp() });
}
