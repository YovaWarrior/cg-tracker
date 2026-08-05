import { describe, expect, it } from "vitest";
import {
  HORIZONTE_DIAS,
  calcularRitmo,
  composicion,
  cumpleMeta,
  delta,
  grasaProyectada,
  macrosDelDia,
  macrosMeta,
  nivelGrasa,
  nivelVisceral,
  pesajesValidos,
  presupuesto,
  promedioPorDiaSemana,
  rachaRegistro,
  resumenPeriodo,
  serieDiaria,
  tendenciaPeso,
} from "../calculos";
import { aISO } from "../fechas";

const semanal = (pesos, desde = "2026-06-03") =>
  pesos.map((peso, i) => {
    const d = new Date(desde + "T12:00:00");
    d.setDate(d.getDate() + i * 7);
    return { fecha: aISO(d), peso };
  });

describe("delta", () => {
  it("devuelve null si a alguno de los dos le falta el dato", () => {
    // Restar directamente convertía null en 0 y pintaba "↑26.7" / "↓12.0"
    expect(delta(26.7, null)).toBe(null);
    expect(delta(null, 12)).toBe(null);
    expect(delta(26.7, "")).toBe(null);
  });

  it("resta cuando ambos existen", () => {
    expect(delta(26.7, 27)).toBeCloseTo(-0.3);
    expect(delta(0, 5)).toBe(-5);
  });
});

describe("niveles", () => {
  it("no clasifica lo que no tiene valor", () => {
    expect(nivelGrasa(null)).toBe(null);
    expect(nivelGrasa("")).toBe(null);
    expect(nivelVisceral(null)).toBe(null);
  });

  it("clasifica los valores presentes", () => {
    expect(nivelGrasa(17).t).toBe("Fitness");
    expect(nivelGrasa(26.7).t).toBe("Alto");
    expect(nivelVisceral(9).t).toBe("En rango");
    expect(nivelVisceral(14).t).toBe("Muy alto");
  });
});

describe("pesajesValidos", () => {
  it("descarta lo inservible y ordena", () => {
    const r = pesajesValidos([
      { fecha: "2026-07-01", peso: 84 },
      { fecha: "2026-06-03", peso: null },
      { fecha: "sin-fecha", peso: 80 },
      { fecha: "2026-06-17", peso: 85.9 },
      null,
    ]);
    expect(r.map((m) => m.fecha)).toEqual(["2026-06-17", "2026-07-01"]);
  });
});

describe("tendenciaPeso", () => {
  it("informa el lapso real, no una semana inventada", () => {
    // Dos pesajes a 156 días: el chip decía "esta semana"
    const t = tendenciaPeso([
      { fecha: "2026-03-01", peso: 92 },
      { fecha: "2026-08-04", peso: 86.1 },
    ]);
    expect(t.dias).toBe(156);
    expect(t.delta).toBeCloseTo(-5.9);
  });

  it("elige el pesaje más cercano a una semana atrás", () => {
    const t = tendenciaPeso(semanal([86.7, 86.1, 85.9, 85.0]));
    expect(t.dias).toBe(7);
    expect(t.delta).toBeCloseTo(-0.9);
  });

  it("no reporta tendencia con un solo pesaje ni con dos del mismo día", () => {
    expect(tendenciaPeso([{ fecha: "2026-06-03", peso: 86.7 }])).toBe(null);
    expect(
      tendenciaPeso([
        { fecha: "2026-06-03", peso: 86.7 },
        { fecha: "2026-06-03", peso: 86.5 },
      ]),
    ).toBe(null);
  });
});

describe("calcularRitmo", () => {
  it("calcula el ritmo semanal por regresión", () => {
    const r = calcularRitmo(semanal([86.7, 86.1, 85.9, 85.0, 84.8]), 80);
    expect(r.ritmoSem).toBeLessThan(0);
    expect(r.pesajes).toBe(5);
  });

  it("no proyecta más allá del horizonte útil", () => {
    // Bajando 0.06 kg/sem la meta caía a 2 años, y se mostraba como fecha concreta
    const r = calcularRitmo(semanal([86.7, 86.64, 86.58, 86.52, 86.46]), 80);
    expect(r.fecha).toBe(null);
    expect(r.lejos).toBe(true);
  });

  it("proyecta dentro del horizonte", () => {
    const r = calcularRitmo(semanal([86.7, 86.1, 85.5, 84.9, 84.3]), 80);
    expect(r.fecha).toBeInstanceOf(Date);
    expect(r.dias).toBeGreaterThan(0);
    expect(r.dias).toBeLessThanOrEqual(HORIZONTE_DIAS);
  });

  it("ignora una meta vacía en vez de proyectar hacia 0 kg", () => {
    // 86 > "" es true: se proyectaba la llegada a pesar cero
    const datos = semanal([86.7, 86.1, 85.5, 84.9, 84.3]);
    expect(calcularRitmo(datos, "").fecha).toBe(null);
    expect(calcularRitmo(datos, null).fecha).toBe(null);
  });

  it("no proyecta si el peso sube o está estancado", () => {
    expect(calcularRitmo(semanal([84, 84.5, 85, 85.5, 86]), 80).fecha).toBe(null);
  });

  it("devuelve null sin datos suficientes o con todos el mismo día", () => {
    expect(calcularRitmo([], 80)).toBe(null);
    expect(calcularRitmo([{ fecha: "2026-06-03", peso: 86 }], 80)).toBe(null);
    expect(
      calcularRitmo(
        [
          { fecha: "2026-06-03", peso: 86 },
          { fecha: "2026-06-03", peso: 85 },
        ],
        80,
      ),
    ).toBe(null);
  });
});

describe("composicion y grasaProyectada", () => {
  it("calcula la masa magra", () => {
    const c = composicion({ peso: 86.1, grasa: 26.7 });
    expect(c.magra).toBeCloseTo(63.11, 1);
    expect(c.kgGrasa).toBeCloseTo(22.99, 1);
  });

  it("no inventa masa magra sin % de grasa", () => {
    expect(composicion({ peso: 86.1 }).magra).toBe(null);
    expect(composicion(null)).toBe(null);
  });

  it("proyecta el % de grasa al peso objetivo conservando masa magra", () => {
    // Reproduce el 18% que antes estaba escrito a mano en el texto del Plan
    expect(grasaProyectada({ peso: 86.1, grasa: 26.7 }, 77)).toBeCloseTo(18.04, 1);
  });

  it("devuelve null si falta algún ingrediente", () => {
    expect(grasaProyectada({ peso: 86.1 }, 77)).toBe(null);
    expect(grasaProyectada({ peso: 86.1, grasa: 26.7 }, "")).toBe(null);
  });
});

describe("presupuesto", () => {
  it("deriva gasto, déficit y ritmo esperado", () => {
    const p = presupuesto({ bmr: 1733 }, { kcal: 1800 });
    expect(p.gasto).toBe(2340);
    expect(p.deficit).toBe(540);
    expect(p.ritmoEsperado).toBeCloseTo(0.49, 2);
  });

  it("sin bmr no inventa un gasto", () => {
    expect(presupuesto({}, { kcal: 1800 })).toBe(null);
  });

  it("sin meta de calorías reporta el gasto pero no un déficit", () => {
    const p = presupuesto({ bmr: 1733 }, { kcal: "" });
    expect(p.gasto).toBe(2340);
    expect(p.deficit).toBe(null);
  });
});

describe("macrosDelDia", () => {
  it("convierte gramos a kcal con 4/4/9", () => {
    const m = macrosDelDia({ proteina: 150, carbos: 165, grasas: 60 });
    // 150*4 + 165*4 + 60*9 = 600 + 660 + 540
    expect(m.kcalMacros).toBe(1800);
    expect(m.completo).toBe(true);
  });

  it("reparte el porcentaje energético entre los tres", () => {
    const m = macrosDelDia({ proteina: 150, carbos: 165, grasas: 60 });
    const porCampo = Object.fromEntries(m.items.map((i) => [i.campo, i.pct]));
    expect(porCampo.proteina).toBeCloseTo(33.3, 1);
    expect(porCampo.carbos).toBeCloseTo(36.7, 1);
    expect(porCampo.grasas).toBeCloseTo(30, 1);
    expect(m.items.reduce((a, i) => a + i.pct, 0)).toBeCloseTo(100, 5);
  });

  it("marca como parcial cuando falta algún macro", () => {
    const m = macrosDelDia({ proteina: 150 });
    expect(m.parcial).toBe(true);
    expect(m.completo).toBe(false);
    expect(m.kcalMacros).toBe(600);
  });

  it("sin datos no inventa kcal", () => {
    expect(macrosDelDia({}).kcalMacros).toBe(null);
    expect(macrosDelDia(null).kcalMacros).toBe(null);
    // "" no es 0: un campo vacío no cuenta como macro registrado
    expect(macrosDelDia({ proteina: "", carbos: "", grasas: "" }).kcalMacros).toBe(null);
  });
});

describe("macrosMeta", () => {
  it("calcula las kcal que implican las metas", () => {
    expect(macrosMeta({ proteina: 150, carbos: 165, grasas: 60 }).kcalMacros).toBe(1800);
  });

  it("devuelve null si falta alguna meta", () => {
    expect(macrosMeta({ proteina: 150, carbos: 165 })).toBe(null);
    expect(macrosMeta({ proteina: 150, carbos: 165, grasas: "" })).toBe(null);
  });
});

describe("serieDiaria", () => {
  const diario = {
    "2026-08-03": { proteina: 120 },
    "2026-08-05": { proteina: 160 },
  };

  it("devuelve un punto por día, incluidos los vacíos", () => {
    const serie = serieDiaria(diario, "proteina", "2026-08-05", 5);
    expect(serie).toHaveLength(5);
    expect(serie.map((p) => p.fecha)).toEqual([
      "2026-08-01",
      "2026-08-02",
      "2026-08-03",
      "2026-08-04",
      "2026-08-05",
    ]);
    // Los huecos quedan en null para que la gráfica los muestre como huecos
    expect(serie.map((p) => p.valor)).toEqual([null, null, 120, null, 160]);
  });

  it("marca qué días tienen algún registro", () => {
    const serie = serieDiaria(diario, "agua", "2026-08-05", 3);
    expect(serie.map((p) => p.registrado)).toEqual([true, false, true]);
    expect(serie.every((p) => p.valor === null)).toBe(true);
  });

  it("tolera entradas inválidas", () => {
    expect(serieDiaria(null, "proteina", "2026-08-05", 3)).toHaveLength(3);
    expect(serieDiaria({}, "proteina", "no-es-fecha", 3)).toEqual([]);
    expect(serieDiaria({}, "proteina", "2026-08-05", 0)).toEqual([]);
  });
});

describe("resumenPeriodo", () => {
  const serie = [
    { fecha: "2026-08-01", valor: 100 },
    { fecha: "2026-08-02", valor: null },
    { fecha: "2026-08-03", valor: 200 },
    { fecha: "2026-08-04", valor: 150 },
  ];

  it("promedia solo los días con dato", () => {
    const r = resumenPeriodo(serie, 150);
    expect(r.promedio).toBe(150);
    expect(r.dias).toBe(3);
    expect(r.diasPeriodo).toBe(4);
    expect(r.maximo).toBe(200);
    expect(r.minimo).toBe(100);
  });

  it("cuenta cumplimiento sobre los días registrados", () => {
    const r = resumenPeriodo(serie, 150);
    expect(r.cumplidos).toBe(2); // 200 y 150
    expect(r.pctCumplimiento).toBeCloseTo(66.7, 1);
  });

  it("sin meta no inventa cumplimiento", () => {
    const r = resumenPeriodo(serie, null);
    expect(r.cumplidos).toBe(null);
    expect(r.pctCumplimiento).toBe(null);
  });

  it("devuelve null si no hay ningún dato", () => {
    expect(resumenPeriodo([{ fecha: "2026-08-01", valor: null }], 150)).toBe(null);
    expect(resumenPeriodo([], 150)).toBe(null);
  });
});

describe("promedioPorDiaSemana", () => {
  it("agrupa por día de la semana", () => {
    // 2026-08-03 es lunes, 2026-08-10 el lunes siguiente
    const r = promedioPorDiaSemana([
      { fecha: "2026-08-03", valor: 100 },
      { fecha: "2026-08-10", valor: 200 },
      { fecha: "2026-08-04", valor: 50 },
    ]);
    expect(r[1].promedio).toBe(150); // lunes
    expect(r[1].dias).toBe(2);
    expect(r[2].promedio).toBe(50); // martes
    expect(r[0].promedio).toBe(null); // domingo, sin datos
  });
});

describe("rachaRegistro", () => {
  it("cuenta días consecutivos hacia atrás", () => {
    const diario = {
      "2026-08-05": { agua: 2 },
      "2026-08-04": { proteina: 100 },
      "2026-08-03": { kcal: 1800 },
    };
    expect(rachaRegistro(diario, "2026-08-05")).toBe(3);
  });

  it("un hoy vacío no corta la racha de ayer", () => {
    const diario = { "2026-08-04": { agua: 2 }, "2026-08-03": { agua: 2 } };
    expect(rachaRegistro(diario, "2026-08-05")).toBe(2);
  });

  it("un hueco intermedio sí la corta", () => {
    const diario = { "2026-08-05": { agua: 2 }, "2026-08-03": { agua: 2 } };
    expect(rachaRegistro(diario, "2026-08-05")).toBe(1);
  });

  it("los registros vacíos o en cero no cuentan", () => {
    expect(rachaRegistro({ "2026-08-05": {} }, "2026-08-05")).toBe(0);
    expect(rachaRegistro({ "2026-08-05": { agua: 0 } }, "2026-08-05")).toBe(0);
    expect(rachaRegistro({ "2026-08-05": { agua: "" } }, "2026-08-05")).toBe(0);
    expect(rachaRegistro(null, "2026-08-05")).toBe(0);
  });
});

describe("cumpleMeta", () => {
  it("un mínimo se cumple alcanzándolo o pasándolo", () => {
    expect(cumpleMeta(150, 150, "minimo")).toBe(true);
    expect(cumpleMeta(160, 150, "minimo")).toBe(true);
    expect(cumpleMeta(140, 150, "minimo")).toBe(false);
  });

  it("un techo se cumple quedándose por debajo", () => {
    // Calorías: superar la meta NO es cumplirla — medirlo como mínimo
    // daba por buenos justo los días en que te pasaste
    expect(cumpleMeta(1700, 1800, "techo")).toBe(true);
    expect(cumpleMeta(1800, 1800, "techo")).toBe(true);
    expect(cumpleMeta(2100, 1800, "techo")).toBe(false);
  });

  it("un objetivo se cumple dentro del margen, por arriba o por abajo", () => {
    expect(cumpleMeta(165, 165, "objetivo")).toBe(true);
    expect(cumpleMeta(150, 165, "objetivo")).toBe(true); // −9%
    expect(cumpleMeta(180, 165, "objetivo")).toBe(true); // +9%
    expect(cumpleMeta(120, 165, "objetivo")).toBe(false); // −27%
    expect(cumpleMeta(220, 165, "objetivo")).toBe(false); // +33%
  });

  it("sin valor o sin meta devuelve null", () => {
    expect(cumpleMeta(null, 150, "minimo")).toBe(null);
    expect(cumpleMeta(150, null, "minimo")).toBe(null);
    expect(cumpleMeta(150, "", "minimo")).toBe(null);
    expect(cumpleMeta(150, 0, "minimo")).toBe(null);
  });
});

describe("resumenPeriodo con tipo de meta", () => {
  const serie = [
    { fecha: "2026-08-01", valor: 1600 },
    { fecha: "2026-08-02", valor: 1750 },
    { fecha: "2026-08-03", valor: 2200 },
    { fecha: "2026-08-04", valor: 2400 },
  ];

  it("cuenta al revés según sea techo o mínimo", () => {
    expect(resumenPeriodo(serie, 1800, "techo").cumplidos).toBe(2); // 1600 y 1750
    expect(resumenPeriodo(serie, 1800, "minimo").cumplidos).toBe(2); // 2200 y 2400
  });

  it("por defecto trata la meta como un mínimo", () => {
    expect(resumenPeriodo(serie, 1800).cumplidos).toBe(2);
  });
});
