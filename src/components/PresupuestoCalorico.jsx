// Barra de presupuesto calórico del día
import { C } from "../lib/constantes";
import { fmtEntero } from "../lib/fechas";

export default function PresupuestoCalorico({ consumido, meta }) {
  const kcal = consumido || 0;
  const restante = meta - kcal;
  const pct = Math.min(100, (kcal / meta) * 100);
  const pasado = restante < 0;
  return (
    <div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 4 }}>
        <span
          style={{
            fontSize: 36,
            fontWeight: 800,
            fontFamily: "'Archivo', system-ui, sans-serif",
            letterSpacing: -1,
            color: pasado ? C.rojo : C.txt,
          }}
        >
          {fmtEntero(Math.abs(restante))}
        </span>
        <span style={{ fontSize: 13, color: C.sub }}>
          {pasado ? "kcal de más" : "kcal disponibles"}
        </span>
      </div>
      <div style={{ height: 10, borderRadius: 99, background: "rgba(255,255,255,0.07)", overflow: "hidden" }}>
        <div
          style={{
            height: "100%",
            width: pct + "%",
            borderRadius: 99,
            transition: "width .7s ease",
            background: pasado ? C.rojo : `linear-gradient(to right, ${C.indigo}, ${C.rosa})`,
          }}
        />
      </div>
      <div
        style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: 12, color: C.tenue }}
      >
        <span>
          Consumido: <span style={{ color: C.sub, fontWeight: 600 }}>{fmtEntero(kcal)} kcal</span>
        </span>
        <span>
          Presupuesto: <span style={{ color: C.sub, fontWeight: 600 }}>{fmtEntero(meta)} kcal</span>
        </span>
      </div>
      {pasado && (
        <div style={{ marginTop: 10, fontSize: 12.5, color: C.sub, lineHeight: 1.5 }}>
          Tranquilo: un día no borra la semana. Mañana volvés al plan y sumale 1,500 pasos extra.
        </div>
      )}
    </div>
  );
}
