import { describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import TimeSlotPicker from './TimeSlotPicker'

describe('TimeSlotPicker', () => {
  it('renderiza todos los slots de hora predefinidos', () => {
    render(<TimeSlotPicker value="10:00" onChange={vi.fn()} />)

    expect(screen.getByText('08:00')).toBeInTheDocument()
    expect(screen.getByText('10:00')).toBeInTheDocument()
    expect(screen.getByText('22:00')).toBeInTheDocument()
  })

  it('llama al onChange al seleccionar un slot', () => {
    const onChange = vi.fn()
    render(<TimeSlotPicker value="08:00" onChange={onChange} />)

    fireEvent.click(screen.getByText('14:30'))
    expect(onChange).toHaveBeenCalledWith('14:30')
  })

  it('destaca el slot actualmente seleccionado', () => {
    render(<TimeSlotPicker value="12:00" onChange={vi.fn()} />)

    const slot12 = screen.getByText('12:00').closest('button')
    expect(slot12).toHaveClass('bg-blue-600')
    expect(slot12).toHaveClass('text-white')
  })

  it('deshabilita los slots cuando disabled=true', () => {
    render(<TimeSlotPicker value="10:00" onChange={vi.fn()} disabled />)

    const slot08 = screen.getByText('08:00').closest('button')
    expect(slot08).toBeDisabled()
  })
})
