/**
 * Panel de prueba del cascarón.
 *
 * El shell no sabe qué es esto: el manifest declara el panel y el botón,
 * y este componente usa SOLO primitivas genéricas del shell (window.leand).
 * Cualquier lógica de producto (IA, tools, etc.) tendría que vivir aquí
 * o en el Extension Host de esta extensión.
 */
declare global {
  interface Window {
    leand?: {
      dialogs?: {
        confirm(spec: {
          title: string
          message?: string
          danger?: boolean
        }): Promise<boolean>
      }
      notifications?: { show(spec: { message: string }): unknown }
      commands?: {
        register(spec: { id: string; title: string; run(): void }): unknown
      }
    }
  }
}

export default function Panel() {
  const shell = typeof window === 'undefined' ? undefined : window.leand

  async function ask() {
    const ok = await shell?.dialogs?.confirm({
      title: '¿Abrir el diálogo del shell?',
      message: 'El cascarón pinta el diálogo; la extensión decide cuándo pedirlo.',
      danger: false
    })
    shell?.notifications?.show?.({
      message: ok ? 'Confirmado por la extensión' : 'Cancelado'
    })
  }

  return (
    <div style={{ padding: 20, display: 'grid', gap: 12 }}>
      <strong>Mi Panel</strong>
      <p style={{ opacity: 0.7, margin: 0 }}>
        Panel contribuido por <code>mi-panel</code>. Sin código de IDE en el core.
      </p>
      <button type="button" onClick={() => void ask()}>
        Probar diálogo del shell
      </button>
    </div>
  )
}
