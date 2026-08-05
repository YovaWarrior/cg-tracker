// Utilidades de fecha y formato numérico (locale es-GT)

const LOCALE = "es-GT";

/**
 * true solo para valores que representan un número real.
 * Rechaza null, undefined, "" y NaN — `isNaN("")` es false, así que la
 * comprobación ingenua imprimía "0" donde no había dato.
 */
export function esNumero(n) {
  if (n == null || n === "" || typeof n === "boolean") return false;
  return Number.isFinite(Number(n));
}

/** Convierte a número o a null. Nunca devuelve NaN ni "" (que se coaccionan a 0). */
export function numeroONulo(v) {
  return esNumero(v) ? Number(v) : null;
}

/** Date -> "YYYY-MM-DD" en hora local */
export function aISO(d) {
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
}

/** Fecha ISO del día de hoy, en hora local */
export function hoyISO() {
  return aISO(new Date());
}

/**
 * "YYYY-MM-DD" -> Date al mediodía local. El mediodía evita que un cambio de
 * huso o el horario de verano corran la fecha un día. Acepta también Date y
 * timestamp para poder formatear cualquier origen con las mismas funciones.
 */
export function aFecha(valor) {
  if (valor instanceof Date) return Number.isNaN(valor.getTime()) ? null : valor;
  if (typeof valor === "number") {
    const d = new Date(valor);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof valor !== "string" || !valor) return null;
  const d = new Date(valor + "T12:00:00");
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Días completos entre dos fechas (b − a), o null si alguna no es válida */
export function diasEntre(a, b) {
  const fa = aFecha(a);
  const fb = aFecha(b);
  if (!fa || !fb) return null;
  return Math.round((fb.getTime() - fa.getTime()) / 864e5);
}

export function fechaCorta(valor, opciones) {
  const d = aFecha(valor);
  if (!d) return typeof valor === "string" ? valor : "—";
  return d.toLocaleDateString(LOCALE, opciones || { day: "numeric", month: "short" });
}

/**
 * Fecha larga que incluye el año cuando no cae en el año en curso.
 * Sin el año, una proyección a 2028 se lee como si fuera este julio.
 */
export function fechaLarga(valor, referencia) {
  const d = aFecha(valor);
  if (!d) return "—";
  const hoy = referencia ? aFecha(referencia) : new Date();
  const opciones = { day: "numeric", month: "long" };
  if (!hoy || d.getFullYear() !== hoy.getFullYear()) opciones.year = "numeric";
  return d.toLocaleDateString(LOCALE, opciones);
}

/**
 * Describe un lapso con la unidad que le corresponde.
 * Existe para no llamarle "esta semana" a la distancia entre dos pesajes
 * separados por cinco meses.
 */
export function etiquetaLapso(dias) {
  if (dias == null) return "";
  if (dias <= 0) return "hoy";
  if (dias === 1) return "desde ayer";
  if (dias <= 10) return "en " + dias + " días";
  if (dias < 45) {
    const semanas = Math.round(dias / 7);
    return "en " + semanas + " semana" + (semanas === 1 ? "" : "s");
  }
  const meses = Math.round(dias / 30);
  return "en " + meses + " mes" + (meses === 1 ? "" : "es");
}

/** Un decimal, o em-dash si no hay valor */
export function fmt1(n) {
  return esNumero(n) ? Number(n).toFixed(1) : "—";
}

/** Entero con separador de miles, o em-dash si no hay valor */
export function fmtEntero(n) {
  return esNumero(n) ? Math.round(Number(n)).toLocaleString(LOCALE) : "—";
}
