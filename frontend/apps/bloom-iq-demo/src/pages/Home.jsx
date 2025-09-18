import { useState } from "react"
import { Sessions, Mock_Bloom } from '../data'
import { Link, useNavigate } from "react-router-dom"
import { Settings } from '../components'
import logo from '../assets/images/logo.PNG'

export function Home() {
  const [isBloomed, setIsBloomed] = useState(false)
  const [levels, setLevels] = useState([])

  return (
    <>
      <div className="relative h-screen flex flex-col items-center justify-center bg-yellow-50"> 
        <img className='absolute top-0 left-0' src={logo} width="10%"></img>
        
        <TextBox setIsBloomed={setIsBloomed} setLevels={setLevels}></TextBox>
        
        <Link to="/PdfHighlighterApp" className="my-4 px-6 py-2 bg-orange-200 hover:bg-orange-300 rounded-lg transition-colors">
          Highlight
        </Link>
        
        {isBloomed ? <BloomLevels levels={levels}></BloomLevels> : <SessionBox></SessionBox>}
        
        <Settings></Settings>
      </div>
    </>
  )
}

function TextBox({ setIsBloomed, setLevels }) {
  const [isTyping, setIsTyping] = useState(false)
  const [text, setText] = useState("Type Question or Drop/Choose PDF")
  const [selectedFile, setSelectedFile] = useState(null)
  const navigate = useNavigate()

  // Handle file selection
  const handleFileSelect = (event) => {
    const file = event.target.files[0]
    if (file && file.type === 'application/pdf') {
      setSelectedFile(file)
      setText(`Selected PDF: ${file.name}`)
      setIsTyping(true)

      // Automatically navigate to PdfHighlighterApp with the selected PDF
      const fileURL = URL.createObjectURL(file)
      navigate('/PdfHighlighterApp', {
        state: {
          pdfFile: file,
          pdfURL: fileURL,
          fileName: file.name
        }
      })
    } else {
      alert('Please select a valid PDF file')
      event.target.value = '' // Clear the input
    }
  }

  // Handle attach button click
  const handleAttachClick = (e) => {
    e.preventDefault()
    // Trigger the hidden file input
    document.getElementById('pdf-file-input').click()
  }

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault()
    
    if (selectedFile) {
      // Create a URL for the selected PDF file
      const fileURL = URL.createObjectURL(selectedFile)
      
      // Navigate to PdfHighlighterApp with the file data
      navigate('/PdfHighlighterApp', { 
        state: { 
          pdfFile: selectedFile,
          pdfURL: fileURL,
          fileName: selectedFile.name
        } 
      })
    } else if (text.trim() && text !== "Type Question or Drop/Choose PDF") {
      // Handle text analysis - trigger Bloom's taxonomy analysis
      setIsBloomed(true)
      sendQuestion(text, setLevels)
    } else {
      alert('Please select a PDF file or enter some text')
    }
  }

  // Handle clear action
  const handleClear = (e) => {
    e.preventDefault()
    setText("Type Question or Drop/Choose PDF")
    setIsTyping(false)
    setIsBloomed(false)
    setLevels([])
    setSelectedFile(null)
    // Clear the file input
    const fileInput = document.getElementById('pdf-file-input')
    if (fileInput) fileInput.value = ''
  }

  // Handle drag and drop events
  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDragEnter = (e) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()

    const files = e.dataTransfer.files
    if (files.length > 0) {
      const file = files[0]
      if (file.type === 'application/pdf') {
        setSelectedFile(file)
        setText(`Selected PDF: ${file.name}`)
        setIsTyping(true)

        // Automatically navigate to PdfHighlighterApp with the dropped PDF
        const fileURL = URL.createObjectURL(file)
        navigate('/PdfHighlighterApp', {
          state: {
            pdfFile: file,
            pdfURL: fileURL,
            fileName: file.name
          }
        })
      } else {
        alert('Please drop a valid PDF file')
      }
    }
  }

  return (
    <form className='w-1/3 p-10 bg-orange-100 rounded-lg' onSubmit={handleSubmit}>
      <div className='w-full'>
        {/* Hidden file input */}
        <input
          id="pdf-file-input"
          type="file"
          accept=".pdf"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        
        <textarea
          className="w-full p-2 resize-none bg-orange-100 border border-gray-300 rounded focus:outline-none focus:border-orange-400"
          value={text}
          rows={3}
          onChange={(e) => {
            // Only allow text changes if no file is selected
            if (!selectedFile) {
              setIsTyping(e.target.value !== "" && e.target.value !== "Type Question or Drop/Choose PDF")
              setText(e.target.value)
            }
          }}
          onFocus={(e) => {
            if (!selectedFile) {
              e.target.select()
            }
          }}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          readOnly={selectedFile !== null} // Make readonly when file is selected
        />
        
        {/* Show file info if PDF is selected */}
        {selectedFile && (
          <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-sm">
            <p><strong>Selected PDF:</strong> {selectedFile.name}</p>
            <p><strong>Size:</strong> {(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
          </div>
        )}
        
        <div className="flex justify-between mt-2">
          {isTyping ? 
            <button 
              type="button"
              className='border border-gray-300 p-3 bg-yellow-50 hover:bg-yellow-100 rounded transition-colors' 
              onClick={handleClear}
            >
              Clear
            </button> 
            : 
            <button 
              type="button"
              className='border border-gray-300 p-3 bg-yellow-50 hover:bg-yellow-100 rounded transition-colors'
              onClick={handleAttachClick}
            >
              Attach PDF
            </button>
          }
          
          <button 
            type="submit"
            className='border border-gray-300 p-3 bg-yellow-50 hover:bg-yellow-100 rounded transition-colors'
          >
            {selectedFile ? 'Open PDF' : 'Submit'}
          </button>
        </div>
      </div>
    </form>
  )
}

export function BloomLevels({ levels }) {
  function BloomRect({ label, conf }) {
    return (
      <div className='flex flex-row w-full p-2 bg-white rounded'>
        <div className='w-1/2 text-center font-medium'>{label}</div>
        <div className='w-1/2 text-center'>{conf}%</div>
      </div>
    )
  }

  return ( 
    <div className='w-2/3 m-5 flex flex-col items-center bg-orange-200 rounded-lg'>
      <div className="w-full p-4">
        <h3 className="text-lg font-semibold mb-4 text-center">Bloom's Taxonomy Analysis</h3>
        <ul className='w-full'>
          {levels.length === 0 ? (
            <div className="text-center p-4">
              <p>Loading analysis...</p>
            </div>
          ) : (
            levels.map(b => (
              <li key={b.label} className='border border-orange-300 p-2 m-2 bg-white rounded'>
                <BloomRect 
                  label={b.label}
                  conf={b.confidence_percentage}
                />
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  )
}

function SessionBox() {
  const [sessions, setSessions] = useState(Sessions)

  function SessionRect({ id, paper, num, avg, onClick }) {
    return (
      <Link to="/Analytics">
        <button className='flex flex-row w-full p-2 hover:bg-orange-50 rounded transition-colors' onClick={onClick}>
          <div className='truncate w-1/3 text-left'>{paper}</div>
          <div className='w-1/3 text-center'>{num}</div>
          <div className='w-1/3 text-right'>{avg}%</div>
        </button>
      </Link>
    )
  }

  return (
    <div className='w-2/3 m-5 flex flex-col items-center bg-orange-200 rounded-lg'>
      <div className="w-full p-4">
        <h3 className="text-lg font-semibold mb-4 text-center">Previous Sessions</h3>
        <ul className='w-full'>
          {sessions.map(s => (
            <li key={s.id} className='border border-orange-300 p-2 m-2 bg-white rounded'> 
              <SessionRect
                id={s.id} 
                paper={s.paper}
                num={s.numQuestions}
                avg={s.avgConf}  
                onClick={() => {
                  console.log("Session clicked:", s.id)
                  handleSessionClick(s.id)
                }}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

// ===============
// HELPER FUNCTIONS
// ===============

function handleSessionClick(id) {
  // TODO: Implement session loading logic
  console.log("Loading session:", id)
}

// ===============
// FLASK API CALLS
// ===============

function sendQuestion(question, setLevels) {
  fetch("http://localhost:5001/api/single-analyze", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      question: question,
    }),
  })
    .then((res) => res.json())
    .then((data) => {
      console.log("Response from backend:", data)
      setLevels(data)
    })
    .catch((err) => console.error("Error:", err))
}

function getSessionsPreview(setSessions) {
  fetch("http://localhost:5001/api/get_session_previews") 
    .then((res) => res.json())
    .then((data) => setSessions(data))
    .catch((err) => console.error("Error:", err))
}

export default Home