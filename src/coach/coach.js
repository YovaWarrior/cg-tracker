// Coach CG-01: panel lateral en desktop (robot SVG animado o visor 3D de Spline)
// y mini-bot flotante en móvil. Lee los datos del tracker para generar mensajes.
import { cargarDatosLocales, datosEnCache } from "../lib/storage";
import { DATOS_INICIALES } from "../lib/constantes";
import {
  calcularRitmo,
  macrosDelDia,
  presupuesto,
  promedioPorDiaSemana,
  rachaRegistro,
  resumenPeriodo,
  serieDiaria,
  tendenciaPeso,
} from "../lib/calculos";
import {
  esNumero,
  etiquetaLapso,
  fechaLarga,
  fmt1,
  fmtEntero,
  hoyISO,
  numeroONulo,
} from "../lib/fechas";

const SCENE = "https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode";
const VIEWER_SRC = "https://unpkg.com/@splinetool/viewer/build/spline-viewer.js";
const DESK = window.matchMedia("(min-width:1180px)");
const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Hábitos sobre los que el coach comenta tendencias y patrones semanales */
const METRICAS_COACH = [
  { campo: "proteina", label: "Proteína", unidad: "g" },
  { campo: "agua", label: "Agua", unidad: "L", decimal: true },
  { campo: "ejercicio", label: "Ejercicio", unidad: "min" },
  { campo: "pasos", label: "Pasos", unidad: "pasos" },
];

const DIAS_SEMANA = [
  "domingos",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábados",
];

/* ───────── utilidades ───────── */
function getData() {
  // Lee la copia en memoria que mantiene el storage (sin tocar Firestore);
  // si todavía no hay sesión, cae al localStorage de la versión anterior.
  const d = datosEnCache() || cargarDatosLocales();
  return Promise.resolve(d || DATOS_INICIALES);
}
function pref(k, v) {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
  } catch {
    return null;
  }
}

/* ───────── motor de mensajes (datos reales del tracker) ───────── */
let msgIdx = 0;
function ringsPct(d) {
  const dia = (d.diario && d.diario[hoyISO()]) || {},
    m = d.metas || {};
  const ps = [
    [numeroONulo(dia.proteina) || 0, numeroONulo(m.proteina)],
    [numeroONulo(dia.ejercicio) || 0, numeroONulo(m.ejercicio)],
    [numeroONulo(dia.agua) || 0, numeroONulo(m.agua)],
  ];
  let s = 0;
  ps.forEach(function (p) {
    s += Math.min(1, p[1] > 0 ? p[0] / p[1] : 0);
  });
  return Math.round((s / 3) * 100);
}

/**
 * Mensajes del coach. El ritmo y la proyección salen de las mismas funciones que
 * usa la app: antes el coach los recalculaba a su manera (primer vs último
 * pesaje, sin regresión ni horizonte) y mostraba cifras distintas en pantalla.
 */
function buildMsgs(d) {
  const msgs = [],
    hoy = hoyISO(),
    dia = (d.diario && d.diario[hoy]) || {},
    m = d.metas || {};
  const cuerpo = (d.cuerpo || []).slice().sort(function (a, b) {
    return String(a.fecha).localeCompare(String(b.fecha));
  });
  const ult = cuerpo[cuerpo.length - 1] || null;
  const nombre = (d.perfil && d.perfil.nombre) || "";
  const h = new Date().getHours();
  const saludo = h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
  msgs.push(saludo + (nombre ? ", " + nombre : "") + ". Aquí ando, pendiente de tus números.");

  const fase1 = numeroONulo(m.fase1);
  if (ult) {
    const tendencia = tendenciaPeso(cuerpo);
    if (tendencia) {
      msgs.push(
        "Peso actual: " +
          fmt1(ult.peso) +
          " kg · " +
          (tendencia.delta === 0
            ? "sin cambios "
            : (tendencia.delta < 0 ? "−" : "+") + fmt1(Math.abs(tendencia.delta)) + " kg ") +
          etiquetaLapso(tendencia.dias) +
          "." +
          (tendencia.delta < 0 ? " Vamos bien." : " Tranquilo, es parte del proceso."),
      );
    }
    if (fase1 != null) {
      const resta = ult.peso - fase1;
      if (resta > 0) {
        msgs.push("Te faltan " + fmt1(resta) + " kg para la Fase 1 (" + fmt1(fase1) + " kg). Paso a paso.");
        const ritmo = calcularRitmo(cuerpo, fase1);
        if (ritmo && ritmo.fecha) {
          msgs.push(
            "A este ritmo (" +
              fmt1(Math.abs(ritmo.ritmoSem)) +
              " kg/sem) llegás cerca del " +
              fechaLarga(ritmo.fecha) +
              ".",
          );
        } else if (ritmo && ritmo.lejos) {
          msgs.push("Al ritmo de las últimas semanas falta más de un año. Vale la pena revisar el plan.");
        }
      } else {
        const final = numeroONulo(m.pesoFinal);
        msgs.push(
          "¡Fase 1 superada!" + (final != null ? " Siguiente parada: " + fmt1(final) + " kg." : ""),
        );
      }
    }
    if (esNumero(ult.score)) msgs.push("Score corporal: " + ult.score + " pts. Subiendo de nivel.");
  }

  const pct = ringsPct(d);
  if (pct === 0) msgs.push("Anillos en 0%. Un vaso de agua y ya estás en marcha.");
  else if (pct < 100) {
    const falta = [];
    const pendiente = function (valor, meta, texto, decimal) {
      const v = numeroONulo(valor) || 0;
      const objetivo = numeroONulo(meta);
      if (objetivo != null && v < objetivo) {
        falta.push((decimal ? fmt1(objetivo - v) : fmtEntero(objetivo - v)) + " " + texto);
      }
    };
    pendiente(dia.proteina, m.proteina, "g de proteína");
    pendiente(dia.agua, m.agua, "L de agua", true);
    pendiente(dia.ejercicio, m.ejercicio, "min de ejercicio");
    if (falta.length) msgs.push("Anillos al " + pct + "%. Te falta: " + falta.slice(0, 2).join(" y ") + ".");
  } else msgs.push("¡Anillos completos! Día redondo. 🏆");

  const racha = rachaRegistro(d.diario, hoy);
  if (racha >= 2) msgs.push("Racha de " + racha + " días registrando. No la dejés caer.");

  // Mensajes derivados del historial — antes el coach solo miraba el día de hoy
  METRICAS_COACH.forEach(function (metrica) {
    const meta = numeroONulo(m[metrica.campo]);
    if (meta == null || meta <= 0) return;
    const serie = serieDiaria(d.diario, metrica.campo, hoy, 7);
    const resumen = resumenPeriodo(serie, meta);
    if (!resumen || resumen.dias < 4) return;
    const promedio = metrica.decimal ? fmt1(resumen.promedio) : fmtEntero(resumen.promedio);
    if (resumen.pctCumplimiento >= 85) {
      msgs.push(
        "Semana sólida en " +
          metrica.label +
          ": promediás " +
          promedio +
          " " +
          metrica.unidad +
          " y cumpliste " +
          Math.round(resumen.pctCumplimiento) +
          "% de los días.",
      );
    } else if (resumen.pctCumplimiento <= 40) {
      msgs.push(
        metrica.label +
          " floja esta semana: " +
          promedio +
          " " +
          metrica.unidad +
          " de promedio contra una meta de " +
          (metrica.decimal ? fmt1(meta) : fmtEntero(meta)) +
          ". Es el ajuste con más margen ahora mismo.",
      );
    }
  });

  // Patrón semanal: qué día se te complica, con al menos 3 semanas de datos
  METRICAS_COACH.forEach(function (metrica) {
    const meta = numeroONulo(m[metrica.campo]);
    if (meta == null || meta <= 0) return;
    const serie = serieDiaria(d.diario, metrica.campo, hoy, 28);
    const porDia = promedioPorDiaSemana(serie).filter(function (dia) {
      return dia.promedio != null && dia.dias >= 3;
    });
    if (porDia.length < 5) return;
    const peor = porDia.reduce(function (a, b) {
      return b.promedio < a.promedio ? b : a;
    });
    if (peor.promedio >= meta * 0.8) return;
    msgs.push(
      "Los " +
        DIAS_SEMANA[peor.diaSemana] +
        " son tu punto flojo en " +
        metrica.label.toLowerCase() +
        ": " +
        (metrica.decimal ? fmt1(peor.promedio) : fmtEntero(peor.promedio)) +
        " " +
        metrica.unidad +
        " de promedio. Planificá ese día con antelación.",
    );
  });

  const macros = macrosDelDia(dia);
  if (macros.completo && macros.kcalMacros > 0) {
    const proteina = macros.items.find(function (i) {
      return i.campo === "proteina";
    });
    msgs.push(
      "Hoy llevás " +
        fmtEntero(macros.kcalMacros) +
        " kcal en macros, con " +
        Math.round(proteina.pct) +
        "% viniendo de proteína.",
    );
  } else if (macros.parcial) {
    msgs.push("Te faltan macros por anotar hoy. Con proteína, carbos y grasas te calculo las calorías solo.");
  }
  if (ult && ult.fecha !== hoy && h < 11) msgs.push("¿Ya pasaste por la báscula? En ayunas marca mejor.");
  const presu = presupuesto(d.perfil, m);
  if (numeroONulo(m.kcal) != null) {
    msgs.push(
      "Presupuesto de hoy: " +
        fmtEntero(m.kcal) +
        " kcal" +
        (presu && presu.deficit != null ? " · déficit ≈ " + fmtEntero(presu.deficit) : "") +
        ".",
    );
  }
  msgs.push("La constancia le gana a la motivación.");
  msgs.push("El músculo también se construye en la cocina.");
  return msgs;
}
function moodColor(pct) {
  return pct >= 100 ? "#4ade80" : pct >= 40 ? "#a5b4fc" : "#8ed0ff";
}

/* ───────── SVG del robot (Coach CG-01) ───────── */
function botSVG(full) {
  const head =
    "" +
    '<g class="cgx-head">' +
    '<rect x="96" y="186" width="26" height="62" rx="13" fill="url(#cgxML)"/>' +
    '<rect x="298" y="186" width="26" height="62" rx="13" fill="url(#cgxML)"/>' +
    '<line x1="210" y1="118" x2="210" y2="88" stroke="#2e2e36" stroke-width="6" stroke-linecap="round"/>' +
    '<circle cx="210" cy="80" r="10" fill="var(--cgx-eye)" opacity=".25"/>' +
    '<circle class="cgx-ant" cx="210" cy="80" r="5.5" fill="var(--cgx-eye)"/>' +
    '<rect x="110" y="112" width="200" height="172" rx="58" fill="url(#cgxM)" stroke="rgba(255,255,255,.07)"/>' +
    '<path d="M138 126 q72 -22 144 0" stroke="rgba(255,255,255,.10)" stroke-width="6" fill="none" stroke-linecap="round"/>' +
    '<path d="M114 160 q-6 50 8 92" stroke="rgba(165,180,252,.35)" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
    '<path d="M306 160 q6 50 -8 92" stroke="rgba(244,63,94,.30)" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
    '<rect x="134" y="156" width="152" height="96" rx="36" fill="url(#cgxV)" stroke="rgba(255,255,255,.05)"/>' +
    '<path d="M150 170 q60 -16 120 0" stroke="rgba(255,255,255,.06)" stroke-width="10" fill="none" stroke-linecap="round"/>' +
    '<g class="cgx-eyemove"><g class="cgx-eyeblink">' +
    '<rect x="170" y="184" width="17" height="40" rx="8.5" fill="var(--cgx-eye)" filter="url(#cgxG)"/>' +
    '<rect x="233" y="184" width="17" height="40" rx="8.5" fill="var(--cgx-eye)" filter="url(#cgxG)"/>' +
    '<rect x="174" y="189" width="5" height="10" rx="2.5" fill="#fff" opacity=".85"/>' +
    '<rect x="237" y="189" width="5" height="10" rx="2.5" fill="#fff" opacity=".85"/>' +
    "</g></g>" +
    "</g>";
  const body =
    "" +
    '<g class="cgx-torso">' +
    '<rect x="78" y="338" width="34" height="112" rx="17" fill="url(#cgxM)"/>' +
    '<rect x="308" y="338" width="34" height="112" rx="17" fill="url(#cgxM)"/>' +
    '<circle cx="95" cy="454" r="15" fill="#1d1d23"/><circle cx="325" cy="454" r="15" fill="#1d1d23"/>' +
    '<rect x="192" y="278" width="36" height="56" rx="12" fill="#131318"/>' +
    '<rect x="96" y="316" width="228" height="74" rx="37" fill="url(#cgxML)" stroke="rgba(255,255,255,.06)"/>' +
    '<rect x="118" y="338" width="184" height="138" rx="44" fill="url(#cgxM)" stroke="rgba(255,255,255,.06)"/>' +
    '<rect x="152" y="352" width="116" height="92" rx="26" fill="#0f0f14" stroke="rgba(255,255,255,.06)"/>' +
    '<circle cx="210" cy="398" r="26" fill="url(#cgxC)" opacity=".28" filter="url(#cgxG)"/>' +
    '<circle class="cgx-core" cx="210" cy="398" r="17" fill="url(#cgxC)"/>' +
    '<circle cx="210" cy="398" r="22" fill="none" stroke="rgba(255,255,255,.14)"/>' +
    '<path d="M122 356 q-8 56 6 102" stroke="rgba(165,180,252,.22)" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<path d="M298 356 q8 56 -6 102" stroke="rgba(244,63,94,.18)" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    "</g>";
  const defs =
    "" +
    "<defs>" +
    '<linearGradient id="cgxM" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2c2c34"/><stop offset="1" stop-color="#16161b"/></linearGradient>' +
    '<linearGradient id="cgxML" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3a44"/><stop offset="1" stop-color="#1f1f26"/></linearGradient>' +
    '<radialGradient id="cgxV" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#101016"/><stop offset="1" stop-color="#050507"/></radialGradient>' +
    '<linearGradient id="cgxC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#f43f5e"/></linearGradient>' +
    '<filter id="cgxG" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
    "</defs>";
  if (!full) {
    return (
      '<svg viewBox="86 70 248 226" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      defs +
      head +
      "</svg>"
    );
  }
  return (
    '<svg class="cgx-bot cgx-floaty" viewBox="40 56 340 432" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Coach CG-01">' +
    defs +
    '<ellipse cx="210" cy="470" rx="142" ry="18" fill="rgba(99,102,241,.16)" filter="url(#cgxG)"/>' +
    '<ellipse cx="210" cy="470" rx="96" ry="11" fill="rgba(0,0,0,.5)"/>' +
    body +
    head +
    "</svg>"
  );
}

/* ───────── panel de escritorio ───────── */
let side = null,
  stage = null,
  bot = null,
  headEl = null,
  torsoEl = null,
  eyeMove = null,
  eyeBlink = null,
  glow = null,
  msgEl = null;
let chipBot = null,
  chip3d = null,
  noteEl = null,
  viewer = null,
  splineState = "idle";
// El robot SVG es el modo por defecto: se dibuja en local y funciona sin red.
// El visor 3D descarga ~MB de unpkg y spline.design, así que es opt-in.
let mode = pref("cgx-mode") || "svg";
let px = 0,
  py = 0,
  tx = 0,
  ty = 0,
  gx = 0,
  gy = 0,
  lastMove = Date.now(),
  rafOn = false,
  moveBound = false;

function buildSide() {
  if (side) return;
  side = document.createElement("aside");
  side.id = "cgx-side";
  side.innerHTML =
    '<div class="cgx-bubble">' +
    '<div class="cgx-eyebrow"><span class="cgx-dot"></span>Coach CG-01 · en línea</div>' +
    '<div class="cgx-msg" id="cgx-msg">Cargando tus datos…</div>' +
    "</div>" +
    '<div class="cgx-stage" id="cgx-stage">' +
    '<div class="cgx-beam"></div><div class="cgx-glow"></div>' +
    botSVG(true) +
    "</div>" +
    '<div class="cgx-foot">' +
    '<button class="cgx-chip" id="cgx-chip-bot" type="button">◆ Bot</button>' +
    '<button class="cgx-chip" id="cgx-chip-3d" type="button">✦ Robot 3D</button>' +
    '<span class="cgx-note" id="cgx-note"></span>' +
    "</div>";
  document.body.appendChild(side);
  stage = document.getElementById("cgx-stage");
  bot = side.querySelector(".cgx-bot");
  headEl = bot.querySelector(".cgx-head");
  torsoEl = bot.querySelector(".cgx-torso");
  eyeMove = bot.querySelector(".cgx-eyemove");
  eyeBlink = bot.querySelector(".cgx-eyeblink");
  glow = side.querySelector(".cgx-glow");
  msgEl = document.getElementById("cgx-msg");
  chipBot = document.getElementById("cgx-chip-bot");
  chip3d = document.getElementById("cgx-chip-3d");
  noteEl = document.getElementById("cgx-note");

  chipBot.addEventListener("click", function () {
    mode = "svg";
    pref("cgx-mode", "svg");
    applyMode();
  });
  chip3d.addEventListener("click", function () {
    if (chip3d.disabled) return;
    mode = "3d";
    pref("cgx-mode", "3d");
    applyMode();
    if (splineState === "idle") initSpline();
  });
  bot.addEventListener("click", function () {
    bot.classList.remove("pop");
    void bot.offsetWidth;
    bot.classList.add("pop");
    sparks();
    nextMsg();
  });
  applyMode();
  startRAF();
  scheduleBlink();
}

function applyMode() {
  const use3d = mode === "3d" && splineState === "ok";
  if (viewer) viewer.classList.toggle("on", use3d);
  if (bot) bot.classList.toggle("hide", use3d);
  if (chipBot) chipBot.classList.toggle("on", !use3d);
  if (chip3d) chip3d.classList.toggle("on", mode === "3d" && splineState !== "fail");
}

function sparks() {
  if (RM) return;
  for (let i = 0; i < 10; i++) {
    const s = document.createElement("span");
    s.className = "cgx-spark";
    const a = Math.random() * Math.PI * 2,
      d = 60 + Math.random() * 90;
    s.style.setProperty("--dx", Math.cos(a) * d + "px");
    s.style.setProperty("--dy", Math.sin(a) * d - 30 + "px");
    stage.appendChild(s);
    s.addEventListener("animationend", function () {
      this.remove();
    });
  }
}

/* seguimiento del cursor */
function startRAF() {
  if (rafOn) return;
  rafOn = true;
  if (!moveBound) {
    moveBound = true;
    window.addEventListener(
      "pointermove",
      function (e) {
        lastMove = Date.now();
        const r = stage.getBoundingClientRect();
        const cx = r.left + r.width / 2,
          cy = r.top + r.height / 2;
        tx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.55)));
        ty = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.55)));
        gx = e.clientX - r.left;
        gy = e.clientY - r.top;
      },
      { passive: true },
    );
  }
  (function loop(t) {
    if (!DESK.matches) {
      rafOn = false;
      return;
    }
    if (Date.now() - lastMove > 3800 && !RM) {
      tx = Math.sin(t / 2300) * 0.34;
      ty = Math.cos(t / 3100) * 0.2;
    }
    px += (tx - px) * 0.085;
    py += (ty - py) * 0.085;
    if (headEl)
      headEl.style.transform = "rotate(" + px * 7 + "deg) translate(" + px * 9 + "px," + py * 7 + "px)";
    if (torsoEl) torsoEl.style.transform = "rotate(" + px * 2.3 + "deg)";
    if (eyeMove) eyeMove.style.transform = "translate(" + px * 10 + "px," + py * 6 + "px)";
    if (glow) glow.style.transform = "translate(" + (gx - 150) + "px," + (gy - 150) + "px)";
    requestAnimationFrame(loop);
  })(0);
}
function scheduleBlink() {
  if (!eyeBlink) return;
  setTimeout(
    function () {
      eyeBlink.classList.add("b");
      setTimeout(function () {
        eyeBlink.classList.remove("b");
        if (Math.random() < 0.22) {
          setTimeout(function () {
            eyeBlink.classList.add("b");
            setTimeout(function () {
              eyeBlink.classList.remove("b");
            }, 90);
          }, 150);
        }
      }, 95);
      scheduleBlink();
    },
    2600 + Math.random() * 4200,
  );
}

/* mensajes rotando */
function nextMsg() {
  getData().then(function (d) {
    const msgs = buildMsgs(d);
    const pct = ringsPct(d);
    document.documentElement.style.setProperty("--cgx-eye", moodColor(pct));
    const txt = msgs[msgIdx % msgs.length];
    msgIdx++;
    if (msgEl) {
      msgEl.classList.add("out");
      setTimeout(function () {
        msgEl.textContent = txt;
        msgEl.classList.remove("out");
      }, 340);
    }
  });
}

/* ───────── Spline (el robot 3D de la demo) ───────── */
function initSpline() {
  if (splineState !== "idle" || RM) return;
  // Sin conexión ni siquiera se intenta: el SVG local cubre el caso
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    splineState = "fail";
    mode = "svg";
    applyMode();
    if (chip3d) {
      chip3d.disabled = true;
      chip3d.title = "3D no disponible sin conexión";
    }
    return;
  }
  splineState = "loading";
  if (noteEl) noteEl.textContent = "cargando 3D…";
  const to = setTimeout(fail, 25000);
  const s = document.createElement("script");
  s.type = "module";
  s.src = VIEWER_SRC;
  s.onload = function () {
    const p =
      window.customElements && customElements.whenDefined
        ? customElements.whenDefined("spline-viewer")
        : Promise.reject();
    p.then(function () {
      try {
        viewer = document.createElement("spline-viewer");
        viewer.className = "cgx-spline";
        viewer.setAttribute("events-target", "global");
        viewer.setAttribute("url", SCENE);
        viewer.addEventListener("load", function () {
          clearTimeout(to);
          splineState = "ok";
          if (noteEl) noteEl.textContent = "";
          applyMode();
        });
        viewer.addEventListener("error", fail);
        stage.appendChild(viewer);
      } catch {
        fail();
      }
    }).catch(fail);
  };
  s.onerror = fail;
  document.head.appendChild(s);
  function fail() {
    clearTimeout(to);
    if (splineState === "ok") return;
    splineState = "fail";
    if (viewer) {
      try {
        viewer.remove();
      } catch {
        /* ya removido */
      }
      viewer = null;
    }
    mode = "svg";
    applyMode();
    if (chip3d) {
      chip3d.disabled = true;
      chip3d.title = "3D no disponible sin conexión";
    }
    if (noteEl) noteEl.textContent = "";
  }
}

/* ───────── coach móvil: botón flotante + hoja inferior ───────── */
let mini = null,
  scrim = null,
  sheet = null,
  sheetMsg = null,
  sheetDots = null,
  sheetMsgs = [],
  sheetIdx = 0;

const DOTS_VISIBLES = 6;

function pintarSheet() {
  if (!sheetMsg || !sheetMsgs.length) return;
  const texto = sheetMsgs[sheetIdx % sheetMsgs.length];
  sheetMsg.classList.add("out");
  setTimeout(function () {
    sheetMsg.textContent = texto;
    sheetMsg.classList.remove("out");
  }, 180);
  if (sheetDots) {
    const total = Math.min(DOTS_VISIBLES, sheetMsgs.length);
    const activo = sheetIdx % sheetMsgs.length % total;
    sheetDots.innerHTML = Array.from({ length: total })
      .map(function (_, i) {
        return '<i class="' + (i === activo ? "on" : "") + '"></i>';
      })
      .join("");
  }
}

function abrirSheet() {
  getData().then(function (d) {
    sheetMsgs = buildMsgs(d);
    sheetIdx = 0;
    document.documentElement.style.setProperty("--cgx-eye", moodColor(ringsPct(d)));
    pintarSheet();
    if (scrim) scrim.classList.add("on");
    if (sheet) sheet.classList.add("on");
  });
}

function cerrarSheet() {
  if (scrim) scrim.classList.remove("on");
  if (sheet) sheet.classList.remove("on");
}

function buildMini() {
  if (mini) return;

  mini = document.createElement("button");
  mini.id = "cgx-mini";
  mini.type = "button";
  mini.setAttribute("aria-label", "Abrir Coach CG-01");
  mini.innerHTML = botSVG(false);

  scrim = document.createElement("div");
  scrim.id = "cgx-scrim";

  sheet = document.createElement("div");
  sheet.id = "cgx-sheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-label", "Coach CG-01");
  sheet.innerHTML =
    '<div class="cgx-grip"></div>' +
    '<div class="cgx-sheet-top">' +
    '<div class="cgx-sheet-av">' +
    botSVG(false) +
    "</div>" +
    "<div>" +
    '<div class="cgx-sheet-name">Coach CG-01</div>' +
    '<div class="cgx-eyebrow"><span class="cgx-dot"></span>en línea</div>' +
    "</div>" +
    "</div>" +
    '<div id="cgx-sheet-msg">Cargando tus datos…</div>' +
    '<div class="cgx-sheet-dots" id="cgx-sheet-dots"></div>' +
    '<div class="cgx-sheet-acts">' +
    '<button class="cgx-sheet-btn sec" id="cgx-sheet-close" type="button">Cerrar</button>' +
    '<button class="cgx-sheet-btn pri" id="cgx-sheet-next" type="button">Otro consejo</button>' +
    "</div>";

  document.body.appendChild(scrim);
  document.body.appendChild(sheet);
  document.body.appendChild(mini);

  sheetMsg = document.getElementById("cgx-sheet-msg");
  sheetDots = document.getElementById("cgx-sheet-dots");

  const blink = mini.querySelector(".cgx-eyeblink");
  setInterval(function () {
    if (!blink) return;
    blink.classList.add("b");
    setTimeout(function () {
      blink.classList.remove("b");
    }, 100);
  }, 4200);

  mini.addEventListener("click", abrirSheet);
  scrim.addEventListener("click", cerrarSheet);
  document.getElementById("cgx-sheet-close").addEventListener("click", cerrarSheet);
  document.getElementById("cgx-sheet-next").addEventListener("click", function () {
    sheetIdx++;
    pintarSheet();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") cerrarSheet();
  });
}

/* ───────── arranque ───────── */
let iniciado = false;
export function initCoach() {
  if (iniciado) return;
  iniciado = true;

  setInterval(function () {
    if (document.visibilityState === "visible" && DESK.matches && side) nextMsg();
  }, 11000);

  function boot() {
    buildMini();
    if (DESK.matches) {
      buildSide();
      nextMsg();
      if (mode === "3d" && !RM) setTimeout(initSpline, 1400);
    }
    const onCh = function () {
      if (DESK.matches) {
        buildSide();
        startRAF();
        nextMsg();
        if (mode === "3d" && splineState === "idle" && !RM) initSpline();
      }
    };
    if (DESK.addEventListener) DESK.addEventListener("change", onCh);
    else if (DESK.addListener) DESK.addListener(onCh);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
}
