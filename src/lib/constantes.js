// Paleta y datos base del tracker
export const STORAGE_KEY = "carlos-fit-tracker-v1";

export const C = {
  bg: "#030303",
  rosa: "#fb7185",
  rojo: "#f43f5e",
  verde: "#a3e635",
  cyan: "#22d3ee",
  indigo: "#818cf8",
  violeta: "#a78bfa",
  ambar: "#fbbf24",
  txt: "#fafafa",
  sub: "rgba(255,255,255,0.55)",
  tenue: "rgba(255,255,255,0.35)",
  card: "rgba(255,255,255,0.035)",
  borde: "rgba(255,255,255,0.08)",
};

export const DATOS_INICIALES = {
  perfil: { nombre: "Carlos", altura: 176, bmr: 1733, edadCorporal: 21 },
  metas: {
    kcal: 1800,
    proteina: 150,
    agua: 3,
    ejercicio: 30,
    pasos: 8000,
    fase1: 80,
    pesoFinal: 77,
    grasaMeta: 18,
    visceralMeta: 9,
  },
  cuerpo: [
    { fecha: "2026-06-03", peso: 86.7, grasa: 27, visceral: 14, musculo: 60 },
    { fecha: "2026-06-09", peso: 86.1, grasa: 26.7, visceral: 13, musculo: 59.8, score: 78, fc: 84 },
  ],
  diario: {},
};
