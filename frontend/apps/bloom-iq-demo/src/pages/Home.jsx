import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Settings } from '../components'
import logo from '../assets/images/logo.PNG'

/*
  This component returns the home page with options to input a question or upload a PDF.
  It also displays previous analysis sessions and their details.
  It uses other components like TextBox, BloomLevels, and SessionBox for specific functionalities.
  It contains states for managing the state of blooming a question and the levels returned from the backend.
*/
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

/*
  This component provides a text area for users to type a question or upload a PDF file. 
  It handles file selection, drag-and-drop, and form submission to either analyze the question or open the PDF in the PdfHighlighterApp.
  These are handled through various event handlers and state management hooks

*/
export function TextBox({ setIsBloomed, setLevels }) {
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
              // Clear the placeholder text and position cursor at beginning
              if (text === "Type Question or Drop/Choose PDF") {
                setText("")
                setIsTyping(false)
                // Set cursor to beginning after clearing text
                setTimeout(() => {
                  e.target.setSelectionRange(0, 0)
                }, 0)
              } else {
                // If there's custom text, position cursor at beginning
                e.target.setSelectionRange(0, 0)
              }
            }
          }}
          onBlur={(e) => {
            if (!selectedFile) {
              // Restore placeholder text if field is empty
              if (e.target.value.trim() === "") {
                setText("Type Question or Drop/Choose PDF")
                setIsTyping(false)
              }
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

/*
This component displays the Bloom's taxonomy classification results in a styled format.
It shows each classification with its confidence level, a progress bar, and highlights the most likely classification.
It handles loading states and displays a message while analysis is in progress.
*/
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
          {!levels ||  levels.length === 0 ? (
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

/*
  This component fetches and displays a list of previous analysis sessions from the backend.
  It allows users to click on a session to view its details or delete a session with confirmation.
  It handles loading states, error states, and sorts sessions by creation date (most recent first).
*/
export function SessionBox() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, sessionId: null, sessionName: '' })
  const [isDeleting, setIsDeleting] = useState(false)
  const navigate = useNavigate() // this is used to go to the Analytics page with the session ID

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

  /*
    This component represents a single session entry in the list.
    It displays the session name, creation date, and question count.
    It includes buttons to load the session or delete it, with appropriate event handling to prevent unwanted propagation.
  */
  function SessionRect({ sessionId, createdAt, totalTexts, sessionName, onClick, onDelete }) {
    const formatDate = (dateString) => {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    }

    const handleDeleteClick = (e) => {
      e.stopPropagation() // Prevent the session click when clicking delete
      onDelete(sessionId, sessionName)
    }

    return (
      <div className='flex flex-row w-full p-3 hover:bg-orange-50 rounded transition-colors relative group items-center'>
        <button
          className='flex flex-row flex-1 text-left'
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
        </button>

        {/* Question count in the middle */}
        <div className='flex items-center mx-4'>
          <div className='text-center'>
            <div className='text-lg font-semibold text-gray-900'>{totalTexts}</div>
            <div className='text-xs text-gray-500'>questions</div>
          </div>
        </div>

        {/* Delete button at far right */}
        <button
          onClick={handleDeleteClick}
          className='w-6 h-6 flex items-center justify-center text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full border-2 border-red-300 hover:border-red-500 transition-colors duration-200 ml-2'
          title='Delete session'
        >
          <svg className='w-3 h-3' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
            <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M6 18L18 6M6 6l12 12' />
          </svg>
        </button>
      </div>
    )
  }

  const handleSessionClick = (sessionId) => {
    console.log("Loading session:", sessionId)
    navigate(`/Analytics?document=${sessionId}`)
  }

  const handleDeleteClick = (sessionId, sessionName) => {
    setDeleteModal({ isOpen: true, sessionId, sessionName })
  }

  const handleDeleteConfirm = async () => {
    if (!deleteModal.sessionId) return

    setIsDeleting(true)
    try {
      const response = await fetch(`http://localhost:5001/delete_document`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ document_id: deleteModal.sessionId })
      })

      if (response.ok) {
        // Remove the session from the local state
        setSessions(prev => prev.filter(session => session.session_id !== deleteModal.sessionId))
        console.log('Session deleted successfully')
      } else {
        const errorText = await response.text()
        console.error('Failed to delete session:', response.status, errorText)
        setError(`Failed to delete session: ${response.status}`)
      }
    } catch (err) {
      console.error('Error deleting session:', err)
      setError('Failed to delete session: Network error')
    } finally {
      setIsDeleting(false)
      setDeleteModal({ isOpen: false, sessionId: null, sessionName: '' })
    }
  }

  const handleDeleteCancel = () => {
    setDeleteModal({ isOpen: false, sessionId: null, sessionName: '' })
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
                  onDelete={handleDeleteClick}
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

        {/* Delete Confirmation Modal */}
        {deleteModal.isOpen && (
          <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
            <div className='bg-white rounded-lg p-6 max-w-md w-full mx-4'>
              <div className='flex items-center mb-4'>
                <div className='w-10 h-10 bg-red-100 rounded-full flex items-center justify-center mr-3'>
                  <svg className='w-6 h-6 text-red-600' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z' />
                  </svg>
                </div>
                <div>
                  <h3 className='text-lg font-medium text-gray-900'>Delete Session</h3>
                  <p className='text-sm text-gray-500'>This action cannot be undone</p>
                </div>
              </div>

              <p className='text-gray-700 mb-6'>
                Are you sure you want to delete the session "{deleteModal.sessionName}"? 
              </p>

              <div className='flex justify-end space-x-3'>
                <button
                  onClick={handleDeleteCancel}
                  disabled={isDeleting}
                  className='px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed'
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  disabled={isDeleting}
                  className='px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center'
                >
                  {isDeleting ? (
                    <>
                      <svg className='animate-spin -ml-1 mr-2 h-4 w-4 text-white' fill='none' viewBox='0 0 24 24'>
                        <circle className='opacity-25' cx='12' cy='12' r='10' stroke='currentColor' strokeWidth='4'></circle>
                        <path className='opacity-75' fill='currentColor' d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'></path>
                      </svg>
                      Deleting...
                    </>
                  ) : (
                    'Delete Session'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ===============
// FLASK API CALLS
// ===============

/*
This function sends the user's question to the backend for analysis.
It sets a loading state while waiting for the response and processes the returned classification data.
It updates the levels state with the transformed data or handles errors appropriately.
*/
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