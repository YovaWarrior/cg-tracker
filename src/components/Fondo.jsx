// Fondo decorativo fijo: formas flotantes difuminadas sobre negro
import { C } from "../lib/constantes";

function FormaFlotante({ delay, dur, w, h, rot, color, style }) {
  return (
    <div className="fade-up" style={{ position: "absolute", animationDelay: delay + "s", ...style }}>
      <div style={{ transform: `rotate(${rot}deg)` }}>
        <div
          className="forma-flota"
          style={{
            width: w,
            height: h,
            position: "relative",
            animation: `floatY ${dur}s ease-in-out infinite`,
            animationDelay: delay + "s",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 9999,
              background: `linear-gradient(to right, ${color}, transparent)`,
              border: "2px solid rgba(255,255,255,0.13)",
              boxShadow: "0 8px 32px 0 rgba(255,255,255,0.08)",
              backdropFilter: "blur(2px)",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 9999,
              background: "radial-gradient(circle at 50% 50%, rgba(255,255,255,0.18), transparent 70%)",
            }}
          />
        </div>
      </div>
    </div>
  );
}

export default function Fondo() {
  return (
    <div
      style={{ position: "fixed", inset: 0, overflow: "hidden", pointerEvents: "none", background: C.bg }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          filter: "blur(60px)",
          background: "linear-gradient(135deg, rgba(99,102,241,0.06), transparent 45%, rgba(244,63,94,0.06))",
        }}
      />
      <FormaFlotante delay={0.3} dur={12} w={560} h={130} rot={12} color="rgba(99,102,241,0.14)" style={{ left: "-12%", top: "12%" }} />
      <FormaFlotante delay={0.5} dur={14} w={460} h={110} rot={-15} color="rgba(244,63,94,0.13)" style={{ right: "-10%", top: "72%" }} />
      <FormaFlotante delay={0.4} dur={11} w={280} h={75} rot={-8} color="rgba(167,139,250,0.13)" style={{ left: "2%", bottom: "6%" }} />
      <FormaFlotante delay={0.6} dur={10} w={190} h={56} rot={20} color="rgba(251,191,36,0.12)" style={{ right: "8%", top: "6%" }} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(to top, ${C.bg} 0%, transparent 30%, transparent 75%, rgba(3,3,3,0.85) 100%)`,
        }}
      />
    </div>
  );
}
