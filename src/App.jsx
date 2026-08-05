import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LogOut } from "lucide-react";
import { C, DATOS_INICIALES } from "./lib/constantes";
import { numeroONulo } from "./lib/fechas";
import {
  calcularRitmo,
  generarTips,
  pesajesValidos,
  rachaRegistro,
  tendenciaPeso,
} from "./lib/calculos";
import { alCambiarUsuario, cerrarSesion } from "./lib/firebase";
import {
  actualizarCache,
  cargarDatosLocales,
  fusionarDatos,
  guardarDatos,
  normalizarDatos,
  suscribirDatos,
} from "./lib/storage";
import { useEnLinea, useReloj } from "./lib/useReloj";
import Fondo from "./components/Fondo";
import Login from "./components/Login";
import NavInferior from "./components/NavInferior";
import { Chip } from "./components/ui";
import Hoy from "./tabs/Hoy";
import Registro from "./tabs/Registro";
import Progreso from "./tabs/Progreso";
import Plan from "./tabs/Plan";

const REINTENTO_MS = 15000;

export default function App() {
  const [usuario, setUsuario] = useState(undefined); // undefined = resolviendo sesión
  const [data, setData] = useState(DATOS_INICIALES);
  const [cargando, setCargando] = useState(true);
  const [estadoGuardado, setEstadoGuardado] = useState("ok");
  const [tab, setTab] = useState("hoy");
  const [reintento, setReintento] = useState(0);
  // JSON de la última versión confirmada por el servidor, para no re-guardar ecos remotos
  const ultimoSincronizado = useRef(null);
  // Hay ediciones locales que el servidor todavía no confirmó
  const sinConfirmar = useRef(false);
  const { hoy, hora } = useReloj();
  const enLinea = useEnLinea();

  useEffect(() => alCambiarUsuario(setUsuario), []);

  // Suscripción en tiempo real al documento del usuario
  useEffect(() => {
    if (!usuario) return;
    // `cargando` ya arranca en true y el cleanup lo restaura al cambiar de
    // cuenta, así que no hace falta volver a marcarlo acá.
    let migrando = false;
    const unsub = suscribirDatos(
      usuario.uid,
      (remotos) => {
        if (remotos) {
          if (sinConfirmar.current) {
            // Llegó un cambio de otro dispositivo mientras hay ediciones sin
            // guardar: se fusionan en vez de pisar lo que se está escribiendo.
            setData((local) => fusionarDatos(local, remotos));
          } else {
            const json = JSON.stringify(remotos);
            if (json !== ultimoSincronizado.current) {
              ultimoSincronizado.current = json;
              setData(remotos);
            }
          }
          setCargando(false);
        } else if (!migrando) {
          // Primera vez con esta cuenta: migra lo que haya en localStorage
          migrando = true;
          const iniciales = normalizarDatos(cargarDatosLocales());
          setData(iniciales);
          sinConfirmar.current = true;
          setCargando(false);
        }
      },
      () => setEstadoGuardado("error"),
    );
    return () => {
      unsub();
      setData(DATOS_INICIALES);
      setCargando(true);
      setEstadoGuardado("ok");
      ultimoSincronizado.current = null;
      sinConfirmar.current = false;
    };
  }, [usuario]);

  // Autoguardado con debounce. El estado solo pasa a "ok" cuando el servidor
  // confirmó: marcarlo antes dejaba datos perdidos mostrando un ✓ verde.
  useEffect(() => {
    if (cargando || !usuario) return;
    const json = JSON.stringify(data);
    if (json === ultimoSincronizado.current) return;
    sinConfirmar.current = true;
    setEstadoGuardado("guardando");
    let cancelado = false;
    const timer = setTimeout(async () => {
      try {
        await guardarDatos(usuario.uid, data);
        if (cancelado) return;
        ultimoSincronizado.current = json;
        sinConfirmar.current = false;
        setEstadoGuardado("ok");
      } catch (e) {
        if (cancelado) return;
        // No se toca ultimoSincronizado: el cambio sigue pendiente y se reintenta
        console.error("No se pudo guardar:", e);
        setEstadoGuardado("error");
      }
    }, 700);
    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [data, cargando, usuario, reintento]);

  // Reintento periódico mientras quede algo sin confirmar
  useEffect(() => {
    if (estadoGuardado !== "error" || !usuario) return;
    const id = setInterval(() => setReintento((n) => n + 1), REINTENTO_MS);
    return () => clearInterval(id);
  }, [estadoGuardado, usuario]);

  // El coach lee una copia síncrona; sin esto muestra el estado previo al debounce
  useEffect(() => {
    if (!cargando) actualizarCache(data);
  }, [data, cargando]);

  // Los campos vacíos se guardan como null: "" se coacciona a 0 y rompe
  // comparaciones y divisiones aguas abajo (peso > "" es true).
  const setMeta = useCallback(
    (campo, valor) =>
      setData((d) => ({ ...d, metas: { ...d.metas, [campo]: numeroONulo(valor) } })),
    [],
  );

  const setPerfil = useCallback(
    (campo, valor) =>
      setData((d) => ({
        ...d,
        perfil: { ...d.perfil, [campo]: campo === "nombre" ? valor : numeroONulo(valor) },
      })),
    [],
  );

  const setDiario = useCallback(
    (fecha, campo, valor) =>
      setData((d) => ({
        ...d,
        diario: { ...d.diario, [fecha]: { ...(d.diario[fecha] || {}), [campo]: valor } },
      })),
    [],
  );

  const guardarMedicion = useCallback(
    (medicion) =>
      setData((d) => {
        const cuerpo = [...d.cuerpo.filter((m) => m.fecha !== medicion.fecha), medicion].sort((a, b) =>
          String(a.fecha).localeCompare(String(b.fecha)),
        );
        return { ...d, cuerpo };
      }),
    [],
  );

  const borrarMedicion = useCallback(
    (fecha) => setData((d) => ({ ...d, cuerpo: d.cuerpo.filter((m) => m.fecha !== fecha) })),
    [],
  );

  const cuerpoOrdenado = useMemo(() => pesajesValidos(data.cuerpo), [data.cuerpo]);
  const ult = cuerpoOrdenado[cuerpoOrdenado.length - 1] || null;
  const prev = cuerpoOrdenado.length > 1 ? cuerpoOrdenado[cuerpoOrdenado.length - 2] : null;
  const ritmo = useMemo(
    () => calcularRitmo(cuerpoOrdenado, data.metas.fase1),
    [cuerpoOrdenado, data.metas.fase1],
  );
  const tendencia = useMemo(() => tendenciaPeso(cuerpoOrdenado), [cuerpoOrdenado]);
  const racha = useMemo(() => rachaRegistro(data.diario, hoy), [data.diario, hoy]);
  const ritmoSem = ritmo ? ritmo.ritmoSem : null;
  const tips = useMemo(
    () => generarTips(data, ult, prev, ritmoSem, hoy, hora),
    [data, ult, prev, ritmoSem, hoy, hora],
  );
  const nombre =
    data.perfil.nombre ||
    ((usuario && usuario.displayName) || "").split(" ")[0] ||
    "crack";

  if (usuario === null) return <Login />;

  if (usuario === undefined || cargando) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: C.bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: "50%",
            border: "3px solid rgba(255,255,255,0.12)",
            borderTopColor: C.rosa,
            animation: "giro .9s linear infinite",
          }}
        />
      </div>
    );
  }

  const guardadoLocal = estadoGuardado === "guardando" && !enLinea;
  const chip = guardadoLocal
    ? { color: C.ambar, texto: "Guardado local" }
    : estadoGuardado === "error"
      ? { color: C.ambar, texto: "Sin guardar · reintentando" }
      : estadoGuardado === "guardando"
        ? { color: C.indigo, texto: "Guardando…" }
        : { color: C.verde, texto: "Sincronizado ✓" };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.bg,
        color: C.txt,
        colorScheme: "dark",
        fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
      }}
    >
      <Fondo />
      <main
        style={{ position: "relative", zIndex: 1, maxWidth: "34rem", margin: "0 auto", padding: "22px 16px 130px" }}
      >
        <div
          style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: `linear-gradient(135deg, ${C.indigo}, ${C.rosa})`,
                fontWeight: 900,
                fontSize: 13,
                fontFamily: "'Archivo', system-ui, sans-serif",
                color: "#0a0a0a",
              }}
            >
              CG
            </span>
            <span
              style={{ fontSize: 13, fontWeight: 700, letterSpacing: 2.5, textTransform: "uppercase", color: C.sub }}
            >
              Tracker
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Chip color={chip.color}>{chip.texto}</Chip>
            {usuario.photoURL && (
              <img
                src={usuario.photoURL}
                alt=""
                referrerPolicy="no-referrer"
                style={{ width: 26, height: 26, borderRadius: "50%", border: "1px solid " + C.borde }}
              />
            )}
            <button
              onClick={() => cerrarSesion()}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              style={{
                background: "none",
                border: "none",
                color: C.tenue,
                padding: 4,
                display: "flex",
                alignItems: "center",
              }}
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
        {tab === "hoy" && (
          <Hoy
            data={data}
            ult={ult}
            prev={prev}
            ritmo={ritmo}
            tendencia={tendencia}
            hoy={hoy}
            hora={hora}
            nombre={nombre}
            racha={racha}
            tips={tips}
          />
        )}
        {tab === "registro" && (
          <Registro data={data} setDiario={setDiario} guardarMedicion={guardarMedicion} hoy={hoy} />
        )}
        {tab === "progreso" && (
          <Progreso
            data={data}
            cuerpo={cuerpoOrdenado}
            ult={ult}
            ritmo={ritmo}
            hoy={hoy}
            racha={racha}
            borrarMedicion={borrarMedicion}
          />
        )}
        {tab === "plan" && (
          <Plan data={data} setMeta={setMeta} setPerfil={setPerfil} cuerpo={cuerpoOrdenado} ult={ult} />
        )}
      </main>
      <NavInferior tab={tab} setTab={setTab} />
    </div>
  );
}
