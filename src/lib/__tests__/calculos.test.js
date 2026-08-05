import { describe, expect, it } from "vitest";
import {
  HORIZONTE_DIAS,
  calcularRitmo,
  composicion,
  delta,
  grasaProyectada,
  nivelGrasa,
  nivelVisceral,
  pesajesValidos,
  presupuesto,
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
