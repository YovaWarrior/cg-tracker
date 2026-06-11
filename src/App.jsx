import { useEffect, useMemo, useRef, useState } from "react";
import { LogOut } from "lucide-react";
import { C, DATOS_INICIALES } from "./lib/constantes";
import { hoyISO } from "./lib/fechas";
import { calcularRitmo, generarTips } from "./lib/calculos";
import { alCambiarUsuario, cerrarSesion } from "./lib/firebase";
import { cargarDatosLocales, guardarDatos, normalizarDatos, suscribirDatos } from "./lib/storage";
import Fondo from "./components/Fondo";
import Login from "./components/Login";
import NavInferior from "./components/NavInferior";
import { Chip } from "./components/ui";
import Hoy from "./tabs/Hoy";
import Registro from "./tabs/Registro";
import Progreso from "./tabs/Progreso";
import Plan from "./tabs/Plan";

export default function App() {
  const [usuario, setUsuario] = useState(undefined); // undefined = resolviendo sesión
  const [data, setData] = useState(DATOS_INICIALES);
  const [cargando, setCargando] = useState(true);
  const [estadoGuardado, setEstadoGuardado] = useState("ok");
  const [tab, setTab] = useState("hoy");
  // JSON de la última versión confirmada en Firestore, para no re-guardar ecos remotos
  const ultimoSincronizado = useRef(null);
  const hoy = hoyISO();

  useEffect(() => alCambiarUsuario(setUsuario), []);

  // Suscripción en tiempo real al documento del usuario
  useEffect(() => {
    if (!usuario) return;
    setCargando(true);
    let migrando = false;
    const unsub = suscribirDatos(
      usuario.uid,
      (remotos) => {
        if (remotos) {
          const json = JSON.stringify(remotos);
          if (json !== ultimoSincronizado.current) {
            ultimoSincronizado.current = json;
            setData(remotos);
          }
          setCargando(false);
        } else if (!migrando) {
          // Primera vez con esta cuenta: migra lo que haya en localStorage
          migrando = true;
          const iniciales = normalizarDatos(cargarDatosLocales());
          ultimoSincronizado.current = JSON.stringify(iniciales);
          setData(iniciales);
          guardarDatos(usuario.uid, iniciales).catch(() => setEstadoGuardado("error"));
          setCargando(false);
        }
      },
      () => setEstadoGuardado("error"),
    );
    return () => {
      unsub();
      setData(DATOS_INICIALES);
      setCargando(true);
      ultimoSincronizado.current = null;
    };
  }, [usuario]);

  // Autoguardado con debounce. No espera el ack del servidor: la escritura queda
  // en la caché local de Firestore y sincroniza sola al volver la conexión.
  useEffect(() => {
    if (cargando || !usuario) return;
    const json = JSON.stringify(data);
    if (json === ultimoSincronizado.current) return;
    setEstadoGuardado("guardando");
    const timer = setTimeout(() => {
      guardarDatos(usuario.uid, data).catch(() => setEstadoGuardado("error"));
      ultimoSincronizado.current = json;
      setEstadoGuardado("ok");
    }, 700);
    return () => clearTimeout(timer);
  }, [data, cargando, usuario]);

  const setMeta = (campo, valor) =>
    setData((d) => ({ ...d, metas: { ...d.metas, [campo]: valor === "" ? "" : Number(valor) } }));

  const setDiario = (fecha, campo, valor) =>
    setData((d) => ({
      ...d,
      diario: { ...d.diario, [fecha]: { ...(d.diario[fecha] || {}), [campo]: valor } },
    }));

  const guardarMedicion = (medicion) =>
    setData((d) => {
      const cuerpo = [...d.cuerpo.filter((m) => m.fecha !== medicion.fecha), medicion].sort((a, b) =>
        a.fecha.localeCompare(b.fecha),
      );
      return { ...d, cuerpo };
    });

  const borrarMedicion = (fecha) =>
    setData((d) => ({ ...d, cuerpo: d.cuerpo.filter((m) => m.fecha !== fecha) }));

  const cuerpoOrdenado = useMemo(
    () => [...data.cuerpo].sort((a, b) => a.fecha.localeCompare(b.fecha)),
    [data.cuerpo],
  );
  const ult = cuerpoOrdenado[cuerpoOrdenado.length - 1] || null;
  const prev = cuerpoOrdenado.length > 1 ? cuerpoOrdenado[cuerpoOrdenado.length - 2] : null;
  const ritmo = useMemo(
    () => calcularRitmo(cuerpoOrdenado, data.metas.fase1),
    [cuerpoOrdenado, data.metas.fase1],
  );
  const ritmoSem = ritmo ? ritmo.ritmoSem : null;
  const tips = useMemo(
    () => generarTips(data, ult, prev, ritmoSem, hoy),
    [data, ult, prev, ritmoSem, hoy],
  );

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
            <Chip
              color={estadoGuardado === "error" ? C.ambar : estadoGuardado === "guardando" ? C.indigo : C.verde}
            >
              {estadoGuardado === "error"
                ? "Sin guardar"
                : estadoGuardado === "guardando"
                  ? "Guardando…"
                  : "Sincronizado ✓"}
            </Chip>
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
        {tab === "hoy" && <Hoy data={data} ult={ult} prev={prev} ritmo={ritmo} hoy={hoy} tips={tips} />}
        {tab === "registro" && (
          <Registro data={data} setDiario={setDiario} guardarMedicion={guardarMedicion} hoy={hoy} />
        )}
        {tab === "progreso" && (
          <Progreso data={data} ult={ult} ritmo={ritmo} borrarMedicion={borrarMedicion} />
        )}
        {tab === "plan" && <Plan data={data} setMeta={setMeta} ult={ult} />}
      </main>
      <NavInferior tab={tab} setTab={setTab} />
    </div>
  );
}
