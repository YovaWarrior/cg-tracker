// Pestaña "Registro": hábitos del día + medición de báscula
import { useEffect, useState } from "react";
import { ClipboardList, Minus, Plus, Weight } from "lucide-react";
import { C } from "../lib/constantes";
import { fmt1 } from "../lib/fechas";
import { BotonAjuste, CampoNumero, CardHeader, Chip, TituloGradiente } from "../components/ui";

export default function Registro({ data, setDiario, guardarMedicion, hoy }) {
  const [fecha, setFecha] = useState(hoy);
  const dia = data.diario[fecha] || {};
  const medicionExistente = data.cuerpo.find((m) => m.fecha === fecha);
  const [form, setForm] = useState({ peso: "", grasa: "", visceral: "", musculo: "" });
  const [guardado, setGuardado] = useState(false);

  useEffect(() => {
    const m = data.cuerpo.find((x) => x.fecha === fecha);
    setForm({
      peso: m && m.peso != null ? m.peso : "",
      grasa: m && m.grasa != null ? m.grasa : "",
      visceral: m && m.visceral != null ? m.visceral : "",
      musculo: m && m.musculo != null ? m.musculo : "",
    });
  }, [fecha, data.cuerpo]);

  const set = (campo, valor) => setDiario(fecha, campo, valor);
  const agua = dia.agua || 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="fade-up">
        <TituloGradiente size={28}>Registro del día</TituloGradiente>
        <div style={{ marginTop: 12, maxWidth: 230 }}>
          <input type="date" value={fecha} max={hoy} onChange={(e) => setFecha(e.target.value)} />
        </div>
      </div>

      <div className="glass fade-up" style={{ padding: 20, animationDelay: ".06s" }}>
        <CardHeader Icon={ClipboardList} color={C.indigo}>
          Hábitos diarios
        </CardHeader>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 13 }}>
          <CampoNumero
            label="Calorías"
            sufijo="kcal"
            value={dia.kcal}
            onChange={(v) => set("kcal", v)}
            placeholder="1800"
          />
          <CampoNumero
            label="Proteína"
            sufijo="g"
            value={dia.proteina}
            onChange={(v) => set("proteina", v)}
            placeholder="150"
          />
          <CampoNumero
            label="Ejercicio"
            sufijo="min"
            value={dia.ejercicio}
            onChange={(v) => set("ejercicio", v)}
            placeholder="30"
          />
          <CampoNumero
            label="Pasos"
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
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 13 }}>
          <CampoNumero
            label="Peso"
            sufijo="kg"
            step="0.1"
            value={form.peso}
            onChange={(v) => setForm((f) => ({ ...f, peso: v }))}
            placeholder="86.1"
          />
          <CampoNumero
            label="Grasa corporal"
            sufijo="%"
            step="0.1"
            value={form.grasa}
            onChange={(v) => setForm((f) => ({ ...f, grasa: v }))}
            placeholder="26.7"
          />
          <CampoNumero
            label="Grasa visceral"
            step="0.5"
            value={form.visceral}
            onChange={(v) => setForm((f) => ({ ...f, visceral: v }))}
            placeholder="13"
          />
          <CampoNumero
            label="Masa muscular"
            sufijo="kg"
            step="0.1"
            value={form.musculo}
            onChange={(v) => setForm((f) => ({ ...f, musculo: v }))}
            placeholder="59.8"
          />
        </div>
        <button
          onClick={() => {
            if (form.peso === "" || form.peso == null) return;
            guardarMedicion({
              fecha,
              peso: Number(form.peso),
              grasa: form.grasa === "" ? null : Number(form.grasa),
              visceral: form.visceral === "" ? null : Number(form.visceral),
              musculo: form.musculo === "" ? null : Number(form.musculo),
            });
            setGuardado(true);
            setTimeout(() => setGuardado(false), 2200);
          }}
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
            opacity: form.peso === "" ? 0.4 : 1,
          }}
        >
          {guardado ? "Medición guardada ✓" : medicionExistente ? "Actualizar medición" : "Guardar medición"}
        </button>
        <div style={{ marginTop: 10, fontSize: 12, color: C.tenue, lineHeight: 1.5 }}>
          Pesate 1–2 veces por semana, en ayunas y a la misma hora. El día a día engaña; la tendencia no.
        </div>
      </div>
    </div>
  );
}
