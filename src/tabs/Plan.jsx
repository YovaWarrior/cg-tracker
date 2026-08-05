// Pestaña "Plan": fases del corte, guías de entrenamiento/nutrición/hábitos y metas
import { Dumbbell, Moon, Target, User, Utensils, Zap } from "lucide-react";
import { C } from "../lib/constantes";
import { esNumero, fmt1, fmtEntero, numeroONulo } from "../lib/fechas";
import { composicion, grasaProyectada, macrosMeta, presupuesto } from "../lib/calculos";
import { CampoNumero, CampoTexto, CardHeader, Chip, TituloGradiente } from "../components/ui";

export default function Plan({ data, setMeta, setPerfil, cuerpo, ult }) {
  const metas = data.metas;
  const perfil = data.perfil;
  const fase1 = numeroONulo(metas.fase1);
  const pesoFinal = numeroONulo(metas.pesoFinal);
  // Todo lo que sigue se deriva de tus mediciones y metas actuales: los números
  // quemados en el texto seguían describiendo la composición del primer pesaje.
  const presu = presupuesto(perfil, metas);
  const metaMacros = macrosMeta(metas);
  // Si el reparto de macros no se acerca a la meta de calorías, uno de los dos está mal
  const desfaseMetas =
    metaMacros && numeroONulo(metas.kcal) != null
      ? Math.abs(metaMacros.kcalMacros - Number(metas.kcal)) / Number(metas.kcal) > 0.1
      : false;
  const comp = composicion(ult);
  const grasaProy = grasaProyectada(ult, pesoFinal);
  const inicio = cuerpo[0];

  const fases = [
    {
      n: "01",
      titulo: "Corte principal",
      rango: (inicio ? fmt1(inicio.peso) : "hoy") + " → " + fmt1(metas.fase1) + " kg",
      desc:
        "Déficit de ~" +
        (presu && presu.deficit != null ? fmtEntero(presu.deficit) : "500") +
        " kcal, proteína alta, fuerza 3–4×/sem. Objetivo: grasa, no peso.",
      activa: ult && fase1 != null && ult.peso > fase1,
      hecha: ult && fase1 != null && ult.peso <= fase1,
    },
    {
      n: "02",
      titulo: "Afinar",
      rango: fmt1(metas.fase1) + " → " + fmt1(metas.pesoFinal) + " kg",
      desc: "Déficit más suave (~300 kcal). Acá la báscula se mueve lento y está bien: el espejo manda.",
      activa: ult && fase1 != null && pesoFinal != null && ult.peso <= fase1 && ult.peso > pesoFinal,
      hecha: ult && pesoFinal != null && ult.peso <= pesoFinal,
    },
    {
      n: "03",
      titulo: "Recomposición",
      rango: fmt1(metas.pesoFinal) + " kg · " + fmt1(metas.grasaMeta) + "% grasa · visceral < 10",
      desc: "Mantenimiento calórico, fuerza progresiva. Mantener se entrena igual que bajar.",
      activa: ult && pesoFinal != null && ult.peso <= pesoFinal,
      hecha: false,
    },
  ];

  const guias = [
    {
      Icon: Dumbbell,
      color: C.verde,
      titulo: "Entrenamiento",
      lineas: [
        esNumero(ult && ult.musculo)
          ? "Fuerza 3–4×/sem — tus " + fmt1(ult.musculo) + " kg de masa muscular son tu motor metabólico, se defienden levantando"
          : "Fuerza 3–4×/sem — la masa muscular es tu motor metabólico, se defiende levantando",
        "Cardio zona 2: 2–3 sesiones de 30–40 min (caminata rápida cuenta, y el puerto ayuda)",
        fmtEntero(metas.pasos) + " pasos diarios de base — el NEAT quema más de lo que parece",
        "Descansos de 60–90 s entre series para mantener intensidad",
      ],
    },
    {
      Icon: Utensils,
      color: C.rosa,
      titulo: "Nutrición",
      lineas: [
        fmtEntero(metas.kcal) + " kcal con " + fmtEntero(metas.proteina) + " g de proteína repartidos en 3–4 comidas",
        metaMacros
          ? "Reparto: " +
            metaMacros.items.map((m) => fmtEntero(m.gramos) + " g de " + m.label.toLowerCase()).join(", ") +
            " — " +
            fmtEntero(metaMacros.kcalMacros) +
            " kcal en total" +
            (desfaseMetas ? " (no cuadra con tu meta de calorías, revisá los números)" : "")
          : "Definí tus metas de carbohidratos y grasas abajo para ver el reparto de macros",
        "Combo chapín alto en proteína: pechuga, huevos, frijoles, queso fresco",
        "Tortillas: 2–3 por tiempo, no la canasta entera",
        "Fibra 25–30 g y " + fmt1(metas.agua) + " L de agua — claves directas contra la grasa visceral",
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
        {presu ? (
          <p style={{ margin: "10px 0 0", fontSize: 13.5, color: C.sub, lineHeight: 1.6 }}>
            Metabolismo basal: <b style={{ color: C.txt }}>{fmtEntero(perfil.bmr)} kcal</b> · gasto diario
            estimado ≈ <b style={{ color: C.txt }}>{fmtEntero(presu.gasto)}</b> con tu actividad.
            {presu.deficit != null && (
              <>
                {" Comer "}
                {fmtEntero(metas.kcal)} deja un déficit de ~{fmtEntero(presu.deficit)} →{" "}
                <b style={{ color: presu.ritmoEsperado > 0 ? C.verde : C.ambar }}>
                  {presu.ritmoEsperado > 0 ? "−" : "+"}
                  {fmt1(Math.abs(presu.ritmoEsperado))} kg por semana
                </b>
                {presu.ritmoEsperado >= 0.4 && presu.ritmoEsperado <= 1.1
                  ? ", el ritmo que protege músculo."
                  : presu.ritmoEsperado > 1.1
                    ? " — es agresivo para proteger músculo, considerá subir las calorías."
                    : "."}
              </>
            )}
          </p>
        ) : (
          <p style={{ margin: "10px 0 0", fontSize: 13.5, color: C.sub, lineHeight: 1.6 }}>
            Cargá tu metabolismo basal abajo para ver tu gasto diario estimado y el déficit real de tu plan.
          </p>
        )}
      </div>

      {pesoFinal != null && (
        <div
          className="glass fade-up"
          style={{ padding: 20, animationDelay: ".05s", borderColor: "rgba(165,180,252,0.25)" }}
        >
          <CardHeader Icon={Target} color={C.indigo}>
            ¿Por qué {fmt1(pesoFinal)} kg y no el «peso ideal» de la báscula?
          </CardHeader>
          <p style={{ margin: 0, fontSize: 13.5, color: C.sub, lineHeight: 1.65 }}>
            {comp && comp.magra != null ? (
              <>
                El «peso estándar» de una báscula asume una masa muscular promedio — y vos tenés{" "}
                {esNumero(ult.musculo) && (
                  <>
                    <b style={{ color: C.txt }}>{fmt1(ult.musculo)} kg de músculo</b> con{" "}
                  </>
                )}
                <b style={{ color: C.txt }}>{fmt1(comp.magra)} kg de masa libre de grasa</b>. Para bajar
                de ahí tendrías que quemar músculo, no solo grasa.
                {grasaProy != null && (
                  <>
                    {" A "}
                    {fmt1(pesoFinal)} kg con tu masa magra actual quedarías en{" "}
                    <b style={{ color: C.cyan }}>~{fmt1(grasaProy)}% de grasa</b>: definido, fuerte y con
                    la visceral en rango. Ese es el número que importa, no el de la pesa.
                  </>
                )}
              </>
            ) : (
              <>
                El «peso estándar» de una báscula asume una masa muscular promedio, y por eso suele
                pedirte un número más bajo del que te conviene. Registrá tu peso y tu % de grasa para
                que el plan calcule tu masa magra real y a qué % de grasa llegarías con {fmt1(pesoFinal)} kg.
              </>
            )}
          </p>
        </div>
      )}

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
        <CardHeader Icon={User} color={C.violeta}>
          Tu perfil
        </CardHeader>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 13 }}>
          <CampoTexto label="Nombre" value={perfil.nombre} onChange={(v) => setPerfil("nombre", v)} placeholder="Tu nombre" />
          <CampoNumero label="Altura" sufijo="cm" min={80} max={250} value={perfil.altura} onChange={(v) => setPerfil("altura", v)} />
          <CampoNumero label="Metabolismo basal" sufijo="kcal" min={800} max={4000} value={perfil.bmr} onChange={(v) => setPerfil("bmr", v)} />
          <CampoNumero label="Edad corporal" sufijo="años" min={5} max={120} value={perfil.edadCorporal} onChange={(v) => setPerfil("edadCorporal", v)} />
        </div>
      </div>

      <div className="glass fade-up" style={{ padding: 20, animationDelay: ".35s" }}>
        <CardHeader Icon={Target} color={C.cyan}>
          Ajustar metas
        </CardHeader>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 13 }}>
          <CampoNumero label="Calorías diarias" sufijo="kcal" min={0} value={metas.kcal} onChange={(v) => setMeta("kcal", v)} />
          <CampoNumero label="Proteína diaria" sufijo="g" min={0} value={metas.proteina} onChange={(v) => setMeta("proteina", v)} />
          <CampoNumero label="Carbohidratos" sufijo="g" min={0} value={metas.carbos} onChange={(v) => setMeta("carbos", v)} />
          <CampoNumero label="Grasas" sufijo="g" min={0} value={metas.grasas} onChange={(v) => setMeta("grasas", v)} />
          <CampoNumero label="Ejercicio diario" sufijo="min" min={0} value={metas.ejercicio} onChange={(v) => setMeta("ejercicio", v)} />
          <CampoNumero label="Agua diaria" sufijo="L" step="0.25" min={0} value={metas.agua} onChange={(v) => setMeta("agua", v)} />
          <CampoNumero label="Pasos diarios" min={0} value={metas.pasos} onChange={(v) => setMeta("pasos", v)} />
          <CampoNumero label="Peso Fase 1" sufijo="kg" step="0.5" min={20} max={400} value={metas.fase1} onChange={(v) => setMeta("fase1", v)} />
          <CampoNumero label="Peso final" sufijo="kg" step="0.5" min={20} max={400} value={metas.pesoFinal} onChange={(v) => setMeta("pesoFinal", v)} />
          <CampoNumero label="Grasa meta" sufijo="%" step="0.5" min={1} max={75} value={metas.grasaMeta} onChange={(v) => setMeta("grasaMeta", v)} />
        </div>
      </div>

      <p style={{ fontSize: 11.5, color: C.tenue, lineHeight: 1.5, margin: "0 4px", textAlign: "center" }}>
        Guía general de entrenamiento y nutrición — ajustala con tu médico o nutricionista si tenés
        alguna condición particular.
      </p>
    </div>
  );
}
