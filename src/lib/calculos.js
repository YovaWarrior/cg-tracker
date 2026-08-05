// Lógica del coach: niveles, ritmo de pérdida y tips contextuales
import {
  Award,
  Dumbbell,
  Footprints,
  Heart,
  Moon,
  Target,
  TrendingDown,
  Utensils,
  Zap,
} from "lucide-react";
import { C, FACTOR_ACTIVIDAD, KCAL_POR_GRAMO, KCAL_POR_KG_GRASA, MACROS } from "./constantes";
import { aFecha, aISO, diasEntre, esNumero, fmt1, numeroONulo } from "./fechas";

/**
 * Horizonte máximo de una proyección lineal. Más allá de ~13 meses la
 * extrapolación de una pendiente reciente no dice nada útil, y mostrarla como
 * fecha concreta se lee como una promesa.
 */
export const HORIZONTE_DIAS = 400;

/** Cuántos pesajes entran en la regresión del ritmo */
export const VENTANA_RITMO = 5;

export function nivelGrasa(grasa) {
  if (!esNumero(grasa)) return null;
  if (grasa < 18) return { t: "Fitness", c: C.verde };
  if (grasa < 25) return { t: "Promedio", c: C.cyan };
  return { t: "Alto", c: C.ambar };
}

export function nivelVisceral(visceral) {
  if (!esNumero(visceral)) return null;
  if (visceral <= 9) return { t: "En rango", c: C.verde };
  if (visceral <= 12) return { t: "Alto", c: C.ambar };
  return { t: "Muy alto", c: C.rojo };
}

/**
 * Diferencia entre dos métricas, o null si a alguna le falta el dato.
 * Restar directamente convierte null en 0 y pinta subidas o bajadas que nunca
 * ocurrieron (26.7 − null = "↑26.7").
 */
export function delta(actual, anterior) {
  return esNumero(actual) && esNumero(anterior) ? Number(actual) - Number(anterior) : null;
}

/** Pesajes utilizables (fecha válida y peso numérico), ordenados cronológicamente */
export function pesajesValidos(cuerpo) {
  return (cuerpo || [])
    .filter((m) => m && aFecha(m.fecha) && esNumero(m.peso))
    .slice()
    .sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
}

/** Masa magra y kg de grasa de una medición, cuando hay con qué calcularlos */
export function composicion(medicion) {
  if (!medicion || !esNumero(medicion.peso)) return null;
  const peso = Number(medicion.peso);
  const grasa = numeroONulo(medicion.grasa);
  if (grasa == null) return { peso, magra: null, kgGrasa: null };
  const kgGrasa = (peso * grasa) / 100;
  return { peso, magra: peso - kgGrasa, kgGrasa };
}

/** % de grasa al que llegarías con `pesoObjetivo` si conservás la masa magra actual */
export function grasaProyectada(medicion, pesoObjetivo) {
  const comp = composicion(medicion);
  const objetivo = numeroONulo(pesoObjetivo);
  if (!comp || comp.magra == null || objetivo == null || objetivo <= 0) return null;
  const pct = ((objetivo - comp.magra) / objetivo) * 100;
  return pct > 0 && pct < 100 ? pct : null;
}

/** Gasto diario estimado, déficit y ritmo teórico que ese déficit produce */
export function presupuesto(perfil, metas) {
  const bmr = numeroONulo(perfil && perfil.bmr);
  const kcal = numeroONulo(metas && metas.kcal);
  if (bmr == null) return null;
  const gasto = Math.round(bmr * FACTOR_ACTIVIDAD);
  if (kcal == null) return { gasto, deficit: null, ritmoEsperado: null };
  const deficit = gasto - kcal;
  return { gasto, deficit, ritmoEsperado: (deficit * 7) / KCAL_POR_KG_GRASA };
}

/**
 * Cambio de peso contra el pesaje más cercano a `dias` atrás, informando el
 * lapso real que abarca. Comparar sin más los dos últimos pesajes etiqueta como
 * "esta semana" cualquier cosa, desde dos pesadas del mismo día hasta 5 meses.
 */
export function tendenciaPeso(cuerpo, dias = 7) {
  const pesajes = pesajesValidos(cuerpo);
  if (pesajes.length < 2) return null;
  const ultimo = pesajes[pesajes.length - 1];
  let base = null;
  for (let i = pesajes.length - 2; i >= 0; i--) {
    base = pesajes[i];
    if (diasEntre(pesajes[i].fecha, ultimo.fecha) >= dias) break;
  }
  const lapso = diasEntre(base.fecha, ultimo.fecha);
  // Dos pesajes del mismo día no describen una tendencia
  if (!lapso || lapso <= 0) return null;
  return { delta: ultimo.peso - base.peso, dias: lapso, desde: base.fecha, hasta: ultimo.fecha };
}

/**
 * Regresión lineal sobre los últimos pesajes.
 * Devuelve ritmo semanal y, si la bajada sostiene, fecha estimada de llegada a
 * la meta. `lejos` marca las proyecciones que caen fuera del horizonte útil.
 */
export function calcularRitmo(cuerpo, metaKg) {
  const pesajes = pesajesValidos(cuerpo);
  const ultimos = pesajes.slice(-VENTANA_RITMO);
  if (ultimos.length < 2) return null;
  const t0 = aFecha(ultimos[0].fecha).getTime();
  const xs = ultimos.map((m) => (aFecha(m.fecha).getTime() - t0) / 864e5);
  const ys = ultimos.map((m) => Number(m.peso));
  const n = xs.length;
  const sx = xs.reduce((a, b) => a + b, 0);
  const sy = ys.reduce((a, b) => a + b, 0);
  const sxy = xs.reduce((a, x, i) => a + x * ys[i], 0);
  const sxx = xs.reduce((a, x) => a + x * x, 0);
  const den = n * sxx - sx * sx;
  // Todos los pesajes el mismo día: no hay pendiente que calcular
  if (den === 0) return null;
  const pendiente = (n * sxy - sx * sy) / den; // kg por día
  const meta = numeroONulo(metaKg);
  const ultimo = ultimos[ultimos.length - 1];
  let fecha = null;
  let dias = null;
  let lejos = false;
  if (pendiente < -0.005 && meta != null && ultimo.peso > meta) {
    const proyectados = Math.round((meta - ultimo.peso) / pendiente);
    if (proyectados > 0 && proyectados <= HORIZONTE_DIAS) {
      dias = proyectados;
      fecha = new Date(aFecha(ultimo.fecha).getTime() + proyectados * 864e5);
    } else if (proyectados > HORIZONTE_DIAS) {
      lejos = true;
    }
  }
  return { ritmoSem: pendiente * 7, dias, fecha, lejos, pesajes: ultimos.length };
}

/**
 * Macros del día: gramos, energía que aporta cada uno y su reparto.
 * Ojo con los nombres: `grasas` en el diario son gramos comidos, mientras que
 * `grasa` en una medición de báscula es el porcentaje de grasa corporal.
 */
export function macrosDelDia(dia) {
  const registro = dia || {};
  const items = MACROS.map((macro) => {
    const gramos = numeroONulo(registro[macro.campo]);
    return {
      ...macro,
      gramos,
      kcal: gramos == null ? null : gramos * KCAL_POR_GRAMO[macro.campo],
    };
  });
  const kcalMacros = items.reduce((total, item) => total + (item.kcal || 0), 0);
  const conDato = items.filter((item) => item.gramos != null).length;
  return {
    items: items.map((item) => ({
      ...item,
      pct: kcalMacros > 0 && item.kcal != null ? (item.kcal / kcalMacros) * 100 : null,
    })),
    kcalMacros: conDato > 0 ? kcalMacros : null,
    completo: conDato === MACROS.length,
    parcial: conDato > 0 && conDato < MACROS.length,
  };
}

/**
 * Reparto de macros que implica una meta, para comparar contra lo real.
 * Devuelve null si falta alguna de las tres metas.
 */
export function macrosMeta(metas) {
  const items = MACROS.map((macro) => {
    const gramos = numeroONulo(metas && metas[macro.campo]);
    return { ...macro, gramos, kcal: gramos == null ? null : gramos * KCAL_POR_GRAMO[macro.campo] };
  });
  if (items.some((item) => item.gramos == null)) return null;
  const kcalMacros = items.reduce((total, item) => total + item.kcal, 0);
  return {
    items: items.map((item) => ({ ...item, pct: (item.kcal / kcalMacros) * 100 })),
    kcalMacros,
  };
}

/**
 * Serie continua de un campo del diario para los últimos `dias`.
 * Incluye los días sin registro con valor null, para que las gráficas muestren
 * los huecos en vez de disimularlos juntando los puntos que sí existen.
 */
export function serieDiaria(diario, campo, hoy, dias = 30) {
  const fin = aFecha(hoy);
  if (!fin || !Number.isFinite(dias) || dias < 1) return [];
  const salida = [];
  for (let i = dias - 1; i >= 0; i--) {
    const dia = new Date(fin.getTime());
    dia.setDate(dia.getDate() - i);
    const fecha = aISO(dia);
    const registro = (diario && diario[fecha]) || null;
    salida.push({
      fecha,
      t: aFecha(fecha).getTime(),
      valor: registro ? numeroONulo(registro[campo]) : null,
      registrado: !!registro && Object.values(registro).some(esNumero),
    });
  }
  return salida;
}

/** Margen relativo dentro del que se da por cumplida una meta de tipo "objetivo" */
export const MARGEN_OBJETIVO = 0.15;

/**
 * ¿Este valor cumple la meta? Depende de qué clase de meta sea:
 * un mínimo a alcanzar (proteína, agua), un techo a no pasar (calorías) o un
 * objetivo al que acercarse (carbos, grasas). Medirlos todos como "≥ meta"
 * daba por incumplidos justo los días buenos de las métricas tipo techo.
 */
export function cumpleMeta(valor, meta, tipo = "minimo") {
  const objetivo = numeroONulo(meta);
  if (!esNumero(valor) || objetivo == null || objetivo <= 0) return null;
  const v = Number(valor);
  if (tipo === "techo") return v <= objetivo;
  if (tipo === "objetivo") return Math.abs(v - objetivo) <= objetivo * MARGEN_OBJETIVO;
  return v >= objetivo;
}

/** Promedio, cobertura y cumplimiento de meta sobre una serie diaria */
export function resumenPeriodo(serie, meta, tipo = "minimo") {
  const conDato = (serie || []).filter((punto) => esNumero(punto.valor));
  if (!conDato.length) return null;
  const valores = conDato.map((punto) => Number(punto.valor));
  const objetivo = numeroONulo(meta);
  const cumplidos =
    objetivo != null && objetivo > 0
      ? valores.filter((v) => cumpleMeta(v, objetivo, tipo)).length
      : null;
  return {
    promedio: valores.reduce((a, b) => a + b, 0) / valores.length,
    total: valores.reduce((a, b) => a + b, 0),
    dias: conDato.length,
    diasPeriodo: serie.length,
    maximo: Math.max(...valores),
    minimo: Math.min(...valores),
    cumplidos,
    pctCumplimiento: cumplidos == null ? null : (cumplidos / conDato.length) * 100,
  };
}

/** Promedio por día de la semana (0 = domingo), para ver patrones semanales */
export function promedioPorDiaSemana(serie) {
  const acumulado = Array.from({ length: 7 }, () => ({ suma: 0, dias: 0 }));
  (serie || []).forEach((punto) => {
    if (!esNumero(punto.valor)) return;
    const fecha = aFecha(punto.fecha);
    if (!fecha) return;
    const slot = acumulado[fecha.getDay()];
    slot.suma += Number(punto.valor);
    slot.dias += 1;
  });
  return acumulado.map((slot, indice) => ({
    diaSemana: indice,
    promedio: slot.dias ? slot.suma / slot.dias : null,
    dias: slot.dias,
  }));
}

/**
 * Días consecutivos con algo registrado, contando hacia atrás desde hoy.
 * Que hoy todavía esté vacío no corta una racha que venía de ayer.
 */
export function rachaRegistro(diario, hoy, maxDias = 365) {
  const cursor = aFecha(hoy);
  if (!diario || !cursor) return 0;
  let racha = 0;
  for (let i = 0; i < maxDias; i++) {
    const registro = diario[aISO(cursor)];
    const tieneDatos = !!registro && Object.values(registro).some((v) => esNumero(v) && Number(v) > 0);
    if (tieneDatos) racha += 1;
    else if (i > 0) break;
    cursor.setDate(cursor.getDate() - 1);
  }
  return racha;
}

/** Hasta 3 tips priorizados según los datos del día y la tendencia */
export function generarTips(data, ult, prev, ritmoSem, hoy, hora) {
  const tips = [];
  const dia = data.diario[hoy] || {};
  const metas = data.metas || {};
  const h = esNumero(hora) ? Number(hora) : new Date().getHours();
  const metaProteina = numeroONulo(metas.proteina);
  const proteina = numeroONulo(dia.proteina) || 0;
  const visceral = numeroONulo(ult && ult.visceral);
  const visceralPrev = numeroONulo(prev && prev.visceral);

  if (visceral != null && visceral >= 10) {
    tips.push({
      c: C.ambar,
      Icon: Heart,
      titulo: "Prioridad: grasa visceral",
      txt:
        "Está en " +
        visceral +
        (visceralPrev != null && visceralPrev > visceral ? " (bajó de " + visceralPrev + " ✓)" : "") +
        ". Cardio zona 2 de 30–40 min y 25–30 g de fibra al día son lo que más rápido la baja. Meta: menos de 10.",
    });
  }

  if (esNumero(ritmoSem)) {
    const ritmo = Math.abs(ritmoSem);
    const musculo = numeroONulo(ult && ult.musculo);
    if (ritmoSem < 0 && ritmo >= 0.4 && ritmo <= 1.1) {
      tips.push({
        c: C.verde,
        Icon: TrendingDown,
        titulo: "Ritmo perfecto",
        txt:
          "Vas a −" +
          ritmo.toFixed(1) +
          " kg/semana: lo ideal para quemar grasa sin tocar " +
          (musculo != null ? "tus " + fmt1(musculo) + " kg de músculo" : "tu masa muscular") +
          ". No aceleres más.",
      });
    } else if (ritmoSem < 0 && ritmo > 1.1) {
      tips.push({
        c: C.rosa,
        Icon: Zap,
        titulo: "Vas algo rápido",
        txt:
          "−" +
          ritmo.toFixed(1) +
          " kg/sem es mucho para proteger músculo. Subí unas 100–150 kcal, idealmente de carbohidrato alrededor del entreno.",
      });
    } else if (ritmoSem >= -0.15) {
      tips.push({
        c: C.indigo,
        Icon: Target,
        titulo: "Meseta a la vista",
        txt: "El peso se quedó quieto. Antes de recortar comida: revisá porciones ocultas (aceite, salsas) y sumá 1,000–2,000 pasos diarios una semana.",
      });
    }
  }

  if (metaProteina != null && metaProteina > 0) {
    if (proteina >= metaProteina) {
      tips.push({
        c: C.rosa,
        Icon: Award,
        titulo: "Proteína cumplida",
        txt: "Anillo rosado cerrado. Eso es lo que mantiene el músculo mientras bajás — el resto del día ya es ganancia.",
      });
    } else if (h >= 15 && proteina < metaProteina * 0.5) {
      tips.push({
        c: C.rosa,
        Icon: Utensils,
        titulo: "Apurá la proteína",
        txt:
          "Llevás " +
          proteina +
          " g de " +
          metaProteina +
          ". Una cena con pechuga o huevos + frijoles te acerca 40–50 g de un solo.",
      });
    }
  }

  if (h >= 17 && (numeroONulo(dia.ejercicio) || 0) === 0) {
    tips.push({
      c: C.verde,
      Icon: Footprints,
      titulo: "Anillo verde abierto",
      txt: "Aún estás a tiempo: 30 min de caminata rápida después de cenar cierran el anillo y le pegan directo a la grasa visceral.",
    });
  }

  const perdidaPeso = delta(prev && prev.peso, ult && ult.peso);
  const perdidaMusculo = delta(prev && prev.musculo, ult && ult.musculo);
  if (perdidaPeso != null && perdidaMusculo != null && perdidaPeso > 0 && perdidaMusculo <= perdidaPeso * 0.4) {
    tips.push({
      c: C.cyan,
      Icon: Dumbbell,
      titulo: "Músculo protegido",
      txt: "Bajaste " + fmt1(perdidaPeso) + " kg y casi todo fue grasa. La proteína alta está haciendo su trabajo.",
    });
  }

  tips.push({
    c: C.violeta,
    Icon: Moon,
    titulo: "El sueño también entrena",
    txt: "Dormir 7–7.5 h baja el cortisol — y el cortisol alto guarda grasa justo en la zona visceral.",
  });

  return tips.slice(0, 3);
}
