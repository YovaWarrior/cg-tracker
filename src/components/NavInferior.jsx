// Barra de navegación inferior flotante
import { ClipboardList, Home, LineChart, Target } from "lucide-react";
import { C } from "../lib/constantes";

const TABS = [
  { id: "hoy", label: "Hoy", Icon: Home },
  { id: "registro", label: "Registro", Icon: ClipboardList },
  { id: "progreso", label: "Progreso", Icon: LineChart },
  { id: "plan", label: "Plan", Icon: Target },
];

export default function NavInferior({ tab, setTab }) {
  return (
    <nav
      style={{
        position: "fixed",
        bottom: 0,
        left: "50%",
        transform: "translateX(-50%)",
        width: "min(100%, 34rem)",
        zIndex: 50,
        padding: "10px 14px calc(10px + env(safe-area-inset-bottom))",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-around",
          background: "rgba(10,10,12,0.78)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 22,
          padding: "8px 6px",
          boxShadow: "0 10px 36px rgba(0,0,0,0.55)",
        }}
      >
        {TABS.map((t) => {
          const activa = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                flex: 1,
                background: "none",
                border: "none",
                padding: "6px 4px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 3,
                color: activa ? C.txt : C.tenue,
                position: "relative",
              }}
            >
              <t.Icon size={20} strokeWidth={activa ? 2.4 : 1.9} />
              <span style={{ fontSize: 10.5, fontWeight: activa ? 700 : 500, letterSpacing: 0.3 }}>
                {t.label}
              </span>
              {activa && (
                <span
                  style={{
                    position: "absolute",
                    top: -8,
                    width: 22,
                    height: 3,
                    borderRadius: 99,
                    background: `linear-gradient(to right, ${C.indigo}, ${C.rosa})`,
                    boxShadow: `0 0 10px ${C.rosa}90`,
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
