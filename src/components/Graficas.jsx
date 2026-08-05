// Gráficas de evolución (peso y grasa corporal) con Recharts
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { C } from "../lib/constantes";
import { aFecha, esNumero, fechaCorta, fmt1 } from "../lib/fechas";

const MAX_TICKS_EXPLICITOS = 7;

function TooltipGrafica({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div
      style={{
        background: "rgba(12,12,14,0.95)",
        border: "1px solid " + C.borde,
        borderRadius: 14,
        padding: "10px 13px",
        fontSize: 12.5,
        boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
      }}
    >
      <div style={{ color: C.sub, marginBottom: 5, fontWeight: 600 }}>
        {fechaCorta(label, { day: "numeric", month: "long", year: "numeric" })}
      </div>
      {payload.map((p) => (
        <div key={p.dataKey} style={{ color: p.color || C.txt, fontWeight: 700 }}>
          {p.name}: {fmt1(p.value)}
          {p.unit || ""}
        </div>
      ))}
    </div>
  );
}

/**
 * Eje X temporal: el timestamp como número, no la fecha como categoría.
 * Con un eje categórico todos los pesajes quedan equidistantes y un hueco de dos
 * meses se dibuja igual que uno de un día, deformando la pendiente que se ve.
 */
function ejeTemporal(data) {
  return {
    dataKey: "t",
    type: "number",
    scale: "time",
    domain: ["dataMin", "dataMax"],
    ticks: data.length <= MAX_TICKS_EXPLICITOS ? data.map((d) => d.t) : undefined,
    tickFormatter: (t) => fechaCorta(t),
    tick: { fill: C.tenue, fontSize: 11 },
    axisLine: false,
    tickLine: false,
  };
}

/** Dominio vertical que siempre deja visibles las líneas de meta */
function dominioY(valores, marcas, margenInf, margenSup) {
  const todos = valores.concat(marcas.filter(esNumero).map(Number));
  if (!todos.length) return null;
  return [Math.floor(Math.min(...todos) - margenInf), Math.ceil(Math.max(...todos) + margenSup)];
}

function serie(cuerpo, campo) {
  return cuerpo
    .filter((m) => esNumero(m[campo]) && aFecha(m.fecha))
    .map((m) => ({ t: aFecha(m.fecha).getTime(), [campo]: Number(m[campo]) }))
    .sort((a, b) => a.t - b.t);
}

export function GraficaPeso({ cuerpo, metas }) {
  const data = serie(cuerpo, "peso");
  // Con menos de dos puntos no hay línea que trazar y el dominio queda degenerado
  if (data.length < 2) return null;
  const dominio = dominioY(
    data.map((d) => d.peso),
    [metas.pesoFinal, metas.fase1],
    1.5,
    1,
  );
  return (
    <div style={{ width: "100%", height: 235 }}>
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="gradPeso" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.rosa} stopOpacity={0.32} />
              <stop offset="100%" stopColor={C.rosa} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis {...ejeTemporal(data)} />
          <YAxis
            domain={dominio}
            tick={{ fill: C.tenue, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={46}
            allowDecimals={false}
          />
          <Tooltip content={<TooltipGrafica />} />
          {esNumero(metas.fase1) && (
            <ReferenceLine
              y={Number(metas.fase1)}
              stroke={C.verde}
              strokeDasharray="5 5"
              strokeOpacity={0.7}
              label={{ value: "Fase 1 · " + metas.fase1, fill: C.verde, fontSize: 11, position: "insideBottomRight" }}
            />
          )}
          {esNumero(metas.pesoFinal) && (
            <ReferenceLine
              y={Number(metas.pesoFinal)}
              stroke={C.cyan}
              strokeDasharray="5 5"
              strokeOpacity={0.7}
              label={{ value: "Meta · " + metas.pesoFinal, fill: C.cyan, fontSize: 11, position: "insideBottomRight" }}
            />
          )}
          <Area type="monotone" dataKey="peso" stroke="none" fill="url(#gradPeso)" />
          <Line
            type="monotone"
            dataKey="peso"
            name="Peso"
            unit=" kg"
            stroke={C.rosa}
            strokeWidth={2.5}
            dot={{ r: 4, fill: C.rosa, strokeWidth: 0 }}
            activeDot={{ r: 6 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function GraficaGrasa({ cuerpo, metas }) {
  const data = serie(cuerpo, "grasa");
  if (data.length < 2) return null;
  const dominio = dominioY(
    data.map((d) => d.grasa),
    [metas.grasaMeta],
    1,
    1,
  );
  return (
    <div style={{ width: "100%", height: 190 }}>
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="gradGrasa" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.cyan} stopOpacity={0.3} />
              <stop offset="100%" stopColor={C.cyan} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis {...ejeTemporal(data)} />
          <YAxis
            domain={dominio}
            tick={{ fill: C.tenue, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={40}
            allowDecimals={false}
          />
          <Tooltip content={<TooltipGrafica />} />
          {esNumero(metas.grasaMeta) && (
            <ReferenceLine
              y={Number(metas.grasaMeta)}
              stroke={C.verde}
              strokeDasharray="5 5"
              strokeOpacity={0.7}
              label={{ value: "Meta · " + metas.grasaMeta + "%", fill: C.verde, fontSize: 11, position: "insideBottomRight" }}
            />
          )}
          <Area type="monotone" dataKey="grasa" stroke="none" fill="url(#gradGrasa)" />
          <Line
            type="monotone"
            dataKey="grasa"
            name="Grasa corporal"
            unit="%"
            stroke={C.cyan}
            strokeWidth={2.5}
            dot={{ r: 4, fill: C.cyan, strokeWidth: 0 }}
            activeDot={{ r: 6 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
