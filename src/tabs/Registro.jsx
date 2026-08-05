// Pestaña "Registro": hábitos del día + medición de báscula
import { useEffect, useMemo, useRef, useState } from "react";
import { ClipboardList, Minus, Plus, Utensils, Weight } from "lucide-react";
import { C, LIMITES } from "../lib/constantes";
import { esNumero, fmt1, fmtEntero, numeroONulo } from "../lib/fechas";
import { macrosDelDia } from "../lib/calculos";
import { BotonAjuste, CampoNumero, CardHeader, Chip, TituloGradiente } from "../components/ui";

const CAMPOS_MEDICION = ["peso", "grasa", "visceral", "musculo"];

/**
 * Valida los campos de báscula. El peso es obligatorio; el resto es opcional
 * pero, si viene, tiene que ser plausible: un 0 o un 900 envenena el ritmo, la
 * proyección y el dominio de las gráficas de una sola vez.
 */
function validarMedicion(form) {
  const errores = {};
  CAMPOS_MEDICION.forEach((campo) => {
    const crudo = form[campo];
    const limite = LIMITES[campo];
    if (crudo === "" || crudo == null) {
      if (campo === "peso") errores.peso = "Ingresá tu peso para guardar la medición.";
      return;
    }
    const valor = numeroONulo(crudo);
    if (valor == null) {
      errores[campo] = limite.etiqueta + " no es un número válido.";
    } else if (valor < limite.min || valor > limite.max) {
      errores[campo] = limite.etiqueta + " debe estar entre " + limite.min + " y " + limite.max + ".";
    }
  });
  return errores;
}

function valorInicial(medicion, campo) {
  return medicion && medicion[campo] != null ? medicion[campo] : "";
}

/**
 * Formulario de báscula. Se monta con `key={fecha}`, así que el estado inicial
 * sale de la medición de ese día sin necesidad de un efecto de sincronización
 * — el que había se disparaba con cada snapshot remoto y borraba lo tecleado.
 */
function FormBascula({ fecha, medicionExistente, guardarMedicion }) {
  const [form, setForm] = useState(() => ({
    peso: valorInicial(medicionExistente, "peso"),
    grasa: valorInicial(medicionExistente, "grasa"),
    visceral: valorInicial(medicionExistente, "visceral"),
    musculo: valorInicial(medicionExistente, "musculo"),
  }));
  const [guardado, setGuardado] = useState(false);
  const [tocado, setTocado] = useState(false);

  const errores = useMemo(() => validarMedicion(form), [form]);
  const hayErrores = Object.keys(errores).length > 0;
  const verError = (campo) => (tocado ? errores[campo] : null);
  const campo = (nombre) => ({
    value: form[nombre],
    error: verError(nombre),
    min: LIMITES[nombre].min,
    max: LIMITES[nombre].max,
    onChange: (v) => setForm((f) => ({ ...f, [nombre]: v })),
  });

  const onGuardar = () => {
    setTocado(true);
    if (hayErrores) return;
    guardarMedicion({
      // Se preservan los campos que el formulario no edita (score, fc, …);
      // reconstruir el objeto desde cero los borraba en cada corrección.
      ...(medicionExistente || {}),
      fecha,
      peso: Number(form.peso),
      grasa: numeroONulo(form.grasa),
      visceral: numeroONulo(form.visceral),
      musculo: numeroONulo(form.musculo),
    });
    setGuardado(true);
    setTimeout(() => setGuardado(false), 2200);
  };

  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 13 }}>
        <CampoNumero label="Peso" sufijo="kg" step="0.1" placeholder="86.1" {...campo("peso")} />
        <CampoNumero label="Grasa corporal" sufijo="%" step="0.1" placeholder="26.7" {...campo("grasa")} />
        <CampoNumero label="Grasa visceral" step="0.5" placeholder="13" {...campo("visceral")} />
        <CampoNumero label="Masa muscular" sufijo="kg" step="0.1" placeholder="59.8" {...campo("musculo")} />
      </div>
      {esNumero(medicionExistente && medicionExistente.score) && (
        <div style={{ marginTop: 12, fontSize: 12, color: C.tenue, lineHeight: 1.5 }}>
          Esta medición guarda además {medicionExistente.score} pts corporales
          {esNumero(medicionExistente.fc) ? " y " + medicionExistente.fc + " ppm" : ""}; al actualizarla se
          conservan.
        </div>
      )}
      <button
        onClick={onGuardar}
        disabled={tocado && hayErrores}
        style={{
          marginTop: 16,
          width: "100%",
          padding: "13px 16px",
          borderRadius: 16,
          border: "none",
          fontSize: 14.5,
          fontWeight: 700,
          color: "#0a0a0a",
          background: "linear-gradient(to right, #c7d2fe, #fda4af)",
          opacity: tocado && hayErrores ? 0.4 : 1,
        }}
      >
        {guardado ? "Medición guardada ✓" : medicionExistente ? "Actualizar medición" : "Guardar medición"}
      </button>
    </>
  );
}

export default function Registro({ data, setDiario, guardarMedicion, hoy }) {
  const [fecha, setFecha] = useState(hoy);
  // El `|| {}` crearía un objeto nuevo en cada render y recalcularía los macros de más
  const dia = useMemo(() => data.diario[fecha] || {}, [data.diario, fecha]);
  const medicionExistente = data.cuerpo.find((m) => m.fecha === fecha);
  const hoyPrevio = useRef(hoy);

  // Si cambia el día con la app abierta, el selector sigue al nuevo día (salvo
  // que se esté editando una fecha pasada a propósito).
  useEffect(() => {
    if (hoyPrevio.current === hoy) return;
    const anterior = hoyPrevio.current;
    hoyPrevio.current = hoy;
    setFecha((f) => (f === anterior ? hoy : f));
  }, [hoy]);

  const set = (campo, valor) => setDiario(fecha, campo, valor);
  const agua = numeroONulo(dia.agua) || 0;
  const macros = useMemo(() => macrosDelDia(dia), [dia]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="fade-up">
        <TituloGradiente size={28}>Registro del día</TituloGradiente>
        <div style={{ marginTop: 12, maxWidth: 230 }}>
          <input type="date" value={fecha} max={hoy} onChange={(e) => setFecha(e.target.value)} />
        </div>
      </div>

      <div className="glass fade-up" style={{ padding: 20, animationDelay: ".06s" }}>
        <CardHeader
          Icon={Utensils}
          color={C.rosa}
          extra={
            macros.kcalMacros != null ? (
              <Chip color={C.indigo}>{fmtEntero(macros.kcalMacros)} kcal en macros</Chip>
            ) : null
          }
        >
          Comida del día
        </CardHeader>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 13 }}>
          <CampoNumero
            label="Calorías"
            sufijo="kcal"
            min={0}
            value={dia.kcal}
            onChange={(v) => set("kcal", v)}
            placeholder="1800"
          />
          <CampoNumero
            label="Proteína"
            sufijo="g"
            min={0}
            value={dia.proteina}
            onChange={(v) => set("proteina", v)}
            placeholder="150"
          />
          <CampoNumero
            label="Carbohidratos"
            sufijo="g"
            min={0}
            value={dia.carbos}
            onChange={(v) => set("carbos", v)}
            placeholder="165"
          />
          <CampoNumero
            label="Grasas"
            sufijo="g"
            min={0}
            value={dia.grasas}
            onChange={(v) => set("grasas", v)}
            placeholder="60"
          />
        </div>
        <div style={{ marginTop: 10, fontSize: 11.5, color: C.tenue, lineHeight: 1.5 }}>
          Proteína y carbohidratos aportan 4 kcal por gramo; las grasas, 9. Si registrás los tres, el
          tracker calcula solo las calorías y te avisa cuando no cuadran con lo que anotaste.
        </div>
      </div>

      <div className="glass fade-up" style={{ padding: 20, animationDelay: ".09s" }}>
        <CardHeader Icon={ClipboardList} color={C.indigo}>
          Actividad y agua
        </CardHeader>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 13 }}>
          <CampoNumero
            label="Ejercicio"
            sufijo="min"
            min={0}
            value={dia.ejercicio}
            onChange={(v) => set("ejercicio", v)}
            placeholder="30"
          />
          <CampoNumero
            label="Pasos"
            min={0}
            value={dia.pasos}
            onChange={(v) => set("pasos", v)}
            placeholder="8000"
          />
        </div>
        <div style={{ marginTop: 18 }}>
          <span
            style={{ display: "block", fontSize: 12, color: C.sub, marginBottom: 8, fontWeight: 600 }}
          >
            Agua
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <BotonAjuste
              color={C.cyan}
              onClick={() => set("agua", Math.max(0, Math.round((agua - 0.25) * 100) / 100))}
            >
              <Minus size={18} />
            </BotonAjuste>
            <div style={{ textAlign: "center", minWidth: 86 }}>
              <span
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  fontFamily: "'Archivo', system-ui, sans-serif",
                  color: C.cyan,
                }}
              >
                {fmt1(agua)}
              </span>
              <span style={{ fontSize: 13, color: C.sub }}> L</span>
            </div>
            <BotonAjuste color={C.cyan} onClick={() => set("agua", Math.round((agua + 0.25) * 100) / 100)}>
              <Plus size={18} />
            </BotonAjuste>
            <span style={{ fontSize: 12, color: C.tenue }}>+0.25 L por vaso grande</span>
          </div>
        </div>
      </div>

      <div className="glass fade-up" style={{ padding: 20, animationDelay: ".12s" }}>
        <CardHeader
          Icon={Weight}
          color={C.rosa}
          extra={medicionExistente ? <Chip color={C.verde}>Registrado ✓</Chip> : null}
        >
          Báscula · composición
        </CardHeader>
        <FormBascula
          key={fecha}
          fecha={fecha}
          medicionExistente={medicionExistente}
          guardarMedicion={guardarMedicion}
        />
        <div style={{ marginTop: 10, fontSize: 12, color: C.tenue, lineHeight: 1.5 }}>
          Pesate 1–2 veces por semana, en ayunas y a la misma hora. El día a día engaña; la tendencia no.
        </div>
      </div>
    </div>
  );
}
