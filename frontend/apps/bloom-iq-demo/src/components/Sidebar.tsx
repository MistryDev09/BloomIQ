// React hooks and navigation
import { useState } from 'react';
// TypeScript types for PDF highlights
import type { IHighlight } from "react-pdf-highlighter";
// For navigating to the analytics page
import { useNavigate } from "react-router-dom";

// Props that the parent component passes to this sidebar
interface Props {
  highlights: Array<IHighlight>; // All the highlights to show
  resetHighlights: () => void; // Function to clear all highlights
  removeHighlight: (highlightId: string) => void; // Function to remove a single highlight
  pdfName: string; // Name of the PDF file being analyzed
}


// Update the URL hash to point to a specific highlight (for deep linking)
const updateHash = (highlight: IHighlight) => {
  document.location.hash = `highlight-${highlight.id}`;
};

export function Sidebar({
  highlights,
  resetHighlights,
  removeHighlight, // Function to remove individual highlights
  pdfName, // Name of the PDF file
}: Props) {
  // Track whether we're currently analyzing highlights
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  // For navigating to other pages
  const navigate = useNavigate();


  // Main function that sends highlights to the backend for AI analysis
  const analyzeHighlights = async () => {
    console.log('🔍 Starting analysis...', { highlightsCount: highlights.length });

    // Can't analyze if there are no highlights
    if (highlights.length === 0) {
      alert('No highlights to analyze!');
      return;
    }

    // Show loading state on the button
    setIsAnalyzing(true);
    console.log('✅ Set analyzing state to true');

  try {
    // Extract text from highlights in reverse order (so they appear in document order)
    const highlightTexts = highlights
      .slice() // Make a copy so we don't mess with the original array
      .reverse() // Reverse because highlights are added to the beginning of the array
      .map(highlight => highlight.content.text) // Get just the text content
      .filter(text => text && text.trim().length > 0); // Remove empty highlights

    console.log(' Extracted highlight texts:', {
      totalHighlights: highlights.length,
      extractedTexts: highlightTexts.length,
      texts: highlightTexts
    });

    // Make sure we actually got some text to analyze
    if (highlightTexts.length === 0) {
      alert('No text content found in highlights!');
      console.log(' No text content found');
      return;
    }

    // Prepare the data to send to our backend
    console.log(' Making request to backend...');
    const requestBody = {
      document_name: pdfName, // Name of the PDF file
      questions: highlightTexts // All the highlighted text as questions
    };
    console.log(' Request body:', requestBody);

    const response = await fetch('http://localhost:5001/upload_questions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    console.log(' Response status:', response.status);
    console.log(' Response ok:', response.ok);

    if (!response.ok) {
      const errorText = await response.text();
      console.log(' Response error:', errorText);
      throw new Error(`HTTP error! status: ${response.status}, body: ${errorText}`);
    }

    const uploadResult = await response.json();
    console.log(' Upload result:', uploadResult);
    const documentId = uploadResult.document_id;

    if (!documentId) {
      console.log(' No document ID in response');
      throw new Error('Failed to create document');
    }

    console.log(' Fetching questions for document:', documentId);
    // Now fetch the questions with their analysis from the document
    const questionsResponse = await fetch(`http://localhost:5001/get_questions_from_document?document_id=${documentId}`);

    console.log(' Questions response status:', questionsResponse.status);
    if (!questionsResponse.ok) {
      const errorText = await questionsResponse.text();
      console.log(' Questions response error:', errorText);
      throw new Error('Failed to fetch analyzed questions');
    }

    const questions = await questionsResponse.json();
    console.log(' Questions fetched:', questions);

    // Navigate to analytics page with the new document in same tab
    navigate(`/Analytics?document=${documentId}`);

    // Alternative: Open in new tab (uncomment if preferred)
    // window.open(`/react-pdf-highlighter/Analytics?document=${documentId}`, '_blank');

  } catch (error) {
    console.error(' Analysis failed:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    alert(`Analysis failed: ${errorMessage}`);
  } finally {
    console.log(' Resetting analyzing state');
    setIsAnalyzing(false);
  }
};

  return (
    <div className="sidebar" style={{ width: "25vw" }}>
      {/* Header section with app name */}
      <div className="description" style={{ padding: "1rem" }}>
        <h2 style={{ marginBottom: "1rem" }}>
        BloomIQ
        </h2>
      </div>
      {/* Big blue button to analyze highlights - only shows if there are highlights */}
      {highlights.length > 0 && (
        <div style={{ padding: "1rem", borderBottom: "1px solid #ccc" }}>
          <button
            type="button"
            onClick={() => {
              console.log('️ Button clicked!', { highlightsLength: highlights.length, isAnalyzing });
              analyzeHighlights();
            }}
            disabled={isAnalyzing}
            style={{
              width: "100%",
              padding: "0.75rem",
              backgroundColor: isAnalyzing ? "#ccc" : "#007bff",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: isAnalyzing ? "not-allowed" : "pointer",
              fontSize: "14px",
              fontWeight: "bold"
            }}
          >
{isAnalyzing ? "Analyzing..." : "📊 Analyze Highlights"}
          </button>
        </div>
      )}

      <ul className="sidebar__highlights">
        {highlights.map((highlight, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: This is an example app
            key={index}
            className="sidebar__highlight"
          >
            <div
              onClick={() => {
                updateHash(highlight);
              }}
              style={{ cursor: "pointer", flex: 1 }}
            >
              <strong>{highlight.comment.text}</strong>
              {highlight.content.text ? (
                <blockquote style={{ marginTop: "0.5rem" }}>
                  {`${highlight.content.text.trim()}`}
                </blockquote>
              ) : null}
              {highlight.content.image ? (
                <div
                  className="highlight__image"
                  style={{ marginTop: "0.5rem" }}
                >
                  <img src={highlight.content.image} alt={"Screenshot"} />
                </div>
              ) : null}
            </div>
            
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.5rem" }}>
              <div className="highlight__location">
                Page {highlight.position.pageNumber}
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation(); // Prevent triggering the highlight navigation
                  removeHighlight(highlight.id);
                }}
                style={{ padding: "0.1rem"}}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
      {highlights.length > 0 ? (
        <div style={{ padding: "1rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center"
        }}>
          <button type="button" onClick={resetHighlights}>
            Reset highlights
          </button>
        </div>
      ) : null}
    </div>
  );
}