# Gerencia y realismo institucional · decisiones de diseño

Iteración sobre el Ecosistema Digital Politécnica (demostración con datos simulados). Dos objetivos:
corregir los datos institucionales de toda la plataforma y convertir Gerencia en una herramienta
ejecutiva de inteligencia de negocios. Se conservan el selector de aplicaciones, las rutas hash y la
compatibilidad con GitHub Pages.

## 1. Fuentes institucionales consultadas

| Fuente | Dato obtenido | Uso en la demo |
| --- | --- | --- |
| coacpolitecnica.fin.ec/Contactanos | Una sola dirección: Av. Toledo N23-148 y Madrid, Edificio Coloma Román, planta baja, Quito | Única oficina: **Matriz Quito** |
| Inclusión Financiera.pdf (indicadores de buen gobierno, corte 31/12/2025) | Socios personas naturales: 4.203 (2023), 4.444 (2024), 4.666 (2025); personas jurídicas: 4 (2024 y 2025) | Referencia de escala. No se muestra como dato actual |
| Balance General.pdf (estado de situación al 31/12/2025) | Activos $33,79 M; cartera de créditos (neta) $17,14 M; obligaciones con el público $27,05 M; patrimonio $4,94 M | Calibración de cartera y captaciones |
| Indicadores Financieros.pdf (al 31/08/2026) | Morosidad total en el orden del 6–7 % y cobertura de cartera problemática en el orden del 110 %; microcrédito con la morosidad más alta | Orden de magnitud del riesgo simulado |
| Página de inicio | Crédito vehicular 11,50 %, ahorro programado, plazo fijo desde $100, app «Cooperativa Digital», contact center y WhatsApp | Coherencia del portafolio (sin cambios) |

**Limitaciones:** los PDF no tienen texto extraíble; se leyeron como imagen en el navegador. Las cifras
del documento de indicadores se leyeron a baja resolución, por eso solo se usan como orden de
magnitud y no se citan como valores exactos. Las cifras de socios del prompt (4.089, 4.296, 4.477)
no coinciden con la versión vigente del documento (4.203, 4.444, 4.666): se usó la vigente.
No se consultaron fuentes de la SEPS. No se mezcló información de otras cooperativas.

## 2. Datos históricos frente a datos simulados

| Concepto | Referencia oficial | Escenario simulado (corte 15/12/2026) |
| --- | --- | --- |
| Socios | 4.670 a dic-2025 (4.666 + 4) | **4.809** (meta interna 4.850) |
| Cartera | $17,14 M neta a dic-2025 | **$19,19 M** bruta; ≈ $17,9 M bruta a dic-2025 |
| Captaciones | $27,05 M a dic-2025 | ≈ $29 M |
| Morosidad | orden del 6–7 % | **6,07 %** (tolerancia interna 5,5 %) |
| Cobertura | orden del 110 % | **108,2 %** |
| Colocación | no publicada | ≈ $8,3 M en 12 meses; ≈ $750 mil al mes |
| Oficinas | 1 | 1 (Matriz Quito) |

Todo lo operativo (operaciones, solicitudes, oficiales, metas, PoliMarket) es ficticio.

## 3. Fuente única de datos

```
ecosistema/datos/
  institucion.js   Oficina, oficiales de cuenta (OF-01…OF-05), corte y referencias oficiales
  modelo.js        Escenario financiero determinista por quincena (48 quincenas)
  indicadores.js   KPIs, series, composición, hallazgos (tablero, asistente e informe)
  solicitudes.js   Bandeja de Gestión interna sobre las solicitudes abiertas del modelo
  marketplace.js   Categorías, aliados y ofertas de PoliMarket (convenios hipotéticos)
```

- `gerencia/datos.js` y `ecosistema/datos/gerencia.js` se eliminaron: generaban cifras propias por
  agencia. El asistente (`gerencia/consultas.js`), el PDF y el tablero leen ahora `modelo.js`.
- La base comercial de la Tienda (`tienda/datos/socios.js`) tiene tantos socios como el modelo al
  corte; la campaña llega a los socios autorizados (82 %).
- Los oficiales vienen de `institucion.js` en toda la plataforma: Tienda, CRM, bandeja, directorio,
  análisis documental y Gerencia. Sin agencias: todos en Matriz Quito.
- Estado persistido: la clave sube a `coac.ecosistema.v6` y se borran solo `coac.tienda.v4` y
  `coac.ecosistema.v5` (propias de esta demo). Otras claves locales no se tocan.

## 4. Fórmulas y supuestos

| Indicador | Tipo | Fórmula |
| --- | --- | --- |
| Colocación | Flujo | Suma de desembolsos del periodo |
| Socios | Saldo | Socios al inicio + nuevos − retirados |
| Cartera improductiva | Saldo | Simplificación: saldo de operaciones con más de 30 días de atraso |
| Morosidad | Saldo | Cartera improductiva ÷ cartera bruta |
| Provisiones | Saldo | Tramos de atraso (al día 1 %, 1–30 d 5 %, 31–60 d 25 %, 61–90 d 50 %, > 90 d 100 %) + genérica 1,5 % de la cartera |
| Cobertura | Saldo | Provisiones ÷ cartera improductiva |
| Cumplimiento | Flujo | Colocado ÷ meta del periodo |
| Tasa de aprobación | Cohorte | Aprobadas ÷ evaluadas, de las solicitudes recibidas en el periodo |
| Ahorro PoliMarket | Flujo | (Precio comercial − precio socio) por beneficio y por compra financiada; planes mensuales × 12 |

- Periodos: quincena (1 quincena), mes (2), trimestre (6), 12 meses (24). Los saldos se comparan con
  el inicio del periodo; los flujos, con el periodo anterior de igual duración.
- Cartera: saldo(q) = saldo(q−1) × (1 − amortización) + colocado(q), por producto.
- Meta: plan anual simulado ($8,9 M en 2026) con la estacionalidad de la demanda; la meta de cada
  oficial es su parte (peso) de la meta total.
- Los tramos de atraso son una agrupación operativa, no una clasificación regulatoria.
- Embudo: etapas acumuladas por cohorte (recibidas ⊇ evaluadas ⊇ aprobadas ⊇ desembolsadas);
  el estado actual de las solicitudes abiertas se muestra aparte.
- PoliMarket opera en piloto desde el 1 de julio de 2026. Su colocación es un subconjunto de la
  colocación total (canal «PoliMarket»), nunca se suma por separado.

Validaciones automáticas (`tests/modelo.test.js`): tramos = cartera, improductiva = tramos > 30 días,
colocación por oficial, producto y canal = total, PoliMarket ⊆ total, metas por oficial = meta total,
composición = 100 %, embudo monótono, estados = total, asistente = tablero, una sola oficina,
ninguna agencia ficticia en el código, formato ecuatoriano.

## 5. Gerencia

Navegación: Resumen ejecutivo · Cartera y riesgos · Gestión comercial · PoliMarket · Asistente IA.
Un solo encabezado (selector de aplicaciones, vistas, periodo, corte, «Generar informe», «Demo»).
El periodo vive en la URL (`?periodo=`) y en la sesión: se conserva entre vistas y al volver del
asistente. «Impacto estimado» salió de las pestañas y se abre desde el selector de aplicaciones,
en «Herramientas de demostración», sin cambios en sus cálculos.

- **Resumen ejecutivo:** cinco indicadores con variación, minigráfico, referencia, estado y ayuda
  (definición y fórmula); colocación mensual con meta y año anterior (60 %); composición de cartera
  en dona con detalle por producto (40 %); evolución de morosidad con tolerancia; rendimiento de
  oficiales ordenable con detalle lateral; hasta tres hallazgos calculados con acciones.
- **Cartera y riesgos:** filtro por línea de producto; seis indicadores; morosidad y cobertura;
  antigüedad de atrasos (clic para filtrar); tabla por producto; operaciones que requieren
  seguimiento (filtros, orden, paginación, detalle lateral). Sin decisiones automáticas.
- **Gestión comercial:** seis indicadores; embudo por cohorte con conversión paso a paso; solicitudes
  en trámite por estado con las de más de 48 h; tabla de oficiales (filtro, orden, totales, detalle
  lateral con evolución, solicitudes activas, operaciones recientes y acceso a Gestión interna);
  canales de origen.
- **PoliMarket:** ocho indicadores, utilización por quincena, embudo consulta → crédito, beneficios
  frente a financiamiento por categoría, financiamiento por categoría y tabla de proveedores.
- **Asistente IA:** ocho preguntas nuevas, sin agencias. Recibe periodo, tema, producto y oficial
  desde el tablero. Sigue siendo una consulta guiada (no texto libre) y lo dice en pantalla.
- **Informe ejecutivo:** vista A4 en `#/gerencia/informe?periodo=…`, con «Imprimir o guardar como
  PDF». El asistente conserva además su resumen descargable en PDF.

Color por significado financiero: azul institucional para datos, verde favorable, rojo desfavorable,
ámbar para advertencias; siempre con flecha, signo o icono además del color.

## 6. Gestión interna

- Bandeja de solicitudes: filtro por oficial (incluye «Sin asignar») en lugar de agencia; columna de
  horas sin atención (> 48 h resaltadas); acepta `?oficial=` desde Gerencia.
- «Por agencia» pasa a «Directorio» y abre directo Matriz Quito.
- Perfiles, CRM, comprobantes y documentos muestran «Oficina: Matriz Quito» y el oficial de cartera.
- Cumplimiento muestra el canal en lugar de la agencia; venta cruzada muestra el número de socio.

## 7. Pendiente

- Calculadora de Impacto: sus valores de ejemplo (1.200 solicitudes al mes) son hipotéticos y no se
  ajustaron a la escala de la Cooperativa, para no alterar la herramienta comercial.
- Resultados de la campaña (Gestión) es un escenario de campaña aislado: sus solicitudes de contacto
  no se integran todavía en la bandeja ni en el embudo de Gerencia.
- La impresión A4 se verificó en pantalla y con reglas de impresión; conviene revisarla en la
  impresora o en «Guardar como PDF» del navegador que se use en la reunión.
- El paquete principal supera 1,5 MB; dividir por aplicación en una fase posterior.
