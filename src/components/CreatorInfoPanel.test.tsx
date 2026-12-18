import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import CreatorInfoPanel from './CreatorInfoPanel'

describe('CreatorInfoPanel', () => {
  it('renderiza sin errores cuando no está autenticado', () => {
    // Sin token válido, el componente retorna null
    const { container } = render(<CreatorInfoPanel />)
    expect(container).toBeTruthy()
  })

  it('no muestra datos de creador sin autenticación', () => {
    render(<CreatorInfoPanel />)
    expect(screen.queryByText(/usuario_prueba/i)).toBeNull()
    expect(screen.queryByText(/PÚBLICO|Público/i)).toBeNull()
  })
})
