# COAC Politécnica · Prototipo AI OS

Demo web interactiva para la **Cooperativa de Ahorro y Crédito Politécnica Ltda.** (Segmento 2 SEPS, Quito).
Muestra cómo agentes de IA ejecutan flujos reales con trazabilidad completa y control humano (*Human-in-the-Loop*).

> Prototipo conceptual con datos ficticios · Uso exclusivo para demostración.
> 100% frontend estático: sin backend, sin API keys. La ejecución de los agentes es simulada en el navegador.

## Uso

```bash
npm install
npm run dev      # desarrollo
npm run build    # genera dist/
```

## Personalización de marca

- **Logo:** coloque el archivo en `public/logo-coac.png`. Mientras no exista, se muestra un wordmark tipográfico.
- **Color institucional:** edite `--brand-primary` en `src/index.css` (por defecto `#0B3D91`).

## Estructura

```
src/
  components/   Header, panel del agente, gráfico y primitivas de UI
  tabs/         Las 4 soluciones: Crédito, Cumplimiento, Operación y Gerencia, Comercial
  data/         Datos mock y guiones paso a paso de cada agente
  hooks/        useAgentEngine: ejecución secuencial, historial por pestaña y auditoría
  lib/          Formato de montos y cálculo de cuotas
```

## Despliegue en GitHub Pages

El workflow `.github/workflows/deploy.yml` compila y publica `dist` en cada push a `main`.
Actívelo una sola vez en **Settings → Pages → Source: GitHub Actions**.

`vite.config.js` usa `base: './'` y la navegación es solo estado de React, por lo que el sitio
funciona bajo cualquier nombre de repositorio y no produce 404 al recargar.
