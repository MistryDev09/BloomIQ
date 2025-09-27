// apps/bloom-iq-demo/src/tests/Settings.test.jsx
import { render, screen } from '@testing-library/react'
import { describe, test, vi, expect } from 'vitest'
import React from 'react'
import { Table } from '../components/Settings'

describe('Settings component', () => {
  const test_presets = [
    {
      label: 'preset_1',
      targets: { Knowledge: 1, Comprehension: 1, Application: 1, Analysis: 1, Evaluation: 1, Synthesis: 1 },
    },
    {
      label: 'preset_2',
      targets: { Knowledge: 1, Comprehension: 1, Application: 1, Analysis: 1, Evaluation: 1, Synthesis: 1 },
    },
    {
      label: 'preset_3',
      targets: { Knowledge: 1, Comprehension: 1, Application: 1, Analysis: 1, Evaluation: 1, Synthesis: 1 },
    },
  ]

  const levels = ['Knowledge', 'Comprehension', 'Application', 'Analysis', 'Evaluation', 'Synthesis']

  test('renders table headings', () => {
    const setPresets = vi.fn()
    render(<Table presets={[]} setPresets={setPresets} />)

    const headers = screen.getAllByRole('columnheader')
    expect(headers).toHaveLength(levels.length + 2) // +2 for empty first cell and Total
    levels.forEach((level, index) => {
      expect(headers[index + 1]).toHaveTextContent(level)
    })
  })

  test('renders preset values correctly', () => {
    const setPresets = vi.fn()
    render(<Table presets={test_presets} setPresets={setPresets} />)

    // Check preset labels
    test_presets.forEach((preset) => {
      expect(screen.getByText(preset.label)).toBeInTheDocument()
    })

    // Check inputs
    const inputs = screen.getAllByRole('spinbutton')
    inputs.forEach((input) => {
      expect(parseInt(input.value, 10)).toBe(1)
    })
  })
})
