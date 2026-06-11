// Pantalla de entrada: login con Google para sincronizar entre dispositivos
import { useState } from "react";
import { C } from "../lib/constantes";
import { loginConGoogle } from "../lib/firebase";
import Fondo from "./Fondo";
import { TituloGradiente } from "./ui";

function LogoGoogle() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export default function Login() {
  const [error, setError] = useState(null);
  const [entrando, setEntrando] = useState(false);

  const entrar = async () => {
    setError(null);
    setEntrando(true);
    try {
      await loginConGoogle();
      // onAuthStateChanged en App se encarga del resto
    } catch (e) {
      if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") {
        setError("No se pudo iniciar sesión. Probá de nuevo.");
        console.error(e);
      }
      setEntrando(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.bg,
        color: C.txt,
        colorScheme: "dark",
        fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <Fondo />
      <div
        className="glass fade-up"
        style={{
          position: "relative",
          zIndex: 1,
          maxWidth: 380,
          width: "100%",
          padding: "36px 28px",
          borderRadius: 28,
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: 18,
            margin: "0 auto 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: `linear-gradient(135deg, ${C.indigo}, ${C.rosa})`,
            fontWeight: 900,
            fontSize: 20,
            fontFamily: "'Archivo', system-ui, sans-serif",
            color: "#0a0a0a",
          }}
        >
          CG
        </div>
        <TituloGradiente size={30}>Tracker</TituloGradiente>
        <p style={{ margin: "12px 0 26px", fontSize: 13.5, color: C.sub, lineHeight: 1.6 }}>
          Entrá con tu cuenta para que tus registros se sincronicen entre tu teléfono y tu compu.
        </p>
        <button
          onClick={entrar}
          disabled={entrando}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            padding: "13px 16px",
            borderRadius: 16,
            border: "none",
            fontSize: 14.5,
            fontWeight: 700,
            color: "#1f1f1f",
            background: "#ffffff",
            opacity: entrando ? 0.6 : 1,
          }}
        >
          <LogoGoogle />
          {entrando ? "Abriendo Google…" : "Continuar con Google"}
        </button>
        {error && (
          <div style={{ marginTop: 14, fontSize: 12.5, color: C.ambar }}>{error}</div>
        )}
        <p style={{ margin: "22px 0 0", fontSize: 11.5, color: C.tenue, lineHeight: 1.5 }}>
          Tus datos quedan guardados en tu propia cuenta; nadie más puede verlos.
        </p>
      </div>
    </div>
  );
}
