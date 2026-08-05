// Reparto de macronutrientes del día: gramos, meta y energía que aporta cada uno
import { C } from "../lib/constantes";
import { esNumero, fmtEntero, numeroONulo } from "../lib/fechas";

/** Diferencia relativa a partir de la cual avisamos que macros y kcal no cuadran */
const TOLERANCIA_KCAL = 0.12;

export default function Macros({ macros, metas, kcalRegistradas }) {
  const { items, kcalMacros } = macros;
  const kcal = numeroONulo(kcalRegistradas);
  // Las kcal derivadas de los macros y las que registraste deberían parecerse;
  // una brecha grande casi siempre significa que falta anotar algo.
  const desfase =
    macros.completo && kcalMacros > 0 && kcal != null && kcal > 0
      ? Math.abs(kcalMacros - kcal) / kcal
      : null;

  return (
    <div>
      {kcalMacros != null && (
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 12 }}>
          <span
            style={{
              fontSize: 26,
              fontWeight: 800,
              fontFamily: "'Archivo', system-ui, sans-serif",
              color: C.txt,
            }}
          >
            {fmtEntero(kcalMacros)}
          </span>
          <span style={{ fontSize: 12.5, color: C.sub }}>
            kcal desde macros{macros.parcial ? " (incompletos)" : ""}
          </span>
        </div>
      )}

      {/* Barra de reparto energético: solo tiene sentido con los tres macros */}
      {macros.completo && kcalMacros > 0 && (
        <div
          style={{
            display: "flex",
            height: 10,
            borderRadius: 99,
            overflow: "hidden",
            background: "rgba(255,255,255,0.07)",
            marginBottom: 14,
          }}
        >
          {items.map((item) => (
            <div
              key={item.campo}
              title={item.label + " " + Math.round(item.pct) + "%"}
              style={{
                width: item.pct + "%",
                background: item.color,
                transition: "width .7s ease",
              }}
            />
          ))}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
        {items.map((item) => {
          const meta = numeroONulo(metas && metas[item.campo]);
          const pct =
            meta != null && meta > 0 && item.gramos != null
              ? Math.min(100, (item.gramos / meta) * 100)
              : 0;
          const cumplido = meta != null && item.gramos != null && item.gramos >= meta;
          return (
            <div key={item.campo} style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 99,
                  background: item.color,
                  boxShadow: `0 0 8px ${item.color}80`,
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ fontSize: 13, color: C.sub }}>
                    {item.label}
                    {esNumero(item.pct) && macros.completo && (
                      <span style={{ color: C.tenue, fontSize: 11.5 }}>
                        {" · "}
                        {Math.round(item.pct)}%
                      </span>
                    )}
                  </span>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 700,
                      color: cumplido ? item.color : C.txt,
                    }}
                  >
                    {fmtEntero(item.gramos)}
                    <span style={{ color: C.tenue, fontWeight: 500 }}>
                      {" / "}
                      {fmtEntero(meta)} g
                    </span>
                  </span>
                </div>
                <div
                  style={{
                    height: 4,
                    borderRadius: 99,
                    background: "rgba(255,255,255,0.07)",
                    marginTop: 5,
                  }}
                >
                  <div
                    style={{
                      height: 4,
                      borderRadius: 99,
                      width: pct + "%",
                      background: item.color,
                      transition: "width .8s ease",
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {desfase != null && desfase > TOLERANCIA_KCAL && (
        <div style={{ marginTop: 12, fontSize: 12, color: C.ambar, lineHeight: 1.5 }}>
          Tus macros suman {fmtEntero(kcalMacros)} kcal pero registraste {fmtEntero(kcal)}. Puede que
          falte anotar algo — revisá aceites, salsas o bebidas.
        </div>
      )}
    </div>
  );
}
