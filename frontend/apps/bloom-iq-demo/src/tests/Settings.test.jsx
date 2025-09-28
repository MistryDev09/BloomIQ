// apps/bloom-iq-demo/src/tests/Settings.test.jsx
import { render, screen } from '@testing-library/react'
import { describe, test, vi, expect } from 'vitest'
import React from 'react'
import { Table } from '../components/Settings'

/*
  This test suite verifies the Settings component, particularly the Table sub-component.
  It checks that the table headings render correctly and that preset values are displayed as expected.
  Mock functions are used to simulate state updates.
*/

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

  test('renders table headings', () => { // test: renders correct table headings
    const setPresets = vi.fn()
    render(<Table presets={[]} setPresets={setPresets} />)

    const headers = screen.getAllByRole('columnheader')
    expect(headers).toHaveLength(levels.length + 2) // +2 for empty first cell and Total
    levels.forEach((level, index) => {
      expect(headers[index + 1]).toHaveTextContent(level)
    })
  })

  test('renders preset values correctly', () => { // test: renders preset values correctly
    const setPresets = vi.fn()
    render(<Table presets={test_presets} setPresets={setPresets} />)

    test_presets.forEach((preset) => {
      expect(screen.getByText(preset.label)).toBeInTheDocument()
    })

    const inputs = screen.getAllByRole('spinbutton')
    inputs.forEach((input) => {
      expect(parseInt(input.value, 10)).toBe(1)
    })
  })
})
