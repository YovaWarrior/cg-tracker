// Piezas chicas de UI compartidas entre pestañas
import { C } from "../lib/constantes";

export function Chip({ color, children }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "5px 11px",
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        color,
        background: color + "1f",
        border: "1px solid " + color + "38",
        letterSpacing: 0.2,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

export function CardHeader({ Icon, color, children, extra }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 14,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
        <span
          style={{
            width: 30,
            height: 30,
            borderRadius: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: color + "22",
            color,
          }}
        >
          <Icon size={16} />
        </span>
        <span style={{ fontSize: 14, fontWeight: 700, color: C.txt, letterSpacing: 0.2 }}>
          {children}
        </span>
      </div>
      {extra}
    </div>
  );
}

export function TituloGradiente({ children, size }) {
  return (
    <h1
      style={{
        margin: 0,
        fontWeight: 800,
        fontSize: size || 34,
        letterSpacing: -1,
        lineHeight: 1.05,
        fontFamily: "'Archivo', system-ui, sans-serif",
        backgroundImage: "linear-gradient(to right, #c7d2fe, #ffffff 45%, #fda4af)",
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        color: "transparent",
      }}
    >
      {children}
    </h1>
  );
}

export function CampoNumero({ label, value, onChange, placeholder, step, sufijo, min, max, error }) {
  return (
    <label style={{ display: "block" }}>
      <span
        style={{ display: "block", fontSize: 12, color: C.sub, marginBottom: 6, fontWeight: 600 }}
      >
        {label}
      </span>
      <div style={{ position: "relative" }}>
        <input
          type="number"
          inputMode="decimal"
          step={step || "any"}
          min={min}
          max={max}
          aria-invalid={error ? "true" : undefined}
          value={value == null || value === "" ? "" : value}
          placeholder={placeholder || "0"}
          onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
          style={{ paddingRight: sufijo ? 48 : 13, borderColor: error ? C.ambar : undefined }}
        />
        {sufijo && (
          <span
            style={{
              position: "absolute",
              right: 13,
              top: "50%",
              transform: "translateY(-50%)",
              fontSize: 12,
              color: C.tenue,
            }}
          >
            {sufijo}
          </span>
        )}
      </div>
      {error && (
        <span style={{ display: "block", fontSize: 11.5, color: C.ambar, marginTop: 5, lineHeight: 1.4 }}>
          {error}
        </span>
      )}
    </label>
  );
}

export function CampoTexto({ label, value, onChange, placeholder }) {
  return (
    <label style={{ display: "block" }}>
      <span
        style={{ display: "block", fontSize: 12, color: C.sub, marginBottom: 6, fontWeight: 600 }}
      >
        {label}
      </span>
      <input
        type="text"
        value={value == null ? "" : value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        style={{ paddingRight: 13 }}
      />
    </label>
  );
}

export function BotonAjuste({ onClick, children, color }) {
  return (
    <button
      onClick={onClick}
      aria-label="ajustar"
      style={{
        width: 42,
        height: 42,
        borderRadius: 14,
        border: "1px solid " + C.borde,
        background: "rgba(255,255,255,0.05)",
        color: color || C.txt,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {children}
    </button>
  );
}
