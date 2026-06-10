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
import { fechaCorta, fmt1 } from "../lib/fechas";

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
        {fechaCorta(label, { day: "numeric", month: "long" })}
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

export function GraficaPeso({ cuerpo, metas }) {
  const data = cuerpo.map((m) => ({ fecha: m.fecha, peso: m.peso }));
  const pesos = data.map((d) => d.peso);
  const yMin = Math.floor(Math.min(...pesos, metas.pesoFinal) - 1.5);
  const yMax = Math.ceil(Math.max(...pesos) + 1);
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
          <XAxis
            dataKey="fecha"
            tickFormatter={(f) => fechaCorta(f)}
            tick={{ fill: C.tenue, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[yMin, yMax]}
            tick={{ fill: C.tenue, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={46}
          />
          <Tooltip content={<TooltipGrafica />} />
          <ReferenceLine
            y={metas.fase1}
            stroke={C.verde}
            strokeDasharray="5 5"
            strokeOpacity={0.7}
            label={{ value: "Fase 1 · " + metas.fase1, fill: C.verde, fontSize: 11, position: "insideBottomRight" }}
          />
          <ReferenceLine
            y={metas.pesoFinal}
            stroke={C.cyan}
            strokeDasharray="5 5"
            strokeOpacity={0.7}
            label={{ value: "Meta · " + metas.pesoFinal, fill: C.cyan, fontSize: 11, position: "insideBottomRight" }}
          />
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
  const data = cuerpo.filter((m) => m.grasa != null).map((m) => ({ fecha: m.fecha, grasa: m.grasa }));
  if (data.length < 2) return null;
  const valores = data.map((d) => d.grasa);
  const yMin = Math.floor(Math.min(...valores, metas.grasaMeta) - 1);
  const yMax = Math.ceil(Math.max(...valores) + 1);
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
          <XAxis
            dataKey="fecha"
            tickFormatter={(f) => fechaCorta(f)}
            tick={{ fill: C.tenue, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[yMin, yMax]}
            tick={{ fill: C.tenue, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip content={<TooltipGrafica />} />
          <ReferenceLine
            y={metas.grasaMeta}
            stroke={C.verde}
            strokeDasharray="5 5"
            strokeOpacity={0.7}
            label={{ value: "Meta · " + metas.grasaMeta + "%", fill: C.verde, fontSize: 11, position: "insideBottomRight" }}
          />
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
