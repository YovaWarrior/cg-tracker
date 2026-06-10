// Pestaña "Progreso": resumen del corte, gráficas e historial de mediciones
import { ClipboardList, Flame, Trash2, TrendingDown, Weight } from "lucide-react";
import { C } from "../lib/constantes";
import { fechaCorta, fmt1 } from "../lib/fechas";
import { CardHeader, TituloGradiente } from "../components/ui";
import { GraficaGrasa, GraficaPeso } from "../components/Graficas";

export default function Progreso({ data, ult, ritmo, borrarMedicion }) {
  const metas = data.metas;
  const cuerpo = data.cuerpo;
  const primero = cuerpo[0];
  const perdido = primero && ult ? primero.peso - ult.peso : 0;
  const totalAObjetivo = primero ? primero.peso - metas.pesoFinal : 1;
  const pctCamino = Math.max(0, Math.min(100, (perdido / totalAObjetivo) * 100));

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
              Fase 1 ({metas.fase1} kg)
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.verde, marginTop: 3 }}>
              {ritmo && ritmo.fecha
                ? "≈ " + ritmo.fecha.toLocaleDateString("es-GT", { day: "numeric", month: "long" })
                : "Registrá más pesajes"}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: C.tenue, textTransform: "uppercase", letterSpacing: 0.6 }}>
              Falta a meta final
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.txt, marginTop: 3 }}>
              {ult ? fmt1(Math.max(0, ult.peso - metas.pesoFinal)) + " kg" : "—"}
            </div>
          </div>
        </div>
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
          <span>{primero ? fmt1(primero.peso) : "—"} kg</span>
          <span style={{ color: C.sub, fontWeight: 700 }}>{Math.round(pctCamino)}% del camino</span>
          <span>{metas.pesoFinal} kg</span>
        </div>
      </div>

      <div className="glass fade-up" style={{ padding: 20, animationDelay: ".1s" }}>
        <CardHeader Icon={Weight} color={C.rosa}>
          Peso corporal
        </CardHeader>
        <GraficaPeso cuerpo={cuerpo} metas={metas} />
      </div>

      {cuerpo.filter((m) => m.grasa != null).length >= 2 && (
        <div className="glass fade-up" style={{ padding: 20, animationDelay: ".15s" }}>
          <CardHeader Icon={Flame} color={C.cyan}>
            Grasa corporal
          </CardHeader>
          <GraficaGrasa cuerpo={cuerpo} metas={metas} />
        </div>
      )}

      <div className="glass fade-up" style={{ padding: 20, animationDelay: ".2s" }}>
        <CardHeader Icon={ClipboardList} color={C.indigo}>
          Mediciones
        </CardHeader>
        <div style={{ display: "flex", flexDirection: "column" }}>
          {[...cuerpo]
            .reverse()
            .slice(0, 10)
            .map((m, i, lista) => {
              const anterior = cuerpo[cuerpo.indexOf(m) - 1];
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
                    {m.grasa != null && (
                      <span style={{ fontSize: 12, color: C.tenue, fontWeight: 500 }}>
                        {" · "}
                        {fmt1(m.grasa)}% grasa
                      </span>
                    )}
                    {m.visceral != null && (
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
                    aria-label="borrar"
                    style={{ background: "none", border: "none", color: C.tenue, padding: 6 }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
