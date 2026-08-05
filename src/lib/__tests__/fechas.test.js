import { describe, expect, it } from "vitest";
import {
  aFecha,
  diasEntre,
  esNumero,
  etiquetaLapso,
  fechaLarga,
  fmt1,
  fmtEntero,
  hoyISO,
  numeroONulo,
} from "../fechas";

describe("esNumero / numeroONulo", () => {
  it("rechaza los vacíos que se coaccionan a 0", () => {
    // isNaN("") es false: la comprobación ingenua imprimía "0" donde no había dato
    expect(esNumero("")).toBe(false);
    expect(esNumero(null)).toBe(false);
    expect(esNumero(undefined)).toBe(false);
    expect(esNumero(NaN)).toBe(false);
    expect(esNumero(true)).toBe(false);
  });

  it("acepta números y strings numéricos, incluido el 0", () => {
    expect(esNumero(0)).toBe(true);
    expect(esNumero(-1.5)).toBe(true);
    expect(esNumero("26.7")).toBe(true);
  });

  it("normaliza a número o a null, nunca a NaN", () => {
    expect(numeroONulo("")).toBe(null);
    expect(numeroONulo("abc")).toBe(null);
    expect(numeroONulo("77")).toBe(77);
  });
});

describe("formato", () => {
  it("muestra em-dash cuando no hay valor", () => {
    expect(fmt1("")).toBe("—");
    expect(fmt1(null)).toBe("—");
    // Antes fmtEntero("") imprimía "0"
    expect(fmtEntero("")).toBe("—");
    expect(fmtEntero(null)).toBe("—");
  });

  it("formatea los valores presentes", () => {
    expect(fmt1(86.14)).toBe("86.1");
    expect(fmtEntero(1800)).toContain("1");
    expect(fmtEntero(0)).toBe("0");
  });
});

describe("fechas", () => {
  it("interpreta el ISO al mediodía local, sin correrse de día", () => {
    const d = aFecha("2026-06-09");
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(5);
    expect(d.getDate()).toBe(9);
  });

  it("acepta Date y timestamp además del ISO", () => {
    const ms = aFecha("2026-06-09").getTime();
    expect(aFecha(ms).getDate()).toBe(9);
    expect(aFecha(new Date(ms)).getDate()).toBe(9);
  });

  it("devuelve null ante entradas inválidas", () => {
    expect(aFecha("no-es-fecha")).toBe(null);
    expect(aFecha(null)).toBe(null);
    expect(diasEntre("nada", "2026-06-09")).toBe(null);
  });

  it("cuenta días completos entre fechas", () => {
    expect(diasEntre("2026-06-03", "2026-06-09")).toBe(6);
    expect(diasEntre("2026-06-09", "2026-06-03")).toBe(-6);
    expect(diasEntre("2026-03-01", "2026-08-04")).toBe(156);
  });

  it("hoyISO devuelve el día local en formato ISO", () => {
    expect(hoyISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("fechaLarga", () => {
  it("incluye el año cuando la fecha no cae en el año en curso", () => {
    // Una proyección a 2028 sin año se lee como si fuera este julio
    expect(fechaLarga("2028-07-24", "2026-08-05")).toContain("2028");
  });

  it("omite el año dentro del año en curso", () => {
    expect(fechaLarga("2026-09-25", "2026-08-05")).not.toContain("2026");
  });
});

describe("etiquetaLapso", () => {
  it("nombra el lapso con la unidad que le corresponde", () => {
    expect(etiquetaLapso(1)).toBe("desde ayer");
    expect(etiquetaLapso(7)).toBe("en 7 días");
    expect(etiquetaLapso(14)).toBe("en 2 semanas");
    // 156 días jamás debe leerse como "esta semana"
    expect(etiquetaLapso(156)).toBe("en 5 meses");
  });
});
