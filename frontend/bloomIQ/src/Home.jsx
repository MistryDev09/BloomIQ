import { useState } from "react"
import { Sessions } from './mock_data/mock_sessions'
import { Link, useNavigate } from "react-router-dom";

export function Home() {
  return (
    <>
      <div className="relative h-screen flex flex-col items-center justify-center bg-yellow-50"> 
        <TextBox></TextBox>
        <Link to="/PdfHighlighterApp" className="my-4 px-6 py-2 bg-orange-200 hover:bg-orange-300 rounded-lg transition-colors">
          Highlight
        </Link>
        <SessionBox></SessionBox>
      </div>
    </>
  )
}

function TextBox() {
  const [isTyping, setIsTyping] = useState(false);
  const [isBloomed, setIsBloomed] = useState(false);
  const [text, setText] = useState("Type Question or Drop/Choose PDF");
  const [selectedFile, setSelectedFile] = useState(null);
  const navigate = useNavigate();

  // Handle file selection
  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file && file.type === 'application/pdf') {
      setSelectedFile(file);
      setText(`Selected PDF: ${file.name}`);
      setIsTyping(true);
    } else {
      alert('Please select a valid PDF file');
      event.target.value = ''; // Clear the input
    }
  };

  // Handle attach button click
  const handleAttachClick = (e) => {
    e.preventDefault();
    // Trigger the hidden file input
    document.getElementById('pdf-file-input').click();
  };

  // Handle navigation to PDF highlighter with file
  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (selectedFile) {
      // Create a URL for the selected PDF file
      const fileURL = URL.createObjectURL(selectedFile);
      
      // Navigate to PdfHighlighterApp with the file data
      navigate('/PdfHighlighterApp', { 
        state: { 
          pdfFile: selectedFile,
          pdfURL: fileURL,
          fileName: selectedFile.name
        } 
      });
    } else if (text.trim() && text !== "Type Question or Drop/Choose PDF") {
      // Handle text submission (you can implement this for text analysis)
      console.log('Text submitted:', text);
      // You could navigate to a different analysis page or handle text differently
    } else {
      alert('Please select a PDF file or enter some text');
    }
  };

  return (
    <form className='w-1/3 p-10 bg-orange-100' onSubmit={handleSubmit}>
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
              setIsTyping(e.target.value !== "" && e.target.value !== "Type Question or Drop/Choose PDF");
              setText(e.target.value);
            }
          }}
          onFocus={(e) => {
            if (!selectedFile) {
              e.target.select();
            }
          }}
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
              onClick={(e) => {
                e.preventDefault();
                setText("Type Question or Drop/Choose PDF");
                setIsTyping(false);
                setSelectedFile(null);
                // Clear the file input
                document.getElementById('pdf-file-input').value = '';
              }}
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

function BloomLevels() {
  return ( 
    <div className='w-2/3 bg-orange-200'>
      <button></button>
    </div>
  )
}

function SessionBox() {
  function SessionRect({id, paper, num, avg, onClick}) {
    return (
      <Link to="/Analytics">
      <button className='flex flex-row w-full p-2 hover:bg-orange-50 rounded transition-colors' onClick={onClick}>
        <div className='truncate w-1/3 text-left'>{paper}</div>
        <div className='w-1/3 text-center'>{num}</div>
        <div className='w-1/3 text-right'>{avg}</div>
      </button>
      </Link>
    )
  }
  return (
    <div className='w-2/3 m-5 flex flex-col items-center bg-orange-200 rounded-lg'>
      <div className="w-full p-4">
        <h3 className="text-lg font-semibold mb-4 text-center">Previous Sessions</h3>
        <ul className='w-full'>
          {Sessions.map(s => (
            <li key={s.id} className='border border-orange-300 p-2 m-2 bg-white rounded'> 
              <SessionRect
                id={s.id} 
                paper={s.paper}
                num={s.numQuestions}
                avg={s.avgConf}  
                onClick={() => {console.log("Session clicked:", s.id)}} // replace with session load
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}