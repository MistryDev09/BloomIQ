// Each test() represents 1 unit (test) per component.
// Test visual elements are working properly, not necessarily the hooks (testing completeness of hooks by testing correctness of UI)
import { render, screen, fireEvent, } from '@testing-library/react'

import { BloomLevels, TextBox, SessionBox } from '../pages/Home';
import { MemoryRouter } from 'react-router-dom'
import { describe } from 'vitest';


describe("BloomLevels and TextBox component", () => {

	const levels = [
		{label: "Remember", confidence_score: 0, confidence_percentage: "0%"},
		{label: "Understand", confidence_score: 0, confidence_percentage: "0%"},
	];

	test('render empty levels array', () => { // test: ensure no level or loading appears THIS ONE FAILS RN
		render( <BloomLevels level={[{}]} ></BloomLevels>)

		expect(screen.queryByText("Remember")).toBeNull(); 
	})

	test('render BloomLevels component', () => { // test: Bloom level label appears
		render( <BloomLevels levels={levels}></BloomLevels> )

		expect(screen.getByText("Remember")).toBeInTheDocument()
	})
	
	test('render typed content', () => { // test: content shows up when typing and buttons deactivate

		const setIsBloomed = vi.fn()
		const setLevels = vi.fn()

		render( <MemoryRouter> <TextBox setIsBloomed={setIsBloomed} setLevels={setLevels}></TextBox> </MemoryRouter> )

		const textarea = screen.getByRole("textbox");

		expect(textarea).toHaveTextContent("Type Question or Drop/Choose PDF") // the default stuff shows (no input yet)

  		fireEvent.change(textarea, { target: { value: "Hello" } })

		expect(textarea).toHaveTextContent("Hello") // show content parsed to component

	})
})

describe("SessionBox component", () => {

	const sessions = [
		{id : 0, paper: "CSC2001F 2025", numQuestions: 23, avgConf: 86},
		{id : 1, paper: "CSC3003S 2025", numQuestions: 14, avgConf: 97},
		{id : 2, paper: "CSC1016S 2025", numQuestions: 17, avgConf: 73}
	];

	test('render SessionBox component', () => { // test: session paper name appears
		render( <MemoryRouter> <SessionBox sessions={sessions}></SessionBox> </MemoryRouter> )

		expect(screen.getByText("document.pdf")).toBeInTheDocument()
		expect(screen.getByText("CSC2001F 2025")).toBeInTheDocument()
		expect(screen.getByText("CSC1016S 2025")).toBeInTheDocument()

		expect(screen.getByText("23")).toBeInTheDocument()
		expect(screen.getByText("14")).toBeInTheDocument()
		expect(screen.getByText("17")).toBeInTheDocument()

	})

	test('render loading state', () => { // test: under no input and loading spinner appears 
		render( <MemoryRouter> <SessionBox sessions={[]} ></SessionBox> </MemoryRouter> )

		expect(screen.getByText("Loading sessions...")).toBeInTheDocument()
	})

	test('shows alert when button is clicked', () => { // test: alert shows up when wrong format of pdf is selected

		const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => {})
    
		render( <MemoryRouter> <TextBox /> </MemoryRouter>)
		
		const fileInput = document.getElementById('pdf-file-input')

		const wrongFormatFile = new File(['dummy content'], 'wrong.txt', { // create a fake file with wrong format
			type: 'text/plain' 
		})
		
		fireEvent.change(fileInput, { // simulate file selection
			target: { files: [wrongFormatFile] } 
		})
		
		expect(alertMock).toHaveBeenCalledWith('Please select a valid PDF file')
		expect(alertMock).toHaveBeenCalledTimes(1)
		
		alertMock.mockRestore() // clean-up
	})

})

