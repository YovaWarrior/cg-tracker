// Pestaña "Hoy": saludo, peso actual, anillos, presupuesto, métricas y tips
import { useRef, useState } from "react";
import { Flame, Sparkles, TrendingDown, Utensils, Wheat } from "lucide-react";
import { C } from "../lib/constantes";
import { esNumero, etiquetaLapso, fechaCorta, fechaLarga, fmt1, fmtEntero, numeroONulo } from "../lib/fechas";
import { delta, macrosDelDia, nivelGrasa, nivelVisceral, presupuesto } from "../lib/calculos";
import { CardHeader, Chip, TituloGradiente } from "../components/ui";
import AnillosHoy from "../components/AnillosHoy";
import Macros from "../components/Macros";
import PresupuestoCalorico from "../components/PresupuestoCalorico";
import StatCard from "../components/StatCard";

export default function Hoy({ data, ult, prev, ritmo, tendencia, hoy, hora, nombre, racha, tips }) {
  const cardRef = useRef(null);
  const [foco, setFoco] = useState({ x: 50, y: 40, o: 0 });
  const dia = data.diario[hoy] || {};
  const metas = data.metas;
  const saludo = hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";
  const metaFase1 = numeroONulo(metas.fase1);
  const faltaFase1 = ult && metaFase1 != null ? ult.peso - metaFase1 : null;
  const presu = presupuesto(data.perfil, metas);
  const macros = macrosDelDia(dia);
  const edadCorporal = numeroONulo(data.perfil.edadCorporal);
  const anillos = [
    { label: "Proteína", val: numeroONulo(dia.proteina) || 0, meta: numeroONulo(metas.proteina), color: C.rosa, unidad: "g" },
    { label: "Ejercicio", val: numeroONulo(dia.ejercicio) || 0, meta: numeroONulo(metas.ejercicio), color: C.verde, unidad: "min" },
    { label: "Agua", val: numeroONulo(dia.agua) || 0, meta: numeroONulo(metas.agua), color: C.cyan, unidad: "L", dec: true },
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
          <TituloGradiente>Hola, {nombre}</TituloGradiente>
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
              {ult && (
                <div style={{ fontSize: 11.5, color: C.tenue, marginTop: 5 }}>
                  Pesaje del {fechaCorta(ult.fecha)}
                </div>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 7, paddingBottom: 4 }}>
              {/* El lapso se rotula con los días que realmente separan los pesajes */}
              {tendencia && (
                <Chip color={tendencia.delta < 0 ? C.verde : tendencia.delta > 0 ? C.ambar : C.indigo}>
                  {tendencia.delta < 0 ? <TrendingDown size={13} /> : null}
                  {tendencia.delta === 0
                    ? "Sin cambios "
                    : (tendencia.delta < 0 ? "−" : "+") + fmt1(Math.abs(tendencia.delta)) + " kg "}
                  {etiquetaLapso(tendencia.dias)}
                </Chip>
              )}
              {ult && esNumero(ult.score) && (
                <Chip color={C.indigo}>
                  <Sparkles size={13} /> {ult.score} pts corporales
                </Chip>
              )}
              {racha >= 2 && (
                <Chip color={C.ambar}>
                  <Flame size={13} /> {racha} días de racha
                </Chip>
              )}
            </div>
          </div>
          {faltaFase1 != null && faltaFase1 > 0 && (
            <div style={{ marginTop: 14, fontSize: 13, color: C.sub }}>
              Te faltan <span style={{ color: C.txt, fontWeight: 700 }}>{fmt1(faltaFase1)} kg</span> para
              la Fase 1 ({fmt1(metaFase1)} kg)
              {ritmo && ritmo.fecha ? (
                <span>
                  {" · llegando "}
                  {/* fechaLarga agrega el año cuando la proyección no cae en el año en curso */}
                  <span style={{ color: C.verde, fontWeight: 700 }}>≈ {fechaLarga(ritmo.fecha)}</span>
                  {" a este ritmo"}
                </span>
              ) : ritmo && ritmo.lejos ? (
                <span>{" · al ritmo actual falta más de un año: la proyección todavía no es confiable"}</span>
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
          extra={
            presu && presu.deficit != null ? (
              <Chip color={presu.deficit >= 0 ? C.indigo : C.ambar}>
                {presu.deficit >= 0 ? "déficit" : "superávit"} ≈ {fmtEntero(Math.abs(presu.deficit))}
              </Chip>
            ) : null
          }
        >
          Presupuesto calórico
        </CardHeader>
        <PresupuestoCalorico consumido={dia.kcal} meta={metas.kcal} />
      </div>

      {macros.kcalMacros != null && (
        <div className="glass fade-up" style={{ padding: 20, animationDelay: ".17s" }}>
          <CardHeader Icon={Wheat} color={C.ambar}>
            Macros de hoy
          </CardHeader>
          <Macros macros={macros} metas={metas} kcalRegistradas={dia.kcal} />
        </div>
      )}

      {ult && (
        <div className="fade-up" style={{ animationDelay: ".2s" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 11 }}>
            <StatCard
              label="Grasa corporal"
              valor={fmt1(ult.grasa)}
              unidad={esNumero(ult.grasa) ? "%" : ""}
              delta={delta(ult.grasa, prev && prev.grasa)}
              nivel={nivelGrasa(ult.grasa)}
            />
            <StatCard
              label="Grasa visceral"
              valor={esNumero(ult.visceral) ? ult.visceral : "—"}
              delta={delta(ult.visceral, prev && prev.visceral)}
              nivel={nivelVisceral(ult.visceral)}
            />
            <StatCard
              label="Masa muscular"
              valor={fmt1(ult.musculo)}
              unidad={esNumero(ult.musculo) ? "kg" : ""}
              delta={delta(ult.musculo, prev && prev.musculo)}
              nivel={esNumero(ult.musculo) ? { t: "Mantener", c: C.cyan } : null}
              invertir
            />
            {/* Solo se muestra si el dato existe; antes salía siempre con un "Excelente" fijo */}
            {edadCorporal != null && (
              <StatCard label="Edad corporal" valor={edadCorporal} unidad="años" />
            )}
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
