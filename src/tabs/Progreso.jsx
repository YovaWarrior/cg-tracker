// Pestaña "Progreso": resumen del corte, gráficas e historial de mediciones
import { Activity, ClipboardList, Flame, Trash2, TrendingDown, Weight } from "lucide-react";
import { C } from "../lib/constantes";
import { esNumero, fechaCorta, fechaLarga, fmt1, numeroONulo } from "../lib/fechas";
import { CardHeader, Chip, TituloGradiente } from "../components/ui";
import { GraficaGrasa, GraficaPeso } from "../components/Graficas";
import HistorialHabitos from "../components/HistorialHabitos";

export default function Progreso({ data, cuerpo, ult, ritmo, hoy, racha, borrarMedicion }) {
  const metas = data.metas;
  // `cuerpo` llega ya filtrado y ordenado desde App; usar data.cuerpo crudo
  // dejaba el "primer pesaje" y las gráficas a merced del orden de guardado.
  const primero = cuerpo[0];
  const pesoFinal = numeroONulo(metas.pesoFinal);
  const perdido = primero && ult ? primero.peso - ult.peso : null;
  const totalAObjetivo = primero && pesoFinal != null ? primero.peso - pesoFinal : null;
  // Sin recorrido que medir (ya estabas en la meta al empezar) el porcentaje no
  // existe: dividir igual producía "NaN% del camino" y width:"NaN%".
  const pctCamino =
    perdido != null && totalAObjetivo != null && totalAObjetivo > 0
      ? Math.max(0, Math.min(100, (perdido / totalAObjetivo) * 100))
      : null;
  const faltaMeta = ult && pesoFinal != null ? Math.max(0, ult.peso - pesoFinal) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="fade-up">
        <TituloGradiente size={28}>Tu progreso</TituloGradiente>
      </div>

      <div className="glass fade-up" style={{ padding: 20, animationDelay: ".05s" }}>
        <CardHeader Icon={TrendingDown} color={C.verde}>
          Resumen del corte
        </CardHeader>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 11, color: C.tenue, textTransform: "uppercase", letterSpacing: 0.6 }}>
              Ritmo actual
            </div>
            <div
              style={{
                fontSize: 21,
                fontWeight: 800,
                fontFamily: "'Archivo', system-ui, sans-serif",
                color: ritmo && ritmo.ritmoSem < 0 ? C.verde : C.txt,
              }}
            >
              {ritmo ? (ritmo.ritmoSem <= 0 ? "−" : "+") + fmt1(Math.abs(ritmo.ritmoSem)) : "—"}{" "}
              <span style={{ fontSize: 12, color: C.sub, fontWeight: 600 }}>kg/sem</span>
            </div>
            {ritmo && (
              <div style={{ fontSize: 10.5, color: C.tenue, marginTop: 2 }}>
                sobre tus últimos {ritmo.pesajes} pesajes
              </div>
            )}
          </div>
          <div>
            <div style={{ fontSize: 11, color: C.tenue, textTransform: "uppercase", letterSpacing: 0.6 }}>
              Perdido total
            </div>
            <div
              style={{ fontSize: 21, fontWeight: 800, fontFamily: "'Archivo', system-ui, sans-serif", color: C.txt }}
            >
              {fmt1(perdido)} <span style={{ fontSize: 12, color: C.sub, fontWeight: 600 }}>kg</span>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: C.tenue, textTransform: "uppercase", letterSpacing: 0.6 }}>
              Fase 1 ({fmt1(metas.fase1)} kg)
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.verde, marginTop: 3 }}>
              {/* La fecha incluye el año cuando no cae en el año en curso */}
              {ritmo && ritmo.fecha ? (
                "≈ " + fechaLarga(ritmo.fecha)
              ) : ritmo && ritmo.lejos ? (
                <span style={{ color: C.ambar }}>A más de un año</span>
              ) : (
                <span style={{ color: C.sub }}>Registrá más pesajes</span>
              )}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: C.tenue, textTransform: "uppercase", letterSpacing: 0.6 }}>
              Falta a meta final
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.txt, marginTop: 3 }}>
              {faltaMeta != null ? fmt1(faltaMeta) + " kg" : "—"}
            </div>
          </div>
        </div>
        {pctCamino != null && (
          <>
            <div style={{ height: 9, borderRadius: 99, background: "rgba(255,255,255,0.07)", overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: pctCamino + "%",
                  borderRadius: 99,
                  background: `linear-gradient(to right, ${C.indigo}, ${C.rosa})`,
                  transition: "width .8s ease",
                }}
              />
            </div>
            <div
              style={{ display: "flex", justifyContent: "space-between", marginTop: 7, fontSize: 11.5, color: C.tenue }}
            >
              <span>{fmt1(primero.peso)} kg</span>
              <span style={{ color: C.sub, fontWeight: 700 }}>{Math.round(pctCamino)}% del camino</span>
              <span>{fmt1(pesoFinal)} kg</span>
            </div>
          </>
        )}
      </div>

      {cuerpo.length >= 2 && (
        <div className="glass fade-up" style={{ padding: 20, animationDelay: ".1s" }}>
          <CardHeader Icon={Weight} color={C.rosa}>
            Peso corporal
          </CardHeader>
          <GraficaPeso cuerpo={cuerpo} metas={metas} />
        </div>
      )}

      {cuerpo.filter((m) => esNumero(m.grasa)).length >= 2 && (
        <div className="glass fade-up" style={{ padding: 20, animationDelay: ".15s" }}>
          <CardHeader Icon={Flame} color={C.cyan}>
            Grasa corporal
          </CardHeader>
          <GraficaGrasa cuerpo={cuerpo} metas={metas} />
        </div>
      )}

      <div className="glass fade-up" style={{ padding: 20, animationDelay: ".18s" }}>
        <CardHeader
          Icon={Activity}
          color={C.ambar}
          extra={racha >= 2 ? <Chip color={C.ambar}>racha de {racha} días</Chip> : null}
        >
          Hábitos diarios
        </CardHeader>
        <HistorialHabitos diario={data.diario} metas={metas} hoy={hoy} />
      </div>

      <div className="glass fade-up" style={{ padding: 20, animationDelay: ".24s" }}>
        <CardHeader Icon={ClipboardList} color={C.indigo}>
          Mediciones
        </CardHeader>
        {cuerpo.length === 0 ? (
          <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.55 }}>
            Todavía no hay mediciones. Registrá tu primer pesaje en la pestaña Registro.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {[...cuerpo]
              .reverse()
              .slice(0, 10)
              .map((m, i, lista) => {
                const indice = cuerpo.indexOf(m);
                const anterior = indice > 0 ? cuerpo[indice - 1] : null;
                const delta = anterior ? m.peso - anterior.peso : null;
                return (
                  <div
                    key={m.fecha}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "11px 2px",
                      borderBottom: i < lista.length - 1 ? "1px solid rgba(255,255,255,0.06)" : "none",
                    }}
                  >
                    <div style={{ width: 64, fontSize: 12.5, color: C.sub, flexShrink: 0 }}>
                      {fechaCorta(m.fecha)}
                    </div>
                    <div style={{ flex: 1, fontSize: 14.5, fontWeight: 700, color: C.txt }}>
                      {fmt1(m.peso)} kg
                      {esNumero(m.grasa) && (
                        <span style={{ fontSize: 12, color: C.tenue, fontWeight: 500 }}>
                          {" · "}
                          {fmt1(m.grasa)}% grasa
                        </span>
                      )}
                      {esNumero(m.visceral) && (
                        <span style={{ fontSize: 12, color: C.tenue, fontWeight: 500 }}>
                          {" · visc "}
                          {m.visceral}
                        </span>
                      )}
                    </div>
                    {delta != null && delta !== 0 && (
                      <span style={{ fontSize: 12, fontWeight: 700, color: delta < 0 ? C.verde : C.ambar }}>
                        {delta < 0 ? "▼" : "▲"} {fmt1(Math.abs(delta))}
                      </span>
                    )}
                    <button
                      onClick={() => borrarMedicion(m.fecha)}
                      aria-label={"Borrar medición del " + fechaCorta(m.fecha)}
                      style={{ background: "none", border: "none", color: C.tenue, padding: 6 }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}
