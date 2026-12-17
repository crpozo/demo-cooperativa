# Ecosistema Digital Politécnica

Demo web interactiva para la **Cooperativa de Ahorro y Crédito Politécnica Ltda.** (Segmento 2 SEPS, Quito).
Cuatro espacios conectados: **Portal financiero** (sitio comercial y catálogo), **Marketplace** (PoliMarket,
beneficios para socios), **Gestión interna** (CRM, solicitudes, conversaciones, campañas y automatizaciones con
agentes de IA) y **Gerencia** (indicadores ejecutivos). Los agentes trabajan dentro de cada proceso y piden
aprobación humana antes de ejecutar. Arquitectura y plan: [docs/PLATFORM_RESTRUCTURE.md](docs/PLATFORM_RESTRUCTURE.md).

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

Rutas (hash): `#/portal`, `#/marketplace`, `#/gestion/...`, `#/gerencia`. Ver la tabla completa en el documento de arquitectura.

```
src/
  ecosistema/   App Shell: rutas, barra global, portal, marketplace, gestión interna, gerencia y datos compartidos
  tienda/       Catálogo, simuladores, campañas, conversación de WhatsApp, CRM y resultados (reutilizados)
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

`vite.config.js` usa `base: './'` y la navegación usa rutas hash (`#/…`), por lo que el sitio
funciona bajo cualquier nombre de repositorio, admite enlaces directos y no produce 404 al recargar.
