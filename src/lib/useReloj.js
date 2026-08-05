import { useEffect, useState } from "react";
import { hoyISO } from "./fechas";

/**
 * Fecha y hora actuales, revisadas periódicamente.
 *
 * Calcular `hoyISO()` una sola vez en el cuerpo del componente lo deja congelado
 * mientras nada dispare un render: con la app abierta a las 23:50, todo lo que
 * registres a las 00:10 se escribe en el día anterior. El saludo y los tips por
 * hora tenían el mismo problema.
 *
 * Devuelve el mismo objeto cuando nada cambió, así que no provoca renders extra.
 */
export function useReloj(intervaloMs = 30000) {
  const [reloj, setReloj] = useState(() => ({ hoy: hoyISO(), hora: new Date().getHours() }));

  useEffect(() => {
    const revisar = () => {
      const hoy = hoyISO();
      const hora = new Date().getHours();
      setReloj((actual) => (actual.hoy === hoy && actual.hora === hora ? actual : { hoy, hora }));
    };
    const id = setInterval(revisar, intervaloMs);
    // Al volver del segundo plano el intervalo pudo no correr: revisamos de una
    document.addEventListener("visibilitychange", revisar);
    window.addEventListener("focus", revisar);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", revisar);
      window.removeEventListener("focus", revisar);
    };
  }, [intervaloMs]);

  return reloj;
}

/** Estado de conexión, para distinguir "guardado local" de "sincronizado" */
export function useEnLinea() {
  const [enLinea, setEnLinea] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine !== false,
  );
  useEffect(() => {
    const arriba = () => setEnLinea(true);
    const abajo = () => setEnLinea(false);
    window.addEventListener("online", arriba);
    window.addEventListener("offline", abajo);
    return () => {
      window.removeEventListener("online", arriba);
      window.removeEventListener("offline", abajo);
    };
  }, []);
  return enLinea;
}
