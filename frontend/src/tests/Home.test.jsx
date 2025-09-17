// Each test() represents 1 unit (test) per component.
// Test visual elements are working properly, not necessarily the hooks (testing completeness of hooks by testing correctness of UI)

import { render, screen, fireEvent } from '@testing-library/react'

import { BloomLevels, TextBox } from '../Home';


describe("BloomLevels component", () => {

	const levels = [
		{label: "Remember", confidence_score: 0, confidence_percentage: "0%"},
		{label: "Understand", confidence_score: 0, confidence_percentage: "0%"},
	];

	test('render empty levels array', () => { // test: ensure no level or loading appears
		render( <BloomLevels level={[]} ></BloomLevels>)

		expect(screen.queryByText("Remember")).toBeNull();
	})

	test('render BloomLevels component', () => { // test: Bloom level label appears
		render( <BloomLevels levels={levels}></BloomLevels> )

		expect(screen.getByText("Remember")).toBeInTheDocument()
	})
	
	test('render typed content', () => { // test: content shows up when typing and buttons deactivate

		const setText = vi.fn()
		const setIsTyping = vi.fn()
		const setIsBloomed = vi.fn()
		const setLevels = vi.fn()

		render(<TextBox setIsBloomed={setIsBloomed} setLevels={setLevels}></TextBox>)

		const textarea = screen.getByRole("textbox");

		expect(textarea).toHaveTextContent("Type Question or Drop/Choose PDF") // the default stuff shows (no input yet)

  		fireEvent.change(textarea, { target: { value: "Hello" } })

		expect(textarea).toHaveTextContent("Hello") // show content parsed to component

	})
})

