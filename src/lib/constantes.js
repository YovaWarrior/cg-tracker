// Paleta, datos base y límites de validación del tracker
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

/** Multiplicador sobre el metabolismo basal para estimar el gasto diario */
export const FACTOR_ACTIVIDAD = 1.35;

/** Equivalencia energética aproximada de 1 kg de grasa corporal */
export const KCAL_POR_KG_GRASA = 7700;

/**
 * Energía por gramo de cada macronutriente (factores de Atwood).
 * `grasas` y `carbos` en el diario son gramos consumidos — distinto de
 * `grasa` en una medición de báscula, que es el % de grasa corporal.
 */
export const KCAL_POR_GRAMO = { proteina: 4, carbos: 4, grasas: 9 };

/** Orden y presentación de los macros en la UI */
export const MACROS = [
  { campo: "proteina", label: "Proteína", color: C.rosa },
  { campo: "carbos", label: "Carbohidratos", color: C.ambar },
  { campo: "grasas", label: "Grasas", color: C.violeta },
];

/**
 * Rangos plausibles para una medición de báscula. Fuera de esto es un error de
 * tecleo, y un solo dato absurdo contamina el ritmo, la proyección y las gráficas.
 */
export const LIMITES = {
  peso: { min: 20, max: 400, etiqueta: "El peso" },
  grasa: { min: 1, max: 75, etiqueta: "La grasa corporal" },
  visceral: { min: 1, max: 60, etiqueta: "La grasa visceral" },
  musculo: { min: 10, max: 200, etiqueta: "La masa muscular" },
};

/**
 * Estado inicial de una cuenta nueva. El historial arranca vacío a propósito:
 * inyectar mediciones de ejemplo las vuelve indistinguibles de las reales.
 */
export const DATOS_INICIALES = {
  perfil: { nombre: "", altura: null, bmr: null, edadCorporal: null },
  metas: {
    kcal: 1800,
    proteina: 150,
    carbos: 165,
    grasas: 60,
    agua: 3,
    ejercicio: 30,
    pasos: 8000,
    fase1: 80,
    pesoFinal: 77,
    grasaMeta: 18,
    visceralMeta: 9,
  },
  cuerpo: [],
  diario: {},
};
