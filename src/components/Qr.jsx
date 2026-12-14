/** Código QR decorativo (patrón fijo, no codifica datos reales). */
export default function Qr({ size = 56 }) {
  const n = 21
  const finder = (x, y) => (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13)
  const inFinder = (x, y) => {
    const fx = x > 13 ? x - 14 : x
    const fy = y > 13 ? y - 14 : y
    return fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5)
  }
  const cells = []
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const on = finder(x, y) ? inFinder(x, y) : (x * 7 + y * 13 + ((x * y) % 5)) % 3 === 0
      if (on) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />)
    }
  return (
    <svg viewBox={`0 0 ${n} ${n}`} width={size} height={size} fill="#09090B" role="img" aria-label="Código QR de verificación (decorativo)">
      {cells}
    </svg>
  )
}
