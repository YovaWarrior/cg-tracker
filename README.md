# CG · Tracker

Tracker de fitness y composición corporal: registro diario de hábitos (calorías, proteína, agua, ejercicio, pasos), mediciones de báscula, gráficas de progreso y un coach con tips contextuales.

Reconstruido como proyecto React + Vite a partir del HTML compilado original.

## Stack

- React 18 + Vite
- Recharts (gráficas)
- lucide-react (íconos)
- Persistencia: Firebase Firestore con caché offline y sincronización entre dispositivos (Auth con Google)
- Vitest (pruebas) + ESLint

## Desarrollo

```bash
npm install
npm run dev
```

## Pruebas y lint

```bash
npm test      # vitest run
npm run lint  # eslint
```

Las pruebas cubren la lógica pura de `src/lib`: formato y aritmética de fechas, ritmo
de pérdida y proyecciones, normalización y fusión de los datos guardados.

## Build

```bash
npm run build
```

## Deploy

Cada push a `main` publica automáticamente en GitHub Pages vía GitHub Actions (`.github/workflows/deploy.yml`).

## Estructura

```
src/
  lib/         constantes, fechas, cálculos, forma de los datos, storage, hooks
  components/  piezas de UI (anillos, gráficas, tarjetas, navegación)
  tabs/        las 4 pestañas: Hoy, Registro, Progreso, Plan
  coach/       Coach CG-01 (robot SVG/Spline 3D, vanilla JS)
```

## Criterios de los cálculos

Decisiones que conviene tener a mano al tocar `src/lib/calculos.js`:

- **Ritmo semanal**: regresión lineal sobre los últimos 5 pesajes (`VENTANA_RITMO`).
  El coach usa exactamente la misma función, para no mostrar dos cifras distintas.
- **Proyección a la meta**: solo se muestra si la pendiente baja de forma sostenida
  y la fecha cae dentro de `HORIZONTE_DIAS` (400). Más allá, la extrapolación de una
  pendiente reciente no significa nada y se informa como "a más de un año".
- **Fechas proyectadas**: se formatean con `fechaLarga`, que agrega el año cuando la
  fecha no cae en el año en curso.
- **Cambio de peso**: se compara contra el pesaje más cercano a 7 días atrás y se
  rotula con el lapso real (`etiquetaLapso`), no con un "esta semana" fijo.
- **Datos faltantes**: `esNumero`/`numeroONulo` distinguen ausencia de cero; los
  campos vacíos se guardan como `null` y los deltas incompletos devuelven `null`
  en lugar de restar contra cero.
- **Mediciones**: se validan contra los rangos de `LIMITES` antes de guardarse, y al
  editar una se preservan los campos que el formulario no muestra (`score`, `fc`).
