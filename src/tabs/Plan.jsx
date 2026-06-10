// Pestaña "Plan": fases del corte, guías de entrenamiento/nutrición/hábitos y metas
import { Dumbbell, Moon, Target, Utensils, Zap } from "lucide-react";
import { C } from "../lib/constantes";
import { CampoNumero, CardHeader, Chip, TituloGradiente } from "../components/ui";

export default function Plan({ data, setMeta, ult }) {
  const metas = data.metas;
  const perfil = data.perfil;

  const fases = [
    {
      n: "01",
      titulo: "Corte principal",
      rango: "86 → " + metas.fase1 + " kg",
      desc: "Déficit de ~500 kcal, proteína alta, fuerza 3–4×/sem. Objetivo: grasa, no peso.",
      activa: ult && ult.peso > metas.fase1,
      hecha: ult && ult.peso <= metas.fase1,
    },
    {
      n: "02",
      titulo: "Afinar",
      rango: metas.fase1 + " → " + metas.pesoFinal + " kg",
      desc: "Déficit más suave (~300 kcal). Acá la báscula se mueve lento y está bien: el espejo manda.",
      activa: ult && ult.peso <= metas.fase1 && ult.peso > metas.pesoFinal,
      hecha: ult && ult.peso <= metas.pesoFinal,
    },
    {
      n: "03",
      titulo: "Recomposición",
      rango: metas.pesoFinal + " kg · " + metas.grasaMeta + "% grasa · visceral < 10",
      desc: "Mantenimiento calórico, fuerza progresiva. Mantener se entrena igual que bajar.",
      activa: ult && ult.peso <= metas.pesoFinal,
      hecha: false,
    },
  ];

  const guias = [
    {
      Icon: Dumbbell,
      color: C.verde,
      titulo: "Entrenamiento",
      lineas: [
        "Fuerza 3–4×/sem — esos 30.2 kg de músculo esquelético son tu motor metabólico, se defienden levantando",
        "Cardio zona 2: 2–3 sesiones de 30–40 min (caminata rápida cuenta, y el puerto ayuda)",
        metas.pasos.toLocaleString("es-GT") + " pasos diarios de base — el NEAT quema más de lo que parece",
        "Descansos de 60–90 s entre series para mantener intensidad",
      ],
    },
    {
      Icon: Utensils,
      color: C.rosa,
      titulo: "Nutrición",
      lineas: [
        metas.kcal.toLocaleString("es-GT") + " kcal con " + metas.proteina + " g de proteína repartidos en 3–4 comidas",
        "Combo chapín alto en proteína: pechuga, huevos, frijoles, queso fresco",
        "Tortillas: 2–3 por tiempo, no la canasta entera",
        "Fibra 25–30 g y " + metas.agua + " L de agua — claves directas contra la grasa visceral",
      ],
    },
    {
      Icon: Moon,
      color: C.violeta,
      titulo: "Hábitos",
      lineas: [
        "Dormir 7–7.5 h: el cortisol alto guarda grasa justo en la zona visceral",
        "Pesarte 1–2×/sem, en ayunas, misma hora — la tendencia es lo único que importa",
        "Registrá la comida antes de comerla, no después",
        "Una comida libre por semana, planificada. Planificada no es lo mismo que «se me fue».",
      ],
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="fade-up">
        <TituloGradiente size={28}>Tu plan</TituloGradiente>
        <p style={{ margin: "10px 0 0", fontSize: 13.5, color: C.sub, lineHeight: 1.6 }}>
          Metabolismo basal:{" "}
          <b style={{ color: C.txt }}>{perfil.bmr.toLocaleString("es-GT")} kcal</b> · gasto diario
          estimado ≈ <b style={{ color: C.txt }}>2,300</b> con tu actividad. Comer{" "}
          {metas.kcal.toLocaleString("es-GT")} deja un déficit de ~500 →{" "}
          <b style={{ color: C.verde }}>−0.5 a −0.7 kg por semana</b>, el ritmo que protege músculo.
        </p>
      </div>

      <div
        className="glass fade-up"
        style={{ padding: 20, animationDelay: ".05s", borderColor: "rgba(165,180,252,0.25)" }}
      >
        <CardHeader Icon={Target} color={C.indigo}>
          ¿Por qué {metas.pesoFinal} kg y no los 67.2 de la báscula?
        </CardHeader>
        <p style={{ margin: 0, fontSize: 13.5, color: C.sub, lineHeight: 1.65 }}>
          El "peso estándar" de la báscula asume una masa muscular promedio — y vos tenés{" "}
          <b style={{ color: C.txt }}>59.8 kg de músculo</b> con 63.1 kg de masa libre de grasa. Para
          llegar a 67 tendrías que quemar músculo, no solo grasa. A {metas.pesoFinal} kg con tu masa
          magra actual quedarías en <b style={{ color: C.cyan }}>~{metas.grasaMeta}% de grasa</b>:
          definido, fuerte y con la visceral en rango. Ese es el número que importa, no el de la pesa.
        </p>
      </div>

      <div className="glass fade-up" style={{ padding: 20, animationDelay: ".1s" }}>
        <CardHeader Icon={Zap} color={C.ambar}>
          Fases del camino
        </CardHeader>
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          {fases.map((fase, i) => (
            <div key={fase.n} style={{ display: "flex", gap: 14 }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 12,
                    fontSize: 12.5,
                    fontWeight: 800,
                    fontFamily: "'Archivo', system-ui, sans-serif",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    background: fase.hecha
                      ? C.verde + "26"
                      : fase.activa
                        ? "linear-gradient(135deg, rgba(129,140,248,0.3), rgba(251,113,133,0.3))"
                        : "rgba(255,255,255,0.05)",
                    color: fase.hecha ? C.verde : fase.activa ? C.txt : C.tenue,
                    border: fase.activa ? "1px solid rgba(255,255,255,0.22)" : "1px solid transparent",
                  }}
                >
                  {fase.hecha ? "✓" : fase.n}
                </span>
                {i < fases.length - 1 && (
                  <span
                    style={{
                      width: 2,
                      flex: 1,
                      minHeight: 22,
                      background: "rgba(255,255,255,0.08)",
                      margin: "4px 0",
                    }}
                  />
                )}
              </div>
              <div style={{ paddingBottom: i < fases.length - 1 ? 18 : 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span
                    style={{ fontSize: 14.5, fontWeight: 700, color: fase.activa || fase.hecha ? C.txt : C.sub }}
                  >
                    {fase.titulo}
                  </span>
                  {fase.activa && <Chip color={C.rosa}>En curso</Chip>}
                </div>
                <div style={{ fontSize: 12.5, color: C.indigo, fontWeight: 600, margin: "3px 0 4px" }}>
                  {fase.rango}
                </div>
                <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.55 }}>{fase.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {guias.map((guia, i) => (
        <div
          key={guia.titulo}
          className="glass fade-up"
          style={{ padding: 20, animationDelay: 0.14 + i * 0.05 + "s" }}
        >
          <CardHeader Icon={guia.Icon} color={guia.color}>
            {guia.titulo}
          </CardHeader>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {guia.lineas.map((linea, j) => (
              <div key={j} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 99,
                    background: guia.color,
                    marginTop: 7,
                    flexShrink: 0,
                    boxShadow: `0 0 6px ${guia.color}70`,
                  }}
                />
                <span style={{ fontSize: 13, color: C.sub, lineHeight: 1.55 }}>{linea}</span>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="glass fade-up" style={{ padding: 20, animationDelay: ".3s" }}>
        <CardHeader Icon={Target} color={C.cyan}>
          Ajustar metas
        </CardHeader>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 13 }}>
          <CampoNumero label="Calorías diarias" sufijo="kcal" value={metas.kcal} onChange={(v) => setMeta("kcal", v)} />
          <CampoNumero label="Proteína diaria" sufijo="g" value={metas.proteina} onChange={(v) => setMeta("proteina", v)} />
          <CampoNumero label="Ejercicio diario" sufijo="min" value={metas.ejercicio} onChange={(v) => setMeta("ejercicio", v)} />
          <CampoNumero label="Agua diaria" sufijo="L" step="0.25" value={metas.agua} onChange={(v) => setMeta("agua", v)} />
          <CampoNumero label="Pasos diarios" value={metas.pasos} onChange={(v) => setMeta("pasos", v)} />
          <CampoNumero label="Peso Fase 1" sufijo="kg" step="0.5" value={metas.fase1} onChange={(v) => setMeta("fase1", v)} />
          <CampoNumero label="Peso final" sufijo="kg" step="0.5" value={metas.pesoFinal} onChange={(v) => setMeta("pesoFinal", v)} />
          <CampoNumero label="Grasa meta" sufijo="%" step="0.5" value={metas.grasaMeta} onChange={(v) => setMeta("grasaMeta", v)} />
        </div>
      </div>

      <p style={{ fontSize: 11.5, color: C.tenue, lineHeight: 1.5, margin: "0 4px", textAlign: "center" }}>
        Guía general de entrenamiento y nutrición — ajustala con tu médico o nutricionista si tenés
        alguna condición particular.
      </p>
    </div>
  );
}
