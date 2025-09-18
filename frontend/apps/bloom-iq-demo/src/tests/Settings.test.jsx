import { render, screen, fireEvent } from '@testing-library/react'

import {Table, Settings} from '../Settings'
 
describe("Settings component", () => {

  const test_presets = [
    {
      label: "preset_1",
      targets: 
        {
          Remember: 1,
          Understand: 1,
          Apply: 1,
          Analyse: 1,
          Evaluate: 1,
          Create: 1
        }
    },
    {
      label: "preset_2",
      targets: 
        {
          Remember: 1,
          Understand: 1,
          Apply: 1,
          Analyse: 1,
          Evaluate: 1,
          Create: 1
        }
    },
    {
      label: "preset_3",
      targets: 
        {
          Remember: 1,
          Understand: 1,
          Apply: 1,
          Analyse: 1,
          Evaluate: 1,
          Create: 1
        }
    },
  ]

  const levels = ["Remember", "Understand", "Apply", "Analyse", "Evaluate", "Create"]

	test("render table headings", () => { // test: if headings appear

		const setPresets = vi.fn() 

		render( <Table presets={[]} setPresets={setPresets}></Table> )

		const cells = screen.getAllByRole("columnheader") // uses aria-roles
		cells.slice(1).map((c, i) => ( // skip the first empty cell

      expect(c).toHaveTextContent(levels[i]) // do the headings show up

    ))

	})

  test("render some preset values", () => { // test: preset show up and the preset name
    
  		const setPresets = vi.fn() 

      render( <Table presets={test_presets} setPresets={setPresets}></Table> )

      expect(screen.getByText("preset_1")).toBeInTheDocument()
      expect(screen.getByText("preset_2")).toBeInTheDocument()
      expect(screen.getByText("preset_3")).toBeInTheDocument()

    
      const inputs = screen.getAllByRole("spinbutton")
      inputs.map((input) => (

        expect(parseInt(input.value, 10)).toBe(1)

      ))

    })

})