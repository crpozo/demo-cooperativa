# Ecosistema Digital Politécnica · Reestructuración de la plataforma (fase 1)

Demostración comercial para la Cooperativa de Ahorro y Crédito Politécnica. Todo es simulado:
sin backend, sin autenticación, sin pagos ni envío real de mensajes.

## 1. Arquitectura actual (auditoría)

**Stack:** React 18 + Vite 6 + Tailwind 3, `lucide-react` (iconos) y `recharts` (gráficos).
Sin router: la navegación era estado de React. `vite.config.js` usa `base: './'`, por lo que el
sitio funciona bajo `/demo-cooperativa/` en GitHub Pages. Pruebas: `node --test tests/*.test.js`
(65 pruebas de lógica). No hay lint ni type checking configurados.

**Dos áreas mezcladas:**

| Área | Entrada | Contenido |
| --- | --- | --- |
| Agentes inteligentes | `App.jsx` → `Hub` (inicio) + `Sidebar` con 11 módulos (`src/tabs`) | Demostraciones de agentes con cursor, pipeline, modo presentación (`PresentationBar`), ajustes (`SettingsPanel`) |
| Tienda financiera | `src/tienda/TiendaApp.jsx` (carga diferida) | 5 pestañas: Catálogo (socio), Campañas, Conversaciones, Oportunidades, Resultados (personal interno) |

El socio y el personal compartían la misma barra de pestañas de la Tienda; la IA era una categoría
de navegación en sí misma.

### Inventario de experiencias de IA

| Experiencia (id) | Problema que resuelve | Componentes | Datos | Dependencias | Nuevo espacio |
| --- | --- | --- | --- | --- | --- |
| Solicitud de crédito (`credito`) | Leer documentos, OCR de cédula, validar, armar expediente | `CreditTab`, `CreditScenes`, `CreditDocs`, `Pipeline` | `data/credit.js`, `data/socios.js` (Carlos) | `AgentContext` | Gestión › Solicitudes › Análisis documental |
| Atención por nota de voz (`cobranza`/`voz`) | Responder audios de socios al instante | `CollectionsTab` | `data/collections.js` | `AgentContext` | Gestión › Conversaciones › Nota de voz |
| Llamada en vivo (`llamada`) | Llamadas de cobranza con voz real | `CallTab`, `CallPanels`, `voice/*` | `voice/casoLlamada.js` | Web Speech / voz configurada (sin llamadas de pago en pruebas) | Gestión › Conversaciones › Llamada en vivo |
| WhatsApp comercial (Tienda) | Conversación de campaña hasta la solicitud | `ConversacionDemo`, `Navegador`, `Movil` | `tienda/demo/*`, `tienda/motor/conversacion.js` | `TiendaContext`, servicio en vivo opcional | Gestión › Conversaciones › WhatsApp comercial |
| Campañas (Tienda) | Crear y enviar campañas segmentadas | `CampanaDemo`, `Campanas`, `Envio` | `tienda/motor/campana.js` | `TiendaContext` | Gestión › Campañas |
| Venta cruzada (`comercial`) | Calificar socios y proponer producto | `CommercialTab` | `data/commercial.js` | `AgentContext` | Gestión › Campañas › Venta cruzada |
| Cobranza preventiva (`cobranza`/`preventiva`) | Contactar antes del vencimiento | `CollectionsTab` | `data/collections.js` | `AgentContext` | Gestión › Automatizaciones |
| Prevención de estafas (`escudo`) | Detener transferencias sospechosas | `ShieldTab` | `data/shield.js` | `AgentContext` | Gestión › Automatizaciones |
| Cumplimiento UAFE (`cumplimiento`) | Reportes de operaciones inusuales | `ComplianceTab` | `data/compliance.js` | `AgentContext` | Gestión › Automatizaciones |
| Conciliación diaria (`operacion`/`conciliacion`) | Cuadrar movimientos | `OperationsTab` | `data/operations.js` | `AgentContext` | Gestión › Automatizaciones |
| Centro de operaciones (`centro`) | Varios agentes en paralelo | `CentroTab` | `centro/*` | `AgentContext` | Gestión › Automatizaciones |
| Visita de campo e indicadores (`campo`) | Visitas y fichas de microcrédito | `FieldTab` | `data/field.js` | `AgentContext` | Gestión › Automatizaciones |
| Agencias (`agencias`) | Búsqueda nacional de socios por agencia | `AgenciasTab` | `data/agencias.js` | — | Gestión › Socios › Por agencia |
| Asistente gerencial (`operacion`/`tablero`) | Consultas ejecutivas e informe PDF | `GerenciaAsistente` | `gerencia/*` | `AgentContext` | Gerencia › Asistente de análisis |
| Impacto estimado (`impacto`) | Estimar el valor de la automatización | `ImpactoTab` | `impacto/*` | — | Gerencia › Impacto estimado |
| Buscador del catálogo | Encontrar productos por objetivo | `Catalogo` | `tienda/datos/catalogo.js` | — | Portal financiero (y Marketplace en fase 2) |

## 2. Arquitectura propuesta

Cuatro espacios conectados bajo una barra global de demostración (`EcosistemaBar`):

| Espacio | Público | Personalidad | Navegación contextual |
| --- | --- | --- | --- |
| Portal financiero | Socio / público | Institucional y cercano | Cabecera del sitio de la Cooperativa |
| Marketplace (PoliMarket) | Socio | Visual, de productos y ofertas | Cabecera propia con buscador y categorías |
| Gestión interna | Personal operativo | CRM financiero, denso y ordenado | Menú lateral colapsable + pestañas de sección |
| Gerencia | Equipo ejecutivo | Sobrio y analítico | Pestañas + selector de periodo |

La barra global es exclusiva de la demo (indicador «Entorno de demostración»); en producción un
socio no vería Gestión ni Gerencia. Reúne el cambio de espacio, Reiniciar demo, Ajustes y pantalla
completa. En el modo Presentar se oculta.

```
src/
  App.jsx                      App Shell: proveedores, barra global, espacio activo
  ecosistema/
    rutas.js                   Tabla de rutas hash ↔ espacio, sección, módulo de agente
    useRuta.js                 Hook del enrutador hash (sin dependencias)
    EcosistemaBar.jsx          Navegación global
    datos/entidades.js         Agencias, oficiales de cuenta e identificadores comunes
    datos/solicitudes.js       Bandeja única de solicitudes de crédito (con oficial y agencia)
    datos/marketplace.js       Categorías, aliados y ofertas simuladas de PoliMarket
    datos/modelo.js            Escenario financiero simulado único (ver GERENCIA_REDESIGN.md)
    datos/indicadores.js       Indicadores de Gerencia, asistente e informe
    agentes/AgentesHost.jsx    Motor de demostraciones de agentes (antes Shell de App.jsx)
    portal/PortalApp.jsx       Catálogo + cabecera del sitio + consulta por WhatsApp
    marketplace/MarketplaceApp.jsx
    gestion/*                  Menú lateral, Inicio, Socios, Solicitudes, Portafolio, Convenios, Automatizaciones
    gerencia/GerenciaApp.jsx
  tienda/                      Se conserva: catálogo, motores, vistas de campañas, etc.
  tabs/, components/, data/    Se conservan: demostraciones de agentes
```

## 3. Rutas (hash routing)

Se usa `#/…` porque GitHub Pages no reescribe rutas: recargar, abrir un enlace directo y los
botones atrás/adelante funcionan sin 404 y sin tocar `base: './'`.

| Ruta | Contenido |
| --- | --- |
| `#/portal` | Catálogo financiero (página comercial) |
| `#/portal?producto=cred-vehicular` | Ficha de producto |
| `#/marketplace` · `?categoria=vehiculos&desde=cred-vehicular` | PoliMarket con parámetros desde el portal |
| `#/gestion` | Inicio operativo |
| `#/gestion/socios` · `/socios/S-00001` · `/socios/agencias` | Cartera, perfil del socio, búsqueda por agencia |
| `#/gestion/solicitudes` · `/solicitudes/analisis` | Bandeja de solicitudes, análisis documental (agente) |
| `#/gestion/conversaciones` · `/nota-de-voz` · `/llamada` | WhatsApp comercial, nota de voz, llamada en vivo |
| `#/gestion/campanas` · `/campanas/venta-cruzada` | Campañas, venta cruzada |
| `#/gestion/portafolio`, `#/gestion/convenios` | Estructuras base |
| `#/gestion/automatizaciones` · `/cobranza` `/estafas` `/cumplimiento` `/conciliacion` `/centro` `/campo` `/campo-indicadores` | Índice por proceso y cada demostración |
| `#/gestion/resultados` | Resultados comerciales |
| `#/gerencia` · `/asistente` · `/impacto` | Indicadores, asistente de análisis, impacto estimado |

Rutas desconocidas o vacías llevan a `#/portal`.

## 4. Mapeo de componentes

| Antes | Después |
| --- | --- |
| `Hub` (inicio de Agentes) | Gestión › Automatizaciones (índice por proceso + presentación guiada) |
| `Sidebar` de Agentes | Menú lateral de Gestión interna |
| Selector «Agentes / Tienda» | `EcosistemaBar` (4 espacios) |
| Tienda › Catálogo | Portal financiero |
| Tienda › Campañas | Gestión › Campañas |
| Tienda › Conversaciones | Gestión › Conversaciones |
| Tienda › Oportunidades (`OportunidadDemo` + `Oportunidades`) | Gestión › Socios (perfil del socio + cartera) |
| Tienda › Resultados | Gestión › Resultados |
| `TiendaProvider` dentro de `TiendaApp` | Proveedor global (estado compartido de la demo) |
| Shell de `App.jsx` (sidebar, cabecera, presentación) | `ecosistema/agentes/AgentesHost.jsx` + barras de Gestión y Gerencia |

`components/Hub.jsx`, `components/Sidebar.jsx` y `tienda/TiendaApp.jsx` ya no se usan en la
navegación; se conservan sin cambios como referencia y para reutilizar piezas en la fase 2.

## 5. Estrategia de reutilización

- Los 11 módulos de agentes se montan una sola vez en `AgentesHost`, que permanece montado
  (oculto) y conserva el estado al cambiar de espacio, como hacía el Shell original. El módulo
  visible lo decide la ruta; los selectores internos de sub‑vista navegan a la ruta equivalente.
- Las vistas de la Tienda se reutilizan tal cual. `s.ui.seccion` se sincroniza con la ruta en
  ambos sentidos, así que las acciones internas (por ejemplo «Revisar conversación») siguen funcionando.
- El alto de las vistas a pantalla completa deja de suponer 56 px de cabecera: usa `--chrome`.
- Datos: agencias de `data/agencias.js`, indicadores de `gerencia/datos.js`, catálogo de
  `tienda/datos/catalogo.js`. Nada se duplica.

## 6. Estado compartido

El estado persistente sigue siendo el de `TiendaContext` (una sola clave en `localStorage` y un solo
«Reiniciar demo»). Se agrega `s.eco` para el recorrido futuro portal → marketplace → solicitud →
gestión → gerencia: favoritos y selección del marketplace y solicitudes originadas en convenios.
Identificadores estables:

- Socios: `S-00001` (Andrés Torres) y el resto de la base ficticia; Carlos Mendoza `N.º 004817` (Matriz Quito, oficial Sofía Almeida).
- Solicitudes: `SOL-2026-004821` (Andrés), `SOL-2026-004817` (Carlos), `SC-2026-41xx` (cartera en trámite).
- Oficina: `matriz` (Matriz Quito, única oficina publicada por la Cooperativa).
- Oficiales: `OF-01` a `OF-05` en `ecosistema/datos/institucion.js`, todos en Matriz Quito.
- Productos: ids del catálogo (`cred-vehicular`, `cred-consumo`, `ben-telefonia`…).

**Requisito de la reunión:** toda solicitud de crédito interna muestra el oficial de cuenta
responsable y su agencia, en listados y en detalle.

## 7. Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Vistas de la Tienda con alto fijo `100dvh-56px` | Variable `--chrome` por espacio |
| Pérdida de estado de agentes al navegar | `AgentesHost` siempre montado |
| Bucle de sincronización ruta ↔ `s.ui.seccion` | Efectos separados por origen del cambio |
| Estado guardado con la versión anterior | Versión del estado sube a 5; el estado viejo se descarta |
| Llamada en vivo y servicio de WhatsApp real | No se modifican; las pruebas no los ejecutan |
| Bundle principal mayor (la Tienda ya no se carga en diferido) | Aceptable para la demo; dividir en fase 2 |
| Convenios y marcas del marketplace | Rotulados como convenios simulados; marcas en texto, sin logotipos |

## 8. Decisiones técnicas

- Enrutador hash propio (≈40 líneas) en lugar de `react-router`: sin dependencias nuevas.
- Barra global en enlaces `<a href="#/…">`: teclado, clic medio y atrás/adelante nativos.
- Gerencia calcula colocación, provisiones y cobertura a partir de la cartera ficticia existente,
  con supuestos documentados en `ecosistema/datos/gerencia.js`. No son cifras regulatorias.

## 9. Pendiente para siguientes fases

- Marketplace completo: catálogo, fichas, favoritos, comparador, simulación con crédito, solicitud.
- Recorrido de punta a punta con `s.eco.solicitudes` reflejado en Gestión y Gerencia.
- Convenios: alta de aliados, ofertas, vigencias y aprobaciones.
- Portafolio: edición de condiciones y publicación en el portal.
- Gerencia: cartera por agencia y oficial, metas, captaciones, resultados del marketplace.
- División del bundle por espacio y pruebas de interfaz automatizadas.

## 10. Estado de la fase 1 (implementado)

- Selector de aplicaciones (`ecosistema/AppSwitcher.jsx`) integrado en el encabezado de cada app,
  sin barra global: botón de nueve puntos, panel 2 × 2 con las cuatro aplicaciones y, al pie,
  aviso de datos simulados, Reiniciar demostración, Configuración y Pantalla completa. Atajo
  Ctrl/Cmd + K, flechas dentro de la cuadrícula, Escape devuelve el foco. Etiqueta «Demo» discreta
  en cada encabezado. (Sustituye a la barra global de la primera iteración.)
- Portal financiero con el catálogo completo, cabecera del sitio y accesos a PoliMarket
  (crédito vehicular, crédito de consumo, crédito PC, seguro vehicular, beneficios, telefonía Movistar).
- PoliMarket con portada, marcas aliadas, ofertas con precio comercial y de socio, ahorro,
  favoritos y detalle; recibe `categoria` y `desde` desde el portal.
- Gestión interna con menú lateral colapsable (Inicio, Socios, Solicitudes, Conversaciones,
  Campañas, Portafolio, Convenios, Automatizaciones, Resultados) y botón Presentar en los agentes.
- Oficial de cuenta y agencia visibles en la bandeja de solicitudes, la cartera de socios, el perfil
  del socio, el documento y comprobante PDF de la solicitud y el encabezado del análisis documental.
- Gerencia con los cinco indicadores, selector de periodo (quincena, mes, trimestre, 12 meses),
  evolución mensual, detalle por agencia, asistente de análisis e impacto estimado.

Validación: `npm run build` y `npm test` (65/65) sin errores; recorrido en navegador a 1920×1080,
1440×900, 1366×768 y 390×844; build servido bajo `/demo-cooperativa/` con recarga, enlace directo y
atrás/adelante. Capturas en `docs/capturas/`.

> Iteración posterior: agencias ficticias eliminadas, escenario financiero centralizado y Gerencia rediseñada. Ver `docs/GERENCIA_REDESIGN.md`.
