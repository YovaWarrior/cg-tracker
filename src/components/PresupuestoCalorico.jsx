// Barra de presupuesto calórico del día
import { C } from "../lib/constantes";
import { fmtEntero, numeroONulo } from "../lib/fechas";

export default function PresupuestoCalorico({ consumido, meta }) {
  const kcal = numeroONulo(consumido) || 0;
  const metaKcal = numeroONulo(meta);

  // Sin meta no hay presupuesto que calcular. Antes "" se coaccionaba a 0 y la
  // tarjeta acusaba de haberse pasado por todo lo consumido, con la barra al 100%.
  if (metaKcal == null || metaKcal <= 0) {
    return (
      <div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 4 }}>
          <span
            style={{
              fontSize: 36,
              fontWeight: 800,
              fontFamily: "'Archivo', system-ui, sans-serif",
              letterSpacing: -1,
              color: C.txt,
            }}
          >
            {fmtEntero(kcal)}
          </span>
          <span style={{ fontSize: 13, color: C.sub }}>kcal consumidas</span>
        </div>
        <div style={{ marginTop: 8, fontSize: 12.5, color: C.tenue, lineHeight: 1.5 }}>
          Definí tu meta de calorías en la pestaña Plan para ver el presupuesto del día.
        </div>
      </div>
    );
  }

  const restante = metaKcal - kcal;
  const pct = Math.max(0, Math.min(100, (kcal / metaKcal) * 100));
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
          Presupuesto: <span style={{ color: C.sub, fontWeight: 600 }}>{fmtEntero(metaKcal)} kcal</span>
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
