// Pestaña "Hoy": saludo, peso actual, anillos, presupuesto, métricas y tips
import { useRef, useState } from "react";
import { Flame, Sparkles, TrendingDown, Utensils } from "lucide-react";
import { C } from "../lib/constantes";
import { fechaCorta, fmt1 } from "../lib/fechas";
import { nivelGrasa, nivelVisceral } from "../lib/calculos";
import { CardHeader, Chip, TituloGradiente } from "../components/ui";
import AnillosHoy from "../components/AnillosHoy";
import PresupuestoCalorico from "../components/PresupuestoCalorico";
import StatCard from "../components/StatCard";

export default function Hoy({ data, ult, prev, ritmo, hoy, tips }) {
  const cardRef = useRef(null);
  const [foco, setFoco] = useState({ x: 50, y: 40, o: 0 });
  const dia = data.diario[hoy] || {};
  const metas = data.metas;
  const hora = new Date().getHours();
  const saludo = hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";
  const deltaSemana = ult && prev ? ult.peso - prev.peso : null;
  const faltaFase1 = ult ? ult.peso - metas.fase1 : null;
  const anillos = [
    { label: "Proteína", val: dia.proteina || 0, meta: metas.proteina, color: C.rosa, unidad: "g" },
    { label: "Ejercicio", val: dia.ejercicio || 0, meta: metas.ejercicio, color: C.verde, unidad: "min" },
    { label: "Agua", val: dia.agua || 0, meta: metas.agua, color: C.cyan, unidad: "L", dec: true },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div
        ref={cardRef}
        className="glass fade-up"
        onMouseMove={(e) => {
          const r = cardRef.current.getBoundingClientRect();
          setFoco({ x: e.clientX - r.left, y: e.clientY - r.top, o: 1 });
        }}
        onMouseLeave={() => setFoco((f) => ({ ...f, o: 0 }))}
        style={{ position: "relative", overflow: "hidden", padding: "26px 22px 24px", borderRadius: 28 }}
      >
        <div
          style={{
            position: "absolute",
            top: -130,
            left: -90,
            width: 430,
            height: 320,
            pointerEvents: "none",
            background: "radial-gradient(ellipse at center, rgba(165,180,252,0.20), transparent 65%)",
            filter: "blur(42px)",
            transform: "rotate(-16deg)",
            animation: "brillo 7s ease-in-out infinite",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -140,
            right: -100,
            width: 380,
            height: 300,
            pointerEvents: "none",
            background: "radial-gradient(ellipse at center, rgba(253,164,175,0.14), transparent 65%)",
            filter: "blur(46px)",
            transform: "rotate(14deg)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            transition: "opacity .35s ease",
            opacity: foco.o,
            background: `radial-gradient(circle 240px at ${foco.x}px ${foco.y}px, rgba(255,255,255,0.09), transparent 70%)`,
          }}
        />
        <div style={{ position: "relative" }}>
          <div style={{ fontSize: 13, color: C.sub, marginBottom: 4 }}>
            {saludo} · {fechaCorta(hoy, { weekday: "long", day: "numeric", month: "long" })}
          </div>
          <TituloGradiente>Hola, {data.perfil.nombre}</TituloGradiente>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 12, marginTop: 18, flexWrap: "wrap" }}>
            <div>
              <div
                style={{
                  fontSize: 11,
                  color: C.tenue,
                  letterSpacing: 1.4,
                  textTransform: "uppercase",
                  marginBottom: 2,
                }}
              >
                Peso actual
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <span
                  style={{
                    fontSize: 56,
                    fontWeight: 900,
                    fontFamily: "'Archivo', system-ui, sans-serif",
                    letterSpacing: -2.5,
                    lineHeight: 1,
                    color: C.txt,
                  }}
                >
                  {ult ? fmt1(ult.peso) : "—"}
                </span>
                <span style={{ fontSize: 16, color: C.sub, fontWeight: 600 }}>kg</span>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 7, paddingBottom: 4 }}>
              {deltaSemana != null && (
                <Chip color={deltaSemana <= 0 ? C.verde : C.ambar}>
                  {deltaSemana <= 0 ? <TrendingDown size={13} /> : null}
                  {deltaSemana <= 0 ? "−" : "+"}
                  {fmt1(Math.abs(deltaSemana))} kg esta semana
                </Chip>
              )}
              {ult && ult.score != null && (
                <Chip color={C.indigo}>
                  <Sparkles size={13} /> {ult.score} pts corporales
                </Chip>
              )}
            </div>
          </div>
          {faltaFase1 != null && faltaFase1 > 0 && (
            <div style={{ marginTop: 14, fontSize: 13, color: C.sub }}>
              Te faltan <span style={{ color: C.txt, fontWeight: 700 }}>{fmt1(faltaFase1)} kg</span> para
              la Fase 1 ({metas.fase1} kg)
              {ritmo && ritmo.fecha ? (
                <span>
                  {" · llegando "}
                  <span style={{ color: C.verde, fontWeight: 700 }}>
                    ≈ {ritmo.fecha.toLocaleDateString("es-GT", { day: "numeric", month: "long" })}
                  </span>
                  {" a este ritmo"}
                </span>
              ) : null}
            </div>
          )}
        </div>
      </div>

      <div className="glass fade-up" style={{ padding: 20, animationDelay: ".08s" }}>
        <CardHeader Icon={Flame} color={C.rosa}>
          Anillos de hoy
        </CardHeader>
        <AnillosHoy anillos={anillos} />
      </div>

      <div className="glass fade-up" style={{ padding: 20, animationDelay: ".14s" }}>
        <CardHeader
          Icon={Utensils}
          color={C.indigo}
          extra={<Chip color={C.indigo}>déficit ≈ 500</Chip>}
        >
          Presupuesto calórico
        </CardHeader>
        <PresupuestoCalorico consumido={dia.kcal} meta={metas.kcal} />
      </div>

      {ult && (
        <div className="fade-up" style={{ animationDelay: ".2s" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 11 }}>
            <StatCard
              label="Grasa corporal"
              valor={fmt1(ult.grasa)}
              unidad="%"
              delta={prev ? ult.grasa - prev.grasa : null}
              nivel={nivelGrasa(ult.grasa)}
            />
            <StatCard
              label="Grasa visceral"
              valor={ult.visceral != null ? ult.visceral : "—"}
              delta={prev && prev.visceral != null ? ult.visceral - prev.visceral : null}
              nivel={nivelVisceral(ult.visceral)}
            />
            <StatCard
              label="Masa muscular"
              valor={fmt1(ult.musculo)}
              unidad="kg"
              delta={prev ? ult.musculo - prev.musculo : null}
              nivel={{ t: "Mantener", c: C.cyan }}
              invertir
            />
            <StatCard
              label="Edad corporal"
              valor={data.perfil.edadCorporal}
              unidad="años"
              nivel={{ t: "Excelente", c: C.verde }}
            />
          </div>
        </div>
      )}

      <div className="glass fade-up" style={{ padding: 20, animationDelay: ".26s" }}>
        <CardHeader Icon={Sparkles} color={C.violeta}>
          Tu coach dice
        </CardHeader>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {tips.map((tip, i) => (
            <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 12,
                  flexShrink: 0,
                  marginTop: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: tip.c + "1d",
                  color: tip.c,
                }}
              >
                <tip.Icon size={17} />
              </span>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: C.txt, marginBottom: 2 }}>
                  {tip.titulo}
                </div>
                <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.55 }}>{tip.txt}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
