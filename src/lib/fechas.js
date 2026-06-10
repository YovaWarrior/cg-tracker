// Utilidades de fecha y formato numérico (locale es-GT)

export function hoyISO() {
  const d = new Date();
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
}

export function fechaCorta(iso, opciones) {
  try {
    return new Date(iso + "T12:00:00").toLocaleDateString(
      "es-GT",
      opciones || { day: "numeric", month: "short" },
    );
  } catch {
    return iso;
  }
}

/** Un decimal, o em-dash si no hay valor */
export function fmt1(n) {
  return n == null || isNaN(n) ? "—" : Number(n).toFixed(1);
}

/** Entero con separador de miles, o em-dash si no hay valor */
export function fmtEntero(n) {
  return n == null || isNaN(n) ? "—" : Math.round(n).toLocaleString("es-GT");
}
