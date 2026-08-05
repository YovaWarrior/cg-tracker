// Forma y fusión de los datos guardados. Sin dependencias de Firebase, para que
// la lógica de normalización se pueda probar y usar en cualquier contexto.
import { DATOS_INICIALES } from "./constantes";

export function ordenarPorFecha(lista) {
  return [...lista].sort((a, b) => String(a && a.fecha).localeCompare(String(b && b.fecha)));
}

/** Mezcla lo guardado con los datos base para tolerar campos faltantes */
export function normalizarDatos(guardado) {
  if (!guardado || typeof guardado !== "object") return DATOS_INICIALES;
  return {
    ...DATOS_INICIALES,
    ...guardado,
    perfil: { ...DATOS_INICIALES.perfil, ...(guardado.perfil || {}) },
    metas: { ...DATOS_INICIALES.metas, ...(guardado.metas || {}) },
    // Un array vacío es un historial vacío legítimo, no un dato ausente: solo se
    // recurre al inicial si el campo directamente no existe. Tratarlos igual
    // hacía reaparecer las mediciones semilla cada vez que borrabas la última.
    cuerpo: Array.isArray(guardado.cuerpo) ? ordenarPorFecha(guardado.cuerpo) : DATOS_INICIALES.cuerpo,
    diario: guardado.diario && typeof guardado.diario === "object" ? guardado.diario : {},
  };
}

/**
 * Une un snapshot remoto con ediciones locales que aún no se confirmaron.
 *
 * Sin marcas de tiempo por campo no existe una resolución perfecta. El criterio:
 * en conflicto gana lo local (es lo que la persona acaba de escribir) y se suma
 * lo que el otro dispositivo agregó en fechas distintas. El costo asumido es que
 * un borrado hecho en otro dispositivo puede revivir si acá había cambios sin
 * guardar; a cambio, nunca se pierde lo que se está tecleando.
 */
export function fusionarDatos(local, remoto) {
  if (!local) return remoto;
  if (!remoto) return local;
  const cuerpo = new Map();
  (remoto.cuerpo || []).forEach((m) => m && cuerpo.set(m.fecha, m));
  (local.cuerpo || []).forEach((m) => m && cuerpo.set(m.fecha, m));
  const diario = { ...(remoto.diario || {}) };
  Object.entries(local.diario || {}).forEach(([fecha, valores]) => {
    diario[fecha] = { ...(diario[fecha] || {}), ...valores };
  });
  return {
    ...remoto,
    ...local,
    perfil: { ...(remoto.perfil || {}), ...(local.perfil || {}) },
    metas: { ...(remoto.metas || {}), ...(local.metas || {}) },
    cuerpo: ordenarPorFecha([...cuerpo.values()]),
    diario,
  };
}
