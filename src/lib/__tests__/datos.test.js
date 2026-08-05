import { describe, expect, it } from "vitest";
import { fusionarDatos, normalizarDatos } from "../datos";
import { DATOS_INICIALES } from "../constantes";

describe("normalizarDatos", () => {
  it("respeta un historial vacío en vez de resucitar el inicial", () => {
    // Borrar la última medición guardaba [], y el fallback las hacía reaparecer
    const datos = normalizarDatos({ cuerpo: [] });
    expect(datos.cuerpo).toEqual([]);
  });

  it("usa el inicial solo cuando el campo no existe", () => {
    expect(normalizarDatos({}).cuerpo).toEqual(DATOS_INICIALES.cuerpo);
  });

  it("ordena las mediciones por fecha", () => {
    const datos = normalizarDatos({
      cuerpo: [
        { fecha: "2026-07-01", peso: 84 },
        { fecha: "2026-06-03", peso: 86.7 },
        { fecha: "2026-06-17", peso: 85.9 },
      ],
    });
    expect(datos.cuerpo.map((m) => m.fecha)).toEqual(["2026-06-03", "2026-06-17", "2026-07-01"]);
  });

  it("completa perfil y metas faltantes sin pisar lo guardado", () => {
    const datos = normalizarDatos({ metas: { kcal: 2000 } });
    expect(datos.metas.kcal).toBe(2000);
    expect(datos.metas.proteina).toBe(DATOS_INICIALES.metas.proteina);
  });

  it("tolera basura", () => {
    expect(normalizarDatos(null)).toBe(DATOS_INICIALES);
    expect(normalizarDatos("texto")).toBe(DATOS_INICIALES);
    expect(normalizarDatos({ diario: "no-es-objeto" }).diario).toEqual({});
  });
});

describe("fusionarDatos", () => {
  const local = {
    perfil: { nombre: "Local" },
    metas: { kcal: 1800 },
    cuerpo: [{ fecha: "2026-07-01", peso: 84.8 }],
    diario: { "2026-07-01": { kcal: 1500 } },
  };
  const remoto = {
    perfil: { nombre: "Remoto", altura: 176 },
    metas: { kcal: 2000, proteina: 150 },
    cuerpo: [{ fecha: "2026-06-24", peso: 85 }],
    diario: { "2026-06-24": { kcal: 1700 }, "2026-07-01": { proteina: 120 } },
  };

  it("conserva lo local en conflicto", () => {
    const r = fusionarDatos(local, remoto);
    expect(r.metas.kcal).toBe(1800);
    expect(r.perfil.nombre).toBe("Local");
  });

  it("suma lo que el otro dispositivo agregó en otras claves", () => {
    const r = fusionarDatos(local, remoto);
    expect(r.metas.proteina).toBe(150);
    expect(r.perfil.altura).toBe(176);
    expect(r.cuerpo.map((m) => m.fecha)).toEqual(["2026-06-24", "2026-07-01"]);
    expect(r.diario["2026-06-24"].kcal).toBe(1700);
  });

  it("fusiona los campos dentro de un mismo día", () => {
    const r = fusionarDatos(local, remoto);
    expect(r.diario["2026-07-01"]).toEqual({ proteina: 120, kcal: 1500 });
  });

  it("tolera que falte alguno de los lados", () => {
    expect(fusionarDatos(null, remoto)).toBe(remoto);
    expect(fusionarDatos(local, null)).toBe(local);
  });
});
