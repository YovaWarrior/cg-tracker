// Tarjeta de métrica corporal con delta y nivel
import { C } from "../lib/constantes";
import { fmt1 } from "../lib/fechas";
import { Chip } from "./ui";

export default function StatCard({ label, valor, unidad, delta, nivel, invertir }) {
  const mejora = delta != null && (invertir ? delta > 0 : delta < 0);
  return (
    <div className="glass" style={{ padding: "14px 15px", borderRadius: 18 }}>
      <div
        style={{ fontSize: 11, color: C.tenue, letterSpacing: 0.6, textTransform: "uppercase", marginBottom: 6 }}
      >
        {label}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 5, flexWrap: "wrap" }}>
        <span
          style={{ fontSize: 22, fontWeight: 800, fontFamily: "'Archivo', system-ui, sans-serif", color: C.txt }}
        >
          {valor}
        </span>
        {unidad && <span style={{ fontSize: 12, color: C.sub }}>{unidad}</span>}
        {delta != null && delta !== 0 && (
          <span style={{ fontSize: 11.5, fontWeight: 700, color: mejora ? C.verde : C.ambar }}>
            {delta > 0 ? "↑" : "↓"}
            {fmt1(Math.abs(delta))}
          </span>
        )}
      </div>
      {nivel && (
        <div style={{ marginTop: 7 }}>
          <Chip color={nivel.c}>{nivel.t}</Chip>
        </div>
      )}
    </div>
  );
}
