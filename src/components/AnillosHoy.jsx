// Anillos de actividad estilo Apple Watch: proteína / ejercicio / agua
import { Flame } from "lucide-react";
import { C } from "../lib/constantes";
import { fmt1, fmtEntero } from "../lib/fechas";

const RADIOS = [82, 62, 42];

export default function AnillosHoy({ anillos }) {
  const pctTotal = Math.round(
    (anillos.reduce((acc, a) => acc + Math.min(1, a.meta > 0 ? a.val / a.meta : 0), 0) /
      anillos.length) *
      100,
  );
  return (
    <div
      style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap", justifyContent: "center" }}
    >
      <div style={{ position: "relative", width: 196, height: 196, flexShrink: 0 }}>
        <svg width={196} height={196} viewBox="0 0 196 196">
          {anillos.map((a, i) => {
            const r = RADIOS[i];
            const circ = 2 * Math.PI * r;
            const frac = Math.min(1, a.meta > 0 ? a.val / a.meta : 0);
            return (
              <g key={a.label}>
                <circle cx={98} cy={98} r={r} fill="none" stroke={a.color} strokeOpacity={0.14} strokeWidth={15} />
                <circle
                  cx={98}
                  cy={98}
                  r={r}
                  fill="none"
                  stroke={a.color}
                  strokeWidth={15}
                  strokeLinecap="round"
                  strokeDasharray={circ * frac + " " + circ}
                  transform="rotate(-90 98 98)"
                  style={{
                    transition: "stroke-dasharray .9s cubic-bezier(.25,.4,.25,1)",
                    filter: frac > 0 ? `drop-shadow(0 0 5px ${a.color}70)` : "none",
                  }}
                />
              </g>
            );
          })}
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Flame size={18} color={pctTotal >= 100 ? C.verde : C.sub} />
          <div
            style={{
              fontSize: 24,
              fontWeight: 800,
              fontFamily: "'Archivo', system-ui, sans-serif",
              color: C.txt,
              marginTop: 2,
            }}
          >
            {pctTotal}%
          </div>
          <div style={{ fontSize: 10, color: C.tenue, letterSpacing: 1.5, textTransform: "uppercase" }}>
            del día
          </div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 180, flex: 1 }}>
        {anillos.map((a) => {
          const pct = Math.min(100, Math.round(a.meta > 0 ? (a.val / a.meta) * 100 : 0));
          return (
            <div key={a.label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 99,
                  background: a.color,
                  boxShadow: `0 0 8px ${a.color}80`,
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ fontSize: 13, color: C.sub }}>{a.label}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: C.txt }}>
                    {a.dec ? fmt1(a.val) : fmtEntero(a.val)}
                    <span style={{ color: C.tenue, fontWeight: 500 }}>
                      {" / "}
                      {a.dec ? fmt1(a.meta) : fmtEntero(a.meta)} {a.unidad}
                    </span>
                  </span>
                </div>
                <div style={{ height: 4, borderRadius: 99, background: "rgba(255,255,255,0.07)", marginTop: 5 }}>
                  <div
                    style={{
                      height: 4,
                      borderRadius: 99,
                      width: pct + "%",
                      background: a.color,
                      transition: "width .8s ease",
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
