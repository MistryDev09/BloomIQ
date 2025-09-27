import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Settings } from '../components'
import logo from '../assets/images/logo.PNG'

export function Home() {
  const [isBloomed, setIsBloomed] = useState(false)
  const [levels, setLevels] = useState([])

  return (
    <>
      <div className="relative h-screen flex flex-col items-center justify-center bg-slate-50"> 
        <img className='absolute top-4 left-4' src={logo} width="10%"></img>

        <div className="flex flex-col items-center w-full h-screen">
          <h2 className={`text-2xl text-black transition-all duration-500 ease-in-out ${isBloomed ? 'mt-10' : 'mt-35'}`}>
            Welcome back...</h2>
          <h2 className="text-2xl text-black">how shall we get started today?</h2>
          <TextBox setIsBloomed={setIsBloomed} setLevels={setLevels}></TextBox>

          {isBloomed ? <div className="w-2/3"><BloomLevels levels={levels}></BloomLevels></div> : <SessionBox></SessionBox>}
        </div>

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
      // Validate minimum question length
      if (text.trim().length < 10) {
        alert('Please enter a question with at least 10 characters for better analysis.')
        return
      }

      // Handle text analysis - trigger Bloom's taxonomy analysis
      setIsBloomed(true)
      sendQuestion(text.trim(), setLevels)
    } else {
      alert('Please select a PDF file or enter a question to analyze')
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
    <form className='w-2/5 p-10 mt-10 bg-slate-100 text-black rounded-lg' onSubmit={handleSubmit}>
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
          className="w-full p-2 resize-none bg-slate-100 border-gray-300 rounded focus:outline-none focus:border-orange-400"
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
              className='border border-gray-300 p-3 bg-white hover:bg-slate-50 rounded transition-colors' 
              onClick={handleClear}
            >
              Clear
            </button> 
            : 
            <button 
              type="button"
              className='border border-gray-300 p-3 bg-white hover:bg-slate-50 rounded transition-colors'
              onClick={handleAttachClick}
            >
              Attach PDF
            </button>
          }
          
          <button 
            type="submit"
            className='border border-gray-300 p-3 bg-white hover:bg-amber-50 rounded transition-colors'
          >
            {selectedFile ? 'Open PDF' : 'Submit'}
          </button>
        </div>
      </div>
    </form>
  )
}

export function BloomLevels({ levels }) {
  function BloomRect({ label, conf, confidence_score, isTop }) {
    const getConfidenceColor = (score) => {
      if (score >= 0.7) return 'border-l-blue-500 bg-blue-50'
      if (score >= 0.5) return 'border-l-green-500 bg-green-50'
      if (score >= 0.3) return 'border-l-yellow-500 bg-yellow-50'
      return 'border-l-gray-400 bg-gray-50'
    }

    const getBarColor = (score) => {
      if (score >= 0.7) return 'bg-blue-500'
      if (score >= 0.5) return 'bg-green-500'
      if (score >= 0.3) return 'bg-yellow-500'
      return 'bg-gray-400'
    }

    return (
      <div className={`w-full p-4 rounded-lg border-l-4 shadow-sm ${getConfidenceColor(confidence_score)} ${isTop ? 'ring-2 ring-blue-200' : ''}`}>
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h4 className={`font-semibold text-lg ${isTop ? 'text-blue-700' : 'text-gray-700'}`}>
              {label}
            </h4>
            {isTop && (
              <p className="text-sm text-blue-600 mt-1">Most likely classification</p>
            )}
          </div>
          <div className="text-right">
            <div className={`text-xl font-bold ${isTop ? 'text-blue-700' : 'text-gray-700'}`}>
              {conf}%
            </div>
          </div>
        </div>
        <div className="mt-3">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all duration-500 ease-out ${getBarColor(confidence_score)}`}
              style={{ width: `${conf}%` }}
            ></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className='m-5 bg-white rounded-xl shadow-lg border border-gray-200'>
      <div className="p-6">
        <div className="text-center mb-6">
          <h3 className="text-xl font-bold text-gray-800 mb-2">Bloom's Taxonomy Analysis</h3>
          <p className="text-sm text-gray-500">
            Classification results sorted by confidence level
          </p>
        </div>

        <div className='space-y-3'>
          {levels.length === 0 ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-3"></div>
              <p className="text-gray-600">Analyzing question...</p>
            </div>
          ) : (
            levels.map((b, index) => (
              <BloomRect
                key={b.label}
                label={b.label}
                conf={b.confidence_percentage}
                confidence_score={b.confidence_score}
                isTop={index === 0}
              />
            ))
          )}
        </div>
      </div>
    </div>
  )
}

function SessionBox() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    fetchSessions()
  }, [])

  const fetchSessions = async () => {
    try {
      setLoading(true)
      const response = await fetch('http://localhost:5001/session_previews')
      const data = await response.json()

      if (data && Array.isArray(data)) {
        // Transform the data to match expected format
        const transformedSessions = data.map(session => ({
          session_id: session.document_id || session._id,
          created_at: session.created_at,
          total_texts: session.numQuestions || 0,
          session_name: session.documentName
        }))

        // Sort by created_at date in descending order (most recent first)
        const sortedSessions = transformedSessions.sort((a, b) => {
          const dateA = new Date(a.created_at)
          const dateB = new Date(b.created_at)

          // Handle invalid dates
          if (isNaN(dateA)) return 1
          if (isNaN(dateB)) return -1

          return dateB - dateA // Descending order (newest first)
        })

        console.log('📅 Sessions sorted by date (newest first):', sortedSessions.map(s => ({
          name: s.session_name,
          date: s.created_at
        })))

        setSessions(sortedSessions)
      } else {
        setError('No sessions found')
      }
    } catch (err) {
      console.error('Error fetching sessions:', err)
      setError('Failed to fetch sessions')
    } finally {
      setLoading(false)
    }
  }

  function SessionRect({ sessionId, createdAt, totalTexts, sessionName, onClick }) {
    const formatDate = (dateString) => {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    }

    return (
      <button
        className='flex flex-row w-full p-3 hover:bg-orange-50 rounded transition-colors text-left'
        onClick={() => onClick(sessionId)}
      >
        <div className='flex-1 min-w-0'>
          <div className='font-medium text-gray-900 truncate'>
            {sessionName}
          </div>
          <div className='text-sm text-gray-500'>
            {formatDate(createdAt)}
          </div>
        </div>
        <div className='flex items-center ml-4'>
          <div className='text-right'>
            <div className='text-lg font-semibold text-gray-900'>{totalTexts}</div>
            <div className='text-xs text-gray-500'>questions</div>
          </div>
        </div>
      </button>
    )
  }

  const handleSessionClick = (sessionId) => {
    console.log("Loading session:", sessionId)
    navigate(`/Analytics?document=${sessionId}`)
  }

  if (loading) {
    return (
      <div className='w-2/3 m-5 flex flex-col items-center bg-orange-50 rounded-lg'>
        <div className="w-full p-4">
          <h3 className="text-lg font-semibold mb-4 text-center">Previous Sessions</h3>
          <div className="text-center p-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto mb-2"></div>
            <p className="text-sm text-gray-600">Loading sessions...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className='w-2/3 m-5 flex flex-col items-center bg-orange-200 rounded-lg'>
        <div className="w-full p-4">
          <h3 className="text-lg font-semibold mb-4 text-center">Previous Sessions</h3>
          <div className="text-center p-4">
            <p className="text-red-600 mb-2">{error}</p>
            <button
              onClick={fetchSessions}
              className="px-4 py-2 bg-orange-300 hover:bg-orange-400 rounded transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className='w-2/3 m-5 flex flex-col items-center bg-white rounded-lg overflow-y-auto'>
      <div className="w-full p-6">
        <h3 className="text-lg font-semibold mb-6 text-black text-center">Previous Sessions</h3>

        <div className='w-full space-y-2'>
          {sessions.length === 0 ? (
            <div className='border border-orange-300 p-6 bg-white rounded-lg text-center'>
              <p className="text-gray-600 font-medium">No analysis sessions found</p>
              <p className="text-sm text-gray-500 mt-1">Run some analyses to see them here</p>
            </div>
          ) : (
            sessions.map(session => (
              <div key={session.session_id} className='bg-white rounded-lg shadow hover:shadow-md transition-all duration-200'>
                <SessionRect
                  sessionId={session.session_id}
                  createdAt={session.created_at}
                  totalTexts={session.total_texts}
                  sessionName={session.session_name}
                  onClick={handleSessionClick}
                />
              </div>
            ))
          )}
        </div>

        {sessions.length > 0 && (
          <div className="text-center mt-6">
            <button
              onClick={fetchSessions}
              className="px-6 py-2 bg-amber-300 hover:bg-orange-400 rounded-lg transition-colors text-sm font-medium"
            >
              Refresh Sessions
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ===============
// HELPER FUNCTIONS
// ===============

// ===============
// FLASK API CALLS
// ===============

function sendQuestion(question, setLevels) {
  // Set loading state
  setLevels([])

  fetch("http://localhost:5001/analyze_single_question", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      q_text: question,
    }),
  })
    .then((res) => {
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`)
      }
      return res.json()
    })
    .then((data) => {
      console.log("Response from backend:", data)

      if (!data.question_distribution || !Array.isArray(data.question_distribution)) {
        throw new Error("Invalid response format")
      }

      // Transform and sort the data by confidence level (descending)
      const transformedData = data.question_distribution
        .map(item => ({
          label: item.label,
          confidence_score: item.score,
          confidence_percentage: (item.score * 100).toFixed(2)
        }))
        .sort((a, b) => b.confidence_score - a.confidence_score) // Sort by confidence descending

      setLevels(transformedData)
    })
    .catch((err) => {
      console.error("Error:", err)
      alert(`Analysis failed: ${err.message}`)
      setLevels([]) // Clear loading state on error
    })
}


export default Home