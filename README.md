# COAC Politécnica · Prototipo AI OS

Demo web interactiva para la **Cooperativa de Ahorro y Crédito Politécnica Ltda.** (Segmento 2 SEPS, Quito).
El agente de IA trabaja dentro de la misma pantalla: llena formularios, revisa tablas y cambia filtros en vivo,
y pide aprobación humana antes de ejecutar (*Human-in-the-Loop*).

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
- **Color institucional:** edite `--brand-primary` en `src/index.css` (por defecto `#0A2D5C`; el acento rojo es `--brand-accent`).

## Estructura

```
src/
  agent/        AgentContext: coreografía del agente, cursor, permisos y etapas del pipeline
  components/   Sidebar, cursor del agente, ventana del Core, pipeline, teléfono WhatsApp,
                documentos con OCR, gráfico y primitivas de UI
  tabs/         Core operativo: Crédito, Cumplimiento, Operación y Gerencia, Comercial
                Agencias (listado nacional y búsqueda de socios)
                Expansión: Llamada en vivo (agente de voz real), Cobranza y Voz, Escudo Anti-Estafas, Campo e Indicadores
  data/         Datos mock de cada solución
  lib/          Formato de montos, cálculo de cuotas y contador animado
```

## Despliegue en GitHub Pages

El workflow `.github/workflows/deploy.yml` compila y publica `dist` en cada push a `main`.
Actívelo una sola vez en **Settings → Pages → Source: GitHub Actions**.

`vite.config.js` usa `base: './'` y la navegación es solo estado de React, por lo que el sitio
funciona bajo cualquier nombre de repositorio y no produce 404 al recargar.
