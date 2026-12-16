const BASE = import.meta.env.BASE_URL

/**
 * Foto de perfil ficticia de Andrés Torres: el mismo recorte en todas las pestañas.
 * Sale de una fotografía local del catálogo (persona ficticia), sin servicios externos.
 */
export function AvatarAndres({ lado = 40, className = '' }) {
  const k = lado / 74 // región de 74 px (en la imagen de 640 px) alrededor del rostro
  return (
    <span
      role="img"
      aria-label="Andrés Torres"
      className={`inline-block shrink-0 rounded-full bg-[#DCE3EA] ${className}`}
      style={{
        width: lado,
        height: lado,
        backgroundImage: `url(${BASE}tienda/ejecutivo-s.webp)`,
        backgroundSize: `${640 * k}px auto`,
        backgroundPosition: `${lado / 2 - 320 * k}px ${lado / 2 - 116 * k}px`,
        backgroundRepeat: 'no-repeat',
      }}
    />
  )
}

const TONOS = ['#DCE8F5', '#FFF1C2', '#E3F1E6', '#F3E4EC', '#E6E3F5', '#E0EEF0']
/** Iniciales de un socio ficticio, para representar a la audiencia sin mostrar datos. */
export const Iniciales = ({ nombre, lado = 36, i = 0, className = '' }) => (
  <span className={`grid shrink-0 place-items-center rounded-full text-[12.5px] font-bold text-tn-deep ${className}`} style={{ width: lado, height: lado, background: TONOS[i % TONOS.length] }} aria-hidden>
    {nombre.split(' ').map((x) => x[0]).slice(0, 2).join('')}
  </span>
)
