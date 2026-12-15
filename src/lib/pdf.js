// Generador mínimo de PDF (A4, texto y gráficos vectoriales) sin dependencias.
// Usa las fuentes estándar Helvetica y Helvetica-Bold con codificación WinAnsi,
// suficiente para español. Coordenadas en puntos, con origen arriba a la izquierda.

const ANCHO = 595.28
const ALTO = 841.89

// Anchos de Helvetica (por mil) para los caracteres 32 a 126.
const W = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584]
const WB = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584]
const OTROS = { '¿': 611, '¡': 333, '«': 556, '»': 556, '·': 278, '•': 350, '°': 400, '–': 556, '—': 1000, '…': 1000, 'º': 365, 'ª': 370 }
// Caracteres fuera de Latin-1 que WinAnsi sí tiene, y sustitutos para los que no.
const WIN = { '•': 0x95, '…': 0x85, '–': 0x96, '—': 0x97, '“': 0x93, '”': 0x94, '‘': 0x91, '’': 0x92, '€': 0x80 }
const CAMBIO = { '−': '-', '≥': '>=', '≤': '<=', '×': 'x', '→': '>' }

const limpiar = (s) => String(s).replace(/[−≥≤×→]/g, (c) => CAMBIO[c])
function anchoDe(c, bold) {
  const k = c.charCodeAt(0)
  if (k >= 32 && k <= 126) return (bold ? WB : W)[k - 32]
  if (OTROS[c]) return OTROS[c]
  const base = c.normalize('NFD')[0]
  const b = base.charCodeAt(0)
  return b >= 32 && b <= 126 ? (bold ? WB : W)[b - 32] : 556
}
const hex = (s) => {
  let out = ''
  for (const c of limpiar(s)) {
    const k = WIN[c] ?? c.charCodeAt(0)
    out += (k < 256 ? k : 63).toString(16).padStart(2, '0')
  }
  return out
}
const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ')
const n = (v) => Number(v).toFixed(2)

export function crearPdf({ titulo = 'Documento' } = {}) {
  const paginas = [[]]
  let ops = paginas[0]
  const y = (v) => n(ALTO - v)

  const doc = {
    ancho: ANCHO,
    alto: ALTO,
    get paginas() {
      return paginas.length
    },
    nueva() {
      ops = []
      paginas.push(ops)
    },
    /** Ejecuta `fn(numero, total)` sobre cada página ya creada (para pies de página). */
    cadaPagina(fn) {
      paginas.forEach((p, i) => {
        ops = p
        fn(i + 1, paginas.length)
      })
    },
    medir: (s, size = 10, bold = false) => ([...limpiar(s)].reduce((t, c) => t + anchoDe(c, bold), 0) * size) / 1000,
    texto(s, x, yy, { size = 10, bold = false, color = '#172B3A', align = 'left' } = {}) {
      const w = align === 'left' ? 0 : doc.medir(s, size, bold)
      const x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x
      ops.push(`BT /${bold ? 'F2' : 'F1'} ${n(size)} Tf ${rgb(color)} rg ${n(x0)} ${y(yy)} Td <${hex(s)}> Tj ET`)
    },
    partir(s, max, size = 10, bold = false) {
      const lineas = []
      let linea = ''
      for (const palabra of String(s).split(/\s+/)) {
        const prueba = linea ? `${linea} ${palabra}` : palabra
        if (doc.medir(prueba, size, bold) <= max || !linea) linea = prueba
        else {
          lineas.push(linea)
          linea = palabra
        }
      }
      if (linea) lineas.push(linea)
      return lineas
    },
    /** Párrafo con salto de línea automático. Devuelve la coordenada `y` donde termina. */
    parrafo(s, x, yy, max, { size = 10, bold = false, color = '#172B3A', salto = size * 1.42 } = {}) {
      for (const l of doc.partir(s, max, size, bold)) {
        doc.texto(l, x, yy, { size, bold, color })
        yy += salto
      }
      return yy
    },
    rect(x, yy, w, h, fill, borde) {
      if (fill) ops.push(`${rgb(fill)} rg ${n(x)} ${y(yy + h)} ${n(w)} ${n(h)} re f`)
      if (borde) ops.push(`${rgb(borde)} RG 0.75 w ${n(x)} ${y(yy + h)} ${n(w)} ${n(h)} re S`)
    },
    linea(x1, y1, x2, y2, color = '#DFE4EA', grosor = 0.75, guion = false) {
      ops.push(`${rgb(color)} RG ${n(grosor)} w ${guion ? '[3 3] 0 d' : '[] 0 d'} ${n(x1)} ${y(y1)} m ${n(x2)} ${y(y2)} l S [] 0 d`)
    },
    trazo(puntos, color = '#0c5795', grosor = 1.6) {
      if (puntos.length < 2) return
      ops.push(`${rgb(color)} RG ${n(grosor)} w 1 j 1 J ${puntos.map(([px, py], i) => `${n(px)} ${y(py)} ${i ? 'l' : 'm'}`).join(' ')} S`)
    },
    circulo(cx, cy, r, fill) {
      const k = r * 0.5523
      const Y = (v) => n(ALTO - v)
      ops.push(`${rgb(fill)} rg ${n(cx + r)} ${Y(cy)} m ${n(cx + r)} ${Y(cy - k)} ${n(cx + k)} ${Y(cy - r)} ${n(cx)} ${Y(cy - r)} c ${n(cx - k)} ${Y(cy - r)} ${n(cx - r)} ${Y(cy - k)} ${n(cx - r)} ${Y(cy)} c ${n(cx - r)} ${Y(cy + k)} ${n(cx - k)} ${Y(cy + r)} ${n(cx)} ${Y(cy + r)} c ${n(cx + k)} ${Y(cy + r)} ${n(cx + r)} ${Y(cy + k)} ${n(cx + r)} ${Y(cy)} c f`)
    },
    /** Bytes del archivo PDF terminado. */
    bytes() {
      const objetos = []
      const poner = (cuerpo) => objetos.push(cuerpo)
      const fecha = new Date().toISOString().replace(/\D/g, '').slice(0, 14)
      poner('<< /Type /Catalog /Pages 2 0 R >>')
      poner(`<< /Type /Pages /Kids [${paginas.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] /Count ${paginas.length} >>`)
      poner('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
      poner('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')
      poner(`<< /Title <${hex(titulo)}> /Producer <${hex('Demostración COAC Politécnica')}> /CreationDate (D:${fecha}Z) >>`)
      for (const p of paginas) {
        const flujo = p.join('\n')
        poner(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(ANCHO)} ${n(ALTO)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${objetos.length + 2} 0 R >>`)
        poner(`<< /Length ${flujo.length} >>\nstream\n${flujo}\nendstream`)
      }
      let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'
      const pos = []
      objetos.forEach((o, i) => {
        pos.push(out.length)
        out += `${i + 1} 0 obj\n${o}\nendobj\n`
      })
      const xref = out.length
      out += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${pos.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`
      const bytes = new Uint8Array(out.length)
      for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff
      return bytes
    },
  }
  return doc
}

/** Descarga los bytes como un archivo en el navegador. */
export function descargar(bytes, nombre) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre })
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/* ───────────── Piezas comunes de los documentos de la demo ───────────── */

export const MARCA = { azul: '#0c5795', oscuro: '#0a2f4e', acento: '#e0a81b', tinta: '#172B3A', gris: '#5B6B79', linea: '#DFE4EA', suave: '#F5F7FA' }
export const MARGEN = 48

/** Cabecera con la marca de la Cooperativa. Devuelve la `y` donde empieza el contenido. */
export function cabecera(doc, { titulo, subtitulo }) {
  doc.rect(0, 0, doc.ancho, 74, MARCA.oscuro)
  doc.rect(0, 74, doc.ancho, 4, MARCA.acento)
  doc.texto('COOPERATIVA DE AHORRO Y CRÉDITO', MARGEN, 32, { size: 9, color: '#C9D8E6', bold: true })
  doc.texto('POLITÉCNICA', MARGEN, 54, { size: 21, bold: true, color: '#FFFFFF' })
  doc.texto('Documento de demostración', doc.ancho - MARGEN, 46, { size: 9.5, color: '#C9D8E6', align: 'right' })
  doc.texto(titulo, MARGEN, 114, { size: 20, bold: true })
  if (subtitulo) doc.texto(subtitulo, MARGEN, 132, { size: 10.5, color: MARCA.gris })
  return 152
}

/** Aviso visible de datos simulados. Devuelve la `y` siguiente. */
export function aviso(doc, y, texto) {
  const ancho = doc.ancho - MARGEN * 2
  const lineas = doc.partir(texto, ancho - 24, 9.5)
  const alto = 30 + lineas.length * 13
  doc.rect(MARGEN, y, ancho, alto, '#FFF6DC', MARCA.acento)
  doc.rect(MARGEN, y, 4, alto, MARCA.acento)
  doc.texto('DATOS SIMULADOS', MARGEN + 14, y + 17, { size: 9.5, bold: true, color: '#5C4300' })
  lineas.forEach((l, i) => doc.texto(l, MARGEN + 14, y + 31 + i * 13, { size: 9.5, color: '#5C4300' }))
  return y + alto + 18
}

export function seccion(doc, y, titulo) {
  doc.texto(titulo, MARGEN, y, { size: 12.5, bold: true, color: MARCA.oscuro })
  doc.linea(MARGEN, y + 6, doc.ancho - MARGEN, y + 6, MARCA.linea)
  return y + 24
}

export function pies(doc, texto) {
  doc.cadaPagina((num, total) => {
    doc.linea(MARGEN, doc.alto - 44, doc.ancho - MARGEN, doc.alto - 44, MARCA.linea)
    doc.texto(texto, MARGEN, doc.alto - 30, { size: 8.5, color: MARCA.gris })
    doc.texto(`Página ${num} de ${total}`, doc.ancho - MARGEN, doc.alto - 30, { size: 8.5, color: MARCA.gris, align: 'right' })
  })
}

/** Fila de indicadores en cajas. Devuelve la `y` siguiente. */
export function indicadores(doc, y, kpis) {
  const hueco = 10
  const w = (doc.ancho - MARGEN * 2 - hueco * (kpis.length - 1)) / kpis.length
  kpis.forEach((k, i) => {
    const x = MARGEN + i * (w + hueco)
    doc.rect(x, y, w, 62, MARCA.suave, MARCA.linea)
    doc.texto(doc.partir(k.label, w - 16, 8.5)[0], x + 8, y + 16, { size: 8.5, color: MARCA.gris })
    let size = 15
    while (size > 9 && doc.medir(k.value, size, true) > w - 16) size -= 0.5
    doc.texto(k.value, x + 8, y + 37, { size, bold: true, color: k.tone === 'red' ? '#B42318' : k.tone === 'green' ? '#067647' : MARCA.tinta })
    doc.texto(doc.partir(k.note ?? '', w - 16, 8)[0] ?? '', x + 8, y + 52, { size: 8, color: MARCA.gris })
  })
  return y + 62 + 20
}

/** Barras horizontales. `datos`: [{ x, y }]. Devuelve la `y` siguiente. */
export function barras(doc, y, datos, formato, { color = MARCA.azul, etiqueta = 150 } = {}) {
  const ancho = doc.ancho - MARGEN * 2 - etiqueta - 70
  const max = Math.max(...datos.map((d) => Math.abs(d.y)), 1e-9)
  datos.forEach((d, i) => {
    const yy = y + i * 20
    doc.texto(doc.partir(d.x, etiqueta - 8, 9.5)[0], MARGEN, yy + 10, { size: 9.5 })
    const w = Math.max(1.5, (Math.abs(d.y) / max) * ancho)
    doc.rect(MARGEN + etiqueta, yy + 1, w, 12, d.y < 0 ? '#B42318' : color)
    doc.texto(formato(d.y), MARGEN + etiqueta + w + 6, yy + 10.5, { size: 9.5, bold: true })
  })
  return y + datos.length * 20 + 16
}

/** Línea de una serie con eje y rejilla. Devuelve la `y` siguiente. */
export function lineaSerie(doc, y, datos, formato, { alto = 130, color = MARCA.azul } = {}) {
  const x0 = MARGEN + 52
  const x1 = doc.ancho - MARGEN - 46
  const vals = datos.map((d) => d.y)
  let min = Math.min(...vals)
  let max = Math.max(...vals)
  const holgura = (max - min || Math.abs(max) || 1) * 0.15
  min -= holgura
  max += holgura
  const py = (v) => y + alto - ((v - min) / (max - min)) * alto
  const px = (i) => x0 + (datos.length > 1 ? (i / (datos.length - 1)) * (x1 - x0) : 0)
  for (let g = 0; g <= 3; g++) {
    const v = min + ((max - min) * g) / 3
    doc.linea(x0, py(v), x1, py(v), MARCA.linea, 0.5)
    doc.texto(formato(v), x0 - 6, py(v) + 3, { size: 8, color: MARCA.gris, align: 'right' })
  }
  doc.trazo(datos.map((d, i) => [px(i), py(d.y)]), color)
  const cada = Math.ceil(datos.length / 7)
  datos.forEach((d, i) => {
    if (i % cada === 0 || i === datos.length - 1) doc.texto(d.x, px(i), y + alto + 13, { size: 8, color: MARCA.gris, align: 'center' })
  })
  const u = datos.length - 1
  doc.circulo(px(u), py(datos[u].y), 3, color)
  doc.texto(formato(datos[u].y), px(u) + 6, py(datos[u].y) + 3, { size: 8.5, bold: true })
  return y + alto + 32
}

/** Tabla simple. Devuelve la `y` siguiente. */
export function tabla(doc, y, cols, filas, anchos) {
  const total = doc.ancho - MARGEN * 2
  const ws = anchos ?? cols.map(() => total / cols.length)
  const xs = ws.map((_, i) => MARGEN + ws.slice(0, i).reduce((a, b) => a + b, 0))
  doc.rect(MARGEN, y, total, 18, MARCA.suave)
  cols.forEach((c, i) => doc.texto(c, i ? xs[i] + ws[i] - 6 : xs[i] + 6, y + 12.5, { size: 8.5, bold: true, color: MARCA.gris, align: i ? 'right' : 'left' }))
  y += 18
  filas.forEach((f) => {
    f.forEach((c, i) => doc.texto(String(c), i ? xs[i] + ws[i] - 6 : xs[i] + 6, y + 12, { size: 9.5, align: i ? 'right' : 'left' }))
    doc.linea(MARGEN, y + 17, MARGEN + total, y + 17, MARCA.linea, 0.5)
    y += 17
  })
  return y + 16
}
