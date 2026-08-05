// Historial de los hábitos diarios: evolución, promedios y patrón semanal.
// Estos datos ya se venían guardando en `diario`, pero no había dónde verlos.
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { C } from "../lib/constantes";
import { fechaCorta, fmt1, fmtEntero, numeroONulo } from "../lib/fechas";
import { cumpleMeta, promedioPorDiaSemana, resumenPeriodo, serieDiaria } from "../lib/calculos";

// `tipo` define qué significa cumplir: alcanzar un mínimo (proteína, agua),
// no pasarse de un techo (calorías) o acercarse a un objetivo (carbos, grasas).
const METRICAS = [
  { campo: "kcal", label: "Calorías", unidad: "kcal", color: C.indigo, tipo: "techo" },
  { campo: "proteina", label: "Proteína", unidad: "g", color: C.rosa, tipo: "minimo" },
  { campo: "carbos", label: "Carbos", unidad: "g", color: C.ambar, tipo: "objetivo" },
  { campo: "grasas", label: "Grasas", unidad: "g", color: C.violeta, tipo: "objetivo" },
  { campo: "agua", label: "Agua", unidad: "L", color: C.cyan, decimal: true, tipo: "minimo" },
  { campo: "ejercicio", label: "Ejercicio", unidad: "min", color: C.verde, tipo: "minimo" },
  { campo: "pasos", label: "Pasos", unidad: "", color: C.verde, tipo: "minimo" },
];

const ETIQUETA_META = { techo: "Bajo la meta", objetivo: "En rango", minimo: "Cumpliste" };

/** Miles compactos: el eje es angosto y "2,200" se cortaba a "200" */
function tickCompacto(n) {
  if (!Number.isFinite(n)) return "";
  if (Math.abs(n) < 1000) return String(Math.round(n * 10) / 10);
  const miles = n / 1000;
  return (Math.abs(miles) >= 10 || Number.isInteger(miles) ? Math.round(miles) : miles.toFixed(1)) + "k";
}

const RANGOS = [
  { dias: 7, label: "7 días" },
  { dias: 30, label: "30 días" },
  { dias: 90, label: "90 días" },
];

const DIAS_SEMANA = ["D", "L", "M", "M", "J", "V", "S"];

function Pastilla({ activa, onClick, children, color }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "6px 11px",
        borderRadius: 999,
        fontSize: 12,
        fontWeight: activa ? 700 : 500,
        whiteSpace: "nowrap",
        color: activa ? "#0a0a0a" : C.sub,
        background: activa ? color : "rgba(255,255,255,0.05)",
        border: "1px solid " + (activa ? color : C.borde),
        transition: "background .2s ease, color .2s ease",
      }}
    >
      {children}
    </button>
  );
}

function TooltipHabito({ active, payload, label, metrica }) {
  if (!active || !payload || !payload.length) return null;
  const valor = payload[0].value;
  return (
    <div
      style={{
        background: "rgba(12,12,14,0.95)",
        border: "1px solid " + C.borde,
        borderRadius: 14,
        padding: "9px 12px",
        fontSize: 12.5,
        boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
      }}
    >
      <div style={{ color: C.sub, marginBottom: 3, fontWeight: 600 }}>
        {fechaCorta(label, { weekday: "short", day: "numeric", month: "short" })}
      </div>
      <div style={{ color: metrica.color, fontWeight: 700 }}>
        {metrica.decimal ? fmt1(valor) : fmtEntero(valor)} {metrica.unidad}
      </div>
    </div>
  );
}

function Dato({ label, valor, color }) {
  return (
    <div>
      <div style={{ fontSize: 10.5, color: C.tenue, textTransform: "uppercase", letterSpacing: 0.6 }}>
        {label}
      </div>
      <div
        style={{
          fontSize: 17,
          fontWeight: 800,
          fontFamily: "'Archivo', system-ui, sans-serif",
          color: color || C.txt,
          marginTop: 2,
        }}
      >
        {valor}
      </div>
    </div>
  );
}

export default function HistorialHabitos({ diario, metas, hoy }) {
  const [campo, setCampo] = useState("kcal");
  const [dias, setDias] = useState(30);
  const metrica = METRICAS.find((m) => m.campo === campo) || METRICAS[0];
  const meta = numeroONulo(metas && metas[campo]);

  const serie = useMemo(() => serieDiaria(diario, campo, hoy, dias), [diario, campo, hoy, dias]);
  const resumen = useMemo(() => resumenPeriodo(serie, meta, metrica.tipo), [serie, meta, metrica.tipo]);
  const semanal = useMemo(() => promedioPorDiaSemana(serie), [serie]);
  const formato = (n) => (metrica.decimal ? fmt1(n) : fmtEntero(n));

  const maxSemanal = Math.max(...semanal.map((d) => d.promedio || 0), 0);

  return (
    <div>
      <div style={{ display: "flex", gap: 7, overflowX: "auto", paddingBottom: 4, marginBottom: 10 }}>
        {METRICAS.map((m) => (
          <Pastilla
            key={m.campo}
            activa={m.campo === campo}
            color={m.color}
            onClick={() => setCampo(m.campo)}
          >
            {m.label}
          </Pastilla>
        ))}
      </div>
      <div style={{ display: "flex", gap: 7, marginBottom: 16 }}>
        {RANGOS.map((r) => (
          <Pastilla key={r.dias} activa={r.dias === dias} color={C.sub} onClick={() => setDias(r.dias)}>
            {r.label}
          </Pastilla>
        ))}
      </div>

      {!resumen ? (
        <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.55, padding: "12px 0" }}>
          Todavía no hay registros de {metrica.label.toLowerCase()} en este periodo. Anotalo en la
          pestaña Registro y acá vas a ver cómo evoluciona.
        </div>
      ) : (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(72px, 1fr))",
              gap: 12,
              marginBottom: 16,
            }}
          >
            <Dato label="Promedio" valor={formato(resumen.promedio)} color={metrica.color} />
            <Dato label="Registrado" valor={resumen.dias + "/" + resumen.diasPeriodo} />
            {resumen.pctCumplimiento != null && (
              <Dato
                label={ETIQUETA_META[metrica.tipo] || "Cumpliste"}
                valor={Math.round(resumen.pctCumplimiento) + "%"}
                color={resumen.pctCumplimiento >= 70 ? C.verde : C.ambar}
              />
            )}
            <Dato label="Máximo" valor={formato(resumen.maximo)} />
          </div>

          <div style={{ width: "100%", height: 180 }}>
            <ResponsiveContainer>
              <BarChart data={serie} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="fecha"
                  tickFormatter={(f) => fechaCorta(f)}
                  tick={{ fill: C.tenue, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                  minTickGap={24}
                />
                <YAxis
                  tick={{ fill: C.tenue, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                  tickFormatter={tickCompacto}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  content={<TooltipHabito metrica={metrica} />}
                />
                {meta != null && meta > 0 && (
                  <ReferenceLine
                    y={meta}
                    stroke={metrica.color}
                    strokeDasharray="4 4"
                    strokeOpacity={0.8}
                    label={{ value: "meta", fill: metrica.color, fontSize: 10, position: "insideTopRight" }}
                  />
                )}
                {/* Los días sin registro quedan en null y no dibujan barra: el hueco se ve */}
                <Bar dataKey="valor" fill={metrica.color} radius={[3, 3, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {resumen.dias >= 7 && maxSemanal > 0 && (
            <div style={{ marginTop: 18 }}>
              <div
                style={{
                  fontSize: 10.5,
                  color: C.tenue,
                  textTransform: "uppercase",
                  letterSpacing: 0.6,
                  marginBottom: 9,
                }}
              >
                Promedio por día de la semana
              </div>
              <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 62 }}>
                {semanal.map((d, i) => {
                  const alto = d.promedio ? Math.max(4, (d.promedio / maxSemanal) * 46) : 3;
                  const flojo = cumpleMeta(d.promedio, meta, metrica.tipo) === false;
                  return (
                    <div
                      key={i}
                      style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}
                      title={d.promedio != null ? formato(d.promedio) + " " + metrica.unidad : "sin datos"}
                    >
                      <div
                        style={{
                          width: "100%",
                          height: alto,
                          borderRadius: 4,
                          background: d.promedio == null
                            ? "rgba(255,255,255,0.07)"
                            : flojo
                              ? C.ambar
                              : metrica.color,
                          opacity: d.promedio == null ? 1 : 0.85,
                          transition: "height .5s ease",
                        }}
                      />
                      <span style={{ fontSize: 10, color: C.tenue }}>{DIAS_SEMANA[d.diaSemana]}</span>
                    </div>
                  );
                })}
              </div>
              {meta != null && meta > 0 && (
                <div style={{ marginTop: 8, fontSize: 11.5, color: C.tenue, lineHeight: 1.45 }}>
                  En ámbar, los días que en promedio quedan{" "}
                  {metrica.tipo === "techo"
                    ? "por encima de tu meta"
                    : metrica.tipo === "objetivo"
                      ? "fuera de tu rango"
                      : "por debajo de tu meta"}
                  .
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export { METRICAS };
