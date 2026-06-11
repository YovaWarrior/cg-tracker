// Coach CG-01: panel lateral en desktop (robot SVG animado o visor 3D de Spline)
// y mini-bot flotante en móvil. Lee los datos del tracker para generar mensajes.
import { cargarDatosLocales, datosEnCache } from "../lib/storage";

const SCENE = "https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode";
const VIEWER_SRC = "https://unpkg.com/@splinetool/viewer/build/spline-viewer.js";
const DESK = window.matchMedia("(min-width:1180px)");
const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ───────── utilidades ───────── */
function hoyKey() {
  const e = new Date();
  return (
    e.getFullYear() +
    "-" +
    String(e.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(e.getDate()).padStart(2, "0")
  );
}
function f1(n) {
  return (Math.round(n * 10) / 10).toLocaleString("es-GT");
}
function fechaCorta(d) {
  try {
    return d.toLocaleDateString("es-GT", { day: "numeric", month: "long" });
  } catch {
    return "";
  }
}
function getData() {
  // Lee la copia en memoria que mantiene el storage (sin tocar Firestore);
  // si todavía no hay sesión, cae al localStorage de la versión anterior.
  const d = datosEnCache() || cargarDatosLocales();
  return Promise.resolve(
    d || {
      perfil: { nombre: "Carlos" },
      metas: { kcal: 1800, proteina: 150, agua: 3, ejercicio: 30, fase1: 80, pesoFinal: 77 },
      cuerpo: [],
      diario: {},
    },
  );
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
  const dia = (d.diario && d.diario[hoyKey()]) || {},
    m = d.metas || {};
  const ps = [
    [dia.proteina || 0, m.proteina || 150],
    [dia.ejercicio || 0, m.ejercicio || 30],
    [dia.agua || 0, m.agua || 3],
  ];
  let s = 0;
  ps.forEach(function (p) {
    s += Math.min(1, p[1] ? p[0] / p[1] : 0);
  });
  return Math.round((s / 3) * 100);
}
function buildMsgs(d) {
  const msgs = [],
    hoy = hoyKey(),
    dia = (d.diario && d.diario[hoy]) || {},
    m = d.metas || {};
  const cuerpo = (d.cuerpo || []).slice().sort(function (a, b) {
    return a.fecha < b.fecha ? -1 : 1;
  });
  const ult = cuerpo[cuerpo.length - 1] || null;
  const nombre = (d.perfil && d.perfil.nombre) || "Carlos";
  const h = new Date().getHours();
  const saludo = h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
  msgs.push(saludo + ", " + nombre + ". Aquí ando, pendiente de tus números.");

  if (ult) {
    let base = null;
    for (let i = cuerpo.length - 2; i >= 0; i--) {
      const dd = (new Date(ult.fecha) - new Date(cuerpo[i].fecha)) / 864e5;
      if (dd >= 6) {
        base = cuerpo[i];
        break;
      }
      base = cuerpo[i];
    }
    if (base && base !== ult) {
      const dif = ult.peso - base.peso;
      msgs.push(
        "Peso actual: " +
          f1(ult.peso) +
          " kg · " +
          (dif <= 0 ? "−" : "+") +
          f1(Math.abs(dif)) +
          " kg en la última semana." +
          (dif < 0 ? " Vamos bien." : " Tranquilo, es parte del proceso."),
      );
    }
    if (m.fase1) {
      const resta = ult.peso - m.fase1;
      if (resta > 0) {
        msgs.push("Te faltan " + f1(resta) + " kg para la Fase 1 (" + m.fase1 + " kg). Paso a paso.");
        const first = cuerpo[0];
        const sem = (new Date(ult.fecha) - new Date(first.fecha)) / 6048e5;
        if (sem >= 0.8) {
          const ritmo = (ult.peso - first.peso) / sem;
          if (ritmo < -0.05) {
            const eta = new Date(
              new Date(ult.fecha + "T12:00:00").getTime() + (resta / -ritmo) * 6048e5,
            );
            msgs.push(
              "A este ritmo (" + f1(Math.abs(ritmo)) + " kg/sem) llegás cerca del " + fechaCorta(eta) + ".",
            );
          }
        }
      } else {
        msgs.push("¡Fase 1 superada! Siguiente parada: " + (m.pesoFinal || 77) + " kg.");
      }
    }
    if (ult.score) msgs.push("Score corporal: " + ult.score + " pts. Subiendo de nivel.");
  }

  const pct = ringsPct(d);
  if (pct === 0) msgs.push("Anillos en 0%. Un vaso de agua y ya estás en marcha.");
  else if (pct < 100) {
    const falta = [];
    if ((dia.proteina || 0) < (m.proteina || 150))
      falta.push(m.proteina - (dia.proteina || 0) + " g de proteína");
    if ((dia.agua || 0) < (m.agua || 3)) falta.push(f1(m.agua - (dia.agua || 0)) + " L de agua");
    if ((dia.ejercicio || 0) < (m.ejercicio || 30))
      falta.push(m.ejercicio - (dia.ejercicio || 0) + " min de ejercicio");
    msgs.push("Anillos al " + pct + "%. Te falta: " + falta.slice(0, 2).join(" y ") + ".");
  } else msgs.push("¡Anillos completos! Día redondo. 🏆");

  const dk = Object.keys(d.diario || {}).sort();
  let racha = 0;
  const cur = new Date(hoy + "T12:00:00");
  if (dk.length) {
    for (let j = 0; j < 60; j++) {
      const k =
        cur.getFullYear() +
        "-" +
        String(cur.getMonth() + 1).padStart(2, "0") +
        "-" +
        String(cur.getDate()).padStart(2, "0");
      if (d.diario[k] && Object.keys(d.diario[k]).length) {
        racha++;
        cur.setDate(cur.getDate() - 1);
      } else {
        if (j === 0) {
          cur.setDate(cur.getDate() - 1);
          continue;
        }
        break;
      }
    }
  }
  if (racha >= 2) msgs.push("Racha de " + racha + " días registrando. No la dejés caer.");
  if (ult && ult.fecha !== hoy && h < 11) msgs.push("¿Ya pasaste por la báscula? En ayunas marca mejor.");
  if (m.kcal) msgs.push("Presupuesto de hoy: " + m.kcal.toLocaleString("es-GT") + " kcal · déficit ≈ 500.");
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
let mode = pref("cgx-mode") || "3d";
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
    nextMsg(true);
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
    const mb = document.getElementById("cgx-mini-bubble");
    if (mb && mb.classList.contains("on")) mb.textContent = txt;
  });
}

/* ───────── Spline (el robot 3D de la demo) ───────── */
function initSpline() {
  if (splineState !== "idle" || RM) return;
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

/* ───────── mini-bot móvil ───────── */
let mini = null,
  miniBubble = null,
  miniTimer = null;
function buildMini() {
  if (mini) return;
  mini = document.createElement("button");
  mini.id = "cgx-mini";
  mini.type = "button";
  mini.setAttribute("aria-label", "Coach CG-01");
  mini.innerHTML = botSVG(false);
  miniBubble = document.createElement("div");
  miniBubble.id = "cgx-mini-bubble";
  document.body.appendChild(miniBubble);
  document.body.appendChild(mini);
  const blink = mini.querySelector(".cgx-eyeblink");
  setInterval(function () {
    if (!blink) return;
    blink.classList.add("b");
    setTimeout(function () {
      blink.classList.remove("b");
    }, 100);
  }, 4200);
  mini.addEventListener("click", function () {
    getData().then(function (d) {
      const msgs = buildMsgs(d);
      document.documentElement.style.setProperty("--cgx-eye", moodColor(ringsPct(d)));
      miniBubble.textContent = msgs[msgIdx % msgs.length];
      msgIdx++;
      miniBubble.classList.add("on");
      clearTimeout(miniTimer);
      miniTimer = setTimeout(function () {
        miniBubble.classList.remove("on");
      }, 7000);
    });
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
