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
import { C } from "./constantes";
import { fmt1 } from "./fechas";

export function nivelGrasa(grasa) {
  if (grasa == null) return null;
  if (grasa < 18) return { t: "Fitness", c: C.verde };
  if (grasa < 25) return { t: "Promedio", c: C.cyan };
  return { t: "Alto", c: C.ambar };
}

export function nivelVisceral(visceral) {
  if (visceral == null) return null;
  if (visceral <= 9) return { t: "En rango", c: C.verde };
  if (visceral <= 12) return { t: "Alto", c: C.ambar };
  return { t: "Muy alto", c: C.rojo };
}

/**
 * Regresión lineal sobre los últimos 5 pesajes.
 * Devuelve ritmo semanal y fecha estimada de llegada a la meta (si baja).
 */
export function calcularRitmo(cuerpo, metaKg) {
  const ultimos = cuerpo.slice(-5);
  if (ultimos.length < 2) return null;
  const t0 = new Date(ultimos[0].fecha + "T12:00:00").getTime();
  const xs = ultimos.map((m) => (new Date(m.fecha + "T12:00:00").getTime() - t0) / 864e5);
  const ys = ultimos.map((m) => m.peso);
  const n = xs.length;
  const sx = xs.reduce((a, b) => a + b, 0);
  const sy = ys.reduce((a, b) => a + b, 0);
  const sxy = xs.reduce((a, x, i) => a + x * ys[i], 0);
  const sxx = xs.reduce((a, x) => a + x * x, 0);
  const den = n * sxx - sx * sx;
  if (den === 0) return null;
  const pendiente = (n * sxy - sx * sy) / den; // kg por día
  const ritmoSem = pendiente * 7;
  let fecha = null;
  let dias = null;
  const ultimo = ultimos[ultimos.length - 1];
  if (pendiente < -0.005 && ultimo.peso > metaKg) {
    dias = Math.round((metaKg - ultimo.peso) / pendiente);
    fecha = new Date(new Date(ultimo.fecha + "T12:00:00").getTime() + dias * 864e5);
  }
  return { ritmoSem, dias, fecha };
}

/** Hasta 3 tips priorizados según los datos del día y la tendencia */
export function generarTips(data, ult, prev, ritmoSem, hoy) {
  const tips = [];
  const dia = data.diario[hoy] || {};
  const metas = data.metas;
  const hora = new Date().getHours();

  if (ult && ult.visceral >= 10) {
    tips.push({
      c: C.ambar,
      Icon: Heart,
      titulo: "Prioridad: grasa visceral",
      txt:
        "Está en " +
        ult.visceral +
        (prev && prev.visceral > ult.visceral ? " (bajó de " + prev.visceral + " ✓)" : "") +
        ". Cardio zona 2 de 30–40 min y 25–30 g de fibra al día son lo que más rápido la baja. Meta: menos de 10.",
    });
  }

  if (ritmoSem != null) {
    const ritmo = Math.abs(ritmoSem);
    if (ritmoSem < 0 && ritmo >= 0.4 && ritmo <= 1.1) {
      tips.push({
        c: C.verde,
        Icon: TrendingDown,
        titulo: "Ritmo perfecto",
        txt:
          "Vas a −" +
          ritmo.toFixed(1) +
          " kg/semana: lo ideal para quemar grasa sin tocar tus " +
          (ult && ult.musculo ? fmt1(ult.musculo) : "59.8") +
          " kg de músculo. No aceleres más.",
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

  if ((dia.proteina || 0) >= metas.proteina) {
    tips.push({
      c: C.rosa,
      Icon: Award,
      titulo: "Proteína cumplida",
      txt: "Anillo rosado cerrado. Eso es lo que mantiene el músculo mientras bajás — el resto del día ya es ganancia.",
    });
  } else if (hora >= 15 && (dia.proteina || 0) < metas.proteina * 0.5) {
    tips.push({
      c: C.rosa,
      Icon: Utensils,
      titulo: "Apurá la proteína",
      txt:
        "Llevás " +
        (dia.proteina || 0) +
        " g de " +
        metas.proteina +
        ". Una cena con pechuga o huevos + frijoles te acerca 40–50 g de un solo.",
    });
  }

  if (hora >= 17 && (dia.ejercicio || 0) === 0) {
    tips.push({
      c: C.verde,
      Icon: Footprints,
      titulo: "Anillo verde abierto",
      txt: "Aún estás a tiempo: 30 min de caminata rápida después de cenar cierran el anillo y le pegan directo a la grasa visceral.",
    });
  }

  if (ult && prev && ult.musculo && prev.musculo) {
    const perdidaPeso = prev.peso - ult.peso;
    const perdidaMusculo = prev.musculo - ult.musculo;
    if (perdidaPeso > 0 && perdidaMusculo <= perdidaPeso * 0.4) {
      tips.push({
        c: C.cyan,
        Icon: Dumbbell,
        titulo: "Músculo protegido",
        txt:
          "Bajaste " +
          fmt1(perdidaPeso) +
          " kg y casi todo fue grasa. La proteína alta está haciendo su trabajo.",
      });
    }
  }

  tips.push({
    c: C.violeta,
    Icon: Moon,
    titulo: "El sueño también entrena",
    txt: "Dormir 7–7.5 h baja el cortisol — y el cortisol alto guarda grasa justo en la zona visceral.",
  });

  return tips.slice(0, 3);
}
