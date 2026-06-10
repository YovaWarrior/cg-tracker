# CG · Tracker

Tracker de fitness y composición corporal: registro diario de hábitos (calorías, proteína, agua, ejercicio, pasos), mediciones de báscula, gráficas de progreso y un coach con tips contextuales.

Reconstruido como proyecto React + Vite a partir del HTML compilado original.

## Stack

- React 18 + Vite
- Recharts (gráficas)
- lucide-react (íconos)
- Persistencia: localStorage (próximamente Firebase Firestore para sincronizar entre dispositivos)

## Desarrollo

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Deploy

Cada push a `main` publica automáticamente en GitHub Pages vía GitHub Actions (`.github/workflows/deploy.yml`).

## Estructura

```
src/
  lib/         constantes, fechas, cálculos del coach, adaptador de storage
  components/  piezas de UI (anillos, gráficas, tarjetas, navegación)
  tabs/        las 4 pestañas: Hoy, Registro, Progreso, Plan
  coach/       Coach CG-01 (robot SVG/Spline 3D, vanilla JS)
```
