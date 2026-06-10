// Adaptador de persistencia del tracker.
// Hoy guarda en localStorage; el siguiente paso es cambiar esta implementación
// por Firebase Firestore sin tocar el resto de la app.
import { STORAGE_KEY, DATOS_INICIALES } from "./constantes";

export async function cargarDatos() {
  try {
    const crudo = localStorage.getItem(STORAGE_KEY);
    return crudo ? JSON.parse(crudo) : null;
  } catch {
    return null;
  }
}

export async function guardarDatos(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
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
