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
import { C, FACTOR_ACTIVIDAD, KCAL_POR_KG_GRASA } from "./constantes";
import { aFecha, diasEntre, esNumero, fmt1, numeroONulo } from "./fechas";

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
